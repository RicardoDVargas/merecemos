// Banco da 1ª rodada. Controlado pelo sistema — o casal não cadastra perguntas.
//
// Campos:
//   category    categoria do julgamento (mesma escala para todas)
//   kind        TIPO de pergunta — garante variedade além do "comeu X?":
//                 consumo | frequencia | contexto | gasto | planejamento | habito | convivio
//   topic       ASSUNTO — no máximo 1 pergunta por assunto em cada rodada
//               (ex.: "delivery" aparece no máximo uma vez, mesmo em categorias diferentes)
//   polarity    'negative' (SIM pesa contra) | 'positive' (NÃO pesa contra)
//   period      'today' | 'yesterday' (nunca antes de ontem)
//   occurrences o que exatamente a pergunta mede. Mesma ocorrência no mesmo dia de referência
//               = redundância (nunca penalizar duas vezes a mesma coisa).
export const QUESTION_BANK_VERSION = 2;

const q = (id, category, kind, topic, polarity, period, occurrences, text) =>
  ({ id, round: 1, category, kind, topic, polarity, period, occurrences, text, active: true });

const T = 'today';
const Y = 'yesterday';
const NEG = 'negative';
const POS = 'positive';

export const FIRST_ROUND_QUESTIONS = [
  // ---------------- Lanches
  q('L01', 'lanches', 'consumo', 'delivery', NEG, T, ['delivery'], 'O casal pediu lanche por delivery hoje?'),
  q('L02', 'lanches', 'consumo', 'delivery', NEG, Y, ['delivery'], 'O casal pediu delivery ontem?'),
  q('L03', 'lanches', 'consumo', 'hamburguer', NEG, T, ['hamburguer'], 'O casal comeu hambúrguer hoje?'),
  q('L04', 'lanches', 'consumo', 'pizza', NEG, T, ['pizza'], 'O casal comeu pizza hoje?'),
  q('L05', 'lanches', 'consumo', 'fastfood', NEG, T, ['fastfood', 'hamburguer'], 'O casal comeu em rede de fast-food hoje?'),
  q('L06', 'lanches', 'habito', 'refeicao-de-verdade', POS, T, ['refeicao-sem-lanche', 'hamburguer', 'pizza', 'fastfood', 'delivery', 'lanche-repetido', 'jantar-lanche', 'lanche-extra'], 'O casal fez as refeições de hoje com comida de verdade, sem nenhum lanche?'),
  q('L07', 'lanches', 'consumo', 'hamburguer', NEG, Y, ['hamburguer', 'pizza'], 'O casal comeu hambúrguer ou pizza ontem?'),
  q('L08', 'lanches', 'frequencia', 'lanche-repetido', NEG, T, ['lanche-repetido'], 'O casal comeu lanche em mais de uma refeição hoje?'),
  q('L09', 'lanches', 'contexto', 'jantar', NEG, T, ['jantar-lanche'], 'O casal trocou o jantar (ou o almoço) por lanche hoje?'),
  q('L10', 'lanches', 'gasto', 'porcao-extra', NEG, T, ['lanche-extra'], 'O casal pediu combo, porção extra ou tamanho maior em algum lanche hoje?'),
  q('L11', 'lanches', 'contexto', 'comer-tarde', NEG, Y, ['lanche-noite'], 'O casal comeu lanche depois das 22h ontem?'),

  // ---------------- Bebidas (água, café e chá sem açúcar não são avaliados)
  q('B01', 'bebidas', 'consumo', 'refrigerante', NEG, T, ['refrigerante'], 'O casal consumiu refrigerante hoje?'),
  q('B02', 'bebidas', 'consumo', 'energetico', NEG, T, ['energetico'], 'O casal tomou energético hoje?'),
  q('B03', 'bebidas', 'consumo', 'alcool', NEG, T, ['alcool'], 'O casal tomou bebida alcoólica hoje?'),
  q('B04', 'bebidas', 'consumo', 'bebida-acucarada', NEG, T, ['bebida-acucarada'], 'O casal tomou suco de caixinha ou outra bebida açucarada industrializada hoje?'),
  q('B05', 'bebidas', 'habito', 'so-agua', POS, T, ['refrigerante', 'energetico', 'alcool', 'bebida-acucarada', 'acucar-bebida', 'bebida-quantidade', 'bebida-ocasiao', 'bebida-delivery'], 'O casal ficou só na água, café ou chá sem açúcar hoje?'),
  q('B06', 'bebidas', 'consumo', 'refrigerante', NEG, Y, ['refrigerante'], 'O casal consumiu refrigerante ontem?'),
  q('B07', 'bebidas', 'consumo', 'alcool', NEG, Y, ['alcool'], 'O casal tomou bebida alcoólica ontem?'),
  q('B08', 'bebidas', 'frequencia', 'refrigerante', NEG, T, ['refrigerante', 'bebida-quantidade'], 'O casal tomou mais de um copo ou lata de refrigerante hoje?'),
  q('B09', 'bebidas', 'contexto', 'alcool', NEG, T, ['alcool', 'bebida-ocasiao'], 'O casal bebeu álcool hoje sem nenhuma ocasião especial?'),
  q('B10', 'bebidas', 'gasto', 'bebida-no-pedido', NEG, T, ['bebida-delivery'], 'O casal incluiu refrigerante ou outra bebida no pedido de comida hoje?'),
  q('B11', 'bebidas', 'habito', 'agua', POS, T, ['agua'], 'O casal bebeu água ao longo do dia todo (pelo menos 6 copos)?'),

  // ---------------- Frituras
  q('F01', 'frituras', 'consumo', 'batata-frita', NEG, T, ['batata-frita'], 'O casal comeu batata frita hoje?'),
  q('F02', 'frituras', 'consumo', 'salgado-frito', NEG, T, ['salgado-frito'], 'O casal comeu salgado frito hoje (coxinha, pastel, risole)?'),
  q('F03', 'frituras', 'consumo', 'fritura', NEG, T, ['fritura', 'batata-frita', 'salgado-frito', 'fritura-casa'], 'O casal comeu algum alimento frito por imersão hoje?'),
  q('F04', 'frituras', 'habito', 'fritura', POS, T, ['fritura', 'batata-frita', 'salgado-frito', 'fritura-casa', 'fritura-repetida'], 'O casal passou o dia sem frituras?'),
  q('F05', 'frituras', 'consumo', 'batata-frita', NEG, Y, ['batata-frita'], 'O casal comeu batata frita ontem?'),
  q('F06', 'frituras', 'consumo', 'salgado-frito', NEG, Y, ['salgado-frito'], 'O casal comeu pastel, coxinha ou outro salgado frito ontem?'),
  q('F07', 'frituras', 'frequencia', 'fritura-repetida', NEG, T, ['fritura-repetida'], 'O casal comeu fritura em mais de uma refeição hoje?'),
  q('F08', 'frituras', 'contexto', 'fritura-em-casa', NEG, T, ['fritura-casa', 'fritura'], 'O casal fritou comida em óleo em casa hoje?'),
  q('F09', 'frituras', 'contexto', 'comer-tarde', NEG, Y, ['fritura-noite'], 'O casal comeu petisco frito à noite ontem?'),

  // ---------------- Doces
  q('D01', 'doces', 'consumo', 'chocolate', NEG, T, ['chocolate'], 'O casal comeu chocolate hoje?'),
  q('D02', 'doces', 'consumo', 'sobremesa', NEG, T, ['sobremesa'], 'O casal comeu sobremesa hoje?'),
  q('D03', 'doces', 'habito', 'sem-doce', POS, T, ['doce', 'chocolate', 'sobremesa', 'excesso-acucar', 'doce-repetido', 'doce-refeicao'], 'O casal passou o dia sem doces?'),
  q('D04', 'doces', 'habito', 'excesso-acucar', NEG, T, ['excesso-acucar', 'doce', 'chocolate', 'sobremesa', 'doce-repetido'], 'O casal exagerou no açúcar hoje?'),
  q('D05', 'doces', 'consumo', 'doce-ontem', NEG, Y, ['doce', 'chocolate', 'sobremesa'], 'O casal comeu doce ontem?'),
  q('D06', 'doces', 'contexto', 'comer-tarde', NEG, Y, ['doce-noite', 'doce', 'chocolate', 'sobremesa'], 'O casal atacou doces tarde da noite ontem?'),
  q('D07', 'doces', 'frequencia', 'doce-repetido', NEG, T, ['doce-repetido'], 'O casal comeu doce mais de uma vez hoje?'),
  q('D08', 'doces', 'planejamento', 'estoque-doce', NEG, T, ['estoque-doce'], 'O casal comprou doce para deixar guardado em casa hoje?'),
  q('D09', 'doces', 'contexto', 'doce-no-lugar', NEG, T, ['doce-refeicao'], 'O casal trocou uma refeição por doce hoje?'),
  q('D10', 'doces', 'consumo', 'acucar-na-bebida', NEG, T, ['acucar-bebida'], 'O casal adoçou café, chá ou suco com açúcar hoje?'),

  // ---------------- Industrializados
  q('I01', 'industrializados', 'consumo', 'salgadinho', NEG, T, ['salgadinho'], 'O casal comeu salgadinho de pacote hoje?'),
  q('I02', 'industrializados', 'consumo', 'biscoito', NEG, T, ['biscoito'], 'O casal comeu biscoito recheado hoje?'),
  q('I03', 'industrializados', 'consumo', 'comida-pronta', NEG, T, ['pronto'], 'O casal comeu miojo, congelado ou outra comida pronta industrializada hoje?'),
  q('I04', 'industrializados', 'consumo', 'besteira', NEG, T, ['besteira', 'salgadinho', 'biscoito'], 'O casal já consumiu besteiras hoje?'),
  q('I05', 'industrializados', 'planejamento', 'cozinhar', POS, T, ['comida-caseira', 'pronto'], 'O casal preparou a própria comida hoje?'),
  q('I06', 'industrializados', 'consumo', 'besteira', NEG, Y, ['salgadinho', 'biscoito'], 'O casal comeu salgadinho ou biscoito recheado ontem?'),
  q('I07', 'industrializados', 'habito', 'ultraprocessados', NEG, T, ['ultraprocessado-maioria'], 'O casal comeu hoje mais coisas de pacote, caixa ou lata do que comida feita na hora?'),
  q('I08', 'industrializados', 'habito', 'vegetais', POS, T, ['vegetais'], 'O casal comeu frutas, verduras ou legumes em pelo menos duas refeições hoje?'),
  q('I09', 'industrializados', 'contexto', 'beliscar', NEG, T, ['beliscar', 'besteira'], 'O casal beliscou besteira entre as refeições hoje?'),
  q('I10', 'industrializados', 'consumo', 'embutidos', NEG, T, ['embutidos'], 'O casal comeu embutidos (salsicha, presunto, salame ou nuggets) hoje?'),

  // ---------------- Impulsividade
  q('P01', 'impulsividade', 'gasto', 'gasto-impulso', NEG, T, ['gasto-impulso'], 'O casal gastou dinheiro com besteiras por impulso hoje?'),
  q('P02', 'impulsividade', 'contexto', 'delivery', NEG, T, ['delivery-com-comida'], 'O casal pediu delivery mesmo já tendo comida disponível em casa?'),
  q('P03', 'impulsividade', 'habito', 'gasto-impulso', POS, T, ['gasto-impulso'], 'O casal conseguiu passar o dia sem gastar com comida por impulso?'),
  q('P04', 'impulsividade', 'planejamento', 'compra-fora-do-plano', NEG, T, ['compra-fora-plano'], 'O casal comprou comida fora do planejado no mercado ou na padaria hoje?'),
  q('P05', 'impulsividade', 'gasto', 'gasto-impulso', NEG, Y, ['gasto-impulso'], 'O casal gastou com comida por impulso ontem?'),
  q('P06', 'impulsividade', 'contexto', 'delivery', NEG, T, ['delivery', 'app-delivery'], 'O casal abriu o app de delivery "só pra olhar" e acabou pedindo hoje?'),
  q('P07', 'impulsividade', 'gasto', 'orcamento', NEG, T, ['gasto-acima'], 'O casal gastou com comida mais do que tinha planejado hoje?'),
  q('P08', 'impulsividade', 'contexto', 'fome-emocional', NEG, T, ['comer-emocional'], 'O casal comeu ou pediu algo por tédio, ansiedade ou cansaço, e não por fome, hoje?'),
  q('P09', 'impulsividade', 'gasto', 'promocao', NEG, T, ['app-promo'], 'O casal pediu ou comprou comida só porque apareceu promoção ou cupom hoje?'),

  // ---------------- Disciplina
  q('G01', 'disciplina', 'habito', 'atividade', POS, T, ['atividade'], 'O casal realizou alguma atividade física hoje?'),
  q('G02', 'disciplina', 'habito', 'treino', NEG, T, ['academia', 'atividade-planejada'], 'O casal deixou de ir à academia hoje?'),
  q('G03', 'disciplina', 'planejamento', 'treino', NEG, T, ['atividade-planejada', 'academia'], 'O casal deixou de realizar a atividade física planejada?'),
  q('G04', 'disciplina', 'habito', 'atividade', POS, T, ['atividade', 'caminhada'], 'O casal se movimentou por pelo menos 30 minutos hoje?'),
  q('G05', 'disciplina', 'planejamento', 'treino', POS, Y, ['atividade-planejada', 'academia'], 'O casal cumpriu o treino planejado de ontem?'),
  q('G06', 'disciplina', 'contexto', 'treino', NEG, T, ['atividade-planejada', 'academia', 'sofa'], 'O casal trocou o treino pelo sofá hoje?'),
  q('G07', 'disciplina', 'habito', 'sedentarismo', NEG, T, ['sedentarismo'], 'O casal ficou mais de 3 horas seguidas sentado no sofá ou no celular hoje?'),
  q('G08', 'disciplina', 'habito', 'sono', POS, Y, ['sono'], 'O casal dormiu pelo menos 7 horas na última noite?'),
  q('G09', 'disciplina', 'habito', 'movimento-extra', POS, T, ['movimento-extra'], 'O casal trocou carro ou elevador por caminhada, escada ou bicicleta em algum momento hoje?'),
  q('G10', 'disciplina', 'planejamento', 'planejar-refeicoes', POS, T, ['planejamento'], 'O casal planejou as refeições de hoje com antecedência?'),
  q('G11', 'disciplina', 'contexto', 'treino', NEG, T, ['atividade-planejada', 'academia'], 'O casal desmarcou ou adiou algum exercício combinado hoje?'),

  // ---------------- Convivência (gatos: distinguir descuido de imprevisto)
  q('C01', 'convivencia', 'convivio', 'briga', NEG, T, ['briga'], 'O casal brigou hoje?'),
  q('C02', 'convivencia', 'convivio', 'gatos-cuidado', NEG, T, ['gatos-negligencia'], 'O casal teve problemas com os gatos hoje por descuido (comida, água ou areia esquecidas)?'),
  q('C03', 'convivencia', 'habito', 'gatos-cuidado', POS, T, ['gatos-negligencia'], 'O casal deixou comida, água e areia dos gatos em dia hoje?'),
  q('C04', 'convivencia', 'convivio', 'briga', NEG, Y, ['briga'], 'O casal brigou ontem?'),
  q('C05', 'convivencia', 'convivio', 'tempo-juntos', POS, T, ['tempo-qualidade'], 'O casal passou um tempo de qualidade juntos hoje, sem celular?'),
  q('C06', 'convivencia', 'planejamento', 'tarefas-casa', NEG, T, ['tarefa-casa'], 'O casal deixou para depois alguma tarefa da casa que estava combinada para hoje?'),
  q('C07', 'convivencia', 'convivio', 'celular', NEG, T, ['celular'], 'O casal passou mais tempo no celular do que conversando hoje?'),
  q('C08', 'convivencia', 'convivio', 'refeicao-juntos', POS, T, ['refeicao-junto'], 'O casal fez pelo menos uma refeição junto, sem TV e sem celular, hoje?'),
  q('C09', 'convivencia', 'habito', 'louca', NEG, T, ['louca', 'tarefa-casa'], 'O casal deixou louça ou bagunça acumulada para amanhã?'),
  q('C10', 'convivencia', 'convivio', 'gatos-atencao', POS, T, ['gatos-atencao'], 'O casal brincou ou deu atenção aos gatos hoje?'),
  q('C11', 'convivencia', 'contexto', 'briga', NEG, T, ['briga'], 'O casal discutiu por causa de comida ou de pedido de delivery hoje?'),
];
