// Categorias do julgamento (seção 25, ampliada na v1.6 a pedido do casal). Mesma escala, sem pesos.
// area: 'comida' (no máximo 3 por rodada) ou 'vida' (treino, gatos, rotina e relação: 1 de cada por rodada).
export const JUDGMENT_CATEGORIES = {
  lanches: { label: 'Lanches', area: 'comida', hint: 'hambúrguer, pizza, fast-food, delivery' },
  bebidas: { label: 'Bebidas', area: 'comida', hint: 'refrigerante, energético, açucaradas, alcoólicas' },
  frituras: { label: 'Frituras', area: 'comida', hint: 'batata frita, salgados, alimentos fritos' },
  doces: { label: 'Doces', area: 'comida', hint: 'chocolate, sobremesas, excesso de açúcar' },
  industrializados: { label: 'Industrializados', area: 'comida', hint: 'salgadinhos, biscoitos, ultraprocessados' },
  impulsividade: { label: 'Impulsividade', area: 'comida', hint: 'pedidos e gastos por impulso com comida' },
  disciplina: { label: 'Treino', area: 'vida', hint: 'academia, exercícios, atividade física' },
  gatos: { label: 'Gatos', area: 'vida', hint: 'cuidado e atenção com os gatos' },
  rotina: { label: 'Rotina e trabalho', area: 'vida', hint: 'trabalho, faculdade, sono, celular, casa' },
  convivencia: { label: 'Relação', area: 'vida', hint: 'o casal entre si' },
};

export const FOOD_CATEGORIES = Object.keys(JUDGMENT_CATEGORIES).filter((k) => JUDGMENT_CATEGORIES[k].area === 'comida');
export const LIFE_CATEGORIES = Object.keys(JUDGMENT_CATEGORIES).filter((k) => JUDGMENT_CATEGORIES[k].area === 'vida');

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
