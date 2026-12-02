import 'fake-indexeddb/auto';
import { openDatabase } from '../src/services/database/database.js';
import { SettingsService } from '../src/services/settings-service.js';
import { JudgmentService } from '../src/services/judgment-service.js';
import { TemptationService } from '../src/services/temptation-service.js';
import { BackupService } from '../src/services/backup/backup-service.js';
import { PhraseService } from '../src/services/phrase-service.js';

/** RNG determinístico (mulberry32). */
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fakeClock(iso) {
  const c = { t: new Date(iso), now: () => new Date(c.t), set(v) { c.t = new Date(v); } };
  return c;
}

let n = 0;
export async function makeApp(iso = '2026-12-02T10:00:00', opts = {}) {
  const db = await openDatabase({ name: `test-${Date.now()}-${n++}` });
  const clock = fakeClock(iso);
  const settings = new SettingsService(db, clock);
  await settings.init();
  const judgments = new JudgmentService(db, clock, { rng: seeded(opts.seed ?? 7), ...opts });
  const temptations = new TemptationService(db, clock);
  const backups = new BackupService(db, clock, settings);
  const phrases = new PhraseService(db, clock);
  return { db, clock, settings, judgments, temptations, backups, phrases };
}

/** Responde todas as perguntas da rodada de forma favorável/desfavorável conforme fn(q) -> boolean favorável. */
export async function answerAll(svc, j, round, favorableFn) {
  let cur = j;
  for (const q of j.rounds[round - 1].questions) {
    const fav = favorableFn(q);
    const answer = q.polarity === 'negative' ? (fav ? 'no' : 'yes') : (fav ? 'yes' : 'no');
    cur = await svc.saveDraftAnswer(j.id, round, q.questionId, answer);
  }
  return cur;
}
