import { getCurrentWindow, Effect, EffectState } from "@tauri-apps/api/window";
import type { Lang } from "./i18n";

export type LangSetting = "system" | Lang;
/** "auto" follows the Windows accent color; anything else is a hex color. */
export const AUTO_ACCENT = "auto";
export const FALLBACK_ACCENT = "#0067C0";

export interface Settings {
  theme: "system" | "light" | "dark";
  accent: string;
  lang: LangSetting;
  startup: "remember" | "maximized";
}

export const defaultSettings: Settings = {
  theme: "system",
  accent: AUTO_ACCENT,
  lang: "system",
  startup: "remember",
};

export const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export const systemLang = (): Lang => (navigator.language.toLowerCase().startsWith("vi") ? "vi" : "en");
export const resolveLang = (l: LangSetting): Lang => (l === "system" ? systemLang() : l);

const HEX = /^#[0-9a-f]{6}$/i;

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem("ffi.settings") || "{}") as Partial<Settings>;
    const s = { ...defaultSettings, ...raw };
    // guard against stale or hand-edited values
    if (!["system", "light", "dark"].includes(s.theme)) s.theme = defaultSettings.theme;
    if (!["system", "en", "vi"].includes(s.lang)) s.lang = defaultSettings.lang;
    delete (s as Partial<Settings> & { effect?: unknown }).effect; // removed setting from older versions
    if (!["remember", "maximized"].includes(s.startup)) s.startup = defaultSettings.startup;
    if (s.accent !== AUTO_ACCENT && !HEX.test(s.accent)) s.accent = defaultSettings.accent;
    return s;
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem("ffi.settings", JSON.stringify(s));
}

/**
 * Apply the Mica backdrop to the native window. Resolves true when it is active.
 * On failure (Mica needs Windows 11) the caller falls back to a solid background,
 * because the window is transparent and would otherwise show the desktop through it.
 */
export async function applyMica(): Promise<boolean> {
  if (!inTauri) return true;
  try {
    await getCurrentWindow().setEffects({ effects: [Effect.Mica], state: EffectState.Active });
    return true;
  } catch (e) {
    console.warn("Mica is not available", e);
    return false;
  }
}

export async function applyNativeTheme(theme: Settings["theme"]) {
  if (!inTauri) return;
  try {
    await getCurrentWindow().setTheme(theme === "system" ? null : theme);
  } catch (e) {
    console.warn(e);
  }
}

let shown = false;
/** Show the (initially hidden) window after the first paint, so it never flashes at a wrong position. */
export async function showWindow() {
  if (!inTauri || shown) return;
  shown = true;
  try {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const w = getCurrentWindow();
    await w.show();
    await w.setFocus();
  } catch (e) {
    shown = false;
    console.warn(e);
  }
}
