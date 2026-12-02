import { useEffect, useRef, useState, type RefObject } from "react";
import { cx } from "../lib/utils";

export interface TimelineMark { y: number; label: string; year: string | null }

/**
 * A scrollbar for long libraries. It replaces the native one so that
 *  - the thumb never gets smaller than 48 px (easy to grab with thousands of pictures),
 *  - a bubble shows the month and year of what is on screen while you drag or scroll,
 *  - month ticks (with year labels) appear while the pointer is over the bar.
 */
export function ScrollTimeline({ scroller, top, total, height, marks }: {
  scroller: RefObject<HTMLDivElement | null>; top: number; total: number; height: number; marks: TimelineMark[];
}) {
  const [hover, setHover] = useState(false);
  const [drag, setDrag] = useState(false);
  const [recent, setRecent] = useState(false);
  const track = useRef<HTMLDivElement>(null);

  // the bubble stays for a moment after the list stops moving
  useEffect(() => {
    setRecent(true);
    const t = setTimeout(() => setRecent(false), 900);
    return () => clearTimeout(t);
  }, [top]);

  const maxScroll = Math.max(1, total - height);
  if (total <= height + 4 || height <= 0) return null;
  const thumbH = Math.max(48, Math.min(height, (height * height) / total));
  const room = height - thumbH;
  const thumbY = Math.min(room, Math.max(0, (top / maxScroll) * room));

  // month shown in the bubble: the last mark at or above the top of the view
  let cur: TimelineMark | undefined;
  for (let lo = 0, hi = marks.length - 1; lo <= hi;) {
    const mid = (lo + hi) >> 1;
    if (marks[mid].y <= top + 8) { cur = marks[mid]; lo = mid + 1; } else hi = mid - 1;
  }

  const setTop = (y: number) => { if (scroller.current) scroller.current.scrollTop = Math.min(maxScroll, Math.max(0, y)); };
  const onThumbDown = (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    const startY = e.clientY, startTop = scroller.current?.scrollTop ?? 0;
    setDrag(true);
    document.body.style.cursor = "grabbing";
    const move = (ev: PointerEvent) => setTop(startTop + ((ev.clientY - startY) / Math.max(1, room)) * maxScroll);
    const up = () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
      document.body.style.cursor = ""; setDrag(false);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const onTrackDown = (e: React.PointerEvent) => {
    const r = track.current?.getBoundingClientRect();
    if (!r) return;
    setTop(((e.clientY - r.top - thumbH / 2) / Math.max(1, room)) * maxScroll);
    onThumbDown(e); // keep dragging from where the thumb jumped to
  };

  const show = hover || drag;
  // ticks: year labels only when there is room for them
  let lastLabelY = -99;
  const ticks = marks.map((m) => {
    const ty = Math.round((m.y / maxScroll) * room + thumbH / 2);
    const label = m.year && ty - lastLabelY >= 18 ? m.year : null;
    if (label) lastLabelY = ty;
    return { ty, label, key: m.y };
  }).filter((t) => t.ty >= 0 && t.ty <= height);

  return (
    <div ref={track} className="absolute right-0 top-0 w-4 z-20 select-none" style={{ height }}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onPointerDown={onTrackDown}>
      {show && ticks.map((t) => (
        <div key={t.key} className="absolute right-1 flex items-center gap-1.5 pointer-events-none" style={{ top: t.ty - 5, height: 10 }}>
          {t.label && <span className="text-[10px] leading-4 px-1 rounded bg-surface-container/90 text-on-surface-variant tabular-nums">{t.label}</span>}
          <span className={cx("block h-px bg-on-surface/30", t.label ? "w-2.5" : "w-1.5")} />
        </div>
      ))}
      <div onPointerDown={onThumbDown} role="scrollbar" aria-orientation="vertical" aria-valuenow={Math.round(top)} aria-valuemin={0} aria-valuemax={Math.round(maxScroll)}
        className={cx("absolute right-[3px] rounded-full transition-[width,background-color] duration-150", show ? "w-2 bg-on-surface/55" : "w-1 bg-on-surface/35", drag && "!bg-on-surface/70")}
        style={{ top: thumbY, height: thumbH }} />
      {cur && (show || recent) && (
        <div className="absolute right-6 pointer-events-none anim-pop" style={{ top: Math.min(height - 28, Math.max(0, thumbY + thumbH / 2 - 14)) }}>
          <div className="h-7 px-3 inline-flex items-center rounded-md bg-surface-container text-on-surface text-xs border border-outline-variant shadow-e3 whitespace-nowrap">{cur.label}</div>
        </div>
      )}
    </div>
  );
}
