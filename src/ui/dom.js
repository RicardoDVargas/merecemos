// Mini-helper de DOM. Textos SEMPRE como textContent (nunca innerHTML com dados do usuário).
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'value') el.value = v;
      else if (k === 'html') el.innerHTML = v; // somente para SVG/markup estático interno
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  append(el, children);
  // <select>/<textarea>: o valor só "pega" depois que as opções/filhos existem.
  if (props && 'value' in props && props.value != null) el.value = props.value;
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

export function pct(v) { return v == null ? '—' : `${Math.round(v * 100)}%`; }

/** Substitui os filhos ignorando null/false (o append nativo imprimiria "null"). */
export function fill(el, ...children) { clear(el); append(el, children); return el; }
