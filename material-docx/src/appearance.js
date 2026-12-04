// Applies theme / accent / language / interface size from settings.
import { settings, saveSettings, DEFAULTS } from './settings.js';
import { applyTheme, resolveDark, watchSystemTheme } from './theme.js';
import { setLanguage } from './i18n.js';
import { bus } from './state.js';
import { systemAccent } from './sysaccent.js';

const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let sysSeed = /^#[0-9a-f]{6}$/i.test(settings.sysAccent || '') ? settings.sysAccent : null; // last accent colour read from the OS (cached, so the first frame is already right)

/** The colour the theme is built from: the system accent (when enabled and known) or the chosen one. */
export const effectiveSeed = () => (settings.accentAuto && sysSeed ? sysSeed : settings.seed || DEFAULTS.seed);

const UI_SCALE = { small: 0.92, medium: 1, large: 1.12 };
/** Interface text size: CSS multiplies every UI font-size by --fs (document text is not affected). */
export function applyUiSize() {
  document.documentElement.style.setProperty('--fs', String(UI_SCALE[settings.uiSize] || 1));
  document.documentElement.dataset.uisize = settings.uiSize;
}
export function refreshTheme() {
  applyUiSize();
  applyTheme(settings.theme, effectiveSeed());
  document.documentElement.classList.toggle('dark-page', !!settings.darkPage && resolveDark(settings.theme));
  document.documentElement.style.setProperty('--doc-font', settings.font ? `'${settings.font}'` : 'Calibri');
  bus.emit('theme');
}

/** Runs `change` inside a cross-fade (View Transitions) so a colour switch never flashes; plain call when unsupported. */
function morph(change) {
  if (reduceMotion || !document.startViewTransition) { change(); return; }
  try { document.startViewTransition(change); } catch { change(); }
}

export function setTheme(mode) { settings.theme = mode; saveSettings(); morph(refreshTheme); }
/** Picks a fixed accent colour (turns "match system" off). */
export function setSeed(hex, live = false) {
  settings.seed = hex; settings.accentAuto = false; saveSettings();
  if (live) refreshTheme(); else morph(refreshTheme);
  bus.emit('accent-mode');
}
export function setAccentAuto(on) {
  settings.accentAuto = !!on;
  saveSettings();
  if (on) refreshSystemAccent(true); else morph(refreshTheme);
  bus.emit('accent-mode');
}
export function refreshLanguage() {
  const l = setLanguage(settings.lang);
  bus.emit('lang', l);
}

/** Reads the system accent colour; re-themes only when it actually changed. */
export async function refreshSystemAccent(animate = false) {
  const c = await systemAccent();
  if (c === sysSeed) { if (animate) morph(refreshTheme); return; }
  sysSeed = c;
  if (c && settings.sysAccent !== c) { settings.sysAccent = c; saveSettings(); }
  if (settings.accentAuto) { if (animate) morph(refreshTheme); else refreshTheme(); }
}

watchSystemTheme(() => { if (settings.theme === 'system') refreshTheme(); });
// The OS has no "accent changed" event for web content: check again when the window regains focus.
let lastCheck = 0;
window.addEventListener('focus', () => {
  const now = Date.now();
  if (!settings.accentAuto || now - lastCheck < 1500) return;
  lastCheck = now;
  refreshSystemAccent(false);
});
