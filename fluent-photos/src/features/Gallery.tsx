import { resolveLang } from "../lib/i18n";
import { ScrollTimeline, type TimelineMark } from "./ScrollTimeline";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle, ArrowLeft, Check, CheckSquare, Copy, FolderInput, FolderOpen, FolderPlus, Heart, Images, Layers, Library, ListChecks, Pencil, RefreshCw, Search, Trash2, X, ImagePlus,
  Eye, FolderSearch, FilePenLine, MoveRight, Files, FolderHeart, SquareStack, ArrowUpDown, FileType, Folder, Rows3,
} from "lucide-react";
import { app, settings, setSetting, showMenu, t, useApp, userData, useSettings, useT, type MenuItem } from "../lib/store";
import { api, isTauri, pickImages, reveal, src } from "../lib/tauri";
import {
  addToAlbum, chooseFolder, copyImage, copyText, createAlbum, deleteAlbum, deleteFiles, loadLibrary, loadScopeEntries, openEditor, openPath, openViewer, refresh,
  removeFromAlbum, renameAlbum, renameDialog, setFavs, setScope, sortList, toggleFav, transferTo, isFav,
} from "../lib/actions";
import type { Entry, SortKey } from "../lib/types";
import { clamp, cx, extOf, fmtSize } from "../lib/utils";
import { Btn, Chip, EmptyState, IconBtn, Spinner, Tip } from "../components/ui";
import { Select } from "../components/Select";

/* ---------------- thumbnails: small queue so scrolling never floods the backend ---------------- */
const cache = new Map<string, string>();
const queue: (() => void)[] = [];
let running = 0;
const pump = () => {
  while (running < 3 && queue.length) { running++; const job = queue.pop()!; job(); }
};
function useThumb(e: Entry, size: number) {
  const key = `${e.path}|${e.mtime}|${size}`;
  const [url, setUrl] = useState<string | null>(cache.get(key) ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    if (cache.has(key)) { setUrl(cache.get(key)!); return; }
    setUrl(null);
    let alive = true;
    const job = () => {
      api.thumb(e.path, size)
        .then((p) => { const u = src(p); cache.set(key, u); if (cache.size > 4000) cache.delete(cache.keys().next().value as string); if (alive) setUrl(u); })
        .catch(() => { if (alive) setFailed(true); })
        .finally(() => { running--; pump(); });
    };
    if (!alive) return;
    queue.push(job); pump();
    return () => { alive = false; const i = queue.indexOf(job); if (i >= 0) queue.splice(i, 1); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return { url: url ?? (failed ? src(e.path, e.mtime) : null), failed };
}

const Tile = memo(function Tile({ e, size, sel, fav, onClick, onCtx, onToggle, onFav, w, h, i }: {
  e: Entry; size: number; sel: boolean; fav: boolean; w: number; h: number; i: number;
  onClick: (e: Entry, ev: React.MouseEvent) => void; onCtx: (e: Entry, ev: React.MouseEvent) => void; onToggle: (e: Entry, shift: boolean) => void; onFav: (e: Entry) => void;
}) {
  const { url } = useThumb(e, size);
  const tt = useT();
  return (
    <div className={cx("tile", sel && "sel")} style={{ width: w, height: h, animationDelay: `${(i % 24) * 18}ms` }}
      onClick={(ev) => onClick(e, ev)} onContextMenu={(ev) => onCtx(e, ev)} role="button" tabIndex={0}
      onKeyDown={(ev) => { if (ev.key === "Enter") onClick(e, ev as unknown as React.MouseEvent); if (ev.key === " ") { ev.preventDefault(); onToggle(e, ev.shiftKey); } }}>
      {url ? <img src={url} alt={e.name} loading="lazy" decoding="async" draggable={false} onLoad={(ev) => (ev.currentTarget.style.opacity = "1")} style={{ opacity: 0 }} /> : <div className="skeleton absolute inset-0" />}
      <button className="check" aria-label="select" onClick={(ev) => { ev.stopPropagation(); onToggle(e, ev.shiftKey); }}><Check size={16} strokeWidth={3} /></button>
      <button className={cx("fav", fav && "on")} aria-label={tt(fav ? "fav.remove" : "fav.add")} onClick={(ev) => { ev.stopPropagation(); onFav(e); }}><Heart size={16} fill={fav ? "currentColor" : "none"} /></button>
      <div className="cap">{e.name}</div>
    </div>
  );
});

/* ---------------- date grouping ---------------- */
const monthFmt = new Map<string, Intl.DateTimeFormat>();
const labelCache = new Map<string, string>();
/** "November 2026" in the app language (cached). */
function monthYear(d: Date, lang: string): string {
  const key = `${lang}|${d.getFullYear()}-${d.getMonth()}`;
  let l = labelCache.get(key);
  if (!l) {
    let f = monthFmt.get(lang);
    if (!f) { f = new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-US", { month: "long", year: "numeric" }); monthFmt.set(lang, f); }
    l = f.format(d); labelCache.set(key, l);
  }
  return l;
}
/** Day-group heading for a timestamp. Cheap on purpose: it runs once per picture whenever the list is regrouped. */
function groupLabel(ms: number, lang: string, today: number, now: Date): string {
  const d = new Date(ms);
  const dayMs = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = Math.round((today - dayMs) / 864e5);
  if (diff <= 0) return t("date.today");
  if (diff === 1) return t("date.yesterday");
  if (diff < 7) return t("date.week");
  if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) return t("date.month");
  return monthYear(d, lang);
}

type Row = { kind: "head"; label: string; count: number; key: string } | { kind: "row"; items: Entry[]; key: string; start: number };

export function Gallery() {
  const tt = useT();
  const lang = resolveLang(useSettings((s) => s.lang));
  const tile = useSettings((s) => s.tile);
  const sort = useSettings((s) => s.sort);
  const group = useSettings((s) => s.group);
  const scope = useApp((s) => s.scope);
  const entries = useApp((s) => s.entries);
  const scopeEntries = useApp((s) => s.scopeEntries);
  const loading = useApp((s) => s.loading);
  const loaded = useApp((s) => s.loaded);
  const selection = useApp((s) => s.selection);
  const selecting = useApp((s) => s.selecting);
  const search = useApp((s) => s.search);
  const folder = useApp((s) => s.folder);
  const format = useApp((s) => s.format);
  const dir = useApp((s) => s.dir);
  const favs = userData.use((s) => s.favs);
  const albums = userData.use((s) => s.albums);

  useEffect(() => { loadScopeEntries(); }, [scope, favs.length, albums]); // eslint-disable-line react-hooks/exhaustive-deps

  const base = scope.kind === "all" ? entries : scopeEntries;
  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    let l = base;
    if (q) l = l.filter((e) => e.name.toLowerCase().includes(q));
    if (folder) l = l.filter((e) => e.folder === folder);
    if (format) l = l.filter((e) => extOf(e.name) === format);
    if (scope.kind === "album") {
      const al = albums.find((a) => a.id === scope.id);
      l = l.filter((e) => al?.paths.includes(e.path));
    } else if (scope.kind === "fav") l = l.filter((e) => favs.includes(e.path));
    return sortList(l);
  }, [base, search, folder, format, sort, scope, favs, albums]); // eslint-disable-line react-hooks/exhaustive-deps

  const folders = useMemo(() => [...new Set(base.map((e) => e.folder))].sort(), [base]);
  const formats = useMemo(() => [...new Set(base.map((e) => extOf(e.name)))].sort(), [base]);
  const selSet = useMemo(() => new Set(selection), [selection]);
  const favSet = useMemo(() => new Set(favs), [favs]);

  /* layout */
  const box = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  const [height, setHeight] = useState(600);
  const [top, setTop] = useState(0);
  useEffect(() => {
    const el = scroller.current; if (!el) return;
    let raf = 0;
    const measure = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (el.clientWidth > 0 && app.get().view === "gallery") { setWidth(el.clientWidth); setHeight(el.clientHeight); } }); };
    // while the navigation pane animates, the grid keeps its layout and is measured once afterwards
    const ro = new ResizeObserver(() => { if (!document.documentElement.dataset.navAnim) measure(); });
    ro.observe(el); setWidth(el.clientWidth); setHeight(el.clientHeight);
    window.addEventListener("fp-relayout", measure);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); window.removeEventListener("fp-relayout", measure); };
  }, [loaded, list.length === 0]);

  const gap = 8, pad = 20;
  const cols = Math.max(width < 640 ? 2 : 1, Math.floor((width - pad * 2 + gap) / (tile + gap)));
  const cell = Math.floor((width - pad * 2 - gap * (cols - 1)) / cols);
  const rowH = cell + gap, headH = 52;

  /* grouping depends on the list only; the column count (window / sidebar width) must not trigger it again */
  const groups = useMemo(() => {
    if (!group || !sort.startsWith("date")) return [{ label: "", items: list, start: 0 }];
    const now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const out: { label: string; items: Entry[]; start: number }[] = [];
    let cur = "";
    list.forEach((e, i) => {
      const l = groupLabel(e.mtime, lang, today, now);
      if (!out.length || l !== cur) { cur = l; out.push({ label: l, items: [], start: i }); }
      out[out.length - 1].items.push(e);
    });
    return out;
  }, [list, group, sort, lang]);

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    const flat = !group || !sort.startsWith("date");
    for (const gr of groups) {
      if (!flat) out.push({ kind: "head", label: gr.label, count: gr.items.length, key: `h-${gr.label}-${gr.start}` });
      for (let i = 0; i < gr.items.length; i += cols) out.push({ kind: "row", items: gr.items.slice(i, i + cols), key: `${flat ? "all" : `r-${gr.label}-${gr.start}`}-${i}`, start: gr.start + i });
    }
    return out;
  }, [groups, cols, group, sort]);

  /* folder filter options: one pass over the list, and only when the list or language changes (not on every scroll step) */
  const folderOpts = useMemo(() => {
    const count = new Map<string, number>();
    for (const e of base) count.set(e.folder, (count.get(e.folder) ?? 0) + 1);
    return [{ value: "", label: tt("gal.allFolders") }, ...folders.map((f) => ({ value: f, label: f.split(/[\\/]/).filter(Boolean).pop() || f, hint: String(count.get(f) ?? 0) }))];
  }, [base, folders, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const offsets = useMemo(() => {
    const o: number[] = []; let y = pad;
    for (const r of rows) { o.push(y); y += r.kind === "head" ? headH : rowH; }
    return { o, total: y + pad };
  }, [rows, rowH]);

  const visible = useMemo(() => {
    const from = top - 400, to = top + height + 400;
    const out: { r: Row; y: number }[] = [];
    for (let i = 0; i < rows.length; i++) {
      const y = offsets.o[i], h = rows[i].kind === "head" ? headH : rowH;
      if (y + h < from) continue;
      if (y > to) break;
      out.push({ r: rows[i], y });
    }
    return out;
  }, [rows, offsets, top, height, rowH]);

  /* month ticks for the scroll bar: where each month (and year) starts, in pixels from the top */
  const marks = useMemo<TimelineMark[]>(() => {
    if (!sort.startsWith("date")) return [];
    const out: TimelineMark[] = [];
    let last = -1, lastYear = -1;
    rows.forEach((r, ri) => {
      if (r.kind !== "row") return;
      const d = new Date(r.items[0].mtime), key = d.getFullYear() * 12 + d.getMonth();
      if (key === last) return;
      last = key;
      const y = d.getFullYear();
      out.push({ y: ri === 0 ? 0 : offsets.o[ri], label: monthYear(d, lang), year: y !== lastYear ? String(y) : null });
      lastYear = y;
    });
    return out;
  }, [rows, offsets, sort, lang]);

  /* coming back from the viewer: keep the scroll position, and bring the last viewed picture into view */
  const view = useApp((s) => s.view), current = useApp((s) => s.current);
  const prevView = useRef(view);
  useEffect(() => {
    const el = scroller.current;
    if (view === "gallery" && prevView.current !== "gallery" && current && el) {
      const idx = list.findIndex((e) => e.path === current);
      const ri = idx < 0 ? -1 : rows.findIndex((r) => r.kind === "row" && idx >= r.start && idx < r.start + r.items.length);
      if (ri >= 0) {
        const y = offsets.o[ri];
        if (y < el.scrollTop || y + rowH > el.scrollTop + el.clientHeight) el.scrollTop = Math.max(0, y - el.clientHeight / 2 + rowH / 2);
      }
    }
    if (view === "gallery" && prevView.current !== "gallery") window.dispatchEvent(new Event("fp-relayout")); // the window may have been resized meanwhile
    prevView.current = view;
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  /* selection */
  const lastSel = useRef<number>(-1);
  const toggle = useCallback((e: Entry, shift: boolean) => {
    const idx = list.findIndex((x) => x.path === e.path);
    let next: string[];
    if (shift && lastSel.current >= 0) {
      const [a, b] = [Math.min(lastSel.current, idx), Math.max(lastSel.current, idx)];
      next = [...new Set([...app.get().selection, ...list.slice(a, b + 1).map((x) => x.path)])];
    } else {
      const s = app.get().selection;
      next = s.includes(e.path) ? s.filter((p) => p !== e.path) : [...s, e.path];
    }
    lastSel.current = idx;
    app.set({ selection: next, selecting: next.length > 0 });
  }, [list]);

  const open = useCallback((e: Entry, ev: React.MouseEvent) => {
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey || app.get().selecting) { toggle(e, ev.shiftKey); return; }
    openViewer(e.path, list.map((x) => x.path));
  }, [list, toggle]);

  const ctxMenu = useCallback((e: Entry, ev: React.MouseEvent) => {
    ev.preventDefault();
    const s = app.get();
    const targets = s.selection.includes(e.path) && s.selection.length > 1 ? s.selection : [e.path];
    const multi = targets.length > 1;
    const items: MenuItem[] = [
      { label: t("act.open"), icon: Eye, run: () => openViewer(e.path, list.map((x) => x.path)), disabled: multi },
      { label: t("act.edit"), icon: FilePenLine, run: () => { openViewer(e.path, list.map((x) => x.path)); openEditor(); }, disabled: multi },
      { divider: true },
      { label: isFav(e.path) && !multi ? t("fav.remove") : t("fav.add"), icon: Heart, run: () => (multi ? setFavs(targets, true) : toggleFav(e.path)) },
      { label: t("alb.addTo"), icon: FolderHeart, run: () => pickAlbum(targets) },
      { divider: true },
      { label: t("act.copyImage"), icon: Copy, run: () => copyImage(e.path), disabled: multi },
      { label: t("act.copyPath"), icon: Files, run: () => copyText(e.path), disabled: multi },
      { label: t("act.copyTo"), icon: FolderInput, run: () => transferTo(targets, false) },
      { label: t("act.moveTo"), icon: MoveRight, run: () => transferTo(targets, true) },
      { label: t("act.reveal"), icon: FolderSearch, run: () => reveal(e.path), disabled: multi },
      { label: t("rename"), icon: Pencil, run: () => renameDialog(e.path), disabled: multi },
      { divider: true },
      ...(s.scope.kind === "album" ? [{ label: t("alb.removeFrom"), icon: X, run: () => removeFromAlbum((s.scope as { id: string }).id, targets) } as MenuItem] : []),
      { label: t("delete"), icon: Trash2, danger: true, run: () => deleteFiles(targets) },
    ];
    showMenu(items, { x: ev.clientX, y: ev.clientY });
  }, [list]);

  /* keyboard */
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (app.get().view !== "gallery" || app.get().settingsOpen) return; // the gallery stays mounted behind the viewer
      const el = ev.target as HTMLElement;
      if (ev.ctrlKey && ev.key.toLowerCase() === "f") { ev.preventDefault(); const s = document.querySelector<HTMLInputElement>("[data-search]"); s?.focus(); s?.select(); return; }
      if (ev.ctrlKey && ev.key.toLowerCase() === "o") { ev.preventDefault(); chooseFolder(); return; }
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
      if (ev.ctrlKey && ev.key.toLowerCase() === "a") { ev.preventDefault(); app.set({ selection: list.map((e) => e.path), selecting: true }); }
      else if (ev.key === "Escape" && app.get().selection.length) app.set({ selection: [], selecting: false });
      else if (ev.key === "Delete" && app.get().selection.length) deleteFiles(app.get().selection);
      else if (ev.key === "F5") { ev.preventDefault(); refresh(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [list]);

  const onFav = useCallback((e: Entry) => toggleFav(e.path), []);
  const scrollToTop = () => scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  const title = scope.kind === "fav" ? tt("nav.favorites") : scope.kind === "album" ? albums.find((a) => a.id === scope.id)?.name ?? "" : dir ? dir.split(/[\\/]/).filter(Boolean).pop() ?? tt("gal.title") : tt("gal.title");

  if (scope.kind === "albums") return <AlbumsPage />;

  const sortOpts = (["date-desc", "date-asc", "name-asc", "name-desc", "size-desc", "size-asc"] as SortKey[]).map((v) => ({ value: v, label: tt(`sort.${v}` as never) }));
  const filtered = search || folder || format;

  return (
    <div className="h-full flex flex-col min-w-0">
      {/* top bar */}
      <header className="shrink-0 px-5 pt-4 pb-2 flex flex-col gap-3">
        {selecting ? (
          <div className="flex items-center gap-2 h-14 px-3 rounded-lg bg-primary-container text-on-surface anim-pop">
            <IconBtn icon={X} label={tt("gal.clearSel")} kbd="Esc" onClick={() => app.set({ selection: [], selecting: false })} />
            <span className="font-semibold text-lg flex-1 truncate">{tt("selected.n", { n: selection.length })}</span>
            <div className="flex items-center gap-0.5 overflow-x-auto">
              <IconBtn icon={CheckSquare} label={tt("gal.selectAll")} kbd="Ctrl+A" onClick={() => app.set({ selection: list.map((e) => e.path) })} />
              <IconBtn icon={Heart} label={tt("fav.add")} onClick={() => setFavs(selection, true)} />
              <IconBtn icon={FolderHeart} label={tt("alb.addTo")} onClick={() => pickAlbum(selection)} />
              <IconBtn icon={FolderInput} label={tt("act.copyTo")} onClick={() => transferTo(selection, false)} />
              <IconBtn icon={MoveRight} label={tt("act.moveTo")} onClick={() => transferTo(selection, true)} />
              <IconBtn icon={Rows3} label={tt("act.batchRename")} onClick={() => import("./Dialogs").then((m) => m.openBatchRename(selection))} />
              <IconBtn icon={Trash2} label={tt("delete")} kbd="Del" onClick={() => deleteFiles(selection)} className="!text-error" />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-h-14">
            {scope.kind !== "all" && <IconBtn icon={ArrowLeft} label={tt("back")} onClick={() => setScope(scope.kind === "album" ? { kind: "albums" } : { kind: "all" })} />}
            <div className="min-w-0 mr-1">
              <h1 className="text-[1.75rem] leading-9 font-semibold truncate">{title}</h1>
              <p className="text-xs text-on-surface-variant font-medium">{list.length === 1 ? tt("photo.1") : tt("photos.n", { n: list.length.toLocaleString() })}{filtered ? ` / ${base.length.toLocaleString()}` : ""}</p>
            </div>
            <label className="relative flex-1 max-w-md ml-auto min-w-[8rem]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
              <input data-search className="field pl-9 pr-8" value={search} placeholder={tt("gal.search")} onChange={(e) => app.set({ search: e.target.value })} />
              {search && <button aria-label={tt("close")} className="absolute right-2 top-1/2 -translate-y-1/2 size-6 grid place-items-center rounded-md hover:bg-on-surface/10" onClick={() => app.set({ search: "" })}><X size={16} /></button>}
            </label>
            <div className="flex items-center gap-0.5">
              <IconBtn icon={ListChecks} label={tt("gal.selectMode")} onClick={() => app.set({ selecting: true })} />
              {isTauri && <IconBtn icon={RefreshCw} label={tt("gal.refresh")} kbd="F5" onClick={() => refresh()} />}
              <IconBtn icon={FolderOpen} label={tt("gal.openFolder")} onClick={chooseFolder} />
              <IconBtn icon={ImagePlus} label={tt("gal.openFiles")} onClick={async () => { const f = await pickImages(); if (f.length) openPath(f[0]); }} />
            </div>
          </div>
        )}
        {/* filter row */}
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={sort} onChange={(v) => setSetting("sort", v)} options={sortOpts} className="w-44 shrink-0 !text-[.8rem]" label={tt("gal.sort")} icon={<ArrowUpDown size={15} className="text-on-surface-variant" />} />
          <Select value={folder} onChange={(v) => app.set({ folder: v })} className="w-44 shrink-0 !text-[.8rem]" label={tt("gal.folder")} icon={<Folder size={15} className="text-on-surface-variant" />}
            options={folderOpts} />
          <Select value={format} onChange={(v) => app.set({ format: v })} className="w-44 shrink-0 !text-[.8rem]" label={tt("gal.format")} icon={<FileType size={15} className="text-on-surface-variant" />}
            options={[{ value: "", label: tt("gal.allFormats") }, ...formats.map((f) => ({ value: f, label: f.toUpperCase() }))]} />
          <Chip icon={Layers} on={group && sort.startsWith("date")} onClick={() => setSetting("group", !group)}>{tt("gal.group")}</Chip>
          <div className="hidden sm:flex items-center gap-2 ml-auto pl-2 shrink-0">
            <Tip label={tt("gal.size")}><SquareStack size={16} className="text-on-surface-variant" /></Tip>
            <input type="range" min={120} max={340} step={10} value={tile} onChange={(e) => setSetting("tile", +e.target.value)} className="!w-28" style={{ "--p": `${((tile - 120) / 220) * 100}%` } as React.CSSProperties} aria-label={tt("gal.size")} />
          </div>
        </div>
      </header>

      {/* body */}
      <div className="relative flex-1 min-h-0">
      <div ref={scroller} onScroll={(e) => setTop(e.currentTarget.scrollTop)} className={cx("absolute inset-0 overflow-y-auto no-scrollbar", selecting && "selecting")}>
        {!loaded || (loading && !entries.length) ? (
          <div className="h-full grid place-items-center"><div className="flex flex-col items-center gap-3 text-on-surface-variant"><Spinner size={36} /><span className="text-sm font-medium">{tt("gal.scanning")}</span></div></div>
        ) : list.length === 0 ? (
          filtered ? <EmptyState icon={Search} title={tt("gal.noResults")}><Btn kind="tonal" icon={X} onClick={() => app.set({ search: "", folder: "", format: "" })}>{tt("reset")}</Btn></EmptyState>
          : scope.kind === "fav" ? <EmptyState icon={Heart} title={tt("fav.empty")} desc={tt("fav.empty.desc")} />
          : scope.kind === "album" ? <EmptyState icon={FolderHeart} title={tt("alb.emptyAlbum")} />
          : <EmptyState icon={Images} title={tt("gal.empty.title")} desc={tt("gal.empty.desc")}>
              <Btn kind="filled" icon={FolderOpen} onClick={chooseFolder}>{tt("gal.openFolder")}</Btn>
              <Btn kind="tonal" icon={Library} onClick={loadLibrary}>{tt("gal.library")}</Btn>
            </EmptyState>
        ) : (
          <div ref={box} className="relative" style={{ height: offsets.total }}>
            {visible.map(({ r, y }) => r.kind === "head" ? (
              <div key={r.key} className="absolute left-0 right-0 flex items-end gap-3 pb-2" style={{ top: y, height: headH, paddingLeft: pad }}>
                <h2 className="text-lg font-semibold leading-6">{r.label}</h2><span className="text-xs text-on-surface-variant font-semibold pb-0.5">{r.count}</span>
              </div>
            ) : (
              <div key={r.key} className="absolute left-0 right-0 flex" style={{ top: y, height: rowH, paddingLeft: pad, gap }}>
                {r.items.map((e, i) => (
                  <Tile key={e.path} e={e} size={tile > 220 ? 480 : 320} w={cell} h={cell} i={r.start + i} sel={selSet.has(e.path)} fav={favSet.has(e.path)} onClick={open} onCtx={ctxMenu} onToggle={toggle} onFav={onFav} />
                ))}
              </div>
            ))}
          </div>
        )}
        {top > 600 && (
          <div className="sticky bottom-5 float-right mr-7 z-10 anim-pop"><IconBtn icon={ArrowLeft} label={tt("ui.scrollTop")} tone="tonal" className="!rotate-90 shadow-e3" onClick={scrollToTop} /></div>
        )}
      </div>
      <ScrollTimeline scroller={scroller} top={top} total={offsets.total} height={height} marks={marks} />
      </div>
    </div>
  );
}

export function pickAlbum(paths: string[]) {
  const { albums } = userData.get();
  const show = (): void => {
    showMenu([
      ...albums.map((a) => ({ label: a.name, icon: FolderHeart, run: () => addToAlbum(a.id, paths) } as MenuItem)),
      ...(albums.length ? [{ divider: true } as MenuItem] : []),
      { label: t("alb.new"), icon: FolderPlus, run: async () => { const a = await createAlbum(paths); if (a) loadScopeEntries(); } },
    ], { x: innerWidth / 2 - 100, y: innerHeight / 2 - 120 });
  };
  show();
}

/* ---------------- Albums page ---------------- */
function AlbumsPage() {
  const tt = useT();
  const albums = userData.use((s) => s.albums);
  const scopeEntries = useApp((s) => s.scopeEntries);
  const byPath = useMemo(() => new Map(scopeEntries.map((e) => [e.path, e])), [scopeEntries]);
  return (
    <div className="h-full overflow-y-auto p-4 pb-8">
      <div className="flex items-center gap-3 min-h-14 mb-3">
        <h1 className="text-[1.75rem] leading-9 font-semibold flex-1">{tt("nav.albums")}</h1>
        <Btn kind="filled" icon={FolderPlus} onClick={() => createAlbum()}>{tt("alb.new")}</Btn>
      </div>
      {albums.length === 0 ? <EmptyState icon={FolderHeart} title={tt("alb.empty")} desc={tt("alb.empty.desc")}><Btn kind="filled" icon={FolderPlus} onClick={() => createAlbum()}>{tt("alb.new")}</Btn></EmptyState> : (
        <div className="grid gap-4 stagger" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))" }}>
          {albums.map((a, i) => {
            const covers = a.paths.map((p) => byPath.get(p)).filter(Boolean).slice(0, 4) as Entry[];
            return (
              <div key={a.id} style={{ ["--i" as string]: i }} className="group relative text-left">
                <button onClick={() => setScope({ kind: "album", id: a.id })} className="block w-full text-left">
                  <div className="aspect-square rounded-lg overflow-hidden bg-surface-high grid grid-cols-2 grid-rows-2 gap-0.5 transition-shadow duration-150 group-hover:shadow-e3">
                    {[0, 1, 2, 3].map((k) => covers[k] ? <CoverImg key={k} e={covers[k]} /> : <div key={k} className="bg-surface-highest grid place-items-center">{k === 0 && !covers.length && <FolderHeart className="text-on-surface-variant/50" size={34} />}</div>)}
                  </div>
                  <div className="mt-2 px-1"><div className="font-semibold truncate">{a.name}</div><div className="text-xs text-on-surface-variant">{a.paths.length === 1 ? tt("photo.1") : tt("photos.n", { n: a.paths.length })}</div></div>
                </button>
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <IconBtn sm icon={Pencil} label={tt("alb.rename")} tone="tonal" onClick={() => renameAlbum(a.id)} />
                  <IconBtn sm icon={Trash2} label={tt("alb.delete")} tone="tonal" onClick={() => deleteAlbum(a.id)} className="!text-error" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
function CoverImg({ e }: { e: Entry }) {
  const { url } = useThumb(e, 320);
  return url ? <img src={url} className="size-full object-cover" alt="" /> : <div className="skeleton" />;
}
