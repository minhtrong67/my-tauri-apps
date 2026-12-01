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
    const want = [NOTEPAD, EXPLORER, ...out.known.map((a) => a.exe), ...custom.filter((p) => exists[key(p)])].filter((p) => !have[key(p)]);
    const got = await Promise.all(want.map(async (p) => { try { return [key(p), convertFileSrc(await api.getThumbnail(p, 32, 'icon'))] as const; } catch { return null; } }));
    const add: Record<string, string> = {}; for (const g of got) if (g) add[g[0]] = g[1];
    if (Object.keys(add).length) useApps.setState((s) => ({ icons: { ...s.icons, ...add } }));
  } catch { /* detection is optional */ } finally { busy = false; if (again) { again = false; void refreshApps(); } }
}

export const appIcon = (exe: string | undefined): string | undefined => (exe ? useApps.getState().icons[key(exe)] : undefined);
export const knownApp = (id: string): AppInfo | undefined => useApps.getState().known.find((a) => a.id === id);
/** does a user-added program still exist? (unknown yet counts as yes, so entries do not flicker at startup) */
export const appExists = (exe: string) => useApps.getState().exists[key(exe)] !== false;
export { NOTEPAD, EXPLORER };
