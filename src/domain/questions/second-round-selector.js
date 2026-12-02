// Seleção das perguntas complementares (2ª rodada), conforme as respostas da 1ª.
import { BankConfigError, shuffle } from './question-selector.js';
import { occurrenceKeys, overlaps } from './redundancy.js';

/**
 * Quantas perguntas a 2ª rodada terá.
 * Correção de falha do documento: com 1ª rodada = +1,00 e favorável = -0,25, três perguntas
 * nunca conseguem absolver (mínimo possível +0,25). Garantimos que a absolvição seja
 * matematicamente possível escolhendo n >= necessário, sempre dentro de 3..5.
 */
export function secondRoundSize(firstScore, rules, rng = Math.random) {
  const s = rules.secondRound;
  const needed = Math.ceil((firstScore - s.releaseMax) / -s.favorable);
  const min = Math.min(Math.max(needed, s.minQuestions), s.maxQuestions);
  return min + Math.floor(rng() * (s.maxQuestions - min + 1));
}

/**
 * @param firstRoundItems [{question, answer, isFavorable}]
 */
export function selectSecondRound({ bank, judgmentDate, firstRoundItems, firstScore, rules, rng = Math.random }) {
  const s = rules.secondRound;
  const n = secondRoundSize(firstScore, rules, rng);
  // Perguntas complementares falam de hoje: o contexto vem só do que foi admitido para HOJE.
  const unfav = firstRoundItems.filter((i) => !i.isFavorable && i.question.period !== 'yesterday');
  const unfavOcc = new Set(unfav.flatMap((i) => i.question.occurrences || []));
  const unfavCat = new Set(unfav.map((i) => i.question.category));
  const askedKeys = new Set(firstRoundItems.flatMap((i) => occurrenceKeys(i.question, judgmentDate)));

  const candidates = bank
    .filter((q) => q.active && q.round === 2)
    .filter((q) => !q.requires.length || q.requires.some((o) => unfavOcc.has(o)))
    .filter((q) => !overlaps(occurrenceKeys(q, judgmentDate), askedKeys))
    .map((q) => ({
      q,
      score: (q.requires.length ? 4 : 0) + (unfavCat.has(q.category) ? 2 : 0) + rng(),
    }))
    .sort((a, b) => b.score - a.score);

  const chosen = [];
  const keys = new Set();
  const dims = {};
  const fits = (q, dimLimit) =>
    !chosen.includes(q) && (dims[q.dimension] || 0) < dimLimit && !overlaps(occurrenceKeys(q, judgmentDate), keys);
  for (const dimLimit of [1, 2, Infinity]) {
    for (const { q } of candidates) {
      if (chosen.length >= n) break;
      if (!fits(q, dimLimit)) continue;
      chosen.push(q);
      dims[q.dimension] = (dims[q.dimension] || 0) + 1;
      occurrenceKeys(q, judgmentDate).forEach((k) => keys.add(k));
    }
  }
  if (chosen.length < s.minQuestions) {
    throw new BankConfigError('Banco de perguntas sem perguntas complementares suficientes.');
  }
  return shuffle(chosen, rng);
}
