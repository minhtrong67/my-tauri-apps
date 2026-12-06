// Thin wrapper around the Tauri window API. Everything degrades gracefully in a plain browser.
import { settings, persist, writeNow } from './store.js';

export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
let win = null, api = null, core = null;

async function load() {
  if (!isTauri) return false;
  if (!win) {
    [api, core] = await Promise.all([import('@tauri-apps/api/window'), import('@tauri-apps/api/core')]);
    win = api.getCurrentWindow();
  }
  return true;
}

const MIN_W = 420, MIN_H = 620;

/** Windows accent colour (#RRGGBB) or null when unavailable. */
export async function systemAccent() {
  try {
    if (await load()) { const c = await core.invoke('system_accent'); if (c) return c; }
  } catch { /* fall through */ }
  return null;
}

/** Applies the saved window preference, then shows the window (it starts hidden to avoid flicker). */
export async function startWindow() {
  if (!(await load())) return;
  try {
    if (settings.get('windowMode') === 'maximize') {
      await win.maximize();
    } else {
      const s = persist.read('window', null);
      if (s && s.width >= MIN_W && s.height >= MIN_H) {
        // Never restore larger than the usable screen (e.g. after switching monitors).
        const w = Math.min(s.width, screen.availWidth), h = Math.min(s.height, screen.availHeight);
        await win.setSize(new api.LogicalSize(w, h));
        await win.center();
        if (s.maximized) await win.maximize();
      }
    }
    if (settings.get('alwaysOnTop')) await win.setAlwaysOnTop(true);
    await syncNativeTheme();
  } catch (e) { console.warn('window setup failed', e); }
  finally { try { await win.show(); await win.setFocus(); } catch { /* ignore */ } }
  trackWindow();
}

// ---- remember window size ---------------------------------------------------
// The latest state is kept in memory on every resize and flushed (a) shortly after the user stops
// resizing and (b) synchronously when the page unloads, so closing right after a resize never loses it.
let pending = null, timer = 0, busy = false;

async function capture() {
  if (settings.get('windowMode') !== 'remember' || busy) return;
  busy = true;
  try {
    if (await win.isMinimized()) return;
    const prev = persist.read('window', {}) || {};
    if (await win.isMaximized()) { pending = { ...prev, maximized: true }; return; }
    const size = (await win.innerSize()).toLogical(await win.scaleFactor());
    if (size.width < MIN_W || size.height < MIN_H) return;
    pending = { width: Math.round(size.width), height: Math.round(size.height), maximized: false };
  } catch { /* ignore */ } finally { busy = false; }
}
function flush() { if (pending && settings.get('windowMode') === 'remember') { writeNow('window', pending); pending = null; } }

function trackWindow() {
  win.onResized(() => { clearTimeout(timer); timer = setTimeout(async () => { await capture(); flush(); }, 250); });
  settings.on('windowMode', async (m) => { if (m === 'remember') { await capture(); flush(); } });
  addEventListener('pagehide', flush);
  addEventListener('beforeunload', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
}

export async function setAlwaysOnTop(on) { if (await load()) try { await win.setAlwaysOnTop(on); } catch { /* ignore */ } }
export async function syncNativeTheme() {
  if (!(await load())) return;
  const m = settings.get('theme');
  try { await win.setTheme(m === 'system' ? null : m); } catch { /* ignore */ }
}
