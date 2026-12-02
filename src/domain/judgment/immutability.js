// Regras de bloqueio. Julgamento concluído só aceita a nota pós-veredito (mesmo dia).
export const STATUS = Object.freeze({
  IN_PROGRESS: 'in_progress',   // 1ª rodada aberta
  OBSERVATION: 'observation',   // 1ª rodada bloqueada, 2ª rodada aberta
  COMPLETED: 'completed',       // encerrado
  EXPIRED: 'expired',           // dia virou antes de concluir: sem veredito final
});

export class ImmutableJudgmentError extends Error {
  constructor(message) { super(message); this.name = 'ImmutableJudgmentError'; }
}

export function canAnswerRound(judgment, round) {
  if (round === 1) return judgment.status === STATUS.IN_PROGRESS;
  if (round === 2) return judgment.status === STATUS.OBSERVATION;
  return false;
}

export function assertCanAnswer(judgment, round) {
  if (!canAnswerRound(judgment, round)) {
    throw new ImmutableJudgmentError(`Respostas da ${round}ª rodada estão bloqueadas.`);
  }
}

export function canEditNote(judgment, today) {
  return judgment.status === STATUS.COMPLETED && judgment.localDate === today;
}
