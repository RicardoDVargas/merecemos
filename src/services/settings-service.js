import { idbRequest as req } from './database/database.js';
import { DEFAULT_RULES, RULES_REVISION, rulesForDate, validateRules, withDefaults } from '../domain/rules/rules.js';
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
    await this.db.tx(['settings', 'rules_versions', 'judgments'], 'readwrite', async (s) => {
      await migrateLegacyChaos(s.judgments);
      const cur = await req(s.settings.get(SETTINGS_ID));
      if (!cur) s.settings.put(defaultSettings());
      const v1 = await req(s.rules_versions.get(1));
      if (!v1) { s.rules_versions.put({ ...structuredClone(DEFAULT_RULES), createdAt: this.clock.now().toISOString() }); return; }
      // Atualização das regras do SISTEMA (ex.: régua mais rígida): aparelhos com regras antigas
      // recebem uma nova versão, válida a partir de hoje para julgamentos que ainda não começaram.
      // Julgamentos já iniciados/concluídos mantêm a versão com que foram feitos.
      const all = await req(s.rules_versions.getAll());
      const maxRevision = Math.max(...all.map((v) => v.revision || 1));
      if (maxRevision < RULES_REVISION) {
        const today = toLocalDate(this.clock.now());
        const now = this.clock.now().toISOString();
        let version = Math.max(...all.map((v) => v.version)) + 1;
        // Vigente hoje: recebe a régua nova (ou só os ajustes de variedade, se o casal personalizou).
        s.rules_versions.put({ ...upgradeRules(rulesForDate(all, today)), version: version++, revision: RULES_REVISION,
          effectiveDate: today, source: `system-revision-${RULES_REVISION}`, createdAt: now });
        // Mudanças já agendadas para os próximos dias continuam valendo (renumeradas para ficarem por cima).
        for (const p of all.filter((v) => v.effectiveDate > today).sort((a, b) => a.version - b.version)) {
          s.rules_versions.delete(p.version);
          s.rules_versions.put({ ...p, ...upgradeRules(withDefaults(p)), version: version++, revision: RULES_REVISION });
        }
      }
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
        revision: RULES_REVISION,
        effectiveDate: addDays(today, 1),
        firstRound: { ...DEFAULT_RULES.firstRound, ...pick(proposal.firstRound, ['favorable', 'unfavorable', 'releaseMax', 'condemnMin', 'chaosMin']) },
        secondRound: { ...DEFAULT_RULES.secondRound, ...pick(proposal.secondRound, ['favorable', 'unfavorable', 'releaseMax']) },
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

// Régua usada até a revisão 1 (v1.0–v1.2).
const isOldSystemScale = (r) => r.firstRound.releaseMax === 0 && r.firstRound.condemnMin === 200
  && (r.secondRound.releaseMax ?? 0) === 0 && r.firstRound.favorable === -50 && r.firstRound.unfavorable === 100
  && r.secondRound.favorable === -25 && r.secondRound.unfavorable === 100;

/** Atualiza regras para a revisão atual sem atropelar o que o casal personalizou. */
export function upgradeRules(r) {
  if (isOldSystemScale(r)) {
    return {
      firstRound: { ...DEFAULT_RULES.firstRound, chaosMin: r.firstRound.chaosMin ?? DEFAULT_RULES.firstRound.chaosMin },
      secondRound: { ...DEFAULT_RULES.secondRound },
    };
  }
  // Personalizadas: mantém pontos e limites; só aplica as regras de variedade do sistema.
  return {
    firstRound: { ...r.firstRound, minCategories: DEFAULT_RULES.firstRound.minCategories, maxPerCategory: DEFAULT_RULES.firstRound.maxPerCategory },
    secondRound: { ...r.secondRound },
  };
}

/**
 * Na v1.2 o Caos doméstico era um gatilho ('TRG-CAOS') com veredito NÃO MERECEM.
 * Desde a v1.3 é um veredito próprio: converte os registros antigos para as estatísticas baterem.
 */
async function migrateLegacyChaos(store) {
  const all = await req(store.getAll());
  for (const j of all) {
    if (!(j.triggerIds || []).includes('TRG-CAOS')) continue;
    store.put({
      ...j,
      firstRoundVerdict: 'CAOS_DOMESTICO',
      finalVerdict: j.status === 'completed' ? 'CAOS_DOMESTICO' : j.finalVerdict,
      triggerIds: [],
      triggerNames: [],
      migratedFrom: 'TRG-CAOS',
    });
  }
}
