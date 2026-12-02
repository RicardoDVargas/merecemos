import { h } from '../ui/dom.js';
import { confirmDialog } from '../ui/dialog.js';
import { playReveal } from './reveal.js';
import { answerLabel } from '../ui/labels.js';

export async function render(ctx) {
  const svc = ctx.s.judgments;
  let j;
  try {
    j = await svc.startToday();
  } catch (e) {
    return h('div', { class: 'card' }, h('h2', null, 'Erro de configuração'),
      h('p', null, e.name === 'BankConfigError' ? 'O banco de perguntas não tem perguntas elegíveis suficientes. Nenhuma pergunta duplicada foi usada para completar a rodada.' : e.message),
      h('a', { class: 'btn block', href: '#/' }, 'Voltar'));
  }
  if (j.status === 'completed' || j.status === 'expired') { ctx.navigate(`/resultado/${j.id}`, { replace: true }); return h('div'); }

  const round = j.status === 'observation' ? 2 : 1;
  const r = j.rounds[round - 1];
  const draft = { ...(r.draft || {}) };
  const total = r.questions.length;

  const progressFill = h('div', { style: { width: '0%' } });
  const counter = h('span', { class: 'muted small' });
  const finishBtn = h('button', { class: 'btn primary big block', disabled: true, onclick: finish }, round === 1 ? 'Finalizar 1ª rodada' : 'Finalizar julgamento');
  const update = () => {
    const n = r.questions.filter((q) => draft[q.questionId]).length;
    progressFill.style.width = `${(n / total) * 100}%`;
    counter.textContent = `${n} de ${total} respondidas`;
    finishBtn.disabled = n < total;
  };

  const cards = r.questions.map((q, i) => {
    const card = h('div', { class: `q-card${draft[q.questionId] ? ' answered' : ''}` });
    const btn = (val) => h('button', {
      'data-val': val,
      'aria-pressed': String(draft[q.questionId] === val),
      onclick: async (e) => {
        const prev = draft[q.questionId];
        draft[q.questionId] = val;
        card.classList.add('answered');
        card.querySelectorAll('.yn button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        update();
        try { await svc.saveDraftAnswer(j.id, round, q.questionId, val); }
        catch (err) {
          if (draft[q.questionId] !== val) { ctx.handleError(err); return; } // já houve um toque mais novo
          if (prev) draft[q.questionId] = prev; else delete draft[q.questionId];
          card.querySelectorAll('.yn button').forEach((b) => b.setAttribute('aria-pressed', String(!!prev && b.dataset.val === prev)));
          card.classList.toggle('answered', !!prev);
          update();
          ctx.handleError(err);
        }
      },
    }, answerLabel(val));
    card.append(
      h('div', { class: 'qnum' }, `PERGUNTA ${i + 1}`),
      h('div', { class: 'qtext' }, q.text),
      h('div', { class: 'yn', role: 'group', 'aria-label': q.text }, btn('yes'), btn('no')));
    return card;
  });

  async function finish() {
    const ok = await confirmDialog({
      title: round === 1 ? 'Finalizar a 1ª rodada?' : 'Finalizar o julgamento?',
      message: 'Depois de confirmar, as respostas ficam bloqueadas e não podem ser alteradas.',
      confirmText: 'Revelar veredito',
    });
    if (!ok) return;
    finishBtn.disabled = true;
    try {
      const done = round === 1 ? await svc.finalizeRound1(j.id) : await svc.finalizeRound2(j.id);
      const verdict = done.status === 'observation' ? 'OBSERVACAO' : done.finalVerdict;
      await playReveal(verdict);
      ctx.navigate(`/resultado/${done.id}?reveal=1`, { replace: true });
    } catch (err) {
      finishBtn.disabled = false;
      ctx.handleError(err);
    }
  }

  update();
  return h('div', null,
    h('div', { class: 'round-head' },
      h('div', { class: 'tag' }, round === 1 ? 'RODADA 1' : 'RODADA 2 · INTERROGATÓRIO'),
      h('h1', null, round === 1 ? 'O casal está sendo julgado' : 'Perguntas complementares'),
      h('p', { class: 'muted small' }, round === 1
        ? 'Respondam juntos. Sem opção neutra. A pontuação fica oculta até o fim.'
        : 'Situação em OBSERVAÇÃO. Estas respostas podem absolver ou condenar.'),
      h('div', { class: 'progress' }, progressFill), counter),
    cards,
    h('div', { class: 'sticky-action' }, finishBtn));
}
