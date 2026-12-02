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
  const r = evaluateSecondRound(-50, combo.slice(0, 4).map((it) => item(it.question, false)), DEFAULT_RULES);
  assert.equal(r.triggerIds, undefined);
  assert.equal(r.verdict, 'LIBERADOS');
});

// ---- Caos doméstico (parâmetro: pontos desfavoráveis >= 5 na 1ª rodada)
const seven = (unfav) => Array.from({ length: 7 }, (_, i) => ({
  question: { id: `c${i}`, polarity: i % 2 ? 'positive' : 'negative', category: `cat${i}`, period: 'today', occurrences: [`x${i}`] },
  answer: (i < unfav) === (i % 2 === 0) ? 'yes' : 'no',
}));

test('Caos doméstico: 5 respostas desfavoráveis dão o veredito CAOS DOMÉSTICO', () => {
  const r = evaluateFirstRound(seven(5), DEFAULT_RULES, []);
  assert.equal(r.unfavorablePoints, 500);
  assert.equal(r.chaos, true);
  assert.equal(r.verdict, 'CAOS_DOMESTICO');
  assert.equal(r.final, true);
});

test('Caos doméstico prevalece sobre gatilho secreto', () => {
  const t = [{ id: 'X', conditions: [{ categories: ['cat0'] }] }];
  assert.equal(evaluateFirstRound(seven(5), DEFAULT_RULES, t).verdict, 'CAOS_DOMESTICO');
});

test('Caos doméstico: 4 desfavoráveis não acionam (NÃO MERECEM pela pontuação)', () => {
  const r = evaluateFirstRound(seven(4), DEFAULT_RULES, []);
  assert.equal(r.chaos, false);
  assert.equal(r.verdict, 'NAO_MERECEM');
});

test('Caos doméstico usa só os pontos desfavoráveis (acertos não descontam)', () => {
  const rules = structuredClone(DEFAULT_RULES);
  rules.firstRound.chaosMin = 300;
  rules.firstRound.condemnMin = 600; // pontuação líquida de 3 erros (+1,00) não condenaria
  const r = evaluateFirstRound(seven(3), rules, []);
  assert.equal(r.score, 100);
  assert.equal(r.verdict, 'CAOS_DOMESTICO');
});

test('Caos doméstico é ajustável e validado', async () => {
  const { validateRules } = await import('../src/domain/rules/rules.js');
  const bad = structuredClone(DEFAULT_RULES); bad.firstRound.chaosMin = 0;
  assert.ok(validateRules(bad).errors.length);
  const never = structuredClone(DEFAULT_RULES); never.firstRound.chaosMin = 900;
  assert.ok(validateRules(never).warnings.some((w) => /Caos/.test(w)));
});

test('briga + gatos sozinhos não condenam mais automaticamente', () => {
  const items = [
    { question: { id: 'C01', polarity: 'negative', category: 'convivencia', period: 'today', occurrences: ['briga'] }, answer: 'yes' },
    { question: { id: 'C02', polarity: 'negative', category: 'convivencia', period: 'today', occurrences: ['gatos-negligencia'] }, answer: 'yes' },
    ...Array.from({ length: 5 }, (_, i) => ({ question: { id: `n${i}`, polarity: 'negative', category: 'doces', period: 'today', occurrences: [`z${i}`] }, answer: 'no' })),
  ];
  const r = evaluateFirstRound(items, DEFAULT_RULES, TRIGGERS);
  assert.deepEqual(r.triggerIds, []);
  assert.equal(r.verdict, 'OBSERVACAO'); // 2 erros = -0,50 -> 2ª rodada decide
});
