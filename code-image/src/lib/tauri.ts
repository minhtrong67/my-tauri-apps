import { invoke } from "@tauri-apps/api/core";
import { currentMonitor, Effect, getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";
import { downloadDir, join } from "@tauri-apps/api/path";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeFile } from "@tauri-apps/plugin-fs";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import type { ThemeMode, WindowMode } from "./store";
import { LANGUAGES } from "./constants";

export const isTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const MIN_W = 400;
const MIN_H = 560;

export interface SystemInfo { accent: string | null; mica: boolean }

/** Windows accent colour + whether the Mica backdrop is available. Never throws. */
export async function getSystemInfo(): Promise<SystemInfo> {
  if (!isTauri()) return { accent: null, mica: false };
  try { return await invoke<SystemInfo>("system_info"); } catch { return { accent: null, mica: false }; }
}

export interface WinState { size: { w: number; h: number } | null; max: boolean }

/** Current window state in logical pixels. The size is only reported for a normal (restored) window. */
export async function readWindowState(): Promise<WinState | null> {
  if (!isTauri()) return null;
  try {
    const w = getCurrentWindow();
    if ((await w.isMinimized()) || (await w.isFullscreen())) return null;
    if (await w.isMaximized()) return { size: null, max: true };
    const [s, f] = await Promise.all([w.innerSize(), w.scaleFactor()]);
    return { size: { w: Math.round(s.width / f), h: Math.round(s.height / f) }, max: false };
  } catch { return null; }
}

/** Keep a remembered size inside the current monitor's work area and above the minimum. */
async function fitToScreen(size: { w: number; h: number }) {
  let { w, h } = size;
  try {
    const m = await currentMonitor();
    if (m) {
      w = Math.min(w, Math.floor(m.workArea.size.width / m.scaleFactor));
      h = Math.min(h, Math.floor(m.workArea.size.height / m.scaleFactor));
    }
  } catch { /* keep the stored size */ }
  return { w: Math.max(MIN_W, w), h: Math.max(MIN_H, h) };
}

/**
 * Restore the window the way the user chose, then reveal it. The window is created hidden
 * (no white flash, no visible resize); a timer guarantees it is never left hidden.
 */
export async function bootWindow(o: { mode: WindowMode; size: { w: number; h: number } | null; max: boolean }) {
  if (!isTauri()) return;
  const w = getCurrentWindow();
  const safety = window.setTimeout(() => { w.show().catch(() => {}); }, 2500);
  try {
    if (o.mode === "maximized") {
      await w.maximize();
    } else {
      if (o.size && o.size.w >= MIN_W && o.size.h >= MIN_H) {
        const s = await fitToScreen(o.size);
        await w.setSize(new LogicalSize(s.w, s.h));
        await w.center();
      }
      if (o.max) await w.maximize();
    }
  } catch (e) { console.error("window restore failed", e); }
  finally {
    window.clearTimeout(safety);
    await w.show().catch(() => {});
    await w.setFocus().catch(() => {});
  }
}

/** Calls `cb` (debounced) whenever the user resizes, maximizes or restores the window. */
export async function watchWindow(cb: (s: WinState) => void) {
  if (!isTauri()) return () => {};
  let timer: number | undefined;
  const un = await getCurrentWindow().onResized(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(async () => { const s = await readWindowState(); if (s) cb(s); }, 350);
  });
  return () => { window.clearTimeout(timer); un(); };
}

/**
 * Turn the Mica backdrop on/off and keep the window frame in step with the app theme.
 * Resolves to true when Mica is active (the page may then use translucent surfaces).
 */
export async function setMica(on: boolean, mode: ThemeMode): Promise<boolean> {
  if (!isTauri()) return false;
  const w = getCurrentWindow();
  try {
    await w.setTheme(mode === "system" ? null : mode);
    if (on) { await w.setEffects({ effects: [Effect.Mica] }); return true; }
    await w.clearEffects();
  } catch (e) { console.error("window effect failed", e); }
  return false;
}

export async function saveBlob(blob: Blob, name: string, ask: boolean, dir: string | null = null): Promise<string | null> {
  if (!isTauri()) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return name;
  }
  const ext = name.split(".").pop() ?? "png";
  const base = dir || (await downloadDir());
  let path: string | null;
  if (ask) {
    path = await save({ defaultPath: await join(base, name), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (!path) return null;
  } else {
    path = await join(base, name);
  }
  await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
  return path;
}

export async function pickCodeFile(): Promise<{ name: string; text: string } | null> {
  if (!isTauri()) return null;
  const path = await open({
    multiple: false,
    filters: [
      { name: "Code", extensions: LANGUAGES.flatMap((l) => l.exts) },
      { name: "All", extensions: ["*"] },
    ],
  });
  if (!path || Array.isArray(path)) return null;
  const text = await readTextFile(path);
  return { name: path.split(/[\\/]/).pop() ?? "code.txt", text };
}

/** Let the user pick the default save folder. */
export async function pickFolder(): Promise<string | null> {
  if (!isTauri()) return null;
  const p = await open({ directory: true, multiple: false });
  return typeof p === "string" ? p : null;
}

export async function revealFile(path: string) {
  if (isTauri()) await revealItemInDir(path);
}

/** Intercept the window close button. `onRequest` is called instead of closing; call `closeApp()` to really quit. */
export async function watchCloseRequest(onRequest: () => void) {
  if (!isTauri()) return () => {};
  return getCurrentWindow().onCloseRequested((e) => { e.preventDefault(); onRequest(); });
}

export async function closeApp() {
  if (isTauri()) await getCurrentWindow().destroy();
  else window.close();
}
