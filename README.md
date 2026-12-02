# MERECEMOS?

O árbitro diário do casal. Julgamento com perguntas SIM/NÃO, tentações registradas por ocorrência,
estatísticas e histórico — **offline, privado, sem conta e sem servidor**. PWA instalável em iPhone e Android.

![telas](docs/screenshots/01-inicio.png)

## Rodar localmente
```bash
npm install          # só para os testes (fake-indexeddb)
npm start            # http://localhost:8080
npm test             # testes unitários e de integração
node tests/e2e/smoke.mjs http://localhost:8080/   # teste no navegador (requer Playwright)
```
Não há etapa de build: os arquivos do repositório são o app.

## Publicar (hospedagem estática HTTPS gratuita)
Qualquer uma serve; publique a pasta raiz inteira (sem `node_modules`, `tests`, `docs`).
- **GitHub Pages:** Settings → Pages → Deploy from branch → `main` / raiz. Link: `https://<usuario>.github.io/<repo>/`.
- **Netlify / Cloudflare Pages:** arrastar a pasta ou conectar o repositório; comando de build vazio, diretório `/`.

Os caminhos são relativos, então funciona em subpasta.

## Instalar no celular
- **iPhone (Safari):** abrir o link → Compartilhar → *Adicionar à Tela de Início*. Usar sempre pelo ícone.
- **Android (Chrome):** abrir o link → menu ⋮ → *Instalar app*.

Depois do primeiro carregamento funciona sem internet.

## Publicar uma nova versão
1. Altere o código.
2. Suba a versão em `src/version.js` **e** `CACHE_VERSION` em `service-worker.js` (o teste `pwa.test.js` confere).
3. Se criou arquivo novo em `src/` ou `assets/`, inclua em `ASSETS` no `service-worker.js` (o teste acusa se faltar).
4. `npm test` e publique. O app mostra “Nova versão disponível — Atualizar”. Os dados não são apagados.
5. Mudança de estrutura de dados: adicione uma migração em `src/services/database/database.js`.

## Backup — importante
Os dados vivem só no aparelho. **Exporte backups** (Configurações → Backups) para Arquivos/iCloud/Google Drive.
O backup semanal automático fica dentro do navegador e não protege contra perda do celular.

## Documentação
- `docs/DOCUMENTO_MESTRE_v2.0.md` — requisitos originais
- `docs/ANALISE_E_CORRECOES.md` — falhas encontradas no documento e como foram corrigidas
- `docs/ARQUITETURA.md` — módulos, esquema IndexedDB, fluxos, testes, situação do plano

Editar perguntas: `src/data/questions/` (suba `QUESTION_BANK_VERSION`). Gatilhos secretos: `src/data/questions/triggers.js`.
Frases internas: `src/data/phrases/system-phrases.js`.
