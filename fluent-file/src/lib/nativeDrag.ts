/* Drag files out of the window into other programs (Explorer, Chrome upload areas, chat apps ...).
   The in-app drag is pointer based; once the pointer leaves the window a real OS drag takes over (tauri-plugin-drag). */
import { startDrag } from '@crabnebula/tauri-plugin-drag';
import { convertFileSrc } from '@tauri-apps/api/core';
import { api, IS_TAURI } from './api';
import { isVirtual, baseName, extOf, samePath } from './paths';
import { THUMB_EXT } from './fileTypes';
import { EXT_GLYPH, GLYPHS } from './fileGlyphs.generated';
import { toast } from '../store/ui';
import { errText, useExplorer } from '../store/explorer';

const W = 252, H = 76;
const loadImg = (src: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; setTimeout(() => res(null), 700); });

/** Drag image: stacked cards, the first item's thumbnail or icon, its name and a count - prepared while the in-app drag starts. */
async function buildImage(paths: string[]): Promise<string> {
  const n = paths.length; const first = paths[0];
  const st = useExplorer.getState();
  const entry = [st.panes.a, st.panes.b].flatMap((p) => p?.entries ?? []).find((e) => samePath(e.path, first));
  const name = baseName(first); const ext = extOf(name);
  const dark = document.documentElement.dataset.scheme === 'dark';
  const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
  const g = c.getContext('2d'); if (!g) return '';
  g.scale(2, 2);
  const CW = 232, CH = 60; const bg = dark ? '#2d2d2d' : '#ffffff'; const line = dark ? '#555' : '#c9c9c9';
  const card = (dx: number, dy: number, a: number) => {
    g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
    g.fillStyle = bg; g.strokeStyle = line; g.beginPath(); g.roundRect(2 + dx, 2 + dy, CW, CH, 9); g.fill(); g.shadowColor = 'transparent'; g.stroke(); g.restore();
  };
  if (n > 2) card(12, 12, 0.55);
  if (n > 1) card(6, 6, 0.8);
  card(0, 0, 1);

  // icon area 44x44 at (12,10)
  const ix = 12, iy = 10, is = 44;
  let drawn = false;
  if (!entry?.isDir && THUMB_EXT.has(ext)) {
    try {
      const url = convertFileSrc(await api.getThumbnail(first, 128, 'thumb')); const img = await loadImg(url);
      if (img) {
        const k = Math.min(is / img.width, is / img.height); const w = img.width * k, h = img.height * k;
        g.save(); g.beginPath(); g.roundRect(ix + (is - w) / 2, iy + (is - h) / 2, w, h, 4); g.clip(); g.drawImage(img, ix + (is - w) / 2, iy + (is - h) / 2, w, h); g.restore();
        drawn = true;
      }
    } catch { /* fall through to the icon */ }
  }
  if (!drawn) {
    if (entry?.isDir) {
      const back = new Path2D(); back.roundRect(ix + 2, iy + 6, 40, 32, 5); g.fillStyle = '#E3A212'; g.fill(back);
      const fr = g.createLinearGradient(0, iy + 14, 0, iy + 40); fr.addColorStop(0, '#FFE08A'); fr.addColorStop(1, '#F7B729');
      g.fillStyle = fr; g.beginPath(); g.roundRect(ix + 1, iy + 14, 42, 26, 5); g.fill();
    } else {
      const gk = EXT_GLYPH[ext]; const glyph = gk ? GLYPHS[gk] : undefined; const col = glyph?.c ?? '#8a8f98';
      g.fillStyle = dark ? '#3a3a3a' : '#eef0f3'; g.beginPath(); g.roundRect(ix + 6, iy, 32, 44, 5); g.fill();
      g.fillStyle = col; g.globalAlpha = 0.25; g.beginPath(); g.roundRect(ix + 6, iy, 32, 44, 5); g.fill(); g.globalAlpha = 1;
      if (glyph) { g.save(); g.translate(ix + 8, iy + 12); g.scale(1.1, 1.1); g.fillStyle = glyph.c; g.fill(new Path2D(glyph.p)); g.restore(); }
    }
  }
  // text
  const fg = dark ? '#ffffff' : '#1a1a1a', sub = dark ? '#c8c8c8' : '#5c5c5c';
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = '600 14px "Segoe UI", system-ui, sans-serif'; g.fillStyle = fg;
  let label = n === 1 ? name : `${n} items`; while (g.measureText(label).width > 150 && label.length > 4) label = label.slice(0, -2);
  if (n === 1 && label !== name) label += '…';
  g.fillText(label, 68, 26);
  g.font = '12px "Segoe UI", system-ui, sans-serif'; g.fillStyle = sub;
  g.fillText(n === 1 ? (entry?.isDir ? 'Folder' : ext ? ext.toUpperCase() + ' file' : 'File') : baseName(first), 68, 44);
  // count badge
  if (n > 1) {
    g.fillStyle = '#0067c0'; g.beginPath(); g.arc(CW - 6, 12, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = '700 12px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(String(Math.min(n, 99)), CW - 6, 13);
  }
  return c.toDataURL('image/png');
}

let prepared: { key: string; p: Promise<string> } | null = null;
/** call when an in-app drag starts: the OS drag image is built in the background so leaving the window is instant */
export function prepareDragOut(paths: string[]) {
  if (!IS_TAURI) return;
  const key = paths.join('|'); prepared = { key, p: buildImage(paths).catch(() => '') };
}

let active = false;
/** true while an OS drag started by this window is running (and just after), so its own drop is not treated as an external file drop */
export const isNativeDragActive = () => active;

export async function dragOut(paths: string[]) {
  const real = paths.filter((p) => p && !isVirtual(p));
  if (!IS_TAURI || !real.length) return;
  active = true;
  try {
    const key = paths.join('|');
    const icon = (prepared && prepared.key === key ? await prepared.p : await buildImage(real).catch(() => '')) || undefined;
    await startDrag({ item: real, icon: icon as string, mode: 'copy' });
  } catch (e) { toast(errText(e), 'error'); } finally { prepared = null; setTimeout(() => { active = false; }, 400); }
}
