import { useEffect, useState } from 'react';
import { ScrollArea } from './ui/ScrollTop';
import { quickItems } from '../lib/quick';
import { FolderIcon } from './FolderIcon';
import { Clock, Command, FolderOpen, HardDrive, History, Home, Star, Tag, Trash2, Download, FileText, Image as ImageIcon, Music, Video, Monitor, X } from '../lib/icons';
import { useExplorer, navigate, openRecent, setActivePane } from '../store/explorer';
import { useSettings } from '../store/settings';
import { openModal, showMenu } from '../store/ui';
import { useT } from '../lib/i18n';
import { baseName, parentOf, pk } from '../lib/paths';
import { fmtDate, fmtSize } from '../lib/format';

/** Accent colour per well-known place (reuses the adaptive file-type colours, so it works in light and dark). */
const PLACE_ACCENT: Record<string, string> = { home: 'var(--pc-home)', desktop: 'var(--pc-desktop)', documents: 'var(--pc-documents)', downloads: 'var(--pc-downloads)', pictures: 'var(--pc-pictures)', music: 'var(--pc-music)', videos: 'var(--pc-videos)' };
import type { Drive, PaneId } from '../lib/types';
import { FileIcon } from './FileIcon';
import { sidebarMenuItems, tagLabel, TAGS } from '../lib/menus';
import { EmptyState } from './EmptyState';
import { Button, IconButton } from './ui/Buttons';
import { Segmented } from './ui/Controls';
import { api } from '../lib/api';
import type { LucideIcon } from '../lib/icons';

export const PLACE_ICON: Record<string, LucideIcon> = { home: Home, desktop: Monitor, documents: FileText, downloads: Download, pictures: ImageIcon, music: Music, videos: Video };
export const driveLabel = (d: Drive, t: (k: string) => string) => `${d.name || t('drive.local')} (${d.path.replace(/[\\/]+$/, '')})`;

export type DriveStyle = 'bar' | 'line' | 'ring' | 'gauge' | 'blocks' | 'tile';
export const DRIVE_STYLES: DriveStyle[] = ['bar', 'line', 'ring', 'gauge', 'blocks', 'tile'];

/** The capacity of a drive drawn in the style the user picked (This PC page > style switch). */
function UsageMeter({ style, used, full }: { style: DriveStyle; used: number; full: boolean }) {
  const col = full ? 'var(--error)' : used >= 75 ? 'var(--warning, #f7630c)' : 'var(--primary)';
  if (style === 'ring' || style === 'tile') {
    const big = style === 'tile'; const s = big ? 92 : 56; const r = 40;
    return (
      <svg viewBox="0 0 100 100" width={s} height={s} className="flex-none -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeOpacity=".14" strokeWidth="11" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={col} strokeWidth="11" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.max(used, used ? 1.5 : 0)} 100`} style={{ transition: 'stroke-dasharray .5s var(--ease-fast, ease)' }} />
        <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="rotate-90 origin-center" fill="currentColor" style={{ fontSize: 26, fontWeight: 600, transformBox: 'fill-box' }}>{used}%</text>
      </svg>
    );
  }
  if (style === 'gauge') {
    return (
      <svg viewBox="0 0 100 58" width="96" height="56" className="flex-none" aria-hidden>
        <path d="M 8 52 A 42 42 0 0 1 92 52" fill="none" stroke="currentColor" strokeOpacity=".14" strokeWidth="10" strokeLinecap="round" pathLength={100} />
        <path d="M 8 52 A 42 42 0 0 1 92 52" fill="none" stroke={col} strokeWidth="10" strokeLinecap="round" pathLength={100} strokeDasharray={`${used} 100`} style={{ transition: 'stroke-dasharray .5s var(--ease-fast, ease)' }} />
        <text x="50" y="50" textAnchor="middle" fill="currentColor" style={{ fontSize: 19, fontWeight: 600 }}>{used}%</text>
      </svg>
    );
  }
  if (style === 'blocks') {
    const on = Math.round(used / 10);
    return <span className="my-1.5 flex gap-[3px]" aria-hidden>{Array.from({ length: 10 }, (_, i) => <span key={i} className="h-2 flex-1 rounded-[2px]" style={{ background: i < on ? col : 'color-mix(in srgb, currentColor 14%, transparent)' }} />)}</span>;
  }
  if (style === 'line') return <span className="mt-1 block h-[3px] overflow-hidden rounded-full bg-on-surface/15" aria-hidden><span className="block h-full rounded-full transition-[width] duration-500 ease-fast" style={{ width: used + '%', background: col }} /></span>;
  return <span className="my-1.5 block h-1.5 overflow-hidden rounded-full bg-on-surface/15" aria-hidden><span className="block h-full rounded-full transition-[width] duration-500 ease-fast" style={{ width: used + '%', background: col }} /></span>;
}

export function DriveCard({ id, d, i = 0 }: { id: PaneId; d: Drive; i?: number }) {
  const t = useT(); const style = useSettings((s) => s.driveStyle);
  const used = d.total ? Math.round(((d.total - d.free) / d.total) * 100) : 0;
  const full = used >= 90;
  const ringed = style === 'ring' || style === 'gauge' || style === 'tile';
  const vertical = style === 'tile';
  return (
    <button type="button" data-drop-path={d.path} onClick={() => setActivePane(id)} onDoubleClick={() => void navigate(id, d.path)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void navigate(id, d.path); } }} onContextMenu={(e) => { e.preventDefault(); showMenu(sidebarMenuItems(id, d.path, d), e.clientX, e.clientY); }} title={d.path}
      className={`ripple anim-item card flex ${vertical ? 'flex-col items-center gap-3 p-5 text-center' : 'items-center gap-4 p-4 text-left'} transition-colors duration-100 hover:bg-surface-container-low focus:border-primary focus:bg-primary/10 focus:outline-none`} style={{ animationDelay: i * 30 + 'ms' }}>
      {ringed ? <UsageMeter style={style} used={used} full={full} /> : <HardDrive className="size-9 flex-none text-primary" strokeWidth={1.25} />}
      <span className="min-w-0 flex-1 self-stretch">
        <span className="block truncate">{driveLabel(d, t)}</span>
        {!ringed && <UsageMeter style={style} used={used} full={full} />}
        <span className={`block text-xs text-on-surface-variant ${ringed ? 'mt-0.5' : ''}`}>{t('drive.free', { free: fmtSize(d.free, true), total: fmtSize(d.total, true) })}</span>
      </span>
    </button>
  );
}

export function ThisPcPage({ id }: { id: PaneId }) {
  const t = useT(); const drives = useExplorer((s) => s.drives); const S = useSettings();
  return (
    <ScrollArea className="p-5">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h3 className="flex flex-1 items-center gap-2 text-sm font-semibold"><HardDrive className="size-4 text-primary" strokeWidth={1.75} />{t('sidebar.drives')}</h3>
        <Segmented ariaLabel={t('drive.style')} value={S.driveStyle} onChange={(v) => S.set({ driveStyle: v })} options={DRIVE_STYLES.map((v) => ({ value: v, label: t('drive.style.' + v) }))} />
      </div>
      <div className="grid gap-3" style={{ gridTemplateColumns: S.driveStyle === 'tile' ? 'repeat(auto-fill, minmax(12rem, 1fr))' : 'repeat(auto-fill, minmax(17rem, 1fr))' }}>{drives.map((d, i) => <DriveCard key={d.path} id={id} d={d} i={i} />)}</div>
    </ScrollArea>
  );
}


/** Full date and the current time with seconds, ticking every second (kept in its own component so only this text re-renders). */
function LiveClock() {
  const lang = useSettings((s) => s.lang); const tf = useSettings((s) => s.timeFmt);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const i = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(i); }, []);
  const loc = lang === 'vi' ? 'vi-VN' : 'en-US';
  const date = now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const time = now.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: tf === 'auto' ? undefined : tf === '12' });
  return <p className="flex flex-wrap items-baseline gap-x-3 text-sm text-on-surface-variant"><span className="capitalize">{date}</span><span className="font-semibold tabular-nums text-on-surface">{time}</span></p>;
}

function PlaceCard({ id, path, icon: Icon, label, sub, folder, accent = 'var(--primary)', i }: { id: PaneId; path: string; icon?: LucideIcon; label: string; sub: string; folder?: boolean; accent?: string; i: number }) {
  return (
    <button type="button" title={path} data-drop-path={path} onClick={() => { setActivePane(id); void navigate(id, path); }} onContextMenu={(e) => { e.preventDefault(); showMenu(sidebarMenuItems(id, path), e.clientX, e.clientY); }}
      className="ripple anim-item card group/p flex items-center gap-3 p-3 text-left transition-colors duration-100 hover:bg-surface-container-low" style={{ animationDelay: Math.min(i, 14) * 25 + 'ms' }}>
      {folder || !Icon ? <span className="grid size-10 flex-none place-items-center"><FolderIcon path={path} size={38} /></span>
        : <span className="grid size-10 flex-none place-items-center rounded-md" style={{ background: `color-mix(in oklab, ${accent} 14%, var(--surface-container))`, color: accent }}><Icon className="size-5" strokeWidth={1.6} /></span>}
      <span className="min-w-0"><span className="block truncate">{label}</span><span className="block truncate text-xs text-on-surface-variant">{sub}</span></span>
    </button>
  );
}
const H = ({ icon: I, children, extra, count }: { icon: LucideIcon; children: string; extra?: React.ReactNode; count?: number }) => (
  <h3 className="mt-7 mb-3 flex items-center gap-2 text-sm font-semibold first:mt-0"><I className="size-4 text-primary" strokeWidth={1.75} />{children}{!!count && <span className="rounded-full bg-on-surface/8 px-2 text-xs font-normal text-on-surface-variant tabular-nums">{count}</span>}<span className="flex-1" />{extra}</h3>
);

export function HomePage({ id }: { id: PaneId }) {
  const t = useT(); const places = useExplorer((s) => s.places); const drives = useExplorer((s) => s.drives);
  const S = useSettings();
  const parentLabel = (p: string) => parentOf(p) || t('place.thispc');
  const quick = quickItems(places, S.pinned, S.unpinned, S.quickOrder);
  const homePlace = places.find((p) => p.id === 'home');
  const shown = new Set([...(homePlace ? [pk(homePlace.path)] : []), ...quick.map((p) => pk(p.path))]);
  const frequent = Object.keys(S.frequent).filter((p) => !shown.has(pk(p))).sort((a, b) => S.frequent[b] - S.frequent[a]).slice(0, 8);
  const tagged = Object.keys(S.tags).length;
  const hour = new Date().getHours();
  const greet = t(hour < 5 || hour >= 18 ? 'home.greetEvening' : hour < 12 ? 'home.greetMorning' : 'home.greetAfternoon');
  const homePath = places.find((p) => p.id === 'home')?.path; const who = homePath ? baseName(homePath) : '';
  const free = drives.reduce((a, d) => a + (d.free || 0), 0);
  // recent files that were deleted or moved away disappear (checked when Home opens and whenever the window gets focus)
  useEffect(() => {
    const clean = () => {
      const cur = useSettings.getState().recent; if (!cur.length) return;
      void api.pathsExist(cur.map((r) => r.path)).then((ex) => { const now = useSettings.getState().recent; const keep = now.filter((r) => { const i = cur.findIndex((c) => c.path === r.path); return i < 0 || ex[i]; }); if (keep.length !== now.length) useSettings.getState().set({ recent: keep }); }).catch(() => {});
    };
    clean(); window.addEventListener('focus', clean); return () => window.removeEventListener('focus', clean);
  }, []);
  let k = 0;
  return (
    <ScrollArea className="p-5">
      <section className="anim-item relative mb-7 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low p-6 max-[620px]:p-5" style={{ backgroundImage: 'linear-gradient(120deg, color-mix(in oklab, var(--primary) 14%, transparent), transparent 60%)' }}>
        <div className="relative flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="min-w-0 flex-1 basis-64">
            <LiveClock />
            <h2 className="mt-0.5 truncate text-[1.75rem] leading-9 font-semibold">{greet}{who ? `, ${who}` : ''}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {drives.length > 0 && <span className="inline-flex items-center gap-1.5 rounded-md border border-outline-variant bg-surface px-2.5 py-1 text-xs"><HardDrive className="size-3.5 text-primary" strokeWidth={1.75} />{t('home.drivesFree', { n: drives.length, free: fmtSize(free, true) })}</span>}
              <span className="inline-flex items-center gap-1.5 rounded-md border border-outline-variant bg-surface px-2.5 py-1 text-xs"><Clock className="size-3.5 text-primary" strokeWidth={1.75} />{t('home.recentCount', { n: S.recent.length })}</span>
            </div>
          </div>
          <button type="button" onClick={() => openModal('palette')} className="btn btn-filled"><Command />{t('home.palette')}<kbd className="ml-1 rounded bg-on-primary/20 px-1.5 py-0.5 !text-on-primary">Ctrl+K</kbd></button>
        </div>
      </section>
      <H icon={Star} count={quick.length + (homePlace ? 1 : 0)}>{t('home.quick')}</H>
      <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(13.5rem, 1fr))' }}>
        {homePlace && <PlaceCard id={id} path={homePlace.path} icon={PLACE_ICON.home} accent={PLACE_ACCENT.home} label={baseName(homePlace.path)} sub={homePlace.path} i={k++} />}
        {quick.map((p) => p.placeId
          ? <PlaceCard key={p.key} id={id} path={p.path} icon={PLACE_ICON[p.placeId]} accent={PLACE_ACCENT[p.placeId]} label={t('place.' + p.placeId)} sub={p.path} i={k++} />
          : <PlaceCard key={p.key} id={id} path={p.path} folder label={baseName(p.path)} sub={parentLabel(p.path)} i={k++} />)}
      </div>
      {frequent.length > 0 && <><H icon={History} count={frequent.length}>{t('home.frequent')}</H>
        <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(13.5rem, 1fr))' }}>{frequent.map((p) => <PlaceCard key={p} id={id} path={p} label={baseName(p)} sub={parentLabel(p)} folder accent="var(--folder)" i={k++} />)}</div></>}
      {tagged > 0 && <><H icon={Tag}>{t('home.tags')}</H>
        <div className="flex flex-wrap gap-2">{TAGS.map((tg) => <span key={tg.id} className="flex items-center gap-2 rounded-md border border-outline-variant bg-surface-container-low px-3 py-1.5 text-sm"><i className="tag-dot !size-3" style={{ background: tg.color }} />{tagLabel(tg.id)}<b className="text-on-surface-variant">{Object.values(S.tags).filter((a) => a.includes(tg.id)).length}</b></span>)}</div></>}
      <H icon={Clock} count={S.recent.length} extra={S.recent.length > 0 && <Button tone="text" small icon={Trash2} label={t('home.clear')} onClick={() => S.set({ recent: [] })} />}>{t('home.recent')}</H>
      {S.recent.length ? (
        <div className="card overflow-hidden p-1">
          {S.recent.map((r, i) => {
            const e = { name: baseName(r.path), isDir: false };
            return (
              <div key={r.path} className="group/r flex items-center rounded-md transition-colors hover:bg-on-surface/5">
                <button type="button" title={r.path} onClick={() => void openRecent(r.path)} className="ripple anim-item grid min-w-0 flex-1 grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] items-center gap-4 rounded-md px-3 py-2 text-left max-[820px]:grid-cols-[minmax(0,1fr)_auto]" style={{ animationDelay: Math.min(i, 14) * 18 + 'ms' }}>
                  <span className="flex min-w-0 items-center gap-2.5"><FileIcon entry={e} size={20} /><span className="truncate">{e.name}</span></span>
                  <span className="truncate text-on-surface-variant max-[820px]:hidden">{parentOf(r.path)}</span>
                  <span className="text-on-surface-variant tabular-nums">{fmtDate(r.t, S.lang)}</span>
                </button>
                <IconButton icon={FolderOpen} label={t('home.openFolder')} small onClick={() => { setActivePane(id); const par = parentOf(r.path); if (par !== null) void navigate(id, par); }} className="opacity-0 transition-opacity group-hover/r:opacity-100 focus-visible:opacity-100" />
                <IconButton icon={X} label={t('home.remove')} small onClick={() => S.set({ recent: S.recent.filter((x) => x.path !== r.path) })} className="mr-1 opacity-0 transition-opacity group-hover/r:opacity-100 focus-visible:opacity-100" />
              </div>
            );
          })}
        </div>
      ) : <div className="card"><EmptyState kind="clock" title={t('home.noRecent')} /></div>}
      <H icon={HardDrive} count={drives.length}>{t('sidebar.drives')}</H>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(17rem, 1fr))' }}>{drives.map((d, i) => <DriveCard key={d.path} id={id} d={d} i={i} />)}</div>
    </ScrollArea>
  );
}
