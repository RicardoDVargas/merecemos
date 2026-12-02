import test from 'node:test';
import assert from 'node:assert/strict';
import { isFavorable, scoreAnswer, scoreRound } from '../src/domain/judgment/scoring.js';
import { DEFAULT_RULES, formatPoints, observationScores, validateRules } from '../src/domain/rules/rules.js';

const R1 = DEFAULT_RULES.firstRound;
const R2 = DEFAULT_RULES.secondRound;

test('pergunta negativa: NÃO favorável (-0,50), SIM desfavorável (+1)', () => {
  assert.deepEqual(scoreAnswer('negative', 'no', R1), { favorable: true, points: -50 });
  assert.deepEqual(scoreAnswer('negative', 'yes', R1), { favorable: false, points: 100 });
});

test('pergunta positiva: SIM favorável (-0,50), NÃO desfavorável (+1)', () => {
  assert.deepEqual(scoreAnswer('positive', 'yes', R1), { favorable: true, points: -50 });
  assert.deepEqual(scoreAnswer('positive', 'no', R1), { favorable: false, points: 100 });
});

test('segunda rodada: favorável -0,25, desfavorável +1', () => {
  assert.equal(scoreAnswer('negative', 'no', R2).points, -25);
  assert.equal(scoreAnswer('positive', 'no', R2).points, 100);
});

test('rejeita resposta neutra ou polaridade desconhecida', () => {
  assert.throws(() => isFavorable('negative', 'talvez'));
  assert.throws(() => isFavorable('neutral', 'yes'));
});

test('soma em inteiros, sem erro de ponto flutuante', () => {
  const items = Array.from({ length: 7 }, (_, i) => ({ question: { id: `q${i}`, polarity: 'negative' }, answer: i < 3 ? 'yes' : 'no' }));
  const { total } = scoreRound(items, R1);
  assert.equal(total, 3 * 100 + 4 * -50); // +1,00
  assert.equal(formatPoints(total), '+1,00');
  assert.equal(formatPoints(-350), '-3,50');
  assert.equal(formatPoints(0), '0,00');
});

test('com as regras aprovadas, OBSERVAÇÃO só ocorre com exatamente 3 desfavoráveis (+1,00)', () => {
  assert.deepEqual(observationScores(DEFAULT_RULES), [100]);
});

test('validação de regras', () => {
  assert.deepEqual(validateRules(DEFAULT_RULES).errors, []);
  const bad = structuredClone(DEFAULT_RULES);
  bad.firstRound.favorable = 10;
  bad.firstRound.releaseMax = 300;
  const r = validateRules(bad);
  assert.ok(r.errors.length >= 2);
  const noAbsolve = structuredClone(DEFAULT_RULES);
  noAbsolve.secondRound.favorable = -10 * 0 - 25; // ok
  noAbsolve.firstRound.unfavorable = 175; // 3 desfav: 525-200=325 -> OBS; 5*-25 = -125 não absolve
  noAbsolve.firstRound.condemnMin = 400;
  assert.ok(validateRules(noAbsolve).warnings.length >= 1);
});
