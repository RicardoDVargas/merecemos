import test from 'node:test';
import assert from 'node:assert/strict';
import { byWeekday, calendarMonth, conversion, evolution, filterByRange, judgmentCategories, temptationCategories, verdictProportion } from '../src/domain/statistics/aggregations.js';

const J = (localDate, finalVerdict, extra = {}) => ({ id: localDate, localDate, status: 'completed', finalVerdict, firstRoundVerdict: finalVerdict, triggerIds: [], rounds: [], ...extra });
const T = (localDate, type, category = 'bebidas') => ({ id: `${localDate}-${type}-${Math.random()}`, localDate, type, category });

const judgments = [
  J('2026-11-30', 'LIBERADOS'),
  J('2026-12-01', 'NAO_MERECEM', { triggerIds: ['TRG-COMBO'], rounds: [{ answers: [{ category: 'lanches', isFavorable: false }, { category: 'doces', isFavorable: true }] }] }),
  J('2026-12-02', 'LIBERADOS', { firstRoundVerdict: 'OBSERVACAO' }),
  { id: 'x', localDate: '2026-12-03', status: 'expired', finalVerdict: null, firstRoundVerdict: null, rounds: [] },
];
const temptations = [T('2026-12-01', 'desire'), T('2026-12-01', 'desire'), T('2026-12-01', 'realized'), T('2026-12-02', 'resisted', 'doces_sobremesas'), T('2026-12-05', 'desire', 'outros')];

test('proporção de resultados ignora não concluídos', () => {
  const p = verdictProportion(judgments);
  assert.equal(p.total, 3);
  assert.equal(p.liberados, 2);
  assert.equal(p.condenados, 1);
  assert.equal(p.absolvidosNaSegunda, 1);
  assert.equal(p.porGatilho, 1);
  assert.equal(p.naoConcluidos, 1);
});

test('conversão agregada com denominadores claros', () => {
  const c = conversion(temptations);
  assert.equal(c.desire, 3);
  assert.equal(c.realizedPerDesire, 1 / 3);
  assert.equal(c.resistanceRate, 1 / 2);
  assert.equal(conversion([]).realizedPerDesire, null);
});

test('filtros por período', () => {
  const r = { from: '2026-12-01', to: '2026-12-02' };
  assert.equal(filterByRange(judgments, r).length, 2);
  assert.equal(filterByRange(temptations, r).length, 4);
});

test('dia da semana, categorias e evolução', () => {
  const wd = byWeekday(judgments, temptations);
  assert.equal(wd[2].condenados, 1); // 01/12/2026 é terça
  assert.equal(wd[2].desire, 2);
  assert.equal(temptationCategories(temptations)[0].category, 'bebidas');
  assert.deepEqual(judgmentCategories(judgments), [{ category: 'lanches', count: 1 }]);
  const w = evolution(judgments, temptations, 'week');
  assert.equal(w[0].key, '2026-11-30');
  assert.equal(w[0].liberados, 2);
  assert.equal(evolution(judgments, temptations, 'month').length, 2);
});

test('calendário: dias sem uso ficam sem resultado; tentações aparecem sem inventar julgamento', () => {
  const days = calendarMonth('2026-12', judgments, temptations);
  assert.equal(days.length, 31);
  const d5 = days.find((d) => d.localDate === '2026-12-05');
  assert.equal(d5.verdict, null);
  assert.equal(d5.temptationTotal, 1);
  assert.equal(days.find((d) => d.localDate === '2026-12-03').verdict, 'expired');
  assert.equal(days.find((d) => d.localDate === '2026-12-10').verdict, null);
});
