import { h } from './dom.js';

/** Abre um diálogo modal. build(close) devolve o conteúdo. Retorna Promise com o valor passado a close(). */
export function openDialog({ title, danger = false, build }) {
  return new Promise((resolve) => {
    const prev = document.activeElement;
    const close = (value) => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
      resolve(value);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(undefined); };
    const dialog = h('div', { class: `dialog${danger ? ' danger' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      title ? h('h3', null, title) : null,
      build(close));
    const overlay = h('div', { class: 'overlay', onclick: (e) => { if (e.target === overlay) close(undefined); } }, dialog);
    document.body.append(overlay);
    document.addEventListener('keydown', onKey);
    (dialog.querySelector('[autofocus]') || dialog.querySelector('button, input, textarea, select'))?.focus();
  });
}

export function confirmDialog({ title, message, confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false }) {
  return openDialog({
    title, danger,
    build: (close) => h('div', null,
      ...[].concat(message).map((m) => h('p', null, m)),
      h('div', { class: 'actions' },
        h('button', { class: 'btn ghost', onclick: () => close(false) }, cancelText),
        h('button', { class: `btn ${danger ? 'danger' : 'primary'}`, onclick: () => close(true) }, confirmText))),
  }).then(Boolean);
}

/** Confirmação dupla para operações destrutivas. A 2ª etapa exige digitar a palavra. */
export async function doubleConfirm({ title, message, word = 'EXCLUIR' }) {
  const first = await confirmDialog({ title, message, confirmText: 'Continuar', danger: true });
  if (!first) return false;
  return openDialog({
    title: 'Confirmação final', danger: true,
    build: (close) => {
      const input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': `Digite ${word}` });
      const ok = h('button', { class: 'btn danger', disabled: true, onclick: () => close(true) }, 'Confirmar');
      input.addEventListener('input', () => { ok.disabled = input.value.trim().toUpperCase() !== word; });
      return h('div', null,
        h('p', null, 'Esta ação não pode ser desfeita pelo aplicativo. Os dados só voltam por um backup.'),
        h('label', { class: 'field' }, h('span', null, `Digite ${word} para confirmar`), input),
        h('div', { class: 'actions' }, h('button', { class: 'btn ghost', onclick: () => close(false) }, 'Cancelar'), ok));
    },
  }).then(Boolean);
}
