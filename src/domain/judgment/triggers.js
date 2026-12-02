// Avaliação dos gatilhos especiais (só 1ª rodada, só punitivos).

function matches(condition, item) {
  const q = item.question;
  if (condition.period && q.period !== condition.period) return false;
  if (condition.categories && !condition.categories.includes(q.category)) return false;
  if (condition.occurrences && !condition.occurrences.some((o) => (q.occurrences || []).includes(o))) return false;
  return true;
}

/** Cada condição precisa de uma resposta desfavorável distinta (emparelhamento por backtracking). */
function satisfiable(conditions, unfavorable) {
  const used = new Set();
  const go = (i) => {
    if (i === conditions.length) return true;
    for (let j = 0; j < unfavorable.length; j++) {
      if (used.has(j) || !matches(conditions[i], unfavorable[j])) continue;
      used.add(j);
      if (go(i + 1)) return true;
      used.delete(j);
    }
    return false;
  };
  return go(0);
}

/**
 * @param items [{ question, answer, isFavorable }]
 * @returns ids dos gatilhos acionados
 */
export function evaluateTriggers(items, triggers) {
  const unfavorable = items.filter((i) => i.isFavorable === false);
  if (!unfavorable.length) return [];
  return triggers.filter((t) => t.conditions.length && satisfiable(t.conditions, unfavorable)).map((t) => t.id);
}
