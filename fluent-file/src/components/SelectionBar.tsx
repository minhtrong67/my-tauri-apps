import { ClipboardCopy, Copy, FileArchive, Pencil, Scissors, Trash2, X } from '../lib/icons';
import { isArchive } from '../lib/fileTypes';
import { useExplorer, selectedEntries, extractArchives, clearSelection, copyToClipboard, copyPaths, deleteSelection, renameSelection } from '../store/explorer';
import { useT } from '../lib/i18n';
import { IconButton } from './ui/Buttons';

/** Floating action bar that springs in when several items are selected. */
export function SelectionBar() {
  const t = useT();
  const id = useExplorer((s) => s.activePane); const n = useExplorer((s) => s.panes[s.activePane].selected.size);
  if (n < 2) return null;
  const zips = selectedEntries(id).filter((e) => isArchive(e));
  return (
    <div key="bar" className="pointer-events-auto absolute bottom-12 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-outline-variant bg-surface-container-high py-1 pr-1 pl-3 text-on-surface shadow-[var(--shadow-3)] animate-[toast-in_.25s_var(--ease-fast)]">
      <span className="mr-2 whitespace-nowrap">{t('status.selected', { n })}</span>
      {zips.length > 0 && <IconButton icon={FileArchive} label={t('cmd.extractEach', { n: zips.length })} side="top" onClick={() => void extractArchives(id, zips, true)} />}
      {[
        { icon: Scissors, label: t('cmd.cut'), run: () => copyToClipboard(id, true) }, { icon: Copy, label: t('cmd.copy'), run: () => copyToClipboard(id, false) },
        { icon: ClipboardCopy, label: t('cmd.copyPath'), run: () => copyPaths(id) }, { icon: Pencil, label: t('cmd.rename'), run: () => void renameSelection(id) }, { icon: Trash2, label: t('cmd.delete'), run: () => void deleteSelection(id, false) }
      ].map((b) => <IconButton key={b.label} icon={b.icon} label={b.label} side="top" onClick={b.run} />)}
      <IconButton icon={X} label={t('common.clear')} side="top" onClick={() => clearSelection(id)} />
    </div>
  );
}
