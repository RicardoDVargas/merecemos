# MERECEMOS? — Arquitetura técnica, esquema de dados e plano

## 1. Visão geral
PWA estática, sem backend, sem build e sem dependências em produção: HTML + CSS + JavaScript (módulos ES nativos).
Os dados ficam no IndexedDB; o service worker guarda os arquivos do app para uso offline.

```
Interface (src/pages, src/ui)          renderiza telas, recebe toques — sem regra de pontuação
        │
Serviços de aplicação (src/services)   coordenam fluxos e transações (iniciar julgamento, registrar tentação...)
        │
Domínio (src/domain)                   regras PURAS e testáveis: pontuação, veredito, gatilhos, seleção,
        │                              redundância, frases, estatísticas, validação de backup
Persistência (src/services/database)   IndexedDB com migrações versionadas
Dados do sistema (src/data)            banco de perguntas, gatilhos secretos, frases internas, categorias
PWA (service-worker.js, manifest)      instalação e funcionamento offline
```

## 2. Módulos
| Arquivo | Responsabilidade |
|---|---|
| `domain/judgment/scoring.js` | Favorável/desfavorável pela **polaridade** da pergunta; pontos em inteiros |
| `domain/judgment/verdict.js` | Faixas da 1ª rodada, gatilhos, resultado final da 2ª |
| `domain/judgment/triggers.js` | Gatilhos: cada condição exige uma resposta desfavorável distinta |
| `domain/judgment/immutability.js` | Status e bloqueios |
| `domain/questions/question-selector.js` | 7 perguntas: ≥5 categorias, ≤2 por categoria, 1 por assunto, ≥4 tipos (≤2 por tipo), 1–3 positivas, ≤2 sobre ontem, sem repetir os últimos 3 dias |
| `domain/questions/second-round-selector.js` | 3–5 complementares, contextualizadas, tamanho que permite absolvição |
| `domain/questions/redundancy.js` | Chaves `ocorrência@data` contra dupla penalização |
| `domain/phrases/phrase-selector.js` | Frase por resultado, janela anti-repetição, alterna sistema/casal |
| `domain/statistics/aggregations.js` | Todos os indicadores, calculados na hora |
| `domain/temptations/temptation-rules.js` | Validação e diferenças para auditoria |
| `domain/backup/backup-format.js` | Formato, contagens e validação de backup |
| `domain/rules/rules.js` | Regras padrão, vigência por data, validação |
| `services/*-service.js` | Julgamento, tentações, frases, configurações, backup |
| `services/lifecycle.js` | Virada do dia e backup semanal ao abrir/voltar ao app |

## 3. Esquema IndexedDB (banco `merecemos`, versão 1)
| Store | Chave | Índices | Conteúdo |
|---|---|---|---|
| `judgments` | `id` | `localDate` (**único**) | julgamento com rodadas, snapshots das perguntas, respostas, pontos (internos), veredito, frase, nota |
| `temptations` | `id` | `localDate`, `occurredAt` | uma ocorrência por registro; sem campo de pessoa |
| `temptation_audit` | `id` | `temptationId` | campo, valor anterior, valor novo, quando |
| `custom_phrases` | `id` | — | texto, categoria (`condemnation`/`release`/`any`) |
| `rules_versions` | `version` | — | regras + `effectiveDate`; julgamento guarda `rulesVersion` |
| `settings` | `id`=`app` | — | datas de backup, dica de instalação, versão do esquema |
| `backups` | `id` | `createdAt` | cópias locais (automática / pré-restauração) com metadados |

Julgamento (resumo):
```js
{ id, localDate, weekday, timeZone, startedAt, completedAt,
  status: 'in_progress'|'observation'|'completed'|'expired',
  firstRoundVerdict, finalVerdict, firstRoundScore, finalScore,   // scores: uso interno
  triggerIds, triggerNames, questionBankVersion, rulesVersion,
  rounds: [{ round, presentedAt, finalizedAt, score,
             questions: [{questionId, text, category, polarity, period, occurrences}],  // snapshot
             draft: {questionId: 'yes'|'no'},                       // só enquanto aberta
             answers: [{questionId, questionTextSnapshot, category, polarity, period,
                        answer, isFavorable, pointsAwarded, answeredAt}] }],
  phrase: {id, text, source}, postVerdictNote, createdAt, updatedAt }
```
*Desvio consciente do documento:* `judgment_answers` não é um store separado — as respostas ficam dentro do julgamento,
o que torna a gravação atômica e o bloqueio trivial. `backup_metadata` e o conteúdo do backup ficam no mesmo registro de `backups`.

**Migrações:** `MIGRATIONS[n]` em `database.js`. Nunca editar uma migração publicada; adicionar `n+1` e subir `DB_VERSION`.

## 4. Fluxo do julgamento
```
startToday ──► in_progress ──finalizeRound1──► gatilho? ─sim─► completed (NÃO MERECEM)
                  │ (respostas provisórias gravadas)  │não
                  │                                   ├─ ≤0  ► completed (LIBERADOS)
                  │                                   ├─ ≥2  ► completed (NÃO MERECEM)
                  │                                   └─ entre ► observation ──finalizeRound2──► completed
virada do dia com in_progress/observation ─────────────────────────────────────────────► expired
```

## 5. Testes
- `npm test` — 87 testes unitários/integração (Node + fake-indexeddb): pontuação, limites, gatilhos, seleção (500 sorteios), fluxo completo, virada do dia, tentações/auditoria, estatísticas, frases, backup/restauração, cache offline.
- `node tests/e2e/smoke.mjs <url> [pasta]` — navegador real (perfil iPhone): todas as telas, backup, restauração, meia-noite, condenação, offline.

## 6. Plano — situação
| Fase | Situação |
|---|---|
| 0 Preparação | ✔ análise, decisões técnicas (`ANALISE_E_CORRECOES.md`) |
| 1 Fundação | ✔ estrutura, IndexedDB, PWA, navegação |
| 2 Motor do julgamento | ✔ testado por unidade |
| 3 Tentações | ✔ com auditoria, sem exclusão |
| 4 Histórico e estatísticas | ✔ calendário, indicadores, filtros |
| 5 Frases e configurações | ✔ regras com vigência no dia seguinte, exclusão com confirmação dupla |
| 6 Backup | ✔ exportar, validar, restaurar, semanal automático |
| 7 Acabamento | ✔ testado em Chromium (perfil iPhone). **Pendente: teste em aparelhos reais iOS e Android** |
| 8 Publicação | **Pendente: escolher hospedagem e publicar** (ver README) |
