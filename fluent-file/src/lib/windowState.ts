/* Remember where the window was and put it back - on the right monitor, never off-screen.
   Position is stored in physical pixels (that is what monitors are described in); size in logical pixels so it survives DPI changes. */
import { LogicalSize, PhysicalPosition } from '@tauri-apps/api/dpi';
import { availableMonitors, type Window } from '@tauri-apps/api/window';
import type { WinState } from '../store/settings';

type Rect = { x: number; y: number; w: number; h: number };

/** true when enough of `r` (at least a title-bar sized strip) lies on one of the monitors */
function visibleOnAScreen(r: Rect, mons: { position: { x: number; y: number }; size: { width: number; height: number } }[]): boolean {
  if (!mons.length) return true; // cannot tell - trust the saved value
  return mons.some((m) => {
    const ow = Math.min(r.x + r.w, m.position.x + m.size.width) - Math.max(r.x, m.position.x);
    const oh = Math.min(r.y + r.h, m.position.y + m.size.height) - Math.max(r.y, m.position.y);
    return ow >= Math.min(160, r.w) && oh >= Math.min(80, r.h);
  });
}

/** Applies the saved size / position / maximised state, then lets the caller show the window. */
export async function restoreWindow(win: Window, st: WinState | null, alwaysMaximized: boolean, isMain: boolean) {
  const mons = await availableMonitors().catch(() => []);
  const havePos = isMain && st && st.x !== undefined && st.y !== undefined && !!st.pw && !!st.ph && st.x > -10000 && st.y > -10000
    && visibleOnAScreen({ x: st.x, y: st.y, w: st.pw!, h: st.ph! }, mons);
  if (st) {
    // move first so the window is on the right monitor (and DPI) before it is resized, then place it again
    if (havePos) await win.setPosition(new PhysicalPosition(st.x!, st.y!)).catch(() => {});
    await win.setSize(new LogicalSize(st.w, st.h)).catch(() => {});
    if (havePos) await win.setPosition(new PhysicalPosition(st.x!, st.y!)).catch(() => {});
    else await win.center().catch(() => {});
    // last safety net: if it still is not on a screen, centre it
    try {
      const [p, s] = await Promise.all([win.outerPosition(), win.outerSize()]);
      if (!visibleOnAScreen({ x: p.x, y: p.y, w: s.width, h: s.height }, mons)) await win.center();
    } catch { /* ignore */ }
  }
  if (alwaysMaximized || st?.maximized) await win.maximize().catch(() => {});
}

/** Current state, or null when it must not be saved (minimised windows report a -32000 position, full screen is temporary). */
export async function snapshotWindow(win: Window, prev: WinState | null): Promise<WinState | null> {
  try {
    if ((await win.isMinimized()) || (await win.isFullscreen())) return null;
    if (await win.isMaximized()) return { w: prev?.w ?? 1120, h: prev?.h ?? 720, x: prev?.x, y: prev?.y, pw: prev?.pw, ph: prev?.ph, maximized: true };
    const [p, outer, inner, scale] = await Promise.all([win.outerPosition(), win.outerSize(), win.innerSize(), win.scaleFactor()]);
    if (p.x < -10000 || p.y < -10000 || inner.width < 200 || inner.height < 150) return null;
    return { w: Math.round(inner.width / scale), h: Math.round(inner.height / scale), x: p.x, y: p.y, pw: outer.width, ph: outer.height, maximized: false };
  } catch { return null; }
}
