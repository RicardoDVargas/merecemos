import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyFirstRound, classifySecondRound, evaluateFirstRound, evaluateSecondRound } from '../src/domain/judgment/verdict.js';
import { DEFAULT_RULES } from '../src/domain/rules/rules.js';

const f = DEFAULT_RULES.firstRound;
const s = DEFAULT_RULES.secondRound;

test('limites exatos da 1ª rodada (0 / 0,25 / 1,75 / 2)', () => {
  assert.equal(classifyFirstRound(-350, f), 'LIBERADOS');
  assert.equal(classifyFirstRound(0, f), 'LIBERADOS');
  assert.equal(classifyFirstRound(25, f), 'OBSERVACAO');
  assert.equal(classifyFirstRound(175, f), 'OBSERVACAO');
  assert.equal(classifyFirstRound(200, f), 'NAO_MERECEM');
  assert.equal(classifyFirstRound(250, f), 'NAO_MERECEM');
});

test('2ª rodada: total exatamente zero libera; acima de zero condena', () => {
  assert.equal(classifySecondRound(0, s), 'LIBERADOS');
  assert.equal(classifySecondRound(-25, s), 'LIBERADOS');
  assert.equal(classifySecondRound(1, s), 'NAO_MERECEM');
});

const mk = (n, unfav, extra = {}) => Array.from({ length: n }, (_, i) => ({
  question: { id: `q${i}`, polarity: 'negative', category: ['lanches', 'doces', 'disciplina', 'convivencia'][i % 4], period: 'today', occurrences: [`o${i}`], ...extra },
  answer: i < unfav ? 'yes' : 'no',
}));

test('1ª rodada sem gatilho', () => {
  assert.equal(evaluateFirstRound(mk(7, 0), DEFAULT_RULES, []).verdict, 'LIBERADOS'); // -3,50
  assert.equal(evaluateFirstRound(mk(7, 2), DEFAULT_RULES, []).verdict, 'LIBERADOS'); // -0,50
  const obs = evaluateFirstRound(mk(7, 3), DEFAULT_RULES, []);
  assert.equal(obs.verdict, 'OBSERVACAO');
  assert.equal(obs.score, 100);
  assert.equal(obs.final, false);
  assert.equal(evaluateFirstRound(mk(7, 4), DEFAULT_RULES, []).verdict, 'NAO_MERECEM'); // +2,50
});

test('exige exatamente 7 respostas', () => {
  assert.throws(() => evaluateFirstRound(mk(6, 0), DEFAULT_RULES, []));
});

test('2ª rodada pode absolver com 4 favoráveis a partir de +1,00, e valores negativos somam', () => {
  const four = mk(4, 0);
  const r = evaluateSecondRound(100, four, DEFAULT_RULES);
  assert.equal(r.roundScore, -100);
  assert.equal(r.total, 0);
  assert.equal(r.verdict, 'LIBERADOS');
  const r5 = evaluateSecondRound(100, mk(5, 0), DEFAULT_RULES);
  assert.equal(r5.total, -25);
  assert.equal(r5.verdict, 'LIBERADOS');
  assert.equal(evaluateSecondRound(100, mk(4, 1), DEFAULT_RULES).verdict, 'NAO_MERECEM');
});

test('2ª rodada aceita apenas de 3 a 5 perguntas', () => {
  assert.throws(() => evaluateSecondRound(100, mk(2, 0), DEFAULT_RULES));
  assert.throws(() => evaluateSecondRound(100, mk(6, 0), DEFAULT_RULES));
});
