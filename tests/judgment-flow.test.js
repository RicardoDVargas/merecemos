import test from 'node:test';
import assert from 'node:assert/strict';
import { makeApp, answerAll } from './helpers.js';
import { ImmutableJudgmentError } from '../src/domain/judgment/immutability.js';
import { DayChangedError } from '../src/services/judgment-service.js';

test('fluxo: iniciar, responder 7, finalizar; resultado só após finalizar; bloqueio', async () => {
  const app = await makeApp();
  assert.equal((await app.judgments.todayState()).state, 'available');
  const j = await app.judgments.startToday();
  assert.equal(j.rounds[0].questions.length, 7);
  assert.equal(j.firstRoundVerdict, null);
  assert.equal((await app.judgments.todayState()).state, 'in_progress');
  // recarregar não sorteia outras perguntas
  const again = await app.judgments.startToday();
  assert.equal(again.id, j.id);
  // finalização incompleta é impedida
  await app.judgments.saveDraftAnswer(j.id, 1, j.rounds[0].questions[0].questionId, 'no');
  await assert.rejects(app.judgments.finalizeRound1(j.id), /Responda todas/);
  await answerAll(app.judgments, j, 1, () => true);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.status, 'completed');
  assert.equal(done.finalVerdict, 'LIBERADOS');
  assert.equal(done.firstRoundScore, -350);
  assert.ok(done.phrase?.text);
  assert.equal(done.rounds[0].answers.length, 7);
  assert.ok(done.rounds[0].answers.every((a) => a.questionTextSnapshot));
  // respostas bloqueadas e nova avaliação no mesmo dia impedida
  await assert.rejects(app.judgments.saveDraftAnswer(j.id, 1, j.rounds[0].questions[0].questionId, 'yes'), ImmutableJudgmentError);
  await assert.rejects(app.judgments.finalizeRound1(j.id), ImmutableJudgmentError);
  assert.equal((await app.judgments.startToday()).id, j.id);
});

test('OBSERVAÇÃO libera a 2ª rodada, que pode absolver; depois tudo bloqueado', async () => {
  // Procura uma seed cuja 1ª rodada não acione gatilho com 3 desfavoráveis
  for (let seed = 1; seed < 50; seed++) {
    const app = await makeApp('2026-12-02T10:00:00', { seed, triggers: [] });
    const j = await app.judgments.startToday();
    let k = 0;
    await answerAll(app.judgments, j, 1, () => k++ >= 3);
    const obs = await app.judgments.finalizeRound1(j.id);
    assert.equal(obs.status, 'observation');
    assert.equal(obs.firstRoundVerdict, 'OBSERVACAO');
    assert.equal(obs.finalVerdict, null);
    assert.ok(obs.rounds[1].questions.length >= 4 && obs.rounds[1].questions.length <= 5);
    await assert.rejects(app.judgments.saveDraftAnswer(j.id, 1, j.rounds[0].questions[0].questionId, 'no'), ImmutableJudgmentError);
    await answerAll(app.judgments, obs, 2, () => true);
    const fin = await app.judgments.finalizeRound2(j.id);
    assert.equal(fin.status, 'completed');
    assert.equal(fin.finalVerdict, 'LIBERADOS');
    assert.ok(fin.finalScore <= 0);
    await assert.rejects(app.judgments.saveDraftAnswer(j.id, 2, fin.rounds[1].questions[0].questionId, 'no'), ImmutableJudgmentError);
    return;
  }
});

test('2ª rodada condena com qualquer desfavorável', async () => {
  const app = await makeApp('2026-12-02T10:00:00', { triggers: [] });
  const j = await app.judgments.startToday();
  let k = 0;
  await answerAll(app.judgments, j, 1, () => k++ >= 3);
  const obs = await app.judgments.finalizeRound1(j.id);
  let m = 0;
  await answerAll(app.judgments, obs, 2, () => m++ > 0);
  const fin = await app.judgments.finalizeRound2(j.id);
  assert.equal(fin.finalVerdict, 'NAO_MERECEM');
});

test('2ª rodada não é liberada fora de OBSERVAÇÃO', async () => {
  const app = await makeApp();
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => false);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.finalVerdict, 'NAO_MERECEM');
  assert.equal(done.rounds.length, 1);
  await assert.rejects(app.judgments.finalizeRound2(j.id), ImmutableJudgmentError);
});

test('virada do dia: julgamento aberto expira sem veredito; novo dia tem novo ciclo', async () => {
  const app = await makeApp('2026-12-02T23:58:00');
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => true);
  app.clock.set('2026-12-03T00:01:00');
  await assert.rejects(app.judgments.finalizeRound1(j.id), DayChangedError);
  const old = await app.judgments.get(j.id);
  assert.equal(old.status, 'expired');
  assert.equal(old.finalVerdict, null);
  assert.equal((await app.judgments.todayState()).state, 'available');
  const novo = await app.judgments.startToday();
  assert.notEqual(novo.id, j.id);
  assert.equal(novo.localDate, '2026-12-03');
  assert.deepEqual(novo.rounds[0].draft, {}); // não reaproveita respostas
  // perguntas de ontem não se repetem
  const yIds = new Set(j.rounds[0].questions.map((q) => q.questionId));
  assert.ok(novo.rounds[0].questions.every((q) => !yIds.has(q.questionId)));
});

test('dias sem uso não geram julgamento', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  app.clock.set('2026-12-09T10:00:00');
  await app.judgments.expireStale();
  assert.equal((await app.judgments.listAll()).length, 0);
});

test('nota pós-veredito: não altera veredito, só no dia', async () => {
  const app = await makeApp();
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => false);
  const done = await app.judgments.finalizeRound1(j.id);
  const noted = await app.judgments.setNote(j.id, 'Pedimos mesmo assim.');
  assert.equal(noted.postVerdictNote, 'Pedimos mesmo assim.');
  assert.equal(noted.finalVerdict, done.finalVerdict);
  assert.equal(noted.finalScore, done.finalScore);
  app.clock.set('2026-12-03T09:00:00');
  await assert.rejects(app.judgments.setNote(j.id, 'mudou'), ImmutableJudgmentError);
});

test('exclusão: só julgamentos de dias anteriores; hoje não pode ser refeito', async () => {
  const app = await makeApp('2026-12-01T10:00:00');
  const a = await app.judgments.startToday();
  await answerAll(app.judgments, a, 1, () => true);
  await app.judgments.finalizeRound1(a.id);
  app.clock.set('2026-12-02T10:00:00');
  const b = await app.judgments.startToday();
  await answerAll(app.judgments, b, 1, () => true);
  await app.judgments.finalizeRound1(b.id);
  assert.equal(await app.judgments.deleteAllHistory(), 1);
  const rest = await app.judgments.listAll();
  assert.deepEqual(rest.map((j) => j.id), [b.id]);
});

test('regras alteradas valem só no dia seguinte e não alteram julgamentos antigos', async () => {
  const app = await makeApp('2026-12-02T10:00:00');
  const j = await app.judgments.startToday();
  const proposal = structuredClone((await app.settings.rulesStatus()).active);
  proposal.firstRound.favorable = -100;
  const rec = await app.settings.scheduleRules(proposal);
  assert.equal(rec.effectiveDate, '2026-12-03');
  assert.equal((await app.settings.rulesStatus()).active.version, 1);
  await answerAll(app.judgments, j, 1, () => true);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.rulesVersion, 1);
  assert.equal(done.firstRoundScore, -350); // ainda -0,50 por resposta
  app.clock.set('2026-12-03T08:00:00');
  const j2 = await app.judgments.startToday();
  assert.equal(j2.rulesVersion, rec.version);
  await answerAll(app.judgments, j2, 1, () => true);
  assert.equal((await app.judgments.finalizeRound1(j2.id)).firstRoundScore, -700);
  assert.equal((await app.judgments.get(j.id)).firstRoundScore, -350);
});

test('frases: personalizadas entram na seleção e respeitam a categoria', async () => {
  const app = await makeApp('2026-12-02T10:00:00', { systemPhrases: [] });
  await app.phrases.create({ text: 'Só liberação', category: 'release' });
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => false);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.finalVerdict, 'NAO_MERECEM');
  assert.equal(done.phrase, null); // frase de liberação não aparece em condenação
});

test('respostas dadas em paralelo (toques rápidos) não se perdem', async () => {
  const app = await makeApp();
  const j = await app.judgments.startToday();
  await Promise.all(j.rounds[0].questions.map((q) => app.judgments.saveDraftAnswer(j.id, 1, q.questionId, 'no')));
  const saved = await app.judgments.get(j.id);
  assert.equal(Object.keys(saved.rounds[0].draft).length, 7);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.equal(done.status === 'completed' || done.status === 'observation', true);
});

test('frases de OBSERVAÇÃO não se repetem em dias seguidos', async () => {
  const app = await makeApp('2026-12-01T10:00:00', { triggers: [] });
  const seen = [];
  for (let d = 1; d <= 3; d++) {
    app.clock.set(`2026-12-0${d}T10:00:00`);
    const j = await app.judgments.startToday();
    let k = 0;
    await answerAll(app.judgments, j, 1, () => k++ >= 3);
    seen.push((await app.judgments.finalizeRound1(j.id)).observationPhrase.id);
  }
  assert.equal(new Set(seen).size, 3, seen.join());
});

test('resposta gravada na virada não ressuscita julgamento expirado', async () => {
  const app = await makeApp('2026-12-02T23:59:59');
  const j = await app.judgments.startToday();
  const q = j.rounds[0].questions[0].questionId;
  const save = app.judgments.saveDraftAnswer(j.id, 1, q, 'no');
  app.clock.set('2026-12-03T00:00:01');
  const exp = app.judgments.expireStale();
  await Promise.allSettled([save, exp]);
  await app.judgments.expireStale();
  assert.equal((await app.judgments.get(j.id)).status, 'expired');
});

test('veredito final após OBSERVAÇÃO continua alternando sistema/casal', async () => {
  const app = await makeApp('2026-12-01T10:00:00', { triggers: [] });
  await app.phrases.create({ text: 'Frase do casal A', category: 'any' });
  await app.phrases.create({ text: 'Frase do casal B', category: 'any' });
  const sources = [];
  for (let d = 1; d <= 4; d++) {
    app.clock.set(`2026-12-0${d}T10:00:00`);
    const j = await app.judgments.startToday();
    let k = 0;
    await answerAll(app.judgments, j, 1, () => k++ >= 3);
    const obs = await app.judgments.finalizeRound1(j.id);
    await answerAll(app.judgments, obs, 2, () => true);
    sources.push((await app.judgments.finalizeRound2(j.id)).phrase.source);
  }
  assert.ok(sources.includes('system') && sources.includes('custom'), sources.join());
});

test('regras antigas gravadas sem o parâmetro do Caos recebem o padrão', async () => {
  const app = await makeApp();
  const v1 = await app.db.get('rules_versions', 1);
  delete v1.firstRound.chaosMin;
  await app.db.put('rules_versions', v1);
  const j = await app.judgments.startToday();
  await answerAll(app.judgments, j, 1, () => false);
  const done = await app.judgments.finalizeRound1(j.id);
  assert.ok(done.triggerIds.includes('TRG-CAOS'));
  assert.ok(done.triggerNames.includes('Caos doméstico'));
});
