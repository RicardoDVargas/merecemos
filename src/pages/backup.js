import { h, clear } from '../ui/dom.js';
import { confirmDialog, doubleConfirm } from '../ui/dialog.js';
import { validateBackup } from '../domain/backup/backup-format.js';
import { toIsoWithOffset } from '../services/date/local-date.js';

const TYPE_LABEL = { automatic: 'Automático', manual: 'Manual', pre_restore: 'Antes de restaurar', pre_reset: 'Antes do reset' };
const COUNT_LABEL = { judgments: 'julgamentos', temptations: 'tentações', temptation_audit: 'correções', custom_phrases: 'frases', rules_versions: 'versões de regras' };
const fmt = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'nunca');
const countsText = (c) => Object.entries(c).filter(([k]) => k !== 'rules_versions').map(([k, v]) => `${v} ${COUNT_LABEL[k]}`).join(' · ');

/** Entrega o arquivo: compartilhamento nativo (iOS → “Salvar em Arquivos”/iCloud/Drive) ou download. */
export async function deliverFile(backup) {
  const stamp = toIsoWithOffset(new Date(backup.createdAt)).slice(0, 16).replace(/[:T]/g, '-');
  const name = `merecemos-backup-${stamp}.json`;
  const blob = new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' });
  const file = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
  if (file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Backup MERECEMOS?' }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; /* cai no download */ }
  }
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

export async function render(ctx) {
  const { backups, settings } = ctx.s;
  const [st, local] = await Promise.all([settings.get(), backups.listLocal()]);
  let est = null;
  try { est = await navigator.storage?.estimate?.(); } catch { /* indisponível */ }
  const restoreBox = h('div');

  const exportNow = async () => {
    try {
      const b = await backups.build('manual');
      if (await deliverFile(b)) { await backups.markManualExport(); ctx.toast('Backup exportado. Guarde o arquivo em local seguro.'); ctx.rerender(); }
    } catch (e) { ctx.handleError(e); }
  };

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    let v;
    try { v = validateBackup(await f.text()); }
    catch { v = { ok: false, errors: ['Não foi possível ler este arquivo.'] }; }
    clear(restoreBox);
    if (!v.ok) { restoreBox.append(h('div', { class: 'notice danger' }, h('b', null, 'Arquivo recusado. '), v.errors.join(' '))); return; }
    restoreBox.append(h('div', { class: 'card glow' },
      h('h3', null, 'Backup válido'),
      h('p', null, `Criado em ${fmt(v.summary.createdAt)}`),
      h('p', { class: 'small' }, countsText(v.summary.counts)),
      h('div', { class: 'notice danger' }, 'Restaurar SUBSTITUI todos os dados atuais pelos do arquivo (não mistura). Antes, uma cópia dos dados atuais é guardada neste aparelho.'),
      h('button', { class: 'btn danger block', onclick: async () => {
        const ok = await doubleConfirm({ title: 'Substituir os dados atuais?', message: ['Os dados atuais serão substituídos pelos do arquivo.', 'Uma cópia de segurança será criada antes.'], word: 'RESTAURAR' });
        if (!ok) return;
        try {
          const res = await backups.restore(v.backup);
          ctx.toast('Dados restaurados.');
          const pre = await backups.getLocal(res.preRestoreBackupId);
          if (pre && await confirmDialog({ title: 'Baixar a cópia anterior?', message: 'A cópia dos dados que existiam antes da restauração está guardada neste aparelho. Deseja também salvá-la como arquivo?', confirmText: 'Baixar', cancelText: 'Agora não' })) await deliverFile(pre);
          ctx.navigate('/');
        } catch (err) { ctx.handleError(err); }
      } }, 'Restaurar este backup')));
  };

  return h('div', null,
    
    h('div', { class: 'notice' }, 'Os dados ficam só neste aparelho. Backups automáticos ficam DENTRO do navegador e não protegem contra perda do celular ou limpeza de dados. Exporte com frequência para Arquivos, iCloud, Google Drive ou outro local seguro.'),
    h('div', { class: 'card' },
      h('h3', null, 'Exportar'),
      h('p', { class: 'small muted' }, `Última exportação manual: ${fmt(st.lastManualBackupAt)}`),
      h('button', { class: 'btn primary block', onclick: exportNow }, '⬇ Exportar backup (JSON)')),
    h('div', { class: 'card' },
      h('h3', null, 'Restaurar'),
      h('p', { class: 'small muted' }, 'Selecione um arquivo .json exportado pelo MERECEMOS?. Ele será validado antes de qualquer alteração.'),
      h('label', { class: 'btn block' }, '📂 Escolher arquivo', h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', onchange: onFile })),
      restoreBox),
    h('div', { class: 'card' },
      h('h3', null, 'Cópias locais neste aparelho'),
      h('p', { class: 'small muted' }, `Backup automático: a cada 7 dias, verificado ao abrir o app. Último: ${fmt(st.lastAutomaticBackupAt)}. Mantemos as 4 últimas automáticas e as 5 últimas anteriores a restaurações e a resets.`),
      local.length ? h('ul', { class: 'list' }, local.map((b) => h('li', null, h('div', { class: 'list-item' },
        h('span', { class: 'grow' }, h('b', null, `${TYPE_LABEL[b.backupType] || b.backupType} · ${fmt(b.createdAt)}`), h('div', { class: 'muted small' }, countsText(b.recordCounts))),
        h('button', { class: 'btn small', onclick: async () => { const p = await backups.getLocal(b.id); if (p) await deliverFile(p); } }, 'Baixar'))))) : h('p', { class: 'muted' }, 'Nenhuma cópia local ainda.')),
    est ? h('p', { class: 'muted small center' }, `Espaço usado pelo app: ${(est.usage / 1024).toFixed(0)} KB`) : null);
}
