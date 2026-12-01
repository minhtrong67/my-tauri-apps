import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Trash2, Undo2 } from '../../lib/icons';
import { closeModal, toast, useUI } from '../../store/ui';
import { useT } from '../../lib/i18n';
import { api } from '../../lib/api';
import { fmtDate, fmtSize } from '../../lib/format';
import { fold } from '../../lib/fold';
import type { BinItem } from '../../lib/types';
import { useSettings } from '../../store/settings';
import { confirmDialog, errText, refresh, useExplorer } from '../../store/explorer';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Buttons';
import { FileIcon } from '../FileIcon';

/** The app's own Recycle Bin: browse, restore, delete for good, empty. */
export function RecycleBinDialog() {
  const t = useT(); const open = !!useUI((s) => s.modals.recycle); const lang = useSettings((s) => s.lang);
  const pane = useExplorer((s) => s.activePane);
  const [items, setItems] = useState<BinItem[] | null>(null); const [sel, setSel] = useState<Set<string>>(new Set());
  const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [last, setLast] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { setItems(await api.recycleList()); } catch (e) { setItems([]); toast(errText(e), 'error'); }
  }, []);
  useEffect(() => { if (open) { setItems(null); setSel(new Set()); setQ(''); setLast(null); void load(); } }, [open, load]);
  const list = useMemo(() => {
    const w = fold(q.trim()).split(/\s+/).filter(Boolean);
    return (items ?? []).filter((i) => !w.length || w.every((x) => fold(i.name + ' ' + i.parent).includes(x)));
  }, [items, q]);
  const picked = list.filter((i) => sel.has(i.id));
  const click = (e: React.MouseEvent, it: BinItem) => {
    const n = new Set(e.ctrlKey || e.metaKey || e.shiftKey ? sel : []);
    if (e.shiftKey && last) { const a = list.findIndex((x) => x.id === last), b = list.findIndex((x) => x.id === it.id); for (let i = Math.min(a, b); i <= Math.max(a, b); i++) n.add(list[i].id); }
    else if (e.ctrlKey || e.metaKey) { n.has(it.id) ? n.delete(it.id) : n.add(it.id); }
    else n.add(it.id);
    setSel(n); setLast(it.id);
  };
  const allOn = list.length > 0 && picked.length === list.length;
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); await load(); } };
  const restore = (ids: string[]) => run(async () => {
    const n = await api.recycleRestore(ids); setSel(new Set());
    toast(t('bin.restored', { n }), 'success'); await refresh(pane);
  });
  const purge = async (ids: string[], all: boolean) => {
    const ok = await confirmDialog({ title: all ? t('bin.empty') : t('confirm.permTitle'), tone: 'danger', icon: Trash2, confirmIcon: Trash2, confirmLabel: all ? t('bin.empty') : t('cmd.deletePerm'),
      message: all ? t('bin.emptyAsk', { n: items?.length ?? 0 }) : ids.length === 1 ? t('confirm.permOne', { name: picked[0]?.name ?? '' }) : t('confirm.permMany', { n: ids.length }) });
    if (!ok) return;
    await run(async () => { const n = await api.recyclePurge(all ? [] : ids); setSel(new Set()); toast(t('bin.deleted', { n }), 'success'); });
  };
  const ids = picked.map((i) => i.id);
  return (
    <Modal open={open} onClose={() => closeModal('recycle')} title={t('place.recycle')} icon={Trash2} width={820} tall
      footer={<>
        <span className="mr-auto text-sm text-on-surface-variant">{items === null ? t('common.loading') : picked.length ? t('bin.selected', { n: picked.length, total: items.length }) : t('bin.count', { n: items.length })}</span>
        <Button tone="danger" icon={Trash2} label={t('bin.empty')} disabled={busy || !items?.length} onClick={() => void purge([], true)} />
        <Button tone="filled" icon={Undo2} label={picked.length ? `${t('bin.restore')} (${picked.length})` : t('bin.restore')} disabled={busy || !picked.length} onClick={() => void restore(ids)} />
      </>}>
      <div className="flex items-center gap-2 pb-3">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant" strokeWidth={1.75} />
          <input className="field !pl-9" value={q} placeholder={t('bin.search')} aria-label={t('bin.search')} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button tone="tonal" small icon={Trash2} label={t('cmd.deletePerm')} disabled={busy || !picked.length} onClick={() => void purge(ids, false)} />
      </div>
      <div className="grid grid-cols-[1.5rem_minmax(0,2fr)_minmax(0,2fr)_9rem_5.5rem] items-center gap-3 border-b border-outline-variant px-3 pb-2 text-xs font-semibold text-on-surface-variant">
        <input type="checkbox" aria-label={t('cmd.selectAll')} checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(list.map((i) => i.id)))} />
        <span>{t('col.name')}</span><span>{t('bin.from')}</span><span>{t('bin.when')}</span><span className="text-right">{t('col.size')}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" style={{ maxHeight: '52vh' }}>
        {items === null && <div className="p-10 text-center text-on-surface-variant">{t('common.loading')}</div>}
        {items !== null && list.length === 0 && <div className="p-10 text-center text-on-surface-variant">{items.length ? t('palette.none') : t('bin.emptyNow')}</div>}
        {list.map((it) => {
          const on = sel.has(it.id);
          return (
            <div key={it.id} onClick={(e) => click(e, it)} onDoubleClick={() => void restore([it.id])} title={`${it.parent}\\${it.name}`}
              className={`grid cursor-default grid-cols-[1.5rem_minmax(0,2fr)_minmax(0,2fr)_9rem_5.5rem] items-center gap-3 rounded-md px-3 py-1.5 text-sm ${on ? 'bg-primary/15' : 'hover:bg-on-surface/5'}`}>
              <input type="checkbox" checked={on} aria-label={it.name} onClick={(e) => e.stopPropagation()} onChange={() => setSel((s) => { const n = new Set(s); n.has(it.id) ? n.delete(it.id) : n.add(it.id); return n; })} />
              <span className="flex min-w-0 items-center gap-2"><FileIcon entry={{ name: it.name, isDir: it.isDir, path: it.name }} size={20} /><span className="truncate">{it.name}</span></span>
              <span className="truncate text-on-surface-variant">{it.parent}</span>
              <span className="text-on-surface-variant">{fmtDate(it.deleted * 1000, lang)}</span>
              <span className="text-right text-on-surface-variant">{it.size != null ? fmtSize(it.size) : ''}</span>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
