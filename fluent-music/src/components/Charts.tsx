import { useState } from 'react';

/** Slice colours: the accent first, then fixed hues that stay apart from each other (and from any accent). A '#hex' is used as is. */
export const CHART_TOKENS = ['primary', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899'] as const;
export const OTHER_TOKEN = 'outline';
export const tokenColor = (t: string) => (t.startsWith('#') ? t : `rgb(var(--fl-${t}))`);

export interface Slice { label: string; value: number; token: string }

/** Donut chart with the total in the middle and a legend (value + share) next to it */
export function Donut({ slices, center, sub, size = 168 }: { slices: Slice[]; center: string | number; sub: string; size?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = slices.reduce((a, s) => a + s.value, 0);
  const r = 15.9155; // circumference 100, so dash lengths are percentages
  let acc = 0;
  return (
    <div className="flex items-center gap-6 flex-wrap justify-center sm:justify-start">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 40 40" width={size} height={size} className="-rotate-90" role="img" aria-label={sub}>
          <circle cx="20" cy="20" r={r} fill="none" stroke="rgb(var(--fl-surface-container-highest))" strokeWidth="5" />
          {total > 0 && slices.map((s, i) => {
            if (!s.value) return null;
            const len = (s.value / total) * 100;
            const el = (
              <circle
                key={s.label} cx="20" cy="20" r={r} fill="none" stroke={tokenColor(s.token)}
                strokeWidth={hover === i ? 6 : 5} strokeDasharray={`${Math.max(0, len - (slices.length > 1 ? 0.6 : 0))} ${100 - len + (slices.length > 1 ? 0.6 : 0)}`}
                strokeDashoffset={-acc} className="transition-[stroke-width] duration-fast"
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              />
            );
            acc += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-headline-sm tabular-nums leading-7">{hover != null ? slices[hover].value : center}</span>
          <span className="text-label-md text-on-surface-variant max-w-[80px] truncate">{hover != null ? slices[hover].label : sub}</span>
        </div>
      </div>
      <ul className="min-w-[160px] flex-1 space-y-1.5">
        {slices.map((s, i) => (
          <li key={s.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className={`flex items-center gap-2 text-body-md ${hover === i ? 'text-on-surface' : ''}`}>
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: tokenColor(s.token) }} />
            <span className="truncate flex-1">{s.label}</span>
            <span className="tabular-nums text-on-surface-variant">{s.value}</span>
            <span className="tabular-nums text-on-surface-variant w-10 text-right">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Bar chart with light grid lines; the highest bar is solid, the others are softer. Value shows on the top bar and on hover. */
export function Bars({ data, labels, height = 150, token = 'primary', every = 1 }: { data: number[]; labels: string[]; height?: number; token?: string; every?: number }) {
  const max = Math.max(1, ...data);
  const color = tokenColor(token);
  return (
    <div className="relative" style={{ height: height + 22 }}>
      <div className="absolute inset-x-0 top-0 pointer-events-none" style={{ height }}>
        {[0, 0.5, 1].map((g) => <div key={g} className="absolute inset-x-0 border-t border-dashed border-outline-variant/50" style={{ bottom: `${g * 100}%` }} />)}
      </div>
      <div className="relative flex items-end gap-[3px]" style={{ height: height + 22 }}>
        {data.map((n, i) => (
          <div key={i} title={`${labels[i]}: ${n}`} className="group/bar flex-1 min-w-0 flex flex-col items-center justify-end" style={{ height: '100%' }}>
            <div className="w-full flex flex-col items-center justify-end" style={{ height }}>
              <span className={`text-[11px] leading-4 tabular-nums text-on-surface-variant ${n === max && n > 0 ? '' : 'opacity-0 group-hover/bar:opacity-100'}`}>{n || ''}</span>
              <div className="w-full max-w-[36px] rounded-t-[4px] transition-[height] duration-slower ease-decel" style={{ height: `${n ? Math.max(3, (n / max) * (height - 18)) : 2}px`, background: color, opacity: n === max ? 1 : n ? 0.62 : 0.2 }} />
            </div>
            <span className="h-[22px] text-[11px] leading-[22px] text-on-surface-variant whitespace-nowrap">{i % every === 0 ? labels[i] : ''}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
