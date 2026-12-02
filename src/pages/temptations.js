import { h, clear, fill } from '../ui/dom.js';
import { openDialog } from '../ui/dialog.js';
import { TEMPTATION_CATEGORIES, TEMPTATION_TYPES } from '../data/categories.js';
import { dayTitle, tCatIcon, tCatLabel, tTypeLabel } from '../ui/labels.js';
import { parseLocalDateTime, timeOf, toIsoWithOffset } from '../services/date/local-date.js';

const TYPE_ICONS = { desire: '🤤', realized: '🍽️', resisted: '🛡️' };
const PAGE = 40;

/** Converte ISO para valor de <input type=datetime-local> no fuso local. */
function toInputValue(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const fromInputValue = (v) => toIsoWithOffset(parseLocalDateTime(v));

function typeGrid(selected, onPick) {
  return h('div', { class: 'type-grid', role: 'group', 'aria-label': 'Tipo de ocorrência' },
    Object.entries(TEMPTATION_TYPES).map(([k, t]) => h('button', {
      class: `type-btn ${k}`, 'aria-pressed': String(selected === k),
      onclick: (e) => { e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); onPick(k); },
    }, h('span', { class: 'ico' }, TYPE_ICONS[k]), t.label)));
}

function catGrid(selected, onPick) {
  return h('div', { class: 'cat-grid', role: 'group', 'aria-label': 'Categoria' },
    Object.entries(TEMPTATION_CATEGORIES).map(([k, c]) => h('button', {
      class: 'cat-btn', 'aria-pressed': String(selected === k),
      onclick: (e) => { e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); onPick(k); },
    }, h('span', null, c.icon), c.label)));
}

export async function openEditDialog(ctx, t) {
  const state = { type: t.type, category: t.category, when: toInputValue(t.occurredAt) };
  const originalWhen = state.when;
  const auditBox = h('div');
  const saved = await openDialog({
    title: 'Corrigir registro',
    build: (close) => {
      const when = h('input', { type: 'datetime-local', value: state.when, max: toInputValue(new Date().toISOString()), onchange: (e) => { state.when = e.target.value; } });
      return h('div', null,
        h('p', { class: 'muted small' }, 'A correção altera este mesmo registro e fica guardada na trilha de auditoria. Registros de tentação não podem ser excluídos.'),
        typeGrid(state.type, (v) => { state.type = v; }),
        catGrid(state.category, (v) => { state.category = v; }),
        h('label', { class: 'field' }, h('span', null, 'Data e hora'), when),
        h('button', { class: 'link-btn', onclick: async () => {
          const rows = await ctx.s.temptations.audit(t.id);
          fill(auditBox, rows.length ? auditList(rows) : h('p', { class: 'muted small' }, 'Nenhuma correção registrada.'));
        } }, 'Ver histórico de correções'),
        auditBox,
        h('div', { class: 'actions' },
          h('button', { class: 'btn ghost', onclick: () => close(false) }, 'Cancelar'),
          h('button', { class: 'btn primary', onclick: async () => {
            try {
              if (!parseLocalDateTime(state.when)) throw new Error('Informe data e hora.');
              if (parseLocalDateTime(state.when) > new Date()) throw new Error('A data e hora não podem estar no futuro.');
              const changes = { type: state.type, category: state.category };
              if (state.when !== originalWhen) changes.occurredAt = fromInputValue(state.when); // preserva os segundos originais
              await ctx.s.temptations.update(t.id, changes);
              close(true);
            } catch (e) { ctx.handleError(e); }
          } }, 'Salvar correção')));
    },
  });
  if (saved) { ctx.toast('Registro corrigido.'); ctx.rerender(); }
}

const FIELD_LABELS = { type: 'Tipo', category: 'Categoria', occurredAt: 'Data e hora' };
const fmtVal = (field, v) => (field === 'type' ? tTypeLabel(v) : field === 'category' ? tCatLabel(v) : `${new Date(v).toLocaleDateString('pt-BR')} ${timeOf(v)}`);

export function auditList(rows) {
  return h('ul', { class: 'list small' }, rows.map((a) => h('li', { style: { padding: '8px 0' } },
    h('div', { class: 'muted' }, `${new Date(a.changedAt).toLocaleString('pt-BR')} · ${FIELD_LABELS[a.fieldChanged] || a.fieldChanged}`),
    h('div', null, `${fmtVal(a.fieldChanged, a.oldValue)} → ${fmtVal(a.fieldChanged, a.newValue)}`))));
}

export function temptationRow(ctx, t, { beforeEdit } = {}) {
  return h('li', null, h('button', { class: 'list-item', onclick: () => { beforeEdit?.(); openEditDialog(ctx, t); } },
    h('span', { class: `t-dot ${t.type}` }),
    h('span', { style: { fontSize: '20px' } }, tCatIcon(t.category)),
    h('span', { class: 'grow' }, h('b', null, tTypeLabel(t.type)), h('div', { class: 'muted small' }, tCatLabel(t.category))),
    h('span', { class: 'muted small' }, timeOf(t.occurredAt)),
    h('span', { class: 'chev' }, '✎')));
}

export async function render(ctx) {
  const form = { type: null, category: null, custom: null };
  const nowLabel = h('span');
  const tick = () => { nowLabel.textContent = form.custom ? `${parseLocalDateTime(form.custom).toLocaleDateString('pt-BR')} às ${form.custom.slice(11, 16)}` : `Agora · ${new Date().toLocaleDateString('pt-BR')} às ${timeOf(new Date().toISOString())}`; };
  tick();
  const timer = setInterval(tick, 15000);
  const submit = h('button', { class: 'btn primary block big', disabled: true, onclick: save }, 'Registrar');
  const ready = () => { submit.disabled = !(form.type && form.category); };
  const whenInput = h('input', { type: 'datetime-local', style: { display: 'none' }, max: toInputValue(new Date().toISOString()), onchange: (e) => { form.custom = e.target.value || null; tick(); } });

  async function save() {
    try {
      if (form.custom && !parseLocalDateTime(form.custom)) throw new Error('Informe data e hora válidas.');
      if (form.custom && parseLocalDateTime(form.custom) > new Date()) throw new Error('A data e hora não podem estar no futuro.');
      await ctx.s.temptations.create({ type: form.type, category: form.category, occurredAt: form.custom ? fromInputValue(form.custom) : undefined });
      ctx.toast(`${tTypeLabel(form.type)} registrada: ${tCatLabel(form.category)}.`);
      ctx.rerender();
    } catch (e) { ctx.handleError(e); }
  }

  const all = await ctx.s.temptations.list();
  let shown = PAGE;
  const listBox = h('div');
  const drawList = () => {
    clear(listBox);
    if (!all.length) { listBox.append(h('div', { class: 'empty' }, h('span', { class: 'big' }, '🍩'), 'Nenhuma ocorrência registrada ainda.')); return; }
    let lastDate = null;
    let ul;
    for (const t of all.slice(0, shown)) {
      if (t.localDate !== lastDate) {
        lastDate = t.localDate;
        listBox.append(h('div', { class: 'date-sep' }, dayTitle(t.localDate)));
        ul = listBox.appendChild(h('ul', { class: 'list' }));
      }
      ul.append(temptationRow(ctx, t));
    }
    if (all.length > shown) listBox.append(h('button', { class: 'btn block', style: { marginTop: '10px' }, onclick: () => { shown += PAGE; drawList(); } }, 'Carregar mais'));
  };
  drawList();

  const root = h('div', null,
    h('div', { class: 'card glow' },
      h('h2', null, 'O que aconteceu?'),
      typeGrid(null, (v) => { form.type = v; ready(); }),
      h('h2', null, 'Categoria'),
      catGrid(null, (v) => { form.category = v; ready(); }),
      h('div', { class: 'when' }, h('span', null, '🕒 ', nowLabel),
        h('button', { class: 'link-btn', onclick: () => { whenInput.style.display = whenInput.style.display === 'none' ? 'block' : 'none'; } }, 'Ajustar')),
      whenInput,
      submit,
      h('p', { class: 'muted small', style: { margin: '10px 0 0' } }, 'Cada toque gera um registro separado. Tentações não mudam o julgamento.')),
    h('div', { class: 'card' }, h('div', { class: 'spread' }, h('h2', { style: { margin: 0 } }, 'Registros'), h('a', { href: '#/tentacoes/auditoria', class: 'small' }, 'Auditoria')), listBox));
  root.cleanup = () => clearInterval(timer);
  return root;
}
