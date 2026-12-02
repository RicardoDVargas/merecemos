// Banco da 1ª rodada. Controlado pelo sistema — o casal não cadastra perguntas.
// Tom: curto, direto, de casal jovem e fitness. Pensado para o momento em que bate
// a vontade de pedir um lanche: "o dia de hoje justifica ou não?".
// Cada rodada mistura no máximo 3 perguntas de COMIDA e 4 da VIDA do casal
// (treino, gatos, rotina e trabalho, relação) — ver question-selector.js.
//
// Campos:
//   category    categoria do julgamento (mesma escala para todas)
//   kind        TIPO de pergunta (variedade): consumo | frequencia | contexto | gasto | planejamento | habito | convivio
//   topic       ASSUNTO — no máximo 1 pergunta por assunto em cada rodada
//   polarity    'negative' (SIM pesa contra) | 'positive' (NÃO pesa contra)
//   period      'today' | 'yesterday' (nunca antes de ontem)
//   occurrences o que exatamente a pergunta mede. Mesma ocorrência no mesmo dia = redundância
//               (nunca penalizar duas vezes a mesma coisa).
export const QUESTION_BANK_VERSION = 4;

const q = (id, category, kind, topic, polarity, period, occurrences, text) =>
  ({ id, round: 1, category, kind, topic, polarity, period, occurrences, text, active: true });

const T = 'today';
const Y = 'yesterday';
const NEG = 'negative';
const POS = 'positive';

export const FIRST_ROUND_QUESTIONS = [
  // ---------------- Lanches e delivery
  q('L01', 'lanches', 'consumo', 'delivery', NEG, T, ['delivery'], 'O casal já pediu delivery hoje?'),
  q('L02', 'lanches', 'consumo', 'delivery', NEG, Y, ['delivery'], 'O casal pediu delivery ontem?'),
  q('L03', 'lanches', 'consumo', 'fastfood', NEG, T, ['fastfood', 'hamburguer'], 'O casal comeu fast-food hoje?'),
  q('L04', 'lanches', 'consumo', 'lanche-ontem', NEG, Y, ['hamburguer', 'pizza'], 'O casal comeu hambúrguer ou pizza ontem?'),
  q('L05', 'lanches', 'frequencia', 'lanche-repetido', NEG, T, ['lanche-repetido'], 'O casal já comeu lanche duas vezes hoje?'),
  q('L06', 'lanches', 'contexto', 'refeicao-trocada', NEG, T, ['refeicao-por-lanche'], 'O casal trocou almoço ou jantar por lanche hoje?'),
  q('L07', 'lanches', 'planejamento', 'almoco', POS, T, ['comida-caseira-almoco'], 'O casal almoçou comida de verdade hoje?'),
  q('L08', 'lanches', 'contexto', 'comer-tarde', NEG, Y, ['lanche-noite'], 'O casal comeu lanche depois das 22h ontem?'),
  q('L09', 'lanches', 'planejamento', 'jantar', POS, T, ['jantar-planejado'], 'O casal já sabe o que vai jantar sem precisar de delivery?'),
  q('L10', 'lanches', 'gasto', 'combo', NEG, T, ['lanche-extra'], 'O casal pediu combo ou tamanho grande hoje?'),

  // ---------------- Bebidas (água, café e chá sem açúcar não são avaliados)
  q('B01', 'bebidas', 'consumo', 'refri', NEG, T, ['refrigerante'], 'O casal tomou refri hoje?'),
  q('B02', 'bebidas', 'consumo', 'energetico', NEG, T, ['energetico'], 'O casal tomou energético hoje?'),
  q('B03', 'bebidas', 'consumo', 'alcool', NEG, T, ['alcool'], 'O casal bebeu álcool hoje?'),
  q('B04', 'bebidas', 'consumo', 'alcool', NEG, Y, ['alcool'], 'O casal bebeu no rolê de ontem?'),
  q('B05', 'bebidas', 'contexto', 'ressaca', NEG, Y, ['alcool', 'ressaca'], 'O casal acordou de ressaca hoje?'),
  q('B06', 'bebidas', 'habito', 'agua', POS, T, ['agua'], 'O casal bateu a meta de 2 litros de água hoje?'),
  q('B07', 'bebidas', 'consumo', 'bebida-adocada', NEG, T, ['bebida-acucarada'], 'O casal tomou suco de caixinha ou chá gelado hoje?'),
  q('B08', 'bebidas', 'frequencia', 'refri', NEG, T, ['refrigerante', 'energetico', 'bebida-quantidade'], 'O casal tomou mais de uma lata de refri ou energético hoje?'),
  q('B09', 'bebidas', 'habito', 'zero-acucar', POS, T, ['refrigerante', 'energetico', 'alcool', 'bebida-acucarada', 'bebida-quantidade', 'bebida-delivery'], 'O casal ficou só em água, café ou chá sem açúcar hoje?'),
  q('B10', 'bebidas', 'gasto', 'bebida-no-pedido', NEG, T, ['bebida-delivery'], 'O casal colocou bebida no pedido de comida hoje?'),

  // ---------------- Frituras
  q('F01', 'frituras', 'consumo', 'batata', NEG, T, ['batata-frita'], 'O casal comeu batata frita hoje?'),
  q('F02', 'frituras', 'consumo', 'salgado', NEG, T, ['salgado-frito'], 'O casal comeu coxinha, pastel ou outro salgado hoje?'),
  q('F03', 'frituras', 'habito', 'sem-fritura', POS, T, ['fritura', 'batata-frita', 'salgado-frito', 'fritura-repetida', 'petisco'], 'O casal passou o dia sem fritura?'),
  q('F04', 'frituras', 'consumo', 'batata', NEG, Y, ['batata-frita'], 'O casal comeu batata frita ontem?'),
  q('F05', 'frituras', 'frequencia', 'fritura-repetida', NEG, T, ['fritura-repetida'], 'O casal comeu fritura em mais de uma refeição hoje?'),
  q('F06', 'frituras', 'gasto', 'petisco', NEG, T, ['petisco'], 'O casal pediu porção de petisco hoje?'),
  q('F07', 'frituras', 'consumo', 'salgado', NEG, Y, ['salgado-frito'], 'O casal comeu salgado frito ontem?'),
  q('F08', 'frituras', 'contexto', 'comer-tarde', NEG, Y, ['fritura-noite', 'petisco'], 'O casal comeu petisco frito na noite de ontem?'),

  // ---------------- Doces
  q('D01', 'doces', 'consumo', 'chocolate', NEG, T, ['chocolate'], 'O casal comeu chocolate hoje?'),
  q('D02', 'doces', 'consumo', 'sobremesa', NEG, T, ['sobremesa'], 'O casal comeu sobremesa hoje?'),
  q('D03', 'doces', 'habito', 'sem-doce', POS, T, ['doce', 'chocolate', 'sobremesa', 'acai-sorvete', 'doce-repetido', 'doce-refeicao'], 'O casal passou o dia sem doce?'),
  q('D04', 'doces', 'consumo', 'acai', NEG, T, ['acai-sorvete'], 'O casal tomou açaí ou sorvete hoje?'),
  q('D05', 'doces', 'consumo', 'doce-ontem', NEG, Y, ['doce', 'chocolate', 'sobremesa', 'acai-sorvete'], 'O casal comeu doce ontem?'),
  q('D06', 'doces', 'contexto', 'comer-tarde', NEG, Y, ['doce-noite'], 'O casal atacou doce de madrugada ontem?'),
  q('D07', 'doces', 'frequencia', 'doce-repetido', NEG, T, ['doce-repetido'], 'O casal comeu doce mais de uma vez hoje?'),
  q('D08', 'doces', 'planejamento', 'estoque-doce', NEG, T, ['estoque-doce'], 'O casal tem doce guardado em casa agora?'),
  q('D09', 'doces', 'contexto', 'doce-no-lugar', NEG, T, ['doce-refeicao'], 'O casal trocou uma refeição por doce hoje?'),
  q('D10', 'doces', 'habito', 'fruta', POS, T, ['fruta'], 'O casal comeu fruta hoje?'),

  // ---------------- Industrializados
  q('I01', 'industrializados', 'consumo', 'salgadinho', NEG, T, ['salgadinho'], 'O casal comeu salgadinho de pacote hoje?'),
  q('I02', 'industrializados', 'consumo', 'bolacha', NEG, T, ['biscoito'], 'O casal comeu bolacha recheada hoje?'),
  q('I03', 'industrializados', 'consumo', 'miojo', NEG, T, ['pronto'], 'O casal comeu miojo ou congelado hoje?'),
  q('I04', 'industrializados', 'consumo', 'besteira', NEG, T, ['besteira', 'salgadinho', 'biscoito', 'beliscar', 'besteira-tela'], 'O casal já comeu besteira hoje?'),
  q('I05', 'industrializados', 'planejamento', 'cozinhar', POS, T, ['comida-caseira', 'pronto'], 'O casal cozinhou hoje?'),
  q('I06', 'industrializados', 'consumo', 'besteira', NEG, Y, ['salgadinho', 'biscoito', 'besteira'], 'O casal comeu besteira ontem?'),
  q('I07', 'industrializados', 'contexto', 'beliscar', NEG, T, ['beliscar'], 'O casal beliscou besteira entre as refeições hoje?'),
  q('I08', 'industrializados', 'habito', 'verdura', POS, T, ['vegetais'], 'O casal comeu salada ou legume hoje?'),
  q('I09', 'industrializados', 'contexto', 'serie', NEG, T, ['besteira-tela'], 'O casal comeu besteira vendo série hoje?'),

  // ---------------- Impulsividade
  q('P01', 'impulsividade', 'gasto', 'gasto-impulso', NEG, T, ['gasto-impulso'], 'O casal gastou com besteira por impulso hoje?'),
  q('P02', 'impulsividade', 'contexto', 'comida-em-casa', NEG, T, ['delivery-com-comida'], 'O casal quer pedir mesmo tendo comida em casa?'),
  q('P03', 'impulsividade', 'contexto', 'ifood', NEG, T, ['app-delivery'], 'O casal abriu o iFood "só pra olhar" hoje?'),
  q('P04', 'impulsividade', 'planejamento', 'mercado', NEG, T, ['compra-fora-plano'], 'O casal foi ao mercado e voltou com besteira hoje?'),
  q('P05', 'impulsividade', 'gasto', 'gasto-impulso', NEG, Y, ['gasto-impulso'], 'O casal gastou com comida por impulso ontem?'),
  q('P06', 'impulsividade', 'contexto', 'fome-emocional', NEG, T, ['comer-emocional'], 'O casal quer pedir por tédio ou ansiedade, e não por fome?'),
  q('P07', 'impulsividade', 'gasto', 'cupom', NEG, T, ['app-promo'], 'O casal caiu em cupom ou promoção de comida hoje?'),
  q('P08', 'impulsividade', 'gasto', 'orcamento', NEG, T, ['gasto-acima'], 'O casal já passou do que queria gastar com comida hoje?'),
  q('P09', 'impulsividade', 'habito', 'sem-gastar', POS, T, ['gasto-impulso', 'gasto-acima', 'app-promo'], 'O casal passou o dia sem gastar com comida fora?'),

  // ================= VIDA DO CASAL =================

  // ---------------- Treino e corpo
  q('G01', 'disciplina', 'habito', 'treino', POS, T, ['treino'], 'O casal treinou hoje?'),
  q('G02', 'disciplina', 'planejamento', 'treino', NEG, T, ['treino', 'treino-planejado'], 'O casal faltou no treino que estava planejado?'),
  q('G03', 'disciplina', 'habito', 'passos', POS, T, ['passos'], 'O casal bateu 8 mil passos hoje?'),
  q('G04', 'disciplina', 'habito', 'treino-ontem', POS, Y, ['treino'], 'O casal treinou ontem?'),
  q('G05', 'disciplina', 'habito', 'cardio', POS, T, ['cardio'], 'O casal fez cardio hoje (corrida, bike ou esporte)?'),
  q('G06', 'disciplina', 'habito', 'proteina', POS, T, ['proteina'], 'O casal bateu a proteína do dia?'),
  q('G07', 'disciplina', 'contexto', 'treino', NEG, T, ['treino', 'treino-planejado', 'sofa'], 'O casal trocou o treino pelo sofá hoje?'),
  q('G08', 'disciplina', 'convivio', 'treino-junto', POS, T, ['treino-junto'], 'O casal treinou junto hoje?'),
  q('G09', 'disciplina', 'habito', 'mobilidade', POS, T, ['alongamento'], 'O casal alongou ou fez mobilidade hoje?'),
  q('G10', 'disciplina', 'habito', 'sedentario', NEG, T, ['sedentario', 'sofa'], 'O casal passou o dia praticamente todo sentado?'),
  q('G11', 'disciplina', 'planejamento', 'deslocamento', POS, T, ['deslocamento-ativo'], 'O casal foi a pé ou de bike para algum lugar hoje?'),

  // ---------------- Gatos (distinguir descuido de imprevisto)
  q('T01', 'gatos', 'habito', 'areia', POS, T, ['gatos-areia'], 'O casal limpou a caixa de areia hoje?'),
  q('T02', 'gatos', 'habito', 'racao', NEG, T, ['gatos-racao'], 'O casal atrasou a ração dos gatos hoje?'),
  q('T03', 'gatos', 'habito', 'agua-gatos', POS, T, ['gatos-agua'], 'O casal trocou a água dos gatos hoje?'),
  q('T04', 'gatos', 'convivio', 'brincar', POS, T, ['gatos-atencao'], 'O casal brincou com os gatos hoje?'),
  q('T05', 'gatos', 'contexto', 'sozinhos', NEG, T, ['gatos-sozinhos'], 'O casal deixou os gatos sozinhos o dia todo sem necessidade?'),
  q('T06', 'gatos', 'consumo', 'petisco-gato', NEG, T, ['gatos-petisco'], 'O casal exagerou nos petiscos dos gatos hoje?'),
  q('T07', 'gatos', 'contexto', 'seguranca', NEG, T, ['gatos-risco'], 'O casal deixou janela, porta ou algo perigoso ao alcance dos gatos?'),
  q('T08', 'gatos', 'planejamento', 'rotina-gatos', POS, Y, ['gatos-rotina'], 'O casal deu conta de tudo dos gatos ontem?'),
  q('T09', 'gatos', 'convivio', 'paciencia', NEG, T, ['gatos-paciencia'], 'O casal perdeu a paciência com os gatos hoje?'),

  // ---------------- Rotina e trabalho
  q('R01', 'rotina', 'planejamento', 'trabalho', POS, T, ['trabalho-feito'], 'O casal deu conta do trabalho ou da faculdade hoje?'),
  q('R02', 'rotina', 'contexto', 'procrastinar', NEG, T, ['procrastinacao'], 'O casal procrastinou algo importante hoje?'),
  q('R03', 'rotina', 'habito', 'atraso', NEG, T, ['atraso'], 'O casal se atrasou para algum compromisso hoje?'),
  q('R04', 'rotina', 'habito', 'despertador', POS, T, ['acordar'], 'O casal acordou no horário que planejou?'),
  q('R05', 'rotina', 'habito', 'sono', POS, Y, ['sono'], 'O casal dormiu pelo menos 7 horas?'),
  q('R06', 'rotina', 'contexto', 'sono', NEG, Y, ['sono', 'tela-noite'], 'O casal ficou rolando o feed até tarde ontem?'),
  q('R07', 'rotina', 'habito', 'celular', NEG, T, ['celular-tempo'], 'O casal passou mais de 3 horas no celular hoje?'),
  q('R08', 'rotina', 'habito', 'casa', NEG, T, ['louca', 'tarefa-casa'], 'O casal deixou louça ou bagunça acumulada hoje?'),
  q('R09', 'rotina', 'habito', 'cama', POS, T, ['cama'], 'O casal arrumou a cama hoje?'),
  q('R10', 'rotina', 'contexto', 'serie', NEG, T, ['procrastinacao', 'maratona'], 'O casal maratonou série em vez de fazer o que tinha combinado?'),
  q('R11', 'rotina', 'habito', 'leitura', POS, T, ['estudo'], 'O casal leu ou estudou algo hoje?'),
  q('R12', 'rotina', 'gasto', 'compras', NEG, T, ['compra-impulso'], 'O casal comprou algo que não precisava hoje (fora comida)?'),
  q('R13', 'rotina', 'planejamento', 'combinados', POS, T, ['combinado-dia'], 'O casal cumpriu o que combinou para hoje?'),
  q('R14', 'rotina', 'contexto', 'sol', POS, T, ['sair-casa'], 'O casal saiu de casa e pegou um pouco de sol hoje?'),

  // ---------------- Relação
  q('C01', 'convivencia', 'convivio', 'briga', NEG, T, ['briga'], 'O casal brigou hoje?'),
  q('C02', 'convivencia', 'convivio', 'briga', NEG, Y, ['briga'], 'O casal brigou ontem?'),
  q('C03', 'convivencia', 'convivio', 'tempo-juntos', POS, T, ['tempo-qualidade'], 'O casal teve um tempo juntos sem celular hoje?'),
  q('C04', 'convivencia', 'convivio', 'refeicao-juntos', POS, T, ['refeicao-junto'], 'O casal fez uma refeição juntos, sem tela?'),
  q('C05', 'convivencia', 'convivio', 'ar-livre', POS, T, ['ar-livre'], 'O casal saiu para caminhar ou fazer algo juntos fora de casa?'),
  q('C06', 'convivencia', 'convivio', 'elogio', POS, T, ['carinho'], 'O casal disse algo legal um para o outro hoje?'),
  q('C07', 'convivencia', 'contexto', 'cara-feia', NEG, T, ['cara-feia'], 'O casal ficou de cara feia por bobeira hoje?'),
  q('C08', 'convivencia', 'convivio', 'mensagem', NEG, T, ['ignorar'], 'O casal deixou o outro no vácuo hoje?'),
  q('C09', 'convivencia', 'planejamento', 'tarefas-divididas', POS, T, ['divisao-tarefas'], 'O casal dividiu as tarefas de casa hoje?'),
  q('C10', 'convivencia', 'contexto', 'briga', NEG, T, ['briga'], 'O casal discutiu por causa de comida hoje?'),
  q('C11', 'convivencia', 'planejamento', 'role', POS, T, ['plano-juntos'], 'O casal já combinou algo legal para fazer juntos?'),
];
