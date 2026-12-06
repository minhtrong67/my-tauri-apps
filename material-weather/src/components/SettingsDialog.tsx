import type { ReactNode } from 'react';
import { AppWindow, Check, ClipboardCopy, ClipboardPaste, CloudSun, DatabaseBackup, Info, Keyboard, Languages, Monitor, Moon, Palette, Pipette, RotateCcw, Settings, Sparkles, Sun, WandSparkles, type LucideIcon } from 'lucide-react';
import { LANG_NAMES, useT } from '../lib/i18n';
import { useStore } from '../lib/store';
import { ui, useUI } from '../lib/ui';
import { changeSetting, exportData, importData, resetSettingsFlow } from '../lib/actions';
import { PALETTES, PRESETS } from '../lib/theme';
import { useAccent } from '../lib/accent';
import type { ColorMode, FontSize, Settings as S } from '../lib/types';
import { Dialog, DialogHeader } from './ui/Dialog';
import { Btn } from './ui/Button';
import { OptionCard, Segmented, Switch } from './ui/Controls';
import { cn } from './ui/cn';

function Section({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <section className="rounded-[28px] bg-sc-low px-5 pb-2 pt-4">
      <h3 className="mb-1 flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-primary">
        <span className="grid size-7 place-items-center rounded-lg bg-primary-container text-on-primary-container"><Icon size={15} /></span>{title}
      </h3>
      <div className="flex flex-col divide-y divide-outline-variant/40">{children}</div>
    </section>
  );
}
/** One setting: label (+ short hint) on the left, control on the right. `stack` puts the control below. */
function Row({ label, desc, children, stack, dim }: { label: string; desc?: string; children: ReactNode; stack?: boolean; dim?: boolean }) {
  return (
    <div className={cn('flex min-h-[3.75rem] gap-x-4 gap-y-2.5 py-3 transition-opacity', stack ? 'flex-col justify-center' : 'items-center justify-between', dim && 'pointer-events-none opacity-45')}>
      <div className="flex min-w-0 flex-col"><span className="font-medium">{label}</span>{desc && <small className="text-on-surface-variant">{desc}</small>}</div>
      {children}
    </div>
  );
}

/** Pill chip used for the "Auto" and "Weather" colour sources. */
function SourceChip({ on, icon: Icon, label, dot, onClick }: { on: boolean; icon: LucideIcon; label: string; dot?: string; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick}
      className={cn('ripple press-morph flex h-10 items-center gap-2 px-4 text-sm font-semibold active:scale-[0.96]', on ? 'rounded-xl bg-primary text-on-primary' : 'rounded-full bg-sc-highest text-on-surface hover:bg-secondary-container')}>
      {on ? <Check size={16} strokeWidth={2.6} /> : <Icon size={16} />}
      {label}
      {dot && <span className="size-3.5 rounded-full ring-2 ring-current/30" style={{ background: dot }} />}
    </button>
  );
}

export function SettingsDialog() {
  const open = useUI((s) => s.settings);
  const set = useUI((s) => s.set);
  const s = useStore((x) => x.settings);
  const accent = useAccent((x) => x.color);
  const t = useT();
  const close = () => set({ settings: false });
  const up = <K extends keyof S>(k: K) => (v: S[K]) => void changeSetting({ [k]: v } as Partial<S>);
  const pick = (c: string) => void changeSetting({ colorMode: 'custom', seed: c });
  const mode = (m: ColorMode) => () => void changeSetting({ colorMode: m });
  const custom = s.colorMode === 'custom';
  const isPreset = PRESETS.some((c) => c.toLowerCase() === s.seed.toLowerCase());
  const isCustomColor = custom && !isPreset;
  const ring = 'rounded-xl ring-[3px] ring-primary ring-offset-[3px] ring-offset-sc-low';

  return (
    <Dialog open={open} onClose={close} label={t('settings.title')} className="max-w-[640px]">
      <DialogHeader icon={Settings} title={t('settings.title')} onClose={close} />
      <div className="dlg-scroll flex flex-1 flex-col gap-3 overflow-y-auto px-5 pb-5">
        <Section icon={Palette} title={t('settings.appearance')}>
          <Row label={t('settings.theme')}>
            <Segmented<S['theme']> label={t('settings.theme')} value={s.theme} onChange={up('theme')} options={[
              { value: 'light', label: <span className="flex items-center gap-1.5"><Sun size={15} />{t('theme.light')}</span> },
              { value: 'dark', label: <span className="flex items-center gap-1.5"><Moon size={15} />{t('theme.dark')}</span> },
              { value: 'system', label: <span className="flex items-center gap-1.5"><Monitor size={15} />{t('theme.system')}</span> }]} />
          </Row>
          <Row label={t('settings.color')} stack>
            <div role="radiogroup" aria-label={t('settings.color')} className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                <SourceChip on={s.colorMode === 'auto'} icon={WandSparkles} label={t('color.auto')} dot={accent} onClick={mode('auto')} />
                <SourceChip on={s.colorMode === 'weather'} icon={CloudSun} label={t('color.weather')} onClick={mode('weather')} />
              </div>
              <div className="flex flex-wrap gap-2.5">
                {PRESETS.map((c) => {
                  const on = custom && s.seed.toLowerCase() === c.toLowerCase();
                  return (
                    <button key={c} type="button" role="radio" aria-checked={on} aria-label={c} onClick={() => pick(c)} style={{ background: c }}
                      className={cn('press-morph grid size-10 place-items-center text-white hover:scale-110', on ? ring : 'rounded-full')}>
                      <Check size={18} className={cn('transition-transform duration-200', on ? 'scale-100' : 'scale-0')} />
                    </button>
                  );
                })}
                <label title={t('color.custom')}
                  style={{ background: isCustomColor ? s.seed : 'conic-gradient(#f44336,#ff9800,#ffeb3b,#4caf50,#00bcd4,#2196f3,#9c27b0,#f44336)' }}
                  className={cn('press-morph relative grid size-10 cursor-pointer place-items-center text-white hover:scale-110', isCustomColor ? ring : 'rounded-full')}>
                  {isCustomColor ? <Check size={18} /> : <Pipette size={16} className="drop-shadow" />}
                  <input type="color" value={s.seed} onChange={(e) => pick(e.target.value.toUpperCase())} className="absolute inset-0 size-full cursor-pointer opacity-0" aria-label={t('color.custom')} />
                </label>
              </div>
            </div>
          </Row>
          <Row label={t('settings.palette')}>
            <Segmented<S['palette']> label={t('settings.palette')} value={s.palette} onChange={up('palette')} options={PALETTES.map((p) => ({ value: p, label: t('palette.' + p) }))} />
          </Row>
          <Row label={t('settings.fontSize')}>
            <Segmented<FontSize> label={t('settings.fontSize')} value={s.fontSize} onChange={up('fontSize')} options={[
              { value: 'sm', label: <span className="text-xs">{t('size.sm')}</span> }, { value: 'md', label: t('size.md') }, { value: 'lg', label: <span className="text-base">{t('size.lg')}</span> }]} />
          </Row>
        </Section>

        <Section icon={Languages} title={t('settings.region')}>
          <Row label={t('settings.language')}>
            <Segmented<S['lang']> label={t('settings.language')} value={s.lang} onChange={up('lang')} options={[
              { value: 'system', label: t('lang.system') }, { value: 'en', label: LANG_NAMES.en }, { value: 'vi', label: LANG_NAMES.vi }]} />
          </Row>
          <Row label={t('settings.timeFormat')}>
            <Segmented<S['timeFormat']> label={t('settings.timeFormat')} value={s.timeFormat} onChange={up('timeFormat')} options={[
              { value: 'auto', label: t('time.auto') }, { value: '12', label: t('time.12') }, { value: '24', label: t('time.24') }]} />
          </Row>
          <Row label={t('settings.temp')}><Segmented label={t('settings.temp')} value={s.tempUnit} onChange={up('tempUnit')} options={[{ value: 'c', label: '°C' }, { value: 'f', label: '°F' }]} /></Row>
          <Row label={t('settings.wind')}><Segmented label={t('settings.wind')} value={s.windUnit} onChange={up('windUnit')} options={[{ value: 'kmh', label: 'km/h' }, { value: 'ms', label: 'm/s' }, { value: 'mph', label: 'mph' }]} /></Row>
        </Section>

        <Section icon={AppWindow} title={t('settings.window')}>
          <div role="radiogroup" aria-label={t('settings.window')} className="flex flex-col gap-2 py-3">
            <OptionCard on={s.windowMode === 'remember'} title={t('window.remember')} desc={t('window.rememberDesc')} onClick={() => up('windowMode')('remember')} />
            <OptionCard on={s.windowMode === 'maximized'} title={t('window.maximized')} desc={t('window.maximizedDesc')} onClick={() => up('windowMode')('maximized')} />
          </div>
          <Row label={t('settings.onTop')} desc={t('settings.onTopDesc')}><Switch label={t('settings.onTop')} checked={s.alwaysOnTop} onChange={up('alwaysOnTop')} /></Row>
        </Section>

        <Section icon={Sparkles} title={t('settings.weather')}>
          <Row label={t('settings.effects')} desc={t('settings.effectsDesc')}><Switch label={t('settings.effects')} checked={s.effects} onChange={up('effects')} /></Row>
          <Row label={t('settings.autoRefresh')} desc={t('settings.autoRefreshDesc')}><Switch label={t('settings.autoRefresh')} checked={s.autoRefresh} onChange={up('autoRefresh')} /></Row>
          <Row label={t('settings.refreshEvery')} dim={!s.autoRefresh}>
            <Segmented<`${S['refreshMins']}`> label={t('settings.refreshEvery')} value={`${s.refreshMins}`} onChange={(v) => up('refreshMins')(+v as S['refreshMins'])}
              options={(['5', '15', '30', '60'] as const).map((v) => ({ value: v, label: t('refresh.' + v) }))} />
          </Row>
          <Row label={t('settings.alerts')} desc={t('settings.alertsDesc')}><Switch label={t('settings.alerts')} checked={s.alerts} onChange={up('alerts')} /></Row>
        </Section>

        <Section icon={DatabaseBackup} title={t('settings.data')}>
          <Row label={t('settings.backup')} desc={t('settings.backupDesc')}>
            <span className="flex shrink-0 gap-2">
              <Btn variant="tonal" icon={ClipboardCopy} onClick={() => void exportData()}>{t('action.export')}</Btn>
              <Btn variant="tonal" icon={ClipboardPaste} onClick={() => void importData()}>{t('action.import')}</Btn>
            </span>
          </Row>
          <Row label={t('settings.reset')} desc={t('settings.resetDesc')}><Btn variant="error" icon={RotateCcw} onClick={() => void resetSettingsFlow()}>{t('action.reset')}</Btn></Row>
        </Section>

        <div className="flex flex-wrap justify-end gap-1 px-1">
          <Btn variant="text" icon={Keyboard} onClick={() => ui().set({ shortcuts: true })}>{t('settings.shortcuts')}</Btn>
          <Btn variant="text" icon={Info} onClick={() => ui().set({ about: true })}>{t('action.about')}</Btn>
        </div>
      </div>
    </Dialog>
  );
}
