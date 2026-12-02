// Frases internas do sistema. Não aparecem para edição.
// verdict: NAO_MERECEM | LIBERADOS | OBSERVACAO
const p = (id, verdict, text) => ({ id, verdict, text, source: 'system' });

export const SYSTEM_PHRASES = [
  p('SC01', 'NAO_MERECEM', 'Game over. O delivery não vai salvar vocês hoje.'),
  p('SC02', 'NAO_MERECEM', 'O tribunal analisou as provas. Não foi difícil.'),
  p('SC03', 'NAO_MERECEM', 'Insira uma ficha de força de vontade para continuar.'),
  p('SC04', 'NAO_MERECEM', 'Vocês perderam todas as vidas. E a dignidade alimentar.'),
  p('SC05', 'NAO_MERECEM', 'O motoboy até ficou com saudade, mas hoje não.'),
  p('SC06', 'NAO_MERECEM', 'Condenados. O casal sabe muito bem o porquê.'),
  p('SC07', 'NAO_MERECEM', 'A balança da justiça pendeu. E não foi a do banheiro.'),
  p('SC08', 'NAO_MERECEM', 'Pedido negado com sucesso.'),
  p('SC09', 'NAO_MERECEM', 'O casal jogou no modo difícil e perdeu no tutorial.'),
  p('SC10', 'NAO_MERECEM', 'Hoje o cardápio é arroz, feijão e reflexão.'),
  p('SC11', 'NAO_MERECEM', 'Até os gatos estão decepcionados.'),
  p('SC12', 'NAO_MERECEM', 'Sentença proferida. Recursos não serão aceitos.'),
  p('SC13', 'NAO_MERECEM', 'Vocês não merecem. O júri foi unânime (e faminto).'),
  p('SC14', 'NAO_MERECEM', 'Fim de jogo. A geladeira é o seu continue.'),
  p('SC15', 'NAO_MERECEM', 'O casal está sendo observado. E o que foi visto não agradou.'),
  p('SC16', 'NAO_MERECEM', 'Escolhas têm consequências. Esta é uma delas.'),

  p('SL01', 'LIBERADOS', 'Liberados. Mas o sistema continua de olho.'),
  p('SL02', 'LIBERADOS', 'Absolvidos. Não se acostumem.'),
  p('SL03', 'LIBERADOS', 'Fase concluída. O próximo chefão é amanhã.'),
  p('SL04', 'LIBERADOS', 'O tribunal reconhece: hoje o casal se comportou.'),
  p('SL05', 'LIBERADOS', 'Mereceram. Usem esse poder com responsabilidade.'),
  p('SL06', 'LIBERADOS', 'Ficha limpa por hoje. Só por hoje.'),
  p('SL07', 'LIBERADOS', 'Liberados com louvor. Até os gatos aprovaram.'),
  p('SL08', 'LIBERADOS', 'O veredito é favorável. Surpreendente, mas favorável.'),
  p('SL09', 'LIBERADOS', 'Vitória! Agora não estraguem tudo em uma tacada só.'),
  p('SL10', 'LIBERADOS', 'O júri está impressionado. Moderadamente.'),
  p('SL11', 'LIBERADOS', 'Passaram de fase sem usar continue.'),
  p('SL12', 'LIBERADOS', 'Liberados. A responsabilidade agora é toda de vocês.'),

  p('SO01', 'OBSERVACAO', 'Hmm. O tribunal precisa de mais provas.'),
  p('SO02', 'OBSERVACAO', 'Situação suspeita. Prossigam para o interrogatório.'),
  p('SO03', 'OBSERVACAO', 'Nem santos, nem culpados. Ainda.'),
  p('SO04', 'OBSERVACAO', 'Fase bônus desbloqueada. Ela pode salvar ou afundar vocês.'),
  p('SO05', 'OBSERVACAO', 'O júri se retirou para deliberar. Respondam com cuidado.'),
];
