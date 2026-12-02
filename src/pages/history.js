import { h, clear, fill } from '../ui/dom.js';
import { doubleConfirm } from '../ui/dialog.js';
import { answerLabel, catLabel, dayTitle, statusLabel, statusVerdict, verdictLabel } from '../ui/labels.js';
import { timeOf } from '../services/date/local-date.js';
import { temptationRow } from './temptations.js';

export async function render(ctx) {
  const today = ctx.s.judgments.today();
  const all = await ctx.s.judgments.listAll();
  const selected = new Set();
  let selecting = false;
  const root = h('div');

  const draw = () => {
    const delBtn = h('button', { class: 'btn danger block', disabled: !selected.size, onclick: deleteSelected }, `Excluir selecionados (${selected.size})`);
    fill(root, 
      h('div', { class: 'spread', style: { marginBottom: '10px' } },
        h('span', { class: 'muted small' }, all.length ? `${all.length} julgamento(s)` : ''),
        all.length ? h('button', { class: 'btn small', onclick: () => { selecting = !selecting; selected.clear(); draw(); } }, selecting ? 'Cancelar' : 'Gerenciar') : null),
      !all.length ? h('div', { class: 'empty' }, h('span', { class: 'big' }, '📜'), 'Nenhum julgamento ainda.') : null,
      h('div', { class: 'card', style: { padding: '4px 12px' } }, h('ul', { class: 'list' }, all.map((j) => {
        const isToday = j.localDate === today;
        const content = [
          h('span', { class: 'grow' }, h('b', { style: { textTransform: 'capitalize' } }, dayTitle(j.localDate)),
            h('div', { class: 'muted small' }, `Início ${timeOf(j.startedAt)}${j.completedAt ? ` · fim ${timeOf(j.completedAt)}` : ''}${isToday ? ' · hoje' : ''}`)),
          h('span', { class: `badge ${statusVerdict(j)}` }, statusLabel(j)),
        ];
        if (selecting) {
          const cb = h('input', { type: 'checkbox', class: 'check', disabled: isToday, checked: selected.has(j.id), 'aria-label': `Selecionar ${dayTitle(j.localDate)}`,
            onchange: (e) => { if (e.target.checked) selected.add(j.id); else selected.delete(j.id); draw(); } });
          return h('li', null, h('label', { class: 'list-item' }, cb, ...content));
        }
        return h('li', null, h('a', { class: 'list-item', href: `#/historico/${j.id}` }, ...content, h('span', { class: 'chev' }, '›')));
      }))),
      selecting ? h('div', { class: 'stack' },
        h('p', { class: 'muted small' }, 'O julgamento de hoje não pode ser excluído (isso permitiria refazê-lo). Registros de tentação nunca são excluídos.'),
        delBtn,
        h('button', { class: 'btn ghost block', onclick: deleteAll }, 'Excluir todo o histórico de julgamentos')) : null);
  };

  async function deleteSelected() {
    const ok = await doubleConfirm({ title: `Excluir ${selected.size} julgamento(s)?`, message: ['Os julgamentos excluídos deixam de compor as estatísticas.', 'Só podem ser recuperados restaurando um backup.'] });
    if (!ok) return;
    const n = await ctx.s.judgments.deleteJudgments([...selected]);
    ctx.toast(`${n} julgamento(s) excluído(s).`);
    ctx.rerender();
  }
  async function deleteAll() {
    const ok = await doubleConfirm({ title: 'Excluir TODO o histórico?', message: ['Todos os julgamentos de dias anteriores serão excluídos e deixarão de compor as estatísticas.', 'O julgamento de hoje é mantido. Tentações não são afetadas. Recuperação só por backup.'] });
    if (!ok) return;
    const n = await ctx.s.judgments.deleteAllHistory();
    ctx.toast(`${n} julgamento(s) excluído(s).`);
    ctx.rerender();
  }
  draw();
  return root;
}

export async function renderDetail(ctx, { id }) {
  const j = await ctx.s.judgments.get(id);
  if (!j) return h('div', { class: 'empty' }, h('span', { class: 'big' }, '🕳️'), 'Julgamento não encontrado.');
  if (j.status === 'in_progress' || j.status === 'observation') {
    // Não revela nada antes do fim.
    return h('div', { class: 'card' }, h('p', null, 'Este julgamento ainda está em andamento.'), h('a', { class: 'btn primary block', href: '#/julgamento' }, 'Continuar'));
  }
  const temptations = (await ctx.s.temptations.list()).filter((t) => t.localDate === j.localDate);
  const cats = [...new Set(j.rounds.flatMap((r) => (r.answers.length ? r.answers : r.questions).map((a) => a.category)))];
  const roundBox = (r) => h('div', { class: 'card' },
    h('h2', null, r.round === 1 ? '1ª rodada' : '2ª rodada'),
    r.answers.length
      ? r.answers.map((a) => h('div', { class: 'qa' },
        h('div', null, a.questionTextSnapshot),
        h('div', { class: 'ans' }, h('span', null, answerLabel(a.answer)), h('span', { class: a.isFavorable ? 'fav' : 'unfav' }, a.isFavorable ? '✔ favorável' : '✖ desfavorável'))))
      : h('p', { class: 'muted' }, 'Rodada não finalizada (sem respostas registradas).'));

  return h('div', null,
    h('div', { class: 'card' },
      h('h2', { style: { textTransform: 'uppercase' } }, dayTitle(j.localDate)),
      h('dl', { class: 'detail-grid' },
        h('dt', null, 'Início'), h('dd', null, timeOf(j.startedAt)),
        h('dt', null, 'Conclusão'), h('dd', null, j.completedAt ? timeOf(j.completedAt) : '—'),
        h('dt', null, '1ª rodada'), h('dd', null, j.firstRoundVerdict ? h('span', { class: `badge ${j.firstRoundVerdict}` }, verdictLabel(j.firstRoundVerdict)) : '—'),
        h('dt', null, 'Resultado final'), h('dd', null, h('span', { class: `badge ${statusVerdict(j)}` }, statusLabel(j))),
        h('dt', null, 'Categorias'), h('dd', null, cats.map(catLabel).join(', ')),
        j.triggerNames?.length ? [h('dt', null, 'Gatilho'), h('dd', null, j.triggerNames.join(', '))] : null,
        j.phrase ? [h('dt', null, 'Frase'), h('dd', null, `“${j.phrase.text}”`)] : null,
        j.postVerdictNote ? [h('dt', null, 'Decisão'), h('dd', null, j.postVerdictNote)] : null)),
    j.rounds.map(roundBox),
    h('div', { class: 'card' },
      h('h2', null, 'Tentações do dia'),
      h('p', { class: 'muted small' }, 'Registros independentes: não alteram o julgamento.'),
      temptations.length ? h('ul', { class: 'list' }, temptations.map((t) => temptationRow(ctx, t))) : h('p', { class: 'muted' }, 'Nenhuma.')),
    h('p', { class: 'muted small center' }, `Regras v${j.rulesVersion} · banco de perguntas v${j.questionBankVersion}`));
}
