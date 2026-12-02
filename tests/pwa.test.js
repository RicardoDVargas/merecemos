import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { APP_VERSION } from '../src/version.js';

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const sw = readFileSync('service-worker.js', 'utf8');
const assets = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);

test('service worker guarda em cache todos os arquivos do app (offline)', () => {
  const needed = walk('src').concat(walk('assets/icons'), ['assets/fonts/press-start-2p.woff2', 'index.html', 'manifest.webmanifest']);
  for (const f of needed) assert.ok(assets.includes(f), `faltando no cache: ${f}`);
  for (const a of assets) assert.ok(existsSync(a), `arquivo inexistente no cache: ${a}`);
});

test('versão do service worker = versão do app', () => {
  assert.match(sw, new RegExp(`CACHE_VERSION = '${APP_VERSION.replace(/\./g, '\\.')}'`));
});

test('manifest válido com ícones 192 e 512', () => {
  const m = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
  assert.equal(m.display, 'standalone');
  assert.ok(m.icons.some((i) => i.sizes === '192x192'));
  assert.ok(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(existsSync(i.src), i.src);
});

test('nenhum dado é enviado para fora: sem fetch/XHR/beacon no código do app', () => {
  for (const f of walk('src')) {
    const s = readFileSync(f, 'utf8');
    assert.doesNotMatch(s, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/, f);
  }
});

test('interface não usa innerHTML com dados (apenas SVG interno)', () => {
  for (const f of walk('src/pages')) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/html:\s*([^}]+)/g)) assert.match(m[1], /pixelSvg/, `${f}: ${m[1]}`);
  }
});
