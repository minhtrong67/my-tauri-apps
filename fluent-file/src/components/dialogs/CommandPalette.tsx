import { useEffect, useMemo, useRef, useState } from 'react';
import { FileSearch, Filter, FolderPlus, Palette, Pin, Plus, RefreshCw, Search, Settings as Gear, Columns2, Folder, FilePlus, Home, Monitor, Terminal, Undo2, SquareArrowOutUpRight, Maximize } from '../../lib/icons';
import { closeModal, openModal, useUI } from '../../store/ui';
import { useT } from '../../lib/i18n';
import { Modal } from '../ui/Modal';
import { navigate, newItem, newTab, openEntry, openNewWindow, refresh, undoLast, useExplorer, openWith } from '../../store/explorer';
import { useSettings } from '../../store/settings';
import { baseName, HOME, isVirtual, parentOf, pk } from '../../lib/paths';
import { fold, matchScore } from '../../lib/fold';
import { api } from '../../lib/api';
import type { Entry } from '../../lib/types';
import { systemToolsMenu, toggleDual, toggleFullscreen } from '../../lib/menus';
import { FileIcon } from '../FileIcon';
import type { LucideIcon } from '../../lib/icons';

interface Cmd { key: string; label: string; hint?: string; icon?: LucideIcon; entry?: { name: string; isDir: boolean }; run: () => void }

/** Ctrl+K: search commands, places, recent folders and files of the current folder. */
export function CommandPalette() {
  const t = useT(); const open = useUI((s) => !!s.modals.palette);
  const id = useExplorer((s) => s.activePane); const path = useExplorer((s) => s.panes[s.activePane].path); const places = useExplorer((s) => s.places);
  const S = useSettings();
  const [q, setQ] = useState(''); const [hi, setHi] = useState(0); const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) { setQ(''); setHi(0); } }, [open]);
  const real = !!path && !isVirtual(path);
  const items = useMemo<Cmd[]>(() => {
    if (!open) return [];
    const cmds: Cmd[] = [
      { key: 'c-home', label: t('place.home'), icon: Home, run: () => navigate(id, HOME) }, { key: 'c-pc', label: t('place.thispc'), icon: Monitor, run: () => navigate(id, '') },
      { key: 'c-set', label: t('toolbar.settings'), icon: Gear, hint: 'Ctrl+,', run: () => openModal('settings') },
      { key: 'c-theme', label: t('settings.color'), icon: Palette, run: () => { useUI.setState({ settingsPanel: 'appearance' }); openModal('settings'); } },
      { key: 'c-nt', label: t('tab.new'), icon: Plus, hint: 'Ctrl+T', run: () => newTab(id) }, { key: 'c-nw', label: t('cmd.newWindow'), icon: SquareArrowOutUpRight, hint: 'Ctrl+N', run: () => openNewWindow(path) },
      { key: 'c-ref', label: t('nav.refresh'), icon: RefreshCw, hint: 'F5', run: () => refresh(id) }, { key: 'c-undo', label: t('cmd.undo'), icon: Undo2, hint: 'Ctrl+Z', run: () => undoLast() },
      { key: 'c-dual', label: t('view.dual'), icon: Columns2, hint: 'F9', run: () => toggleDual() }, { key: 'c-det', label: t('view.detailsPane'), icon: FileSearch, hint: 'Alt+P', run: () => S.set({ showDetails: !S.showDetails }) },
      { key: 'c-adv', label: t('cmd.advSearch'), icon: Filter, hint: 'Ctrl+Shift+F', run: () => openModal('search') },
      { key: 'c-fs', label: t('view.fullscreen'), icon: Maximize, hint: 'F11', run: toggleFullscreen },
      ...systemToolsMenu().filter((i) => !i.sep && i.run).map((i, n) => ({ key: 'c-sys' + n, label: `${t('sys.title')}: ${i.label}`, icon: i.icon!, hint: i.kbd, run: i.run! }))
    ];
    if (real) cmds.push({ key: 'c-nf', label: t('new.folder'), icon: FolderPlus, hint: 'Ctrl+Shift+N', run: () => newItem(id, 'folder') }, { key: 'c-nt2', label: t('new.text'), icon: FilePlus, run: () => newItem(id, 'text') }, { key: 'c-term', label: t('cmd.openTerminal'), icon: Terminal, run: () => openWith('terminal', path as string) });
    const dirs: Cmd[] = [];
    const seen = new Set<string>();
    const add = (p: string, icon: LucideIcon = Folder, hint?: string) => { if (seen.has(pk(p))) return; seen.add(pk(p)); dirs.push({ key: 'd-' + p, label: baseName(p), hint: hint || p, icon, run: () => navigate(id, p) }); };
    places.forEach((p) => add(p.path)); S.pinned.forEach((p) => add(p, Pin)); Object.keys(S.frequent).sort((a, b) => S.frequent[b] - S.frequent[a]).slice(0, 12).forEach((p) => add(p));
    // every item of the folder (hidden ones and those a filter hides too), not only what the list currently shows
    const here: Cmd[] = real ? useExplorer.getState().panes[id].entries.map((e) => ({ key: 'e-' + e.path, label: e.name, hint: e.isDir ? t('type.folder') : undefined, entry: e, run: () => openEntry(e, id) })) : [];
    return [...here, ...dirs, ...cmds];
  }, [open, id, path, real, places]); // eslint-disable-line react-hooks/exhaustive-deps
  const words = useMemo(() => fold(q.trim()).split(/\s+/).filter(Boolean), [q]);
  const needle = words.join(' ');
  // matches inside sub-folders of the current folder, searched by the backend after the user stops typing
  const [deep, setDeep] = useState<Entry[]>([]); const [deepBusy, setDeepBusy] = useState(false);
  useEffect(() => {
    setDeep([]);
    if (!open || !real || needle.length < 2) { setDeepBusy(false); return; }
    let live = true; setDeepBusy(true);
    const tm = window.setTimeout(() => {
      api.searchDir(path as string, words.join(' '), 40, { id: Date.now(), regex: false, exts: [] })
        .then((r) => { if (live) setDeep(r); }).catch(() => {}).finally(() => { if (live) setDeepBusy(false); });
    }, 220);
    return () => { live = false; window.clearTimeout(tm); };
  }, [open, real, path, needle]); // eslint-disable-line react-hooks/exhaustive-deps
  const res = useMemo(() => {
    if (!needle) return items.filter((c) => !c.entry).slice(0, 14);
    const scored = items.map((c, n) => ({ c, n, s: matchScore(c.label, words) || (matchScore(c.hint || '', words) ? 5 : 0) })).filter((x) => x.s > 0);
    scored.sort((a, b) => b.s - a.s || a.n - b.n);
    const out = scored.slice(0, 40).map((x) => x.c);
    const seen = new Set(out.map((c) => c.key));
    for (const e of deep) {
      const k = 'e-' + e.path; if (seen.has(k) || out.length >= 60) continue;
      out.push({ key: k, label: e.name, hint: parentOf(e.path) || '', entry: e, run: () => openEntry(e, id) });
    }
    return out;
  }, [items, needle, words, deep, id]);
  useEffect(() => setHi(0), [needle]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-i="${hi}"]`)?.scrollIntoView({ block: 'nearest' }); }, [hi]);
  const run = (c?: Cmd) => { if (!c) return; closeModal('palette'); window.setTimeout(c.run, 60); };
  return (
    <Modal open={open} onClose={() => closeModal('palette')} bare width={620}>
      <div className="flex items-center gap-3 border-b border-outline-variant/60 px-5 py-3"><Search className="size-5 text-primary" />
        <input autoFocus data-autofocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('palette.placeholder')} aria-label={t('palette.placeholder')} spellCheck={false} className="h-9 min-w-0 flex-1 bg-transparent text-base outline-none"
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(res.length - 1, h + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); } else if (e.key === 'Enter') { e.preventDefault(); run(res[hi]); } }} />
        <kbd className="rounded-md bg-surface-container-highest px-1.5 py-0.5">Esc</kbd></div>
      <div ref={list} className="max-h-[22rem] overflow-y-auto p-2" role="listbox">
        {res.length === 0 && <div className="p-8 text-center text-on-surface-variant">{deepBusy ? t('common.loading') : t('palette.none')}</div>}
        {res.map((c, i) => (
          <button key={c.key} data-i={i} type="button" role="option" aria-selected={i === hi} onMouseMove={() => setHi(i)} onClick={() => run(c)}
            className={`flex h-11 w-full items-center gap-3 rounded-md px-3 text-left transition-colors ${i === hi ? 'bg-secondary-container text-on-secondary-container' : ''}`}>
            {c.entry ? <FileIcon entry={c.entry} size={20} /> : c.icon && <c.icon className="size-5 text-on-surface-variant" />}
            <span className="min-w-0 flex-1 truncate font-medium">{c.label}</span>{c.hint && <span className="max-w-[45%] truncate text-xs text-on-surface-variant">{c.hint}</span>}
          </button>
        ))}
      </div>
    </Modal>
  );
}
