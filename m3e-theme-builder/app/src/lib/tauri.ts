/* Thin wrappers around Tauri APIs. Everything degrades gracefully in a plain browser. */

export const isTauri = (): boolean => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export type WindowMode = "remember" | "maximized";

/** Shows the main window (it starts hidden so the first frame never flashes at the wrong size/color). */
export async function revealWindow(): Promise<void> {
  if (!isTauri()) return;
  try {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await getCurrentWindow().show();
  } catch (err) {
    console.warn("Could not show the window", err);
  }
}

/**
 * Tells the desktop shell which start-up behaviour is wanted. The shell stores the window size and
 * maximized state itself (in the app config folder) and restores them before the window is shown.
 * `apply` maximizes the window immediately.
 */
export async function setWindowMode(mode: WindowMode, apply: boolean): Promise<void> {
  if (!isTauri()) return;
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("set_window_mode", { mode, apply });
  } catch (err) {
    console.warn("Could not update the window mode", err);
  }
}

/** "#RRGGBB" from any CSS color string the browser understands, or null. */
function cssColorToHex(value: string): string | null {
  const m = value.match(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
  if (!m) return null;
  return "#" + [m[1], m[2], m[3]].map((n) => Math.min(255, Number(n)).toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** Browser fallback: the CSS `AccentColor` keyword (Chromium 123+, WebView2, WebKit). */
function cssAccent(): string | null {
  if (typeof document === "undefined" || !document.body) return null;
  try {
    if (!CSS.supports("color", "AccentColor")) return null;
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;color:AccentColor";
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return cssColorToHex(color);
  } catch {
    return null;
  }
}

/** The accent color of the user's device as "#RRGGBB", or null when it cannot be read. */
export async function getSystemAccent(): Promise<string | null> {
  if (isTauri()) {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const hex = await invoke<string | null>("system_accent");
      if (hex && /^#[0-9a-f]{6}$/i.test(hex)) return hex.toUpperCase();
    } catch {
      /* fall through to the CSS keyword */
    }
  }
  return cssAccent();
}

/** Saves a text file: native "Save as" dialog in the desktop app, a download in the browser. */
export async function saveTextFile(defaultName: string, content: string, ext: string): Promise<boolean> {
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const path = await save({ defaultPath: defaultName, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (!path) return false;
    const { writeTextFile } = await import("@tauri-apps/plugin-fs");
    await writeTextFile(path, content);
    return true;
  }
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = defaultName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** Saves binary data (e.g. a .zip): native "Save as" dialog in the desktop app, a download in the browser. */
export async function saveBinaryFile(defaultName: string, data: Uint8Array, ext: string, mime = "application/octet-stream"): Promise<boolean> {
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const path = await save({ defaultPath: defaultName, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (!path) return false;
    const { writeFile } = await import("@tauri-apps/plugin-fs");
    await writeFile(path, data);
    return true;
  }
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = defaultName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/** Opens an http(s) URL in the system browser (falls back to a new tab on the web). */
export async function openExternal(url: string): Promise<void> {
  if (!/^https?:\/\//i.test(url)) return;
  if (isTauri()) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
