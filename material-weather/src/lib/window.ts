import { useStore } from './store';

export const inTauri = () => !!(window as any).__TAURI_INTERNALS__;
type Win = import('@tauri-apps/api/window').Window;
let win: Win | null = null;
let Logical: typeof import('@tauri-apps/api/window').LogicalSize | null = null;
let timer = 0;
const MIN = { w: 820, h: 600 };
const DEFAULT = { w: 1120, h: 780 };

/**
 * Applies the saved window mode while the window is still hidden, then shows it.
 * Size and maximized state are saved on every resize and again right before the window closes.
 */
export async function initWindow() {
  if (!inTauri()) return;
  try {
    const api = await import('@tauri-apps/api/window');
    win = api.getCurrentWindow();
    Logical = api.LogicalSize;
    await applyWindowMode();
    if (useStore.getState().settings.alwaysOnTop) await win.setAlwaysOnTop(true);
    await win.onResized(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => void saveSize(), 250);
    });
    await win.onCloseRequested(async () => {
      clearTimeout(timer);
      await saveSize();
    });
  } catch (e) {
    console.warn('window init failed', e);
  } finally {
    try {
      await win?.show();
      await win?.setFocus();
    } catch {
      /* the Rust-side safety net shows the window */
    }
  }
}

async function saveSize() {
  const st = useStore.getState();
  if (!win || st.settings.windowMode !== 'remember') return;
  try {
    if ((await win.isMinimized()) || (await win.isFullscreen())) return;
    const prev = st.size ?? DEFAULT;
    if (await win.isMaximized()) return st.saveSize({ w: prev.w, h: prev.h, max: true });
    const sz = (await win.innerSize()).toLogical(await win.scaleFactor());
    if (sz.width < MIN.w - 2 || sz.height < MIN.h - 2) return; // ignore transient tiny sizes
    st.saveSize({ w: Math.round(sz.width), h: Math.round(sz.height), max: false });
  } catch {
    /* ignore */
  }
}

/** Applies "Remember window size" / "Always open maximized" (also when the user switches the option). */
export async function applyWindowMode() {
  if (!win || !Logical) return;
  const { settings, size } = useStore.getState();
  try {
    if (settings.windowMode === 'maximized') return void (await win.maximize());
    if (await win.isMaximized()) await win.unmaximize();
    if (size) {
      const w = Math.min(Math.max(size.w, MIN.w), screen.availWidth);
      const h = Math.min(Math.max(size.h, MIN.h), screen.availHeight);
      await win.setSize(new Logical(w, h));
      await win.center();
      if (size.max) await win.maximize();
    }
  } catch (e) {
    console.warn('applyWindowMode failed', e);
  }
}
export async function setTitle(title: string) {
  try {
    await win?.setTitle(title);
  } catch {
    /* ignore */
  }
}
export async function setOnTop(v: boolean) {
  try {
    await win?.setAlwaysOnTop(v);
  } catch {
    /* ignore */
  }
}
export async function openExternal(url: string) {
  if (inTauri()) {
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      return await openUrl(url);
    } catch (e) {
      console.warn(e);
    }
  }
  window.open(url, '_blank', 'noopener');
}
