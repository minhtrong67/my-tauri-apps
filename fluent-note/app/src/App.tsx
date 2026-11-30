import { useEffect, useState } from "react";
import { FileDown } from "./components/ui/icons";
import { AppBar } from "./components/AppBar";
import { TabStrip } from "./components/TabStrip";
import { Editor } from "./components/Editor";
import { StatusBar } from "./components/StatusBar";
import { SettingsDialog } from "./components/SettingsDialog";
import { CommandPalette, ConfirmDialog, GotoDialog } from "./components/Dialogs";
import { ToastHost } from "./components/ui/Controls";
import { TooltipHost } from "./components/ui/Tooltip";
import { useDocs, docName } from "./store/docs";
import { useSettings, getSettings } from "./store/settings";
import { useFind, useUi, toast } from "./store/ui";
import { handleShortcut } from "./lib/commands";
import { checkExternalChanges, confirmAllClosed, newTab, openPaths } from "./lib/actions";
import { markSessionReady, persistSession, restoreSession } from "./lib/session";
import { scheduleStatus } from "./lib/editorOps";
import { PhysicalPosition, PhysicalSize, availableMonitors, getCurrentWebview, isTauri, listen, startupFiles, win } from "./lib/tauri";
import { enableWindowEffect } from "./lib/appearance";
import { ZenTitleBar } from "./components/WindowControls";
import { ContextMenuHost } from "./components/ContextMenu";
import { useT, t } from "./lib/i18n";
import { cn, debounce } from "./lib/utils";

/** True when a window at this place would still be reachable (not left on a monitor that was unplugged). */
async function isReachable(x: number, y: number, width: number) {
  try {
    const monitors = await availableMonitors();
    if (!monitors.length) return true;
    return monitors.some((m) => x + width > m.position.x + 120 && x < m.position.x + m.size.width - 120 && y >= m.position.y - 8 && y < m.position.y + m.size.height - 80);
  } catch {
    return true;
  }
}

async function setupWindow() {
  const w = win();
  if (!w) return;
  const { windowMode, winState } = getSettings();
  try {
    if (windowMode === "maximized") await w.maximize();
    else if (winState) {
      // sizes are stored in physical pixels together with the scale they were measured at, so they survive a change of display scaling
      const scale = await w.scaleFactor();
      const ratio = winState.scale ? scale / winState.scale : 1;
      const maxW = Math.round(window.screen.availWidth * window.devicePixelRatio);
      const maxH = Math.round(window.screen.availHeight * window.devicePixelRatio);
      const width = Math.min(Math.round(winState.w * ratio), maxW);
      const height = Math.min(Math.round(winState.h * ratio), maxH);
      await w.setSize(new PhysicalSize(width, height));
      if (typeof winState.x === "number" && typeof winState.y === "number" && (await isReachable(winState.x, winState.y, width))) {
        await w.setPosition(new PhysicalPosition(winState.x, winState.y));
      } else {
        await w.center();
      }
      // maximize last, so "restore down" returns to the remembered size and place
      if (winState.maximized) await w.maximize();
    }
  } catch {
    /* the window keeps its default size */
  }
  // two frames: the first paint is done, so the window never flashes an empty frame
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await w.show();
  await w.setFocus();
}

function useWindowEvents() {
  useEffect(() => {
    const w = win();
    if (!w) return;
    const offs: Promise<() => void>[] = [];

    // remember size, position and maximized state (while maximized the last normal size is kept)
    const capture = async () => {
      if (getSettings().windowMode !== "remember") return;
      const [max, full, min] = await Promise.all([w.isMaximized(), w.isFullscreen(), w.isMinimized()]);
      if (full || min) return;
      const prev = getSettings().winState;
      if (max) {
        useSettings.getState().set({ winState: prev ? { ...prev, maximized: true } : { w: 1100, h: 720, maximized: true } });
      } else {
        const [size, pos, scale] = await Promise.all([w.innerSize(), w.outerPosition(), w.scaleFactor()]);
        useSettings.getState().set({ winState: { w: size.width, h: size.height, x: pos.x, y: pos.y, scale, maximized: false } });
      }
    };
    const saveSoon = debounce(() => void capture().catch(() => {}), 400);
    offs.push(w.onResized(saveSoon));
    offs.push(w.onMoved(saveSoon));

    offs.push(
      w.onCloseRequested(async (e) => {
        e.preventDefault();
        saveSoon.cancel();
        await capture().catch(() => {}); // the last resize may still be waiting for the timer
        if (await confirmAllClosed()) await w.destroy();
      }),
    );
    offs.push(w.onFocusChanged(({ payload }) => payload && void checkExternalChanges()));
    offs.push(
      listen<string[]>("open-files", async (e) => {
        const files = Array.isArray(e.payload) ? e.payload : [];
        if (files.length) await openPaths(files);
        await w.unminimize();
        await w.setFocus();
      }),
    );
    return () => offs.forEach((p) => p.then((f) => f()).catch(() => {}));
  }, []);
}

function useDragDrop(setDragging: (v: boolean) => void) {
  useEffect(() => {
    if (!isTauri) return;
    const off = getCurrentWebview().onDragDropEvent((e) => {
      const p = e.payload;
      if (p.type === "enter" || p.type === "over") setDragging(true);
      else if (p.type === "leave") setDragging(false);
      else if (p.type === "drop") {
        setDragging(false);
        if (p.paths.length) void openPaths(p.paths);
      }
    });
    return () => void off.then((f) => f());
  }, [setDragging]);
}

export default function App() {
  const tr = useT();
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const statusBar = useSettings((s) => s.statusBar);
  const vertical = useSettings((s) => s.tabLayout === "vertical");
  const zen = useUi((s) => s.zen);
  const integrated = useSettings((s) => s.titleBar === "integrated") && isTauri;
  const activeName = useDocs((s) => {
    const d = s.docs.find((x) => x.id === s.activeId);
    return d ? (d.dirty ? "● " : "") + docName(d) : "";
  });
  const lang = useSettings((s) => s.lang);

  useWindowEvents();
  useDragDrop(setDragging);

  // startup: restore tabs, open files passed on the command line, then reveal the window
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let files: string[] = [];
      if (isTauri) {
        // Windows 11: the window uses the native Mica backdrop, so the page background must be see-through
        await enableWindowEffect();
        files = await startupFiles().catch(() => []);
      }
      await restoreSession();
      if (files.length) await openPaths(files);
      const { docs, activeId } = useDocs.getState();
      if (!docs.length) newTab();
      else if (activeId === null) useDocs.setState({ activeId: docs[0].id });
      markSessionReady();
      if (cancelled) return;
      setReady(true);
      scheduleStatus();
      await setupWindow();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // window title
  useEffect(() => {
    const title = activeName ? `${activeName} - Fluent Note` : "Fluent Note";
    document.title = title;
    void win()?.setTitle(title);
  }, [activeName, lang]);

  // keyboard
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (handleShortcut(e)) return;
      const ui = useUi.getState();
      if (e.key === "Escape" && ui.zen && !ui.confirm && !ui.settingsOpen && !ui.gotoOpen && !ui.paletteOpen && !useFind.getState().open) {
        useUi.setState({ zen: false });
      }
    };
    document.addEventListener("keydown", key, true);
    // never let the webview show its own context menu / reload / zoom
    const ctx = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (!(el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement)) e.preventDefault();
    };
    document.addEventListener("contextmenu", ctx);
    return () => {
      document.removeEventListener("keydown", key, true);
      document.removeEventListener("contextmenu", ctx);
    };
  }, []);

  // keep drafts safe when the window is hidden or closed abruptly
  useEffect(() => {
    const flush = () => persistSession();
    const hidden = () => document.hidden && flush();
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);

  useEffect(() => {
    if (zen) toast.info(t("zen.hint"), { duration: 2600 });
  }, [zen]);

  return (
    <div className={cn("flex h-full flex-col bg-app transition-opacity duration-200", ready ? "opacity-100" : "opacity-0")}>
      {!zen && <AppBar />}
      {zen && integrated && <ZenTitleBar />}
      <div className={cn("flex min-h-0 flex-1", vertical && !zen ? "flex-row" : "flex-col")}>
        {!zen && <TabStrip />}
        <main
          className={cn(
            "fl-main flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-layer",
            vertical && !zen ? "fl-main-v" : "fl-main-h",
            zen
              ? "m-0 rounded-none"
              : cn(
                  "border border-stroke",
                  // horizontal tabs sit directly on top of the layer (the tab strip draws the top edge); vertical tabs sit beside it
                  vertical ? "mb-1 mr-2 mt-1 rounded-lg" : "mx-2 mb-1 rounded-b-lg border-t-0",
                ),
          )}
        >
          <Editor />
        </main>
      </div>
      {statusBar && !zen && <StatusBar />}
      {!statusBar && !zen && <div className="h-2 flex-none" />}

      <SettingsDialog />
      <GotoDialog />
      <CommandPalette />
      <ConfirmDialog />
      <ContextMenuHost />
      <ToastHost />
      <TooltipHost />

      {dragging && (
        <div className="anim-fade-in fixed inset-0 z-[160] grid place-items-center" style={{ background: "var(--fl-scrim)" }}>
          <div className="anim-pop-in flex flex-col items-center gap-3 rounded-lg border-2 border-dashed border-brand bg-dialog px-12 py-9 shadow-fl28">
            <FileDown size={36} strokeWidth={1.4} className="text-brand" />
            <p className="text-base font-semibold">{tr("drop.hint")}</p>
          </div>
        </div>
      )}
    </div>
  );
}
