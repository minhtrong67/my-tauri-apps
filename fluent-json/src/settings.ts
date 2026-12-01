import type { LangSetting } from './i18n';
import { bus } from './bus';

export interface WindowState { w: number; h: number; x?: number; y?: number; maximized?: boolean }
export type Material = 'mica' | 'mica-alt' | 'acrylic' | 'frosted' | 'liquid';
export interface Settings {
  theme: 'light' | 'dark' | 'system';
  /** Manual accent colour (used when `systemAccent` is off). */
  color: string;
  /** Follow the accent colour of the operating system (on by default). */
  systemAccent: boolean;
  material: Material;
  navOpen: boolean;
  fontSize: 'small' | 'medium' | 'large';
  codeFont: 'default' | 'jetbrains-mono' | 'fira-code' | 'cascadia-code' | 'source-code-pro' | 'roboto-mono' | 'ibm-plex-mono' | 'consolas';
  lang: LangSetting;
  windowMode: 'remember' | 'maximized';
  window?: WindowState;
  indent: 2 | 4 | 'tab';
  wrap: boolean;
  restore: boolean;
  motion: boolean;
  viewMode: 'code' | 'split' | 'tree';
  splitRatio: number;
  treeSync: boolean;
}

export const DEFAULTS: Settings = {
  theme: 'system', color: '#0078D4', systemAccent: true, material: 'mica', navOpen: false, codeFont: 'default', fontSize: 'medium', lang: 'system', windowMode: 'remember',
  indent: 2, wrap: false, restore: true, motion: true, viewMode: 'split', splitRatio: 0.55, treeSync: true,
};

const KEY = 'fluent-json:settings';

export const CODE_FONT_IDS = ['default', 'jetbrains-mono', 'fira-code', 'cascadia-code', 'source-code-pro', 'roboto-mono', 'ibm-plex-mono', 'consolas'];
export const MATERIALS: Material[] = ['mica', 'mica-alt', 'acrylic', 'frosted', 'liquid'];

function load(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, unknown>;
    delete raw.font; // the UI always uses the system font now
    if (raw.lang === 'auto') raw.lang = 'system';
    const s: Settings = { ...DEFAULTS, ...raw };
    if (!['system', 'en', 'vi'].includes(s.lang)) s.lang = 'system';
    if (!['light', 'dark', 'system'].includes(s.theme)) s.theme = 'system';
    if (!/^#[0-9a-f]{6}$/i.test(s.color)) s.color = DEFAULTS.color;
    if (!CODE_FONT_IDS.includes(s.codeFont)) s.codeFont = 'default';
    if (!MATERIALS.includes(s.material)) s.material = 'mica';
    return s;
  } catch { return { ...DEFAULTS }; }
}

export const settings: Settings = load();

/** Persist a patch. `silent` skips the change event (used for window geometry, which no control shows). */
export function update(patch: Partial<Settings>, silent = false) {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage full */ }
  if (!silent) bus.emit('settings', Object.keys(patch));
}

export function resetSettings() {
  const win = settings.window;
  for (const k of Object.keys(settings)) delete (settings as unknown as Record<string, unknown>)[k];
  Object.assign(settings, DEFAULTS, { window: win });
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
  bus.emit('settings', Object.keys(DEFAULTS));
}

/** Manual accent colours: 15 swatches in two balanced rows (8 + 7) plus the custom picker as the 16th cell. */
export const PALETTE: string[] = [
  '#0078D4', '#0063B1', '#00B7C3', '#038387', '#00B294', '#107C10', '#498205', '#FFB900',
  '#F7630C', '#DA3B01', '#E81123', '#EA005E', '#E3008C', '#8764B8', '#6B69D6',
];
