import { h, clear, fill } from '../ui/dom.js';
import { confirmDialog, doubleConfirm, openDialog } from '../ui/dialog.js';
import { PHRASE_CATEGORIES } from '../data/categories.js';
import { MAX_PHRASE_LENGTH } from '../services/phrase-service.js';
import { formatPoints, toUnits, validateRules, verdictByErrors, DEFAULT_RULES } from '../domain/rules/rules.js';
import { formatDateBR } from '../services/date/local-date.js';
import { auditList } from './temptations.js';
import { tCatLabel, tTypeLabel, verdictLabel } from '../ui/labels.js';
import { APP_VERSION } from '../version.js';
import { QUESTION_BANK_VERSION } from '../data/questions/first-round.js';

const item = (href, icon, title, sub) => h('li', null, h('a', { class: 'list-item', href },
  h('span', { style: { fontSize: '22px' } }, icon), h('span', { class: 'grow' }, h('b', null, title), h('div', { class: 'muted small' }, sub)), h('span', { class: 'chev' }, '›')));

export async function render() {
  return h('div', null,
    
    h('div', { class: 'card', style: { padding: '4px 12px' } }, h('ul', { class: 'list' },
      item('#/config/frases', '💬', 'Frases do casal', 'Adicionar, editar e excluir frases próprias'),
      item('#/config/regras', '📖', 'Regras do julgamento', 'Como o tribunal funciona'),
      item('#/config/regras/editar', '⚖️', 'Alterar regras', 'Valem a partir do dia seguinte'),
      item('#/config/backup', '💾', 'Backups e dados', 'Exportar, importar e backups automáticos'),
      item('#/historico', '📜', 'Histórico de julgamentos', 'Consultar e excluir julgamentos'),
      item('#/tentacoes/auditoria', '🔎', 'Auditoria de tentações', 'Correções feitas em registros'),
      item('#/config/sobre', 'ℹ️', 'Sobre e instalação', `Versão ${APP_VERSION}`),
      item('#/config/reset', '🧪', 'Reset e testes', 'Refazer o julgamento de hoje ou apagar tudo'))));
}

// ---------- Frases ----------
export async function renderPhrases(ctx) {
  const list = await ctx.s.phrases.list();
  const edit = async (p) => {
    const res = await openDialog({ title: p ? 'Editar frase' : 'Nova frase', build: (close) => {
      const ta = h('textarea', { maxlength: MAX_PHRASE_LENGTH, value: p?.text || '', placeholder: 'Ex.: Hoje o cardápio é miojo e arrependimento.', autofocus: true });
      const sel = h('select', { value: p?.category || 'any' }, Object.entries(PHRASE_CATEGORIES).map(([k, c]) => h('option', { value: k }, c.label)));
      return h('div', null,
        h('label', { class: 'field' }, h('span', null, `Frase (até ${MAX_PHRASE_LENGTH} caracteres)`), ta),
        h('label', { class: 'field' }, h('span', null, 'Aparece em'), sel),
        h('p', { class: 'muted small' }, 'Condenação: só em NÃO MERECEM. Liberação: só em LIBERADOS. A frequência é controlada pelo sistema.'),
        h('div', { class: 'actions' }, h('button', { class: 'btn ghost', onclick: () => close(null) }, 'Cancelar'),
          h('button', { class: 'btn primary', onclick: async () => {
            try { p ? await ctx.s.phrases.update(p.id, { text: ta.value, category: sel.value }) : await ctx.s.phrases.create({ text: ta.value, category: sel.value }); close(true); }
            catch (e) { ctx.handleError(e); }
          } }, 'Salvar')));
    } });
    if (res) { ctx.toast('Frase salva.'); ctx.rerender(); }
  };
  const remove = async (p) => {
    if (await confirmDialog({ title: 'Excluir frase?', message: `“${p.text}”`, confirmText: 'Excluir', danger: true })) {
      await ctx.s.phrases.remove(p.id); ctx.toast('Frase excluída.'); ctx.rerender();
    }
  };
  return h('div', null,
    
    h('p', { class: 'muted small' }, 'As frases do sistema não aparecem aqui. O tribunal mistura as frases do casal com as internas e evita repetições.'),
    h('button', { class: 'btn primary block', onclick: () => edit(null), style: { marginBottom: '14px' } }, '+ Nova frase'),
    list.length ? h('div', { class: 'card', style: { padding: '4px 12px' } }, h('ul', { class: 'list' }, list.map((p) => h('li', null,
      h('div', { class: 'list-item' },
        h('span', { class: 'grow' }, h('div', null, p.text), h('div', { class: 'muted small' }, PHRASE_CATEGORIES[p.category].label)),
        h('button', { class: 'icon-btn', 'aria-label': 'Editar', onclick: () => edit(p) }, '✎'),
        h('button', { class: 'icon-btn', 'aria-label': 'Excluir', onclick: () => remove(p) }, '🗑')))))) : h('div', { class: 'empty' }, h('span', { class: 'big' }, '💬'), 'Nenhuma frase própria ainda.'));
}

// ---------- Regras (explicação) ----------
export async function renderRulesInfo(ctx) {
  const { active, pending } = await ctx.s.settings.rulesStatus();
  const f = active.firstRound;
  const s = active.secondRound;
  return h('div', null,
    
    pending ? h('div', { class: 'notice' }, `Há uma alteração de regras agendada para ${formatDateBR(pending.effectiveDate)}.`) : null,
    h('div', { class: 'card stack' },
      h('h3', null, '1. Um julgamento por dia'),
      h('p', null, 'O casal é julgado como unidade, uma vez por dia. Depois de concluído, o julgamento não pode ser refeito. Um novo ciclo começa à meia-noite (horário do aparelho). Se o dia virar com um julgamento aberto, ele é encerrado sem veredito.'),
      h('h3', null, '2. Primeira rodada'),
      h('p', null, `${f.questionCount} perguntas de SIM ou NÃO, todas na mesma tela. Cada pergunta tem um lado bom e um lado ruim: às vezes o SIM pesa contra, às vezes é o NÃO. Resposta favorável vale ${formatPoints(f.favorable)}; desfavorável vale ${formatPoints(f.unfavorable)}. A pontuação fica oculta até finalizar.`),
      h('p', null, 'Cada rodada mistura até 3 perguntas sobre comida e 4 sobre a vida do casal: treino, gatos, rotina e trabalho, e relação. Perguntas dos últimos 3 dias não se repetem.'),
      h('p', { class: 'muted small' }, '“Erro” é uma resposta que pesa contra o casal. A régua atual:'),
      errorScale(active),
      h('h3', null, '3. Gatilhos especiais'),
      h('p', null, 'Certas combinações de respostas na primeira rodada condenam automaticamente e encerram o julgamento. Elas só punem, nunca absolvem. Quais são? Segredo do tribunal.'),
      h('p', null, h('b', null, 'Caos doméstico: '), `se as respostas desfavoráveis da primeira rodada somarem ${formatPoints(f.chaosMin).replace('+', '')} pontos ou mais, o veredito é CAOS DOMÉSTICO — erros demais em um só dia. Conta como condenação.`),
      h('h3', null, '4. Segunda rodada (só em OBSERVAÇÃO)'),
      h('p', null, `Algumas perguntas complementares (entre ${s.minQuestions} e ${s.maxQuestions}) sobre intenção, circunstância, disciplina, reincidência e responsabilidade. Favorável vale ${formatPoints(s.favorable)}; desfavorável, ${formatPoints(s.unfavorable)}. Somando com a primeira rodada: total até ${formatPoints(s.releaseMax)} libera; acima disso, condena. Sem gatilhos aqui.`),
      h('h3', null, '5. Bloqueio'),
      h('p', null, 'Ao finalizar cada rodada as respostas ficam bloqueadas. Só a decisão pós-veredito (texto opcional) pode ser registrada no mesmo dia — ela não muda nada no resultado.'),
      h('h3', null, '6. Tentações'),
      h('p', null, 'Vontades, realizações e resistências são registros à parte e não alteram o julgamento.')),
    h('a', { class: 'btn block', href: '#/config/regras/editar' }, '⚖️ Alterar regras'));
}

/** Tabela "erros → resultado" agrupando faixas (ex.: 0–1 erro: LIBERADOS). */
export function errorScale(rules) {
  const rows = verdictByErrors(rules);
  const groups = [];
  for (const r of rows) {
    const last = groups[groups.length - 1];
    if (last && last.verdict === r.verdict) last.to = r.errors; else groups.push({ verdict: r.verdict, from: r.errors, to: r.errors });
  }
  const range = (g) => {
    const plural = g.from === 1 && g.to === 1 ? 'erro' : (g.from === 0 && g.to === 1 ? 'erro' : 'erros');
    if (g.to === rules.firstRound.questionCount && g.from !== g.to) return `${g.from}+ erros`;
    return g.from === g.to ? `${g.from} ${plural}` : `${g.from}–${g.to} ${plural}`;
  };
  return h('ul', { class: 'list', style: { margin: '4px 0 12px' } }, groups.map((g) => h('li', { class: 'spread', style: { padding: '8px 0' } },
    h('span', null, range(g)), h('span', { class: `badge ${g.verdict}` }, verdictLabel(g.verdict)))));
}

// ---------- Regras (edição) ----------
export async function renderRulesEdit(ctx) {
  const { active, pending } = await ctx.s.settings.rulesStatus();
  const base = pending || active;
  const fields = [
    ['firstRound', 'favorable', '1ª rodada · resposta favorável'],
    ['firstRound', 'unfavorable', '1ª rodada · resposta desfavorável'],
    ['firstRound', 'releaseMax', 'LIBERADOS até (inclusive)'],
    ['firstRound', 'condemnMin', 'NÃO MERECEM a partir de'],
    ['firstRound', 'chaosMin', 'Caos doméstico: pontos desfavoráveis a partir de'],
    ['secondRound', 'favorable', '2ª rodada · resposta favorável'],
    ['secondRound', 'unfavorable', '2ª rodada · resposta desfavorável'],
    ['secondRound', 'releaseMax', '2ª rodada · LIBERADOS se o total ficar até'],
  ];
  const inputs = {};
  const msgs = h('div');
  const invalid = [];
  const proposal = () => {
    const p = structuredClone({ firstRound: base.firstRound, secondRound: base.secondRound });
    invalid.length = 0;
    for (const [r, k, label] of fields) {
      const inp = inputs[`${r}.${k}`];
      const n = Number(String(inp.value).trim().replace(',', '.'));
      if (inp.value === '' || inp.validity?.badInput || !Number.isFinite(n)) invalid.push(`${label}: informe um número.`);
      else p[r][k] = toUnits(n);
    }
    return p;
  };
  const check = () => {
    const p = proposal();
    if (invalid.length) { fill(msgs, ...invalid.map((e) => h('div', { class: 'notice danger' }, e))); return { p, errors: invalid }; }
    const { errors, warnings } = validateRules({ ...DEFAULT_RULES, ...p, firstRound: { ...DEFAULT_RULES.firstRound, ...p.firstRound }, secondRound: { ...DEFAULT_RULES.secondRound, ...p.secondRound } });
    const merged = { ...DEFAULT_RULES, firstRound: { ...DEFAULT_RULES.firstRound, ...p.firstRound }, secondRound: { ...DEFAULT_RULES.secondRound, ...p.secondRound } };
    fill(msgs, ...errors.map((e) => h('div', { class: 'notice danger' }, e)), ...warnings.map((w) => h('div', { class: 'notice' }, w)),
      errors.length ? null : [h('p', { class: 'muted small', style: { marginTop: '8px' } }, 'Como fica a régua da 1ª rodada:'), errorScale(merged)]);
    return { p, errors };
  };
  const save = async () => {
    const { p, errors } = check();
    if (errors.length) return;
    const ok = await confirmDialog({ title: 'Salvar novas regras?', message: ['As novas regras entram em vigor no PRÓXIMO dia.', 'Julgamentos já feitos não são recalculados e mantêm as regras com que foram julgados.'], confirmText: 'Salvar' });
    if (!ok) return;
    try {
      const rec = await ctx.s.settings.scheduleRules({ ...DEFAULT_RULES, ...p });
      ctx.toast(rec ? `Regras agendadas para ${formatDateBR(rec.effectiveDate)}.` : 'Sem mudanças em relação às regras atuais.');
      ctx.navigate('/config/regras');
    } catch (e) { ctx.handleError(e); }
  };
  const root = h('div', null,
    
    h('div', { class: 'notice info' }, 'Mudanças valem a partir de amanhã. Use múltiplos de 0,25 (ex.: -0.5 ou 1.25). O número de perguntas e os limites de categoria são fixos.'),
    pending ? h('div', { class: 'notice' }, `Já existe uma alteração agendada para ${formatDateBR(pending.effectiveDate)}. Salvar substitui essa alteração. `,
      h('button', { class: 'link-btn', onclick: async () => { await ctx.s.settings.cancelPendingRules(); ctx.toast('Alteração cancelada.'); ctx.rerender(); } }, 'Cancelar agendamento')) : null,
    h('div', { class: 'card' }, fields.map(([r, k, label]) => {
      const inp = h('input', { type: 'number', step: '0.25', inputmode: 'decimal', value: String(base[r][k] / 100), oninput: check });
      inputs[`${r}.${k}`] = inp;
      return h('label', { class: 'field' }, h('span', null, label), inp);
    }), msgs),
    h('div', { class: 'grid-2' },
      h('button', { class: 'btn', onclick: () => { for (const [r, k] of fields) inputs[`${r}.${k}`].value = String(DEFAULT_RULES[r][k] / 100); check(); } }, 'Valores originais'),
      h('button', { class: 'btn primary', onclick: save }, 'Salvar')));
  check(); // mostra a régua atual logo ao abrir
  return root;
}

// ---------- Auditoria de tentações ----------
export async function renderAudit(ctx) {
  const [rows, all] = await Promise.all([ctx.s.temptations.auditAll(), ctx.s.temptations.list()]);
  const byId = Object.fromEntries(all.map((t) => [t.id, t]));
  return h('div', null,
    
    h('p', { class: 'muted small' }, 'Toda correção de registro fica guardada aqui: valor anterior, valor novo, data e hora. Não identifica quem fez.'),
    rows.length ? h('div', { class: 'card' }, rows.map((a) => h('div', { class: 'qa' },
      h('div', { class: 'muted small' }, byId[a.temptationId] ? `${tTypeLabel(byId[a.temptationId].type)} · ${tCatLabel(byId[a.temptationId].category)}` : 'Registro'),
      auditList([a])))) : h('div', { class: 'empty' }, h('span', { class: 'big' }, '🔎'), 'Nenhuma correção registrada.'));
}

// ---------- Sobre ----------
export async function renderAbout(ctx) {
  const { active } = await ctx.s.settings.rulesStatus();
  let persisted = null;
  try { persisted = await navigator.storage?.persisted?.(); } catch { /* indisponível */ }
  return h('div', null,
    h('div', { class: 'hero' }, h('div', { class: 'logo' }, 'MERECEMOS', h('span', { class: 'q' }, '?'))),
    h('div', { class: 'card' },
      h('dl', { class: 'detail-grid' },
        h('dt', null, 'Versão do app'), h('dd', null, APP_VERSION),
        h('dt', null, 'Regras vigentes'), h('dd', null, `v${active.version}`),
        h('dt', null, 'Banco de perguntas'), h('dd', null, `v${QUESTION_BANK_VERSION}`),
        h('dt', null, 'Armazenamento'), h('dd', null, persisted === true ? 'Persistente ✔' : persisted === false ? 'Pode ser limpo pelo navegador' : 'Desconhecido'))),
    h('div', { class: 'card' },
      h('h2', null, 'Instalação'),
      h('p', null, h('b', null, 'iPhone (Safari): '), 'Compartilhar ⇧ → “Adicionar à Tela de Início”. Use sempre pelo ícone instalado: no iPhone, dados de sites não instalados podem ser apagados após alguns dias sem uso.'),
      h('p', null, h('b', null, 'Android (Chrome): '), 'menu ⋮ → “Instalar app”.'),
      h('p', { class: 'muted small' }, 'Depois do primeiro carregamento o app funciona sem internet. Atualizações chegam quando houver conexão e não apagam dados.')),
    h('div', { class: 'card' },
      h('h2', null, 'Privacidade'),
      h('p', null, 'Sem conta, sem servidor, sem sincronização e sem rastreamento. Tudo fica neste aparelho. Ninguém é identificado individualmente: o casal é sempre uma unidade.'),
      h('p', { class: 'muted small' }, 'Este app é um jogo de autocontrole. Não é ferramenta de saúde, diagnóstico ou orientação nutricional.')));
}

// ---------- Reset e testes ----------
export async function renderReset(ctx) {
  const { judgments, backups } = ctx.s;
  const today = await judgments.getByDate(judgments.today());
  const redoToday = async () => {
    const ok = await doubleConfirm({
      title: 'Refazer o julgamento de hoje?',
      message: ['O julgamento de hoje será apagado e vocês poderão responder de novo.', 'Tentações, histórico e frases continuam como estão.'],
      word: 'RESETAR',
    });
    if (!ok) return;
    try {
      await backups.saveLocal('pre_reset');
      await judgments.resetToday();
      ctx.toast('Julgamento de hoje apagado. Podem julgar de novo.');
      ctx.navigate('/');
    } catch (e) { ctx.handleError(e); }
  };
  const resetAll = async () => {
    const ok = await doubleConfirm({
      title: 'Reset geral?',
      message: ['Apaga TUDO: julgamentos (inclusive o de hoje), tentações, auditoria, frases do casal e regras personalizadas.', 'O app volta ao estado de recém-instalado. Uma cópia de segurança fica guardada em Backups.'],
      word: 'RESETAR',
    });
    if (!ok) return;
    try {
      await backups.resetAll();
      ctx.toast('Reset geral concluído. Cópia de segurança guardada em Backups.');
      ctx.navigate('/');
    } catch (e) { ctx.handleError(e); }
  };
  return h('div', null,
    h('div', { class: 'notice info' }, 'Ferramentas para testar o app. Antes de apagar, o app guarda uma cópia de segurança em Configurações → Backups (“Antes do reset”). Para desfazer, restaure essa cópia.'),
    h('div', { class: 'card' },
      h('h3', null, 'Refazer o julgamento de hoje'),
      h('p', { class: 'muted small' }, today ? 'Apaga só o julgamento de hoje. O resto fica como está.' : 'Ainda não há julgamento hoje.'),
      h('button', { class: 'btn block', disabled: !today, onclick: redoToday }, 'Refazer julgamento de hoje')),
    h('div', { class: 'card' },
      h('h3', null, 'Reset geral'),
      h('p', { class: 'muted small' }, 'Apaga todos os dados do casal neste aparelho e recomeça do zero.'),
      h('button', { class: 'btn danger block', onclick: resetAll }, 'Reset geral')));
}
