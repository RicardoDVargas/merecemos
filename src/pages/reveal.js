import { h, fill } from '../ui/dom.js';
import { verdictLabel } from '../ui/labels.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Animação de revelação em tela cheia: contagem 3-2-1 e veredito. Toque pula. */
export async function playReveal(verdict) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const screen = h('div', { class: 'reveal-screen', role: 'alert', 'aria-live': 'assertive' });
  let skip = false;
  screen.addEventListener('click', () => { skip = true; });
  document.body.append(screen);
  try { navigator.vibrate?.(verdict === 'CAOS_DOMESTICO' ? [120, 60, 120, 60, 300] : verdict === 'NAO_MERECEM' ? [80, 60, 200] : 40); } catch { /* opcional */ }
  if (!reduce) {
    for (const n of ['3', '2', '1']) {
      if (skip) break;
      fill(screen, h('div', { class: 'count' }, n), h('div', { class: 'msg' }, 'O TRIBUNAL DELIBERA...'));
      await sleep(650);
    }
  }
  screen.className = `reveal-screen ${verdict}`;
  fill(screen, 
    h('div', { class: 'final' }, verdictLabel(verdict)),
    verdict === 'NAO_MERECEM' ? h('div', { class: 'over' }, 'GAME OVER') : null,
    verdict === 'CAOS_DOMESTICO' ? h('div', { class: 'over' }, 'GAME OVER · SEM CONTINUE') : null,
    verdict === 'OBSERVACAO' ? h('div', { class: 'over' }, 'FASE BÔNUS') : null);
  await sleep(skip || reduce ? 600 : 1700);
  screen.remove();
}
