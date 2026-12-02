// Formato e validação de backups JSON (puro, testável sem navegador).
import { isValidLocalDate } from '../../services/date/local-date.js';
import { TEMPTATION_CATEGORIES, TEMPTATION_TYPES, PHRASE_CATEGORIES } from '../../data/categories.js';

export const BACKUP_FORMAT = 'merecemos-backup';
export const DATA_SCHEMA_VERSION = 1;
export const DATA_STORES = ['judgments', 'temptations', 'temptation_audit', 'custom_phrases', 'rules_versions'];

export function buildBackup(data, backupType, now = new Date()) {
  const recordCounts = Object.fromEntries(DATA_STORES.map((s) => [s, (data[s] || []).length]));
  return {
    format: BACKUP_FORMAT,
    app: 'MERECEMOS?',
    schemaVersion: DATA_SCHEMA_VERSION,
    createdAt: now.toISOString(),
    backupType,
    recordCounts,
    data: {
      ...Object.fromEntries(DATA_STORES.map((s) => [s, data[s] || []])),
      settings: data.settings || null,
    },
  };
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.length > 0;
const isIso = (v) => isStr(v) && !Number.isNaN(new Date(v).getTime());

/**
 * Valida estrutura, versão e registros. Retorna { ok, errors, summary }.
 * Aceita string (conteúdo do arquivo) ou objeto.
 */
export function validateBackup(input) {
  const errors = [];
  let b = input;
  if (typeof input === 'string') {
    try { b = JSON.parse(input); } catch { return { ok: false, errors: ['Arquivo corrompido: não é um JSON válido.'] }; }
  }
  if (!isObj(b) || b.format !== BACKUP_FORMAT) return { ok: false, errors: ['Este arquivo não é um backup do MERECEMOS?.'] };
  if (!Number.isInteger(b.schemaVersion) || b.schemaVersion < 1) return { ok: false, errors: ['Versão do backup ausente ou inválida.'] };
  if (b.schemaVersion > DATA_SCHEMA_VERSION) {
    return { ok: false, errors: [`Backup de uma versão mais nova do aplicativo (${b.schemaVersion}). Atualize o app antes de restaurar.`] };
  }
  if (!isIso(b.createdAt)) errors.push('Data do backup inválida.');
  if (!isObj(b.data)) return { ok: false, errors: ['Backup sem dados.'] };
  for (const s of DATA_STORES) {
    if (!Array.isArray(b.data[s])) errors.push(`Coleção "${s}" ausente ou inválida.`);
    else if (b.data[s].some((r) => !isObj(r))) errors.push(`Coleção "${s}" contém registros vazios ou inválidos.`);
  }
  if (errors.length) return { ok: false, errors };

  const ids = (arr) => new Set(arr.map((r) => r.id));
  const dates = new Set();
  b.data.judgments.forEach((j, i) => {
    const roundOk = (r) => isObj(r) && [1, 2].includes(r.round) && Array.isArray(r.questions)
      && r.questions.every((q) => isObj(q) && isStr(q.questionId) && isStr(q.text) && isStr(q.category) && ['negative', 'positive'].includes(q.polarity))
      && Array.isArray(r.answers ?? []) && (r.answers ?? []).every((a) => isObj(a) && ['yes', 'no'].includes(a.answer));
    const STATUSES = ['in_progress', 'observation', 'completed', 'expired'];
    if (!isStr(j.id) || !isValidLocalDate(j.localDate) || !STATUSES.includes(j.status) || !Array.isArray(j.rounds) || !j.rounds.length || !j.rounds.every(roundOk)) {
      errors.push(`Julgamento #${i + 1} inválido.`);
    } else if (dates.has(j.localDate)) {
      errors.push(`Mais de um julgamento na data ${j.localDate}.`);
    } else dates.add(j.localDate);
  });
  b.data.temptations.forEach((t, i) => {
    if (!isStr(t.id) || !TEMPTATION_TYPES[t.type] || !TEMPTATION_CATEGORIES[t.category] || !isValidLocalDate(t.localDate) || !isIso(t.occurredAt)) {
      errors.push(`Tentação #${i + 1} inválida.`);
    }
  });
  const tIds = ids(b.data.temptations);
  b.data.temptation_audit.forEach((a, i) => {
    if (!isStr(a.id) || !tIds.has(a.temptationId) || !isStr(a.fieldChanged) || !isIso(a.changedAt)) errors.push(`Registro de auditoria #${i + 1} inválido.`);
  });
  b.data.custom_phrases.forEach((p, i) => {
    if (!isStr(p.id) || !isStr(p.text) || !PHRASE_CATEGORIES[p.category]) errors.push(`Frase #${i + 1} inválida.`);
  });
  b.data.rules_versions.forEach((r, i) => {
    if (!Number.isInteger(r.version) || !isValidLocalDate(r.effectiveDate) || !isObj(r.firstRound) || !isObj(r.secondRound)) errors.push(`Versão de regras #${i + 1} inválida.`);
  });
  for (const s of DATA_STORES) {
    const key = s === 'rules_versions' ? 'version' : 'id';
    if (new Set(b.data[s].map((r) => r[key])).size !== b.data[s].length) errors.push(`Identificadores duplicados em "${s}".`);
  }
  if (errors.length > 20) errors.splice(20, errors.length, '…e outros erros.');
  return {
    ok: errors.length === 0,
    errors,
    summary: {
      createdAt: b.createdAt,
      backupType: b.backupType,
      counts: Object.fromEntries(DATA_STORES.map((s) => [s, b.data[s].length])),
    },
    backup: b,
  };
}
