import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { FolderUp } from './lib/icons';
import { Loader } from './components/ui/Progress';
import { useExplorer, initExplorer } from './store/explorer';
import { FileIcon } from './components/FileIcon';
import { baseName, samePath } from './lib/paths';
import { useSettings } from './store/settings';
import { useUI, type ModalName } from './store/ui';
import { useT } from './lib/i18n';
import { useAppEffects } from './hooks/useAppEffects';
import { useShortcuts } from './hooks/useShortcuts';
import { CommandBar } from './components/CommandBar';
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { FilePane } from './components/FilePane';
import { DetailsPane } from './components/DetailsPane';
import { SelectionBar } from './components/SelectionBar';
import { OperationCard } from './components/OperationCard';
import { Toaster } from './components/ui/Toaster';
import { ContextMenu } from './components/ui/ContextMenu';
import { AppDialog } from './components/AppDialog';

/* heavy dialogs are separate chunks: they load the first time they are opened, which keeps start-up light and memory low */
const lazyDialog = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, key: K) => lazy(() => load().then((m) => ({ default: m[key] })));
const SettingsDialog = lazyDialog(() => import('./components/dialogs/SettingsDialog'), 'SettingsDialog');
const PropertiesDialog = lazyDialog(() => import('./components/dialogs/PropertiesDialog'), 'PropertiesDialog');
const SearchDialog = lazyDialog(() => import('./components/dialogs/SearchDialog'), 'SearchDialog');
const Lightbox = lazyDialog(() => import('./components/dialogs/Lightbox'), 'Lightbox');
const CommandPalette = lazyDialog(() => import('./components/dialogs/CommandPalette'), 'CommandPalette');
const RenameDialog = lazyDialog(() => import('./components/dialogs/RenameDialog'), 'RenameDialog');
const FolderStyleDialog = lazyDialog(() => import('./components/dialogs/FolderStyleDialog'), 'FolderStyleDialog');
function Gate({ name, children }: { name: ModalName; children: ReactNode }) {
  const open = useUI((s) => s.modals[name] !== undefined);
  const [seen, setSeen] = useState(false);
  useEffect(() => { if (open) setSeen(true); }, [open]);
  return seen || open ? <Suspense fallback={null}>{children}</Suspense> : null;
}

/** thin handle between sidebar and panes: drag to resize, double-click to reset */
function SidebarGrip({ onResizing }: { onResizing: (v: boolean) => void }) {
  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX, start = useSettings.getState().sidebarW;
    onResizing(true); document.body.style.cursor = 'col-resize';
    const move = (ev: PointerEvent) => useSettings.getState().set({ sidebarW: Math.max(180, Math.min(420, Math.round(start + ev.clientX - startX))) });
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); document.body.style.cursor = ''; onResizing(false); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  return (
    <div role="separator" aria-orientation="vertical" aria-label="Resize sidebar" className="group relative z-10 w-0 flex-none">
      <div onPointerDown={down} onDoubleClick={() => useSettings.getState().set({ sidebarW: 240 })} className="absolute -left-2 top-0 h-full w-3 cursor-col-resize">
        <div className="mx-auto h-full w-0.5 rounded-full bg-transparent transition-colors duration-150 group-hover:bg-primary/60" />
      </div>
    </div>
  );
}

/** what follows the pointer while dragging: stacked cards with the first item's icon, a count and where it will land */
function DragGhost({ d }: { d: { paths: string[]; x: number; y: number; copy: boolean; target?: string } }) {
  const t = useT(); const n = d.paths.length; const first = d.paths[0];
  const st = useExplorer.getState();
  const entry = [st.panes.a, st.panes.b].flatMap((p) => p?.entries ?? []).find((e) => samePath(e.path, first));
  const name = baseName(first); const to = d.target ? baseName(d.target) || d.target : '';
  return (
    <div className="drag-ghost" style={{ left: d.x, top: d.y }}>
      <div className="relative size-11 flex-none">
        {n > 2 && <span className="absolute inset-0 translate-x-2 translate-y-2 rounded-md border border-outline-variant bg-surface-container-highest opacity-70" />}
        {n > 1 && <span className="absolute inset-0 translate-x-1 translate-y-1 rounded-md border border-outline-variant bg-surface-container-high" />}
        <span className="absolute inset-0 grid place-items-center rounded-md border border-outline-variant bg-surface-container-high"><FileIcon entry={{ name, isDir: !!entry?.isDir, path: first }} size={28} /></span>
        {n > 1 && <span className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] font-semibold text-on-primary shadow-[var(--shadow-1)]">{n}</span>}
      </div>
      <div className="min-w-0 pr-1">
        <div className="max-w-52 truncate font-medium">{n === 1 ? name : t('drag.items', { n })}</div>
        <div className="max-w-52 truncate text-xs text-on-surface-variant">{d.copy ? t('drag.copyTo', { target: to }) : t('drag.moveTo', { target: to })}</div>
      </div>
    </div>
  );
}

function DragLayer() {
  const t = useT(); const d = useUI((s) => s.dragging); const ext = useUI((s) => s.extDrop.active);
  return (
    <>
      {d && <DragGhost d={d} />}
      {ext && <div className="pointer-events-none fixed inset-2 z-[190] grid place-items-center rounded-lg border-2 border-dashed border-primary bg-primary/10 anim-fade"><div className="flex items-center gap-3 rounded-md bg-primary px-5 py-2.5 text-on-primary shadow-[var(--shadow-3)]"><FolderUp className="size-5" strokeWidth={1.75} />{t('drag.drop')}</div></div>}
    </>
  );
}

export default function App() {
  const t = useT();
  const dual = useSettings((s) => s.dualPane); const nav = useSettings((s) => s.showNav); const details = useSettings((s) => s.showDetails);
  const sidebarW = useSettings((s) => s.sidebarW); const [resizing, setResizing] = useState(false);
  const ready = useExplorer((s) => s.ready); const busy = useUI((s) => s.loading > 0);
  useAppEffects(); useShortcuts();
  useEffect(() => { void initExplorer().then(() => requestAnimationFrame(() => document.body.classList.remove('booting'))); }, []);
  return (
    <div className="flex h-full flex-col bg-surface-container">
      <div className={`h-0.5 flex-none overflow-hidden transition-opacity duration-150 ${busy ? 'indet bg-primary/15 opacity-100' : 'opacity-0'}`} role="progressbar" aria-hidden={!busy} aria-label={t('common.loading')} />
      <TitleBar />
      <CommandBar />
      <div className="flex min-h-0 flex-1 gap-2 pr-2 pb-2">
        {/* stays mounted so it can slide shut smoothly; hidden from keyboard and screen readers while closed */}
        <div aria-hidden={!nav} className={`flex-none overflow-hidden ${nav ? 'opacity-100' : 'opacity-0'}`}
          style={{ width: nav ? `min(${sidebarW}px, 45vw)` : 0, visibility: nav ? 'visible' : 'hidden', transition: resizing ? 'none' : `width .22s var(--ease-fast), opacity .18s linear, visibility 0s linear ${nav ? '0s' : '.22s'}` }}><Sidebar /></div>
        {nav && <SidebarGrip onResizing={setResizing} />}
        <main className="relative flex min-h-0 min-w-0 flex-1 gap-2">
          {ready ? <><FilePane id="a" />{dual && <FilePane id="b" />}</> : <div className="grid flex-1 place-items-center"><Loader /></div>}
          <SelectionBar />
        </main>
        {details && <DetailsPane />}
      </div>
      <OperationCard /><Toaster /><ContextMenu /><DragLayer />
      <AppDialog />
      <Gate name="settings"><SettingsDialog /></Gate><Gate name="props"><PropertiesDialog /></Gate><Gate name="search"><SearchDialog /></Gate><Gate name="lightbox"><Lightbox /></Gate>
      <Gate name="palette"><CommandPalette /></Gate><Gate name="rename"><RenameDialog /></Gate><Gate name="folderStyle"><FolderStyleDialog /></Gate>
    </div>
  );
}
