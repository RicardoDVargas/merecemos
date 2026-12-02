import { h } from '../ui/dom.js';
import { pixelSvg } from '../ui/pixel-art.js';
import { dayTitle, verdictLabel } from '../ui/labels.js';
import { countTemptations } from '../domain/statistics/aggregations.js';

export async function render(ctx) {
  const { judgments, temptations, backups, settings } = ctx.s;
  const today = judgments.today();
  const [{ state, judgment: j }, allT, stale, st] = await Promise.all([
    judgments.todayState(), temptations.list(), backups.manualBackupStale(), settings.get(),
  ]);
  const tToday = countTemptations(allT.filter((t) => t.localDate === today));

  const statusCard = () => {
    if (state === 'available') {
      return h('div', { class: 'card glow center' },
        h('div', { class: 'status-title' }, 'O TRIBUNAL ESTÁ PRONTO'),
        h('p', { class: 'muted' }, 'Sete perguntas aguardam o casal. Respostas só SIM ou NÃO. O veredito será inevitável.'),
        h('button', { class: 'btn primary big block', onclick: () => ctx.navigate('/julgamento') }, '▶ INICIAR JULGAMENTO'));
    }
    if (state === 'in_progress') {
      const r = j.rounds[0];
      const n = Object.keys(r.draft || {}).length;
      return h('div', { class: 'card glow center' },
        h('div', { class: 'status-title' }, 'JULGAMENTO EM ANDAMENTO'),
        h('p', { class: 'muted' }, `${n} de ${r.questions.length} perguntas respondidas. O resultado só aparece no fim.`),
        h('button', { class: 'btn primary big block', onclick: () => ctx.navigate('/julgamento') }, '▶ CONTINUAR'));
    }
    if (state === 'observation') {
      return h('div', { class: 'card glow center' },
        h('div', { html: pixelSvg('OBSERVACAO'), style: { width: '64px', margin: '0 auto 10px' } }),
        h('div', { class: 'status-title', style: { color: 'var(--yellow)' } }, 'OBSERVAÇÃO'),
        h('p', { class: 'muted' }, 'O tribunal precisa de mais provas. A segunda rodada pode absolver — ou não.'),
        h('button', { class: 'btn primary big block', onclick: () => ctx.navigate('/julgamento') }, '▶ SEGUNDA RODADA'));
    }
    // completed
    return h('div', { class: 'card center' },
      h('div', { html: pixelSvg(j.finalVerdict), style: { width: '64px', margin: '0 auto 10px' } }),
      h('div', { class: 'muted small' }, 'Veredito de hoje'),
      h('div', { class: `status-title`, style: { color: j.finalVerdict === 'LIBERADOS' ? 'var(--green)' : 'var(--red)', fontSize: '18px', margin: '6px 0' } }, verdictLabel(j.finalVerdict)),
      j.phrase ? h('p', null, `“${j.phrase.text}”`) : null,
      h('button', { class: 'btn block', onclick: () => ctx.navigate(`/resultado/${j.id}`) }, 'Ver resultado'),
      h('p', { class: 'muted small', style: { marginTop: '10px', marginBottom: 0 } }, 'Novo julgamento disponível à meia-noite.'));
  };

  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  return h('div', null,
    h('section', { class: 'hero' },
      h('div', { class: 'logo' }, 'MERECEMOS', h('span', { class: 'q' }, '?')),
      h('div', { class: 'today-line' }, dayTitle(today))),
    !standalone && !st.installHintDismissed ? h('div', { class: 'notice info' },
      isIOS
        ? 'Instale na tela inicial: toque em Compartilhar ⇧ e depois em “Adicionar à Tela de Início”. No iPhone, isso também protege os dados contra limpeza automática do Safari.'
        : 'Instale o app: no menu do navegador, toque em “Instalar app” ou “Adicionar à tela inicial”.',
      ' ', h('button', { class: 'link-btn', onclick: async () => { await settings.update({ installHintDismissed: true }); ctx.rerender(); } }, 'Entendi')) : null,
    statusCard(),
    h('div', { class: 'card' },
      h('div', { class: 'spread' }, h('h2', { style: { margin: 0 } }, 'Tentações hoje'), h('a', { href: '#/tentacoes', class: 'btn small', style: { whiteSpace: 'nowrap', flex: 'none' } }, '+ Registrar')),
      h('div', { class: 'mini-summary', style: { marginTop: '12px' } },
        h('div', null, h('b', { style: { color: 'var(--yellow)' } }, tToday.desire), h('span', null, 'vontades')),
        h('div', null, h('b', { style: { color: 'var(--red)' } }, tToday.realized), h('span', null, 'realizações')),
        h('div', null, h('b', { style: { color: 'var(--green)' } }, tToday.resisted), h('span', null, 'resistências')))),
    stale ? h('div', { class: 'notice' }, 'Faz tempo que o casal não exporta um backup. ', h('a', { href: '#/config/backup' }, 'Exportar agora')) : null);
}
