// Tentações: registros independentes por ocorrência. Edição com auditoria; SEM exclusão.
import { idbRequest as req } from './database/database.js';
import { newId } from './ids.js';
import { toIsoWithOffset } from './date/local-date.js';
import { deriveDateFields, diffForAudit, validateTemptationInput } from '../domain/temptations/temptation-rules.js';

export class TemptationService {
  constructor(db, clock) { this.db = db; this.clock = clock; }

  async create({ type, category, occurredAt }) {
    const now = this.clock.now();
    const at = occurredAt || toIsoWithOffset(now);
    const errors = validateTemptationInput({ type, category, occurredAt: at }, now);
    if (errors.length) throw new Error(errors.join(' '));
    const { localDate, weekday } = deriveDateFields(at);
    const judgment = await this.db.getByIndex('judgments', 'localDate', localDate);
    const rec = {
      id: newId('tnt'),
      type,
      category,
      occurredAt: at,
      localDate,
      weekday,
      judgmentId: judgment?.id || null, // relação informativa; não altera a pontuação
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    await this.db.add('temptations', rec);
    return rec;
  }

  /** Corrige o MESMO registro e grava a trilha (valor anterior, novo, quando). */
  async update(id, changes) {
    const now = this.clock.now();
    return this.db.tx(['temptations', 'temptation_audit', 'judgments'], 'readwrite', async (s) => {
      const cur = await req(s.temptations.get(id));
      if (!cur) throw new Error('Registro não encontrado.');
      const next = { ...cur, ...pick(changes) };
      const errors = validateTemptationInput(next, now);
      if (errors.length) throw new Error(errors.join(' '));
      const entries = diffForAudit(cur, changes);
      if (!entries.length) return cur;
      if (entries.some((e) => e.fieldChanged === 'occurredAt')) {
        Object.assign(next, deriveDateFields(next.occurredAt));
        const j = await req(s.judgments.index('localDate').get(next.localDate));
        next.judgmentId = j?.id || null;
      }
      next.updatedAt = now.toISOString();
      s.temptations.put(next);
      for (const e of entries) {
        s.temptation_audit.put({ id: newId('aud'), temptationId: id, ...e, changedAt: toIsoWithOffset(now) });
      }
      return next;
    });
  }

  async list() {
    const all = await this.db.getAll('temptations');
    return all.sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt));
  }

  get(id) { return this.db.get('temptations', id); }

  async audit(id) {
    const rows = await this.db.getAllByIndex('temptation_audit', 'temptationId', id);
    return rows.sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  }

  async auditAll() {
    const rows = await this.db.getAll('temptation_audit');
    return rows.sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  }
  // Intencionalmente NÃO existe delete(): exclusão de tentações é proibida pela interface.
}

const pick = (c) => Object.fromEntries(['type', 'category', 'occurredAt'].filter((k) => k in c).map((k) => [k, c[k]]));
