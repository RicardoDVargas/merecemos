// Ciclo de vida: virada do dia e backup semanal verificados ao abrir e ao voltar ao primeiro plano.
// Não depende de timers em segundo plano.
import { toLocalDate } from './date/local-date.js';

export class Lifecycle {
  constructor({ clock, judgments, backups, onDayChange }) {
    Object.assign(this, { clock, judgments, backups, onDayChange });
    this.currentDate = null;
    this.running = null;
  }

  /** Idempotente; chamadas concorrentes compartilham a mesma execução. */
  check() {
    this.running ??= this.#run().finally(() => { this.running = null; });
    return this.running;
  }

  async #run() {
    const today = toLocalDate(this.clock.now());
    const changed = this.currentDate !== null && this.currentDate !== today;
    await this.judgments.expireStale(); // se falhar, a data não é marcada e a próxima verificação tenta de novo
    this.currentDate = today;
    let backup = null;
    try { backup = await this.backups.maybeAutomatic(); } catch (e) { console.warn('Backup automático falhou', e); }
    if (changed && this.onDayChange) this.onDayChange(today);
    return { today, changed, backup };
  }
}
