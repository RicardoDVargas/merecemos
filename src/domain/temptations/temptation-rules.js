// Regras de domínio das tentações (independentes do julgamento; sem identificação individual).
import { TEMPTATION_CATEGORIES, TEMPTATION_TYPES } from '../../data/categories.js';
import { isValidLocalDate, toLocalDate, weekdayOf } from '../../services/date/local-date.js';

export const EDITABLE_FIELDS = ['type', 'category', 'occurredAt'];

export function validateTemptationInput({ type, category, occurredAt }) {
  const errors = [];
  if (!TEMPTATION_TYPES[type]) errors.push('Escolha o tipo de ocorrência.');
  if (!TEMPTATION_CATEGORIES[category]) errors.push('Escolha a categoria.');
  const d = new Date(occurredAt);
  if (!occurredAt || Number.isNaN(d.getTime())) errors.push('Data e hora inválidas.');
  return errors;
}

/** Deriva data local e dia da semana a partir do instante da ocorrência. */
export function deriveDateFields(occurredAt) {
  const localDate = toLocalDate(new Date(occurredAt));
  return { localDate, weekday: weekdayOf(localDate) };
}

/**
 * Compara registro atual com alterações e gera as entradas de auditoria.
 * Só os campos editáveis entram; campos derivados (data/dia da semana) acompanham occurredAt.
 */
export function diffForAudit(current, changes) {
  const entries = [];
  for (const field of EDITABLE_FIELDS) {
    if (!(field in changes)) continue;
    const oldValue = current[field];
    let newValue = changes[field];
    if (field === 'occurredAt') {
      // Compara o instante, não a string (formatos diferentes para o mesmo horário).
      if (new Date(oldValue).getTime() === new Date(newValue).getTime()) continue;
    } else if (oldValue === newValue) continue;
    entries.push({ fieldChanged: field, oldValue, newValue });
  }
  return entries;
}

export { isValidLocalDate };
