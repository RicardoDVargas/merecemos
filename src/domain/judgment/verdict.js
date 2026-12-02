import { scoreRound } from './scoring.js';
import { evaluateTriggers } from './triggers.js';
import { CHAOS_TRIGGER } from '../../data/questions/triggers.js';

export const LIBERADOS = 'LIBERADOS';
export const OBSERVACAO = 'OBSERVACAO';
export const NAO_MERECEM = 'NAO_MERECEM';

export function classifyFirstRound(score, f) {
  if (score <= f.releaseMax) return LIBERADOS;
  if (score >= f.condemnMin) return NAO_MERECEM;
  return OBSERVACAO;
}

export function classifySecondRound(total, s) {
  return total <= s.releaseMax ? LIBERADOS : NAO_MERECEM;
}

/**
 * 1ª rodada: pontua, verifica gatilhos; gatilho acionado => NÃO MERECEM e encerra.
 * @param items [{question, answer}]
 */
export function evaluateFirstRound(items, rules, triggers) {
  const f = rules.firstRound;
  if (items.length !== f.questionCount) throw new Error(`A 1ª rodada exige ${f.questionCount} respostas.`);
  const { total, details } = scoreRound(items, f);
  const enriched = items.map((it, i) => ({ ...it, isFavorable: details[i].isFavorable }));
  const triggerIds = evaluateTriggers(enriched, triggers);
  // Caos doméstico: soma só dos pontos DESFAVORÁVEIS (os "erros"), independente dos acertos.
  const unfavorablePoints = details.filter((d) => !d.isFavorable).reduce((s, d) => s + d.pointsAwarded, 0);
  if (f.chaosMin != null && unfavorablePoints >= f.chaosMin) triggerIds.push(CHAOS_TRIGGER.id);
  const verdict = triggerIds.length ? NAO_MERECEM : classifyFirstRound(total, f);
  return { score: total, unfavorablePoints, details, triggerIds, verdict, final: verdict !== OBSERVACAO };
}

/** 2ª rodada: soma à 1ª e aplica o limite final. Não usa gatilhos. */
export function evaluateSecondRound(firstScore, items, rules) {
  const s = rules.secondRound;
  if (items.length < s.minQuestions || items.length > s.maxQuestions) {
    throw new Error(`A 2ª rodada exige de ${s.minQuestions} a ${s.maxQuestions} respostas.`);
  }
  const { total: roundScore, details } = scoreRound(items, s);
  const total = firstScore + roundScore;
  return { roundScore, total, details, verdict: classifySecondRound(total, s) };
}
