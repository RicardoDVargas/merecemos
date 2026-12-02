// Gatilhos especiais — SECRETOS: não exibir as condições na interface.
// Só na 1ª rodada; só punem. Cada condição precisa ser satisfeita por uma resposta
// DESFAVORÁVEL diferente (uma resposta não satisfaz duas condições).
export const TRIGGERS = [
  {
    id: 'TRG-COMBO',
    name: 'Combo completo',
    conditions: [{ categories: ['lanches'] }, { categories: ['frituras'] }, { categories: ['bebidas'] }],
  },
  {
    id: 'TRG-DELIVERY',
    name: 'Reincidência no delivery',
    conditions: [{ occurrences: ['delivery'], period: 'today' }, { occurrences: ['delivery'], period: 'yesterday' }],
  },
  {
    id: 'TRG-SABOTAGEM',
    name: 'Autossabotagem',
    conditions: [{ categories: ['disciplina'] }, { categories: ['impulsividade'] }, { categories: ['doces', 'industrializados'] }],
  },
];

// "Caos doméstico" não é combinação secreta: é um PARÂMETRO das regras (firstRound.chaosMin).
// Condena automaticamente quando a soma dos pontos DESFAVORÁVEIS da 1ª rodada atinge o limite.
export const CHAOS_TRIGGER = { id: 'TRG-CAOS', name: 'Caos doméstico' };
