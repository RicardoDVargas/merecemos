// Categorias do julgamento (seção 25). Todas com a mesma escala, sem pesos.
export const JUDGMENT_CATEGORIES = {
  lanches: { label: 'Lanches', hint: 'hambúrguer, pizza, fast-food, delivery' },
  bebidas: { label: 'Bebidas', hint: 'refrigerante, energético, açucaradas, alcoólicas' },
  frituras: { label: 'Frituras', hint: 'batata frita, salgados, alimentos fritos' },
  doces: { label: 'Doces', hint: 'chocolate, sobremesas, excesso de açúcar' },
  industrializados: { label: 'Industrializados', hint: 'salgadinhos, biscoitos, ultraprocessados' },
  impulsividade: { label: 'Impulsividade', hint: 'pedidos e gastos por impulso com comida' },
  disciplina: { label: 'Disciplina', hint: 'academia, exercícios, atividade física' },
  convivencia: { label: 'Convivência', hint: 'o dia a dia do casal, inclusive os gatos' },
};

// Categorias de tentação (seção 32).
export const TEMPTATION_CATEGORIES = {
  lanches_delivery: { label: 'Lanches e delivery', icon: '🍔' },
  doces_sobremesas: { label: 'Doces e sobremesas', icon: '🍫' },
  bebidas: { label: 'Bebidas', icon: '🥤' },
  frituras_fastfood: { label: 'Frituras e fast-food', icon: '🍟' },
  compras_impulso: { label: 'Compras por impulso', icon: '🛒' },
  outros: { label: 'Outros', icon: '❔' },
};

// Tipos de ocorrência (seção 31).
export const TEMPTATION_TYPES = {
  desire: { label: 'Vontade', verb: 'Bateu vontade' },
  realized: { label: 'Realização', verb: 'Pedimos / consumimos' },
  resisted: { label: 'Resistência', verb: 'Resistimos' },
};

export const VERDICTS = {
  LIBERADOS: { label: 'LIBERADOS' },
  OBSERVACAO: { label: 'OBSERVAÇÃO' },
  NAO_MERECEM: { label: 'NÃO MERECEM' },
  CAOS_DOMESTICO: { label: 'CAOS DOMÉSTICO' },
};

export const PHRASE_CATEGORIES = {
  condemnation: { label: 'Condenação', appliesTo: ['NAO_MERECEM', 'CAOS_DOMESTICO'] },
  release: { label: 'Liberação', appliesTo: ['LIBERADOS'] },
  any: { label: 'Qualquer resultado', appliesTo: ['NAO_MERECEM', 'CAOS_DOMESTICO', 'LIBERADOS'] },
};
