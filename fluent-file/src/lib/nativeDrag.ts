/* Drag files out of the window into other programs (Explorer, Chrome upload areas such as Google Drive, chat apps ...).
   The in-app drag is pointer based; once the pointer leaves the window a real OS drag takes over (tauri-plugin-drag).
   The OS drag preview is one small card (icon + name + count) like the one Google Drive shows. */
import { startDrag } from '@crabnebula/tauri-plugin-drag';
import { api, IS_TAURI } from './api';
import { isVirtual, baseName, extOf, samePath } from './paths';
import { THUMB_EXT } from './fileTypes';
import { EXT_GLYPH, GLYPHS } from './fileGlyphs.generated';
import { toast } from '../store/ui';
import { errText, useExplorer } from '../store/explorer';

/** 1x1 transparent PNG: the plugin requires an image, so there is always one to hand over */
const BLANK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const W = 244, H = 64, S = 2;
const loadImg = (src: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; setTimeout(() => res(null), 600); });

/** thumbnail as a data URL: it never taints the canvas (a picture loaded from asset:// would, and toDataURL then throws) */
async function thumbOf(path: string): Promise<HTMLImageElement | null> {
  try { return await loadImg(await api.fileDataUrl(await api.getThumbnail(path, 96, 'thumb'))); } catch { return null; }
}

async function buildImage(paths: string[]): Promise<string> {
  const n = paths.length; const first = paths[0];
  const st = useExplorer.getState();
  const entry = [st.panes.a, st.panes.b].flatMap((p) => p?.entries ?? []).find((e) => samePath(e.path, first));
  const name = baseName(first); const ext = extOf(name);
  const dark = document.documentElement.dataset.scheme === 'dark';
  const c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
  const g = c.getContext('2d'); if (!g) return BLANK;
  g.scale(S, S);
  const bx = 8, by = 10, bw = 212, bh = 40; // the card; the rest of the canvas holds its shadow and the badge
  const bg = dark ? '#2b2b2b' : '#ffffff', line = dark ? '#4a4a4a' : '#d0d0d0';
  const card = (dx: number, a: number) => {
    g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
    g.fillStyle = bg; g.strokeStyle = line; g.beginPath(); g.roundRect(bx + dx, by + dx, bw, bh, 8); g.fill(); g.shadowColor = 'transparent'; g.stroke(); g.restore();
  };
  if (n > 1) card(5, 0.7);
  card(0, 1);

  // icon 24x24 at the left of the card
  const ix = bx + 10, iy = by + 8, is = 24;
  let drawn = false;
  if (entry && !entry.isDir && THUMB_EXT.has(ext)) {
    const img = await thumbOf(first);
    if (img) {
      const k = Math.min(is / img.width, is / img.height); const w = img.width * k, h = img.height * k;
      g.drawImage(img, ix + (is - w) / 2, iy + (is - h) / 2, w, h); drawn = true;
    }
  }
  if (!drawn) {
    if (entry?.isDir) {
      g.fillStyle = '#E3A212'; g.beginPath(); g.roundRect(ix, iy + 3, 24, 18, 3); g.fill();
      g.fillStyle = '#F7C948'; g.beginPath(); g.roundRect(ix, iy + 8, 24, 14, 3); g.fill();
    } else {
      const gk = EXT_GLYPH[ext]; const glyph = gk ? GLYPHS[gk] : undefined; const col = glyph?.c ?? '#8a8f98';
      g.fillStyle = col; g.globalAlpha = 0.22; g.beginPath(); g.roundRect(ix + 3, iy, 18, 24, 3); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath(); g.roundRect(ix + 3, iy, 18, 24, 3); g.stroke();
      if (glyph) { g.save(); g.translate(ix + 3, iy + 5); g.scale(0.62, 0.62); g.fillStyle = glyph.c; try { g.fill(new Path2D(glyph.p)); } catch { /* ignore a bad glyph */ } g.restore(); }
    }
  }
  // name (+ count)
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = dark ? '#ffffff' : '#1a1a1a';
  g.font = '600 13px "Segoe UI", system-ui, sans-serif';
  const max = bw - 56;
  let label = n === 1 ? name : `${n} items`;
  if (g.measureText(label).width > max) { while (label.length > 3 && g.measureText(label + '…').width > max) label = label.slice(0, -1); label += '…'; }
  g.fillText(label, ix + is + 10, by + bh / 2 + 0.5);
  if (n > 1) {
    const cx = bx + bw - 2, cy = by + 2;
    g.fillStyle = '#0067c0'; g.beginPath(); g.arc(cx, cy, 10, 0, Math.PI * 2); g.fill();
    g.strokeStyle = bg; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#fff'; g.font = '700 11px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(n > 99 ? '99+' : String(n), cx, cy + 0.5);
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
