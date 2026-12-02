# MERECEMOS? — Análise do Documento Mestre, falhas encontradas e correções

Análise ponta a ponta do Documento Mestre v2.0, feita antes e durante a implementação.
Cada falha abaixo foi **corrigida no código** e está **coberta por teste automatizado**.
Nenhuma decisão aprovada foi reaberta: as correções ficam dentro do que já foi decidido.

## 1. Falhas críticas (o app não cumpriria o próprio documento)

### F1 — A 2ª rodada com 3 perguntas NUNCA consegue absolver
Com as regras aprovadas (7 perguntas, favorável −0,50, desfavorável +1), as pontuações possíveis da 1ª rodada são
−3,50 · −2,00 · −0,50 · **+1,00** · +2,50 · … — ou seja, **OBSERVAÇÃO só acontece com exatamente 3 respostas desfavoráveis (+1,00)**.
Na 2ª rodada a favorável vale −0,25. Com 3 perguntas, o melhor total possível é 1,00 − 0,75 = **+0,25 → NÃO MERECEM sempre**.
Isso contradiz “a segunda rodada pode absolver” (seções 22 e 85).

**Correção:** o seletor calcula o número mínimo de perguntas que torna a absolvição matematicamente possível
(`ceil(pontuação ÷ 0,25)` = 4) e sorteia entre esse mínimo e 5. Continua dentro de “3 a 5” e não revela a quantidade antes.
Se as regras forem alteradas, o cálculo se adapta; a tela de alteração de regras avisa quando a combinação impede absolvição.
*Teste:* `question-selector.test.js` → “tamanho da 2ª rodada sempre permite absolvição”.

### F2 — Recarregar o app sorteava novas perguntas
O documento não dizia que as perguntas sorteadas ficam gravadas. Sem isso, bastaria fechar e abrir o app para “trocar” perguntas difíceis.
**Correção:** perguntas e respostas provisórias são gravadas ao iniciar; recarregar retoma exatamente o mesmo julgamento.

### F3 — Excluir o julgamento de hoje permitiria refazê-lo
“Excluir julgamentos” (seção 43) + “um julgamento por dia” (seção 19) se contradizem para o dia atual.
**Correção:** só julgamentos de **dias anteriores** podem ser excluídos; “excluir todo o histórico” mantém o de hoje (a tela explica).

### F4 — Dupla penalização entre dias
Ontem: “O casal consumiu refrigerante hoje?”. Hoje: “O casal consumiu refrigerante ontem?” → a **mesma ocorrência** punida duas vezes,
violando a seção 29.
**Correção:** cada pergunta declara as *ocorrências* que mede; o controle de redundância compara “ocorrência@data absoluta”, inclusive contra o julgamento de ontem.

### F5 — Julgamento aberto na virada do dia não tinha estado definido
O modelo (`in_progress`, `observation`, `completed`) não dizia o que acontece com um julgamento iniciado e não terminado até meia-noite.
**Correção:** novo status `expired` (“NÃO CONCLUÍDO”): sem veredito, não entra nas proporções, aparece no histórico/calendário com borda tracejada. Não se presume resultado (coerente com a seção 38).

### F6 — Datas em UTC mudariam o dia
`toISOString()` (o caminho “natural” em JavaScript) grava 22h de Brasília como o dia seguinte.
**Correção:** módulo `local-date.js` com datas locais `AAAA-MM-DD`, horários ISO com fuso (`2026-12-02T21:30:00-03:00`) e nome do fuso.

## 2. Falhas importantes

| # | Problema | Correção |
|---|----------|----------|
| F7 | Pontuação em decimais (0,1+0,2≠0,3) | Inteiros escalados (100 = 1 ponto), como a seção 57 recomendava |
| F8 | “Frases de OBSERVAÇÃO” não existiam, mas a tela de resultado exige frase | Frases internas para OBSERVAÇÃO; frases do casal só em resultados finais (categorias aprovadas) |
| F9 | Perguntas positivas mal formuladas punem quem não teve a situação (ex.: “O casal resistiu a um pedido?” — se não houve vontade, NÃO pune) | Banco revisado: perguntas positivas valem para qualquer dia; perguntas de contexto da 2ª rodada só aparecem se o comportamento foi admitido (`requires`) |
| F10 | “Conversão vontade→pedido” sem definição (registros não são vinculados) | Indicadores agregados com denominadores explícitos na tela, sem afirmar vínculo um a um (seção 62) |
| F11 | iPhone: o Safari apaga dados de sites não usados por 7 dias | Aviso para instalar na tela inicial (apps instalados ficam isentos) + `navigator.storage.persist()` |
| F12 | Na 1ª instalação o service worker recarregava a página sozinho (encontrado no teste E2E) | Recarrega apenas quando o casal aceita uma atualização |
| F13 | Exclusão/edição sem proteção contra digitação errada | Confirmação dupla com palavra digitada (EXCLUIR / RESTAURAR) |
| F14 | Data futura em tentações | Bloqueada na interface |
| F15 | Banco pequeno demais + “sem repetir ontem” poderia travar | Fallback controlado: relaxa só a regra de repetição; se ainda faltar, erro de configuração (nunca duplicadas) |

## 3. Pontos “a definir tecnicamente” (seção 86) — como foram fechados

| Ponto | Decisão técnica adotada |
|-------|-------------------------|
| Modelo/índices IndexedDB | Ver `ARQUITETURA.md` §3. Respostas embutidas no julgamento (gravação atômica, imutável) |
| Associação vontade × realização | Agregada: realizações÷vontades, resistências÷vontades, resistências÷(realizações+resistências) |
| Janela de repetição de frases | Não repetir as últimas 5 (ou menos, se houver poucas elegíveis); alterna sistema/casal |
| Banco de perguntas | 51 perguntas na 1ª rodada (8 categorias), 36 complementares |
| Gatilhos | 3 combinações secretas em `src/data/questions/triggers.js` + Caos doméstico como parâmetro público (`chaosMin`) |
| Frases internas | 16 de condenação, 12 de liberação, 5 de observação |
| Animações/ilustrações | Contagem 3-2-1, pixel art (caveira, coração, olho), tela “GAME OVER” com tremor; respeita “reduzir movimento” |
| Retenção de backups locais | 4 automáticos + 5 pré-restauração |
| “Backup manual antigo” | Mais de 14 dias (ou nunca, havendo dados) |
| Biblioteca de gráficos | Nenhuma: barras em HTML/CSS (zero dependências, offline) |
| Hospedagem | Qualquer estática HTTPS (GitHub Pages recomendado) — ver README |
| Atualização/migração | `CACHE_VERSION` no service worker + migrações numeradas no IndexedDB |
| Regras editáveis | Valores de pontuação e limites; nº de perguntas e limites de categoria fixos (decisões aprovadas) |
| Perguntas sobre ontem | Máximo de 2 perguntas sobre ontem por rodada (foco em hoje) |

## 4. Decisões que tomei e que o casal pode querer mudar

1. **Fugir da 2ª rodada até a meia-noite** → julgamento fica “NÃO CONCLUÍDO” (sem condenação). Alternativa: condenar automaticamente.
2. ~~Gatilho “Caos doméstico” por briga + gatos~~ → **decidido pelo casal (v1.2):** virou o parâmetro de regra `chaosMin`. Se os pontos desfavoráveis da 1ª rodada somarem 5 ou mais, condenação automática com o selo “Caos doméstico”. Editável em “Alterar regras”; é público (não é combinação secreta).
3. **Decisão pós-veredito** pode ser escrita/alterada só no mesmo dia.
4. **Restaurar um backup antigo** pode remover o julgamento de hoje e permitir refazê-lo (limitação aceita: restaurar é operação administrativa com confirmação dupla).

## 5. Limites honestos de PWA
- Precisa de HTTPS para instalar/funcionar offline (exceto `localhost`).
- Os dados vivem no navegador do aparelho: desinstalar o app ou limpar dados do site apaga tudo. **Exportar backup é a única proteção real.**
- Backup automático fica dentro do próprio navegador — protege contra erros, não contra perda do celular.
- No iPhone, use sempre o ícone instalado (Safari comum e app instalado têm armazenamentos separados).

## 6. Revisão aprofundada v1.1 (após primeiro uso real)
Duas rodadas de code review encontraram e corrigiram:

| Problema | Correção |
|---|---|
| Toques rápidos em perguntas diferentes podiam **perder respostas** (gravações paralelas se sobrescreviam) | Todas as alterações de julgamento passam por uma fila única |
| Resposta gravada exatamente na meia-noite podia “ressuscitar” o julgamento de ontem | Expiração e exclusão também entram na fila |
| Corrigir só o tipo/categoria de uma tentação gerava falsa alteração de horário na auditoria | A data só é enviada se foi mudada |
| Campo de regra vazio virava 0 silenciosamente | Campo vazio/inválido é erro |
| Frases de OBSERVAÇÃO podiam repetir; após OBSERVAÇÃO a frase final era sempre do casal | Históricos de frases separados por tipo |
| 2ª rodada perguntava sobre “hoje” por causa de algo admitido para “ontem” | Contexto só pelo que aconteceu hoje |
| Backup com registros nulos ou rodadas corrompidas travava ou passava na validação | Validação profunda + mensagem amigável |
| Nome do arquivo de backup usava horário UTC | Horário local |
| Safari antigo lia data/hora do formulário em UTC | Leitura manual como horário local |
| Diálogos podiam passar da tela no iOS < 15.4 | Alternativa a `dvh` |
| Falha na verificação do dia deixava a tela em branco ou nunca detectava a virada | Tratamento de erro e nova tentativa |
| Avisos ficavam presos na tela ao trocar de página | Somem ao navegar |

Visual: fonte arcade reservada ao logo e ao veredito; sem linhas de varredura; brilhos neon só nos detalhes; botões e cartões planos; textos sem CAIXA ALTA.

## 7. v1.3 — régua mais rígida, CAOS DOMÉSTICO e variedade (decisão do casal)
**Motivo:** no uso real, 2 erros em 7 liberavam o casal e as perguntas giravam em torno dos mesmos assuntos.

**Régua da 1ª rodada** (erro = resposta que pesa contra):

| Erros | Pontuação | Resultado |
|---|---|---|
| 0–1 | −3,50 / −2,00 | LIBERADOS |
| 2 | −0,50 | OBSERVAÇÃO → 2ª rodada (tudo favorável absolve; qualquer erro condena) |
| 3–4 | +1,00 / +2,50 | NÃO MERECEM |
| 5+ | pontos desfavoráveis ≥ 5 | **CAOS DOMÉSTICO** (4º veredito, conta como condenação) |

Valores: `releaseMax −1,00`, `condemnMin +1,00`, 2ª rodada `releaseMax −1,00`, `chaosMin 5`. Pontos por resposta (−0,50/+1 e −0,25/+1) não mudaram.
Aparelhos já instalados recebem a régua nova automaticamente para julgamentos que ainda não começaram; regras personalizadas e mudanças agendadas são preservadas. Dias de Caos da v1.2 foram convertidos para o novo veredito.

**Variedade:** banco da 1ª rodada passou de 51 para 82 perguntas, com tipos novos (frequência, contexto, gasto, planejamento, hábito, convivência).
Cada rodada agora tem: ≥5 categorias (≤2 por categoria), 1 pergunta por assunto, ≥4 tipos (≤2 por tipo), 1 a 3 perguntas “positivas”, ≤2 sobre ontem e nenhuma repetição dos últimos 3 julgamentos.
Simulação de 60 dias: média de 7 categorias e 5,6 tipos por rodada.
Pares de perguntas que mediam a mesma coisa (ex.: “adoçou o café?” × “ficou só no café sem açúcar?”) receberam chaves de ocorrência comuns para nunca contarem como dois erros.

## 8. v1.4 — Reset e testes (pedido do casal)
Configurações → **Reset e testes**, com confirmação dupla (digitar RESETAR):
- **Refazer o julgamento de hoje:** apaga só o julgamento do dia (exceção consciente à regra “um por dia”, para testes).
- **Reset geral:** apaga julgamentos (inclusive hoje), tentações, auditoria, frases e regras personalizadas; recria as regras padrão.

As duas guardam antes uma cópia local “Antes do reset” (as 5 últimas ficam em Backups), que pode ser restaurada para desfazer.
Exceção consciente à regra de não excluir tentações pela interface: só o reset geral apaga, e sempre com cópia prévia.

## 9. v1.5 — banco de perguntas reescrito (pedido do casal)
Perguntas curtas, de casal jovem e fitness, pensadas para o momento em que bate a vontade de pedir lanche.
- 1ª rodada: 77 perguntas (média de 40 caracteres, antes 51; maior 62, antes 90).
- Temas novos: treino, passos, cardio, proteína, água, sono, ressaca/rolê, iFood, cupom, açaí, série, celular, tempo juntos, gatos.
- Perguntas sem sentido ou burocráticas removidas (ex.: “fritou comida em casa?”).
- 2ª rodada: 36 perguntas no mesmo tom, todas com “O casal” como sujeito.
- Regras de variedade e de não punir a mesma coisa duas vezes mantidas.

## 10. v1.6 — menos comida, mais vida do casal (pedido do casal)
Causa: 6 das 8 categorias eram de comida, então a rodada saía quase toda sobre comida.
- Novas categorias: **Gatos** (separada de Convivência) e **Rotina e trabalho**; Convivência passa a se chamar **Relação**; Disciplina aparece como **Treino**.
- Composição de cada rodada: **no máximo 3 de comida** e **1 de cada área da vida** (treino, gatos, rotina e trabalho, relação).
- Banco da 1ª rodada: 101 perguntas (56 de comida, 45 de vida). 2ª rodada: 44, com complementares de gatos e rotina.
- Simulação: média de 2,5 perguntas de comida por rodada; todas as perguntas de vida aparecem em 30 dias, e as de comida giram em cerca de 60 dias.
