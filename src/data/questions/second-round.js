// Banco da 2ª rodada (complementar). Só aparece após OBSERVAÇÃO.
// dimension: intencao | circunstancia | disciplina | reincidencia | responsabilidade
// requires: só é elegível se ALGUMA destas ocorrências recebeu resposta desfavorável na 1ª rodada
//           (perguntas que só fazem sentido se o comportamento aconteceu). Vazio = pergunta geral.
// occurrences: usado para não repetir algo já perguntado na 1ª rodada.
const q = (id, category, polarity, dimension, requires, occurrences, text) =>
  ({ id, round: 2, category, polarity, dimension, requires, occurrences, period: 'today', text, active: true });

const LANCHE = ['delivery', 'hamburguer', 'pizza', 'fastfood', 'app-delivery'];
const BEBIDA = ['refrigerante', 'energetico', 'alcool', 'bebida-acucarada'];
const FRITURA = ['batata-frita', 'salgado-frito', 'fritura'];
const DOCE = ['doce', 'chocolate', 'sobremesa', 'excesso-acucar', 'doce-noite'];
const INDUSTRIAL = ['salgadinho', 'biscoito', 'besteira', 'pronto'];
const IMPULSO = ['gasto-impulso', 'compra-fora-plano', 'delivery-com-comida', 'app-delivery'];
const TREINO = ['academia', 'atividade', 'atividade-planejada', 'caminhada', 'sofa'];

export const SECOND_ROUND_QUESTIONS = [
  // Lanches
  q('S-L01', 'lanches', 'positive', 'intencao', LANCHE, [], 'O lanche foi planejado com antecedência, e não decidido no impulso?'),
  q('S-L02', 'lanches', 'negative', 'circunstancia', LANCHE, [], 'O lanche aconteceu principalmente por preguiça de cozinhar?'),
  q('S-L03', 'lanches', 'negative', 'reincidencia', ['delivery', 'app-delivery'], [], 'O casal pediu delivery mais de uma vez nos últimos dois dias?'),
  q('S-L04', 'lanches', 'positive', 'responsabilidade', LANCHE, [], 'O casal escolheu a opção mais leve do cardápio?'),
  q('S-L05', 'lanches', 'positive', 'responsabilidade', [], ['refeicao-equilibrada'], 'O casal fez pelo menos uma refeição equilibrada hoje?'),
  q('S-L06', 'lanches', 'negative', 'disciplina', [], ['lanche-agendado'], 'O casal já combinou outro lanche para os próximos dias?'),
  // Bebidas
  q('S-B01', 'bebidas', 'negative', 'reincidencia', ['refrigerante', 'bebida-acucarada'], [], 'O refrigerante (ou bebida açucarada) virou acompanhamento automático das refeições?'),
  q('S-B02', 'bebidas', 'negative', 'circunstancia', BEBIDA, ['bebida-quantidade'], 'O casal passou de uma lata ou copo dessas bebidas?'),
  q('S-B03', 'bebidas', 'positive', 'circunstancia', BEBIDA, ['bebida-ocasiao'], 'A bebida foi em uma ocasião especial e combinada?'),
  q('S-B04', 'bebidas', 'positive', 'disciplina', [], ['agua'], 'O casal bebeu água ao longo do dia hoje?'),
  // Frituras
  q('S-F01', 'frituras', 'negative', 'intencao', FRITURA, [], 'A fritura veio de uma decisão por impulso?'),
  q('S-F02', 'frituras', 'positive', 'responsabilidade', FRITURA, [], 'O casal dividiu uma porção pequena em vez de exagerar?'),
  q('S-F03', 'frituras', 'negative', 'reincidencia', FRITURA, ['fritura-repetida'], 'O casal comeu fritura em mais de uma refeição hoje?'),
  q('S-F04', 'frituras', 'positive', 'responsabilidade', [], ['vegetais'], 'O casal incluiu salada ou legumes em alguma refeição hoje?'),
  // Doces
  q('S-D01', 'doces', 'positive', 'circunstancia', DOCE, ['doce-refeicao'], 'O doce veio depois de uma refeição, e não no lugar dela?'),
  q('S-D02', 'doces', 'negative', 'reincidencia', DOCE, ['doce-repetido'], 'O casal comeu doce mais de uma vez no mesmo dia?'),
  q('S-D03', 'doces', 'negative', 'intencao', DOCE, [], 'O casal saiu para comprar doce de propósito?'),
  q('S-D04', 'doces', 'positive', 'disciplina', [], ['doce-a-vista'], 'O casal evitou deixar doces à vista em casa?'),
  // Industrializados
  q('S-I01', 'industrializados', 'negative', 'circunstancia', INDUSTRIAL, [], 'A besteira foi comida direto do pacote, sem medida?'),
  q('S-I02', 'industrializados', 'negative', 'circunstancia', INDUSTRIAL, [], 'O casal comeu besteira na frente da TV ou do celular, sem perceber a quantidade?'),
  q('S-I03', 'industrializados', 'negative', 'responsabilidade', INDUSTRIAL, [], 'Havia alternativa caseira disponível e o casal preferiu o industrializado?'),
  // Impulsividade
  q('S-P01', 'impulsividade', 'negative', 'responsabilidade', IMPULSO, [], 'O gasto por impulso passou do que o casal consideraria razoável?'),
  q('S-P02', 'impulsividade', 'positive', 'intencao', IMPULSO, [], 'O casal esperou pelo menos 10 minutos antes de decidir a compra?'),
  q('S-P03', 'impulsividade', 'negative', 'reincidencia', IMPULSO, [], 'O casal já tinha prometido não gastar com isso nesta semana?'),
  q('S-P04', 'impulsividade', 'negative', 'circunstancia', IMPULSO, ['comer-emocional'], 'A decisão aconteceu com fome, cansaço ou tarde da noite?'),
  // Disciplina
  q('S-G01', 'disciplina', 'positive', 'circunstancia', TREINO, [], 'A falta de exercício teve um motivo real (doença, compromisso ou imprevisto)?'),
  q('S-G02', 'disciplina', 'negative', 'reincidencia', TREINO, [], 'O casal já tinha deixado de treinar em outro dia desta semana?'),
  q('S-G03', 'disciplina', 'positive', 'responsabilidade', TREINO, [], 'O casal já combinou quando vai compensar o treino?'),
  q('S-G04', 'disciplina', 'negative', 'disciplina', [], ['sedentarismo'], 'O casal ficou mais de duas horas seguidas parado no sofá hoje?'),
  { ...q('S-G05', 'disciplina', 'positive', 'disciplina', [], ['sono'], 'O casal foi dormir em um horário razoável ontem?'), period: 'yesterday' },
  q('S-G06', 'disciplina', 'positive', 'disciplina', [], ['planejamento'], 'O casal já planejou as refeições de amanhã?'),
  // Convivência
  q('S-C01', 'convivencia', 'positive', 'responsabilidade', ['briga'], [], 'A briga foi resolvida antes do fim do dia?'),
  q('S-C02', 'convivencia', 'negative', 'circunstancia', ['briga'], [], 'A briga começou por fome ou cansaço?'),
  q('S-C03', 'convivencia', 'positive', 'responsabilidade', ['gatos-negligencia'], [], 'O casal já resolveu o que faltou para os gatos?'),
  q('S-C04', 'convivencia', 'positive', 'responsabilidade', [], ['respeito'], 'O casal tratou bem um ao outro hoje, mesmo cansado?'),
  q('S-C05', 'convivencia', 'positive', 'responsabilidade', [], ['tarefa-casa'], 'O casal dividiu as tarefas de casa de forma justa hoje?'),
];
