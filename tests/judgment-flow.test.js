import test from 'node:test';
import assert from 'node:assert/strict';
import { makeApp, answerAll } from './helpers.js';
import { ImmutableJudgmentError } from '../src/domain/judgment/immutability.js';
import { DayChangedError } from '../src/services/judgment-service.js';

test('fluxo: iniciar, responder 7, finalizar; resultado só após finalizar; bloqueio', async () => {
  const app = await makeApp();
  assert.equal((await app.judgments.todayState()).state, 'available');
  const j = await app.judgments.startToday();
  assert.equal(j.rounds[0].questions.length, 7);
  assert.equal(j.firstRoundVerdict, null);
  assert.equal((await app.judgments.todayState()).state, 'in_progress');
  // recarregar não sorteia outras perguntas
  const again = await app.judgments.startToday();
  assert.equal(again.id, j.id);
  // finalização incompleta é impedida
  await app.judgments.saveDraftAnswer(j.id, 1, j.rounds[0].questions[0].questionId, 'no');
  await assert.rejects(app.judgments.finalizeRound1(j.id), /Responda todas/);
  await answerAll(app.judgments, j, 1, () => true);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.status, 'completed');
  assert.equal(done.finalVerdict, 'LIBERADOS');
  assert.equal(done.firstRoundScore, -350);
  assert.ok(done.phrase?.text);
  assert.equal(done.rounds[0].answers.length, 7);
  assert.ok(done.rounds[0].answers.every((a) => a.questionTextSnapshot));
  // respostas bloqueadas e nova avaliação no mesmo dia impedida
  await assert.rejects(app.judgments.saveDraftAnswer(j.id, 1, j.rounds[0].questions[0].questionId, 'yes'), ImmutableJudgmentError);
  await assert.rejects(app.judgments.finalizeRound1(j.id), ImmutableJudgmentError);
  assert.equal((await app.judgments.startToday()).id, j.id);
});

test('OBSERVAÇÃO libera a 2ª rodada, que pode absolver; depois tudo bloqueado', async () => {
  // Procura uma seed cuja 1ª rodada não acione gatilho com 3 desfavoráveis
  for (let seed = 1; seed < 50; seed++) {
    const app = await makeApp('2026-12-02T10:00:00', { seed, triggers: [] });
    const j = await app.judgments.startToday();
    let k = 0;
    await answerAll(app.judgments, j, 1, () => k++ >= 2);
    const obs = await app.judgments.finalizeRound1(j.id);
    assert.equal(obs.status, 'observation');
    assert.equal(obs.firstRoundVerdict, 'OBSERVACAO');
    assert.equal(obs.finalVerdict, null);
    assert.ok(obs.rounds[1].questions.length >= 3 && obs.rounds[1].questions.length <= 5);
    await assert.rejects(app.judgments.saveDraftAnswer(j.id, 1, j.rounds[0].questions[0].questionId, 'no'), ImmutableJudgmentError);
    await answerAll(app.judgments, obs, 2, () => true);
    const fin = await app.judgments.finalizeRound2(j.id);
    assert.equal(fin.status, 'completed');
    assert.equal(fin.finalVerdict, 'LIBERADOS');
    assert.ok(fin.finalScore <= 0);
    await assert.rejects(app.judgments.saveDraftAnswer(j.id, 2, fin.rounds[1].questions[0].questionId, 'no'), ImmutableJudgmentError);
    return;
  }
});

test('2ª rodada condena com qualquer desfavorável', async () => {
  const app = await makeApp('2026-12-02T10:00:00', { triggers: [] });
  const j = await app.judgments.startToday();
  let k = 0;
  await answerAll(app.judgments, j, 1, () => k++ >= 2);
  const obs = await app.judgments.finalizeRound1(j.id);
  let m = 0;
  await answerAll(app.judgments, obs, 2, () => m++ > 0);
  const fin = await app.judgments.finalizeRound2(j.id);
  assert.equal(fin.finalVerdict, 'NAO_MERECEM');
});

test('2ª rodada não é liberada fora de OBSERVAÇÃO', async () => {
  const app = await makeApp();
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => false);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.finalVerdict, 'CAOS_DOMESTICO');
  assert.equal(done.rounds.length, 1);
  await assert.rejects(app.judgments.finalizeRound2(j.id), ImmutableJudgmentError);
});

test('virada do dia: julgamento aberto expira sem veredito; novo dia tem novo ciclo', async () => {
  const app = await makeApp('2026-12-02T23:58:00');
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => true);
  app.clock.set('2026-12-03T00:01:00');
  await assert.rejects(app.judgments.finalizeRound1(j.id), DayChangedError);
  const old = await app.judgments.get(j.id);
  assert.equal(old.status, 'expired');
  assert.equal(old.finalVerdict, null);
  assert.equal((await app.judgments.todayState()).state, 'available');
  const novo = await app.judgments.startToday();
  assert.notEqual(novo.id, j.id);
  assert.equal(novo.localDate, '2026-12-03');
  assert.deepEqual(novo.rounds[0].draft, {}); // não reaproveita respostas
  // perguntas de ontem não se repetem
  const yIds = new Set(j.rounds[0].questions.map((q) => q.questionId));
  assert.ok(novo.rounds[0].questions.every((q) => !yIds.has(q.questionId)));
});

test('dias sem uso não geram julgamento', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  app.clock.set('2026-12-09T10:00:00');
  await app.judgments.expireStale();
  assert.equal((await app.judgments.listAll()).length, 0);
});

test('nota pós-veredito: não altera veredito, só no dia', async () => {
  const app = await makeApp();
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => false);
  const done = await app.judgments.finalizeRound1(j.id);
  const noted = await app.judgments.setNote(j.id, 'Pedimos mesmo assim.');
  assert.equal(noted.postVerdictNote, 'Pedimos mesmo assim.');
  assert.equal(noted.finalVerdict, done.finalVerdict);
  assert.equal(noted.finalScore, done.finalScore);
  app.clock.set('2026-12-03T09:00:00');
  await assert.rejects(app.judgments.setNote(j.id, 'mudou'), ImmutableJudgmentError);
});

test('exclusão: só julgamentos de dias anteriores; hoje não pode ser refeito', async () => {
  const app = await makeApp('2026-12-01T10:00:00');
  const a = await app.judgments.startToday();
  await answerAll(app.judgments, a, 1, () => true);
  await app.judgments.finalizeRound1(a.id);
  app.clock.set('2026-12-02T10:00:00');
  const b = await app.judgments.startToday();
  await answerAll(app.judgments, b, 1, () => true);
  await app.judgments.finalizeRound1(b.id);
  assert.equal(await app.judgments.deleteAllHistory(), 1);
  const rest = await app.judgments.listAll();
  assert.deepEqual(rest.map((j) => j.id), [b.id]);
});

test('regras alteradas valem só no dia seguinte e não alteram julgamentos antigos', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  const j = await app.judgments.startToday();
  const proposal = structuredClone((await app.settings.rulesStatus()).active);
  proposal.firstRound.favorable = -100;
  const rec = await app.settings.scheduleRules(proposal);
  assert.equal(rec.effectiveDate, '2026-12-03');
  assert.equal((await app.settings.rulesStatus()).active.version, 1);
  await answerAll(app.judgments, j, 1, () => true);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.rulesVersion, 1);
  assert.equal(done.firstRoundScore, -350); // ainda -0,50 por resposta
  app.clock.set('2026-12-03T08:00:00');
  const j2 = await app.judgments.startToday();
  assert.equal(j2.rulesVersion, rec.version);
  await answerAll(app.judgments, j2, 1, () => true);
  assert.equal((await app.judgments.finalizeRound1(j2.id)).firstRoundScore, -700);
  assert.equal((await app.judgments.get(j.id)).firstRoundScore, -350);
});

test('frases: personalizadas entram na seleção e respeitam a categoria', async () => {
  const app = await makeApp('2026-12-02T10:00:00', { systemPhrases: [] });
  await app.phrases.create({ text: 'Só liberação', category: 'release' });
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => false);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.finalVerdict, 'CAOS_DOMESTICO');
  assert.equal(done.phrase, null); // frase de liberação não aparece em condenação
});

test('respostas dadas em paralelo (toques rápidos) não se perdem', async () => {
  const app = await makeApp();
  const j = await app.judgments.startToday();
  await Promise.all(j.rounds[0].questions.map((q) => app.judgments.saveDraftAnswer(j.id, 1, q.questionId, 'no')));
  const saved = await app.judgments.get(j.id);
  assert.equal(Object.keys(saved.rounds[0].draft).length, 7);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.status === 'completed' || done.status === 'observation', true);
});

test('frases de OBSERVAÇÃO não se repetem em dias seguidos', async () => {
  const app = await makeApp('2026-12-01T10:00:00', { triggers: [] });
  const seen = [];
  for (let d = 1; d <= 3; d++) {
    app.clock.set(`2026-12-0${d}T10:00:00`);
    const j = await app.judgments.startToday();
    let k = 0;
    await answerAll(app.judgments, j, 1, () => k++ >= 2);
    seen.push((await app.judgments.finalizeRound1(j.id)).observationPhrase.id);
  }
  assert.equal(new Set(seen).size, 3, seen.join());
});

test('resposta gravada na virada não ressuscita julgamento expirado', async () => {
  const app = await makeApp('2026-12-02T23:59:59');
  const j = await app.judgments.startToday();
  const q = j.rounds[0].questions[0].questionId;
  const save = app.judgments.saveDraftAnswer(j.id, 1, q, 'no');
  app.clock.set('2026-12-03T00:00:01');
  const exp = app.judgments.expireStale();
  await Promise.allSettled([save, exp]);
  await app.judgments.expireStale();
  assert.equal((await app.judgments.get(j.id)).status, 'expired');
});

test('veredito final após OBSERVAÇÃO continua alternando sistema/casal', async () => {
  const app = await makeApp('2026-12-01T10:00:00', { triggers: [] });
  await app.phrases.create({ text: 'Frase do casal A', category: 'any' });
  await app.phrases.create({ text: 'Frase do casal B', category: 'any' });
  const sources = [];
  for (let d = 1; d <= 4; d++) {
    app.clock.set(`2026-12-0${d}T10:00:00`);
    const j = await app.judgments.startToday();
    let k = 0;
    await answerAll(app.judgments, j, 1, () => k++ >= 2);
    const obs = await app.judgments.finalizeRound1(j.id);
    await answerAll(app.judgments, obs, 2, () => true);
    sources.push((await app.judgments.finalizeRound2(j.id)).phrase.source);
  }
  assert.ok(sources.includes('system') && sources.includes('custom'), sources.join());
});

test('regras antigas gravadas sem o parâmetro do Caos recebem o padrão', async () => {
  const app = await makeApp();
  const v1 = await app.db.get('rules_versions', 1);
  delete v1.firstRound.chaosMin;
  await app.db.put('rules_versions', v1);
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => false);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.finalVerdict, 'CAOS_DOMESTICO');
});


test('aparelho com regras antigas recebe a régua nova automaticamente (só para julgamentos novos)', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  // simula instalação antiga: v1 sem revisão, com a régua antiga
  const v1 = await app.db.get('rules_versions', 1);
  delete v1.revision;
  v1.firstRound = { ...v1.firstRound, releaseMax: 0, condemnMin: 200 };
  v1.secondRound = { ...v1.secondRound, releaseMax: 0 };
  await app.db.put('rules_versions', v1);
  const old = await app.judgments.startToday(); // começou antes da atualização
  await app.settings.init(); // app atualizado abre
  await app.settings.init(); // idempotente
  const versions = await app.db.getAll('rules_versions');
  assert.equal(versions.length, 2);
  assert.equal(versions[1].firstRound.releaseMax, -100);
  assert.equal(versions[1].effectiveDate, '2026-12-02');
  assert.equal((await app.judgments.get(old.id)).rulesVersion, 1); // julgamento em andamento mantém a regra antiga
  app.clock.set('2026-12-03T10:00:00');
  assert.equal((await app.judgments.startToday()).rulesVersion, 2);
});

test('atualização da régua preserva regras personalizadas e mudanças agendadas', async () => {
  const { upgradeRules } = await import('../src/services/settings-service.js');
  const app = await makeApp('2026-12-02T10:00:00');
  const v1 = await app.db.get('rules_versions', 1);
  delete v1.revision;
  v1.firstRound = { ...v1.firstRound, releaseMax: 0, condemnMin: 200, minCategories: 3, maxPerCategory: 3 };
  v1.secondRound = { ...v1.secondRound, releaseMax: 0 };
  await app.db.put('rules_versions', v1);
  // personalizada pelo casal (vigente) e outra agendada para amanhã
  await app.db.put('rules_versions', { ...v1, version: 2, effectiveDate: '2026-11-20', firstRound: { ...v1.firstRound, favorable: -75 } });
  await app.db.put('rules_versions', { ...v1, version: 3, effectiveDate: '2026-12-03', firstRound: { ...v1.firstRound, favorable: -25 } });
  await app.settings.init();
  const today = await app.settings.rulesFor('2026-12-02');
  assert.equal(today.firstRound.favorable, -75, 'personalização mantida');
  assert.equal(today.firstRound.minCategories, 5, 'variedade aplicada');
  const tomorrow = await app.settings.rulesFor('2026-12-03');
  assert.equal(tomorrow.firstRound.favorable, -25, 'agendamento mantido');
  assert.equal(upgradeRules(v1).firstRound.releaseMax, -100, 'régua antiga padrão vira a nova');
});

test('dias de Caos da versão anterior viram o veredito CAOS DOMÉSTICO', async () => {
  const app = await makeApp();
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => false);
  const done = await app.judgments.finalizeRound1(j.id);
  await app.db.put('judgments', { ...done, finalVerdict: 'NAO_MERECEM', firstRoundVerdict: 'NAO_MERECEM', triggerIds: ['TRG-CAOS'], triggerNames: ['Caos doméstico'] });
  await app.settings.init();
  const after = await app.judgments.get(j.id);
  assert.equal(after.finalVerdict, 'CAOS_DOMESTICO');
  assert.deepEqual(after.triggerIds, []);
});

test('nenhuma pergunta complementar repete uma ocorrência já perguntada na 1ª rodada', async () => {
  const { selectFirstRound } = await import('../src/domain/questions/question-selector.js');
  const { selectSecondRound } = await import('../src/domain/questions/second-round-selector.js');
  const { occurrenceKeys } = await import('../src/domain/questions/redundancy.js');
  const { DEFAULT_BANK } = await import('../src/services/judgment-service.js');
  const { DEFAULT_RULES } = await import('../src/domain/rules/rules.js');
  const { seeded } = await import('./helpers.js');
  const rng = seeded(77);
  for (let i = 0; i < 400; i++) {
    const r1 = selectFirstRound({ bank: DEFAULT_BANK, judgmentDate: '2026-12-02', previous: null, rules: DEFAULT_RULES, rng });
    const items = r1.map((q) => ({ question: q, isFavorable: rng() > 0.4 }));
    const r2 = selectSecondRound({ bank: DEFAULT_BANK, judgmentDate: '2026-12-02', firstRoundItems: items, firstScore: -50, rules: DEFAULT_RULES, rng });
    const asked = new Set(r1.flatMap((q) => occurrenceKeys(q, '2026-12-02')));
    const texts = new Set(r1.map((q) => q.text));
    for (const q of r2) {
      assert.ok(occurrenceKeys(q, '2026-12-02').every((k) => !asked.has(k)), q.id);
      assert.ok(!texts.has(q.text), `texto repetido: ${q.text}`);
    }
  }
});

test('refazer o julgamento de hoje: apaga só o de hoje e permite julgar de novo', async () => {
  const app = await makeApp('2026-12-01T10:00:00');
  const y = await app.judgments.startToday();
  await answerAll(app.judgments, y, 1, () => true);
  await app.judgments.finalizeRound1(y.id);
  app.clock.set('2026-12-02T10:00:00');
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => true);
  await app.judgments.finalizeRound1(j.id);
  await app.temptations.create({ type: 'desire', category: 'bebidas' });
  assert.equal(await app.judgments.resetToday(), true);
  assert.equal((await app.judgments.todayState()).state, 'available');
  assert.ok(await app.judgments.get(y.id), 'ontem preservado');
  assert.equal((await app.temptations.list()).length, 1, 'tentações preservadas');
  const again = await app.judgments.startToday();
  assert.notEqual(again.id, j.id);
  assert.equal(await app.judgments.resetToday(), true);
  assert.equal(await app.judgments.resetToday(), false);
});
