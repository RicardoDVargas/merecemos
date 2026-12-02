import { h } from '../ui/dom.js';
import { pixelSvg } from '../ui/pixel-art.js';
import { dayTitle, verdictLabel } from '../ui/labels.js';
import { canEditNote } from '../domain/judgment/immutability.js';

const SUGGESTIONS = ['Pedimos mesmo assim.', 'Resistimos à vontade.', 'Decidimos não pedir.', 'Acabamos comendo outra coisa.'];

export async function render(ctx, { id }, query) {
  const j = await ctx.s.judgments.get(id);
  if (!j) return h('div', { class: 'empty' }, h('span', { class: 'big' }, '🕳️'), 'Julgamento não encontrado.');
  const today = ctx.s.judgments.today();
  const reveal = query.reveal === '1';

  if (j.status === 'in_progress') { ctx.navigate('/julgamento', { replace: true }); return h('div'); }

  if (j.status === 'observation') {
    return h('div', null,
      h('div', { class: `verdict OBSERVACAO${reveal ? ' reveal' : ''}` },
        h('div', { class: 'art', html: pixelSvg('OBSERVACAO') }),
        h('div', { class: 'word' }, 'OBSERVAÇÃO'),
        j.observationPhrase ? h('p', { class: 'phrase' }, j.observationPhrase.text) : null,
        h('div', { class: 'sub' }, 'A 1ª RODADA ESTÁ BLOQUEADA')),
      h('div', { class: 'card' },
        h('p', null, 'O casal não foi liberado nem condenado. Uma rodada complementar decide o veredito final.'),
        h('button', { class: 'btn primary big block', onclick: () => ctx.navigate('/julgamento') }, 'Ir para a segunda rodada')));
  }

  if (j.status === 'expired') {
    return h('div', null,
      h('div', { class: 'verdict' }, h('div', { class: 'word', style: { color: 'var(--muted)', fontSize: '20px' } }, 'NÃO CONCLUÍDO')),
      h('div', { class: 'card' },
        j.firstRoundVerdict ? h('p', null, 'Resultado da 1ª rodada: ', h('span', { class: `badge ${j.firstRoundVerdict}` }, verdictLabel(j.firstRoundVerdict))) : null,
        h('p', null, j.firstRoundVerdict
          ? `A segunda rodada de ${dayTitle(j.localDate)} não foi feita antes da meia-noite. Fica valendo o resultado da 1ª rodada, sem veredito final.`
          : `O julgamento de ${dayTitle(j.localDate)} não foi finalizado antes da meia-noite e ficou sem veredito.`),
        h('a', { class: 'btn block', href: `#/historico/${j.id}` }, 'Ver detalhes')));
  }

  const v = j.finalVerdict;
  const noteBox = () => {
    if (!canEditNote(j, today)) {
      return j.postVerdictNote ? h('div', { class: 'card' }, h('h2', null, 'Decisão do casal'), h('p', null, j.postVerdictNote)) : null;
    }
    const ta = h('textarea', { maxlength: 500, placeholder: 'O que o casal decidiu fazer depois do veredito? (opcional)', value: j.postVerdictNote || '', 'aria-label': 'Decisão pós-veredito' });
    const save = h('button', { class: 'btn block', onclick: async () => {
      try { await ctx.s.judgments.setNote(j.id, ta.value); ctx.toast('Decisão registrada. O veredito não muda.'); }
      catch (e) { ctx.handleError(e); }
    } }, 'Salvar decisão');
    return h('div', { class: 'card' },
      h('h2', null, 'E agora?'),
      h('p', { class: 'muted small' }, 'Registro opcional. Não altera a pontuação nem o veredito.'),
      h('div', { class: 'chips', style: { marginBottom: '10px' } }, SUGGESTIONS.map((s) => h('button', { class: 'chip', onclick: () => { ta.value = s; } }, s))),
      ta, h('div', { style: { height: '10px' } }), save);
  };

  return h('div', null,
    h('div', { class: `verdict ${v}${reveal ? ' reveal' : ''}` },
      h('div', { class: 'art', html: pixelSvg(v) }),
      h('div', { class: 'word' }, verdictLabel(v)),
      j.phrase ? h('p', { class: 'phrase' }, j.phrase.text) : null,
      h('div', { class: 'sub' }, v === 'CAOS_DOMESTICO'
        ? 'ERROS DEMAIS EM UM SÓ DIA'
        : j.triggerIds.length ? 'CONDENAÇÃO AUTOMÁTICA · GATILHO ESPECIAL'
        : j.firstRoundVerdict === 'OBSERVACAO' ? 'DECIDIDO NA 2ª RODADA' : 'DECIDIDO NA 1ª RODADA')),
    j.triggerNames?.length && v === 'NAO_MERECEM' ? h('div', { class: 'notice danger' }, `Gatilho acionado: ${j.triggerNames.join(', ')}.`) : null,
    noteBox(),
    h('div', { class: 'grid-2' },
      h('a', { class: 'btn', href: `#/historico/${j.id}` }, 'Ver respostas'),
      h('a', { class: 'btn', href: '#/' }, 'Início')));
}
