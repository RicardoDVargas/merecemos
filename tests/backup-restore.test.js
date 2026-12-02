import test from 'node:test';
import assert from 'node:assert/strict';
import { makeApp, answerAll } from './helpers.js';
import { validateBackup, DATA_SCHEMA_VERSION } from '../src/domain/backup/backup-format.js';

async function seedData(app) {
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => true);
  await app.judgments.finalizeRound1(j.id);
  const t = await app.temptations.create({ type: 'desire', category: 'bebidas' });
  await app.temptations.update(t.id, { type: 'resisted' });
  await app.phrases.create({ text: 'Minha frase', category: 'any' });
}

test('exporta JSON válido com data e contagens', async () => {
  const app = await makeApp();
  await seedData(app);
  const b = await app.backups.build('manual');
  const v = validateBackup(JSON.stringify(b));
  assert.ok(v.ok, v.errors.join());
  assert.deepEqual(v.summary.counts, { judgments: 1, temptations: 1, temptation_audit: 1, custom_phrases: 1, rules_versions: 1 });
  assert.ok(v.summary.createdAt);
});

test('rejeita JSON corrompido, formato errado e versão mais nova', () => {
  assert.match(validateBackup('{oops').errors[0], /corrompido/);
  assert.equal(validateBackup('{"a":1}').ok, false);
  const future = { format: 'merecemos-backup', schemaVersion: DATA_SCHEMA_VERSION + 1, createdAt: new Date().toISOString(), data: {} };
  assert.match(validateBackup(future).errors[0], /mais nova/);
});

test('rejeita registros inválidos e julgamentos duplicados por data', async () => {
  const app = await makeApp();
  await seedData(app);
  const b = await app.backups.build('manual');
  b.data.judgments.push({ ...b.data.judgments[0], id: 'outro' });
  b.data.temptations[0].type = 'bogus';
  const v = validateBackup(b);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /Mais de um julgamento/.test(e)));
  assert.ok(v.errors.some((e) => /Tentação/.test(e)));
});

test('restauração: backup pré-restauração, substitui sem mesclar, preserva backups', async () => {
  const app = await makeApp();
  await seedData(app);
  const file = JSON.stringify(await app.backups.build('manual'));
  // dados novos depois da exportação
  await app.temptations.create({ type: 'realized', category: 'outros' });
  await app.backups.saveLocal('automatic');
  assert.equal((await app.temptations.list()).length, 2);
  const res = await app.backups.restore(file);
  assert.ok(res.preRestoreBackupId);
  assert.equal((await app.temptations.list()).length, 1); // substituiu, não mesclou
  const local = await app.backups.listLocal();
  assert.ok(local.some((b) => b.backupType === 'pre_restore'));
  assert.ok(local.some((b) => b.backupType === 'automatic'));
  const pre = await app.backups.getLocal(res.preRestoreBackupId);
  assert.equal(pre.data.temptations.length, 2); // dados anteriores recuperáveis
});

test('restauração inválida não altera nada', async () => {
  const app = await makeApp();
  await seedData(app);
  await assert.rejects(app.backups.restore('{"format":"merecemos-backup"}'));
  assert.equal((await app.temptations.list()).length, 1);
});

test('backup automático semanal verificado ao abrir', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  assert.equal(await app.backups.maybeAutomatic(), null); // sem dados
  await seedData(app);
  assert.ok(await app.backups.maybeAutomatic());
  app.clock.set('2026-12-08T10:00:00');
  assert.equal(await app.backups.maybeAutomatic(), null); // 6 dias
  app.clock.set('2026-12-09T10:00:01');
  assert.ok(await app.backups.maybeAutomatic()); // 7 dias
});

test('retenção de backups automáticos locais (4)', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  await seedData(app);
  for (let i = 0; i < 6; i++) { app.clock.set(new Date(Date.UTC(2026, 11, 2, 12, 0, i))); await app.backups.saveLocal('automatic'); }
  assert.equal((await app.backups.listLocal()).filter((b) => b.backupType === 'automatic').length, 4);
});

test('aviso de backup manual antigo', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  await seedData(app);
  await app.temptations.create({ type: 'desire', category: 'outros' });
  assert.equal(await app.backups.manualBackupStale(), true);
  await app.backups.markManualExport();
  assert.equal(await app.backups.manualBackupStale(), false);
  app.clock.set('2026-12-20T10:00:00');
  assert.equal(await app.backups.manualBackupStale(), true);
});

test('backup com entradas nulas é recusado sem travar', () => {
  const b = { format: 'merecemos-backup', schemaVersion: 1, createdAt: new Date().toISOString(),
    data: { judgments: [null], temptations: [], temptation_audit: [], custom_phrases: [], rules_versions: [] } };
  const v = validateBackup(b);
  assert.equal(v.ok, false);
});

test('backup com rodada interna corrompida é recusado', async () => {
  const app = await makeApp();
  await seedData(app);
  const b = await app.backups.build('manual');
  b.data.judgments[0].rounds = [null];
  assert.equal(validateBackup(b).ok, false);
});

test('reset geral apaga tudo, recria regras padrão e guarda cópia recuperável', async () => {
  const app = await makeApp();
  await seedData(app);
  const { preResetBackupId } = await app.backups.resetAll();
  assert.equal((await app.judgments.listAll()).length, 0);
  assert.equal((await app.temptations.list()).length, 0);
  assert.equal((await app.temptations.auditAll()).length, 0);
  assert.equal((await app.phrases.list()).length, 0);
  assert.equal((await app.settings.rulesVersions()).length, 1);
  // pode julgar de novo hoje
  assert.equal((await app.judgments.todayState()).state, 'available');
  // a cópia permite desfazer
  const copy = await app.backups.getLocal(preResetBackupId);
  assert.equal(copy.data.judgments.length, 1);
  await app.backups.restore(copy);
  assert.equal((await app.judgments.listAll()).length, 1);
  assert.equal((await app.temptations.list()).length, 1);
});
