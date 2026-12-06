import { X } from '../lib/icons';
import { useUI } from '../store/ui';
import { useT } from '../lib/i18n';
import { api } from '../lib/api';
import { fmtSize } from '../lib/format';
import { Button } from './ui/Buttons';
import { ProgressBar } from './ui/Progress';

export function OperationCard() {
  const t = useT(); const op = useUI((s) => s.op);
  if (!op || !op.visible) return null;
  const scanning = op.phase === 'scan';
  const items = op.itemsTotal ?? 0;
  // percentage from bytes when they are known (copy, move across drives), otherwise from the number of items (move on the same drive, replace)
  const ratio = scanning ? undefined : op.total > 0 ? op.done / op.total : items > 0 ? (op.itemsDone ?? 0) / items : undefined;
  const pct = ratio === undefined ? undefined : Math.min(100, Math.round(ratio * 100));
  const phase = op.phase ? t('op.' + op.phase) : '';
  const left = scanning ? t('op.found', { n: (op.itemsDone ?? 0).toLocaleString() }) : [op.total > 0 ? `${fmtSize(op.done, true)} / ${fmtSize(op.total, true)}` : '', items > 1 ? t('op.items', { done: op.itemsDone ?? 0, total: items }) : ''].filter(Boolean).join(' · ');
  return (
    <div role="status" className="fixed right-4 bottom-12 z-[350] w-[22rem] rounded-lg bg-surface-container-high p-4 shadow-[var(--shadow-3)] ring-1 ring-outline-variant/60 animate-[toast-in_.25s_var(--ease-fast)]">
      <div className="mb-1 flex items-baseline justify-between gap-3"><b className="font-semibold">{op.title}</b><span className="text-sm font-semibold text-primary tabular-nums">{pct !== undefined ? pct + '%' : ''}</span></div>
      <div className="mb-3 flex min-w-0 gap-1.5 text-xs text-on-surface-variant" title={op.name}><span className="flex-none">{phase}</span><span className="truncate">{op.name || '…'}</span></div>
      <ProgressBar value={pct} />
      <div className="mt-3 flex items-center justify-between gap-3"><span className="truncate text-xs text-on-surface-variant tabular-nums">{left}</span>
        <Button tone="tonal" small icon={X} label={t('common.cancel')} onClick={() => void api.cancelOp()} /></div>
    </div>
  );
}
