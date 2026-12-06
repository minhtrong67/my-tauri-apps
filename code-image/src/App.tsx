import { useCallback, useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Code2, Eye, FileUp, LogOut, Save, SlidersHorizontal, TriangleAlert, X } from "lucide-react";
import { flushPersist, useApp, type Design } from "./lib/store";
import { useEnv } from "./lib/env";
import { resolveLang, useT } from "./lib/i18n";
import { applyMaterial, useIsDark, useSeed } from "./lib/material";
import { bootWindow, closeApp, getSystemInfo, isTauri, readWindowState, revealFile, saveBlob, setMica, watchCloseRequest, watchWindow, type WinState } from "./lib/tauri";
import { useDesktopGuards } from "./lib/desktop";
import { toast } from "./lib/toast";
import { fileStamp, renderImage } from "./lib/export";
import { languageFromFile } from "./lib/highlight";
import { AppBar } from "./components/AppBar";
import { EditorPanel, MAX_FILE } from "./components/EditorPanel";
import { StylePanel } from "./components/StylePanel";
import { Preview } from "./components/Preview";
import { SettingsDialog } from "./components/SettingsDialog";
import { Toaster } from "./components/Toaster";
import { Btn, Modal, ScrollArea, cx } from "./components/ui";

type Tab = "code" | "preview" | "style";

const baseName = (d: Design) => d.fileName.trim().replace(/\.[^.]+$/, "").replace(/[^\w\-]+/g, "-") || "code-image";
const jpegBg = (d: Design) => (d.bgType === "solid" ? d.solid : d.bgType === "gradient" ? d.g1 : "#ffffff");
const setMicaClass = (on: boolean) => document.documentElement.classList.toggle("mica", on);

/** Save the window state the user will want back next time (only when "remember" is selected). */
function rememberWindow(s: WinState) {
  const st = useApp.getState();
  if (st.windowMode !== "remember") return;
  st.set({ winMax: s.max, ...(s.size ? { winSize: s.size } : {}) });
}

export default function App() {
  const t = useT();
  const { themeMode, fontScale, lang, showLeft, showRight, mica, windowMode } = useApp(
    useShallow((s) => ({ themeMode: s.themeMode, fontScale: s.fontScale, lang: s.lang, showLeft: s.showLeft, showRight: s.showRight, mica: s.mica, windowMode: s.windowMode }))
  );
  const micaSupported = useEnv((s) => s.micaSupported);
  const dark = useIsDark();
  const seed = useSeed();

  const canvasRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const dirty = useRef(false); // design changed since the last export / copy
  const micaKey = useRef(""); // last Mica state applied, so the same call is never repeated
  const [tab, setTab] = useState<Tab>("preview");
  const [showSettings, setShowSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [askClose, setAskClose] = useState(false);

  useDesktopGuards();

  // Theme: Material 3 palette from the seed (system accent in automatic mode)
  useEffect(() => { applyMaterial(seed, dark); }, [seed, dark]);
  useEffect(() => { document.documentElement.dataset.fs = fontScale; }, [fontScale]);
  useEffect(() => { document.documentElement.lang = resolveLang(lang); }, [lang]);

  // Startup: read system info, apply Mica, restore the window, then show it.
  useEffect(() => {
    let off = () => {};
    let dead = false;
    (async () => {
      const info = await getSystemInfo();
      const st = useApp.getState();
      useEnv.setState({ ready: true, accent: info.accent, micaSupported: info.mica });
      if (info.accent && info.accent !== st.autoSeed) st.set({ autoSeed: info.accent });
      if (info.mica && st.mica) {
        const ok = await setMica(true, st.themeMode);
        micaKey.current = `${st.mica}|${st.themeMode}`;
        setMicaClass(ok);
      }
      await bootWindow({ mode: st.windowMode, size: st.winSize, max: st.winMax });
      const un = await watchWindow(rememberWindow);
      if (dead) un(); else off = un;
    })();
    return () => { dead = true; off(); };
  }, []);

  // Mica on/off and theme changes after startup
  useEffect(() => {
    if (!micaSupported) return;
    const key = `${mica}|${themeMode}`;
    if (micaKey.current === key) return;
    micaKey.current = key;
    if (mica) setMica(true, themeMode).then(setMicaClass);
    else { setMicaClass(false); setMica(false, themeMode); }
  }, [mica, themeMode, micaSupported]);

  // Follow the system accent colour while the app is in use
  useEffect(() => {
    if (!isTauri()) return;
    let last = 0;
    const refresh = async () => {
      const now = Date.now();
      if (now - last < 1500 || !useApp.getState().autoColor) return;
      last = now;
      const { accent } = await getSystemInfo();
      if (accent && accent !== useEnv.getState().accent) useEnv.setState({ accent });
      if (accent && accent !== useApp.getState().autoSeed) useApp.getState().set({ autoSeed: accent });
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  // Switching to "remember window size" while the window is open: capture its state right away
  useEffect(() => {
    if (windowMode === "remember") readWindowState().then((s) => s && rememberWindow(s));
  }, [windowMode]);

  useEffect(() => useApp.subscribe((st, prev) => { if (st.design !== prev.design) dirty.current = true; }), []);

  const quit = useCallback(async () => {
    const s = await readWindowState();
    if (s) rememberWindow(s);
    flushPersist();
    await closeApp();
  }, []);
  useEffect(() => {
    let off = () => {};
    watchCloseRequest(() => { if (dirty.current) setAskClose(true); else quit(); }).then((u) => (off = u));
    const warn = (e: BeforeUnloadEvent) => { if (!isTauri() && dirty.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => { off(); window.removeEventListener("beforeunload", warn); };
  }, [quit]);

  const download = useCallback(async (): Promise<boolean> => {
    const node = canvasRef.current;
    if (!node || busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    let ok = false;
    try {
      const { design: d, askBeforeSave, saveDir } = useApp.getState();
      const ext = d.format === "jpeg" ? "jpg" : d.format;
      const blob = await renderImage(node, d.format, d.scale, jpegBg(d));
      const path = await saveBlob(blob, `${baseName(d)}-${fileStamp()}.${ext}`, askBeforeSave, saveDir);
      if (path) {
        ok = true;
        dirty.current = false;
        toast.success(t("imageSaved"), isTauri() ? { action: { label: t("showInFolder"), run: () => revealFile(path).catch(() => {}) } } : undefined);
      }
    } catch (e) { console.error(e); toast.error(t("exportFail")); }
    finally { busyRef.current = false; setBusy(false); }
    return ok;
  }, [t]);

  const copy = useCallback(async () => {
    const node = canvasRef.current;
    if (!node || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const { design: d } = useApp.getState();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": renderImage(node, "png", d.scale, jpegBg(d)) })]);
      setFlashKey((k) => k + 1);
      setCopied(true);
      dirty.current = false;
    } catch (e) { console.error(e); toast.error(t("copyFail")); }
    finally { busyRef.current = false; setBusy(false); }
  }, [t]);

  // "Copied" confirmation lives on the button itself, not in a toast
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(id);
  }, [copied, flashKey]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (e.key === ",") { e.preventDefault(); setShowSettings(true); }
      else if (key === "b") {
        e.preventDefault();
        const st = useApp.getState();
        if (e.altKey) st.set({ showRight: !st.showRight }); else st.set({ showLeft: !st.showLeft });
      }
      else if (key === "o") { e.preventDefault(); window.dispatchEvent(new Event("ci:open")); }
      else if (e.shiftKey && key === "c") { e.preventDefault(); copy(); }
      else if (key === "s") { e.preventDefault(); download(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [download, copy]);

  const setDesign = useApp.getState().setDesign;
  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (!f) return;
    if (f.size > MAX_FILE) { toast.warning(t("fileTooLarge")); return; }
    setDesign({ code: await f.text(), fileName: f.name, language: languageFromFile(f.name) ?? "auto" });
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "code", label: t("tabCode"), icon: <Code2 size={22} /> },
    { id: "preview", label: t("tabPreview"), icon: <Eye size={22} /> },
    { id: "style", label: t("tabStyle"), icon: <SlidersHorizontal size={22} /> },
  ];

  return (
    <div
      className="app-bg flex h-full flex-col text-on-surface"
      onDragOver={(e) => { e.preventDefault(); if (!dragging) setDragging(true); }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={onDrop}
    >
      <AppBar busy={busy} copied={copied} onDownload={download} onCopy={copy} onSettings={() => setShowSettings(true)} />

      <main className="flex min-h-0 flex-1 gap-3 px-3 pb-3 lg:px-4 lg:pb-4">
        <aside key={`c-${tab === "code"}`} className={cx("pane min-h-0 w-full flex-col overflow-hidden rounded-m3xl animate-slideIn lg:flex lg:shrink-0 lg:transition-[width,margin,opacity,visibility] lg:duration-500 lg:ease-emph",
          showLeft ? "lg:w-[340px] xl:w-[400px]" : "lg:invisible lg:-mr-3 lg:w-0 lg:opacity-0 xl:w-0", tab === "code" ? "flex" : "hidden")}>
          <div className="min-h-0 w-full flex-1 lg:w-[340px] xl:w-[400px]"><EditorPanel /></div>
        </aside>
        <section className={cx("pane min-h-0 min-w-0 flex-1 overflow-hidden rounded-m3xl lg:flex lg:flex-col", tab === "preview" ? "flex flex-col" : "hidden")}>
          <div className="min-h-0 flex-1"><Preview canvasRef={canvasRef} busy={busy} flashKey={flashKey} /></div>
          <div className="hidden shrink-0 pb-3 text-center text-xs text-on-surface-variant lg:block">{t("shortcuts")}</div>
        </section>
        <aside key={`s-${tab === "style"}`} className={cx("pane min-h-0 w-full overflow-hidden rounded-m3xl animate-slideIn lg:block lg:shrink-0 lg:transition-[width,margin,opacity,visibility] lg:duration-500 lg:ease-emph",
          showRight ? "lg:w-[320px] xl:w-[360px]" : "lg:invisible lg:-ml-3 lg:w-0 lg:opacity-0 xl:w-0", tab === "style" ? "block" : "hidden")}>
          <div className="h-full w-full lg:w-[320px] xl:w-[360px]"><ScrollArea className="h-full" label={t("scrollTop")}><StylePanel /></ScrollArea></div>
        </aside>
      </main>

      <nav className="pane-high grid h-20 shrink-0 grid-cols-3 lg:hidden">
        {tabs.map((x) => (
          <button key={x.id} onClick={() => setTab(x.id)} className="group flex flex-col items-center justify-center gap-1 text-xs text-on-surface-variant">
            <span className={cx("grid h-8 place-items-center rounded-full transition-all duration-500 ease-spring", tab === x.id ? "w-20 bg-secondary-container text-on-secondary-container" : "w-14 group-hover:bg-on-surface/8")}>{x.icon}</span>
            <span className={tab === x.id ? "font-medium text-on-surface" : ""}>{x.label}</span>
          </button>
        ))}
      </nav>

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-40 grid animate-fadeIn place-items-center bg-primary/15">
          <div className="flex animate-rise items-center gap-3 rounded-m3xl bg-primary-container px-6 py-4 text-on-primary-container shadow-e3">
            <FileUp /> {t("dropHint")}
          </div>
        </div>
      )}
      {busy && <div className="sr-only" role="status">{t("exporting")}</div>}
      <Toaster />
      {askClose && (
        <Modal onClose={() => setAskClose(false)} label={t("closeTitle")} className="w-full max-w-lg p-6">
          <div className="mb-4 grid h-14 w-14 place-items-center rounded-[40%_60%_55%_45%/55%_45%_60%_40%] bg-warning-container text-on-warning-container"><TriangleAlert size={26} /></div>
          <h2 className="text-xl font-medium text-on-surface">{t("closeTitle")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{t("closeMsg")}</p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Btn variant="tonal" icon={<X size={18} />} onClick={() => setAskClose(false)}>{t("cancel")}</Btn>
            <Btn variant="danger" icon={<LogOut size={18} />} onClick={quit}>{t("dontSave")}</Btn>
            <Btn variant="filled" icon={<Save size={18} className={busy ? "animate-pulse" : ""} />} disabled={busy} data-autofocus
              onClick={async () => { if (await download()) quit(); }}>{t("saveClose")}</Btn>
          </div>
        </Modal>
      )}
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}
    </div>
  );
}
