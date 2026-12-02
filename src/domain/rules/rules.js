// Versões de regras. Pontos em UNIDADES INTEIRAS: 100 unidades = 1 ponto.
// Evita erros de ponto flutuante (0,1 + 0,2 ≠ 0,3).
export const SCALE = 100;

export const DEFAULT_RULES = Object.freeze({
  version: 1,
  effectiveDate: '2000-01-01',
  firstRound: Object.freeze({
    questionCount: 7,
    favorable: -50,      // -0,50
    unfavorable: 100,    // +1
    releaseMax: 0,       // score <= 0  -> LIBERADOS
    condemnMin: 200,     // score >= 2  -> NÃO MERECEM ; entre os dois -> OBSERVAÇÃO
    chaosMin: 500,       // Caos doméstico: pontos desfavoráveis >= 5 -> condenação automática
    minCategories: 3,
    maxPerCategory: 3,
  }),
  secondRound: Object.freeze({
    minQuestions: 3,
    maxQuestions: 5,
    favorable: -25,      // -0,25
    unfavorable: 100,    // +1
    releaseMax: 0,       // total <= 0 -> LIBERADOS ; > 0 -> NÃO MERECEM
  }),
});

export const toPoints = (units) => units / SCALE;
export const toUnits = (points) => Math.round(Number(points) * SCALE);

/** Formata unidades como pontos em pt-BR: -50 -> "-0,50" */
export function formatPoints(units) {
  const v = units / SCALE;
  const s = v.toFixed(2).replace('.', ',');
  return v > 0 ? `+${s}` : s;
}

/** Regras vigentes em uma data: maior versão com effectiveDate <= data. */
export function rulesForDate(versions, localDate) {
  const eligible = (versions || []).filter((v) => v.effectiveDate <= localDate);
  if (!eligible.length) return DEFAULT_RULES;
  return withDefaults(eligible.reduce((a, b) => (b.version > a.version ? b : a)));
}

/** Versões gravadas antes de um parâmetro existir recebem o valor padrão dele. */
export function withDefaults(r) {
  return {
    ...r,
    firstRound: { ...DEFAULT_RULES.firstRound, ...r.firstRound },
    secondRound: { ...DEFAULT_RULES.secondRound, ...r.secondRound },
  };
}

/**
 * Valida uma proposta de regras editáveis. Retorna lista de erros (vazia = ok) e avisos.
 * Itens fixos por decisão aprovada (7 perguntas, 3 a 5 na segunda rodada, limites de categoria)
 * não são editáveis pela interface.
 */
export function validateRules(r) {
  const errors = [];
  const warnings = [];
  const f = r.firstRound;
  const s = r.secondRound;
  const isStep = (u) => Number.isInteger(u) && u % 25 === 0;
  if (!Number.isInteger(f.chaosMin) || f.chaosMin <= 0 || f.chaosMin % 25 !== 0) errors.push('Caos doméstico: use um valor maior que zero, em múltiplos de 0,25.');
  for (const [name, u] of [['1ª rodada favorável', f.favorable], ['1ª rodada desfavorável', f.unfavorable], ['2ª rodada favorável', s.favorable], ['2ª rodada desfavorável', s.unfavorable], ['limite LIBERADOS', f.releaseMax], ['limite NÃO MERECEM', f.condemnMin]]) {
    if (!isStep(u)) errors.push(`${name}: use múltiplos de 0,25.`);
  }
  if (f.favorable >= 0 || s.favorable >= 0) errors.push('Resposta favorável deve valer menos que zero.');
  if (f.unfavorable <= 0 || s.unfavorable <= 0) errors.push('Resposta desfavorável deve valer mais que zero.');
  if (f.releaseMax >= f.condemnMin) errors.push('O limite de LIBERADOS deve ser menor que o de NÃO MERECEM.');
  if (Math.abs(f.favorable) > 1000 || Math.abs(f.unfavorable) > 1000 || Math.abs(s.favorable) > 1000 || Math.abs(s.unfavorable) > 1000) errors.push('Valores devem ficar entre -10 e +10 pontos.');
  if (!errors.length) {
    // Checa se a faixa OBSERVAÇÃO é alcançável e se a 2ª rodada consegue absolver.
    const reach = observationScores(r);
    if (!reach.length) warnings.push('Com esses valores nenhuma combinação de respostas resulta em OBSERVAÇÃO: a segunda rodada nunca acontecerá.');
    const unabsolvable = reach.filter((sc) => sc + s.maxQuestions * s.favorable > s.releaseMax);
    if (unabsolvable.length) warnings.push('Com esses valores a segunda rodada não consegue absolver em alguns casos de OBSERVAÇÃO.');
    if (f.chaosMin > f.questionCount * f.unfavorable) warnings.push('Com esse limite o Caos doméstico nunca será acionado.');
  }
  return { errors, warnings };
}

/** Todas as pontuações de 1ª rodada possíveis que caem em OBSERVAÇÃO. */
export function observationScores(r) {
  const f = r.firstRound;
  const out = [];
  for (let k = 0; k <= f.questionCount; k++) {
    const sc = k * f.unfavorable + (f.questionCount - k) * f.favorable;
    if (sc > f.releaseMax && sc < f.condemnMin) out.push(sc);
  }
  return out;
}
