// Teste ponta a ponta no navegador (Chromium/Playwright, perfil iPhone).
// Uso: npm start (em outro terminal) e depois: node tests/e2e/smoke.mjs [url] [pasta-screenshots]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const BASE = process.argv[2] || 'http://localhost:8080/';
const SHOTS = process.argv[3] || null;
const errors = [];
const log = (...a) => console.log('✔', ...a);
const assert = (c, m) => { if (!c) throw new Error(`FALHOU: ${m}`); };

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
await context.clock.install({ time: new Date('2026-12-02T21:30:00') });
const page = await context.newPage();
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
page.on('dialog', (d) => d.accept());
const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const go = async (hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(250); };
const skipAnim = async () => { await page.waitForSelector('.reveal-screen', { state: 'detached', timeout: 10000 }); };

await page.goto(BASE);
await page.clock.resume();
await page.waitForSelector('text=O tribunal está pronto');
await shot('01-inicio');
log('tela inicial');

// ---- Julgamento: 1ª rodada
await page.click('text=Iniciar julgamento');
await page.waitForSelector('.q-card');
assert((await page.locator('.q-card').count()) === 7, '7 perguntas');
assert(await page.locator('text=Finalizar 1ª rodada').isDisabled(), 'finalizar desabilitado antes de responder tudo');
// Recarregar mantém as mesmas perguntas
const firstQ = await page.locator('.qtext').first().textContent();
await page.locator('.yn button', { hasText: 'NÃO' }).first().click();
await page.waitForTimeout(300);
await page.reload(); await page.waitForSelector('.q-card');
assert((await page.locator('.qtext').first().textContent()) === firstQ, 'mesmas perguntas após recarregar');
assert((await page.locator('.yn button[aria-pressed="true"]').count()) === 1, 'resposta provisória preservada');
// Responde favorável em todas (a interface não mostra polaridade; usamos o banco via módulo)
const answers = await page.evaluate(async () => {
  const { FIRST_ROUND_QUESTIONS } = await import('./src/data/questions/first-round.js');
  return [...document.querySelectorAll('.qtext')].map((el) => FIRST_ROUND_QUESTIONS.find((q) => q.text === el.textContent).polarity);
});
const cards = page.locator('.q-card');
for (let i = 0; i < 7; i++) await cards.nth(i).locator('.yn button', { hasText: answers[i] === 'negative' ? 'NÃO' : 'SIM' }).click();
await page.waitForTimeout(200);
await shot('02-julgamento');
await page.click('text=Finalizar 1ª rodada');
await page.click('text=Revelar veredito');
await skipAnim();
await page.waitForSelector('.verdict .word');
assert((await page.locator('.verdict .word').textContent()) === 'LIBERADOS', 'veredito LIBERADOS');
await page.waitForTimeout(1200); await shot('03-resultado-liberados');
log('julgamento completo → LIBERADOS');

// Nota pós-veredito
await page.click('text=Resistimos à vontade.');
await page.click('text=Salvar decisão');
await page.waitForSelector('text=Decisão registrada');
// Não pode refazer
await go('#/julgamento'); await page.waitForTimeout(300);
assert(page.url().includes('/resultado/'), 'redireciona para resultado: não refaz');
log('bloqueio e nota pós-veredito');

// ---- Tentações
await go('#/tentacoes');
await page.click('.type-btn.desire');
await page.click('.cat-btn:has-text("Lanches e delivery")');
await page.click('button:text-is("Registrar")');
await page.waitForSelector('.list-item:has-text("Vontade")');
await page.click('.type-btn.resisted');
await page.click('.cat-btn:has-text("Doces e sobremesas")');
await page.click('button:text-is("Registrar")');
await page.waitForTimeout(300);
assert((await page.locator('.list .list-item').count()) === 2, 'dois registros');
await shot('04-tentacoes');
// Edição com auditoria
await page.locator('.list .list-item').first().click();
await page.locator('.dialog .type-btn.realized').click();
await page.click('text=Salvar correção');
await page.waitForSelector('text=Registro corrigido');
await go('#/tentacoes/auditoria');
await page.waitForSelector('text=→');
log('tentações + edição + auditoria');
assert(!(await page.locator('text=/Excluir/').count()), 'sem botão de excluir na auditoria');

// ---- Estatísticas e histórico
await go('#/estatisticas');
await page.waitForSelector('text=Calendário');
await shot('05-estatisticas');
await go('#/historico');
await page.locator('.list-item').first().click();
await page.waitForSelector('text=1ª rodada');
assert(!(await page.locator('text=/pontos|\\+1,00|-0,50/').count()), 'histórico não mostra pontos');
await shot('06-historico-detalhe');
log('estatísticas e histórico');

// ---- Configurações
for (const h of ['#/config', '#/config/frases', '#/config/regras', '#/config/regras/editar', '#/config/backup', '#/config/sobre']) {
  await go(h);
  await page.waitForTimeout(200);
  assert(!(await page.locator('text=Algo deu errado').count()), `página ${h}`);
}
// Sem o "voltar" do navegador (app instalado): engrenagem abre, ✕ fecha, ‹ Voltar sobe um nível.
await go('#/estatisticas');
await page.click('#settings-btn');
await page.waitForSelector('text=Frases do casal');
await page.click('a.list-item:has-text("Backups e dados")');
await page.waitForSelector('#page-title:text-is("Backups")');
await page.click('#back-btn');
await page.waitForSelector('#page-title:text-is("Configurações")');
await page.click('#settings-btn');
await page.waitForTimeout(300);
assert(page.url().endsWith('#/estatisticas'), 'fechar configurações volta para a tela anterior: ' + page.url());
log('navegação: abrir/fechar configurações e voltar');
await go('#/config/frases');
await page.click('text=+ Nova frase');
await page.fill('.dialog textarea', 'Hoje o cardápio é arroz e arrependimento.');
await page.click('.dialog >> text=Salvar');
await page.waitForSelector('text=Hoje o cardápio');
await go('#/config/regras');
await page.waitForSelector('.badge.CAOS_DOMESTICO');
assert((await page.locator('text=0–1 erro').count()) === 1, 'régua mostra 0–1 erro');
await go('#/config/regras/editar');
await page.waitForSelector('text=Como fica a régua');
await page.locator('input[type=number]').first().fill('-1');
await page.click('text=Salvar');
await page.locator('.dialog button', { hasText: 'Salvar' }).click();
await page.waitForSelector('text=agendada');
await shot('07-regras');
log('configurações, frases e regras');

// ---- Backup: exportar e restaurar
await go('#/config/backup');
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Exportar backup')]);
const path = await dl.path();
await page.waitForTimeout(300);
await page.setInputFiles('input[type=file]', path);
await page.waitForSelector('text=Backup válido');
await page.click('text=Restaurar este backup');
await page.click('.dialog button:text-is("Continuar")');
await page.fill('.dialog input', 'RESTAURAR');
await page.click('.dialog button:text-is("Confirmar")');
await page.click('.dialog button:text-is("Agora não")');
await page.waitForTimeout(400);
await go('#/config/backup');
await page.waitForSelector('text=Antes de restaurar');
await page.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{quebrado') });
await page.waitForSelector('text=Arquivo recusado');
log('backup exportado, restaurado e arquivo corrompido recusado');

// ---- Virada do dia
await go('#/');
await page.clock.setSystemTime(new Date('2026-12-03T00:01:00'));
await page.evaluate(() => window.dispatchEvent(new Event('focus')));
await page.waitForSelector('text=O tribunal está pronto');
log('virada do dia libera novo julgamento');

// Novo julgamento: força OBSERVAÇÃO/condenação respondendo tudo desfavorável
await page.click('text=Iniciar julgamento');
await page.waitForSelector('.q-card');
const pol2 = await page.evaluate(async () => {
  const { FIRST_ROUND_QUESTIONS } = await import('./src/data/questions/first-round.js');
  return [...document.querySelectorAll('.qtext')].map((el) => FIRST_ROUND_QUESTIONS.find((q) => q.text === el.textContent).polarity);
});
for (let i = 0; i < 7; i++) await page.locator('.q-card').nth(i).locator('.yn button', { hasText: pol2[i] === 'negative' ? 'SIM' : 'NÃO' }).click();
await page.click('text=Finalizar 1ª rodada');
await page.click('text=Revelar veredito');
await page.waitForSelector('.reveal-screen .final', { timeout: 6000 });
await shot('08-revelacao');
await skipAnim();
await page.waitForSelector('.verdict .word');
assert((await page.locator('.verdict .word').textContent()) === 'CAOS DOMÉSTICO', 'CAOS DOMÉSTICO com 7 erros');
await page.waitForTimeout(1200); await shot('09-resultado-nao-merecem');
log('caos doméstico com tela de derrota');

// ---- Reset e testes
await go('#/config/reset');
await page.click('button:text-is("Refazer julgamento de hoje")');
await page.click('.dialog button:text-is("Continuar")');
await page.fill('.dialog input', 'RESETAR');
await page.click('.dialog button:text-is("Confirmar")');
await page.waitForSelector('text=O tribunal está pronto');
log('refazer julgamento de hoje');
await go('#/config/reset');
await page.click('button:text-is("Reset geral")');
await page.click('.dialog button:text-is("Continuar")');
await page.fill('.dialog input', 'RESETAR');
await page.click('.dialog button:text-is("Confirmar")');
await page.waitForSelector('text=O tribunal está pronto');
await go('#/tentacoes');
await page.waitForSelector('text=Nenhuma ocorrência registrada');
await go('#/config/backup');
await page.waitForSelector('text=Antes do reset');
log('reset geral apaga tudo e guarda cópia');
await go('#/');

// ---- Offline
const swReady = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
assert(swReady, 'service worker ativo');
await page.reload(); await page.waitForTimeout(500);
await context.setOffline(true);
await page.reload();
await page.waitForSelector('.verdict, .hero', { timeout: 8000 });
log('funciona offline após o primeiro carregamento');
await context.setOffline(false);

await browser.close();
if (errors.length) { console.error('Erros no console:\n' + errors.join('\n')); process.exit(1); }
console.log('\nE2E OK');
