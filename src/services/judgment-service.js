// Serviço de aplicação do julgamento: coordena domínio + persistência.
import { idbRequest as req } from './database/database.js';
import { newId } from './ids.js';
import { addDays, timeZoneName, toIsoWithOffset, toLocalDate, weekdayOf } from './date/local-date.js';
import { FIRST_ROUND_QUESTIONS, QUESTION_BANK_VERSION } from '../data/questions/first-round.js';
import { SECOND_ROUND_QUESTIONS } from '../data/questions/second-round.js';
import { TRIGGERS } from '../data/questions/triggers.js';
import { SYSTEM_PHRASES } from '../data/phrases/system-phrases.js';
import { selectFirstRound, RECENT_DAYS } from '../domain/questions/question-selector.js';
import { selectSecondRound } from '../domain/questions/second-round-selector.js';
import { evaluateFirstRound, evaluateSecondRound, OBSERVACAO } from '../domain/judgment/verdict.js';
import { STATUS, assertCanAnswer, canEditNote, ImmutableJudgmentError } from '../domain/judgment/immutability.js';
import { selectPhrase } from '../domain/phrases/phrase-selector.js';
import { rulesForDate, withDefaults } from '../domain/rules/rules.js';

export const DEFAULT_BANK = [...FIRST_ROUND_QUESTIONS, ...SECOND_ROUND_QUESTIONS];

export class DayChangedError extends Error {
  constructor() { super('O dia virou. O julgamento de ontem foi encerrado sem veredito.'); this.name = 'DayChangedError'; }
}

const snapshot = (q) => ({
  questionId: q.id, text: q.text, category: q.category, polarity: q.polarity,
  period: q.period, occurrences: [...(q.occurrences || [])], kind: q.kind || null, topic: q.topic || null,
});
// Converte snapshot de volta para o formato usado pelo domínio.
const asQuestion = (s) => ({ id: s.questionId, text: s.text, category: s.category, polarity: s.polarity, period: s.period, occurrences: s.occurrences, kind: s.kind, topic: s.topic });

export class JudgmentService {
  #queue = Promise.resolve();

  constructor(db, clock, { bank = DEFAULT_BANK, triggers = TRIGGERS, systemPhrases = SYSTEM_PHRASES, rng = Math.random } = {}) {
    Object.assign(this, { db, clock, bank, triggers, systemPhrases, rng });
  }

  /** Executa alterações uma de cada vez: ler → alterar → gravar nunca se intercalam. */
  #serial(fn) {
    const run = this.#queue.then(fn, fn);
    this.#queue = run.catch(() => {});
    return run;
  }

  today() { return toLocalDate(this.clock.now()); }

  getByDate(localDate) { return this.db.getByIndex('judgments', 'localDate', localDate); }
  get(id) { return this.db.get('judgments', id); }
  async listAll() {
    const all = await this.db.getAll('judgments');
    return all.sort((a, b) => b.localDate.localeCompare(a.localDate));
  }

  /** Estado do dia para a tela inicial. */
  async todayState() {
    const j = await this.getByDate(this.today());
    if (!j) return { state: 'available', judgment: null };
    const map = { [STATUS.IN_PROGRESS]: 'in_progress', [STATUS.OBSERVATION]: 'observation', [STATUS.COMPLETED]: 'completed', [STATUS.EXPIRED]: 'completed' };
    return { state: map[j.status], judgment: j };
  }

  /** Encerra julgamentos de dias anteriores que ficaram abertos (virada do dia). */
  expireStale() { return this.#serial(() => this.#expireStale()); }

  async #expireStale() {
    const today = this.today();
    return this.db.tx('judgments', 'readwrite', async (s) => {
      const all = await req(s.judgments.getAll());
      let n = 0;
      for (const j of all) {
        if (j.localDate < today && (j.status === STATUS.IN_PROGRESS || j.status === STATUS.OBSERVATION)) {
          s.judgments.put({ ...j, status: STATUS.EXPIRED, expiredAt: this.clock.now().toISOString(), updatedAt: this.clock.now().toISOString() });
          n++;
        }
      }
      return n;
    });
  }

  /** Inicia (ou retoma) o julgamento do dia. As perguntas ficam gravadas: recarregar não sorteia outras. */
  startToday() { return this.#serial(() => this.#startToday()); }

  async #startToday() {
    const today = this.today();
    const existing = await this.getByDate(today);
    if (existing) return existing;
    const rules = rulesForDate(await this.db.getAll('rules_versions'), today);
    const previous = await this.getByDate(addDays(today, -1));
    const prevInfo = previous && previous.rounds[0]
      ? { localDate: previous.localDate, questions: previous.rounds[0].questions }
      : null;
    const since = addDays(today, -RECENT_DAYS);
    const recent = (await this.db.getAll('judgments'))
      .filter((x) => x.localDate >= since && x.localDate < today)
      .map((x) => ({ localDate: x.localDate, questionIds: (x.rounds[0]?.questions || []).map((qq) => qq.questionId) }));
    const questions = selectFirstRound({ bank: this.bank, judgmentDate: today, previous: prevInfo, recent, rules, rng: this.rng });
    const now = this.clock.now();
    const j = {
      id: newId('jdg'),
      localDate: today,
      weekday: weekdayOf(today),
      timeZone: timeZoneName(),
      startedAt: toIsoWithOffset(now),
      completedAt: null,
      status: STATUS.IN_PROGRESS,
      firstRoundVerdict: null,
      finalVerdict: null,
      firstRoundScore: null,
      finalScore: null,
      triggerIds: [],
      triggerNames: [],
      questionBankVersion: QUESTION_BANK_VERSION,
      rulesVersion: rules.version,
      rounds: [{ round: 1, presentedAt: toIsoWithOffset(now), finalizedAt: null, questions: questions.map(snapshot), draft: {}, answers: [], score: null }],
      phrase: null,
      postVerdictNote: '',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    try {
      await this.db.add('judgments', j);
    } catch (e) {
      // Índice único por data: outra aba/instância já criou o julgamento de hoje.
      const again = await this.getByDate(today);
      if (again) return again;
      throw e;
    }
    return j;
  }

  async #load(id) {
    const j = await this.get(id);
    if (!j) throw new Error('Julgamento não encontrado.');
    if (j.localDate !== this.today() && (j.status === STATUS.IN_PROGRESS || j.status === STATUS.OBSERVATION)) {
      await this.#expireStale();
      throw new DayChangedError();
    }
    return j;
  }

  /** Grava resposta provisória (pode ser trocada até finalizar a rodada). */
  saveDraftAnswer(id, round, questionId, answer) { return this.#serial(() => this.#saveDraftAnswer(id, round, questionId, answer)); }

  async #saveDraftAnswer(id, round, questionId, answer) {
    if (answer !== 'yes' && answer !== 'no') throw new Error('Resposta inválida.');
    const j = await this.#load(id);
    assertCanAnswer(j, round);
    const r = j.rounds[round - 1];
    if (!r.questions.some((q) => q.questionId === questionId)) throw new Error('Pergunta não pertence a esta rodada.');
    r.draft = { ...r.draft, [questionId]: answer };
    j.updatedAt = this.clock.now().toISOString();
    await this.db.put('judgments', j);
    return j;
  }

  async #rules(j) {
    const versions = await this.db.getAll('rules_versions');
    const v = versions.find((x) => x.version === j.rulesVersion);
    return v ? withDefaults(v) : rulesForDate(versions, j.localDate);
  }

  #items(r) {
    const missing = r.questions.filter((q) => !r.draft[q.questionId]);
    if (missing.length) throw new Error('Responda todas as perguntas antes de finalizar.');
    return r.questions.map((q) => ({ question: asQuestion(q), answer: r.draft[q.questionId] }));
  }

  #answers(r, details, at) {
    return r.questions.map((q, i) => ({
      questionId: q.questionId,
      questionTextSnapshot: q.text,
      category: q.category,
      polarity: q.polarity,
      period: q.period,
      answer: details[i].answer,
      isFavorable: details[i].isFavorable,
      pointsAwarded: details[i].pointsAwarded, // uso interno: não exibido no histórico comum
      answeredAt: at,
    }));
  }

  async #phrase(verdict) {
    const [custom, all] = await Promise.all([this.db.getAll('custom_phrases'), this.db.getAll('judgments')]);
    // Frases de OBSERVAÇÃO e de veredito final têm históricos separados (janela e alternância próprias).
    const shown = [];
    for (const x of all) {
      if (verdict === OBSERVACAO) {
        if (x.observationPhrase) shown.push({ at: x.rounds[0]?.finalizedAt || x.updatedAt, p: x.observationPhrase });
      } else if (x.phrase) shown.push({ at: x.completedAt || x.updatedAt, p: x.phrase });
    }
    shown.sort((a, b) => new Date(b.at) - new Date(a.at));
    return selectPhrase({
      verdict,
      systemPhrases: this.systemPhrases,
      customPhrases: custom,
      recent: shown.map((x) => x.p.id),
      lastSource: shown[0]?.p.source || null,
      rng: this.rng,
    });
  }

  finalizeRound1(id) { return this.#serial(() => this.#finalizeRound1(id)); }

  async #finalizeRound1(id) {
    const j = await this.#load(id);
    assertCanAnswer(j, 1);
    const rules = await this.#rules(j);
    const r = j.rounds[0];
    const items = this.#items(r);
    const res = evaluateFirstRound(items, rules, this.triggers);
    const at = toIsoWithOffset(this.clock.now());
    r.answers = this.#answers(r, res.details, at);
    r.finalizedAt = at;
    r.score = res.score;
    delete r.draft;
    j.firstRoundScore = res.score;
    j.firstRoundVerdict = res.verdict;
    j.triggerIds = res.triggerIds;
    j.triggerNames = this.triggers.filter((t) => res.triggerIds.includes(t.id)).map((t) => t.name);
    if (res.verdict === OBSERVACAO) {
      const enriched = items.map((it, i) => ({ ...it, isFavorable: res.details[i].isFavorable }));
      const qs = selectSecondRound({ bank: this.bank, judgmentDate: j.localDate, firstRoundItems: enriched, firstScore: res.score, rules, rng: this.rng });
      j.status = STATUS.OBSERVATION;
      j.rounds.push({ round: 2, presentedAt: at, finalizedAt: null, questions: qs.map(snapshot), draft: {}, answers: [], score: null });
      j.observationPhrase = await this.#phrase(OBSERVACAO);
    } else {
      j.status = STATUS.COMPLETED;
      j.finalVerdict = res.verdict;
      j.finalScore = res.score;
      j.completedAt = at;
      j.phrase = await this.#phrase(res.verdict);
    }
    j.updatedAt = this.clock.now().toISOString();
    await this.db.put('judgments', j);
    return j;
  }

  finalizeRound2(id) { return this.#serial(() => this.#finalizeRound2(id)); }

  async #finalizeRound2(id) {
    const j = await this.#load(id);
    assertCanAnswer(j, 2);
    const rules = await this.#rules(j);
    const r = j.rounds[1];
    const res = evaluateSecondRound(j.firstRoundScore, this.#items(r), rules);
    const at = toIsoWithOffset(this.clock.now());
    r.answers = this.#answers(r, res.details, at);
    r.finalizedAt = at;
    r.score = res.roundScore;
    delete r.draft;
    j.status = STATUS.COMPLETED;
    j.finalVerdict = res.verdict;
    j.finalScore = res.total;
    j.completedAt = at;
    j.phrase = await this.#phrase(res.verdict);
    j.updatedAt = this.clock.now().toISOString();
    await this.db.put('judgments', j);
    return j;
  }

  /** Decisão pós-veredito: texto livre, não altera pontuação nem veredito. Editável só no próprio dia. */
  setNote(id, text) { return this.#serial(() => this.#setNote(id, text)); }

  async #setNote(id, text) {
    const j = await this.get(id);
    if (!j || !canEditNote(j, this.today())) throw new ImmutableJudgmentError('A decisão pós-veredito só pode ser registrada no dia do julgamento.');
    j.postVerdictNote = String(text || '').slice(0, 500).trim();
    j.updatedAt = this.clock.now().toISOString();
    await this.db.put('judgments', j);
    return j;
  }

  /**
   * Exclusão administrativa (confirmação dupla na interface).
   * O julgamento de HOJE não pode ser excluído: isso permitiria refazer o julgamento do dia.
   */
  deleteJudgments(ids) { return this.#serial(() => this.#deleteJudgments(ids)); }

  async #deleteJudgments(ids) {
    const today = this.today();
    return this.db.tx('judgments', 'readwrite', async (s) => {
      let n = 0;
      for (const id of ids) {
        const j = await req(s.judgments.get(id));
        if (!j || j.localDate >= today) continue;
        s.judgments.delete(id);
        n++;
      }
      return n;
    });
  }

  /**
   * Ferramenta de teste: apaga o julgamento de HOJE (qualquer status) para poder refazê-lo.
   * Exceção consciente à regra "um julgamento por dia", disponível só em Configurações → Reset e testes.
   */
  resetToday() {
    return this.#serial(async () => {
      const j = await this.getByDate(this.today());
      if (!j) return false;
      await this.db.delete('judgments', j.id);
      return true;
    });
  }

  async deleteAllHistory() {
    const all = await this.db.getAll('judgments');
    return this.deleteJudgments(all.map((j) => j.id));
  }
}
