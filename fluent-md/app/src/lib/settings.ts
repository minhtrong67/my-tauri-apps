import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_ACCENT } from './theme';

export type ThemeMode = 'system' | 'light' | 'dark';
export type LangPref = 'system' | 'en' | 'vi';
/** Window backdrop. Mica, Mica Alt and Acrylic are Windows materials; Frosted and Liquid Glass are glass styles built on the acrylic backdrop. */
export type Material = 'mica' | 'alt' | 'acrylic' | 'frosted' | 'liquid';
export type SizeKey = 'sm' | 'md' | 'lg';
/** Root font size per option: the whole interface is built in rem, so it scales together. */
export const SIZES: Record<SizeKey, number> = { sm: 14, md: 16, lg: 18 };

export interface Settings {
  mode: ThemeMode;
  /** Use the accent colour of the operating system. */
  accentAuto: boolean;
  /** Custom accent, used when accentAuto is off. */
  accent: string;
  material: Material;
  lang: LangPref;
  size: SizeKey;
  zoom: number;
  wrap: boolean;
  lineNumbers: boolean;
  syncScroll: boolean;
  autosave: boolean;
  restore: boolean;
  spellcheck: boolean;
  saveDir: string;
  /** Share of the width given to the editor in split view. */
  split: number;
}
export const DEFAULT_SETTINGS: Settings = {
  mode: 'system', accentAuto: true, accent: DEFAULT_ACCENT, material: 'mica', lang: 'system', size: 'md', zoom: 100,
  wrap: true, lineNumbers: false, syncScroll: true, autosave: false, restore: true, spellcheck: false, saveDir: '', split: 0.5,
};

interface Store extends Settings { set: (p: Partial<Settings>) => void; reset: () => void }
export const useSettings = create<Store>()(persist(
  (set) => ({ ...DEFAULT_SETTINGS, set: (p) => set(p), reset: () => set({ ...DEFAULT_SETTINGS }) }),
  {
    name: 'fmd.settings', version: 2,
    partialize: (s) => { const { set: _a, reset: _b, ...rest } = s; return rest; },
    migrate: (old, from) => {
      const s = { ...DEFAULT_SETTINGS, ...(old as Partial<Settings>) } as Settings & { font?: unknown };
      if (from < 2) { if ((old as { lang?: string }).lang === 'auto') s.lang = 'system'; s.accentAuto = true; }
      delete s.font;
      return s as unknown as Store;
    },
  },
));
export const getSettings = () => useSettings.getState();
