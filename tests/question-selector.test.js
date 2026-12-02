import test from 'node:test';
import assert from 'node:assert/strict';
import { selectFirstRound, BankConfigError, MAX_YESTERDAY_QUESTIONS, MAX_PER_KIND, MIN_KINDS, MAX_POSITIVE, MIN_POSITIVE } from '../src/domain/questions/question-selector.js';
import { selectSecondRound, secondRoundSize } from '../src/domain/questions/second-round-selector.js';
import { occurrenceKeys } from '../src/domain/questions/redundancy.js';
import { FIRST_ROUND_QUESTIONS } from '../src/data/questions/first-round.js';
import { SECOND_ROUND_QUESTIONS } from '../src/data/questions/second-round.js';
import { DEFAULT_RULES } from '../src/domain/rules/rules.js';
import { FOOD_CATEGORIES, LIFE_CATEGORIES } from '../src/data/categories.js';
import { evaluateSecondRound } from '../src/domain/judgment/verdict.js';
import { seeded } from './helpers.js';
import { addDays } from '../src/services/date/local-date.js';

const bank = [...FIRST_ROUND_QUESTIONS, ...SECOND_ROUND_QUESTIONS];
const D = '2026-12-02';

function check(qs, date) {
  assert.equal(qs.length, 7);
  assert.equal(new Set(qs.map((q) => q.id)).size, 7, 'sem duplicadas');
  const cats = {};
  qs.forEach((q) => { cats[q.category] = (cats[q.category] || 0) + 1; });
  assert.ok(Object.keys(cats).length >= 5, 'mínimo de 5 categorias');
  assert.ok(Math.max(...Object.values(cats)) <= 2, 'máximo de 2 por categoria');
  assert.equal(new Set(qs.map((q) => q.topic)).size, 7, 'um assunto por pergunta');
  const kinds = {};
  qs.forEach((q) => { kinds[q.kind] = (kinds[q.kind] || 0) + 1; });
  assert.ok(Object.keys(kinds).length >= MIN_KINDS, 'tipos variados');
  assert.ok(Math.max(...Object.values(kinds)) <= MAX_PER_KIND, 'no máximo 2 do mesmo tipo');
  assert.ok(qs.filter((q) => FOOD_CATEGORIES.includes(q.category)).length <= 3, 'no máximo 3 de comida');
  for (const c of LIFE_CATEGORIES) assert.ok(qs.some((q) => q.category === c), `falta a área ${c}`);
  const pos = qs.filter((q) => q.polarity === 'positive').length;
  assert.ok(pos >= MIN_POSITIVE && pos <= MAX_POSITIVE, `positivas: ${pos}`);
  const keys = qs.flatMap((q) => occurrenceKeys(q, date));
  assert.equal(new Set(keys).size, keys.length, 'sem redundância de ocorrência');
  assert.ok(qs.every((q) => q.period === 'today' || q.period === 'yesterday'));
  assert.ok(qs.filter((q) => q.period === 'yesterday').length <= MAX_YESTERDAY_QUESTIONS);
}

test('banco: ids únicos, campos obrigatórios, linguagem "O casal"', () => {
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
  for (const q of bank) {
    assert.ok(['negative', 'positive'].includes(q.polarity), q.id);
    assert.ok(q.text.endsWith('?'), q.id);
    assert.ok(q.category && q.round && Array.isArray(q.occurrences), q.id);
  }
  for (const q of FIRST_ROUND_QUESTIONS) assert.ok(q.kind && q.topic, `${q.id} sem tipo/assunto`);
  for (const q of FIRST_ROUND_QUESTIONS) assert.match(q.text, /^O casal /, q.id);
});

test('1ª rodada: invariantes em 500 sorteios', () => {
  const rng = seeded(42);
  for (let i = 0; i < 500; i++) check(selectFirstRound({ bank, judgmentDate: D, previous: null, rules: DEFAULT_RULES, rng }), D);
});

test('sem repetição em dias consecutivos e sem julgar de novo a mesma ocorrência de ontem', () => {
  const rng = seeded(3);
  for (let i = 0; i < 300; i++) {
    const y = selectFirstRound({ bank, judgmentDate: '2026-12-01', previous: null, rules: DEFAULT_RULES, rng });
    const previous = { localDate: '2026-12-01', questions: y.map((q) => ({ questionId: q.id, period: q.period, occurrences: q.occurrences })) };
    const t = selectFirstRound({ bank, judgmentDate: D, previous, rules: DEFAULT_RULES, rng });
    check(t, D);
    const yIds = new Set(y.map((q) => q.id));
    assert.ok(t.every((q) => !yIds.has(q.id)), 'nenhuma pergunta de ontem');
    const yKeys = new Set(y.flatMap((q) => occurrenceKeys(q, '2026-12-01')));
    assert.ok(t.every((q) => occurrenceKeys(q, D).every((k) => !yKeys.has(k))), 'sem dupla penalização entre dias');
  }
});

test('julgamento anterior que não é de ontem não bloqueia perguntas', () => {
  const previous = { localDate: '2026-11-20', questions: FIRST_ROUND_QUESTIONS.slice(0, 45).map((q) => ({ questionId: q.id, period: q.period, occurrences: q.occurrences })) };
  check(selectFirstRound({ bank, judgmentDate: D, previous, rules: DEFAULT_RULES, rng: seeded(1) }), D);
});

test('banco insuficiente gera erro controlado (não completa com duplicadas)', () => {
  assert.throws(() => selectFirstRound({ bank: FIRST_ROUND_QUESTIONS.slice(0, 5), judgmentDate: D, previous: null, rules: DEFAULT_RULES }), BankConfigError);
});

test('menos de 3 categorias elegíveis: aceita o que houver, sem falhar', () => {
  const two = FIRST_ROUND_QUESTIONS.filter((q) => ['lanches', 'bebidas', 'frituras'].includes(q.category));
  const qs = selectFirstRound({ bank: two, judgmentDate: D, previous: null, rules: DEFAULT_RULES, rng: seeded(9) });
  assert.equal(qs.length, 7);
});

test('tamanho da 2ª rodada sempre permite absolvição com a régua atual', () => {
  const rng = seeded(5);
  const sizes = new Set();
  for (let i = 0; i < 200; i++) {
    const n = secondRoundSize(-50, DEFAULT_RULES, rng);
    sizes.add(n);
    const allGood = Array.from({ length: n }, (_, k) => ({ question: { id: `x${k}`, polarity: 'negative' }, answer: 'no' }));
    assert.equal(evaluateSecondRound(-50, allGood, DEFAULT_RULES).verdict, 'LIBERADOS', `n=${n}`);
  }
  assert.deepEqual([...sizes].sort(), [3, 4, 5]);
  // A correção da v1.0 continua valendo para regras em que 3 perguntas não bastam:
  assert.equal(secondRoundSize(100, { secondRound: { ...DEFAULT_RULES.secondRound, releaseMax: 0 } }, () => 0), 4);
});

test('sem repetir perguntas dos últimos 3 julgamentos', () => {
  const rng = seeded(21);
  for (let i = 0; i < 200; i++) {
    const days = ['2026-11-29', '2026-11-30', '2026-12-01'];
    const recent = [];
    let previous = null;
    for (const d of days) {
      const qs = selectFirstRound({ bank, judgmentDate: d, previous, recent, rules: DEFAULT_RULES, rng });
      recent.push({ localDate: d, questionIds: qs.map((q) => q.id) });
      previous = { localDate: d, questions: qs.map((q) => ({ questionId: q.id, period: q.period, occurrences: q.occurrences })) };
    }
    const t = selectFirstRound({ bank, judgmentDate: D, previous, recent, rules: DEFAULT_RULES, rng });
    check(t, D);
    const used = new Set(recent.flatMap((r) => r.questionIds));
    assert.ok(t.every((q) => !used.has(q.id)), 'repetiu pergunta recente');
  }
});

test('variedade: vida do casal gira em 30 dias e comida em 60', () => {
  const rng = seeded(8);
  const recent = [];
  const seen = new Set();
  let previous = null;
  const cover = (pred) => { const all = FIRST_ROUND_QUESTIONS.filter(pred); return all.filter((q) => seen.has(q.id)).length / all.length; };
  for (let d = 0; d < 60; d++) {
    const date = addDays('2026-10-01', d);
    const qs = selectFirstRound({ bank, judgmentDate: date, previous, recent, rules: DEFAULT_RULES, rng });
    qs.forEach((q) => seen.add(q.id));
    recent.push({ localDate: date, questionIds: qs.map((q) => q.id) });
    previous = { localDate: date, questions: qs.map((q) => ({ questionId: q.id, period: q.period, occurrences: q.occurrences })) };
    if (d === 29) assert.ok(cover((q) => LIFE_CATEGORIES.includes(q.category)) >= 0.9, 'vida em 30 dias');
  }
  assert.ok(cover((q) => FOOD_CATEGORIES.includes(q.category)) >= 0.8, 'comida em 60 dias');
});

test('2ª rodada: 3 a 5 perguntas, contextualizadas, sem repetir ocorrências da 1ª', () => {
  const rng = seeded(11);
  for (let i = 0; i < 300; i++) {
    const r1 = selectFirstRound({ bank, judgmentDate: D, previous: null, rules: DEFAULT_RULES, rng });
    const items = r1.map((q, k) => ({ question: q, isFavorable: k >= 2 }));
    const r2 = selectSecondRound({ bank, judgmentDate: D, firstRoundItems: items, firstScore: -50, rules: DEFAULT_RULES, rng });
    assert.ok(r2.length >= 3 && r2.length <= 5);
    assert.equal(new Set(r2.map((q) => q.id)).size, r2.length);
    const unfavOcc = new Set(items.filter((x) => !x.isFavorable && x.question.period !== 'yesterday').flatMap((x) => x.question.occurrences));
    for (const q of r2) {
      assert.equal(q.round, 2);
      if (q.requires.length) assert.ok(q.requires.some((o) => unfavOcc.has(o)), `${q.id} fora de contexto`);
    }
    const asked = new Set(r1.flatMap((q) => occurrenceKeys(q, D)));
    assert.ok(r2.every((q) => occurrenceKeys(q, D).every((k) => !asked.has(k))));
    // prioriza perguntas contextualizadas quando existem
    const contextual = SECOND_ROUND_QUESTIONS.filter((q) => q.requires.some((o) => unfavOcc.has(o)));
    if (contextual.length >= 3) assert.ok(r2.some((q) => q.requires.length));
  }
});

test('2ª rodada não usa contexto de ontem para perguntas sobre hoje', () => {
  const friedYesterday = FIRST_ROUND_QUESTIONS.find((q) => q.category === 'frituras' && q.period === 'yesterday' && q.occurrences.includes('batata-frita'));
  const goodToday = FIRST_ROUND_QUESTIONS.filter((q) => q.period === 'today' && q.polarity === 'positive' && q.category !== 'frituras')
    .filter((q, i, arr) => arr.findIndex((x) => x.category === q.category) === i).slice(0, 6);
  assert.ok(friedYesterday && goodToday.length === 6);
  const items = [{ question: friedYesterday, isFavorable: false }, ...goodToday.map((q) => ({ question: q, isFavorable: true }))];
  for (let i = 0; i < 50; i++) {
    const r2 = selectSecondRound({ bank, judgmentDate: D, firstRoundItems: items, firstScore: -50, rules: DEFAULT_RULES, rng: seeded(i) });
    assert.ok(r2.every((q) => !q.requires.includes('batata-frita')), r2.map((q) => q.id).join());
  }
});
