/* Programs installed on this PC (VS Code, Zed, TortoiseSVN ...) and the user's own "Open with" programs.
   They are looked up when the app starts and every time the window gets focus, so a program that was uninstalled
   disappears from the context menu by itself. Real program icons are shown in the menus. */
import { create } from 'zustand';
import { api, convertFileSrc, IS_TAURI } from './api';
import { getSettings } from '../store/settings';
import type { AppInfo } from './types';

interface AppsState { known: AppInfo[]; exists: Record<string, boolean>; icons: Record<string, string> }
export const useApps = create<AppsState>(() => ({ known: [], exists: {}, icons: {} }));

const key = (p: string) => p.toLowerCase();
const NOTEPAD = 'C:\\Windows\\notepad.exe';
const EXPLORER = 'C:\\Windows\\explorer.exe';
const POWERSHELL = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
let busy = false, again = false;

export async function refreshApps() {
  if (!IS_TAURI) return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    const S = getSettings();
    // the user's programs, plus absolute program paths used by custom menu entries
    const custom = [...new Set([...S.openApps.map((a) => a.exe), ...S.customMenu.map((c) => c.program).filter((p) => /^[A-Za-z]:[\\/]/.test(p))])];
    const out = await api.detectApps(custom);
    const exists: Record<string, boolean> = {}; custom.forEach((p, i) => { exists[key(p)] = !!out.exists[i]; });
    useApps.setState({ known: out.known, exists });
    // icons: only for what is still installed, fetched once
    const have = useApps.getState().icons;
    const want = [NOTEPAD, EXPLORER, POWERSHELL, ...out.known.map((a) => a.exe), ...custom.filter((p) => exists[key(p)])].filter((p) => !have[key(p)]);
    const got = await Promise.all(want.map(async (p) => { try { return [key(p), convertFileSrc(await api.getThumbnail(p, 32, 'icon'))] as const; } catch { return null; } }));
    const add: Record<string, string> = {}; for (const g of got) if (g) add[g[0]] = g[1];
    if (Object.keys(add).length) useApps.setState((s) => ({ icons: { ...s.icons, ...add } }));
  } catch { /* detection is optional */ } finally { busy = false; if (again) { again = false; void refreshApps(); } }
}

export const appIcon = (exe: string | undefined): string | undefined => (exe ? useApps.getState().icons[key(exe)] : undefined);
export const knownApp = (id: string): AppInfo | undefined => useApps.getState().known.find((a) => a.id === id);
/** does a user-added program still exist? (unknown yet counts as yes, so entries do not flicker at startup) */
export const appExists = (exe: string) => useApps.getState().exists[key(exe)] !== false;
/** Windows Terminal's icon (dark window with a prompt). The app's own exe lives in a protected folder, so its icon cannot be read from there. */
const TERMINAL_SVG = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect x='1.5' y='4' width='29' height='24' rx='3.5' fill='#2c2c2e'/><path d='M1.5 7.5A3.5 3.5 0 0 1 5 4h22a3.5 3.5 0 0 1 3.5 3.5V10h-29z' fill='#767678'/><path d='M8.5 14.5l5 4-5 4' fill='none' stroke='#fff' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/><path d='M16 23h8' stroke='#fff' stroke-width='2.4' stroke-linecap='round'/></svg>";
const TERMINAL_ICON = 'data:image/svg+xml;utf8,' + encodeURIComponent(TERMINAL_SVG);
export { NOTEPAD, EXPLORER, POWERSHELL, TERMINAL_ICON };
