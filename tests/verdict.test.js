import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyFirstRound, classifySecondRound, evaluateFirstRound, evaluateSecondRound } from '../src/domain/judgment/verdict.js';
import { DEFAULT_RULES, verdictByErrors } from '../src/domain/rules/rules.js';

const f = DEFAULT_RULES.firstRound;
const s = DEFAULT_RULES.secondRound;

test('régua aprovada: 0–1 erro LIBERADOS · 2 OBSERVAÇÃO · 3–4 NÃO MERECEM · 5+ CAOS', () => {
  assert.deepEqual(verdictByErrors(DEFAULT_RULES).map((r) => r.verdict), [
    'LIBERADOS', 'LIBERADOS', 'OBSERVACAO', 'NAO_MERECEM', 'NAO_MERECEM', 'CAOS_DOMESTICO', 'CAOS_DOMESTICO', 'CAOS_DOMESTICO',
  ]);
});

test('limites exatos da 1ª rodada (-1,00 / -0,75 / +0,75 / +1,00)', () => {
  assert.equal(classifyFirstRound(-350, f), 'LIBERADOS');
  assert.equal(classifyFirstRound(-100, f), 'LIBERADOS');
  assert.equal(classifyFirstRound(-75, f), 'OBSERVACAO');
  assert.equal(classifyFirstRound(75, f), 'OBSERVACAO');
  assert.equal(classifyFirstRound(100, f), 'NAO_MERECEM');
  assert.equal(classifyFirstRound(250, f), 'NAO_MERECEM');
});

test('2ª rodada: total até -1,00 libera; acima condena', () => {
  assert.equal(classifySecondRound(-100, s), 'LIBERADOS');
  assert.equal(classifySecondRound(-125, s), 'LIBERADOS');
  assert.equal(classifySecondRound(-75, s), 'NAO_MERECEM');
  assert.equal(classifySecondRound(0, s), 'NAO_MERECEM');
});

const mk = (n, unfav, extra = {}) => Array.from({ length: n }, (_, i) => ({
  question: { id: `q${i}`, polarity: 'negative', category: ['lanches', 'doces', 'disciplina', 'convivencia'][i % 4], period: 'today', occurrences: [`o${i}`], ...extra },
  answer: i < unfav ? 'yes' : 'no',
}));

test('1ª rodada sem gatilho, por quantidade de erros', () => {
  assert.equal(evaluateFirstRound(mk(7, 0), DEFAULT_RULES, []).verdict, 'LIBERADOS'); // -3,50
  assert.equal(evaluateFirstRound(mk(7, 1), DEFAULT_RULES, []).verdict, 'LIBERADOS'); // -2,00
  const obs = evaluateFirstRound(mk(7, 2), DEFAULT_RULES, []);
  assert.equal(obs.verdict, 'OBSERVACAO');
  assert.equal(obs.score, -50);
  assert.equal(obs.final, false);
  assert.equal(evaluateFirstRound(mk(7, 3), DEFAULT_RULES, []).verdict, 'NAO_MERECEM'); // +1,00
  assert.equal(evaluateFirstRound(mk(7, 4), DEFAULT_RULES, []).verdict, 'NAO_MERECEM'); // +2,50
  const caos = evaluateFirstRound(mk(7, 5), DEFAULT_RULES, []);
  assert.equal(caos.verdict, 'CAOS_DOMESTICO');
  assert.equal(caos.final, true);
});

test('o caso relatado pelo casal (2 erros) não libera mais direto', () => {
  assert.notEqual(evaluateFirstRound(mk(7, 2), DEFAULT_RULES, []).verdict, 'LIBERADOS');
});

test('exige exatamente 7 respostas', () => {
  assert.throws(() => evaluateFirstRound(mk(6, 0), DEFAULT_RULES, []));
});

test('2ª rodada a partir de OBSERVAÇÃO (-0,50): tudo favorável absolve, qualquer erro condena', () => {
  for (const n of [3, 4, 5]) {
    const ok = evaluateSecondRound(-50, mk(n, 0), DEFAULT_RULES);
    assert.equal(ok.verdict, 'LIBERADOS', `n=${n}`);
    assert.equal(ok.total, -50 - 25 * n);
    assert.equal(evaluateSecondRound(-50, mk(n, 1), DEFAULT_RULES).verdict, 'NAO_MERECEM', `n=${n}`);
  }
});

test('2ª rodada aceita apenas de 3 a 5 perguntas', () => {
  assert.throws(() => evaluateSecondRound(-50, mk(2, 0), DEFAULT_RULES));
  assert.throws(() => evaluateSecondRound(-50, mk(6, 0), DEFAULT_RULES));
});
