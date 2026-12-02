// Banco da 2ª rodada (complementar). Só aparece após OBSERVAÇÃO. Mesmo tom: curto e direto.
// dimension: intencao | circunstancia | disciplina | reincidencia | responsabilidade
// requires: só é elegível se ALGUMA destas ocorrências recebeu resposta desfavorável HOJE na 1ª rodada
//           (perguntas que só fazem sentido se o comportamento aconteceu). Vazio = pergunta geral.
// occurrences: usado para não repetir algo já perguntado na 1ª rodada.
const q = (id, category, polarity, dimension, requires, occurrences, text, period = 'today') =>
  ({ id, round: 2, category, polarity, dimension, requires, occurrences, period, text, active: true });

const LANCHE = ['delivery', 'hamburguer', 'fastfood', 'lanche-repetido', 'refeicao-por-lanche', 'lanche-extra', 'app-delivery', 'delivery-com-comida'];
const BEBIDA = ['refrigerante', 'energetico', 'alcool', 'bebida-acucarada', 'bebida-quantidade'];
const FRITURA = ['batata-frita', 'salgado-frito', 'fritura', 'fritura-repetida', 'petisco'];
const DOCE = ['doce', 'chocolate', 'sobremesa', 'acai-sorvete', 'doce-repetido', 'doce-refeicao'];
const INDUSTRIAL = ['salgadinho', 'biscoito', 'besteira', 'pronto', 'beliscar', 'besteira-tela'];
const IMPULSO = ['gasto-impulso', 'compra-fora-plano', 'delivery-com-comida', 'app-delivery', 'app-promo', 'gasto-acima', 'comer-emocional'];
const TREINO = ['treino', 'treino-planejado', 'sofa', 'cardio', 'passos', 'sedentario', 'alongamento', 'deslocamento-ativo', 'treino-junto'];
const GATOS = ['gatos-racao', 'gatos-areia', 'gatos-agua', 'gatos-sozinhos', 'gatos-risco', 'gatos-rotina', 'gatos-atencao', 'gatos-paciencia'];
const ROTINA = ['procrastinacao', 'atraso', 'acordar', 'trabalho-feito', 'combinado-dia', 'maratona', 'celular-tempo', 'louca', 'tarefa-casa', 'compra-impulso'];
const NEG = 'negative';
const POS = 'positive';

export const SECOND_ROUND_QUESTIONS = [
  // Lanches
  q('S-L01', 'lanches', POS, 'intencao', LANCHE, [], 'O casal combinou esse lanche antes, e não foi no impulso?'),
  q('S-L02', 'lanches', NEG, 'circunstancia', LANCHE, ['preguica'], 'O casal está pedindo por preguiça de cozinhar?'),
  q('S-L03', 'lanches', NEG, 'reincidencia', ['delivery', 'app-delivery'], [], 'O casal pediu delivery mais de uma vez em dois dias?'),
  q('S-L04', 'lanches', POS, 'responsabilidade', LANCHE, [], 'O casal vai escolher a opção mais leve do cardápio?'),
  q('S-L05', 'lanches', POS, 'responsabilidade', [], ['refeicao-equilibrada'], 'O casal fez pelo menos uma refeição equilibrada hoje?'),
  q('S-L06', 'lanches', NEG, 'disciplina', [], ['lanche-agendado'], 'O casal já combinou outro lanche para amanhã?'),
  // Bebidas
  q('S-B01', 'bebidas', NEG, 'reincidencia', ['refrigerante', 'bebida-acucarada'], ['refri-habito'], 'O casal toma refri em quase toda refeição?'),
  q('S-B02', 'bebidas', NEG, 'circunstancia', BEBIDA, ['bebida-quantidade'], 'O casal passou de uma lata ou copo hoje?'),
  q('S-B03', 'bebidas', POS, 'circunstancia', BEBIDA, ['bebida-ocasiao'], 'O casal bebeu numa ocasião especial combinada?'),
  q('S-B04', 'bebidas', POS, 'disciplina', [], ['agua'], 'O casal bebeu água ao longo do dia?'),
  // Frituras
  q('S-F01', 'frituras', NEG, 'intencao', FRITURA, [], 'O casal comeu fritura por impulso?'),
  q('S-F02', 'frituras', POS, 'responsabilidade', FRITURA, [], 'O casal dividiu uma porção pequena?'),
  q('S-F03', 'frituras', NEG, 'reincidencia', FRITURA, ['fritura-repetida'], 'O casal comeu fritura em mais de uma refeição hoje?'),
  q('S-F04', 'frituras', POS, 'responsabilidade', [], ['vegetais'], 'O casal comeu salada ou legume hoje?'),
  // Doces
  q('S-D01', 'doces', POS, 'circunstancia', DOCE, ['doce-refeicao'], 'O casal comeu o doce depois de uma refeição, e não no lugar dela?'),
  q('S-D02', 'doces', NEG, 'reincidencia', DOCE, ['doce-repetido'], 'O casal comeu doce mais de uma vez hoje?'),
  q('S-D03', 'doces', NEG, 'intencao', DOCE, [], 'O casal saiu só para comprar doce?'),
  q('S-D04', 'doces', POS, 'disciplina', [], ['fruta'], 'O casal comeu fruta hoje?'),
  // Industrializados
  q('S-I01', 'industrializados', NEG, 'circunstancia', INDUSTRIAL, [], 'O casal comeu direto do pacote, sem medir?'),
  q('S-I02', 'industrializados', NEG, 'circunstancia', INDUSTRIAL, ['besteira-tela'], 'O casal comeu besteira na frente da tela?'),
  q('S-I03', 'industrializados', NEG, 'responsabilidade', INDUSTRIAL, [], 'O casal preferiu besteira mesmo tendo comida de verdade em casa?'),
  // Impulsividade
  q('S-P01', 'impulsividade', NEG, 'responsabilidade', IMPULSO, [], 'O casal gastou mais do que acha razoável?'),
  q('S-P02', 'impulsividade', POS, 'intencao', IMPULSO, [], 'O casal esperou 10 minutos antes de decidir?'),
  q('S-P03', 'impulsividade', NEG, 'reincidencia', IMPULSO, [], 'O casal já tinha prometido não gastar com isso?'),
  q('S-P04', 'impulsividade', NEG, 'circunstancia', IMPULSO, ['comer-emocional'], 'O casal está decidindo com fome, cansaço ou tarde da noite?'),
  // Disciplina
  q('S-G01', 'disciplina', POS, 'circunstancia', TREINO, [], 'O casal tinha um motivo real para não treinar (doença ou imprevisto)?'),
  q('S-G02', 'disciplina', NEG, 'reincidencia', TREINO, ['treino'], 'O casal também faltou no treino ontem?', 'yesterday'),
  q('S-G03', 'disciplina', POS, 'responsabilidade', TREINO, [], 'O casal já marcou quando vai compensar o treino?'),
  q('S-G04', 'disciplina', NEG, 'disciplina', [], ['sofa'], 'O casal passou mais de 2 horas seguidas no sofá hoje?'),
  q('S-G05', 'disciplina', POS, 'disciplina', [], ['sono'], 'O casal dormiu cedo ontem?', 'yesterday'),
  q('S-G06', 'disciplina', POS, 'disciplina', [], ['planejamento-amanha'], 'O casal já sabe o que vai comer amanhã?'),
  // Convivência
  q('S-C01', 'convivencia', POS, 'responsabilidade', ['briga'], [], 'O casal já fez as pazes?'),
  q('S-C02', 'convivencia', NEG, 'circunstancia', ['briga'], [], 'O casal brigou por fome ou cansaço?'),
  q('S-C04', 'convivencia', POS, 'responsabilidade', [], ['respeito'], 'O casal se tratou bem hoje, mesmo cansado?'),
  q('S-C05', 'convivencia', POS, 'responsabilidade', [], ['divisao-tarefas'], 'O casal dividiu as tarefas de casa hoje?'),
  q('S-C06', 'convivencia', POS, 'intencao', ['briga', 'cara-feia', 'ignorar'], [], 'O casal já conversou sobre o que deu errado?'),
  // Gatos
  q('S-T01', 'gatos', POS, 'responsabilidade', GATOS, [], 'O casal já resolveu o que faltou para os gatos?'),
  q('S-T02', 'gatos', NEG, 'reincidencia', GATOS, ['gatos-rotina'], 'O casal também vacilou com os gatos ontem?', 'yesterday'),
  q('S-T03', 'gatos', NEG, 'circunstancia', GATOS, [], 'O casal vacilou com os gatos por descuido, e não por imprevisto?'),
  q('S-T04', 'gatos', POS, 'disciplina', [], ['gatos-atencao'], 'O casal deu atenção aos gatos hoje?'),
  // Rotina e trabalho
  q('S-R01', 'rotina', POS, 'responsabilidade', ROTINA, [], 'O casal já tem um plano para o que ficou pendente?'),
  q('S-R02', 'rotina', NEG, 'reincidencia', ROTINA, ['procrastinacao'], 'O casal também enrolou ontem?', 'yesterday'),
  q('S-R03', 'rotina', NEG, 'circunstancia', ROTINA, [], 'O casal enrolou por preguiça, e não por cansaço real?'),
  q('S-R04', 'rotina', POS, 'disciplina', [], ['dormir-cedo'], 'O casal vai dormir antes da meia-noite hoje?'),
];
