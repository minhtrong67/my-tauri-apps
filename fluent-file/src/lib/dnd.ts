/* Pointer-based drag & drop (the native HTML5 one is disabled because Tauri uses native file drops).
   Drop targets are any element carrying data-drop-path="<folder>". */
import { useUI } from '../store/ui';
import { parentOf, samePath } from './paths';

let active = false;
let hover: HTMLElement | null = null;
export const isDragging = () => active;

/** `onLeave` runs when the pointer leaves the window while dragging: the in-app drag is dropped and the caller can start a native one. */
export function beginDrag(startEvent: PointerEvent | React.PointerEvent, paths: string[], onDrop: (target: string, copy: boolean) => void, onLeave?: (paths: string[]) => void, onStart?: (paths: string[]) => void) {
  const sx = startEvent.clientX, sy = startEvent.clientY;
  let started = false;
  const mark = (el: HTMLElement | null) => { if (hover !== el) { hover?.classList.remove('drop-target'); hover = el; hover?.classList.add('drop-target'); } };
  const targetAt = (x: number, y: number, el: HTMLElement | null) => {
    const t = (el ?? (document.elementFromPoint(x, y) as HTMLElement | null))?.closest<HTMLElement>('[data-drop-path]') ?? null;
    if (!t) return null;
    const p = t.dataset.dropPath as string;
    // not onto an item itself, and not into the folder it already lives in (that would be a no-op, so there is nothing to drop on)
    return paths.some((s) => samePath(s, p) || samePath(parentOf(s) ?? '\0', p)) ? null : t;
  };
  const move = (e: PointerEvent) => {
    if (!started) {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) < 6) return;
      started = true; active = true; onStart?.(paths);
    }
    if (onLeave && (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= window.innerWidth - 1 || e.clientY >= window.innerHeight - 1)) { end(null, true); onLeave(paths); return; }
    // the ghost and the grabbing cursor only appear over a place the files can actually be dropped (like Explorer)
    const t = targetAt(e.clientX, e.clientY, null);
    mark(t); document.body.style.cursor = t ? 'grabbing' : '';
    useUI.setState({ dragging: t ? { paths, x: e.clientX, y: e.clientY, copy: e.ctrlKey || e.metaKey, target: t.dataset.dropPath } : null });
  };
  const end = (e: PointerEvent | null, cancel: boolean) => {
    window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('mouseleave', leave); window.removeEventListener('pointerup', up, true); window.removeEventListener('keydown', key, true);
    if (started && e && !cancel) {
      const t = targetAt(e.clientX, e.clientY, null);
      if (t) onDrop(t.dataset.dropPath as string, e.ctrlKey || e.metaKey);
    }
    mark(null); document.body.style.cursor = ''; useUI.setState({ dragging: null });
    window.setTimeout(() => { active = false; }, 0);
  };
  const up = (e: PointerEvent) => end(e, false);
  const leave = () => { if (started && onLeave) { end(null, true); onLeave(paths); } };
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); end(null, true); } };
  window.addEventListener('pointermove', move);
  document.documentElement.addEventListener('mouseleave', leave);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('keydown', key, true);
}
