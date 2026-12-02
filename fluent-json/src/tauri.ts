import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow, LogicalSize, PhysicalPosition, availableMonitors } from '@tauri-apps/api/window';
import { getCurrentWebview } from '@tauri-apps/api/webview';
import { open as openDialog, save as saveDialog } from '@tauri-apps/plugin-dialog';
import { settings, update, type Material } from './settings';
import { basename } from './ui';
import { debounce } from './bus';

export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Resolve with the promise's value, or `fallback` if it rejects or takes longer than `ms` (a stalled native call must never freeze the UI). */
export function guard<T>(p: Promise<T> | T, ms = 1500, fallback?: T): Promise<T | undefined> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    Promise.resolve(p).then((v) => { clearTimeout(timer); resolve(v); }, () => { clearTimeout(timer); resolve(fallback); });
  });
}

export interface LoadedFile { path: string | null; name: string; text: string }

const FILTERS = [
  { name: 'JSON', extensions: ['json', 'jsonc', 'json5', 'geojson', 'webmanifest', 'har'] },
  { name: 'All files', extensions: ['*'] },
];

export async function readPath(path: string): Promise<LoadedFile> {
  const text = await invoke<string>('read_text_file', { path });
  return { path, name: basename(path), text };
}

/** Show the native open dialog (or a browser file picker) and read the chosen files. */
export async function pickFiles(): Promise<LoadedFile[]> {
  if (isTauri) {
    const sel = await openDialog({ multiple: true, filters: FILTERS });
    const paths = sel == null ? [] : Array.isArray(sel) ? sel : [sel];
    return Promise.all(paths.map(readPath));
  }
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.multiple = true; inp.accept = '.json,.jsonc,.json5,.geojson,application/json,text/*';
    inp.onchange = async () => resolve(await Promise.all(Array.from(inp.files ?? []).map(fromFile)));
    inp.oncancel = () => resolve([]);
    inp.click();
  });
}

export async function fromFile(f: File): Promise<LoadedFile> {
  return { path: null, name: f.name, text: (await f.text()).replace(/^\uFEFF/, '') };
}

/** Save text. Returns the final path (or name in browser mode), or null when cancelled. */
export async function saveText(opts: { text: string; path?: string | null; name: string; filters?: { name: string; extensions: string[] }[] }): Promise<string | null> {
  if (isTauri) {
    let path = opts.path ?? null;
    if (!path) {
      path = await saveDialog({ defaultPath: opts.name, filters: opts.filters ?? [{ name: 'JSON', extensions: ['json'] }, { name: 'All files', extensions: ['*'] }] });
      if (!path) return null;
    }
    await invoke('write_text_file', { path, content: opts.text });
    return path;
  }
  const url = URL.createObjectURL(new Blob([opts.text], { type: 'text/plain;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: opts.name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return opts.name;
}

export async function saveTextAs(opts: { text: string; name: string; filters?: { name: string; extensions: string[] }[] }) {
  return saveText({ ...opts, path: null });
}

export async function launchFiles(): Promise<string[]> {
  if (!isTauri) return [];
  try { return await invoke<string[]>('launch_files'); } catch { return []; }
}

export function onOpenFiles(cb: (paths: string[]) => void) {
  if (isTauri) void guard(listen<string[]>('open-files', (e) => cb(e.payload ?? [])), 3000);
}

/** Files dropped on the window (native in Tauri, HTML5 in the browser). */
export function onFilesDropped(cb: (files: LoadedFile[]) => void, hover: (on: boolean) => void) {
  if (isTauri) {
    void guard(getCurrentWebview().onDragDropEvent(async (e) => {
      const p = e.payload;
      if (p.type === 'over' || p.type === 'enter') hover(true);
      else if (p.type === 'leave') hover(false);
      else if (p.type === 'drop') {
        hover(false);
        const files: LoadedFile[] = [];
        for (const path of p.paths) { try { files.push(await readPath(path)); } catch { /* skip unreadable */ } }
        if (files.length) cb(files);
      }
    }), 3000);
    return;
  }
  let depth = 0;
  window.addEventListener('dragenter', (e) => { if (e.dataTransfer?.types.includes('Files')) { depth++; hover(true); } });
  window.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) hover(false); });
  window.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
  window.addEventListener('drop', async (e) => {
    if (!e.dataTransfer?.files.length) return;
    e.preventDefault(); depth = 0; hover(false);
    cb(await Promise.all(Array.from(e.dataTransfer.files).map(fromFile)));
  });
}

/* ───────────────────────────── window ───────────────────────────── */

export async function setWindowTitle(title: string) {
  if (isTauri) void guard(getCurrentWindow().setTitle(title), 1500);
  document.title = title;
}

interface Mon { position: { x: number; y: number }; size: { width: number; height: number }; scaleFactor: number }

/** The monitor that contains the point, or null when it is off-screen (e.g. an unplugged display). */
async function monitorAt(x: number, y: number): Promise<Mon | null> {
  try {
    const mons = (await availableMonitors()) as Mon[];
    return mons.find((m) => x >= m.position.x - 40 && x < m.position.x + m.size.width - 80 && y >= m.position.y - 10 && y < m.position.y + m.size.height - 80) ?? null;
  } catch { return null; }
}

const MIN_W = 480, MIN_H = 520;

/** Apply the window start-up behaviour chosen in Settings, then reveal the window. Every native call is time-boxed. */
export async function initWindow() {
  if (!isTauri) return;
  const win = getCurrentWindow();
  try {
    if (settings.windowMode === 'maximized') await guard(win.maximize());
    else if (settings.window) {
      const s = settings.window;
      const mon = s.x !== undefined && s.y !== undefined ? await guard(monitorAt(s.x, s.y), 1200, null) : null;
      // Never restore a window larger than the screen it lands on.
      const maxW = mon ? Math.floor(mon.size.width / mon.scaleFactor) : Infinity;
      const maxH = mon ? Math.floor(mon.size.height / mon.scaleFactor) : Infinity;
      await guard(win.setSize(new LogicalSize(Math.min(maxW, Math.max(MIN_W, s.w)), Math.min(maxH, Math.max(MIN_H, s.h)))));
      if (mon && s.x !== undefined && s.y !== undefined) await guard(win.setPosition(new PhysicalPosition(s.x, s.y)));
      else await guard(win.center());
      if (s.maximized) await guard(win.maximize());
    }
  } catch (e) { console.warn('window init', e); }
  await guard(win.show());
  await guard(win.setFocus());

  // Geometry is saved quietly (no settings event) and flushed when the window closes.
  const save = debounce(() => { void captureWindow(); }, 400);
  void guard(win.onResized(save), 3000);
  void guard(win.onMoved(save), 3000);
}

/** Persist the current window geometry right now. Does nothing unless "Remember size" is selected. */
export async function captureWindow(force = false) {
  if (!isTauri || (!force && settings.windowMode !== 'remember')) return;
  const win = getCurrentWindow();
  try {
    if (await win.isMinimized()) return;
    const prev = settings.window ?? { w: 1180, h: 760 };
    if (await win.isMaximized()) { update({ window: { ...prev, maximized: true } }, true); return; }
    const [size, pos, f] = await Promise.all([win.innerSize(), win.outerPosition(), win.scaleFactor()]);
    if (pos.x < -10000 || size.width < 200) return; // minimised / not laid out yet
    update({ window: { w: Math.round(size.width / f), h: Math.round(size.height / f), x: pos.x, y: pos.y, maximized: false } }, true);
  } catch { /* ignore */ }
}

export function onCloseRequested(handler: () => Promise<boolean>) {
  if (isTauri) {
    const win = getCurrentWindow();
    void guard(win.onCloseRequested(async (e) => {
      e.preventDefault();
      let ok = true;
      try { ok = await handler(); } catch (err) { console.error(err); }
      if (ok) { await guard(captureWindow(), 800); await win.destroy(); }
    }), 3000);
  }
}

/* ───────────────────────────── window material (Mica, Mica Alt, Acrylic, Frosted Glass, Liquid Glass) ───────────────────────────── */

let materialQueue: Promise<unknown> = Promise.resolve();

/** Ask the native shell to apply a backdrop material. Resolves true when it is active, false when unsupported. Calls are serialised. */
export function setWindowMaterial(material: Material, theme: 'light' | 'dark' | null): Promise<boolean> {
  if (!isTauri) return Promise.resolve(false);
  const run = async () => {
    const r = await guard(invoke<string>('set_window_material', { material, theme }).then(() => true, (e) => { console.warn('material', e); return false; }), 4000, false);
    return !!r;
  };
  const p = materialQueue.then(run, run);
  materialQueue = p;
  return p;
}

/** The accent colour chosen in Windows Settings (#RRGGBB), or null when unavailable. */
export async function systemAccent(): Promise<string | null> {
  if (!isTauri) return null;
  const v = await guard(invoke<string>('system_accent_color').catch(() => null), 1500, null);
  return v && /^#[0-9a-f]{6}$/i.test(v) ? v : null;
}

/* ───────────────────────────── custom title bar ───────────────────────────── */

const CAP = {
  min: '<svg viewBox="0 0 10 10" width="10" height="10"><path d="M0 5.5h10" fill="none" stroke="currentColor"/></svg>',
  max: '<svg viewBox="0 0 10 10" width="10" height="10"><rect x=".5" y=".5" width="9" height="9" fill="none" stroke="currentColor"/></svg>',
  restore: '<svg viewBox="0 0 10 10" width="10" height="10"><path d="M2.5 2.5V.5h7v7h-2M.5 2.5h7v7h-7z" fill="none" stroke="currentColor"/></svg>',
  close: '<svg viewBox="0 0 10 10" width="10" height="10"><path d="M0 0l10 10M10 0L0 10" fill="none" stroke="currentColor"/></svg>',
};

/** Draw the window buttons (the native title bar is off so the app can paint its own over Mica / Acrylic / Glass). */
type CapKey = 'win.min' | 'win.max' | 'win.restore' | 'win.close';
let capRepaint: (() => void) | null = null;
let capLabel: (k: CapKey) => string = (k) => k;
export function initCaption(labelFn: (k: CapKey) => string) {
  capLabel = labelFn;
  if (capRepaint) { capRepaint(); return; } // language changed: only refresh the tooltips
  const host = document.getElementById('caption');
  if (!isTauri || !host) return;
  document.documentElement.dataset.chrome = 'custom';
  const win = getCurrentWindow();
  let maxed = false;
  const label = (k: CapKey) => capLabel(k);
  const paint = () => {
    host.innerHTML = `<button data-c="min" aria-label="${label('win.min')}" title="${label('win.min')}">${CAP.min}</button>`
      + `<button data-c="max" aria-label="${maxed ? label('win.restore') : label('win.max')}" title="${maxed ? label('win.restore') : label('win.max')}">${maxed ? CAP.restore : CAP.max}</button>`
      + `<button data-c="close" class="close" aria-label="${label('win.close')}" title="${label('win.close')}">${CAP.close}</button>`;
  };
  const refresh = debounce(async () => {
    const m = !!(await guard(win.isMaximized(), 1000, false));
    if (m !== maxed) { maxed = m; document.documentElement.dataset.maximized = m ? '1' : '0'; paint(); }
  }, 80);
  capRepaint = paint;
  paint();
  host.addEventListener('click', (e) => {
    const c = (e.target as HTMLElement).closest<HTMLElement>('[data-c]')?.dataset.c;
    if (c === 'min') void win.minimize();
    else if (c === 'max') void win.toggleMaximize();
    else if (c === 'close') void win.close();
  });
  void guard(win.onResized(refresh), 3000);
  refresh();
}
