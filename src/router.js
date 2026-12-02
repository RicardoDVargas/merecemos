// Roteador por hash (funciona em hospedagem estática sem configuração de servidor).
const routes = [];

export function route(pattern, loader) {
  const keys = [];
  const re = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; })}$`);
  routes.push({ re, keys, loader });
}

export function currentPath() {
  const raw = location.hash.replace(/^#/, '') || '/';
  return raw.split('?')[0];
}

export function query() {
  const q = location.hash.split('?')[1] || '';
  return Object.fromEntries(new URLSearchParams(q));
}

export function match(path) {
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) return { loader: r.loader, params: Object.fromEntries(r.keys.map((k, i) => [k, safeDecode(m[i + 1])])) };
  }
  return null;
}

export function navigate(path, { replace = false } = {}) {
  const target = `#${path}`;
  if (location.hash === target) { window.dispatchEvent(new HashChangeEvent('hashchange')); return; }
  if (replace) { history.replaceState(null, '', target); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  else location.hash = path;
}

function safeDecode(v) { try { return decodeURIComponent(v); } catch { return v; } }
