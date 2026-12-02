// Seleção de frases: filtra pelo resultado, mistura sistema + casal, evita repetição.
import { PHRASE_CATEGORIES } from '../../data/categories.js';

/** Janela de não repetição (decisão técnica): até 5 últimas frases, nunca maior que (elegíveis - 1). */
export const REPEAT_WINDOW = 5;

export function eligiblePhrases(verdict, systemPhrases, customPhrases) {
  const sys = systemPhrases.filter((p) => p.verdict === verdict).map((p) => ({ id: p.id, text: p.text, source: 'system' }));
  const cus = customPhrases
    .filter((p) => (PHRASE_CATEGORIES[p.category]?.appliesTo || []).includes(verdict))
    .map((p) => ({ id: `custom:${p.id}`, text: p.text, source: 'custom' }));
  return [...sys, ...cus];
}

/**
 * @param recent ids das frases exibidas mais recentemente (mais recente primeiro)
 * @param lastSource 'system' | 'custom' | null — fonte da última frase exibida, para alternar
 */
export function selectPhrase({ verdict, systemPhrases, customPhrases, recent = [], lastSource = null, rng = Math.random }) {
  const all = eligiblePhrases(verdict, systemPhrases, customPhrases);
  if (!all.length) return null;
  const window = Math.max(0, Math.min(REPEAT_WINDOW, all.length - 1));
  const blocked = new Set(recent.slice(0, window));
  let fresh = all.filter((p) => !blocked.has(p.id));
  if (!fresh.length) fresh = all; // esgotou as alternativas: repetição permitida
  const sources = new Set(fresh.map((p) => p.source));
  if (sources.size === 2) {
    const want = lastSource === 'custom' ? 'system' : lastSource === 'system' ? 'custom' : (rng() < 0.5 ? 'system' : 'custom');
    fresh = fresh.filter((p) => p.source === want);
  }
  return fresh[Math.floor(rng() * fresh.length)];
}
