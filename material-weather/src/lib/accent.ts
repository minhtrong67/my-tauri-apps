import { create } from 'zustand';
import { DEFAULT_SEED } from './store';
import { inTauri } from './window';
import type { ColorMode } from './types';

const KEY = 'wx.seed.v1';
type Remembered = Partial<Record<'auto' | 'weather', string>>;
const read = (): Remembered => {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') as Remembered; } catch { return {}; }
};
/** Last colour used by "Auto" / "Weather", so the very first paint already has the right theme. */
export function remember(mode: 'auto' | 'weather', color: string) {
  const r = read();
  if (r[mode] === color) return;
  try { localStorage.setItem(KEY, JSON.stringify({ ...r, [mode]: color })); } catch { /* ignore */ }
}
export function startSeed(mode: ColorMode, seed: string): string {
  return mode === 'custom' ? seed : read()[mode] ?? (mode === 'auto' ? DEFAULT_SEED : seed);
}

const HEX = /^#[0-9a-f]{6}$/i;
function cssAccent(): string | null {
  try {
    if (!CSS.supports('color', 'AccentColor')) return null;
    const el = document.createElement('span');
    el.style.color = 'AccentColor';
    document.body.appendChild(el);
    const m = getComputedStyle(el).color.match(/\d+/g);
    el.remove();
    if (!m || m.length < 3) return null;
    return '#' + m.slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();
  } catch {
    return null;
  }
}
/** System accent colour: from the OS (Windows registry) with the CSS `AccentColor` keyword as fallback. */
export async function readSystemAccent(): Promise<string | null> {
  if (inTauri()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const c = await invoke<string | null>('system_accent');
      if (c && HEX.test(c)) return c.toUpperCase();
    } catch { /* fall through */ }
  }
  return cssAccent();
}

/** The current system accent (shown in Settings next to the "Auto" option). */
export const useAccent = create<{ color: string }>(() => ({ color: startSeed('auto', DEFAULT_SEED) }));

export async function refreshAccent() {
  const c = await readSystemAccent();
  if (!c) return;
  remember('auto', c);
  if (useAccent.getState().color !== c) useAccent.setState({ color: c });
}

/** Keeps `useAccent` in sync while "Auto" is selected (on start and whenever the window regains focus). */
export function watchAccent(): () => void {
  void refreshAccent();
  const on = () => void refreshAccent();
  window.addEventListener('focus', on);
  return () => window.removeEventListener('focus', on);
}
