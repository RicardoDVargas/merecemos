// Banco da 1ª rodada. Controlado pelo sistema — o casal não cadastra perguntas.
// polarity: 'negative' (comportamento ruim: SIM é desfavorável) | 'positive' (comportamento bom: NÃO é desfavorável)
// period:   'today' | 'yesterday' (nunca antes de ontem)
// occurrences: o que exatamente a pergunta mede. Duas perguntas que compartilham uma ocorrência
//   no MESMO dia de referência são redundantes (mesma ocorrência penalizada duas vezes).
export const QUESTION_BANK_VERSION = 1;

const q = (id, category, polarity, period, occurrences, text) =>
  ({ id, round: 1, category, polarity, period, occurrences, text, active: true });

export const FIRST_ROUND_QUESTIONS = [
  // Lanches
  q('L01', 'lanches', 'negative', 'today', ['delivery'], 'O casal pediu lanche por delivery hoje?'),
  q('L02', 'lanches', 'negative', 'yesterday', ['delivery'], 'O casal pediu delivery ontem?'),
  q('L03', 'lanches', 'negative', 'today', ['hamburguer'], 'O casal comeu hambúrguer hoje?'),
  q('L04', 'lanches', 'negative', 'today', ['pizza'], 'O casal comeu pizza hoje?'),
  q('L05', 'lanches', 'negative', 'today', ['fastfood', 'hamburguer'], 'O casal comeu em rede de fast-food hoje?'),
  q('L06', 'lanches', 'positive', 'today', ['refeicao-sem-lanche', 'hamburguer', 'pizza', 'fastfood'], 'O casal fez as refeições de hoje com comida de verdade, sem lanche?'),
  q('L07', 'lanches', 'negative', 'yesterday', ['hamburguer', 'pizza'], 'O casal comeu hambúrguer ou pizza ontem?'),
  // Bebidas (água, café e chá sem açúcar não são avaliados)
  q('B01', 'bebidas', 'negative', 'today', ['refrigerante'], 'O casal consumiu refrigerante hoje?'),
  q('B02', 'bebidas', 'negative', 'today', ['energetico'], 'O casal tomou energético hoje?'),
  q('B03', 'bebidas', 'negative', 'today', ['alcool'], 'O casal tomou bebida alcoólica hoje?'),
  q('B04', 'bebidas', 'negative', 'today', ['bebida-acucarada'], 'O casal tomou suco de caixinha ou outra bebida açucarada industrializada hoje?'),
  q('B05', 'bebidas', 'positive', 'today', ['refrigerante', 'energetico', 'alcool', 'bebida-acucarada'], 'O casal ficou só na água, café ou chá sem açúcar hoje?'),
  q('B06', 'bebidas', 'negative', 'yesterday', ['refrigerante'], 'O casal consumiu refrigerante ontem?'),
  q('B07', 'bebidas', 'negative', 'yesterday', ['alcool'], 'O casal tomou bebida alcoólica ontem?'),
  // Frituras
  q('F01', 'frituras', 'negative', 'today', ['batata-frita'], 'O casal comeu batata frita hoje?'),
  q('F02', 'frituras', 'negative', 'today', ['salgado-frito'], 'O casal comeu salgado frito hoje (coxinha, pastel, risole)?'),
  q('F03', 'frituras', 'negative', 'today', ['fritura', 'batata-frita', 'salgado-frito'], 'O casal comeu algum alimento frito por imersão hoje?'),
  q('F04', 'frituras', 'positive', 'today', ['fritura', 'batata-frita', 'salgado-frito'], 'O casal passou o dia sem frituras?'),
  q('F05', 'frituras', 'negative', 'yesterday', ['batata-frita'], 'O casal comeu batata frita ontem?'),
  q('F06', 'frituras', 'negative', 'yesterday', ['salgado-frito'], 'O casal comeu pastel, coxinha ou outro salgado frito ontem?'),
  // Doces
  q('D01', 'doces', 'negative', 'today', ['chocolate'], 'O casal comeu chocolate hoje?'),
  q('D02', 'doces', 'negative', 'today', ['sobremesa'], 'O casal comeu sobremesa hoje?'),
  q('D03', 'doces', 'positive', 'today', ['doce', 'chocolate', 'sobremesa', 'excesso-acucar'], 'O casal passou o dia sem doces?'),
  q('D04', 'doces', 'negative', 'today', ['excesso-acucar', 'doce', 'chocolate', 'sobremesa'], 'O casal exagerou no açúcar hoje?'),
  q('D05', 'doces', 'negative', 'yesterday', ['doce', 'chocolate', 'sobremesa'], 'O casal comeu doce ontem?'),
  q('D06', 'doces', 'negative', 'yesterday', ['doce-noite', 'doce', 'chocolate', 'sobremesa'], 'O casal atacou doces tarde da noite ontem?'),
  // Industrializados
  q('I01', 'industrializados', 'negative', 'today', ['salgadinho'], 'O casal comeu salgadinho de pacote hoje?'),
  q('I02', 'industrializados', 'negative', 'today', ['biscoito'], 'O casal comeu biscoito recheado hoje?'),
  q('I03', 'industrializados', 'negative', 'today', ['pronto'], 'O casal comeu miojo, congelado ou outra comida pronta industrializada hoje?'),
  q('I04', 'industrializados', 'negative', 'today', ['besteira', 'salgadinho', 'biscoito'], 'O casal já consumiu besteiras hoje?'),
  q('I05', 'industrializados', 'positive', 'today', ['comida-caseira', 'pronto'], 'O casal preparou a própria comida hoje?'),
  q('I06', 'industrializados', 'negative', 'yesterday', ['salgadinho', 'biscoito'], 'O casal comeu salgadinho ou biscoito recheado ontem?'),
  // Impulsividade
  q('P01', 'impulsividade', 'negative', 'today', ['gasto-impulso'], 'O casal gastou dinheiro com besteiras por impulso hoje?'),
  q('P02', 'impulsividade', 'negative', 'today', ['delivery-com-comida'], 'O casal pediu delivery mesmo já tendo comida disponível em casa?'),
  q('P03', 'impulsividade', 'positive', 'today', ['gasto-impulso'], 'O casal conseguiu passar o dia sem gastar com comida por impulso?'),
  q('P04', 'impulsividade', 'negative', 'today', ['compra-fora-plano'], 'O casal comprou comida fora do planejado no mercado ou na padaria hoje?'),
  q('P05', 'impulsividade', 'negative', 'yesterday', ['gasto-impulso'], 'O casal gastou com comida por impulso ontem?'),
  q('P06', 'impulsividade', 'negative', 'today', ['delivery', 'app-delivery'], 'O casal abriu o app de delivery "só pra olhar" e acabou pedindo hoje?'),
  // Disciplina
  q('G01', 'disciplina', 'positive', 'today', ['atividade'], 'O casal realizou alguma atividade física hoje?'),
  q('G02', 'disciplina', 'negative', 'today', ['academia', 'atividade-planejada'], 'O casal deixou de ir à academia hoje?'),
  q('G03', 'disciplina', 'negative', 'today', ['atividade-planejada', 'academia'], 'O casal deixou de realizar a atividade física planejada?'),
  q('G04', 'disciplina', 'positive', 'today', ['atividade', 'caminhada'], 'O casal se movimentou por pelo menos 30 minutos hoje?'),
  q('G05', 'disciplina', 'positive', 'yesterday', ['atividade-planejada', 'academia'], 'O casal cumpriu o treino planejado de ontem?'),
  q('G06', 'disciplina', 'negative', 'today', ['atividade-planejada', 'academia', 'sofa'], 'O casal trocou o treino pelo sofá hoje?'),
  q('G07', 'disciplina', 'positive', 'today', ['agua'], 'O casal bebeu água suficiente hoje?'),
  // Convivência (gatos: distinguir descuido de imprevisto)
  q('C01', 'convivencia', 'negative', 'today', ['briga'], 'O casal brigou hoje?'),
  q('C02', 'convivencia', 'negative', 'today', ['gatos-negligencia'], 'O casal teve problemas com os gatos hoje por descuido (comida, água ou areia esquecidas)?'),
  q('C03', 'convivencia', 'positive', 'today', ['gatos-negligencia'], 'O casal deixou comida, água e areia dos gatos em dia hoje?'),
  q('C04', 'convivencia', 'negative', 'yesterday', ['briga'], 'O casal brigou ontem?'),
  q('C05', 'convivencia', 'positive', 'today', ['tempo-qualidade'], 'O casal passou um tempo de qualidade juntos hoje, sem celular?'),
  q('C06', 'convivencia', 'negative', 'today', ['tarefa-casa'], 'O casal deixou para depois alguma tarefa da casa que estava combinada para hoje?'),
];
