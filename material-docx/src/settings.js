// Persistent user settings (localStorage) — theme, language, window behaviour, editor defaults.
const KEY = 'material-docx.settings.v2';

export const DEFAULTS = {
  theme: 'system',        // light | dark | system
  seed: '#2B579A',        // accent colour used when accentAuto is off (default: the classic word-processor blue)
  accentAuto: true,       // take the accent colour from the operating system
  lang: 'auto',           // auto | en | vi
  start: 'remember',      // window on launch: remember | maximized
  units: 'auto',          // auto | cm | in
  zoom: 100,
  spell: false,
  autocorrect: true,
  ruler: false,
  marks: false,
  nav: false,
  view: 'print',          // print | web | read
  ribbonCollapsed: false,
  darkPage: false,
  author: '',
  uiSize: 'medium',       // interface text size: small | medium | large
  font: 'Calibri',
  fontSize: 11,
  autosave: true,
  size: 'A4', orientation: 'portrait',
  margins: { top: 96, bottom: 96, left: 96, right: 96 },
  recent: [],
};

export const settings = JSON.parse(JSON.stringify(DEFAULTS));
try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* ignore */ }
if (settings.start !== 'maximized') settings.start = 'remember';
delete settings.uiFont; // the interface always uses the system font now
if (!['auto', 'en', 'vi'].includes(settings.lang)) settings.lang = 'auto';
if (typeof settings.accentAuto !== 'boolean') settings.accentAuto = true;
if (!/^#[0-9a-f]{6}$/i.test(settings.seed)) settings.seed = DEFAULTS.seed;
if (!['small', 'medium', 'large'].includes(settings.uiSize)) settings.uiSize = 'medium';
if (!settings.migrated2) { settings.spell = false; settings.migrated2 = 1; } // squiggles on non-English text were noisy
if (!settings.migrated3) { settings.accentAuto = true; settings.migrated3 = 1; } // v2.4: follow the system accent by default

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
}

export const units = () => {
  if (settings.units !== 'auto') return settings.units;
  const l = (navigator.language || 'en').toLowerCase();
  return l.startsWith('en-us') || l === 'en' ? 'in' : 'cm';
};

/** App identity shown in About (the real version is read from the app bundle at runtime). */
export const APP = { name: 'Material Docx', version: '2.4.0', author: 'minhtrong67', ai: 'Claude Sonnet 5.5', license: 'MIT' };
