import { useCallback, useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Lang, LangPref, resolveLang } from "./i18n";

export type ThemePref = "system" | "light" | "dark";
export type ViewMode = "grid" | "list";
/** "mica" when Windows provides it, otherwise "none" (solid background). */
export type Material = "mica" | "none";

export interface Prefs {
  theme: ThemePref;
  lang: LangPref;
  view: ViewMode;
  navOpen: boolean;
  filtersOpen: boolean;
}

const KEY = "claude-reporter.prefs";
const FX_KEY = "claude-reporter.fx";
const DEFAULTS: Prefs = { theme: "system", lang: "system", view: "grid", navOpen: true, filtersOpen: false };

function loadPrefs(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
}
const loadMaterial = (): Material => {
  try {
    return localStorage.getItem(FX_KEY) === "none" ? "none" : "mica";
  } catch {
    return "mica";
  }
};

const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");
const inTauri = () => "__TAURI_INTERNALS__" in window || document.documentElement.dataset.mock === "1";

export function usePrefs() {
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
  const [sysDark, setSysDark] = useState(() => darkQuery().matches);
  const [sysLang, setSysLang] = useState(0); // only forces a re-render when the system language changes
  const [material, setMaterialState] = useState<Material>(loadMaterial);

  const setMaterial = useCallback((m: string) => {
    const next: Material = m === "mica" ? "mica" : "none";
    setMaterialState(next);
    try {
      localStorage.setItem(FX_KEY, next);
    } catch {}
  }, []);

  useEffect(() => {
    const mq = darkQuery();
    const onTheme = () => setSysDark(mq.matches);
    const onLang = () => setSysLang((n) => n + 1);
    mq.addEventListener("change", onTheme);
    window.addEventListener("languagechange", onLang);
    return () => {
      mq.removeEventListener("change", onTheme);
      window.removeEventListener("languagechange", onLang);
    };
  }, []);

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState((old) => {
      const next = { ...old, ...p };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const theme: "light" | "dark" = prefs.theme === "system" ? (sysDark ? "dark" : "light") : prefs.theme;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lang: Lang = useMemo(() => resolveLang(prefs.lang), [prefs.lang, sysLang]);

  // Reflect on <html> right away (CSS keys off data-*)
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = theme;
    r.dataset.fx = material;
    r.lang = lang;
  }, [theme, material, lang]);

  // Tell the backend the color mode: it re-tints Mica and remembers it for the next launch.
  useEffect(() => {
    let alive = true;
    invoke<string>("set_appearance", { dark: theme === "dark" })
      .then((m) => alive && setMaterial(m))
      .catch(() => alive && setMaterial("none")); // plain browser -> solid background
    return () => {
      alive = false;
    };
  }, [theme, setMaterial]);

  // Keep the Windows frame (menus, system dialogs) in sync with the chosen mode.
  useEffect(() => {
    if (!inTauri()) return;
    import("@tauri-apps/api/window")
      .then((m) => m.getCurrentWindow().setTheme(prefs.theme === "system" ? null : prefs.theme))
      .catch(() => {});
  }, [prefs.theme]);

  /** First frame is ready: backend applies Mica and reveals the window (no blank flash). */
  const ready = useCallback(() => {
    invoke<string>("app_ready", { dark: theme === "dark" })
      .then(setMaterial)
      .catch(() => {});
  }, [theme, setMaterial]);

  return { prefs, setPrefs, lang, theme, material, ready };
}
