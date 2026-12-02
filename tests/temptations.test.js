import test from 'node:test';
import assert from 'node:assert/strict';
import { makeApp } from './helpers.js';
import { TemptationService } from '../src/services/temptation-service.js';
import { conversion } from '../src/domain/statistics/aggregations.js';

test('registra vontade, realização e resistência; múltiplas no mesmo dia com horários próprios', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  const a = await app.temptations.create({ type: 'desire', category: 'lanches_delivery' });
  app.clock.set('2026-12-02T14:30:00');
  const b = await app.temptations.create({ type: 'desire', category: 'lanches_delivery' });
  app.clock.set('2026-12-02T20:10:00');
  const c = await app.temptations.create({ type: 'desire', category: 'doces_sobremesas' });
  await app.temptations.create({ type: 'realized', category: 'lanches_delivery' });
  await app.temptations.create({ type: 'resisted', category: 'doces_sobremesas' });
  const all = await app.temptations.list();
  assert.equal(all.length, 5);
  assert.equal(new Set([a.occurredAt, b.occurredAt, c.occurredAt]).size, 3);
  assert.ok(all.every((t) => t.localDate === '2026-12-02' && t.weekday === 3));
});

test('sem identificação individual nos registros', async () => {
  const app = await makeApp();
  const t = await app.temptations.create({ type: 'desire', category: 'bebidas' });
  const keys = Object.keys(t).join(',');
  assert.doesNotMatch(keys, /person|user|member|author|who/i);
});

test('validação: tipo e categoria obrigatórios', async () => {
  const app = await makeApp();
  await assert.rejects(app.temptations.create({ type: 'x', category: 'bebidas' }));
  await assert.rejects(app.temptations.create({ type: 'desire' }));
});

test('edição corrige o mesmo registro, grava auditoria e recalcula estatísticas', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  const t = await app.temptations.create({ type: 'realized', category: 'bebidas' });
  assert.equal(conversion(await app.temptations.list()).realized, 1);
  app.clock.set('2026-12-02T11:00:00');
  const u = await app.temptations.update(t.id, { type: 'resisted', occurredAt: '2026-12-01T21:00:00' });
  assert.equal(u.id, t.id);
  assert.equal(u.type, 'resisted');
  assert.equal(u.localDate, '2026-12-01');
  assert.equal(u.weekday, 2);
  const audit = await app.temptations.audit(t.id);
  assert.equal(audit.length, 2);
  const typeEntry = audit.find((x) => x.fieldChanged === 'type');
  assert.equal(typeEntry.oldValue, 'realized');
  assert.equal(typeEntry.newValue, 'resisted');
  assert.ok(typeEntry.changedAt);
  const stats = conversion(await app.temptations.list());
  assert.equal(stats.realized, 0);
  assert.equal(stats.resisted, 1);
  // edição sem mudança real não cria auditoria
  await app.temptations.update(t.id, { type: 'resisted' });
  assert.equal((await app.temptations.audit(t.id)).length, 2);
});

test('não existe exclusão de tentações no serviço', () => {
  const proto = Object.getOwnPropertyNames(TemptationService.prototype);
  assert.ok(!proto.some((n) => /delete|remove|clear/i.test(n)), proto.join(','));
});

test('tentações não alteram o julgamento', async () => {
  const app = await makeApp();
  const j = await app.judgments.startToday();
  const before = JSON.stringify(await app.judgments.get(j.id));
  const t = await app.temptations.create({ type: 'realized', category: 'lanches_delivery' });
  assert.equal(t.judgmentId, j.id);
  assert.equal(JSON.stringify(await app.judgments.get(j.id)), before);
});

test('serviço recusa data futura (validação fora da interface)', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  await assert.rejects(app.temptations.create({ type: 'desire', category: 'bebidas', occurredAt: '2026-12-03T10:00:00' }), /futuro/);
  const t = await app.temptations.create({ type: 'desire', category: 'bebidas' });
  await assert.rejects(app.temptations.update(t.id, { occurredAt: '2026-12-05T10:00:00' }), /futuro/);
});

test('data/hora do campo é lida como horário local', async () => {
  const { parseLocalDateTime } = await import('../src/services/date/local-date.js');
  const d = parseLocalDateTime('2026-12-02T21:15');
  assert.equal(d.getHours(), 21);
  assert.equal(d.getDate(), 2);
  assert.equal(parseLocalDateTime(''), null);
});
