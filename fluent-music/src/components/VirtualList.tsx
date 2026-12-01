import { ScrollTop } from './ScrollTop';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Danh sách ảo hoá, hàng cao cố định, cuộn cả phần header */
export function VirtualList<T>({
  items, rowHeight, renderRow, header, overscan = 8, initialIndex, className = '', footer,
}: {
  items: T[]; rowHeight: number; renderRow: (item: T, index: number) => ReactNode; header?: ReactNode;
  overscan?: number; initialIndex?: number; className?: string; footer?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(600);
  const [headH, setHeadH] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setHeight(el.clientHeight);
      setHeadH(headRef.current?.offsetHeight ?? 0);
    });
    ro.observe(el);
    if (headRef.current) ro.observe(headRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (initialIndex != null && initialIndex > 0 && ref.current) {
      ref.current.scrollTop = Math.max(0, initialIndex * rowHeight - rowHeight * 2);
    }
     
  }, []);

  const rel = scrollTop - headH;
  const start = Math.max(0, Math.floor(rel / rowHeight) - overscan);
  const end = Math.min(items.length, Math.ceil((rel + height) / rowHeight) + overscan);

  return (
    <div className={`relative min-h-0 ${className}`}>
    <div ref={ref} className="h-full overflow-y-auto overflow-x-hidden" onScroll={(e) => { const t = (e.target as HTMLDivElement).scrollTop; setScrollTop((p) => (Math.abs(t - p) >= rowHeight / 2 || t === 0 ? t : p)); }}>
      {header && <div ref={headRef}>{header}</div>}
      <div style={{ height: items.length * rowHeight, position: 'relative' }}>
        {items.slice(start, end).map((it, k) => (
          <div key={start + k} style={{ position: 'absolute', top: (start + k) * rowHeight, left: 0, right: 0, height: rowHeight, contain: 'layout paint' }}>
            {renderRow(it, start + k)}
          </div>
        ))}
      </div>
      {footer}
    </div>
    <ScrollTop target={ref} />
    </div>
  );
}
