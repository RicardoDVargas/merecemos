// Seleção das perguntas da 1ª rodada, com regras de VARIEDADE.
import { addDays } from '../../services/date/local-date.js';
import { occurrenceKeys, overlaps } from './redundancy.js';
import { FOOD_CATEGORIES, LIFE_CATEGORIES } from '../../data/categories.js';

export class BankConfigError extends Error {
  constructor(message) { super(message); this.name = 'BankConfigError'; }
}

// Variedade (além de rules.firstRound.minCategories / maxPerCategory):
export const MAX_YESTERDAY_QUESTIONS = 2; // foco no dia de hoje
export const MAX_PER_KIND = 2;            // no máximo 2 do mesmo TIPO (ex.: 2 de "consumo")
export const MIN_KINDS = 4;               // pelo menos 4 tipos diferentes
export const MIN_POSITIVE = 1;            // pelo menos 1 pergunta em que o SIM é bom...
export const MAX_POSITIVE = 3;            // ...e no máximo 3 (evita rodada "fácil")
export const RECENT_DAYS = 3;             // não repetir perguntas dos últimos 3 julgamentos
// Composição (v1.6): a rodada não pode virar "comida, comida, comida".
export const MAX_FOOD = 3;                // no máximo 3 perguntas de comida
// ...e 1 pergunta de CADA área da vida (treino, gatos, rotina e trabalho, relação), quando houver.
const isFood = (q) => FOOD_CATEGORIES.includes(q.category);

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const count = (map, k) => map[k] || 0;

function tryBuild(pool, judgmentDate, blockedKeys, rules, rng) {
  // Com poucas categorias elegíveis, relaxa o limite por categoria até o máximo do documento (3).
  const nCats = new Set(pool.map((x) => x.category)).size;
  const f = { ...rules, maxPerCategory: Math.max(rules.maxPerCategory, Math.min(3, Math.ceil(rules.questionCount / Math.max(1, nCats)))) };
  const chosen = [];
  const keys = new Set(blockedKeys);
  const topics = new Set();
  const perCat = {};
  const perKind = {};
  let yesterdayCount = 0;
  let positives = 0;
  let foodCount = 0;
  let foodCap = MAX_FOOD;
  const canAdd = (q) => {
    if (chosen.includes(q)) return false;
    if (isFood(q) && foodCount >= foodCap) return false;
    if (count(perCat, q.category) >= f.maxPerCategory) return false;
    if (q.kind && count(perKind, q.kind) >= MAX_PER_KIND) return false;
    if (q.topic && topics.has(q.topic)) return false;
    if (q.period === 'yesterday' && yesterdayCount >= MAX_YESTERDAY_QUESTIONS) return false;
    if (q.polarity === 'positive' && positives >= MAX_POSITIVE) return false;
    return !overlaps(occurrenceKeys(q, judgmentDate), keys);
  };
  const add = (q) => {
    chosen.push(q);
    perCat[q.category] = count(perCat, q.category) + 1;
    if (q.kind) perKind[q.kind] = count(perKind, q.kind) + 1;
    if (q.topic) topics.add(q.topic);
    if (q.period === 'yesterday') yesterdayCount++;
    if (q.polarity === 'positive') positives++;
    if (isFood(q)) foodCount++;
    occurrenceKeys(q, judgmentDate).forEach((k) => keys.add(k));
  };
  const shuffled = shuffle(pool, rng);
  const categories = shuffle([...new Set(pool.map((q) => q.category))], rng);
  const targetCats = Math.min(f.minCategories, categories.length);
  // 0) Uma pergunta de cada área da vida do casal.
  for (const cat of shuffle(LIFE_CATEGORIES, rng)) {
    const qq = shuffled.find((x) => x.category === cat && canAdd(x));
    if (qq) add(qq);
  }
  // 1) Variedade mínima de categorias.
  for (const cat of categories) {
    if (Object.keys(perCat).length >= targetCats) break;
    const qq = shuffled.find((x) => x.category === cat && canAdd(x));
    if (qq) add(qq);
  }
  // 2) Completa preferindo a categoria e o TIPO menos usados até agora.
  //    Se o banco não tiver perguntas de vida suficientes, o limite de comida é relaxado.
  while (chosen.length < f.questionCount) {
    let candidates = shuffled.filter(canAdd);
    if (!candidates.length && foodCap < f.questionCount) { foodCap = f.questionCount; candidates = shuffled.filter(canAdd); }
    if (!candidates.length) break;
    const weight = (x) => count(perCat, x.category) * 2 + (x.kind ? count(perKind, x.kind) : 0);
    const best = Math.min(...candidates.map(weight));
    add(candidates.find((x) => weight(x) === best));
  }
  const kinds = new Set(chosen.map((x) => x.kind).filter(Boolean));
  const hasKinds = !pool.some((x) => x.kind) || kinds.size >= Math.min(MIN_KINDS, new Set(pool.map((x) => x.kind)).size);
  const hasPositive = !pool.some((x) => x.polarity === 'positive') || positives >= MIN_POSITIVE;
  const ok = chosen.length === f.questionCount && Object.keys(perCat).length >= targetCats && hasKinds && hasPositive;
  return ok ? chosen : null;
}

/**
 * @param bank perguntas (todas as rodadas)
 * @param previous julgamento de ontem: { localDate, questions:[{questionId, period, occurrences}] } | null
 *                 (bloqueia julgar de novo a mesma ocorrência)
 * @param recent   julgamentos recentes: [{ localDate, questionIds:[] }] — evita repetir perguntas
 */
export function selectFirstRound({ bank, judgmentDate, previous, recent = [], rules, rng = Math.random }) {
  const f = rules.firstRound;
  const base = bank.filter((q) => q.active && q.round === 1);
  const isYesterday = previous && previous.localDate === addDays(judgmentDate, -1);
  const usedYesterday = new Set(isYesterday ? previous.questions.map((q) => q.questionId) : []);
  const windowStart = addDays(judgmentDate, -RECENT_DAYS);
  const usedRecently = new Set(recent.filter((r) => r.localDate >= windowStart && r.localDate < judgmentDate).flatMap((r) => r.questionIds));
  for (const id of usedYesterday) usedRecently.add(id);
  // Ocorrências já julgadas ontem (ex.: "refrigerante hoje" ontem == "refrigerante ontem" hoje).
  const blocked = isYesterday
    ? previous.questions.flatMap((q) => occurrenceKeys(q, previous.localDate))
    : [];
  const attempts = [
    base.filter((q) => !usedRecently.has(q.id)), // ideal: nada dos últimos dias
    base.filter((q) => !usedYesterday.has(q.id)), // relaxa: só não repete ontem
    base,                                          // banco pequeno demais
  ];
  for (const pool of attempts) {
    for (let i = 0; i < 120; i++) {
      const r = tryBuild(pool, judgmentDate, blocked, f, rng);
      if (r) return r;
    }
  }
  throw new BankConfigError('Banco de perguntas sem perguntas elegíveis suficientes para a 1ª rodada.');
}
