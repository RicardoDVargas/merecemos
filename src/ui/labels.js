import { JUDGMENT_CATEGORIES, TEMPTATION_CATEGORIES, TEMPTATION_TYPES, VERDICTS } from '../data/categories.js';
import { formatDateBR, weekdayName } from '../services/date/local-date.js';

export const verdictLabel = (v) => VERDICTS[v]?.label || (v === 'expired' ? 'NÃO CONCLUÍDO' : '—');
export const statusVerdict = (j) => (j.status === 'completed' ? j.finalVerdict : j.status === 'expired' ? 'expired' : j.status === 'observation' ? 'OBSERVACAO' : 'none');
export const statusLabel = (j) => (j.status === 'completed' ? verdictLabel(j.finalVerdict) : j.status === 'expired' ? 'NÃO CONCLUÍDO' : j.status === 'observation' ? 'OBSERVAÇÃO' : 'EM ANDAMENTO');
export const catLabel = (c) => JUDGMENT_CATEGORIES[c]?.label || c;
export const tCatLabel = (c) => TEMPTATION_CATEGORIES[c]?.label || c;
export const tCatIcon = (c) => TEMPTATION_CATEGORIES[c]?.icon || '•';
export const tTypeLabel = (t) => TEMPTATION_TYPES[t]?.label || t;
export const dayTitle = (d) => `${weekdayName(d)}, ${formatDateBR(d)}`;
export const answerLabel = (a) => (a === 'yes' ? 'SIM' : 'NÃO');
