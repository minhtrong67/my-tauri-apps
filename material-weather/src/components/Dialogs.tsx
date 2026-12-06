import type { ReactNode } from 'react';
import { Check, CloudSun, ExternalLink, Info, Keyboard, LocateFixed, MapPinOff, Scale, Sparkles, UserRound, X, type LucideIcon } from 'lucide-react';
import { useT } from '../lib/i18n';
import { useUI } from '../lib/ui';
import { Dialog, DialogActions, DialogHeader } from './ui/Dialog';
import { Btn } from './ui/Button';
import { openExternal } from '../lib/window';
import { cn } from './ui/cn';
import { AI_MODEL, APP_VERSION } from '../lib/meta';

/* ---------- confirm dialog (label + icon + coloured action) ---------- */
export function ConfirmHost() {
  const c = useUI((s) => s.confirm);
  const set = useUI((s) => s.set);
  const done = (v: boolean) => { c?.resolve(v); set({ confirm: null }); };
  const Head = c?.headIcon ?? Info;
  return (
    <Dialog open={!!c} onClose={() => done(false)} label={c?.title ?? ''} className="max-w-[420px]">
      {c && (
        <>
          <div className="flex flex-col items-center gap-2.5 px-7 pb-1 pt-8 text-center">
            <div className={cn('shape-cookie grid size-20 place-items-center', c.tone === 'error' ? 'bg-error-container text-error' : 'bg-primary-container text-primary')}><Head size={30} /></div>
            <h2 className="text-2xl font-medium">{c.title}</h2>
            <p className="text-on-surface-variant">{c.message}</p>
          </div>
          <DialogActions>
            <Btn variant="tonal" icon={X} onClick={() => done(false)} data-autofocus>{c.cancelLabel}</Btn>
            <Btn variant={c.tone === 'error' ? 'error' : 'filled'} icon={c.icon} onClick={() => done(true)}>{c.confirmLabel}</Btn>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}

/* ---------- location permission ---------- */
export function LocationDialog() {
  const loc = useUI((s) => s.location);
  const set = useUI((s) => s.set);
  const t = useT();
  const denied = loc?.mode === 'denied';
  const close = () => { const l = loc; set({ location: null }); l?.onDismiss?.(); };
  const act = (fn: () => void) => { set({ location: null }); fn(); };
  return (
    <Dialog open={!!loc} onClose={close} label={t(denied ? 'loc.deniedTitle' : 'loc.title')} className="max-w-[460px]">
      {loc && (
        <>
          <div className="flex flex-col items-center gap-2.5 px-7 pb-2 pt-8 text-center">
            <div className="relative grid size-20 place-items-center">
              <span className={cn('shape-cookie absolute inset-0 animate-[cookieSpin_14s_linear_infinite]', denied ? 'bg-error-container' : 'bg-primary-container')} />
              <span className={cn('relative', denied ? 'text-error' : 'text-on-primary-container')}>{denied ? <MapPinOff size={34} /> : <LocateFixed size={34} />}</span>
              <span className={cn('absolute inset-0 animate-[pulse-ring_2s_ease-out_infinite] rounded-full border-2', denied ? 'border-error' : 'border-primary')} />
            </div>
            <h2 className="text-2xl font-medium">{t(denied ? 'loc.deniedTitle' : 'loc.title')}</h2>
            <p className="leading-relaxed text-on-surface-variant">{t(denied ? 'loc.deniedBody' : 'loc.body')}</p>
          </div>
          <DialogActions>
            {denied ? (
              <>
                <Btn variant="text" icon={X} onClick={close}>{t('action.close')}</Btn>
                <Btn variant="tonal" icon={LocateFixed} onClick={() => act(loc.onAllow)}>{t('loc.retry')}</Btn>
                <Btn variant="filled" icon={Check} onClick={() => act(loc.onApprox)} data-autofocus>{t('loc.approx')}</Btn>
              </>
            ) : (
              <>
                <Btn variant="text" icon={X} onClick={close}>{t('loc.notNow')}</Btn>
                <Btn variant="tonal" icon={Info} onClick={() => act(loc.onApprox)}>{t('loc.approx')}</Btn>
                <Btn variant="filled" icon={LocateFixed} onClick={() => act(loc.onAllow)} data-autofocus>{t('loc.allow')}</Btn>
              </>
            )}
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}

/* ---------- about ---------- */
function InfoRow({ icon: Icon, label, children, onClick }: { icon: LucideIcon; label: string; children: ReactNode; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={cn('flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left', onClick && 'ripple press-morph rounded-[20px] hover:bg-sc')}>
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary-container text-on-secondary-container"><Icon size={18} /></span>
      <span className="flex-1 text-sm text-on-surface-variant">{label}</span>
      <span className="flex items-center gap-1.5 font-semibold">{children}</span>
    </Tag>
  );
}
export function AboutDialog() {
  const open = useUI((s) => s.about);
  const set = useUI((s) => s.set);
  const t = useT();
  const close = () => set({ about: false });
  return (
    <Dialog open={open} onClose={close} label={t('about.title')} className="max-w-[440px]">
      <div className="dlg-scroll flex flex-col gap-3 overflow-y-auto p-4 pb-2">
        <div className="relative flex flex-col items-center gap-1 overflow-hidden rounded-[28px] bg-primary-container px-6 pb-6 pt-8 text-center text-on-primary-container">
          <span className="shape-flower absolute -left-10 -top-12 size-36 bg-primary/10" />
          <span className="shape-cookie absolute -bottom-14 -right-10 size-40 bg-primary/10" />
          <img src="/logo.svg" width={96} height={96} alt="" className="relative animate-[float_4s_ease-in-out_infinite] drop-shadow-lg" />
          <h2 className="relative mt-2 text-3xl font-semibold tracking-tight">{t('app.name')}</h2>
          <span className="relative mt-1 rounded-full bg-primary px-3 py-0.5 text-xs font-bold text-on-primary">{t('about.version', { v: APP_VERSION })}</span>
          <p className="relative mt-2 max-w-72 text-sm opacity-85">{t('about.desc')}</p>
        </div>
        <div className="flex flex-col rounded-[28px] bg-sc-low p-1.5">
          <InfoRow icon={UserRound} label={t('about.createdBy')}>minhtrong67</InfoRow>
          <InfoRow icon={Sparkles} label={t('about.aiLabel')}>
            <span className="rounded-full bg-gradient-to-r from-[#d97757] to-[#c15f3c] px-3 py-0.5 text-sm font-bold text-white">{AI_MODEL}</span>
          </InfoRow>
          <InfoRow icon={CloudSun} label={t('about.dataLabel')} onClick={() => void openExternal('https://open-meteo.com/')}>
            Open-Meteo<ExternalLink size={14} className="text-on-surface-variant" />
          </InfoRow>
          <InfoRow icon={Scale} label={t('about.licenseLabel')}>MIT</InfoRow>
        </div>
      </div>
      <DialogActions><Btn variant="filled" icon={Check} onClick={close} data-autofocus>{t('action.ok')}</Btn></DialogActions>
    </Dialog>
  );
}

/* ---------- keyboard shortcuts ---------- */
export function ShortcutsDialog() {
  const open = useUI((s) => s.shortcuts);
  const set = useUI((s) => s.set);
  const t = useT();
  const close = () => set({ shortcuts: false });
  const rows: [string[], string][] = [[['Ctrl', 'K'], 'shortcuts.search'], [['F5'], 'shortcuts.refresh'], [['Ctrl', ','], 'shortcuts.settings'], [['Alt', '↑ / ↓'], 'shortcuts.switch'], [['?'], 'shortcuts.help'], [['Esc'], 'shortcuts.close']];
  return (
    <Dialog open={open} onClose={close} label={t('shortcuts.title')} className="max-w-[440px]">
      <DialogHeader icon={Keyboard} title={t('shortcuts.title')} onClose={close} />
      <div className="flex flex-col gap-1 px-6 pb-2">
        {rows.map(([keys, label]) => (
          <div key={label} className="flex items-center justify-between rounded-xl px-2 py-2.5 odd:bg-sc-low">
            <span>{t(label)}</span>
            <span className="flex gap-1">{keys.map((k) => <kbd key={k} className="rounded-lg border border-outline-variant bg-sc-highest px-2 py-0.5 font-sans text-xs font-semibold">{k}</kbd>)}</span>
          </div>
        ))}
      </div>
      <DialogActions><Btn variant="filled" icon={Check} onClick={close} data-autofocus>{t('action.ok')}</Btn></DialogActions>
    </Dialog>
  );
}
