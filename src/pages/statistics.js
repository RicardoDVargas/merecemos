import { h, clear, pct, fill } from '../ui/dom.js';
import { barList, splitBar, stackedColumns, legend, COLORS } from '../ui/charts.js';
import { openDialog } from '../ui/dialog.js';
import { catLabel, dayTitle, tCatLabel } from '../ui/labels.js';
import { temptationRow } from './temptations.js';
import { addDays, formatDateBR, MONTHS, WEEKDAYS_SHORT } from '../services/date/local-date.js';
import { byWeekday, calendarMonth, conversion, evolution, filterByRange, judgmentCategories, temptationCategories, verdictProportion } from '../domain/statistics/aggregations.js';

const PERIODS = [['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias'], ['365', '12 meses'], ['all', 'Tudo'], ['custom', 'Período']];
let state = { period: '30', from: null, to: null, month: null, gran: 'week' }; // preservado entre visitas

export async function render(ctx) {
  const today = ctx.s.judgments.today();
  state.month ??= today.slice(0, 7);
  const [allJ, allT] = await Promise.all([ctx.s.judgments.listAll(), ctx.s.temptations.list()]);
  const root = h('div');

  const rangeOf = () => {
    if (state.period === 'all') return null;
    if (state.period === 'custom') return { from: state.from || undefined, to: state.to || undefined };
    return { from: addDays(today, -(Number(state.period) - 1)), to: today };
  };

  const draw = () => {
    const range = rangeOf();
    const J = filterByRange(allJ, range);
    const T = filterByRange(allT, range);
    const vp = verdictProportion(J);
    const cv = conversion(T);
    fill(root, 
      h('div', { class: 'chips', style: { marginBottom: '12px' } }, PERIODS.map(([k, label]) =>
        h('button', { class: 'chip', 'aria-pressed': String(state.period === k), onclick: () => { state.period = k; draw(); } }, label))),
      state.period === 'custom' ? h('div', { class: 'grid-2', style: { marginBottom: '12px' } },
        h('label', { class: 'field' }, h('span', null, 'De'), h('input', { type: 'date', value: state.from || '', onchange: (e) => { state.from = e.target.value; draw(); } })),
        h('label', { class: 'field' }, h('span', null, 'Até'), h('input', { type: 'date', value: state.to || '', onchange: (e) => { state.to = e.target.value; draw(); } }))) : null,
      h('p', { class: 'muted small' }, range ? `Período: ${range.from ? formatDateBR(range.from) : 'início'} a ${range.to ? formatDateBR(range.to) : 'hoje'}` : 'Período: todo o histórico'),

      h('div', { class: 'card' },
        h('h2', null, 'Vereditos'),
        vp.total ? splitBar([{ label: 'LIBERADOS', value: vp.liberados, color: COLORS.LIBERADOS }, { label: 'NÃO MERECEM', value: vp.condenados, color: COLORS.NAO_MERECEM }, { label: 'CAOS DOMÉSTICO', value: vp.caos, color: COLORS.CAOS_DOMESTICO }]) : h('p', { class: 'muted' }, 'Nenhum julgamento concluído no período.'),
        legend([['LIBERADOS', COLORS.LIBERADOS], ['NÃO MERECEM', COLORS.NAO_MERECEM], ['CAOS DOMÉSTICO', COLORS.CAOS_DOMESTICO]]),
        h('div', { class: 'kpis', style: { marginTop: '12px' } },
          kpi(vp.liberados, 'LIBERADOS', 'var(--green)'), kpi(vp.condenados, 'NÃO MERECEM', 'var(--red)'), kpi(vp.caos, 'CAOS DOMÉSTICO', 'var(--orange)'),
          kpi(vp.viaObservacao, 'passaram por OBSERVAÇÃO'), kpi(vp.absolvidosNaSegunda, 'absolvidos na 2ª rodada'), kpi(vp.porGatilho, 'condenações por gatilho')),
        h('p', { class: 'muted small', style: { margin: '10px 0 0' } }, `${vp.total} julgamento(s) concluído(s) no período.`),
        vp.naoConcluidos ? h('p', { class: 'muted small', style: { marginTop: '10px', marginBottom: 0 } }, `${vp.naoConcluidos} julgamento(s) não concluído(s) antes da meia-noite (sem veredito).`) : null),

      calendarCard(ctx, allJ, allT, today, draw),

      h('div', { class: 'card' },
        h('h2', null, 'Vontades e decisões'),
        h('div', { class: 'kpis' }, kpi(cv.desire, 'vontades', 'var(--yellow)'), kpi(cv.realized, 'realizações', 'var(--red)'), kpi(cv.resisted, 'resistências', 'var(--green)')),
        h('div', { style: { marginTop: '14px' } }, barList([
          { label: 'Realizações por vontade', value: cv.realizedPerDesire ?? 0, display: pct(cv.realizedPerDesire), color: COLORS.realized },
          { label: 'Resistências por vontade', value: cv.resistedPerDesire ?? 0, display: pct(cv.resistedPerDesire), color: COLORS.resisted },
          { label: 'Taxa de resistência', value: cv.resistanceRate ?? 0, display: pct(cv.resistanceRate), color: COLORS.neon },
        ], { max: Math.max(1, cv.realizedPerDesire ?? 0, cv.resistedPerDesire ?? 0) })),
        h('p', { class: 'muted small', style: { marginTop: '10px', marginBottom: 0 } },
          'Como ler: os registros são ocorrências separadas, sem vínculo um a um. “Por vontade” = total de realizações (ou resistências) ÷ total de vontades no período. ',
          'Taxa de resistência = resistências ÷ (realizações + resistências).')),

      h('div', { class: 'card' },
        h('h2', null, 'Por dia da semana'),
        stackedColumns(byWeekday(J, T).slice(1).concat(byWeekday(J, T).slice(0, 1)).map((r) => ({
          label: WEEKDAYS_SHORT[r.weekday],
          parts: [{ value: r.liberados, color: COLORS.LIBERADOS }, { value: r.condenados, color: COLORS.NAO_MERECEM }, { value: r.caos, color: COLORS.CAOS_DOMESTICO }],
        }))),
        legend([['LIBERADOS', COLORS.LIBERADOS], ['NÃO MERECEM', COLORS.NAO_MERECEM], ['CAOS', COLORS.CAOS_DOMESTICO]]),
        h('h3', { style: { marginTop: '16px' } }, 'Tentações'),
        stackedColumns(byWeekday(J, T).slice(1).concat(byWeekday(J, T).slice(0, 1)).map((r) => ({
          label: WEEKDAYS_SHORT[r.weekday],
          parts: [{ value: r.desire, color: COLORS.desire }, { value: r.realized, color: COLORS.realized }, { value: r.resisted, color: COLORS.resisted }],
        }))),
        legend([['Vontade', COLORS.desire], ['Realização', COLORS.realized], ['Resistência', COLORS.resisted]])),

      h('div', { class: 'card' },
        h('h2', null, 'Categorias mais frequentes'),
        h('h3', null, 'Tentações'),
        temptationCategories(T).length ? barList(temptationCategories(T).map((c) => ({ label: tCatLabel(c.category), value: c.total, color: COLORS.purple }))) : h('p', { class: 'muted' }, 'Sem registros no período.'),
        h('h3', { style: { marginTop: '16px' } }, 'Comportamentos flagrados no julgamento'),
        judgmentCategories(J).length ? barList(judgmentCategories(J).map((c) => ({ label: catLabel(c.category), value: c.count, color: COLORS.NAO_MERECEM }))) : h('p', { class: 'muted' }, 'Nenhuma resposta desfavorável no período.')),

      h('div', { class: 'card' },
        h('div', { class: 'spread' }, h('h2', { style: { margin: 0 } }, 'Evolução'),
          h('div', { class: 'chips' },
            h('button', { class: 'chip', 'aria-pressed': String(state.gran === 'week'), onclick: () => { state.gran = 'week'; draw(); } }, 'Semanal'),
            h('button', { class: 'chip', 'aria-pressed': String(state.gran === 'month'), onclick: () => { state.gran = 'month'; draw(); } }, 'Mensal'))),
        evolutionChart(J, T, state.gran)),

      h('a', { class: 'btn block', href: '#/historico' }, '📜 Histórico detalhado'));
  };
  draw();
  return root;
}

function kpi(value, label, color) {
  return h('div', { class: 'kpi' }, h('b', { style: color ? { color } : null }, value), h('span', null, label));
}

function evolutionChart(J, T, gran) {
  const rows = evolution(J, T, gran).slice(-12);
  if (!rows.length) return h('p', { class: 'muted', style: { marginTop: '10px' } }, 'Sem dados no período.');
  const label = (k) => (gran === 'month' ? `${MONTHS[Number(k.slice(5, 7)) - 1].slice(0, 3)}/${k.slice(2, 4)}` : `${k.slice(8, 10)}/${k.slice(5, 7)}`);
  return h('div', null,
    h('h3', { style: { marginTop: '12px' } }, 'Vereditos'),
    stackedColumns(rows.map((r) => ({ label: label(r.key), parts: [{ value: r.liberados, color: COLORS.LIBERADOS }, { value: r.condenados, color: COLORS.NAO_MERECEM }, { value: r.caos, color: COLORS.CAOS_DOMESTICO }] }))),
    h('h3', { style: { marginTop: '12px' } }, 'Tentações'),
    stackedColumns(rows.map((r) => ({ label: label(r.key), parts: [{ value: r.desire, color: COLORS.desire }, { value: r.realized, color: COLORS.realized }, { value: r.resisted, color: COLORS.resisted }] }))),
    legend([['Liberados', COLORS.LIBERADOS], ['Não merecem', COLORS.NAO_MERECEM], ['Caos', COLORS.CAOS_DOMESTICO], ['Vontade', COLORS.desire], ['Realização', COLORS.realized], ['Resistência', COLORS.resisted]]),
    gran === 'week' ? h('p', { class: 'muted small', style: { margin: '6px 0 0' } }, 'Cada coluna = semana iniciada na segunda-feira indicada.') : null);
}

function calendarCard(ctx, allJ, allT, today, redraw) {
  const [y, m] = state.month.split('-').map(Number);
  const days = calendarMonth(state.month, allJ, allT);
  const lead = (days[0].weekday + 6) % 7; // semana começa na segunda
  const shift = (n) => { const d = new Date(y, m - 1 + n, 1); state.month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; redraw(); };
  const openDay = async (d) => {
    if (d.judgmentId) return ctx.navigate(`/historico/${d.judgmentId}`);
    const ts = allT.filter((t) => t.localDate === d.localDate);
    await openDialog({ title: dayTitle(d.localDate), build: (close) => h('div', null,
      h('p', { class: 'muted' }, 'Dia sem julgamento. Nada foi presumido.'),
      ts.length ? h('ul', { class: 'list' }, ts.map((t) => temptationRow(ctx, t, { beforeEdit: () => close() }))) : h('p', null, 'Nenhuma tentação registrada.'),
      h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: () => close() }, 'Fechar'))) });
  };
  return h('div', { class: 'card' },
    h('h2', null, 'Calendário'),
    h('div', { class: 'cal-head' },
      h('button', { class: 'icon-btn', 'aria-label': 'Mês anterior', onclick: () => shift(-1) }, '◀'),
      h('b', null, `${MONTHS[m - 1]} ${y}`),
      h('button', { class: 'icon-btn', 'aria-label': 'Próximo mês', onclick: () => shift(1) }, '▶')),
    h('div', { class: 'cal' },
      ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((w) => h('div', { class: 'wd' }, w)),
      Array.from({ length: lead }, () => h('div', { class: 'day blank' })),
      days.map((d) => h('button', {
        class: `day ${d.verdict || ''}${d.localDate === today ? ' today' : ''}`,
        'aria-label': `${dayTitle(d.localDate)}: ${d.verdict ? d.verdict : 'sem julgamento'}, ${d.temptationTotal} tentações`,
        onclick: () => openDay(d),
      }, Number(d.localDate.slice(8)),
      d.temptationTotal ? h('span', { class: 'dots' },
        d.temptations.desire ? h('i', { style: { background: COLORS.desire } }) : null,
        d.temptations.realized ? h('i', { style: { background: COLORS.realized } }) : null,
        d.temptations.resisted ? h('i', { style: { background: COLORS.resisted } }) : null) : null))),
    legend([['Liberados', COLORS.LIBERADOS], ['Não merecem', COLORS.NAO_MERECEM], ['Caos', COLORS.CAOS_DOMESTICO], ['Vontade', COLORS.desire], ['Realização', COLORS.realized], ['Resistência', COLORS.resisted]]),
    h('p', { class: 'muted small', style: { margin: '6px 0 0' } }, 'Borda tracejada = julgamento não concluído. Dias vazios = sem julgamento.'));
}
