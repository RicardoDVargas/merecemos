// Seleção das perguntas da 1ª rodada.
import { addDays } from '../../services/date/local-date.js';
import { occurrenceKeys, overlaps } from './redundancy.js';

export class BankConfigError extends Error {
  constructor(message) { super(message); this.name = 'BankConfigError'; }
}

export const MAX_YESTERDAY_QUESTIONS = 2;

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function tryBuild(pool, judgmentDate, blockedKeys, f, rng) {
  const chosen = [];
  const keys = new Set(blockedKeys);
  const perCat = {};
  let yesterdayCount = 0;
  const canAdd = (q) => {
    if (chosen.includes(q)) return false;
    if ((perCat[q.category] || 0) >= f.maxPerCategory) return false;
    if (q.period === 'yesterday' && yesterdayCount >= MAX_YESTERDAY_QUESTIONS) return false;
    return !overlaps(occurrenceKeys(q, judgmentDate), keys);
  };
  const add = (q) => {
    chosen.push(q);
    perCat[q.category] = (perCat[q.category] || 0) + 1;
    if (q.period === 'yesterday') yesterdayCount++;
    occurrenceKeys(q, judgmentDate).forEach((k) => keys.add(k));
  };
  const shuffled = shuffle(pool, rng);
  const categories = shuffle([...new Set(pool.map((q) => q.category))], rng);
  const targetCats = Math.min(f.minCategories, categories.length);
  // 1) Garante a variedade mínima de categorias.
  for (const cat of categories) {
    if (Object.keys(perCat).length >= targetCats) break;
    const q = shuffled.find((x) => x.category === cat && canAdd(x));
    if (q) add(q);
  }
  // 2) Completa respeitando limites, preferindo categorias ainda pouco usadas.
  while (chosen.length < f.questionCount) {
    const candidates = shuffled.filter(canAdd);
    if (!candidates.length) break;
    const minUse = Math.min(...candidates.map((q) => perCat[q.category] || 0));
    add(candidates.find((q) => (perCat[q.category] || 0) === minUse));
  }
  const ok = chosen.length === f.questionCount && Object.keys(perCat).length >= targetCats;
  return ok ? chosen : null;
}

/**
 * @param bank perguntas (todas as rodadas)
 * @param previous julgamento anterior: { localDate, questions:[{questionId, period, occurrences}] } | null
 */
export function selectFirstRound({ bank, judgmentDate, previous, rules, rng = Math.random }) {
  const f = rules.firstRound;
  const base = bank.filter((q) => q.active && q.round === 1);
  const isYesterday = previous && previous.localDate === addDays(judgmentDate, -1);
  const usedYesterday = new Set(isYesterday ? previous.questions.map((q) => q.questionId) : []);
  // Ocorrências já julgadas ontem (ex.: "refrigerante hoje" ontem == "refrigerante ontem" hoje).
  const blocked = isYesterday
    ? previous.questions.flatMap((q) => occurrenceKeys(q, previous.localDate))
    : [];
  const attempts = [
    base.filter((q) => !usedYesterday.has(q.id)), // estrito: sem repetir ontem
    base,                                          // relaxado: banco pequeno demais
  ];
  for (const pool of attempts) {
    for (let i = 0; i < 60; i++) {
      const r = tryBuild(pool, judgmentDate, blocked, f, rng);
      if (r) return r;
    }
  }
  throw new BankConfigError('Banco de perguntas sem perguntas elegíveis suficientes para a 1ª rodada.');
}
