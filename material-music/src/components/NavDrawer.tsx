import { useRef, useState } from 'react';
import { Icon, IconButton, openMenuAt } from './ui';
import { tr } from '../lib/i18n';
import { useStore } from '../lib/store';
import type { View } from '../lib/types';

const getItems = (): { icon: string; label: string; view: View }[] => [
  { icon: 'home', label: tr('navHome'), view: { name: 'home' } },
  { icon: 'music_note', label: tr('navSongs'), view: { name: 'songs' } },
  { icon: 'album', label: tr('navAlbums'), view: { name: 'albums' } },
  { icon: 'person', label: tr('navArtists'), view: { name: 'artists' } },
  { icon: 'favorite', label: tr('navLiked'), view: { name: 'liked' } },
  { icon: 'history', label: tr('navRecent'), view: { name: 'recent' } },
  { icon: 'bar_chart', label: tr('navStats'), view: { name: 'stats' } },
];

const activeFor = (v: View, t: View) =>
  v.name === t.name ||
  (t.name === 'albums' && v.name === 'album') ||
  (t.name === 'artists' && v.name === 'artist');

const NAV_MIN = 200;
const NAV_MAX = 360;
const NAV_DEFAULT = 256;

/** Thin grab bar on the right edge of the sidebar: drag to resize, double-click to reset */
function ResizeHandle({ nav }: { nav: React.RefObject<HTMLElement> }) {
  const [drag, setDrag] = useState(false);
  const start = useRef({ x: 0, w: 0 });
  const clamp = (w: number) => Math.min(NAV_MAX, Math.max(NAV_MIN, Math.round(w)));
  const commit = (w: number) => useStore.getState().set({ navWidth: clamp(w) });
  return (
    <div
      role="separator" aria-orientation="vertical" aria-label={tr('resizeNav')} title={tr('resizeNav')} tabIndex={0}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, w: nav.current?.getBoundingClientRect().width ?? NAV_DEFAULT };
        if (nav.current) nav.current.style.transition = 'none';
        setDrag(true);
      }}
      onPointerMove={(e) => {
        if (!drag || !nav.current) return;
        nav.current.style.width = `${clamp(start.current.w + e.clientX - start.current.x)}px`; // no re-render while dragging
      }}
      onPointerUp={(e) => {
        setDrag(false);
        if (nav.current) nav.current.style.transition = '';
        e.currentTarget.releasePointerCapture(e.pointerId);
        commit(start.current.w + e.clientX - start.current.x);
      }}
      onDoubleClick={() => commit(NAV_DEFAULT)}
      onKeyDown={(e) => {
        const w = useStore.getState().navWidth;
        if (e.key === 'ArrowLeft') { e.preventDefault(); commit(w - 16); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); commit(w + 16); }
      }}
      className="absolute top-0 -right-1 bottom-2 w-3 z-10 cursor-col-resize group flex justify-center focus-visible:outline-none"
    >
      <span className={`w-0.5 h-full rounded-full transition-all duration-200 ${drag ? 'bg-primary w-1' : 'bg-transparent group-hover:bg-primary/60 group-focus-visible:bg-primary'}`} />
    </div>
  );
}

export function NavDrawer() {
  const ref = useRef<HTMLElement>(null);
  const width = useStore((s) => s.navWidth);
  const view = useStore((s) => s.view);
  const collapsed = useStore((s) => s.navCollapsed);
  const playlists = useStore((s) => s.playlists);
  const smartLists = useStore((s) => s.smartLists);
  const nav = useStore((s) => s.nav);
  const st = useStore.getState();

  const item = (icon: string, label: string, active: boolean, onClick: () => void, extra?: React.ReactNode, onContext?: (e: React.MouseEvent) => void) => (
    <button
      key={label + icon} onClick={onClick} onContextMenu={onContext} title={collapsed ? label : undefined}
      className={`ripple ${active ? 'nav-active' : ''} nav-item h-12 flex items-center gap-3 ${collapsed ? 'w-14 justify-center mx-auto' : 'px-4 w-full'} ${active ? 'bg-secondary-container text-on-secondary-container font-medium' : 'text-on-surface-variant hover:bg-on-surface/[.08]'}`}
    >
      <Icon name={icon} fill={active} />
      {!collapsed && <span className="truncate text-label-lg flex-1 text-left">{label}</span>}
      {!collapsed && extra}
    </button>
  );

  return (
    <nav ref={ref} style={{ width: collapsed ? 80 : width }} className="relative shrink-0 flex flex-col pl-3 pr-2 pb-2 [transition:width_300ms_cubic-bezier(.2,0,0,1)]">
      {!collapsed && <ResizeHandle nav={ref} />}
      <div className="space-y-1">{getItems().map((i) => item(i.icon, i.label, activeFor(view, i.view), () => nav(i.view)))}</div>
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between pl-4 pr-1'} mt-4 mb-1`}>
        {!collapsed && <button className="text-title-sm text-on-surface-variant hover:text-on-surface" onClick={() => nav({ name: 'playlists' })}>{tr('playlists')}</button>}
        <IconButton icon="add" size="sm" title={tr('createPlaylist')} onClick={() => st.openDialog({ type: 'prompt', title: tr('newPlaylist'), label: tr('playlistName'), confirmLabel: tr('create'), onSubmit: (v) => nav({ name: 'playlist', id: st.createPlaylist(v) }) })} />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto space-y-1">
        {smartLists.map((l) => item('wand', l.name, view.name === 'smartlist' && view.id === l.id, () => nav({ name: 'smartlist', id: l.id })))}
        {playlists.map((p) =>
          item(p.folder ? 'folder' : 'queue_music', p.name, view.name === 'playlist' && view.id === p.id, () => nav({ name: 'playlist', id: p.id }),
            <span className="text-body-sm opacity-70">{p.trackIds.length}</span>,
            (e) => openMenuAt(e, [
              { label: tr('play'), icon: 'play_arrow', onClick: () => st.playTracks(p.trackIds, 0) },
              { label: tr('rename'), icon: 'edit', onClick: () => st.openDialog({ type: 'prompt', title: tr('renamePlaylist'), label: tr('playlistName'), initial: p.name, confirmLabel: tr('save'), onSubmit: (v) => st.renamePlaylist(p.id, v) }) },
              { label: tr('deletePlaylist'), icon: 'delete', danger: true, onClick: () => st.openDialog({ type: 'confirm', title: tr('deletePlaylistQ'), text: tr('deletePlaylistText', { name: p.name }), confirmLabel: tr('delete'), danger: true, onConfirm: () => st.deletePlaylist(p.id) }) },
            ])),
        )}
      </div>
      <div className="pt-2">{item('settings', tr('navSettings'), view.name === 'settings', () => nav({ name: 'settings' }))}</div>
    </nav>
  );
}
