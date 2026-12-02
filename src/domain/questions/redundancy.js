// Controle de redundância: duas perguntas são redundantes quando avaliam a MESMA ocorrência
// no MESMO dia de referência (hoje/ontem convertidos para data absoluta).
import { addDays } from '../../services/date/local-date.js';

export function referenceDate(question, judgmentDate) {
  return question.period === 'yesterday' ? addDays(judgmentDate, -1) : judgmentDate;
}

/** Chaves "ocorrência@data" de uma pergunta. */
export function occurrenceKeys(question, judgmentDate) {
  const d = referenceDate(question, judgmentDate);
  return (question.occurrences || []).map((o) => `${o}@${d}`);
}

export function overlaps(keysA, keySet) {
  return keysA.some((k) => keySet.has(k));
}
