# MERECEMOS? --- Documento Mestre do Projeto

**Versão:** 2.0\
**Data de consolidação:** 01/12/2026\
**Status:** Definição funcional encerrada; arquitetura e implementação a
planejar.\
**Finalidade:** Documento único de referência para desenvolver, testar,
manter e evoluir o aplicativo.

> Este documento reúne o conceito, todas as decisões funcionais
> aprovadas, regras de negócio, telas, fluxos, modelo de dados proposto,
> arquitetura, estrutura de pastas, lógica principal, critérios de
> aceite e plano de implementação.\
> As decisões confirmadas pelo casal são tratadas como requisitos. As
> escolhas técnicas ainda não testadas são propostas de implementação e
> podem ser ajustadas sem alterar o comportamento aprovado.

------------------------------------------------------------------------

# PARTE I --- VISÃO DO PRODUTO

## 1. O que é o MERECEMOS?

MERECEMOS? é um aplicativo-jogo de uso compartilhado por um casal. Ele
atua como um árbitro diário que avalia hábitos e escolhas do casal por
meio de perguntas objetivas, pontuação, perguntas complementares em
determinadas situações e um veredito final.

Além do julgamento, o aplicativo registra vontades, pedidos/realizações
e resistências. Esses dados permitem acompanhar padrões de comportamento
ao longo do tempo.

O produto combina: - Um julgamento diário com regras claras. - Uma
experiência visual arcade, divertida e provocativa. - Um registro
separado de tentações e decisões. - Um histórico com calendário e
estatísticas. - Armazenamento local, privacidade e funcionamento
offline.

O aplicativo não deve ser tratado como um sistema de saúde, diagnóstico,
aconselhamento nutricional ou avaliação individual. É uma ferramenta
lúdica de autocontrole e observação de hábitos do casal.

## 2. Objetivos

1.  Criar uma rotina diária de reflexão sobre escolhas do casal.
2.  Avaliar comportamentos de forma consistente, usando regras
    transparentes.
3.  Registrar vontades, pedidos e resistências, mesmo fora do
    julgamento.
4.  Identificar padrões por data, dia da semana, horário e categoria.
5.  Preservar um histórico confiável sem permitir alterações casuais nos
    julgamentos concluídos.
6.  Funcionar em um único celular, sem conta, backend ou mensalidade
    obrigatória.

## 3. Princípios obrigatórios

-   O casal é sempre uma unidade de avaliação.
-   Não existem pontuações, julgamentos ou resultados individuais.
-   Nenhum registro identifica qual dos dois realizou a ação.
-   O sistema controla o banco e a seleção das perguntas.
-   Um julgamento concluído é imutável pelo fluxo normal.
-   Tentações são registros independentes e não alteram automaticamente
    o julgamento.
-   O histórico deve guardar datas exatas, dias da semana e horários.
-   A interface deve ser simples e mobile-first.
-   Não adicionar medalhas, conquistas, níveis, XP ou recompensas
    artificiais.
-   Não criar funcionalidades sem relação clara com o objetivo central.
-   Não começar a codificação antes de revisar arquitetura e modelo de
    dados.

## 4. Público e contexto de uso

-   Dois usuários: um casal.
-   Um único celular compartilhado.
-   Uso diário, normalmente em conjunto.
-   Dispositivo pode ser iPhone ou Android.
-   Pode haver períodos sem abrir o aplicativo.
-   O aplicativo deve funcionar sem conexão depois da instalação e do
    primeiro carregamento.

## 5. Nome e linguagem

**Nome oficial:** MERECEMOS?

A linguagem deve ser: - Natural em português brasileiro. - Descontraída,
irônica e provocativa. - Debochada sem humilhação ou ofensas pesadas. -
Clara, direta e fácil de entender.

A frase conceitual "O casal está sendo observado. Suas escolhas têm
consequências. O veredito será inevitável." foi uma sugestão inicial,
não um texto final obrigatório.

------------------------------------------------------------------------

# PARTE II --- PLATAFORMA E ARQUITETURA

## 6. Formato de entrega aprovado

Aplicativo Web Progressivo (PWA), instalável em iOS e Android.

Requisitos: - Ícone próprio na tela inicial. - Interface com aparência
de aplicativo. - Layout otimizado para celular. - Funcionamento offline
após o primeiro carregamento. - Dados salvos localmente no aparelho. -
Sem login, conta ou sincronização entre dispositivos. - Sem backend. -
Sem mensalidade obrigatória. - Entrega por link HTTPS em hospedagem
estática gratuita. - Projeto-fonte organizado para manutenção e futuras
alterações.

**Limite técnico importante:** PWA e Service Worker precisam de HTTPS,
exceto durante desenvolvimento em localhost. Não haverá backend, mas
será necessária uma hospedagem estática HTTPS para disponibilizar o
aplicativo e suas atualizações.

## 7. Arquitetura técnica proposta

### 7.1 Tecnologias

  -----------------------------------------------------------------------
  Camada                  Tecnologia proposta     Responsabilidade
  ----------------------- ----------------------- -----------------------
  Interface               HTML                    Estrutura das telas

  Estilo                  CSS                     Identidade visual,
                                                  layout e responsividade

  Lógica                  JavaScript              Regras, fluxos,
                                                  cálculos e interações

  Aplicativo instalável   PWA                     Instalação e
                                                  experiência de app

  Offline                 Service Worker          Cache dos arquivos do
                                                  aplicativo

  Persistência            IndexedDB               Julgamentos, tentações,
                                                  frases, configurações e
                                                  auditoria

  Backup                  JSON                    Exportação e
                                                  restauração

  Gráficos                Chart.js ou alternativa Visualização das
                          leve                    estatísticas

  Hospedagem              Serviço estático HTTPS  Distribuição do
                          gratuito                aplicativo
  -----------------------------------------------------------------------

A escolha de bibliotecas pode ser ajustada na implementação, desde que
mantenha o projeto leve e respeite os requisitos.

### 7.2 Separação de responsabilidades

A aplicação deve ser organizada em camadas:

1.  **Interface:** renderiza telas e recebe ações.
2.  **Serviços de aplicação:** coordenam os fluxos, como iniciar
    julgamento ou registrar tentação.
3.  **Domínio/regras de negócio:** calcula pontuação, avalia gatilhos,
    seleciona perguntas e determina resultados.
4.  **Persistência:** lê e grava dados no IndexedDB.
5.  **Backup:** exporta, valida e restaura JSON.
6.  **PWA:** controla instalação, cache e funcionamento offline.

A interface não deve conter regras de pontuação espalhadas pelos
componentes. As regras devem ficar centralizadas em módulos próprios e
ser testáveis isoladamente.

## 8. Estrutura de pastas proposta

``` text
merecemos/
│
├── index.html
├── manifest.webmanifest
├── service-worker.js
├── README.md
│
├── assets/
│   ├── icons/
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── apple-touch-icon.png
│   ├── images/
│   └── fonts/
│
├── src/
│   ├── app.js
│   ├── router.js
│   │
│   ├── styles/
│   │   ├── reset.css
│   │   ├── variables.css
│   │   ├── global.css
│   │   ├── layout.css
│   │   ├── components.css
│   │   └── pages.css
│   │
│   ├── components/
│   │   ├── app-header.js
│   │   ├── bottom-navigation.js
│   │   ├── confirmation-dialog.js
│   │   ├── question-card.js
│   │   ├── result-screen.js
│   │   ├── empty-state.js
│   │   └── toast.js
│   │
│   ├── pages/
│   │   ├── home/
│   │   ├── judgment/
│   │   ├── temptations/
│   │   ├── statistics/
│   │   ├── history/
│   │   ├── phrases/
│   │   ├── rules/
│   │   └── settings/
│   │
│   ├── domain/
│   │   ├── judgment/
│   │   │   ├── scoring.js
│   │   │   ├── verdict.js
│   │   │   ├── triggers.js
│   │   │   ├── second-round.js
│   │   │   └── immutability.js
│   │   ├── questions/
│   │   │   ├── question-bank.js
│   │   │   ├── question-selector.js
│   │   │   ├── question-validation.js
│   │   │   └── redundancy.js
│   │   ├── temptations/
│   │   │   ├── temptation-service.js
│   │   │   └── audit-log.js
│   │   ├── statistics/
│   │   │   ├── aggregations.js
│   │   │   └── date-filters.js
│   │   └── phrases/
│   │       └── phrase-selector.js
│   │
│   ├── data/
│   │   ├── questions/
│   │   │   ├── first-round.js
│   │   │   ├── second-round.js
│   │   │   └── triggers.js
│   │   ├── phrases/
│   │   │   ├── system-condemnation.js
│   │   │   └── system-release.js
│   │   └── categories.js
│   │
│   ├── services/
│   │   ├── database/
│   │   │   ├── database.js
│   │   │   ├── schema.js
│   │   │   └── migrations.js
│   │   ├── backup/
│   │   │   ├── export.js
│   │   │   ├── import.js
│   │   │   └── validation.js
│   │   ├── date/
│   │   │   └── local-date.js
│   │   └── app-lifecycle.js
│   │
│   └── utils/
│       ├── ids.js
│       ├── formatters.js
│       └── validators.js
│
└── tests/
    ├── scoring.test.js
    ├── verdict.test.js
    ├── triggers.test.js
    ├── question-selector.test.js
    ├── redundancy.test.js
    ├── daily-reset.test.js
    ├── temptations.test.js
    ├── statistics.test.js
    └── backup-restore.test.js
```

A estrutura é uma proposta inicial. Pode ser simplificada ou adaptada
durante a implementação, mas as responsabilidades devem permanecer
separadas.

------------------------------------------------------------------------

# PARTE III --- NAVEGAÇÃO E TELAS

## 9. Navegação principal

A interface principal terá três áreas:

1.  **Julgamento**
2.  **Tentações**
3.  **Estatísticas**

As áreas auxiliares ficam acessíveis por configurações ou navegação
contextual: - Histórico detalhado. - Frases do casal. - Regras do
julgamento. - Backups. - Informações e versão.

Não criar uma quarta área principal sem necessidade.

## 10. Tela inicial

A tela inicial deve: - Exibir o nome MERECEMOS? - Mostrar o estado do
dia: julgamento disponível, em andamento, observação ou concluído. - Dar
acesso claro ao julgamento. - Dar acesso às três áreas principais. -
Apresentar identidade arcade. - Evitar excesso de informações e
elementos decorativos.

Estados possíveis: - Julgamento ainda não iniciado. - Primeira rodada em
andamento. - Resultado OBSERVAÇÃO aguardando segunda rodada. -
Julgamento finalizado. - Dia sem julgamento por ausência de uso.

## 11. Tela de julgamento

Deve: - Apresentar 7 perguntas na primeira rodada. - Mostrar todas na
mesma tela. - Oferecer SIM e NÃO para cada pergunta. - Não revelar
pontuação enquanto respondem. - Exigir que todas as perguntas sejam
respondidas antes de finalizar. - Mostrar confirmação ou ação clara de
finalização, se necessária para evitar toque acidental. - Calcular e
revelar o resultado somente após a finalização.

A segunda rodada: - Só aparece se o resultado inicial for OBSERVAÇÃO. -
Exibe de 3 a 5 perguntas complementares. - Mostra todas na mesma tela. -
Não revela a quantidade antes de apresentar as perguntas. - Não revela
pontuação antes de finalizar.

## 12. Tela de resultado

Deve conter: - Veredito grande e central. - Animação de revelação. -
Ilustração temática. - Frase provocativa selecionada pelo sistema. -
Campo opcional para registrar a decisão pós-veredito. - Acesso ao
histórico ou retorno à tela inicial.

O resultado NÃO MERECEM deve ter apresentação visual marcante, como tela
de derrota de videogame.

## 13. Tela Tentações

Deve permitir registrar rapidamente: - Vontade. - Realização. -
Resistência.

O fluxo deve exigir categoria e tipo de ocorrência. A data e hora são
preenchidas automaticamente, mas precisam ser apresentadas de forma
clara.

Cada ocorrência gera um registro individual. Não agrupar ocorrências
diferentes em um contador diário.

## 14. Tela Estatísticas

Deve apresentar: - Calendário. - Indicadores por dia da semana. -
Conversão de vontade em realização ou resistência. - Categorias mais
frequentes. - Proporção de resultados. - Evolução semanal e mensal. -
Filtros por período.

Gráficos devem ser simples, legíveis e adequados a telas pequenas.

## 15. Histórico detalhado

Cada item do histórico deve permitir consultar: - Data e dia da
semana. - Horário. - Resultado da primeira rodada. - Resultado final. -
Perguntas e respostas da primeira rodada. - Perguntas e respostas da
segunda rodada, se houver. - Categorias envolvidas. - Gatilhos
acionados, sem expor detalhes secretos das combinações. - Decisão
pós-veredito, quando registrada.

Não exibir pontos individuais nem pontuação acumulada na visualização
comum do histórico.

## 16. Frases do casal

Permitir: - Adicionar frases. - Editar frases próprias. - Excluir frases
próprias. - Definir a categoria da frase.

Categorias: - Condenação. - Liberação. - Qualquer resultado.

Frases internas do sistema não aparecem para edição. O sistema define
automaticamente a frequência e evita repetições excessivas.

## 17. Regras do julgamento

Explicar: - Duas etapas do julgamento. - Como SIM e NÃO podem pontuar. -
Limites de resultados. - Existência de gatilhos especiais. - Bloqueio
das respostas. - Encerramento diário.

Não revelar: - Banco completo de perguntas. - Combinações específicas
dos gatilhos. - Próximas perguntas selecionadas.

## 18. Configurações

Manter apenas: - Gerenciar frases personalizadas. - Alterar regras do
julgamento. - Consultar e gerenciar backups. - Exportar e importar
dados. - Consultar informações e versão do aplicativo.

Não haverá senha. Qualquer um dos dois poderá alterar regras, desde que
confirme.

------------------------------------------------------------------------

# PARTE IV --- REGRAS DE NEGÓCIO DO JULGAMENTO

## 19. Um julgamento por dia

-   Um julgamento diário.
-   Depois de finalizado, não pode ser refeito.
-   O resultado fica válido até a virada do dia.
-   O novo ciclo começa à meia-noite local.
-   A virada é detectada quando o app abre ou retorna ao primeiro plano.
-   Não depende de execução em background.
-   Julgamentos anteriores permanecem preservados.

Se não houver uso em determinado dia, não presumir comportamento. O dia
fica sem julgamento e sem inferência de vontade ou resistência.

## 20. Primeira rodada

-   Exatamente 7 perguntas.
-   Todas apresentadas juntas.
-   Respostas SIM/NÃO.
-   Sem opção neutra.
-   Pontuação oculta até finalizar.
-   Respostas imutáveis depois da finalização.

### 20.1 Faixas

  Pontuação líquida           Resultado
  --------------------------- -------------
  Menor ou igual a 0          LIBERADOS
  Maior que 0 e menor que 2   OBSERVAÇÃO
  Igual ou maior que 2        NÃO MERECEM

Os valores de OBSERVAÇÃO são 0,25 a 1,75 quando a pontuação avança em
incrementos de 0,25.

## 21. Pontuação bidirecional

A classificação da pergunta determina o significado da resposta.

### Primeira rodada

  -----------------------------------------------------------------------------
  Polaridade      Resposta               Pontos Resposta                 Pontos
                  favorável                     desfavorável   
  --------------- ------------ ---------------- -------------- ----------------
  Pergunta sobre  NÃO                     -0,50 SIM                          +1
  comportamento                                                
  negativo                                                     

  Pergunta sobre  SIM                     -0,50 NÃO                          +1
  comportamento                                                
  positivo                                                     
  -----------------------------------------------------------------------------

### Segunda rodada

  ----------------------------------------------------------------------------
  Polaridade     Resposta               Pontos Resposta                 Pontos
                 favorável                     desfavorável   
  -------------- ------------ ---------------- -------------- ----------------
  Pergunta       NÃO                     -0,25 SIM                          +1
  complementar                                                
  negativa                                                    

  Pergunta       SIM                     -0,25 NÃO                          +1
  complementar                                                
  positiva                                                    
  ----------------------------------------------------------------------------

O motor de pontuação deve usar os metadados da pergunta. Não implementar
lógica baseada apenas em `if (answer === "SIM")`.

## 22. Segunda rodada

Só ocorre após OBSERVAÇÃO.

-   De 3 a 5 perguntas.
-   Selecionadas conforme as respostas da primeira rodada.
-   Todas apresentadas juntas.
-   Pontuação oculta até finalizar.
-   Pode absolver.
-   Não utiliza gatilhos especiais.

Resultado final: - Total acumulado menor ou igual a 0: LIBERADOS. -
Total acumulado maior que 0: NÃO MERECEM.

## 23. Gatilhos especiais

-   Só na primeira rodada.
-   Exclusivamente punitivos.
-   Podem produzir condenação automática.
-   Nunca removem pontos ou absolvem.
-   Gatilho acionado resulta em NÃO MERECEM e encerra o julgamento.
-   Não há segunda rodada após condenação automática.
-   Combinações específicas ficam ocultas do usuário.

## 24. Bloqueio

-   Primeira rodada finalizada: respostas bloqueadas.
-   Se OBSERVAÇÃO: segunda rodada liberada.
-   Segunda rodada finalizada: respostas bloqueadas.
-   Resultado final: julgamento encerrado.
-   Não permitir editar, apagar ou reiniciar pelo fluxo normal.

A exclusão administrativa de julgamentos antigos é uma operação
separada, disponível no gerenciamento de histórico e protegida por
confirmação dupla.

------------------------------------------------------------------------

# PARTE V --- BANCO DE PERGUNTAS

## 25. Categorias

-   Lanches: hambúrguer, pizza, fast-food, delivery.
-   Bebidas: refrigerantes, energéticos, bebidas açucaradas
    industrializadas e alcoólicas.
-   Frituras: batata frita, salgados e alimentos fritos.
-   Doces: chocolates, sobremesas e excesso de açúcar.
-   Industrializados: salgadinhos, biscoitos e ultraprocessados.
-   Impulsividade: pedidos por impulso e gastos desnecessários com
    comida.
-   Disciplina: academia, exercícios e atividade física.
-   Convivência: situações cotidianas do casal, inclusive com os gatos.

Água, café sem açúcar e chás sem açúcar ficam fora da categoria de
bebidas avaliadas.

Todas as categorias seguem a mesma escala, sem pesos próprios.

## 26. Banco controlado pelo sistema

Os usuários não cadastram perguntas. O sistema mantém um banco
previamente elaborado e seleciona perguntas com inteligência.

Cada pergunta precisa conter: - Identificador único. - Texto. -
Categoria. - Polaridade. - Pontuação por resposta em cada rodada. -
Período: hoje ou ontem. - Rodada permitida. - Grupo de redundância ou
relacionamento com outras perguntas. - Estado ativo/inativo e versão do
banco.

## 27. Distribuição

Primeira rodada: - 7 perguntas. - Pelo menos 3 categorias diferentes,
sempre que existirem perguntas elegíveis. - Máximo de 3 perguntas da
mesma categoria. - Evitar repetição em dias consecutivos.

Segunda rodada: - 3 a 5 perguntas. - Aprofundar comportamentos
encontrados. - Pode concentrar perguntas em uma categoria quando
necessário.

## 28. Período

-   Perguntas podem avaliar hoje e ontem.
-   Não avaliar períodos anteriores a ontem.
-   Não é obrigatório perguntar sobre ontem diariamente.
-   Perguntas sobre ontem não modificam julgamentos anteriores.

## 29. Contextualização

A primeira rodada é direta. A segunda pode explorar: 1. Intenção. 2.
Circunstância. 3. Disciplina. 4. Reincidência. 5. Responsabilidade.

Comida disponível em casa pode ser contexto, mas não é fator principal
ou obrigatório.

Perguntas sobre hambúrguer, refrigerante e batata frita podem ser
separadas se medirem comportamentos distintos. Não penalizar duas vezes
uma única ocorrência por perguntas equivalentes.

Perguntas sobre gatos devem diferenciar negligência de imprevisto.

## 30. Linguagem

Sempre usar "O casal" como sujeito. Nunca individualizar.

Exemplos de estilo: - "O casal brigou hoje?" - "O casal teve problemas
com os gatos?" - "O casal deixou de ir à academia?" - "O casal já
consumiu besteiras hoje?" - "O casal realizou alguma atividade
física?" - "O casal pediu lanche por delivery hoje?" - "O casal consumiu
refrigerante hoje?" - "O casal deixou de realizar a atividade física
planejada?" - "O casal gastou dinheiro com besteiras por impulso?" - "O
casal pediu delivery mesmo já tendo comida disponível em casa?"

São exemplos de linguagem, não um banco final aprovado.

------------------------------------------------------------------------

# PARTE VI --- TENTAÇÕES E DECISÕES

## 31. Tipos de registro

A área Tentações oferece três ações:

1.  **Vontade:** surgiu vontade de pedir, consumir ou comprar algo.
2.  **Realização:** o pedido foi feito ou a compra/consumo aconteceu.
3.  **Resistência:** o casal resistiu à vontade.

Esses registros são independentes do julgamento e não alteram sua
pontuação automaticamente.

## 32. Categorias de tentação

-   Lanches e delivery.
-   Doces e sobremesas.
-   Bebidas.
-   Frituras e fast-food.
-   Compras por impulso.
-   Outros.

As três ações ficam disponíveis em todas as categorias.

## 33. Registro por ocorrência

Cada ocorrência gera registro separado, com: - ID. - Data local. - Dia
da semana. - Horário. - Tipo de ocorrência. - Categoria. - Relação com
julgamento do dia, quando houver. - Data de criação. - Data da última
edição.

Três vontades no mesmo dia significam três registros com horários
próprios.

## 34. Edição e auditoria

-   É permitido editar um registro incorreto.
-   Não é permitido excluir registros de tentações pela interface.
-   A edição corrige o mesmo registro.
-   Estatísticas são recalculadas após a correção.
-   Guardar valor anterior, valor novo, data e horário da alteração.
-   Trilha de auditoria consultável, sem ocupar a tela principal.
-   Não identificar quem fez o registro.

## 35. Registro pós-veredito

Campo opcional para registrar o que o casal decidiu fazer depois do
resultado.

Exemplos: - Pedimos mesmo assim. - Resistimos à vontade. - Decidimos não
pedir. - Acabamos comendo outra coisa.

O campo: - Está disponível para qualquer resultado. - Pode ser texto
livre. - Não altera pontuação nem veredito. - É exibido no histórico. -
Não deve induzir obrigatoriamente a pedir ou resistir.

------------------------------------------------------------------------

# PARTE VII --- HISTÓRICO E ESTATÍSTICAS

## 36. Dados do julgamento

Guardar: - Data exata. - Dia da semana. - Horário. - Resultado da
primeira etapa. - Resultado final. - Perguntas e respostas da primeira
rodada. - Perguntas e respostas da segunda rodada. - Gatilhos
acionados. - Categorias envolvidas. - Decisão pós-veredito. - Versão das
regras e do banco de perguntas utilizados.

Pontos podem ser armazenados para cálculo e auditoria, mas não aparecem
na visualização comum do histórico.

## 37. Indicadores aprovados

1.  Calendário com dias de julgamento, condenações e tentações.
2.  Frequência por dia da semana.
3.  Conversão de vontades em pedidos e resistências.
4.  Categorias mais frequentes.
5.  Proporção de LIBERADOS e NÃO MERECEM.
6.  Evolução semanal e mensal.

Requisitos: - Gráficos simples. - Filtros por período. - Cálculo
dinâmico a partir dos registros. - Datas e dias da semana preservados. -
Sem exibir pontuação individual ou acumulada no histórico.

## 38. Dias sem uso

-   Não criar julgamento automaticamente.
-   Não atribuir resultado.
-   Não presumir ausência de vontade.
-   Exibir como dia sem julgamento.
-   Se existirem registros de tentação, mostrar esses registros sem
    inventar um julgamento.

------------------------------------------------------------------------

# PARTE VIII --- FRASES E IDENTIDADE VISUAL

## 39. Identidade visual

-   Estética arcade/fliperama.
-   Fundo escuro.
-   Roxo, vermelho e neon.
-   Botões grandes.
-   Interface mobile.
-   Animações de pontuação e veredito.
-   Efeitos marcantes, mas sem excesso.
-   Tela NÃO MERECEM com impacto de tela de derrota.

## 40. Frases do sistema

-   Controladas internamente.
-   Não exibidas para edição.
-   Selecionadas conforme o resultado e contexto.
-   Frequência gerida pelo próprio sistema.
-   Evitar repetições excessivas.
-   Alternar frases internas e personalizadas.

## 41. Frases personalizadas

O casal pode adicionar, editar e excluir suas próprias frases.

Categorias: - Condenação: somente NÃO MERECEM. - Liberação: somente
LIBERADOS. - Qualquer resultado: ambos.

Não haverá configuração manual de frequência.

------------------------------------------------------------------------

# PARTE IX --- CONFIGURAÇÕES, EXCLUSÕES E BACKUP

## 42. Alteração das regras

-   Área de configurações permite alterar regras.
-   Qualquer um dos dois pode acessar; não há senha.
-   Antes de salvar, mostrar confirmação.
-   Avisar que a mudança entra em vigor no próximo dia.
-   Alterações não modificam julgamentos antigos.
-   Não recalcular resultados anteriores.
-   Preservar a versão de regras usada em cada julgamento.

## 43. Exclusão de julgamentos

Permitir: - Excluir um julgamento específico. - Selecionar vários e
excluir. - Excluir todo o histórico.

Todas as opções exigem confirmação dupla. Informar que dados excluídos
deixam de compor estatísticas, salvo recuperação por backup.

## 44. Exclusão de tentações

Não permitir excluir registros de tentações pela interface, nem
individualmente, nem em grupo, nem em massa. Permitir apenas edição
corretiva com auditoria.

## 45. Armazenamento

IndexedDB será a persistência principal.

Entidades previstas: - Julgamentos. - Respostas. - Tentações. -
Auditoria de alterações. - Frases personalizadas. - Configurações. -
Versões de regras. - Metadados de backup.

## 46. Backup automático e manual

-   Backup automático semanal, a cada 7 dias.
-   Backup adicional antes de restauração.
-   Exportação manual sempre disponível.
-   Arquivo JSON.
-   Aviso discreto quando o último backup manual estiver antigo.

O navegador pode não executar tarefas em segundo plano de forma
confiável. Ao abrir ou retornar ao app, verificar se já passaram 7 dias
e gerar o backup automático local se necessário.

Backup local não protege contra perda do aparelho ou exclusão dos dados
do navegador. O casal deve exportar cópias para Arquivos, iCloud, Google
Drive ou outro local seguro.

## 47. Restauração

Fluxo: 1. Selecionar arquivo JSON. 2. Validar estrutura e versão. 3.
Mostrar data do backup. 4. Mostrar quantidade de registros. 5. Fazer
backup dos dados atuais. 6. Solicitar confirmação. 7. Substituir os
dados atuais pelos dados do arquivo. 8. Não mesclar históricos
automaticamente.

Backups anteriores devem ser preservados sempre que possível.

------------------------------------------------------------------------

# PARTE X --- MODELO DE DADOS PROPOSTO

## 48. Convenções gerais

-   Usar IDs únicos e estáveis.
-   Armazenar datas em formato ISO 8601.
-   Armazenar timestamp para ordenação e auditoria.
-   Guardar a data local e o fuso horário quando necessário para manter
    o dia correto.
-   Não guardar identificação individual dos membros do casal.
-   Versionar banco e regras.
-   Não confiar em valores enviados pela interface: validar no serviço
    de domínio.

## 49. Entidade `judgments`

Representa um julgamento diário.

Campos sugeridos: - `id` - `localDate` --- data local do julgamento. -
`weekday` - `startedAt` - `completedAt` - `status` --- `in_progress`,
`observation`, `completed`. - `firstRoundVerdict` - `finalVerdict` -
`firstRoundScore` --- uso interno. - `finalScore` --- uso interno. -
`triggerIds` - `questionBankVersion` - `rulesVersion` -
`postVerdictNote` - `createdAt` - `updatedAt`

Restrições: - No máximo um julgamento por data local. - Julgamento
concluído não pode ser reaberto pelo fluxo normal. - Preservar versão de
regras e perguntas.

## 50. Entidade `judgment_answers`

Campos sugeridos: - `id` - `judgmentId` - `round` --- `1` ou `2`. -
`questionId` - `questionTextSnapshot` - `category` - `polarity` -
`answer` --- `yes` ou `no`. - `pointsAwarded` --- uso interno. -
`isFavorable` - `answeredAt`

O texto da pergunta deve ser preservado como snapshot para que
atualizações futuras no banco não modifiquem o histórico antigo.

## 51. Entidade `temptations`

Campos sugeridos: - `id` - `type` --- `desire`, `realized`,
`resisted`. - `category` - `localDate` - `weekday` - `occurredAt` -
`judgmentId` --- opcional. - `createdAt` - `updatedAt`

Não incluir `personId` ou campo equivalente.

## 52. Entidade `temptation_audit`

Campos sugeridos: - `id` - `temptationId` - `fieldChanged` -
`oldValue` - `newValue` - `changedAt`

A trilha registra correções. Não disponibilizar ação de apagar a trilha
pela interface normal.

## 53. Entidade `custom_phrases`

Campos sugeridos: - `id` - `text` - `category` --- `condemnation`,
`release`, `any`. - `createdAt` - `updatedAt`

## 54. Entidade `settings`

Campos sugeridos: - `id` - `activeRulesVersion` -
`pendingRulesVersion` - `pendingRulesEffectiveDate` -
`lastAutomaticBackupAt` - `lastManualBackupAt` - `themeSettings` ---
apenas se houver opções visuais aprovadas futuramente. -
`dataSchemaVersion`

Não expor controles técnicos desnecessários na interface.

## 55. Entidade `rules_versions`

Campos sugeridos: - `id` - `version` - `effectiveDate` -
`firstRoundThresholds` - `firstRoundScoring` - `secondRoundScoring` -
`createdAt`

Cada julgamento referencia a versão aplicada no dia.

## 56. Entidade `backup_metadata`

Campos sugeridos: - `id` - `createdAt` - `backupType` --- `automatic`,
`manual`, `pre_restore`. - `schemaVersion` - `recordCounts` -
`storageLocation` --- metadado local, sem presumir que o navegador tem
acesso permanente ao arquivo exportado.

**Nota:** a existência de um backup automático no armazenamento local
não equivale a uma cópia externa. A interface deve deixar essa diferença
clara.

------------------------------------------------------------------------

# PARTE XI --- SERVIÇOS E ALGORITMOS

## 57. Motor de pontuação

Responsabilidades: - Receber a pergunta, a resposta e a rodada. -
Identificar a polaridade da pergunta. - Determinar se a resposta é
favorável ou desfavorável. - Retornar os pontos previstos. - Somar a
pontuação da rodada. - Manter precisão numérica.

Recomendação técnica: usar inteiros escalados para evitar problemas de
precisão decimal. Exemplo: representar 0,25 como 25 unidades internas e
1 ponto como 100 unidades. Converter para decimal apenas na apresentação
ou exportação.

## 58. Motor de veredito

Primeira rodada: 1. Calcular pontuação. 2. Verificar gatilhos especiais.
3. Se gatilho for acionado, retornar NÃO MERECEM e encerrar. 4. Caso
contrário, aplicar os limites: - `score <= 0`: LIBERADOS. -
`0 < score < 2`: OBSERVAÇÃO. - `score >= 2`: NÃO MERECEM.

Segunda rodada: 1. Somar pontuação complementar à primeira. 2.
Aplicar: - `total <= 0`: LIBERADOS. - `total > 0`: NÃO MERECEM.

## 59. Seleção de perguntas

O seletor deve: - Considerar perguntas elegíveis para a data e rodada. -
Evitar perguntas usadas no dia anterior. - Garantir distribuição mínima
de categorias na primeira rodada, quando houver opções. - Limitar a três
perguntas por categoria na primeira rodada. - Considerar o período de
referência hoje/ontem. - Evitar perguntas semanticamente redundantes. -
Selecionar perguntas complementares com base nas respostas iniciais. -
Não revelar perguntas futuras. - Garantir exatamente 7 perguntas
iniciais e entre 3 e 5 complementares.

Se o banco não tiver perguntas elegíveis suficientes, o sistema não deve
preencher com perguntas duplicadas ou inválidas. Deve apresentar erro
controlado de configuração do banco, para correção do conjunto de
perguntas.

## 60. Controle de redundância

Cada pergunta deve possuir um identificador de grupo de redundância ou
relacionamento semântico.

Antes de incluir uma pergunta: - Verificar se outra pergunta selecionada
já avalia a mesma ocorrência. - Permitir perguntas de categorias
diferentes quando medirem aspectos distintos. - Bloquear dupla
penalização da mesma ocorrência por perguntas equivalentes. - Não
remover perguntas diferentes apenas por tratarem do mesmo tema geral.

## 61. Virada do dia

Ao iniciar o aplicativo e ao retornar ao primeiro plano: 1. Ler a data
local atual. 2. Comparar com a data do ciclo atual. 3. Se a data mudou,
encerrar a disponibilidade do julgamento anterior. 4. Criar novo estado
diário sem reaproveitar respostas. 5. Preservar todo o histórico. 6.
Verificar necessidade de backup semanal.

Não depender de timers em background.

## 62. Estatísticas

As estatísticas devem ser derivadas dos dados registrados: - Agrupar por
data. - Agrupar por dia da semana. - Agrupar por categoria. - Contar
vontades, realizações e resistências. - Calcular proporções e conversões
com denominadores claros. - Permitir filtros por intervalo. - Atualizar
após edição de tentação ou exclusão de julgamento.

Definir com clareza o significado de cada indicador. Por exemplo,
"conversão de vontade em pedido" precisa explicar como associa uma
vontade a uma realização, já que os registros são ocorrências separadas
e não necessariamente vinculadas um a um. Se não houver vínculo
explícito, apresentar contagens e proporções agregadas, sem afirmar que
uma vontade específica virou um pedido específico.

## 63. Frases

O seletor deve: - Restringir frases conforme resultado. - Considerar
frases personalizadas elegíveis. - Misturar frases do sistema e do
casal. - Evitar repetição excessiva. - Permitir repetição depois de
esgotar alternativas elegíveis. - Não mostrar o catálogo interno.

A regra exata de janela de repetição pode ser definida tecnicamente
durante implementação, pois a proposta de "não repetir nos últimos cinco
julgamentos" não foi formalmente aprovada.

------------------------------------------------------------------------

# PARTE XII --- BACKUP, PRIVACIDADE E INTEGRIDADE

## 64. Requisitos de privacidade

-   Não criar conta.
-   Não enviar dados para servidor.
-   Não sincronizar dispositivos.
-   Não identificar os membros individualmente.
-   Armazenar tudo localmente.
-   Não incluir rastreamento desnecessário.

## 65. Integridade

-   Validar dados antes de gravar.
-   Validar arquivos JSON antes de restaurar.
-   Versionar estrutura de dados.
-   Fazer migrações controladas.
-   Evitar perda de dados durante atualização.
-   Proteger operações destrutivas com confirmação.
-   Registrar correções de tentações.
-   Manter julgamentos concluídos imutáveis no fluxo normal.

## 66. Limites de armazenamento local

O aplicativo deve manter dados compactos. Texto de perguntas, respostas
e registros de tentação ocupam pouco espaço; evitar armazenar imagens
grandes ou arquivos desnecessários no banco.

O navegador pode remover dados em algumas condições de armazenamento ou
por ação do usuário. Por isso, exportar backups externos é importante.

------------------------------------------------------------------------

# PARTE XIII --- TESTES E CRITÉRIOS DE ACEITE

## 67. Testes de pontuação

Testar: - Pergunta negativa com SIM e NÃO. - Pergunta positiva com SIM e
NÃO. - Pontuação negativa, zero e positiva. - Limites exatos 0, 0,25,
1,75 e 2. - Soma da segunda rodada. - Resultado final exatamente em
zero. - Valores negativos na segunda rodada.

## 68. Testes de fluxo

-   Iniciar julgamento.
-   Responder as 7 perguntas.
-   Impedir finalização incompleta.
-   Revelar resultado somente depois da finalização.
-   Bloquear primeira rodada concluída.
-   Liberar segunda rodada somente em OBSERVAÇÃO.
-   Encerrar após resultado final.
-   Impedir nova avaliação no mesmo dia.
-   Reiniciar ciclo na mudança de data local.

## 69. Testes de gatilhos

-   Gatilho acionado gera condenação automática.
-   Gatilho não pode absolver.
-   Gatilho não atua na segunda rodada.
-   Gatilho encerra o julgamento sem liberar segunda rodada.

## 70. Testes de perguntas

-   Sete perguntas na primeira rodada.
-   Três a cinco na segunda.
-   Mínimo de três categorias na primeira, quando houver elegibilidade.
-   Máximo de três por categoria na primeira.
-   Sem repetição consecutiva.
-   Sem redundância de ocorrência.
-   Perguntas complementares contextualizadas.
-   Perguntas limitadas a hoje e ontem.

## 71. Testes de tentações

-   Registrar vontade.
-   Registrar realização.
-   Registrar resistência.
-   Registrar múltiplas ocorrências no mesmo dia.
-   Verificar horários individuais.
-   Editar registro.
-   Atualizar estatísticas após edição.
-   Criar trilha de auditoria.
-   Confirmar que não existe exclusão pela interface.
-   Confirmar ausência de identificação individual.

## 72. Testes de histórico e estatísticas

-   Histórico preserva texto da pergunta e resposta.
-   Histórico mostra data e dia da semana.
-   Histórico não mostra pontos.
-   Estatísticas respeitam filtros.
-   Dias sem julgamento não recebem resultado inventado.
-   Exclusão de julgamento atualiza estatísticas.
-   Registros de tentações continuam independentes.

## 73. Testes de backup

-   Exportar JSON válido.
-   Validar JSON corrompido.
-   Detectar versão não suportada.
-   Exibir data e quantidade de registros.
-   Criar backup antes de restaurar.
-   Exigir confirmação.
-   Substituir, sem mesclar.
-   Preservar backup anterior quando possível.
-   Verificar backup semanal ao abrir/retornar ao app.

## 74. Testes de PWA

-   Instalação no Safari/iOS.
-   Instalação no Chrome/Android.
-   Ícone correto.
-   Inicialização offline após primeiro carregamento.
-   Cache de arquivos essenciais.
-   Atualização do aplicativo sem apagar dados.
-   Comportamento ao fechar e reabrir.
-   Comportamento ao mudar a data local.

## 75. Critérios mínimos de aceite

O projeto pode ser considerado funcionalmente pronto quando: - Instalar
em iOS e Android. - Funcionar offline após primeiro carregamento. -
Executar julgamento com as regras aprovadas. - Bloquear respostas
concluídas. - Registrar tentações de forma independente. - Preservar
auditoria de correções. - Exibir histórico e estatísticas corretos. -
Aplicar regras alteradas somente no dia seguinte. - Permitir exclusão de
julgamentos com confirmação dupla. - Impedir exclusão de tentações pela
interface. - Exportar e restaurar backups corretamente. - Não depender
de backend, conta ou sincronização.

------------------------------------------------------------------------

# PARTE XIV --- PLANO DE IMPLEMENTAÇÃO

## 76. Fase 0 --- Preparação

-   Revisar este documento.
-   Congelar requisitos funcionais.
-   Confirmar modelo de dados.
-   Definir versões iniciais do banco de perguntas e regras.
-   Preparar repositório Git.
-   Definir convenções de código e testes.

**Entrega:** projeto inicial organizado e decisões técnicas registradas.

## 77. Fase 1 --- Fundação técnica

-   Criar estrutura de pastas.
-   Criar aplicação base.
-   Configurar estilos globais e identidade visual.
-   Configurar IndexedDB.
-   Criar camada de persistência.
-   Configurar manifest e Service Worker.
-   Implementar navegação principal.

**Entrega:** PWA básica navegável, com persistência inicial.

## 78. Fase 2 --- Motor do julgamento

-   Criar banco inicial de perguntas.
-   Implementar seletor.
-   Implementar pontuação.
-   Implementar limites de resultado.
-   Implementar gatilhos.
-   Implementar segunda rodada.
-   Implementar bloqueio de respostas.
-   Implementar virada diária.

**Entrega:** julgamento completo, testado por unidade.

## 79. Fase 3 --- Tentações

-   Criar tela de registro.
-   Implementar categorias e tipos.
-   Implementar múltiplas ocorrências.
-   Implementar edição.
-   Implementar auditoria.

**Entrega:** módulo Tentações funcional.

## 80. Fase 4 --- Histórico e estatísticas

-   Criar histórico.
-   Criar detalhe do julgamento.
-   Criar calendário.
-   Criar indicadores.
-   Criar gráficos.
-   Criar filtros de período.
-   Integrar alterações e exclusões às estatísticas.

**Entrega:** consulta e análise de dados.

## 81. Fase 5 --- Frases e configurações

-   Criar frases personalizadas.
-   Implementar seletor de frases.
-   Criar área Regras do julgamento.
-   Criar configurações.
-   Implementar alteração de regras com vigência no dia seguinte.
-   Implementar exclusão de julgamentos com confirmação dupla.

**Entrega:** áreas auxiliares completas.

## 82. Fase 6 --- Backup e restauração

-   Criar exportação JSON.
-   Criar validação.
-   Criar importação e substituição.
-   Criar backup pré-restauração.
-   Implementar verificação semanal.
-   Criar avisos de backup.

**Entrega:** proteção e recuperação dos dados.

## 83. Fase 7 --- Acabamento e testes

-   Ajustar animações.
-   Refinar responsividade.
-   Testar em iOS e Android.
-   Testar funcionamento offline.
-   Testar migrações.
-   Corrigir falhas.
-   Validar acessibilidade básica.
-   Revisar mensagens e textos.

**Entrega:** versão candidata a uso real.

## 84. Fase 8 --- Publicação

-   Gerar versão de produção.
-   Configurar hospedagem HTTPS estática.
-   Publicar.
-   Testar instalação por link.
-   Entregar instruções de instalação e backup.
-   Manter repositório e documentação.

**Entrega:** MERECEMOS? disponível para instalação.

------------------------------------------------------------------------

# PARTE XV --- DECISÕES APROVADAS E PONTOS NÃO FECHADOS

## 85. Decisões aprovadas --- resumo integral

1.  Uma avaliação por dia.
2.  Julgamento em duas etapas.
3.  Segunda etapa somente após OBSERVAÇÃO.
4.  Sete perguntas na primeira rodada.
5.  De três a cinco perguntas na segunda rodada.
6.  Máximo de doze perguntas por dia.
7.  Primeira rodada: LIBERADOS com pontuação menor ou igual a zero;
    OBSERVAÇÃO acima de zero e abaixo de dois; NÃO MERECEM a partir de
    dois.
8.  Segunda rodada: total menor ou igual a zero libera; total acima de
    zero condena.
9.  SIM e NÃO são pontuáveis conforme polaridade da pergunta.
10. Primeira rodada usa -0,50 para favorável e +1 para desfavorável.
11. Segunda rodada usa -0,25 para favorável e +1 para desfavorável.
12. Gatilhos especiais são apenas punitivos e só atuam na primeira
    rodada.
13. Gatilho acionado condena e encerra sem segunda rodada.
14. Casal é unidade coletiva, sem avaliação individual.
15. Perguntas usam sujeito "O casal".
16. Banco de perguntas controlado pelo sistema.
17. Perguntas selecionadas com variedade e contexto.
18. Categorias do julgamento definidas.
19. Bebidas avaliadas incluem refrigerantes, energéticos, bebidas
    açucaradas industrializadas e alcoólicas.
20. Água, café sem açúcar e chás sem açúcar ficam fora.
21. Categorias usam mesma escala, sem pesos especiais.
22. Primeira rodada usa pelo menos três categorias quando houver
    elegibilidade.
23. Máximo de três perguntas da mesma categoria na primeira rodada.
24. Perguntas podem avaliar hoje e ontem, sem olhar mais atrás.
25. Segunda rodada aprofunda intenção, circunstância, disciplina,
    reincidência e responsabilidade.
26. Comida disponível em casa é contexto possível, não fator principal.
27. Redundância deve ser controlada.
28. Respostas são apenas SIM/NÃO.
29. Respostas ficam bloqueadas depois de concluir cada etapa.
30. Novo ciclo à meia-noite local.
31. Virada detectada ao abrir ou retornar ao aplicativo.
32. Histórico registra data, dia da semana, horário, perguntas,
    respostas e resultados.
33. Histórico comum não exibe pontos individuais nem acumulados.
34. Tentações são independentes do julgamento.
35. Três tipos: vontade, realização/pedido e resistência.
36. Tentações têm categorias específicas.
37. Cada ocorrência gera registro individual com horário.
38. Registros de tentação podem ser editados.
39. Registros de tentação não podem ser excluídos pela interface.
40. Correções mantêm trilha de auditoria.
41. Não identificar quem registrou.
42. Campo opcional para decisão pós-veredito.
43. Identidade visual arcade, escura, roxa, vermelha e neon.
44. Tela de condenação marcante.
45. Nome oficial MERECEMOS?
46. Três áreas principais: Julgamento, Tentações e Estatísticas.
47. Sem medalhas, níveis, XP ou conquistas.
48. Um único celular compartilhado.
49. Dados locais, sem sincronização.
50. PWA para iOS e Android.
51. Funcionamento offline após primeiro carregamento.
52. Backup automático local semanal.
53. Exportação manual JSON.
54. Importação validada.
55. Backup antes de restauração.
56. Restauração substitui dados, sem mesclar automaticamente.
57. Dias sem uso não geram resultado nem inferência.
58. Frases internas controladas pelo sistema.
59. Frases próprias podem ser adicionadas, editadas e excluídas.
60. Frases próprias têm categorias de condenação, liberação e qualquer
    resultado.
61. Frequência das frases é controlada pelo sistema.
62. Área de regras explica funcionamento sem revelar banco e gatilhos.
63. Configurações gerais enxutas.
64. Alterações de regras passam a valer no próximo dia.
65. Julgamentos antigos preservam regras antigas.
66. Confirmação antes de salvar mudanças de regras.
67. Sem senha nas configurações.
68. Julgamentos podem ser excluídos individualmente, em grupo ou todos
    de uma vez.
69. Exclusões de julgamentos exigem confirmação dupla.
70. Exclusões deixam de compor estatísticas.
71. Entrega por link HTTPS em hospedagem estática gratuita.

## 86. Pontos ainda a definir tecnicamente

Não são novas decisões funcionais obrigatórias; são detalhes a fechar
durante o desenho técnico:

-   Modelo definitivo de dados e índices do IndexedDB.
-   Política exata para associar vontades a realizações/resistências nas
    estatísticas.
-   Janela exata de não repetição de frases; a proposta de cinco
    julgamentos não foi aprovada formalmente.
-   Quantidade inicial e conteúdo completo do banco de perguntas.
-   Combinações reais dos gatilhos especiais.
-   Conteúdo final das frases internas.
-   Detalhes de animações e ilustrações.
-   Política de armazenamento e retenção de backups automáticos locais.
-   Hospedagem estática gratuita escolhida.
-   Biblioteca final de gráficos.
-   Estratégia de atualização e migração de versões.

Esses pontos devem ser definidos com critério, sem reabrir decisões
funcionais já aprovadas.

------------------------------------------------------------------------

# PARTE XVI --- ORIENTAÇÕES PARA QUALQUER IA OU DESENVOLVEDOR QUE ASSUMA O PROJETO

## 87. Instruções obrigatórias

1.  Leia este documento inteiro antes de propor alterações.
2.  Não reabra decisões aprovadas sem apontar um problema concreto.
3.  Não invente funcionalidades adicionais.
4.  Não comece a codificar antes de apresentar a arquitetura e o plano
    de execução.
5.  Mantenha regras de negócio separadas da interface.
6.  Teste pontuação e limites com casos de borda.
7.  Não individualize o casal.
8.  Não revele gatilhos ou perguntas futuras.
9.  Não permita que registros de tentação alterem pontuação
    automaticamente.
10. Não permita excluir tentações pela interface.
11. Não permita alterar julgamentos concluídos pelo fluxo normal.
12. Preserve dados em atualizações.
13. Faça backup antes de restauração.
14. Seja transparente sobre limites de PWA e armazenamento local.
15. Priorize simplicidade, confiabilidade e baixo custo.

## 88. Primeira tarefa recomendada para a equipe de desenvolvimento

Antes de escrever funcionalidades, produzir três artefatos técnicos:

1.  **Arquitetura técnica detalhada:** módulos, dependências e fluxo de
    dados.
2.  **Esquema definitivo do IndexedDB:** stores, chaves, índices,
    relacionamentos e migrações.
3.  **Plano de implementação por etapas:** tarefas pequenas,
    dependências e testes de cada etapa.

Após validar esses três artefatos, iniciar a Fase 1.

------------------------------------------------------------------------

# FIM DO DOCUMENTO MESTRE

Este arquivo é a referência central do projeto MERECEMOS?. Deve ser
atualizado sempre que uma decisão funcional for formalmente alterada ou
uma escolha técnica relevante for aprovada.
