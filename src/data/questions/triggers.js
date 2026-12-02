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
  {
    id: 'TRG-CAOS',
    name: 'Caos doméstico',
    conditions: [{ occurrences: ['briga'], period: 'today' }, { occurrences: ['gatos-negligencia'] }],
  },
];
