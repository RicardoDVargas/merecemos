// Gráficos simples em HTML/CSS (leves, legíveis em tela pequena, funcionam offline).
import { h } from './dom.js';

export const COLORS = { LIBERADOS: '#3dff8f', NAO_MERECEM: '#ff2e55', CAOS_DOMESTICO: '#ff8a1f', desire: '#ffe14d', realized: '#ff2e55', resisted: '#3dff8f', purple: '#a259ff', neon: '#38f9d7' };

/** Barras horizontais: rows [{label, value, color}] */
export function barList(rows, { max } = {}) {
  const m = max ?? Math.max(1, ...rows.map((r) => r.value));
  return h('div', { class: 'bars' }, rows.map((r) => h('div', { class: 'bar-row' },
    h('span', null, r.label),
    h('div', { class: 'bar-track', role: 'img', 'aria-label': `${r.label}: ${r.value}` },
      h('div', { class: 'bar-fill', style: { width: `${(r.value / m) * 100}%`, background: r.color || COLORS.purple } })),
    h('span', { class: 'bar-val' }, r.display ?? r.value))));
}

/** Barra dividida em proporções: parts [{label, value, color}] */
export function splitBar(parts) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (!total) return h('div', { class: 'split' });
  return h('div', { class: 'split', role: 'img', 'aria-label': parts.map((p) => `${p.label}: ${p.value}`).join(', ') },
    parts.filter((p) => p.value).map((p) => h('div', { style: { width: `${(p.value / total) * 100}%`, background: p.color } }, `${Math.round((p.value / total) * 100)}%`)));
}

/** Colunas empilhadas: rows [{label, parts:[{value, color}]}] */
export function stackedColumns(rows) {
  const max = Math.max(1, ...rows.map((r) => r.parts.reduce((s, p) => s + p.value, 0)));
  return h('div', { class: 'columns' }, rows.map((r) => {
    const tot = r.parts.reduce((s, p) => s + p.value, 0);
    return h('div', { class: 'col', title: `${r.label}: ${tot}` },
      h('div', { class: 'stackcol', style: { height: `${(tot / max) * 100}%` } },
        r.parts.filter((p) => p.value).map((p) => h('div', { style: { flex: String(p.value), background: p.color } }))),
      h('span', { class: 'lbl' }, r.label));
  }));
}

export function legend(items) {
  return h('div', { class: 'legend' }, items.map(([label, color]) => h('span', null, h('i', { style: { background: color } }), label)));
}
