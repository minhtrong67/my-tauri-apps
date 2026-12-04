import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { open, save } from "@tauri-apps/plugin-dialog";
import { FolderPlus, Download, RotateCcw, RefreshCw, Settings as Gear, Eraser, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { api, type Item } from "./lib/api";
import { buildIco, downscale, toBase64 } from "./lib/ico";
import { luminance, renderDesign } from "./lib/render";
import { AUTO_ACCENT, FALLBACK_ACCENT, applyMica, applyNativeTheme, inTauri, loadSettings, resolveLang, saveSettings, showWindow, type Settings } from "./lib/settings";
import { loadPresets, normalizeDesign, savePresets } from "./lib/presets";
import { defaultDesign, type Design, type Preset } from "./lib/types";
import { confirmRestartExplorer } from "./lib/explorer";
import { LangCtx, Segmented, useT } from "./components/ui";
import FolderSidebar, { type View } from "./components/FolderSidebar";
import ApplyButton from "./components/ApplyButton";
import TooltipHost from "./components/Tooltip";
import Toast, { type ToastData } from "./components/Toast";
import { ASPECTS, loadScope, mergeDesign, saveScope, type Aspect } from "./lib/scope";
import FolderPanel from "./components/FolderPanel";
import IconPanel from "./components/IconPanel";
import TextPanel from "./components/TextPanel";
import PresetPanel from "./components/PresetPanel";
import SettingsDialog from "./components/SettingsDialog";

const HIST_KEY = "ffi.history";
function loadHist(): Item[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HIST_KEY) || "[]") as { path: string; name: string; design?: Design }[];
    return raw.map((h) => ({ path: h.path, name: h.name, isDir: true, customized: true, sel: false, design: h.design ? normalizeDesign(h.design) : undefined }));
  } catch {
    return [];
  }
}

type Tab = "folder" | "icon" | "text" | "presets";
const ACCENT_KEY = "ffi.accent.auto";
let toastSeq = 0;

/** Keep messages short: drop the "Error:" prefix and cut very long system errors. */
const brief = (e: unknown) => {
  const s = String(e instanceof Error ? e.message : e).replace(/^Error:\s*/, "");
  return s.length > 140 ? s.slice(0, 137) + "…" : s;
};

/** Large images would blow the localStorage quota, so they are dropped from the remembered design. */
const slim = (d?: Design) => (d && d.icon.image.length > 150_000 ? { ...d, icon: { ...d.icon, image: "" } } : d);

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  return (
    <LangCtx.Provider value={resolveLang(settings.lang)}>
      <Shell settings={settings} setSettings={setSettings} />
    </LangCtx.Provider>
  );
}

function Shell({ settings, setSettings }: { settings: Settings; setSettings: (s: Settings) => void }) {
  const t = useT();
  const [design, setDesign] = useState<Design>(defaultDesign);
  const [items, setItems] = useState<Item[]>(loadHist);
  const [view, setView] = useState<View>(() => (localStorage.getItem("ffi.view") === "grid" ? "grid" : "list"));
  const [scope, setScope] = useState<Aspect[]>(loadScope);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [icons, setIcons] = useState<Record<string, string>>({});
  const [iconVer, setIconVer] = useState(0);
  const [fallback, setFallback] = useState("");
  const [restarting, setRestarting] = useState(false);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;
  const [tab, setTab] = useState<Tab>("folder");
  const [showSettings, setShowSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [slow, setSlow] = useState(false);
  const [micaOk, setMicaOk] = useState(true);
  const [autoAccent, setAutoAccent] = useState(() => localStorage.getItem(ACCENT_KEY) || FALLBACK_ACCENT);
  const [presets, setPresets] = useState<Preset[]>(loadPresets);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const thumbRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const lastKey = useRef("");
  const [dragging, setDragging] = useState(false);
  const [sidebar, setSidebar] = useState(() => innerWidth >= 1100);
  const [sysDark, setSysDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);

  const dark = settings.theme === "dark" || (settings.theme === "system" && sysDark);
  const selected = useMemo(() => items.filter((i) => i.sel), [items]);

  const notify = useCallback((kind: "ok" | "err", text: string) => setToast({ id: ++toastSeq, kind, text }), []);
  const fail = useCallback((e: unknown) => notify("err", brief(e)), [notify]);
  const dismissToast = useCallback(() => setToast(null), []);
  const closeSettings = useCallback(() => setShowSettings(false), []);

  // ---- theme / accent / backdrop
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const h = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, []);

  // "Automatic" accent: read the Windows accent color now and whenever the window regains focus
  const refreshAccent = useCallback(async () => {
    if (!inTauri) return;
    try {
      const c = await api.accentColor();
      if (c) { localStorage.setItem(ACCENT_KEY, c); setAutoAccent(c); }
    } catch { /* keep the last known color */ }
  }, []);
  useEffect(() => { refreshAccent(); }, [refreshAccent]);

  const accent = settings.accent === AUTO_ACCENT ? autoAccent : settings.accent;
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle("dark", dark);
    r.lang = resolveLang(settings.lang);
    r.style.setProperty("--accent", accent);
    r.style.setProperty("--on-accent", luminance(accent) > 0.62 ? "#000000" : "#ffffff");
  }, [dark, accent, settings.lang]);
  useEffect(() => {
    document.documentElement.dataset.effect = micaOk ? "mica" : "none";
  }, [micaOk]);
  useEffect(() => { saveSettings(settings); }, [settings]);
  useEffect(() => { applyNativeTheme(settings.theme); }, [settings.theme]);
  useEffect(() => { if (inTauri) api.setStartupMode(settings.startup).catch(() => {}); }, [settings.startup]);

  // Mica backdrop; the window is revealed once it is ready. Mica follows the window theme on its own.
  useEffect(() => {
    let off = false;
    applyMica().then(async (ok) => {
      if (off) return;
      setMicaOk(ok); // no Mica (e.g. Windows 10): solid surfaces instead of a see-through window
      await showWindow();
    });
    return () => { off = true; };
  }, []);
  useEffect(() => {
    const id = setTimeout(showWindow, 2500); // safety net: never leave the window hidden
    return () => clearTimeout(id);
  }, []);
  useEffect(() => { savePresets(presets); }, [presets]);

  // ---- live preview: drawn straight onto canvases (no PNG encoding), one render per frame
  useEffect(() => {
    let off = false;
    const id = requestAnimationFrame(() => {
      renderDesign(design, 576).then((big) => {
        if (off) return;
        const pc = previewRef.current;
        if (pc) {
          const g = pc.getContext("2d")!;
          g.clearRect(0, 0, pc.width, pc.height);
          g.drawImage(big, 0, 0);
          const key = [design.style, design.fill, design.pattern, design.icon.enabled, design.icon.kind, design.icon.name, design.icon.badge, design.text.enabled].join("|");
          if (key !== lastKey.current) {
            if (lastKey.current) pc.animate([{ transform: "scale(.92)" }, { transform: "scale(1.04)", offset: 0.6 }, { transform: "scale(1)" }], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });
            lastKey.current = key;
          }
        }
        for (const sz of [64, 48, 32, 16]) {
          const el = thumbRefs.current[sz];
          if (!el) continue;
          const g = el.getContext("2d")!;
          g.clearRect(0, 0, el.width, el.height);
          g.drawImage(downscale(big, sz * 2), 0, 0);
        }
      });
    });
    return () => { off = true; cancelAnimationFrame(id); };
  }, [design]);

  // ---- pause decorative animation while the window is in the background
  useEffect(() => {
    const set = () => { document.documentElement.dataset.idle = String(document.hidden || !document.hasFocus()); };
    set();
    addEventListener("focus", set);
    addEventListener("blur", set);
    document.addEventListener("visibilitychange", set);
    return () => { removeEventListener("focus", set); removeEventListener("blur", set); document.removeEventListener("visibilitychange", set); };
  }, []);

  // ---- remember customized folders (only those carrying a custom icon are persisted)
  useEffect(() => {
    const save = () => {
      try {
        localStorage.setItem(HIST_KEY, JSON.stringify(itemsRef.current.filter((i) => i.customized).map((i) => ({ path: i.path, name: i.name, design: slim(i.design) }))));
      } catch (e) {
        console.warn("could not save folder history", e);
      }
    };
    const id = setTimeout(save, 300); // checkbox clicks and typing should not hit storage every time
    addEventListener("pagehide", save);
    return () => { clearTimeout(id); removeEventListener("pagehide", save); };
  }, [items]);
  useEffect(() => { localStorage.setItem("ffi.view", view); }, [view]);
  useEffect(() => { saveScope(scope); }, [scope]);
  useEffect(() => {
    renderDesign({ ...defaultDesign, icon: { ...defaultDesign.icon, enabled: false } }, 96).then((c) => setFallback(c.toDataURL()));
  }, []);

  // real thumbnails: read each customized folder's current .ico
  const customizedKey = items.filter((i) => i.customized).map((i) => i.path).join("|");
  useEffect(() => {
    if (!inTauri) return;
    const paths = itemsRef.current.filter((i) => i.customized).map((i) => i.path);
    if (!paths.length) { setIcons({}); return; }
    let off = false;
    api.icons(paths).then((r) => {
      if (off) return;
      const m: Record<string, string> = {};
      paths.forEach((p, i) => { if (r[i]) m[p] = r[i] as string; });
      setIcons(m);
    }).catch(() => {});
    return () => { off = true; };
  }, [customizedKey, iconVer]);
  useEffect(() => {
    // on launch, drop remembered folders that were deleted or no longer carry a custom icon
    if (!inTauri || !itemsRef.current.length) return;
    api.inspect(itemsRef.current.map((i) => i.path)).then((info) =>
      setItems((prev) => prev.filter((p) => { const i = info.find((x) => x.path === p.path); return !!i && i.isDir && i.customized; })),
    ).catch(() => {});
  }, []);

  // slow batches get a spinner on the Apply button; quick ones never flash it
  useEffect(() => {
    if (!busy) return setSlow(false);
    const id = setTimeout(() => setSlow(true), 250);
    return () => clearTimeout(id);
  }, [busy]);

  // ---- folders in / out
  const addPaths = useCallback(async (paths: string[]) => {
    if (!inTauri || !paths.length) return;
    const info = await api.inspect(paths);
    setItems((prev) => {
      const have = new Set(prev.map((i) => i.path.toLowerCase()));
      const add = info.filter((i) => i.isDir && !have.has(i.path.toLowerCase())).map((i) => ({ ...i, sel: true }));
      return [...prev, ...add];
    });
  }, []);

  useEffect(() => {
    if (!inTauri) return;
    api.launchPaths().then(addPaths).catch(() => {});
    const subs = [
      listen<string[]>("open-paths", (e) => addPaths(e.payload)),
      getCurrentWebview().onDragDropEvent((e) => {
        const p = e.payload;
        if (p.type === "enter" || p.type === "over") setDragging(true);
        else if (p.type === "leave") setDragging(false);
        else if (p.type === "drop") {
          setDragging(false);
          addPaths(p.paths);
        }
      }),
    ];
    return () => { subs.forEach((s) => s.then((un) => un())); };
  }, [addPaths]);

  const pickFolders = async () => {
    if (!inTauri) return notify("err", t("winOnly"));
    const r = await open({ directory: true, multiple: true });
    if (r) await addPaths(Array.isArray(r) ? r : [r]);
  };

  /** Re-read the real state from disk: update icon status and auto-remove folders that no longer exist. */
  const refreshAll = async () => {
    const cur = itemsRef.current;
    if (!inTauri || !cur.length) return;
    const info = await api.inspect(cur.map((i) => i.path));
    const by = new Map(info.map((i) => [i.path, i]));
    setItems((prev) => prev.filter((p) => by.get(p.path)?.isDir ?? true).map((p) => ({ ...p, customized: by.get(p.path)?.customized ?? p.customized })));
  };

  // coming back from File Explorer: folders may have been deleted, renamed or reset meanwhile
  const refreshRef = useRef(refreshAll);
  refreshRef.current = refreshAll;
  useEffect(() => {
    const check = () => { refreshRef.current().catch(() => {}); refreshAccent(); };
    addEventListener("focus", check);
    return () => removeEventListener("focus", check);
  }, [refreshAccent]);

  // ---- actions
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); } catch (e) { fail(e); } finally { setBusy(false); }
  };

  /** Apply `cur` to the selected folders. With a partial scope each folder keeps its own other settings. */
  const applyWith = (cur: Design, aspects: Aspect[]) =>
    run(async () => {
      if (!inTauri) return notify("err", t("winOnly"));
      if (!selected.length) return notify("err", t("nothingSelected"));
      if (!aspects.length) return notify("err", t("nothingSelected"));
      const encoded = new Map<string, string>();
      const applied = new Map<string, Design>();
      const errs: string[] = [];
      for (const f of selected) {
        const finalDesign = aspects.length === ASPECTS.length ? cur : mergeDesign(f.design ?? defaultDesign, cur, aspects);
        const key = JSON.stringify(finalDesign);
        let b64 = encoded.get(key);
        if (!b64) {
          b64 = toBase64(await buildIco(await renderDesign(finalDesign, 512)));
          encoded.set(key, b64);
        }
        try { await api.apply(f.path, b64); applied.set(f.path, finalDesign); } catch (e) { errs.push(`${f.name}: ${e}`); }
      }
      setItems((prev) => prev.map((p) => (applied.has(p.path) ? { ...p, design: applied.get(p.path) } : p)));
      await api.refreshShell([...applied.keys()]).catch(() => {});
      await refreshAll();
      setIconVer((v) => v + 1);
      if (errs.length) notify("err", brief(t("failedN", { n: errs.length, err: errs[0] })));
      else notify("ok", t("appliedN", { n: applied.size }));
    });

  /** Click a folder: show the design that was applied to it. */
  const openFolder = useCallback((i: Item) => {
    setActivePath(i.path);
    if (i.design) setDesign(normalizeDesign(i.design));
  }, []);

  const restartExplorer = async () => {
    if (!inTauri) return notify("err", t("winOnly"));
    try {
      if (await confirmRestartExplorer(t)) {
        setRestarting(true);
        setTimeout(() => setRestarting(false), 10000);
        notify("ok", t("explorerRestarting"));
      }
    } catch (e) {
      fail(e);
    }
  };

  const restore = () =>
    run(async () => {
      if (!inTauri) return notify("err", t("winOnly"));
      if (!selected.length) return notify("err", t("nothingSelected"));
      let ok = 0;
      const errs: string[] = [];
      const done: string[] = [];
      for (const f of selected) {
        try { await api.restore(f.path); ok++; done.push(f.path); } catch (e) { errs.push(`${f.name}: ${e}`); }
      }
      await api.refreshShell(done).catch(() => {});
      await refreshAll();
      setIconVer((v) => v + 1);
      if (errs.length) notify("err", brief(t("failedN", { n: errs.length, err: errs[0] })));
      else notify("ok", t("restoredN", { n: ok }));
    });

  const exportIco = () =>
    run(async () => {
      if (!inTauri) return notify("err", t("winOnly"));
      const path = await save({ defaultPath: "folder-icon.ico", filters: [{ name: "Icon", extensions: ["ico"] }] });
      if (!path) return;
      await api.saveBytes(path, toBase64(await buildIco(await renderDesign(design, 512))));
      notify("ok", t("exported", { name: path.split(/[\\/]/).pop() ?? path }));
    });

  const exportPresets = () =>
    run(async () => {
      if (!inTauri) return notify("err", t("winOnly"));
      const path = await save({ defaultPath: "custom-folder-icon-presets.json", filters: [{ name: "JSON", extensions: ["json"] }] });
      if (!path) return;
      await api.writeText(path, JSON.stringify(presets, null, 2));
    });

  const importPresets = () =>
    run(async () => {
      if (!inTauri) return notify("err", t("winOnly"));
      const path = await open({ multiple: false, filters: [{ name: "JSON", extensions: ["json"] }] });
      if (!path || Array.isArray(path)) return;
      try {
        const list = JSON.parse(await api.readText(path)) as Partial<Preset>[];
        if (!Array.isArray(list)) throw new Error();
        const add: Preset[] = list
          .filter((p) => p && typeof p.name === "string" && p.design)
          .map((p) => ({ id: crypto.randomUUID(), name: p.name as string, design: normalizeDesign(p.design as Design) }));
        setPresets((prev) => [...prev, ...add]);
        notify("ok", t("presetsImported", { n: add.length }));
      } catch {
        notify("err", t("invalidFile"));
      }
    });

  const tabs: { value: Tab; label: string }[] = [
    { value: "folder", label: t("tabFolder") },
    { value: "icon", label: t("tabIcon") },
    { value: "text", label: t("tabText") },
    { value: "presets", label: t("tabPresets") },
  ];

  return (
    <div className="relative flex h-full flex-col">
      {/* command bar */}
      <header className="enter-down flex items-center gap-2 px-3 py-2">
        <button className="btn btn-subtle btn-icon" data-tip={t("toggleFolders")} aria-label={t("toggleFolders")} aria-pressed={sidebar} onClick={() => setSidebar(!sidebar)}>
          {sidebar ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        </button>
        <img src="/icon.png" alt="" className="mr-1 h-6 w-6" draggable={false} />
        <h1 className="app-title m-0 mr-3 text-[14px] font-semibold">{t("appName")}</h1>
        <button className="btn" onClick={pickFolders} data-tip={t("addFolders")}><FolderPlus size={16} /><span className="btn-label">{t("addFolders")}</span></button>
        <ApplyButton count={selected.length} busy={slow} disabled={busy || !selected.length} scope={scope} onScope={setScope} onApply={() => applyWith(design, scope)} />
        <button className="btn" disabled={busy || !selected.length} onClick={restore} data-tip={t("restore")}><RotateCcw size={16} /><span className="btn-label">{t("restore")}</span></button>
        <button className="btn" onClick={() => setDesign(defaultDesign)} data-tip={t("resetDesign")}><Eraser size={16} /><span className="btn-label">{t("resetDesign")}</span></button>
        <button className="btn" disabled={busy} onClick={exportIco} data-tip={t("exportIco")}><Download size={16} /><span className="btn-label">{t("exportIco")}</span></button>
        <div className="flex-1" />
        <button className="btn btn-warn" disabled={restarting} onClick={restartExplorer} data-tip={t("restartExplorerDesc")}><RefreshCw size={16} /><span className="btn-label">{t("restartExplorer")}</span></button>
        <button className="btn btn-subtle btn-icon" data-tip={t("settings")} aria-label={t("settings")} onClick={() => setShowSettings(true)}><Gear size={18} /></button>
      </header>

      <div className="flex min-h-0 flex-1 gap-3 px-3 pb-3">
        {/* folders */}
        <div className="flex-none overflow-hidden transition-all duration-300 ease-out" style={{ width: sidebar ? 300 : 0, marginRight: sidebar ? 0 : -12, opacity: sidebar ? 1 : 0 }} aria-hidden={!sidebar} {...(sidebar ? {} : ({ inert: "" } as object))}>
          <FolderSidebar items={items} setItems={setItems} dragging={dragging} icons={icons} fallback={fallback} view={view} onView={setView} activePath={activePath} onOpen={openFolder} />
        </div>

        {/* preview */}
        <main className="card enter-pop flex min-w-0 flex-1 flex-col items-center justify-center gap-6 p-4">
          <div className="check-bg grid max-w-full place-items-center rounded-xl p-6" style={{ border: "1px solid var(--stroke)" }}>
            <canvas ref={previewRef} width={576} height={576} style={{ width: "min(288px, 100%)", aspectRatio: "1", height: "auto" }} className="preview-img" aria-label={t("preview")} />
          </div>
          <div className="flex items-end gap-6">
            {[64, 48, 32, 16].map((sz) => (
              <div key={sz} className="flex flex-col items-center gap-1.5">
                <canvas ref={(el) => { thumbRefs.current[sz] = el; }} width={sz * 2} height={sz * 2} style={{ width: sz, height: sz }} />
                <span className="text-[11px]" style={{ color: "var(--text2)" }}>{sz}px</span>
              </div>
            ))}
          </div>
        </main>

        {/* properties */}
        <aside className="card enter-right flex w-[360px] flex-none flex-col gap-3 p-3 min-[1300px]:w-[400px]">
          <Segmented value={tab} options={tabs} onChange={setTab} />
          <div key={tab} className="anim-tab min-h-0 flex-1 overflow-y-auto pr-1">
            {tab === "folder" && <FolderPanel design={design} onChange={setDesign} />}
            {tab === "icon" && <IconPanel design={design} onChange={setDesign} />}
            {tab === "text" && <TextPanel design={design} onChange={setDesign} />}
            {tab === "presets" && (
              <PresetPanel
                presets={presets}
                onPresets={setPresets}
                design={design}
                onLoad={(d) => setDesign(normalizeDesign(d))}
                onApplyPreset={(d) => applyWith(normalizeDesign(d), ASPECTS)}
                onReset={() => setDesign(defaultDesign)}
                onExport={exportPresets}
                onImport={importPresets}
              />
            )}
          </div>
        </aside>
      </div>

      {toast && <Toast key={toast.id} toast={toast} onClose={dismissToast} closeLabel={t("close")} />}

      <TooltipHost />
      {showSettings && <SettingsDialog settings={settings} autoAccent={autoAccent} onChange={setSettings} onClose={closeSettings} onError={fail} />}
    </div>
  );
}
