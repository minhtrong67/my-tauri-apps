import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Hct, SchemeTonalSpot } from "@material/material-color-utilities";
import { dict, type Key } from "../lib/i18n";
import { cachedSystemAccent, rememberSystemAccent } from "../lib/accent";
import { load, save } from "../lib/storage";
import { toArgb } from "../lib/color";
import { THEME_TRANSITION, rolesOf, themeVars, type Roles } from "../lib/theme";
import { getSystemAccent, setWindowMode, type WindowMode } from "../lib/tauri";

export type ThemeMode = "light" | "dark" | "system";
export type FontSize = "small" | "medium" | "large";
export type Lang = "en" | "vi";
export type LangPref = Lang | "system";

export interface Settings {
  mode: ThemeMode;
  /** Follow the accent color of the device (on by default). */
  accentAuto: boolean;
  /** The color picked by hand; used while `accentAuto` is off. */
  accent: string;
  fontSize: FontSize;
  lang: LangPref;
  windowMode: WindowMode;
  railExpanded: boolean;
}

/** 18 Material colors in hue order (3 balanced rows of 6, or 2 rows of 9), neutrals last. */
export const ACCENTS: { id: string; hex: string; en: string; vi: string }[] = [
  { id: "red", hex: "#F44336", en: "Red", vi: "Đỏ" },
  { id: "deepOrange", hex: "#FF5722", en: "Deep orange", vi: "Cam đậm" },
  { id: "orange", hex: "#FF9800", en: "Orange", vi: "Cam" },
  { id: "amber", hex: "#FFC107", en: "Amber", vi: "Hổ phách" },
  { id: "yellow", hex: "#FFEB3B", en: "Yellow", vi: "Vàng" },
  { id: "lightGreen", hex: "#8BC34A", en: "Light green", vi: "Xanh lá nhạt" },
  { id: "green", hex: "#4CAF50", en: "Green", vi: "Xanh lá" },
  { id: "teal", hex: "#009688", en: "Teal", vi: "Xanh mòng két" },
  { id: "cyan", hex: "#00BCD4", en: "Cyan", vi: "Lơ" },
  { id: "lightBlue", hex: "#03A9F4", en: "Light blue", vi: "Xanh da trời" },
  { id: "blue", hex: "#2196F3", en: "Blue", vi: "Xanh dương" },
  { id: "indigo", hex: "#3F51B5", en: "Indigo", vi: "Chàm" },
  { id: "deepPurple", hex: "#673AB7", en: "Deep purple", vi: "Tím đậm" },
  { id: "purple", hex: "#9C27B0", en: "Purple", vi: "Tím" },
  { id: "pink", hex: "#E91E63", en: "Pink", vi: "Hồng" },
  { id: "baseline", hex: "#6750A4", en: "Baseline", vi: "Mặc định" },
  { id: "brown", hex: "#795548", en: "Brown", vi: "Nâu" },
  { id: "blueGrey", hex: "#607D8B", en: "Blue grey", vi: "Xám xanh" },
];

export const BASELINE_ACCENT = "#6750A4";

const FONT_PX: Record<FontSize, string> = { small: "14px", medium: "16px", large: "18px" };
const STORAGE_KEY = "mtb.settings";

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Reads the saved settings and ignores anything unknown (older versions stored a font and more). */
function loadSettings(): Settings {
  const raw = load<Record<string, unknown>>(STORAGE_KEY, {});
  return {
    mode: oneOf(raw.mode, ["light", "dark", "system"], "system"),
    accentAuto: typeof raw.accentAuto === "boolean" ? raw.accentAuto : true,
    accent: typeof raw.accent === "string" && /^#[0-9a-f]{6}$/i.test(raw.accent) ? raw.accent.toUpperCase() : BASELINE_ACCENT,
    fontSize: oneOf(raw.fontSize, ["small", "medium", "large"], "medium"),
    lang: oneOf(raw.lang, ["system", "en", "vi"], "system"),
    windowMode: oneOf(raw.windowMode, ["remember", "maximized"], "remember"),
    railExpanded: raw.railExpanded === true,
  };
}

type Vars = Record<string, string | number>;
export type TFn = (key: Key, vars?: Vars) => string;

interface Ctx {
  settings: Settings;
  /** The language in use (the "system" choice already resolved). */
  lang: Lang;
  dark: boolean;
  /** The accent color actually applied to the app. */
  accent: string;
  /** The device accent, or null when it cannot be read. */
  systemAccent: string | null;
  appRoles: Roles;
  set: (patch: Partial<Settings>) => void;
  t: TFn;
}

const SettingsContext = createContext<Ctx | null>(null);

const systemDark = (): boolean => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
const systemLang = (): Lang => (typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("vi") ? "vi" : "en");

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [sysDark, setSysDark] = useState(systemDark);
  const [sysLang, setSysLang] = useState<Lang>(systemLang);
  const [systemAccent, setSystemAccent] = useState<string | null>(cachedSystemAccent);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = (e: MediaQueryListEvent) => setSysDark(e.matches);
    const onLang = () => setSysLang(systemLang());
    mq.addEventListener("change", onScheme);
    window.addEventListener("languagechange", onLang);
    return () => {
      mq.removeEventListener("change", onScheme);
      window.removeEventListener("languagechange", onLang);
    };
  }, []);

  // Keep the device accent fresh: once shortly after start and whenever the window regains focus
  // (that is when the user comes back from the OS settings). Skipped entirely while "auto" is off.
  useEffect(() => {
    if (!settings.accentAuto) return;
    let alive = true;
    let last = 0;
    const refresh = async () => {
      if (document.hidden || Date.now() - last < 1500) return;
      last = Date.now();
      const hex = await getSystemAccent();
      if (!alive || !hex) return;
      rememberSystemAccent(hex);
      setSystemAccent((prev) => (prev === hex ? prev : hex));
    };
    const first = window.setTimeout(() => void refresh(), 1200);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      window.clearTimeout(first);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [settings.accentAuto]);

  // Tell the desktop shell the start-up window behaviour (it stores the size itself).
  useEffect(() => {
    void setWindowMode(settings.windowMode, false);
  }, [settings.windowMode]);

  useEffect(() => save(STORAGE_KEY, settings), [settings]);

  const dark = settings.mode === "system" ? sysDark : settings.mode === "dark";
  const lang: Lang = settings.lang === "system" ? sysLang : settings.lang;
  const accent = settings.accentAuto && systemAccent ? systemAccent : settings.accent;

  const appRoles = useMemo(() => rolesOf(new SchemeTonalSpot(Hct.fromInt(toArgb(accent)), dark, 0)), [accent, dark]);

  const set = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (patch.windowMode) void setWindowMode(patch.windowMode, true);
  }, []);

  // Apply theme variables. The transition is armed after the first paint so that the
  // initial load does not animate from the defaults.
  useLayoutEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(themeVars(appRoles))) root.style.setProperty(k, v);
    root.dataset.theme = dark ? "dark" : "light";
    root.style.colorScheme = dark ? "dark" : "light";
  }, [appRoles, dark]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      document.documentElement.style.transition = THEME_TRANSITION;
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.style.fontSize = FONT_PX[settings.fontSize];
  }, [settings.fontSize]);

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback<TFn>(
    (key, vars) => {
      let s: string = dict[lang][key] ?? dict.en[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      return s;
    },
    [lang],
  );

  const value = useMemo<Ctx>(() => ({ settings, lang, dark, accent, systemAccent, appRoles, set, t }), [settings, lang, dark, accent, systemAccent, appRoles, set, t]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
