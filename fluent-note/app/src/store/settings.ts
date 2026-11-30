import { create } from "zustand";
import { DEFAULT_SEED, LEGACY_SEEDS, isHex } from "../lib/theme";
import { FONTS, type FontId } from "../lib/fonts";
import { readJson, writeJson, clamp } from "../lib/utils";

export type ThemeMode = "light" | "dark" | "system";
export type TextSize = "small" | "medium" | "large";
/** "system" follows the language of the device */
export type Lang = "system" | "en" | "vi";
export type WindowMode = "remember" | "maximized";
export type TabLayout = "horizontal" | "vertical";
/** Windows 11 backdrop material behind the window */
export const SIDEBAR_MIN = 160;
export const SIDEBAR_MAX = 420;
export const SIDEBAR_DEFAULT = 224;
export type WindowEffect = "mica" | "micaAlt" | "acrylic" | "frosted" | "liquid";
/** "integrated": menus and window buttons live in our own title bar; "native": the standard Windows title bar */
export type TitleBar = "integrated" | "native";

export interface WinState {
  /** inner size in physical pixels, and the display scale it was measured at (so it can be re-scaled on another screen) */
  w: number;
  h: number;
  scale?: number;
  /** outer position in physical pixels */
  x?: number;
  y?: number;
  maximized: boolean;
}

export interface Settings {
  /** settings schema version (used for one-time migrations) */
  v: number;
  theme: ThemeMode;
  seed: string;
  lang: Lang;
  font: FontId;
  textSize: TextSize;
  wrap: boolean;
  lineNumbers: boolean;
  windowEffect: WindowEffect;
  titleBar: TitleBar;
  /** width of the side tab list, in px */
  sidebarWidth: number;
  /** follow the Windows accent colour (the chosen colour is used when Windows does not report one) */
  systemAccent: boolean;
  statusBar: boolean;
  spellcheck: boolean;
  restore: boolean;
  autosave: boolean;
  tabLayout: TabLayout;
  windowMode: WindowMode;
  winState: WinState | null;
  zoom: number;
  /** default folder offered by the "Save" dialog (null = the system default / last used folder) */
  saveDir: string | null;
}

export const SETTINGS_VERSION = 4;
export const SETTINGS_KEY = "fluent-note.settings";

// 16 px is the Fluent body size (14 px text = 0.875rem), so Tailwind's rem scale lands exactly on Fluent's type ramp.
export const TEXT_SIZE_PX: Record<TextSize, number> = { small: 14, medium: 16, large: 18 };


export const defaults = (): Settings => ({
  v: SETTINGS_VERSION,
  theme: "system",
  seed: DEFAULT_SEED,
  lang: "system",
  font: "system",
  textSize: "medium",
  wrap: true,
  lineNumbers: false,
  windowEffect: "mica",
  titleBar: "integrated",
  sidebarWidth: SIDEBAR_DEFAULT,
  systemAccent: true,
  statusBar: true,
  spellcheck: false,
  restore: true,
  autosave: false,
  tabLayout: "horizontal",
  windowMode: "remember",
  winState: null,
  zoom: 100,
  saveDir: null,
});

// Validates every field, so settings saved by older versions (or edited by hand) never break the app.
export function sanitize(s: Record<string, unknown>): Settings {
  const d = defaults();
  const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
    typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
  const bool = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb);
  // v4: the app moved from Material 3 to Fluent 2; accent colours saved by older versions map to their Fluent equivalent
  const stale = typeof s.v !== "number" || s.v < SETTINGS_VERSION;
  const legacy = typeof s.seed === "string" ? LEGACY_SEEDS[s.seed.toLowerCase()] : undefined;
  const seed = isHex(s.seed) ? (stale && legacy ? legacy : s.seed) : d.seed;
  const ws = s.winState as Partial<WinState> | null | undefined;
  return {
    v: SETTINGS_VERSION,
    theme: pick(s.theme, ["light", "dark", "system"] as const, d.theme),
    seed,
    lang: pick(s.lang, ["system", "en", "vi"] as const, d.lang),
    font: pick(s.font, FONTS.map((f) => f.id), d.font),
    textSize: pick(s.textSize, ["small", "medium", "large"] as const, d.textSize),
    wrap: bool(s.wrap, d.wrap),
    lineNumbers: bool(s.lineNumbers, d.lineNumbers),
    windowEffect: pick(s.windowEffect, ["mica", "micaAlt", "acrylic", "frosted", "liquid"] as const, d.windowEffect),
    sidebarWidth: typeof s.sidebarWidth === "number" && isFinite(s.sidebarWidth) ? Math.round(Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, s.sidebarWidth))) : d.sidebarWidth,
    titleBar: pick(s.titleBar, ["integrated", "native"] as const, d.titleBar),
    systemAccent: bool(s.systemAccent, d.systemAccent),
    statusBar: bool(s.statusBar, d.statusBar),
    spellcheck: bool(s.spellcheck, d.spellcheck),
    restore: bool(s.restore, d.restore),
    autosave: bool(s.autosave, d.autosave),
    tabLayout: pick(s.tabLayout, ["horizontal", "vertical"] as const, d.tabLayout),
    windowMode: pick(s.windowMode, ["remember", "maximized"] as const, d.windowMode),
    winState:
      ws && typeof ws.w === "number" && typeof ws.h === "number"
        ? {
            w: ws.w,
            h: ws.h,
            maximized: !!ws.maximized,
            ...(typeof ws.scale === "number" && ws.scale > 0 ? { scale: ws.scale } : {}),
            ...(typeof ws.x === "number" && typeof ws.y === "number" && isFinite(ws.x) && isFinite(ws.y) ? { x: ws.x, y: ws.y } : {}),
          }
        : null,
    zoom: typeof s.zoom === "number" ? clamp(Math.round(s.zoom), 25, 500) : d.zoom,
    saveDir: typeof s.saveDir === "string" && s.saveDir.trim() ? s.saveDir : null,
  };
}

const load = (): Settings => sanitize(readJson<Record<string, unknown>>(SETTINGS_KEY) ?? {});

interface Store extends Settings {
  set: (p: Partial<Settings>) => void;
  reset: () => void;
}

export const useSettings = create<Store>((set, get) => ({
  ...load(),
  set: (p) => set(p),
  reset: () => set({ ...defaults(), winState: get().winState }),
}));

let timer = 0;
useSettings.subscribe((state) => {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    const { set: _s, reset: _r, ...data } = state;
    void _s;
    void _r;
    writeJson(SETTINGS_KEY, data);
  }, 120);
});

export const getSettings = () => useSettings.getState();
