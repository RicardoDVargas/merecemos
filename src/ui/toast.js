import { h } from './dom.js';

let wrap;
export function toast(message, { type = 'info', action, timeout = 2600 } = {}) {
  wrap ??= document.body.appendChild(h('div', { class: 'toast-wrap', role: 'status', 'aria-live': 'polite' }));
  const el = h('div', { class: `toast ${type}` }, h('span', null, message),
    action ? h('button', { class: 'btn small primary', onclick: () => { action.onClick(); el.remove(); } }, action.label) : null);
  el.dataset.at = String(Date.now());
  wrap.replaceChildren(el); // um aviso por vez
  if (timeout) setTimeout(() => el.remove(), action ? Math.max(timeout, 10000) : timeout);
  return el;
}
export const toastError = (e) => toast(e?.message || String(e), { type: 'error', timeout: 5000 });

/** Ao trocar de tela, some com avisos antigos (os de atualização ficam). */
export function clearStaleToasts(maxAgeMs = 800) {
  wrap?.querySelectorAll('.toast').forEach((t) => {
    if (!t.querySelector('button') && Date.now() - Number(t.dataset.at) > maxAgeMs) t.remove();
  });
}
