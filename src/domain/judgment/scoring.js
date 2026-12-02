// Motor de pontuação bidirecional. A polaridade da pergunta define o significado da resposta.
const ANSWERS = new Set(['yes', 'no']);
const POLARITIES = new Set(['negative', 'positive']);

/** Resposta favorável: NÃO para comportamento negativo, SIM para comportamento positivo. */
export function isFavorable(polarity, answer) {
  if (!POLARITIES.has(polarity)) throw new Error(`Polaridade inválida: ${polarity}`);
  if (!ANSWERS.has(answer)) throw new Error(`Resposta inválida: ${answer}`);
  return polarity === 'negative' ? answer === 'no' : answer === 'yes';
}

/** Pontos (em unidades inteiras) de uma resposta, segundo a tabela da rodada. */
export function scoreAnswer(polarity, answer, roundRules) {
  const favorable = isFavorable(polarity, answer);
  return { favorable, points: favorable ? roundRules.favorable : roundRules.unfavorable };
}

/**
 * Pontua uma rodada inteira.
 * @param items [{ question: {id, polarity, ...}, answer: 'yes'|'no' }]
 * @returns { total, details: [{questionId, answer, isFavorable, pointsAwarded}] }
 */
export function scoreRound(items, roundRules) {
  let total = 0;
  const details = items.map(({ question, answer }) => {
    const { favorable, points } = scoreAnswer(question.polarity, answer, roundRules);
    total += points;
    return { questionId: question.id, answer, isFavorable: favorable, pointsAwarded: points };
  });
  return { total, details };
}
