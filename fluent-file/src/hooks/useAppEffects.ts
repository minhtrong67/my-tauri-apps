import { useEffect, useState } from 'react';
import { Effect, EffectState } from '@tauri-apps/api/window';
import { refreshApps } from '../lib/apps';
import { api, appWindow, IS_TAURI, listen, onFileDrop } from '../lib/api';
import { applyTheme, AUTO_SEED, onSystemSchemeChange, setSystemAccent } from '../lib/theme';
import { useSettings } from '../store/settings';
import { t } from '../lib/i18n';
import { newTab, onFileOp, refresh, runPaste, toggleTreeRefresh, useExplorer, openNewWindow } from '../store/explorer';
import { useUI, toast } from '../store/ui';
import { isVirtual } from '../lib/paths';
import { isNativeDragActive } from '../lib/nativeDrag';
import { restoreWindow, snapshotWindow } from '../lib/windowState';
import type { PaneId } from '../lib/types';

let fxSeq = 0; let fxChain: Promise<void> = Promise.resolve();

/** Theme, language, window effect, window title/size, watcher events, native file drops and tray. */
export function useAppEffects() {
  const theme = useSettings((s) => s.theme); const seed = useSettings((s) => s.seed); const font = useSettings((s) => s.font);
  const uiFont = useSettings((s) => s.uiFont); const density = useSettings((s) => s.density); const lang = useSettings((s) => s.lang);

  // "Automatic" accent: follow the Windows accent colour (re-read when the window regains focus)
  const [accentTick, setAccentTick] = useState(0);
  useEffect(() => {
    if (seed !== AUTO_SEED) return;
    const read = () => api.getAccentColor().then((c) => { setSystemAccent(c); setAccentTick((n) => n + 1); }).catch(() => {});
    void read(); window.addEventListener('focus', read);
    return () => window.removeEventListener('focus', read);
  }, [seed]);

  useEffect(() => {
    const apply = () => { const dark = applyTheme({ theme, seed, font, uiFont, density }); if (appWindow) void appWindow.setTheme(theme === 'system' ? null : dark ? 'dark' : 'light').catch(() => {}); };
    apply(); return onSystemSchemeChange(() => { if (theme === 'system') apply(); });
  }, [theme, seed, font, uiFont, density, accentTick]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  // programs for the "Open with" / TortoiseSVN menu entries: look again at start, when the window gets focus (a program may have been
  // installed or removed) and when the user's list changes
  const openApps = useSettings((s) => s.openApps); const customMenu = useSettings((s) => s.customMenu);
  useEffect(() => { void refreshApps(); }, [openApps, customMenu]);
  useEffect(() => {
    let last = 0;
    const f = () => { if (Date.now() - last < 3000) return; last = Date.now(); void refreshApps(); void api.toolsAvailable().then((tools) => useExplorer.setState({ tools })).catch(() => {}); };
    window.addEventListener('focus', f); return () => window.removeEventListener('focus', f);
  }, []);

  // `data-modal` on <html> while any dialog is open: the effects below blur the app behind a translucent dialog
  useEffect(() => useUI.subscribe((st) => { document.documentElement.toggleAttribute('data-modal', Object.values(st.modals).some(Boolean)); }), []);

  // window effect behind the app (Settings > Appearance). Each change first clears the previous effect (otherwise Windows keeps both
  // and they pile up), and changes are applied one after another. Without support the window just stays solid.
  const windowFx = useSettings((s) => s.windowFx);
  useEffect(() => {
    const root = document.documentElement; const win = appWindow;
    if (!win) { root.dataset.fx = 'none'; return; }
    const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const seq = ++fxSeq;
    const base: [number, number, number] = dark ? [32, 32, 32] : [243, 243, 243];
    const tint = (a: number): [number, number, number, number] => [...base, a];
    const cool: [number, number, number] = dark ? [26, 30, 46] : [238, 243, 255];
    const fx: Record<string, { effects: Effect[]; color?: [number, number, number, number] }> = {
      mica: { effects: [Effect.Mica] }, // follows the window theme (set from the Theme setting)
      acrylic: { effects: [Effect.Acrylic], color: tint(95) },
      acrylicAlt: { effects: [Effect.Acrylic], color: tint(215) },
      liquid: { effects: [Effect.Acrylic], color: [...cool, 28] },
      frosted: { effects: [Effect.Acrylic], color: tint(165) },
      glass: { effects: [Effect.Acrylic], color: [...cool, 14] }
    };
    const pick = fx[windowFx] || fx.mica;
    fxChain = fxChain.then(async () => {
      if (seq !== fxSeq) return; // a newer choice is already queued
      try {
        await win.clearEffects();
        // Windows 11: the system backdrop (clean edges, rounded corners). Older Windows: the legacy effect with a tint colour.
        try { await api.setBackdrop(windowFx === 'mica' ? 'mica' : 'acrylic', dark); }
        catch { await win.setEffects({ effects: pick.effects, state: EffectState.Active, ...(pick.color ? { color: pick.color } : {}) }); }
        if (seq === fxSeq) root.dataset.fx = windowFx;
      } catch { if (seq === fxSeq) root.dataset.fx = 'none'; }
    });
  }, [windowFx, theme]);

  // window title follows the active folder
  const path = useExplorer((s) => s.panes[s.activePane].path);
  useEffect(() => {
    const name = path && !isVirtual(path) ? path.split(/[\\/]/).filter(Boolean).pop() || path : '';
    const title = name ? `${name} – Fluent File` : 'Fluent File';
    document.title = title; if (appWindow) void appWindow.setTitle(title).catch(() => {});
  }, [path]);

  // remember / maximise the window (size, position, monitor); only the main window writes the saved state
  const mode = useSettings((s) => s.windowMode);
  useEffect(() => {
    const win = appWindow;
    if (!win) return;
    const isMain = win.label === 'main';
    let timer = 0; const offs: (() => void)[] = []; let off = false;
    const save = () => {
      if (!isMain || useSettings.getState().windowMode !== 'remember') return;
      void snapshotWindow(win, useSettings.getState().winState).then((st) => { if (st) useSettings.getState().set({ winState: st }); });
    };
    const later = () => { window.clearTimeout(timer); timer = window.setTimeout(save, 300); };
    void (async () => {
      const s = useSettings.getState();
      try { await restoreWindow(win, s.windowMode === 'remember' || s.windowMode === 'maximized' ? s.winState : null, s.windowMode === 'maximized', isMain); } catch { /* ignore */ }
      await win.show().catch(() => {});
      if (off) return;
      for (const reg of [win.onResized(later), win.onMoved(later)]) void reg.then((u) => { if (off) u(); else offs.push(u); });
    })();
    window.addEventListener('beforeunload', save);
    return () => { off = true; window.clearTimeout(timer); window.removeEventListener('beforeunload', save); offs.forEach((u) => u()); };
  }, []);
  useEffect(() => { // switching the option while running takes effect immediately
    if (!appWindow) return;
    if (mode === 'maximized') void appWindow.maximize().catch(() => {});
  }, [mode]);

  // backend events
  useEffect(() => {
    const offs: (() => void)[] = [];
    void listen<{ done: number; total: number; name: string }>('fileop', onFileOp).then((u) => offs.push(u));
    void listen<string | null>('open-path', (path) => { if (path) newTab(useExplorer.getState().activePane, path); }).then((u) => offs.push(u));
    void listen<{ id: PaneId; path: string }>('fs-changed', (p) => { void refresh(p.id); toggleTreeRefresh(p.path); }).then((u) => offs.push(u));
    void listen('tray-new-window', () => { void openNewWindow(useExplorer.getState().panes.a.path); }).then((u) => offs.push(u));
    return () => offs.forEach((u) => u());
  }, []);
  // re-read the folder when the window regains focus (covers changes the watcher cannot see)
  useEffect(() => {
    const f = () => { void refresh('a'); if (useSettings.getState().dualPane) void refresh('b'); };
    window.addEventListener('focus', f); return () => window.removeEventListener('focus', f);
  }, []);

  // files dropped from Explorer onto the window → copy into the folder under the cursor
  useEffect(() => {
    let un: (() => void) | undefined; let hover: HTMLElement | null = null;
    const mark = (el: HTMLElement | null) => { if (hover !== el) { hover?.classList.remove('drop-target'); hover = el; hover?.classList.add('drop-target'); } };
    void onFileDrop((e) => {
      if (isNativeDragActive()) { useUI.setState({ extDrop: { active: false } }); mark(null); return; } // our own drag-out coming back over the window
      if (e.type === 'enter' || e.type === 'over') { useUI.setState({ extDrop: { active: true } }); const el = e.x !== undefined ? (document.elementFromPoint(e.x, e.y as number) as HTMLElement | null) : null; mark(el?.closest<HTMLElement>('[data-drop-path]:not([data-drop-path=""])') ?? null); }
      else if (e.type === 'leave') { useUI.setState({ extDrop: { active: false } }); mark(null); }
      else if (e.type === 'drop') {
        useUI.setState({ extDrop: { active: false } });
        const el = e.x !== undefined ? (document.elementFromPoint(e.x, e.y as number) as HTMLElement | null) : null;
        const target = el?.closest<HTMLElement>('[data-drop-path]:not([data-drop-path=""])')?.dataset.dropPath || useExplorer.getState().panes[useExplorer.getState().activePane].path;
        mark(null);
        if (target && !isVirtual(target) && e.paths?.length) void runPaste(e.paths, target, false); else toast(t('msg.noTarget'), 'warning');
      }
    }).then((u) => { un = u; });
    return () => { un?.(); mark(null); };
  }, []);

  // tray + global shortcut
  const tray = useSettings((s) => s.trayEnabled); const sc = useSettings((s) => s.globalShortcut);
  useEffect(() => { if (IS_TAURI) void api.setTray(tray, [t('tray.open'), t('tray.newWindow'), t('tray.quit')]).catch(() => {}); }, [tray, lang]);
  useEffect(() => { if (IS_TAURI) void api.setGlobalShortcut(sc).catch(() => { toast(t('err.shortcut'), 'warning'); useSettings.getState().set({ globalShortcut: false }); }); }, [sc]);
}
