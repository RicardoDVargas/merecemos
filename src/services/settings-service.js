import { idbRequest as req } from './database/database.js';
import { DEFAULT_RULES, rulesForDate, validateRules, withDefaults } from '../domain/rules/rules.js';
import { DATA_SCHEMA_VERSION } from '../domain/backup/backup-format.js';
import { addDays, toLocalDate } from './date/local-date.js';

const SETTINGS_ID = 'app';

export function defaultSettings() {
  return {
    id: SETTINGS_ID,
    lastAutomaticBackupAt: null,
    lastManualBackupAt: null,
    dataSchemaVersion: DATA_SCHEMA_VERSION,
    installHintDismissed: false,
  };
}

export class SettingsService {
  constructor(db, clock) { this.db = db; this.clock = clock; }

  /** Garante configurações e a versão 1 das regras. */
  async init() {
    await this.db.tx(['settings', 'rules_versions'], 'readwrite', async (s) => {
      const cur = await req(s.settings.get(SETTINGS_ID));
      if (!cur) s.settings.put(defaultSettings());
      const v1 = await req(s.rules_versions.get(1));
      if (!v1) s.rules_versions.put({ ...structuredClone(DEFAULT_RULES), createdAt: this.clock.now().toISOString() });
    });
  }

  async get() { return { ...defaultSettings(), ...(await this.db.get('settings', SETTINGS_ID)) }; }

  async update(patch) {
    return this.db.tx('settings', 'readwrite', async (s) => {
      const cur = { ...defaultSettings(), ...(await req(s.settings.get(SETTINGS_ID))) };
      const next = { ...cur, ...patch, id: SETTINGS_ID };
      s.settings.put(next);
      return next;
    });
  }

  rulesVersions() { return this.db.getAll('rules_versions'); }

  async rulesFor(localDate) { return rulesForDate(await this.rulesVersions(), localDate); }

  /** Regras vigentes hoje e eventual mudança agendada para amanhã. */
  async rulesStatus() {
    const today = toLocalDate(this.clock.now());
    const versions = await this.rulesVersions();
    const active = rulesForDate(versions, today);
    const pending = versions.filter((v) => v.effectiveDate > today).sort((a, b) => b.version - a.version)[0] || null;
    return { active, pending: pending && withDefaults(pending) };
  }

  /**
   * Agenda novas regras para o PRÓXIMO dia. Não altera julgamentos existentes.
   * Uma mudança ainda pendente (nunca aplicada) é substituída pela nova.
   */
  async scheduleRules(proposal) {
    const { errors } = validateRules(proposal);
    if (errors.length) throw new Error(errors.join(' '));
    const today = toLocalDate(this.clock.now());
    return this.db.tx('rules_versions', 'readwrite', async (s) => {
      const all = await req(s.rules_versions.getAll());
      for (const v of all) if (v.effectiveDate > today) s.rules_versions.delete(v.version);
      const kept = all.filter((v) => v.effectiveDate <= today);
      const version = Math.max(0, ...all.map((v) => v.version)) + 1;
      const rec = {
        version,
        effectiveDate: addDays(today, 1),
        firstRound: { ...DEFAULT_RULES.firstRound, ...pick(proposal.firstRound, ['favorable', 'unfavorable', 'releaseMax', 'condemnMin', 'chaosMin']) },
        secondRound: { ...DEFAULT_RULES.secondRound, ...pick(proposal.secondRound, ['favorable', 'unfavorable']) },
        createdAt: this.clock.now().toISOString(),
      };
      // Se a proposta é idêntica às regras de hoje, apenas cancela a pendência.
      const active = rulesForDate(kept, today);
      if (sameRules(active, rec)) return null;
      s.rules_versions.put(rec);
      return rec;
    });
  }

  async cancelPendingRules() {
    const today = toLocalDate(this.clock.now());
    await this.db.tx('rules_versions', 'readwrite', async (s) => {
      const all = await req(s.rules_versions.getAll());
      for (const v of all) if (v.effectiveDate > today) s.rules_versions.delete(v.version);
    });
  }
}

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => k in (o || {})).map((k) => [k, o[k]]));
const sameRules = (a, b) => JSON.stringify(Object.entries(withDefaults(a).firstRound).sort()) === JSON.stringify(Object.entries(withDefaults(b).firstRound).sort())
  && JSON.stringify(Object.entries(withDefaults(a).secondRound).sort()) === JSON.stringify(Object.entries(withDefaults(b).secondRound).sort());
