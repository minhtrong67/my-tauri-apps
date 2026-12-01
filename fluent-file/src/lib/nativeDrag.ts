/* Drag files out of the window into other programs (Explorer, Chrome upload areas such as Google Drive, chat apps ...).
   The in-app drag is pointer based; once the pointer leaves the window a real OS drag takes over (tauri-plugin-drag).
   The OS drag preview imitates Explorer: a large translucent icon with a blue count badge. */
import { startDrag } from '@crabnebula/tauri-plugin-drag';
import { api, IS_TAURI } from './api';
import { isVirtual, baseName, extOf, samePath } from './paths';
import { THUMB_EXT } from './fileTypes';
import { EXT_GLYPH, GLYPHS } from './fileGlyphs.generated';
import { toast } from '../store/ui';
import { errText, useExplorer } from '../store/explorer';

/** 1x1 transparent PNG: the plugin requires an image, so there is always one to hand over */
const BLANK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const W = 84, H = 80, S = 2, ICON = 64, ALPHA = 0.72;
const loadImg = (src: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; setTimeout(() => res(null), 600); });

/** thumbnail as a data URL: it never taints the canvas (a picture loaded from asset:// would, and toDataURL then throws) */
async function thumbOf(path: string): Promise<HTMLImageElement | null> {
  try { return await loadImg(await api.fileDataUrl(await api.getThumbnail(path, 160, 'thumb'))); } catch { return null; }
}

/** one opaque icon (picture, folder or file glyph), drawn on its own canvas so it can be made translucent as a whole */
async function drawIcon(path: string, isDir: boolean): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas'); c.width = c.height = ICON * S;
  const g = c.getContext('2d')!; g.scale(S, S);
  const ext = extOf(baseName(path));
  if (!isDir && THUMB_EXT.has(ext)) {
    const img = await thumbOf(path);
    if (img) {
      const k = Math.min((ICON - 8) / img.width, (ICON - 8) / img.height); const w = img.width * k, h = img.height * k, x = (ICON - w) / 2, y = (ICON - h) / 2;
      g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 4; g.shadowOffsetY = 1; g.fillStyle = '#fff'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
      g.shadowColor = 'transparent'; g.drawImage(img, x, y, w, h); return c;
    }
  }
  if (isDir) {
    g.fillStyle = '#E3A212'; g.beginPath(); g.roundRect(4, 10, 56, 44, 6); g.fill();
    g.fillStyle = '#F7C948'; g.beginPath(); g.roundRect(4, 20, 56, 36, 6); g.fill();
    return c;
  }
  const gk = EXT_GLYPH[ext]; const glyph = gk ? GLYPHS[gk] : undefined; const col = glyph?.c ?? '#8a8f98';
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(13, 4, 38, 56, 5); g.fill();
  g.strokeStyle = col; g.lineWidth = 2.5; g.stroke();
  if (glyph) { g.save(); g.translate(17, 18); g.scale(1.2, 1.2); g.fillStyle = col; try { g.fill(new Path2D(glyph.p)); } catch { /* ignore a bad glyph */ } g.restore(); }
  else { g.fillStyle = col; g.globalAlpha = 0.25; g.fillRect(20, 20, 24, 4); g.fillRect(20, 30, 24, 4); g.fillRect(20, 40, 16, 4); }
  return c;
}

/** like Explorer: a large, see-through icon (stacked for several items) with a blue count badge on it */
async function buildImage(paths: string[]): Promise<string> {
  const n = paths.length; const first = paths[0];
  const st = useExplorer.getState();
  const entry = [st.panes.a, st.panes.b].flatMap((p) => p?.entries ?? []).find((e) => samePath(e.path, first));
  const icon = await drawIcon(first, !!entry?.isDir);
  const c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
  const g = c.getContext('2d'); if (!g) return BLANK;
  g.scale(S, S);
  const x = 2, y = 4; g.globalAlpha = ALPHA; // tight canvas: the picture stays right next to the pointer
  if (n > 2) g.drawImage(icon, x + 12, y - 4, ICON, ICON);
  if (n > 1) g.drawImage(icon, x + 6, y + 2, ICON, ICON);
  g.drawImage(icon, x, y + 8, ICON, ICON);
  g.globalAlpha = 1;
  if (n > 1) {
    const label = n > 99 ? '99+' : String(n); const bw = Math.max(24, 12 + label.length * 9), bh = 22, bx = x + ICON / 2 + 6 - bw / 2, by = y + 44;
    g.fillStyle = '#0067c0'; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.roundRect(bx, by, bw, bh, 4); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = '700 13px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, bx + bw / 2, by + bh / 2 + 0.5);
  }
  try { return c.toDataURL('image/png') || BLANK; } catch { return BLANK; }
}

const safeImage = (paths: string[]) => buildImage(paths).catch(() => BLANK);

let prepared: { key: string; p: Promise<string> } | null = null;
/** call when an in-app drag starts: the OS drag image is built in the background so leaving the window is instant */
export function prepareDragOut(paths: string[]) {
  if (!IS_TAURI) return;
  prepared = { key: paths.join('|'), p: safeImage(paths) };
}

let active = false;
/** true while an OS drag started by this window is running (and just after), so its own drop is not treated as an external file drop */
export const isNativeDragActive = () => active;

export async function dragOut(paths: string[]) {
  const real = paths.filter((p) => p && !isVirtual(p));
  if (!IS_TAURI || !real.length) return;
  active = true;
  try {
    const image = (prepared && prepared.key === paths.join('|') ? await prepared.p : await safeImage(real)) || BLANK;
    try { await startDrag({ item: real, icon: image, mode: 'copy' }); }
    catch (e) { if (image === BLANK) throw e; await startDrag({ item: real, icon: BLANK, mode: 'copy' }); } // the preview must never stop the drag
  } catch (e) { toast(errText(e), 'error'); } finally { prepared = null; setTimeout(() => { active = false; }, 400); }
}
