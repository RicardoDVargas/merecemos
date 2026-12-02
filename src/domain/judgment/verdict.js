import { scoreRound } from './scoring.js';
import { evaluateTriggers } from './triggers.js';

export const LIBERADOS = 'LIBERADOS';
export const OBSERVACAO = 'OBSERVACAO';
export const NAO_MERECEM = 'NAO_MERECEM';
export const CAOS_DOMESTICO = 'CAOS_DOMESTICO'; // erros demais: veredito próprio, conta como condenação
export const isCondemnation = (v) => v === NAO_MERECEM || v === CAOS_DOMESTICO;

export function classifyFirstRound(score, f) {
  if (score <= f.releaseMax) return LIBERADOS;
  if (score >= f.condemnMin) return NAO_MERECEM;
  return OBSERVACAO;
}

export function classifySecondRound(total, s) {
  return total <= s.releaseMax ? LIBERADOS : NAO_MERECEM;
}

/**
 * 1ª rodada: pontua e verifica, nesta ordem:
 *  1. Caos doméstico (pontos desfavoráveis >= chaosMin) => CAOS DOMÉSTICO e encerra;
 *  2. gatilhos secretos => NÃO MERECEM e encerra;
 *  3. faixas de pontuação.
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
  const chaos = f.chaosMin != null && unfavorablePoints >= f.chaosMin;
  const verdict = chaos ? CAOS_DOMESTICO : triggerIds.length ? NAO_MERECEM : classifyFirstRound(total, f);
  // No Caos, os gatilhos secretos não contam (o Caos prevalece e é o motivo da condenação).
  return { score: total, unfavorablePoints, chaos, details, triggerIds: chaos ? [] : triggerIds, verdict, final: verdict !== OBSERVACAO };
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
