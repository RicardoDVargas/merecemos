// Datas locais. NUNCA usar toISOString() para obter a "data do dia":
// ela converte para UTC e muda o dia em fusos negativos (ex.: 22h em Brasília).

export const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const pad = (n) => String(n).padStart(2, '0');

/** 'AAAA-MM-DD' no fuso local do aparelho. */
export function toLocalDate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isValidLocalDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseLocalDate(s);
  return toLocalDate(d) === s;
}

/** Converte 'AAAA-MM-DD' para Date ao meio-dia local (evita problemas de horário de verão). */
export function parseLocalDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(localDate, n) {
  const d = parseLocalDate(localDate);
  d.setDate(d.getDate() + n);
  return toLocalDate(d);
}

/** Diferença em dias de calendário (b - a). */
export function diffDays(a, b) {
  return Math.round((parseLocalDate(b) - parseLocalDate(a)) / 86400000);
}

/** 0 = domingo ... 6 = sábado */
export function weekdayOf(localDate) {
  return parseLocalDate(localDate).getDay();
}

export function weekdayName(localDate) {
  return WEEKDAYS[weekdayOf(localDate)];
}

/** ISO 8601 com deslocamento local, ex.: 2026-12-02T21:15:03-03:00 */
export function toIsoWithOffset(date = new Date()) {
  const off = -date.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const abs = Math.abs(off);
  return `${toLocalDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

export function timeZoneName() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'local'; } catch { return 'local'; }
}

/** 'HH:MM' local a partir de ISO. */
export function timeOf(iso) {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** '02/12/2026' */
export function formatDateBR(localDate) {
  const [y, m, d] = localDate.split('-');
  return `${d}/${m}/${y}`;
}

/** Segunda-feira da semana de localDate (semana ISO: seg–dom). */
export function startOfWeek(localDate) {
  const wd = weekdayOf(localDate);
  return addDays(localDate, wd === 0 ? -6 : 1 - wd);
}

export function monthKey(localDate) {
  return localDate.slice(0, 7);
}

/**
 * Lê 'AAAA-MM-DDTHH:MM' (valor de <input type=datetime-local>) como horário LOCAL.
 * Não usar new Date(texto): versões do Safari interpretavam esse formato como UTC.
 */
export function parseLocalDateTime(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(v || '');
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0), 0);
}
