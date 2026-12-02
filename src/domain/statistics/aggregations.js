// Estatísticas derivadas dinamicamente dos registros. Nada é armazenado pré-calculado.
import { addDays, monthKey, startOfWeek, weekdayOf } from '../../services/date/local-date.js';

export function inRange(localDate, range) {
  if (!range) return true;
  if (range.from && localDate < range.from) return false;
  if (range.to && localDate > range.to) return false;
  return true;
}

export function filterByRange(records, range) {
  return records.filter((r) => inRange(r.localDate, range));
}

/** Julgamentos que têm veredito final (concluídos). Expirados não têm resultado. */
export const isDecided = (j) => j.status === 'completed' && !!j.finalVerdict;

export function verdictProportion(judgments) {
  const decided = judgments.filter(isDecided);
  const liberados = decided.filter((j) => j.finalVerdict === 'LIBERADOS').length;
  const condenados = decided.filter((j) => j.finalVerdict === 'NAO_MERECEM').length;
  const caos = decided.filter((j) => j.finalVerdict === 'CAOS_DOMESTICO').length;
  const viaObservacao = decided.filter((j) => j.firstRoundVerdict === 'OBSERVACAO').length;
  const absolvidosNaSegunda = decided.filter((j) => j.firstRoundVerdict === 'OBSERVACAO' && j.finalVerdict === 'LIBERADOS').length;
  const porGatilho = decided.filter((j) => (j.triggerIds || []).length > 0).length;
  const naoConcluidos = judgments.filter((j) => j.status === 'expired').length;
  const total = decided.length;
  return {
    total, liberados, condenados, caos, viaObservacao, absolvidosNaSegunda, porGatilho, naoConcluidos,
    pctLiberados: total ? liberados / total : 0,
    pctCondenados: total ? (condenados + caos) / total : 0, // NÃO MERECEM + CAOS (toda condenação)
  };
}

function countVerdict(row, v) {
  if (v === 'LIBERADOS') row.liberados++;
  else if (v === 'CAOS_DOMESTICO') row.caos++;
  else row.condenados++;
}

export function countTemptations(temptations) {
  const c = { desire: 0, realized: 0, resisted: 0 };
  for (const t of temptations) c[t.type] = (c[t.type] || 0) + 1;
  return c;
}

/**
 * Conversão de vontades. Como vontades e realizações/resistências são registros SEPARADOS
 * (sem vínculo um a um), os indicadores são AGREGADOS no período:
 *  - realizações por vontade = realizações ÷ vontades
 *  - resistências por vontade = resistências ÷ vontades
 *  - taxa de resistência = resistências ÷ (realizações + resistências)  (desfechos registrados)
 * Não se afirma que uma vontade específica virou um pedido específico.
 */
export function conversion(temptations) {
  const c = countTemptations(temptations);
  const outcomes = c.realized + c.resisted;
  return {
    ...c,
    realizedPerDesire: c.desire ? c.realized / c.desire : null,
    resistedPerDesire: c.desire ? c.resisted / c.desire : null,
    resistanceRate: outcomes ? c.resisted / outcomes : null,
  };
}

export function byWeekday(judgments, temptations) {
  const rows = Array.from({ length: 7 }, (_, wd) => ({ weekday: wd, julgamentos: 0, liberados: 0, condenados: 0, caos: 0, desire: 0, realized: 0, resisted: 0 }));
  for (const j of judgments.filter(isDecided)) {
    const r = rows[weekdayOf(j.localDate)];
    r.julgamentos++;
    countVerdict(r, j.finalVerdict);
  }
  for (const t of temptations) rows[weekdayOf(t.localDate)][t.type]++;
  return rows;
}

export function temptationCategories(temptations) {
  const map = {};
  for (const t of temptations) {
    map[t.category] ??= { category: t.category, total: 0, desire: 0, realized: 0, resisted: 0 };
    map[t.category].total++;
    map[t.category][t.type]++;
  }
  return Object.values(map).sort((a, b) => b.total - a.total);
}

/** Categorias do julgamento com mais respostas desfavoráveis (comportamentos flagrados). */
export function judgmentCategories(judgments) {
  const map = {};
  for (const j of judgments) {
    for (const r of j.rounds || []) {
      for (const a of r.answers || []) {
        if (a.isFavorable === false) map[a.category] = (map[a.category] || 0) + 1;
      }
    }
  }
  return Object.entries(map).map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count);
}

/** Evolução por semana ('week', chave = segunda-feira) ou mês ('month', chave = AAAA-MM). */
export function evolution(judgments, temptations, granularity = 'week') {
  const keyOf = granularity === 'month' ? monthKey : startOfWeek;
  const map = {};
  const row = (k) => (map[k] ??= { key: k, liberados: 0, condenados: 0, caos: 0, desire: 0, realized: 0, resisted: 0 });
  for (const j of judgments.filter(isDecided)) countVerdict(row(keyOf(j.localDate)), j.finalVerdict);
  for (const t of temptations) row(keyOf(t.localDate))[t.type]++;
  return Object.values(map).sort((a, b) => a.key.localeCompare(b.key));
}

/** Mapa do calendário para um mês 'AAAA-MM'. Dias sem uso ficam sem julgamento (nada inventado). */
export function calendarMonth(month, judgments, temptations) {
  const [y, m] = month.split('-').map(Number);
  const first = `${month}-01`;
  const daysInMonth = new Date(y, m, 0).getDate();
  const jByDate = Object.fromEntries(judgments.filter((j) => j.localDate.startsWith(month)).map((j) => [j.localDate, j]));
  const days = [];
  for (let i = 0; i < daysInMonth; i++) {
    const d = addDays(first, i);
    const ts = temptations.filter((t) => t.localDate === d);
    const j = jByDate[d];
    days.push({
      localDate: d,
      weekday: weekdayOf(d),
      judgmentId: j?.id || null,
      verdict: j ? (j.status === 'completed' ? j.finalVerdict : j.status) : null,
      temptations: countTemptations(ts),
      temptationTotal: ts.length,
    });
  }
  return days;
}
