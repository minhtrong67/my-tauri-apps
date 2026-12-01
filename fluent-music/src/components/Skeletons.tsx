import { useEffect, useState } from 'react';
import type { ViewMode } from '../lib/types';

/** true after the first paint: big lists draw a skeleton first, so the page transition never waits for hundreds of rows */
export function useAfterPaint(enabled: boolean) {
  const [done, setDone] = useState(!enabled);
  useEffect(() => {
    if (done) return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setDone(true)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [done]);
  return done;
}

const W = [62, 48, 70, 55, 66, 44, 58, 72];

export function RowSkeleton({ rows = 9 }: { rows?: number }) {
  return (
    <div className="px-4" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-14 flex items-center gap-3 px-3" style={{ opacity: 1 - i * 0.07 }}>
          <div className="w-10 h-10 rounded-lg bg-subtle skeleton shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="h-3 rounded bg-subtle skeleton" style={{ width: `${W[i % W.length]}%`, maxWidth: 320 }} />
            <div className="h-2.5 rounded bg-subtle skeleton" style={{ width: `${W[(i + 3) % W.length] - 20}%`, maxWidth: 200 }} />
          </div>
          <div className="hidden md:block h-3 w-32 rounded bg-subtle skeleton" />
          <div className="h-3 w-10 rounded bg-subtle skeleton" />
        </div>
      ))}
    </div>
  );
}

export function GridSkeleton({ cards = 12, round }: { cards?: number; round?: boolean }) {
  return (
    <div className="px-6 grid gap-x-3 gap-y-4 overflow-hidden" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(168px, 1fr))' }} aria-hidden>
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="p-2.5" style={{ opacity: 1 - Math.floor(i / 6) * 0.25 }}>
          <div className={`w-full aspect-square bg-subtle skeleton ${round ? 'rounded-full' : 'rounded-lg'}`} />
          <div className="mt-3 px-1 space-y-2">
            <div className="h-3 rounded bg-subtle skeleton" style={{ width: `${W[i % W.length]}%` }} />
            <div className="h-2.5 rounded bg-subtle skeleton" style={{ width: `${W[(i + 2) % W.length] - 18}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ mode, round }: { mode: ViewMode; round?: boolean }) {
  return mode === 'grid' ? <GridSkeleton round={round} /> : <RowSkeleton />;
}

/** Shown instead of the "empty library" page while the first scan is still running */
export function LibrarySkeleton() {
  return (
    <div className="h-full overflow-hidden animate-fade-in">
      <div className="px-8 pt-8 pb-4"><div className="h-8 w-48 rounded bg-subtle skeleton" /><div className="h-3 w-64 rounded bg-subtle skeleton mt-3" /></div>
      <RowSkeleton rows={10} />
    </div>
  );
}
