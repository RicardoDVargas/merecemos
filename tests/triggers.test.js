import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTriggers } from '../src/domain/judgment/triggers.js';
import { evaluateFirstRound, evaluateSecondRound } from '../src/domain/judgment/verdict.js';
import { TRIGGERS } from '../src/data/questions/triggers.js';
import { DEFAULT_RULES } from '../src/domain/rules/rules.js';

const q = (id, category, occurrences, period = 'today', polarity = 'negative') => ({ id, category, occurrences, period, polarity });
const item = (question, unfavorable) => ({ question, answer: unfavorable === (question.polarity === 'negative') ? 'yes' : 'no' });

const combo = [
  item(q('a', 'lanches', ['hamburguer']), true),
  item(q('b', 'frituras', ['batata-frita']), true),
  item(q('c', 'bebidas', ['refrigerante']), true),
  item(q('d', 'doces', ['chocolate']), false),
  item(q('e', 'disciplina', ['atividade'], 'today', 'positive'), false),
  item(q('f', 'convivencia', ['briga']), false),
  item(q('g', 'industrializados', ['salgadinho']), false),
];

test('gatilho acionado condena automaticamente (mesmo que a pontuação desse OBSERVAÇÃO)', () => {
  const r = evaluateFirstRound(combo, DEFAULT_RULES, TRIGGERS);
  assert.equal(r.score, 100);
  assert.deepEqual(r.triggerIds, ['TRG-COMBO']);
  assert.equal(r.verdict, 'NAO_MERECEM');
  assert.equal(r.final, true); // encerra: sem 2ª rodada
});

test('gatilho nunca absolve: respostas favoráveis não acionam nada', () => {
  const allGood = combo.map((it) => item(it.question, false));
  const r = evaluateFirstRound(allGood, DEFAULT_RULES, TRIGGERS);
  assert.deepEqual(r.triggerIds, []);
  assert.equal(r.verdict, 'LIBERADOS');
});

test('cada condição exige uma resposta desfavorável diferente', () => {
  const t = [{ id: 'X', conditions: [{ categories: ['lanches'] }, { categories: ['lanches'] }] }];
  const one = [{ question: q('a', 'lanches', ['delivery']), isFavorable: false }];
  assert.deepEqual(evaluateTriggers(one, t), []);
  const two = [...one, { question: q('b', 'lanches', ['pizza']), isFavorable: false }];
  assert.deepEqual(evaluateTriggers(two, t), ['X']);
});

test('gatilho de reincidência respeita o período', () => {
  const items = [
    { question: q('L01', 'lanches', ['delivery'], 'today'), isFavorable: false },
    { question: q('L02', 'lanches', ['delivery'], 'yesterday'), isFavorable: false },
  ];
  assert.ok(evaluateTriggers(items, TRIGGERS).includes('TRG-DELIVERY'));
  assert.ok(!evaluateTriggers(items.slice(0, 1), TRIGGERS).includes('TRG-DELIVERY'));
});

test('gatilhos não atuam na 2ª rodada', () => {
  const r = evaluateSecondRound(100, combo.slice(0, 4).map((it) => item(it.question, false)), DEFAULT_RULES);
  assert.equal(r.triggerIds, undefined);
  assert.equal(r.verdict, 'LIBERADOS');
});
