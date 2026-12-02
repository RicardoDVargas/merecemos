// Service Worker: cache do "app shell" para funcionar offline.
// Dados do casal ficam no IndexedDB e NÃO são tocados por atualizações do cache.
// Ao publicar nova versão: altere CACHE_VERSION (e APP_VERSION em src/version.js).
const CACHE_VERSION = '1.4.0';
const CACHE = `merecemos-${CACHE_VERSION}`;

const ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './assets/icons/icon-192.png',
    './assets/icons/icon-512.png',
    './assets/icons/icon-maskable-512.png',
    './assets/icons/apple-touch-icon.png',
    './assets/fonts/press-start-2p.woff2',
    './src/app.js',
    './src/data/categories.js',
    './src/data/phrases/system-phrases.js',
    './src/data/questions/first-round.js',
    './src/data/questions/second-round.js',
    './src/data/questions/triggers.js',
    './src/domain/backup/backup-format.js',
    './src/domain/judgment/immutability.js',
    './src/domain/judgment/scoring.js',
    './src/domain/judgment/triggers.js',
    './src/domain/judgment/verdict.js',
    './src/domain/phrases/phrase-selector.js',
    './src/domain/questions/question-selector.js',
    './src/domain/questions/redundancy.js',
    './src/domain/questions/second-round-selector.js',
    './src/domain/rules/rules.js',
    './src/domain/statistics/aggregations.js',
    './src/domain/temptations/temptation-rules.js',
    './src/pages/backup.js',
    './src/pages/history.js',
    './src/pages/home.js',
    './src/pages/judgment.js',
    './src/pages/result.js',
    './src/pages/reveal.js',
    './src/pages/settings.js',
    './src/pages/statistics.js',
    './src/pages/temptations.js',
    './src/router.js',
    './src/services/backup/backup-service.js',
    './src/services/clock.js',
    './src/services/database/database.js',
    './src/services/date/local-date.js',
    './src/services/ids.js',
    './src/services/judgment-service.js',
    './src/services/lifecycle.js',
    './src/services/phrase-service.js',
    './src/services/settings-service.js',
    './src/services/temptation-service.js',
    './src/styles/base.css',
    './src/styles/components.css',
    './src/styles/pages.css',
    './src/styles/variables.css',
    './src/ui/charts.js',
    './src/ui/dialog.js',
    './src/ui/dom.js',
    './src/ui/labels.js',
    './src/ui/pixel-art.js',
    './src/ui/toast.js',
    './src/version.js',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' evita pegar arquivos velhos do cache HTTP.
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('merecemos-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

// Cache primeiro (offline garantido). Navegações caem no index.html.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      return (await cache.match('./index.html')) || fetch(req);
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
