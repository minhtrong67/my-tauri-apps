import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleCheck, CircleX, Info, TriangleAlert, X } from 'lucide-react';
import { useToasts, type ToastItem } from '../../lib/ui';
import { useT } from '../../lib/i18n';

const ICONS = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleX } as const;
const EXIT_MS = 180;

function Toast({ item }: { item: ToastItem }) {
  const dismiss = useToasts((s) => s.dismiss);
  const t = useT();
  const [leaving, setLeaving] = useState(false);
  const paused = useRef(false);
  const leave = useRef(0);
  const close = () => {
    if (leave.current) return;
    setLeaving(true);
    leave.current = window.setTimeout(() => dismiss(item.id), EXIT_MS);
  };
  useEffect(() => {
    let left = item.duration, last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      if (!paused.current) left -= now - last;
      last = now;
      if (left <= 0) { clearInterval(id); close(); }
    }, 100);
    return () => { clearInterval(id); clearTimeout(leave.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);
  const Icon = ICONS[item.type];
  const c = (k: 'bg' | 'fg' | 'ac') => `var(--toast-${item.type}-${k})`;
  return (
    <div
      role={item.type === 'error' ? 'alert' : 'status'}
      onPointerEnter={() => (paused.current = true)}
      onPointerLeave={() => (paused.current = false)}
      style={{ background: c('bg'), color: c('fg') }}
      className={`pointer-events-auto flex min-w-64 max-w-[min(30rem,92vw)] items-center gap-3 rounded-full py-2 pl-4 pr-2 shadow-e3 ${leaving ? 'animate-[toastOut_0.18s_ease-in_both]' : 'animate-[toastIn_0.35s_var(--ease-emphasized)_both]'}`}
    >
      <Icon size={20} style={{ color: c('ac') }} className="shrink-0" />
      <span className="line-clamp-2 flex-1 text-sm font-medium">{item.message}</span>
      {item.action && (
        <button className="ripple rounded-full px-3 py-1.5 text-sm font-bold" style={{ color: c('ac') }} onClick={() => { item.action!.run(); close(); }}>{item.action.label}</button>
      )}
      <button aria-label={t('action.close')} onClick={close} className="ripple grid size-8 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100"><X size={16} /></button>
    </div>
  );
}

export function Toaster() {
  const item = useToasts((s) => s.item);
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[600] flex justify-center px-4">{item && <Toast key={item.id} item={item} />}</div>,
    document.body,
  );
}
