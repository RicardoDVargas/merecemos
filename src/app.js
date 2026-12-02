// Ponto de entrada: abre o banco, monta serviços, controla rotas e ciclo de vida.
import { openDatabase } from './services/database/database.js';
import { systemClock } from './services/clock.js';
import { SettingsService } from './services/settings-service.js';
import { JudgmentService, DayChangedError } from './services/judgment-service.js';
import { TemptationService } from './services/temptation-service.js';
import { PhraseService } from './services/phrase-service.js';
import { BackupService } from './services/backup/backup-service.js';
import { Lifecycle } from './services/lifecycle.js';
import { toLocalDate } from './services/date/local-date.js';
import { route, match, currentPath, query, navigate } from './router.js';
import { h, fill } from './ui/dom.js';
import { toast, toastError, clearStaleToasts } from './ui/toast.js';
import * as home from './pages/home.js';
import * as judgment from './pages/judgment.js';
import * as result from './pages/result.js';
import * as temptations from './pages/temptations.js';
import * as statistics from './pages/statistics.js';
import * as history from './pages/history.js';
import * as settingsPages from './pages/settings.js';
import * as backup from './pages/backup.js';

const view = document.getElementById('view');
let cleanup = null;
let renderSeq = 0;

const ctx = {
  s: null,
  navigate,
  toast,
  rerender: () => renderRoute(),
  handleError(e) {
    if (e instanceof DayChangedError) { toast(e.message, { type: 'error', timeout: 6000 }); navigate('/', { replace: true }); return; }
    if (e?.name === 'ImmutableJudgmentError') { toast(e.message, { type: 'error' }); renderRoute(); return; }
    console.error(e);
    toastError(e);
  },
};

route('/', (c) => home.render(c));
route('/julgamento', (c) => judgment.render(c));
route('/resultado/:id', (c, p, q) => result.render(c, p, q));
route('/tentacoes', (c) => temptations.render(c));
route('/tentacoes/auditoria', (c) => settingsPages.renderAudit(c));
route('/estatisticas', (c) => statistics.render(c));
route('/historico', (c) => history.render(c));
route('/historico/:id', (c, p) => history.renderDetail(c, p));
route('/config', (c) => settingsPages.render(c));
route('/config/frases', (c) => settingsPages.renderPhrases(c));
route('/config/regras', (c) => settingsPages.renderRulesInfo(c));
route('/config/regras/editar', (c) => settingsPages.renderRulesEdit(c));
route('/config/backup', (c) => backup.render(c));
route('/config/sobre', (c) => settingsPages.renderAbout(c));
route('/config/reset', (c) => settingsPages.renderReset(c));

// Telas principais: sem botão Voltar. As demais voltam para a tela "pai" (o app instalado não tem o voltar do navegador).
const MAIN = ['/', '/tentacoes', '/estatisticas'];
let lastMainPath = '/';
const TITLES = [
  [/^\/config$/, 'Configurações'], [/^\/config\/frases$/, 'Frases do casal'], [/^\/config\/regras$/, 'Regras'],
  [/^\/config\/regras\/editar$/, 'Alterar regras'], [/^\/config\/backup$/, 'Backups'], [/^\/config\/sobre$/, 'Sobre'], [/^\/config\/reset$/, 'Reset e testes'],
  [/^\/historico$/, 'Histórico'], [/^\/historico\/.+/, 'Julgamento'], [/^\/tentacoes\/auditoria$/, 'Auditoria'],
  [/^\/julgamento$/, 'Julgamento'], [/^\/resultado\/.+/, 'Resultado'],
];
export function parentOf(path) {
  if (path === '/config/regras/editar') return '/config/regras';
  if (path.startsWith('/config/')) return '/config';
  if (path === '/config') return lastMainPath;
  if (path.startsWith('/historico/')) return '/historico';
  if (path === '/historico') return '/estatisticas';
  if (path === '/tentacoes/auditoria') return '/tentacoes';
  return '/';
}

function updateHeader(path) {
  const isMain = MAIN.includes(path);
  if (isMain) lastMainPath = path;
  const back = document.getElementById('back-btn');
  const brand = document.getElementById('brand');
  const title = document.getElementById('page-title');
  const gear = document.getElementById('settings-btn');
  back.hidden = isMain;
  brand.hidden = !isMain;
  title.textContent = isMain ? '' : (TITLES.find(([re]) => re.test(path))?.[1] || '');
  const inConfig = path === '/config' || path.startsWith('/config/');
  gear.textContent = inConfig ? '✕' : '⚙️';
  gear.classList.toggle('close', inConfig);
  gear.setAttribute('aria-label', inConfig ? 'Fechar configurações' : 'Configurações');
  gear.setAttribute('href', inConfig ? `#${lastMainPath}` : '#/config');
}

function tabFor(path) {
  if (path.startsWith('/tentacoes')) return 'tentacoes';
  if (path.startsWith('/estatisticas') || path.startsWith('/historico')) return 'estatisticas';
  if (path.startsWith('/config')) return 'config';
  return 'julgamento';
}

async function renderRoute() {
  const seq = ++renderSeq;
  const path = currentPath();
  const m = match(path);
  const tab = tabFor(path);
  document.querySelectorAll('.bottom-nav a').forEach((a) => {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  updateHeader(path);
  if (!m) { navigate('/', { replace: true }); return; }
  try {
    const el = await m.loader(ctx, m.params, query());
    if (seq !== renderSeq) return; // outra navegação aconteceu no meio
    cleanup?.();
    cleanup = el?.cleanup || null;
    fill(view, el);
    window.scrollTo(0, 0);
  } catch (e) {
    if (seq !== renderSeq) return;
    console.error(e);
    fill(view, h('div', { class: 'card' }, h('h2', null, 'Algo deu errado'), h('p', null, e.message), h('a', { class: 'btn block', href: '#/' }, 'Voltar ao início')));
  }
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  // Só recarrega quando uma versão NOVA assume (atualização aceita), nunca na 1ª instalação.
  let userAcceptedUpdate = false;
  navigator.serviceWorker.register('./service-worker.js').then((reg) => {
    const offer = (worker) => toast('Nova versão do MERECEMOS? disponível.', {
      timeout: 0,
      action: { label: 'Atualizar', onClick: () => { userAcceptedUpdate = true; worker.postMessage({ type: 'SKIP_WAITING' }); } },
    });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch((e) => console.warn('Service worker não registrado', e));
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (userAcceptedUpdate && !reloading) { reloading = true; location.reload(); }
  });
}

async function boot() {
  let db;
  try {
    db = await openDatabase();
  } catch (e) {
    fill(view, h('div', { class: 'card' }, h('h2', null, 'Armazenamento indisponível'),
      h('p', null, 'O MERECEMOS? precisa do armazenamento local do navegador (IndexedDB). Ele pode estar bloqueado em modo privado/anônimo.'),
      h('p', { class: 'muted small' }, e.message)));
    return;
  }
  const clock = systemClock;
  const settings = new SettingsService(db, clock);
  await settings.init();
  ctx.s = {
    settings,
    judgments: new JudgmentService(db, clock),
    temptations: new TemptationService(db, clock),
    phrases: new PhraseService(db, clock),
  };
  ctx.s.backups = new BackupService(db, clock, settings);
  // Pede armazenamento persistente (reduz o risco de o navegador apagar os dados).
  try { await navigator.storage?.persist?.(); } catch { /* opcional */ }

  const lifecycle = new Lifecycle({
    clock, judgments: ctx.s.judgments, backups: ctx.s.backups,
    onDayChange: () => {
      toast('Novo dia, novo julgamento. O tribunal está de volta.');
      const p = currentPath();
      if (p === '/' || p === '/julgamento' || p.startsWith('/resultado')) navigate('/', { replace: true });
      else renderRoute();
    },
  });
  const safeCheck = () => lifecycle.check().catch((e) => console.error('Verificação do dia falhou', e));
  await safeCheck();

  const resume = () => { if (document.visibilityState === 'visible') safeCheck(); };
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('focus', resume);
  window.addEventListener('pageshow', resume);
  // Só em primeiro plano: detecta a meia-noite com o app aberto (não depende de execução em segundo plano).
  setInterval(() => {
    if (document.visibilityState === 'visible' && lifecycle.currentDate !== toLocalDate(clock.now())) safeCheck();
  }, 20000);

  window.addEventListener('hashchange', () => { clearStaleToasts(); renderRoute(); });
  document.getElementById('back-btn').addEventListener('click', () => navigate(parentOf(currentPath())));
  await renderRoute();
  registerServiceWorker();
}

boot();
