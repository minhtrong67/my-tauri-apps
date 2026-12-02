// Material 3 colour roles generated from a seed colour (material-color-utilities), light / dark / system.
const kebab = (s) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
export const DEFAULT_SEED = "#1B6B3A";
// 11 presets + the custom picker = 12 tiles (3 rows of 4 in Settings)
export const PRESETS = [
  ["#1B6B3A", "green"], ["#006A60", "teal"], ["#006874", "cyan"], ["#0B6BCB", "blue"],
  ["#4355B9", "indigo"], ["#6750A4", "purple"], ["#B8326B", "pink"], ["#BA1A1A", "red"],
  ["#B5451B", "orange"], ["#8A6A00", "amber"], ["#4A5568", "slate"],
];

/** Accent colour of the user's device (Windows / macOS accent, Android-style dynamic colour on engines that expose it).
 *  Uses the CSS `AccentColor` system keyword; returns "#RRGGBB" or null when the engine can't tell. */
export function systemAccent() {
  try {
    if (!CSS.supports("color", "AccentColor")) return null;
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;color:AccentColor";
    document.body.appendChild(probe);
    const rgb = getComputedStyle(probe).color; probe.remove();
    const m = /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(rgb);
    if (!m) return null;
    const hex = "#" + [m[1], m[2], m[3]].map((v) => (+v).toString(16).padStart(2, "0")).join("").toUpperCase();
    return hex === "#000000" || hex === "#FFFFFF" ? null : hex;
  } catch { return null; }
}
const darkQuery = matchMedia("(prefers-color-scheme: dark)");
export const systemDark = () => darkQuery.matches;
export const onSystemTheme = (fn) => darkQuery.addEventListener("change", fn);
export const isDark = (mode) => mode === "dark" || (mode === "system" && darkQuery.matches);

export function applyColors(seed, mode) {
  const { themeFromSourceColor, argbFromHex, hexFromArgb } = window.MCU;
  const theme = themeFromSourceColor(argbFromHex(seed));
  const dark = isDark(mode);
  const scheme = (dark ? theme.schemes.dark : theme.schemes.light).toJSON();
  const root = document.documentElement, set = (k, v) => root.style.setProperty(k, v);
  for (const [k, v] of Object.entries(scheme)) set("--md-" + kebab(k), hexFromArgb(v));
  const n = theme.palettes.neutral, nv = theme.palettes.neutralVariant, h = (p, t) => hexFromArgb(p.tone(t));
  const T = dark ? { lowest: 6, low: 10, base: 13, high: 18, highest: 23 } : { lowest: 100, low: 96, base: 94, high: 92, highest: 90 };
  set("--md-surface-container-lowest", h(n, T.lowest)); set("--md-surface-container-low", h(n, T.low));
  set("--md-surface-container", h(n, T.base)); set("--md-surface-container-high", h(n, T.high)); set("--md-surface-container-highest", h(n, T.highest));
  set("--cell-bg", h(n, dark ? 10 : 100));
  set("--grid-line", h(nv, dark ? 26 : 90)); set("--grid-freeze", h(nv, dark ? 55 : 60));
  set("--hdr-bg", h(n, dark ? 16 : 95));
  root.dataset.scheme = dark ? "dark" : "light";
}

// Applies the theme; uses a circular-reveal View Transition when available and animations are enabled.
export function setTheme(seed, mode, { origin = null, animate = true, done = () => {} } = {}) {
  const run = () => { applyColors(seed, mode); done(); };
  if (!animate || !origin || !document.startViewTransition) { run(); return; }
  const vt = document.startViewTransition(run);
  vt.ready.then(() => {
    const { x, y } = origin, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 700, easing: "cubic-bezier(.2,0,0,1)", pseudoElement: "::view-transition-new(root)" });
  }).catch(() => {});
}
