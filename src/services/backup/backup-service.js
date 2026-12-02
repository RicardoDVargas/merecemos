// Backups: exportação manual (arquivo JSON), automáticos semanais locais e restauração.
import { idbRequest as req } from '../database/database.js';
import { newId } from '../ids.js';
import { buildBackup, validateBackup, DATA_STORES } from '../../domain/backup/backup-format.js';

export const AUTO_BACKUP_INTERVAL_DAYS = 7;
export const MANUAL_BACKUP_STALE_DAYS = 14;
export const RETENTION = { automatic: 4, pre_restore: 5, pre_reset: 5 };
const DAY = 86400000;

export class BackupService {
  constructor(db, clock, settings) { this.db = db; this.clock = clock; this.settings = settings; }

  async collect() {
    return this.db.tx([...DATA_STORES, 'settings'], 'readonly', async (s) => {
      const out = {};
      for (const name of DATA_STORES) out[name] = await req(s[name].getAll());
      out.settings = (await req(s.settings.get('app'))) || null;
      return out;
    });
  }

  async build(type) { return buildBackup(await this.collect(), type, this.clock.now()); }

  /** Guarda uma cópia DENTRO do navegador (não substitui cópia externa). */
  async saveLocal(type) {
    const backup = await this.build(type);
    const meta = {
      id: newId('bkp'),
      createdAt: backup.createdAt,
      backupType: type,
      schemaVersion: backup.schemaVersion,
      recordCounts: backup.recordCounts,
      storageLocation: 'indexeddb-local',
      payload: backup,
    };
    await this.db.tx('backups', 'readwrite', async (s) => {
      s.backups.put(meta);
      const limit = RETENTION[type];
      if (!limit) return;
      const all = (await req(s.backups.getAll())).filter((b) => b.backupType === type).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      for (const old of all.slice(limit)) s.backups.delete(old.id);
    });
    return meta;
  }

  /** Verificado ao abrir/retornar ao app (o navegador não garante tarefas em segundo plano). */
  async maybeAutomatic() {
    const st = await this.settings.get();
    const last = st.lastAutomaticBackupAt ? new Date(st.lastAutomaticBackupAt).getTime() : 0;
    if (this.clock.now().getTime() - last < AUTO_BACKUP_INTERVAL_DAYS * DAY) return null;
    const data = await this.collect();
    const hasData = ['judgments', 'temptations', 'custom_phrases'].some((s) => data[s].length);
    if (!hasData) return null;
    const meta = await this.saveLocal('automatic');
    await this.settings.update({ lastAutomaticBackupAt: meta.createdAt });
    return meta;
  }

  async listLocal() {
    const all = await this.db.getAll('backups');
    return all.map(({ payload, ...m }) => m).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getLocal(id) { return (await this.db.get('backups', id))?.payload || null; }

  async markManualExport() {
    return this.settings.update({ lastManualBackupAt: this.clock.now().toISOString() });
  }

  /** true quando nunca houve exportação manual (e há dados) ou ela tem mais de 14 dias. */
  async manualBackupStale() {
    const st = await this.settings.get();
    if (!st.lastManualBackupAt) {
      const [j, t] = await Promise.all([this.db.getAll('judgments'), this.db.getAll('temptations')]);
      return j.length + t.length >= 3;
    }
    return this.clock.now().getTime() - new Date(st.lastManualBackupAt).getTime() > MANUAL_BACKUP_STALE_DAYS * DAY;
  }

  /**
   * Restaura SUBSTITUINDO os dados atuais (sem mesclar).
   * Antes, grava backup 'pre_restore' dos dados atuais. Backups locais são preservados.
   */
  async restore(input) {
    const v = validateBackup(input);
    if (!v.ok) throw new Error(v.errors.join('\n'));
    const pre = await this.saveLocal('pre_restore');
    const { data } = v.backup;
    await this.db.tx([...DATA_STORES, 'settings'], 'readwrite', async (s) => {
      const curSettings = await req(s.settings.get('app'));
      for (const name of DATA_STORES) {
        s[name].clear();
        for (const rec of data[name]) s[name].put(rec);
      }
      // Mantém os controles de backup deste aparelho.
      if (curSettings) s.settings.put(curSettings);
    });
    await this.settings.init(); // garante regras v1 caso o arquivo não as tenha
    return { preRestoreBackupId: pre.id, counts: v.summary.counts };
  }

  /**
   * RESET GERAL (ferramenta de teste pedida pelo casal): apaga julgamentos (inclusive o de hoje),
   * tentações, auditoria, frases e regras personalizadas. Antes, guarda uma cópia 'pre_reset'.
   * Preserva as cópias locais de backup e as configurações do aparelho.
   */
  async resetAll() {
    const pre = await this.saveLocal('pre_reset');
    await this.db.tx(DATA_STORES, 'readwrite', (s) => { for (const name of DATA_STORES) s[name].clear(); });
    await this.settings.init(); // recria as regras padrão
    return { preResetBackupId: pre.id };
  }
}
