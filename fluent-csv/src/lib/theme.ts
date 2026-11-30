// Fluent Design theming: accent colour (fixed or taken from Windows), light / dark / system, the window effect
// (Mica, Mica Alt, Acrylic, Frosted Glass, Liquid Glass), text size and window helpers.
import { Effect, currentMonitor } from '@tauri-apps/api/window';
import { app, emit, MATERIAL_IDS, type SizeId, type MaterialId } from './store';
import { win, inTauri, inv, defaultSize } from './tauri';

/** Accent presets. With "Automatic" and "Custom" they fill a 6 × 2 grid. */
export const PRESETS: [string, string][] = [
  ['#0078D4', 'blue'], ['#8764B8', 'purple'], ['#E3008C', 'pink'], ['#D13438', 'red'], ['#F7630C', 'orange'],
  ['#FFB900', 'gold'], ['#107C10', 'green'], ['#00B294', 'mint'], ['#038387', 'teal'], ['#68768A', 'steel'],
];
export const DEFAULT_ACCENT = '#0078D4';

export const MATERIALS: MaterialId[] = MATERIAL_IDS;

export const SIZES: Record<SizeId, number> = { small: 14, medium: 16, large: 18 };
export const sizeScale = () => SIZES[app.settings.fontSize] / 16;

/* ---------------------------------- colour helpers ---------------------------------- */

type RGB = [number, number, number];
const hexRgb = (h: string): RGB => { const m = /^#?([0-9a-f]{6})$/i.exec(h.trim()); const n = parseInt(m ? m[1] : '0078D4', 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbHex = (c: RGB) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
export const luminance = (c: RGB) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
/** Black or white text for a given fill. */
export const onColor = (hex: string) => (luminance(hexRgb(hex)) > 0.34 ? '#000000' : '#FFFFFF');

const WHITE: RGB = [255, 255, 255], BLACK: RGB = [0, 0, 0];

/** Accent roles like Windows 11: a darker fill on light, a lighter fill on dark. */
export function accentRoles(hex: string, dark: boolean) {
  const base = hexRgb(hex);
  const fill = dark ? mix(base, WHITE, 0.42) : mix(base, BLACK, 0.12);
  const hover = dark ? mix(fill, BLACK, 0.1) : mix(fill, WHITE, 0.1);
  const press = dark ? mix(fill, BLACK, 0.2) : mix(fill, WHITE, 0.2);
  const text = dark ? mix(base, WHITE, 0.6) : mix(base, BLACK, 0.34);
  const fillHex = rgbHex(fill);
  return { accent: fillHex, hover: rgbHex(hover), press: rgbHex(press), text: rgbHex(text), on: onColor(fillHex), sub: `rgba(${fill.map(Math.round).join(',')},${dark ? 0.28 : 0.14})` };
}

const mq = window.matchMedia('(prefers-color-scheme: dark)');
export const isDark = () => app.settings.theme === 'dark' || (app.settings.theme === 'system' && mq.matches);

/* ---------------------------------- accent colour ---------------------------------- */

const ACCENT_CACHE = 'fluentcsv.sysaccent';
let sysAccent: string | null = null;
try { sysAccent = localStorage.getItem(ACCENT_CACHE); } catch { /* ignore */ }

/** The accent colour that is actually in use. */
export const resolvedAccent = () => (app.settings.accentAuto ? sysAccent || DEFAULT_ACCENT : app.settings.accent);
/** The colour Windows currently uses (used by the "Automatic" swatch). */
export const systemAccent = () => sysAccent || DEFAULT_ACCENT;

/** Browser fallback: the CSS AccentColor keyword. */
function cssAccent(): string | null {
  try {
    if (!CSS.supports('color', 'AccentColor')) return null;
    const el = document.createElement('i');
    el.style.cssText = 'color:AccentColor;display:none';
    document.body.append(el);
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(el).color);
    el.remove();
    return m ? rgbHex([+m[1], +m[2], +m[3]]) : null;
  } catch { return null; }
}

/** Reads the accent colour from Windows (registry through Rust) and refreshes the UI when it changed. */
export async function refreshSystemAccent() {
  let c: string | null = null;
  if (inTauri) { try { c = await inv<string | null>('system_accent'); } catch { /* ignore */ } }
  if (!c) c = cssAccent();
  if (!c || !/^#[0-9a-f]{6}$/i.test(c)) return;
  c = c.toUpperCase();
  if (c === sysAccent) return;
  sysAccent = c;
  try { localStorage.setItem(ACCENT_CACHE, c); } catch { /* ignore */ }
  if (app.settings.accentAuto) applyAccent();
  emit();
}

export function applyAccent() {
  const r = accentRoles(resolvedAccent(), isDark()), st = document.documentElement.style;
  st.setProperty('--f-accent', r.accent); st.setProperty('--f-accent-hover', r.hover); st.setProperty('--f-accent-press', r.press);
  st.setProperty('--f-accent-text', r.text); st.setProperty('--f-on-accent', r.on); st.setProperty('--f-accent-sub', r.sub);
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', isDark() ? 'dark' : 'light');
}

/** Colour swatch preview for a seed, in the current theme. */
export const swatchColor = (hex: string) => accentRoles(hex, isDark()).accent;

/* ---------------------------------- window effect ---------------------------------- */

/** ok: the system accepted a backdrop. False on systems without any (the UI then stays solid). */
export const matState = { ok: true, native: inTauri };
let matSeq = 0;

type Tint = [number, number, number, number];
interface Native { chain: Effect[]; light: Tint; dark: Tint }
/** Native backdrop per effect. The chain is tried in order, so older Windows builds still get the closest match. */
const NATIVE: Record<MaterialId, Native> = {
  mica: { chain: [Effect.Mica], light: [243, 243, 243, 150], dark: [32, 32, 32, 150] },
  'mica-alt': { chain: [Effect.Tabbed, Effect.Mica], light: [243, 243, 243, 150], dark: [32, 32, 32, 150] },
  acrylic: { chain: [Effect.Acrylic], light: [243, 243, 243, 150], dark: [32, 32, 32, 150] },
  frosted: { chain: [Effect.Blur, Effect.Acrylic], light: [248, 248, 252, 150], dark: [28, 28, 32, 140] },
  liquid: { chain: [Effect.Acrylic, Effect.Blur], light: [255, 255, 255, 50], dark: [18, 22, 34, 70] },
};

export async function applyMaterial() {
  const root = document.documentElement, m = app.settings.material, seq = ++matSeq;
  root.dataset.host = inTauri ? 'app' : 'web';
  if (!win) { matState.ok = true; root.dataset.material = m; return; }
  const n = NATIVE[m] || NATIVE.mica, color = isDark() ? n.dark : n.light;
  let ok = false;
  for (const effect of n.chain) {
    try { await win.setEffects({ effects: [effect], color }); ok = true; break; } catch { /* try the next one */ }
    if (seq !== matSeq) return;
  }
  if (seq !== matSeq) return;
  if (!ok) { try { await win.clearEffects(); } catch { /* ignore */ } }
  matState.ok = ok; root.dataset.material = ok ? m : 'none';
  emit();
}

/** Resolves once the theme and window effect are applied (the window is shown after this). */
export let themeReady: Promise<void> = Promise.resolve();

export function applyTheme() {
  const root = document.documentElement;
  root.dataset.theme = isDark() ? 'dark' : 'light';
  applyAccent();
  // Mica and Tabbed follow the window theme, so it always mirrors the resolved app theme.
  themeReady = (async () => {
    try { await win?.setTheme(isDark() ? 'dark' : 'light'); } catch { /* ignore */ }
    await applyMaterial();
  })();
}
mq.addEventListener('change', () => { if (app.settings.theme === 'system') applyTheme(); });
// Windows accent changes are picked up when the window gets focus again (cheap, no polling).
window.addEventListener('focus', () => { if (app.settings.accentAuto) refreshSystemAccent(); });

export function applyTypography() {
  document.documentElement.style.fontSize = SIZES[app.settings.fontSize] + 'px';
}

export function applyAppearance() {
  const s = app.settings, root = document.documentElement;
  root.dataset.zebra = s.zebra ? '1' : '0';
  root.dataset.lines = s.gridLines ? '1' : '0';
  root.classList.toggle('noanim', !s.anim);
  applyTypography();
  applyTheme();
}

/* ---------------------------------- window ---------------------------------- */

export async function setFullscreen(on: boolean) {
  if (win) { try { await win.setFullscreen(on); } catch { /* ignore */ } }
  else if (on) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.();
}
export async function toggleFullscreen() {
  const f = win ? await win.isFullscreen().catch(() => false) : !!document.fullscreenElement;
  await setFullscreen(!f);
}

/** Tells Rust which start mode is wanted (it applies it before the window shows) and applies it now. */
export async function applyWindowMode() {
  if (!win) return;
  const mode = app.settings.windowMode;
  try { await inv('set_window_mode', { mode }); } catch { /* ignore */ }
  if (mode !== 'maximized') return;
  try { if (!(await win.isMaximized())) await win.maximize(); } catch { /* ignore */ }
}

/** A restored position can end up off screen (unplugged monitor). Bring the window back if so. */
export async function keepOnScreen() {
  if (!win) return;
  try {
    if (await win.isMaximized() || await win.isFullscreen()) return;
    if (!(await currentMonitor())) await win.center();
  } catch { /* ignore */ }
}

export async function resetWindowSize() {
  if (!win || !inTauri) return;
  try { await win.setFullscreen(false); await win.unmaximize(); await win.setSize(defaultSize()); await win.center(); } catch { /* ignore */ }
}
