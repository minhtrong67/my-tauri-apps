import { useEffect } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { listen } from "@tauri-apps/api/event";
import { FolderOpen } from "lucide-react";
import { activeDoc, closeDoc, gotoPage, openBytes, openPicker, printDoc, redoAnnot, saveDoc, setZoom, undoAnnot } from "./lib/actions";
import { launchFile, openPath, isTauri } from "./lib/native";
import { stepHit } from "./lib/search";
import { toast, useDoc, useLang, useStore, useT } from "./lib/store";
import { applyScheme, resolveDark, resolveSeed, watchSystemTheme } from "./lib/theme";
import { initWindow, onCloseRequest, setFullscreen, setWindowTitle } from "./lib/window";
import { AnnotBar, Toolbar, startPresent } from "./components/Toolbar";
import { Tabs } from "./components/Tabs";
import { Sidebar } from "./components/Sidebar";
import { Viewer } from "./components/Viewer";
import { Welcome } from "./components/Welcome";
import { DialogHost } from "./components/Dialogs";
import { TooltipHost } from "./components/Tooltip";
import { ToastHost } from "./components/Toasts";
import { BusyBar } from "./components/BusyBar";

const FONT_PX = { small: 14, medium: 16, large: 18 } as const;

export default function App() {
  const t = useT();
  const lang = useLang();
  const doc = useDoc();
  const settings = useStore((s) => s.settings);
  const present = useStore((s) => s.present);
  const dragging = useStore((s) => s.dragging);

  // theme (follows the system accent color when "system color" is on) + text size + language + animations
  useEffect(() => {
    const paint = () => applyScheme(resolveSeed(settings.autoColor, settings.seed), resolveDark(settings.themeMode));
    // Recoloring the whole UI while hundreds of elements run their own color transitions causes jank,
    // so transitions are paused for the two frames the swap takes.
    const root = document.documentElement;
    root.classList.add("theme-swap");
    const release = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-swap")));
    paint(); release();
    const offs: (() => void)[] = [];
    if (settings.themeMode === "system") offs.push(watchSystemTheme(paint));
    if (settings.autoColor) { // pick up a changed system accent when the user returns to the app
      addEventListener("focus", paint);
      offs.push(() => removeEventListener("focus", paint));
    }
    return () => offs.forEach((f) => f());
  }, [settings.themeMode, settings.seed, settings.autoColor]);
  useEffect(() => { document.documentElement.style.fontSize = FONT_PX[settings.fontSize] + "px"; }, [settings.fontSize]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { document.documentElement.dataset.anim = settings.animations ? "on" : "off"; }, [settings.animations]);
  useEffect(() => { setWindowTitle(doc ? `${doc.dirty ? "• " : ""}${doc.name} — Material PDF` : "Material PDF"); }, [doc?.name, doc?.dirty]);

  // window startup behaviour, launch file, drag & drop, close guard
  useEffect(() => {
    const unsubs: (() => void)[] = [];
    (async () => {
      await initWindow(useStore.getState().settings.startup);
      const f = await launchFile();
      if (f) await openBytes(await openPath(f));
      if (isTauri) {
        // a second launch ("Open with" while the app is running) forwards its file here
        unsubs.push(await listen<string>("open-file", async (e) => {
          try { await openBytes(await openPath(e.payload)); } catch { toast("openFailed"); }
        }));
        unsubs.push(await getCurrentWebview().onDragDropEvent(async (e) => {
          const p = e.payload;
          if (p.type === "enter" || p.type === "over") useStore.getState().setDragging(true);
          else if (p.type === "leave") useStore.getState().setDragging(false);
          else if (p.type === "drop") {
            useStore.getState().setDragging(false);
            for (const path of p.paths.filter((x) => /\.pdf$/i.test(x))) await openBytes(await openPath(path));
          }
        }));
      }
      await onCloseRequest(() => {
        if (!useStore.getState().docs.some((d) => d.dirty)) return false;
        useStore.getState().openDialog("quit"); return true;
      });
    })();
    // browser fallback drag & drop
    const over = (e: DragEvent) => { e.preventDefault(); useStore.getState().setDragging(true); };
    const leave = (e: DragEvent) => { if (!e.relatedTarget) useStore.getState().setDragging(false); };
    const drop = async (e: DragEvent) => {
      e.preventDefault(); useStore.getState().setDragging(false);
      for (const f of [...(e.dataTransfer?.files ?? [])].filter((x) => /\.pdf$/i.test(x.name)))
        await openBytes({ path: null, name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
    };
    if (!isTauri) { addEventListener("dragover", over); addEventListener("dragleave", leave); addEventListener("drop", drop); }
    return () => { unsubs.forEach((u) => u()); removeEventListener("dragover", over); removeEventListener("dragleave", leave); removeEventListener("drop", drop); };
  }, []);

  // keyboard shortcuts
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = useStore.getState(), d = activeDoc(), mod = e.ctrlKey || e.metaKey;
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
      if (s.dialog) return;
      if (mod && e.key.toLowerCase() === "o") { e.preventDefault(); openPicker(); return; }
      if (!d) return;
      if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); saveDoc(d, e.shiftKey); }
      else if (mod && e.key.toLowerCase() === "p") { e.preventDefault(); printDoc(d); }
      else if (mod && e.key.toLowerCase() === "f") { e.preventDefault(); s.setSidebar(true, "search"); }
      else if (mod && e.key.toLowerCase() === "w") { e.preventDefault(); closeDoc(d.id); }
      else if (mod && (e.key === "=" || e.key === "+")) { e.preventDefault(); setZoom(d.scale * 1.2); }
      else if (mod && e.key === "-") { e.preventDefault(); setZoom(d.scale / 1.2); }
      else if (mod && e.key === "0") { e.preventDefault(); s.patchDoc(d.id, { fit: "width" }); }
      else if (mod && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); e.shiftKey ? redoAnnot() : undoAnnot(); }
      else if (mod && e.key.toLowerCase() === "y" && !typing) { e.preventDefault(); redoAnnot(); }
      else if (e.key === "F3") { e.preventDefault(); stepHit(e.shiftKey ? -1 : 1); }
      else if (e.key === "F5") { e.preventDefault(); startPresent(); }
      else if (e.key === "Escape" && s.present) { s.setPresent(false); setFullscreen(false); }
      else if (e.key === "Escape" && s.tool !== "none") s.setTool("none");
      else if (!typing && !mod && (e.key === "ArrowRight" || (e.key === "PageDown" && s.settings.layout === "single") || e.key === "n")) gotoPage(d.page + 1);
      else if (!typing && !mod && (e.key === "ArrowLeft" || (e.key === "PageUp" && s.settings.layout === "single") || e.key === "p")) gotoPage(d.page - 1);
      else if (!typing && e.key === "Home" && !mod) gotoPage(0);
      else if (!typing && e.key === "End" && !mod) gotoPage(d.numPages - 1);
    };
    addEventListener("keydown", key);
    const fs = () => { if (!document.fullscreenElement && !isTauri) useStore.getState().setPresent(false); };
    document.addEventListener("fullscreenchange", fs);
    return () => { removeEventListener("keydown", key); document.removeEventListener("fullscreenchange", fs); };
  }, []);

  return (
    <div className={`app ${present ? "present" : ""}`}>
      {!present && <Toolbar doc={doc} />}
      {!present && <Tabs />}
      <div className="body">
        {doc ? (
          <>
            {!present && <AnnotBar doc={doc} />}
            {!present && <Sidebar doc={doc} />}
            <Viewer key={doc.id} doc={doc} />
            {present && <div className="present-hint">{t("exitPresent")}</div>}
          </>
        ) : <Welcome />}
      </div>
      <DialogHost />
      <TooltipHost />
      <ToastHost />
      <BusyBar />
      {dragging && <div className="drop-overlay"><div><FolderOpen size={48} /><b>{t("drop")}</b></div></div>}
    </div>
  );
}
