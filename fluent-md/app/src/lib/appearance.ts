import { useSettings, getSettings, SIZES, type Settings, type ThemeMode } from './settings';
import { paintTheme, DEFAULT_ACCENT } from './theme';
import { resolveLang } from './i18n';
import { api, isTauri } from './tauri';
import { applyMaterial } from './material';
import { isHex } from './utils';

const mq = matchMedia('(prefers-color-scheme: dark)');
export const isDark = (s: Settings = getSettings()) => (s.mode === 'system' ? mq.matches : s.mode === 'dark');

/* ------------------------------------------------------------- system accent */
let sysAccent = DEFAULT_ACCENT;
export const getSystemAccent = () => sysAccent;
export const effectiveAccent = (s: Settings = getSettings()) => (s.accentAuto ? sysAccent : s.accent);

/** Browser fallback: the CSS AccentColor keyword. */
function cssAccent(): string | null {
  try {
    if (!CSS.supports('color', 'AccentColor')) return null;
    const el = document.createElement('i');
    el.style.cssText = 'color:AccentColor;position:absolute;visibility:hidden';
    document.body.append(el);
    const m = getComputedStyle(el).color.match(/\d+/g); el.remove();
    if (!m || m.length < 3) return null;
    return '#' + m.slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('').toUpperCase();
  } catch { return null; }
}

/** Reads the system accent (Windows registry through the backend, then the CSS keyword). Returns true when it changed. */
export async function refreshSystemAccent(): Promise<boolean> {
  let hex: string | null = null;
  if (isTauri) { try { hex = await api.systemAccent(); } catch { /* use fallback */ } }
  hex = hex && isHex(hex) ? hex.toUpperCase() : cssAccent() || DEFAULT_ACCENT;
  if (hex === sysAccent) return false;
  sysAccent = hex; return true;
}

/* ---------------------------------------------------------------- applying */
function applyTheme() {
  paintTheme(effectiveAccent(), isDark());
  window.dispatchEvent(new CustomEvent('themechange'));
}
const applySize = () => { document.documentElement.style.fontSize = SIZES[getSettings().size] + 'px'; };
const applyLang = () => { document.documentElement.lang = resolveLang(getSettings().lang); };

/** Zoom and split only affect the workspace, so they are written there instead of on the root (smaller style recalculation). */
export function applyWorkspaceVars(el?: HTMLElement | null) {
  const w = el || document.querySelector<HTMLElement>('.work'); if (!w) return;
  w.style.setProperty('--z', String(getSettings().zoom / 100));
  w.style.setProperty('--split', String(getSettings().split));
}
export function previewSplit(r: number) { document.querySelector<HTMLElement>('.work')?.style.setProperty('--split', String(r)); }

export const changeSettings = (patch: Partial<Settings>) => { useSettings.getState().set(patch); };
export const cycleMode = (m: ThemeMode): ThemeMode => (m === 'system' ? 'light' : m === 'light' ? 'dark' : 'system');

/** Resolves once the window material and accent are in place, so the window is never shown half painted. */
export let appearanceReady: Promise<unknown> = Promise.resolve();

export function initAppearance() {
  document.documentElement.dataset.fx = 'off';
  applyTheme(); applySize(); applyLang();
  const pushWindow = () => { const s = getSettings(); api.setTheme(s.mode); return applyMaterial(isDark(s)); };
  appearanceReady = Promise.all([pushWindow(), refreshSystemAccent().then((c) => { if (c && getSettings().accentAuto) applyTheme(); })]);
  mq.addEventListener('change', () => { if (getSettings().mode === 'system') { applyTheme(); pushWindow(); } });
  // The accent can change while the app runs; check again whenever the window gets focus.
  addEventListener('focus', () => { refreshSystemAccent().then((c) => { if (c && getSettings().accentAuto) applyTheme(); }); });
  let prev = getSettings();
  useSettings.subscribe((s) => {
    if (s.mode !== prev.mode || s.accent !== prev.accent || s.accentAuto !== prev.accentAuto) applyTheme();
    if (s.size !== prev.size) applySize();
    if (s.lang !== prev.lang) applyLang();
    if (s.zoom !== prev.zoom || s.split !== prev.split) applyWorkspaceVars();
    if (s.mode !== prev.mode || s.material !== prev.material) pushWindow();
    prev = s;
  });
}
