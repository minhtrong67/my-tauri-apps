import { Component, useRef, useCallback, useEffect, useState, type ReactNode, lazy, Suspense } from "react";
import { Files, FolderHeart, Heart, Images, Settings as Gear, Image as ImageIcon, Upload, RefreshCw, PanelLeft } from "lucide-react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { app, confirmDialog, settings, setSetting, useApp, useSettings, useT, t } from "./lib/store";
import { applyMaterial, applyTheme, refreshSystemAccent, themeReady } from "./lib/theme";
import { resolveLang } from "./lib/i18n";
import { api, isTauri } from "./lib/tauri";
import { boot, openPath, setScope } from "./lib/actions";
import { cx } from "./lib/utils";
import { Gallery } from "./features/Gallery";
import { Viewer } from "./features/Viewer";
const Editor = lazy(() => import("./features/Editor").then((m) => ({ default: m.Editor })));
const SettingsDialog = lazy(() => import("./features/SettingsDialog").then((m) => ({ default: m.SettingsDialog })));
const BatchRenameDialog = lazy(() => import("./features/Dialogs").then((m) => ({ default: m.BatchRenameDialog })));
const DuplicatesDialog = lazy(() => import("./features/Dialogs").then((m) => ({ default: m.DuplicatesDialog })));
import { ConfirmHost, MenuHost, PromptHost, ToastHost, TooltipHost } from "./components/Overlays";
import { Btn, Tip } from "./components/ui";
import type { Scope } from "./lib/types";

class Boundary extends Component<{ children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: Error) { return { err: e.message }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="h-full grid place-items-center p-8 text-center bg-surface text-on-surface"><div className="max-w-sm space-y-4">
        <h1 className="text-2xl font-semibold">{t("err.title")}</h1><p className="text-on-surface-variant">{t("err.generic")}</p>
        <code className="block text-xs bg-surface-high rounded-lg p-3 break-all">{this.state.err}</code>
        <Btn kind="filled" icon={RefreshCw} onClick={() => location.reload()}>{t("err.retry")}</Btn></div></div>
    );
  }
}

function useTheme() {
  const theme = useSettings((s) => s.theme), accent = useSettings((s) => s.accent), size = useSettings((s) => s.fontSize);
  const lang = useSettings((s) => s.lang), reduce = useSettings((s) => s.reduceMotion), material = useSettings((s) => s.material);
  const [sysTick, setSysTick] = useState(0);
  useEffect(() => {
    const run = () => {
      const dark = applyTheme(theme, accent, size);
      applyMaterial(theme, material, dark).then((ok) => app.set({ materialOk: ok }));
    };
    run();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", run);
    return () => mq.removeEventListener("change", run);
  }, [theme, accent, size, material, sysTick]);
  // "Automatic" accent: read it from Windows now, and again whenever the window regains focus (the user may have changed it)
  useEffect(() => {
    if (accent !== "auto") return;
    const read = () => refreshSystemAccent().then((changed) => changed && setSysTick((n) => n + 1));
    read();
    window.addEventListener("focus", read);
    return () => window.removeEventListener("focus", read);
  }, [accent]);
  useEffect(() => { document.documentElement.lang = resolveLang(lang); document.documentElement.classList.toggle("reduce-motion", reduce); }, [lang, reduce]);
}

/** Asks before leaving the editor with unsaved changes. */
async function canLeave() {
  if (!app.get().editorDirty) return true;
  return confirmDialog({ title: t("ed.discardTitle"), desc: t("ed.discardDesc"), confirm: t("ed.discard"), kind: "danger" });
}

const NAV_MIN = 184, NAV_MAX = 360, NAV_DEFAULT = 232;

function Nav() {
  const tt = useT();
  const scope = useApp((s) => s.scope);
  const view = useApp((s) => s.view);
  const current = useApp((s) => s.current);
  const pref = useSettings((s) => s.navCompact);
  const navWidth = useSettings((s) => s.navWidth);
  const navRef = useRef<HTMLElement>(null);
  const [w, setW] = useState(window.innerWidth);
  useEffect(() => { const f = () => setW(window.innerWidth); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const compact = pref || w < 960;
  /* drag the right edge to resize the pane (double click resets it) */
  const startResize = (e: React.PointerEvent) => {
    const el = navRef.current;
    if (compact || !el) return;
    e.preventDefault();
    const startX = e.clientX, startW = navWidth;
    let width = startW;
    el.style.transition = "none";
    document.body.style.cursor = "col-resize";
    const move = (ev: PointerEvent) => { width = Math.min(NAV_MAX, Math.max(NAV_MIN, startW + ev.clientX - startX)); el.style.width = `${width}px`; };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.style.transition = "";
      document.body.style.cursor = "";
      setSetting("navWidth", Math.round(width));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const toggleNav = () => {
    const root = document.documentElement;
    root.dataset.navAnim = "1";
    setSetting("navCompact", !pref);
    window.setTimeout(() => { delete root.dataset.navAnim; window.dispatchEvent(new Event("fp-relayout")); }, 230);
  };
  const go = useCallback(async (sc: Scope) => { if (await canLeave()) { app.set({ editorDirty: false }); setScope(sc); } }, []);
  const items: { id: string; icon: typeof Images; label: string; on: boolean; run: () => void }[] = [
    { id: "all", icon: Images, label: tt("nav.gallery"), on: view === "gallery" && scope.kind === "all", run: () => go({ kind: "all" }) },
    { id: "fav", icon: Heart, label: tt("nav.favorites"), on: scope.kind === "fav" && view === "gallery", run: () => go({ kind: "fav" }) },
    { id: "alb", icon: FolderHeart, label: tt("nav.albums"), on: (scope.kind === "albums" || scope.kind === "album") && view === "gallery", run: () => go({ kind: "albums" }) },
    ...(current ? [{ id: "view", icon: ImageIcon, label: tt("nav.viewer"), on: false, run: () => app.set({ view: "viewer" }) }] : []),
  ];
  const extra = [
    { id: "dup", icon: Files, label: tt("nav.duplicates"), on: false, run: () => app.set({ dupOpen: true }) },
    { id: "set", icon: Gear, label: tt("nav.settings"), on: false, run: () => app.set({ settingsOpen: true }) },
  ];
  type It = (typeof items)[number];
  const Item = ({ it, row }: { it: It; row: boolean }) => (
    <Tip label={it.label} side={row ? "right" : "top"} disabled={row && !compact}>
      <button onClick={it.run} aria-current={it.on} aria-label={it.label}
        className={row ? cx("nav-item", it.on && "on") : cx("flex flex-col items-center gap-0.5 flex-1 py-1.5 rounded-md", it.on ? "text-accent" : "text-on-surface-variant")}>
        <it.icon size={row ? 18 : 20} strokeWidth={1.75} fill={it.on && it.id === "fav" ? "currentColor" : "none"} className="shrink-0" />
        {row ? <span className={cx("truncate whitespace-nowrap transition-opacity duration-150", compact && "opacity-0")}>{it.label}</span> : <span className="text-[.7rem] leading-3 truncate max-w-full">{it.label}</span>}
      </button>
    </Tip>
  );
  return (
    <>
      <nav ref={navRef} data-nav className="relative hidden md:flex flex-col shrink-0 overflow-hidden pb-2 pt-1 gap-0.5 transition-[width] duration-200 ease-fluent" style={{ width: compact ? 48 : navWidth, paddingInline: 3 }} aria-label="main">
        <div className="flex items-center h-10 mb-1 gap-1 pl-[5px]">
          <Tip label={tt("nav.toggle")} side="right"><button onClick={toggleNav} aria-label={tt("nav.toggle")} disabled={w < 960} className="btn btn-icon shrink-0"><PanelLeft size={18} strokeWidth={1.75} /></button></Tip>
          <img src="/icon.svg" alt="" className={cx("size-5 ml-1 shrink-0 transition-opacity duration-150", compact && "opacity-0")} draggable={false} /><span className={cx("font-semibold truncate whitespace-nowrap transition-opacity duration-150", compact && "opacity-0")}>{tt("app")}</span>
        </div>
        <div className="flex flex-col gap-0.5">{items.map((it) => <Item key={it.id} it={it} row />)}</div>
        <div className="flex-1" />
        <div className="flex flex-col gap-0.5">{extra.map((it) => <Item key={it.id} it={it} row />)}</div>
        {!compact && (
          <div role="separator" aria-orientation="vertical" aria-label={tt("nav.resize")} aria-valuenow={navWidth} aria-valuemin={NAV_MIN} aria-valuemax={NAV_MAX} tabIndex={0}
            onPointerDown={startResize} onDoubleClick={() => setSetting("navWidth", NAV_DEFAULT)}
            onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setSetting("navWidth", Math.min(NAV_MAX, Math.max(NAV_MIN, navWidth + (e.key === "ArrowRight" ? 16 : -16)))); } }}
            className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-primary/30 focus-visible:bg-primary/40 active:bg-primary/50 transition-colors" />
        )}
      </nav>
      <nav className="md:hidden shrink-0 order-last flex justify-around items-stretch px-2 pt-1 pb-[max(4px,env(safe-area-inset-bottom))] bg-layer border-t border-outline-variant" aria-label="main">
        {[...items.slice(0, 3), extra[1]].map((it) => <Item key={it.id} it={it} row={false} />)}
      </nav>
    </>
  );
}

function Shell() {
  useTheme();
  const tt = useT();
  const view = useApp((s) => s.view);
  const current = useApp((s) => s.current);
  const [drop, setDrop] = useState(false);
  /* Settings, rename and duplicate dialogs and the editor are separate chunks: loaded when the app is idle (or on first use), never during start-up */
  const [late, setLate] = useState(false);
  const settingsOpen = useApp((s) => s.settingsOpen), dupOpen = useApp((s) => s.dupOpen), selecting = useApp((s) => s.selecting);
  const dialogsMounted = late || settingsOpen || dupOpen || selecting;
  useEffect(() => {
    const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const go = () => { setLate(true); import("./features/Editor"); };
    const id = idle ? idle(go, { timeout: 3000 }) : window.setTimeout(go, 1500);
    return () => { if (!idle) clearTimeout(id); };
  }, []);

  useEffect(() => {
    boot();
    let raf = 0;
    Promise.race([themeReady, new Promise((r) => setTimeout(r, 500))]).then(() => { raf = requestAnimationFrame(() => requestAnimationFrame(() => { if (isTauri) api.showWindow().catch(() => {}); })); });
    const noCtx = (e: MouseEvent) => { const el = e.target as HTMLElement; if (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA") e.preventDefault(); };
    window.addEventListener("contextmenu", noCtx);
    let un: (() => void) | undefined;
    if (isTauri) getCurrentWebview().onDragDropEvent((e) => {
      const p = e.payload;
      if (p.type === "enter" || p.type === "over") setDrop(true);
      else if (p.type === "leave") setDrop(false);
      else if (p.type === "drop") { setDrop(false); if (p.paths[0]) openPath(p.paths[0]); }
    }).then((f) => (un = f));
    return () => { cancelAnimationFrame(raf); window.removeEventListener("contextmenu", noCtx); un?.(); };
  }, []);

  useEffect(() => {
    const title = view === "gallery" || !current ? tt("app") : `${current.split(/[\\/]/).pop()} - ${tt("app")}`;
    document.title = title;
    if (isTauri) getCurrentWindow().setTitle(title).catch(() => {}); // shown in the title bar and on the taskbar
  }, [view, current, tt]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.ctrlKey && e.key === ",") { e.preventDefault(); app.set({ settingsOpen: true }); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  void setSetting; void settings;

  return (
    <div className="h-full flex flex-col md:flex-row bg-app text-on-surface" style={{ ["--toast-bottom" as string]: view === "viewer" ? "10px" : "24px" }}>
      {view === "gallery" && <Nav />}
      <main data-layer={view === "gallery" ? "" : undefined} className={cx("flex-1 min-w-0 min-h-0 relative", view === "gallery" ? "overflow-hidden bg-layer border-t border-outline-variant md:border-l md:rounded-tl-lg" : "")}>
        <div className={view === "gallery" ? "h-full anim-fade" : "absolute inset-0 invisible pointer-events-none"} aria-hidden={view !== "gallery"}><Gallery /></div>
        {view === "viewer" && current && <div key="v" className="h-full anim-fade"><Viewer /></div>}
        {view === "editor" && current && <div key="e" className="h-full anim-fade"><Suspense fallback={null}><Editor /></Suspense></div>}
      </main>
      {drop && <div className="dropzone"><div className="flex flex-col items-center gap-3 text-accent anim-pop"><Upload size={48} strokeWidth={1.5} /><div className="text-2xl font-semibold">{tt("gal.drop")}</div></div></div>}
      <Suspense fallback={null}>{dialogsMounted && <><SettingsDialog /><BatchRenameDialog /><DuplicatesDialog /></>}</Suspense><ConfirmHost /><PromptHost /><MenuHost /><TooltipHost /><ToastHost />
    </div>
  );
}

export default function App() { return <Boundary><Shell /></Boundary>; }
