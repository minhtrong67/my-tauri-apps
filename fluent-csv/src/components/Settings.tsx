// Settings dialog: appearance (theme, accent, window effect), general, files, window and about. Built from custom controls only.
import { useState } from 'react';
import {
  Settings as Cog, Palette, Globe, FileText, AppWindow, Info, X, Sun, Moon, Monitor, SunMoon, Rows3, Sparkles, Table2, Columns3, PanelRight, Keyboard,
  ALargeSmall, Check, Plus, RotateCcw, Heart, Quote, FilePlus2, CornerDownLeft, FolderClock, Maximize, ShieldCheck, Code2, LifeBuoy, ExternalLink,
  TriangleAlert as Warning, WandSparkles, Languages, type Icon,
} from '../lib/icons';
import { app, useApp, APP_VERSION, type SizeId } from '../lib/store';
import { t } from '../lib/i18n';
import { applySetting, setAccent, openShortcuts, resetSettings } from '../lib/actions';
import { PRESETS, MATERIALS, swatchColor, systemAccent, resolvedAccent, onColor, matState, resetWindowSize } from '../lib/theme';
import { openLink } from '../lib/tauri';
import { Segmented, Switch, ScrollTopFab, useScrolled, tip, cx } from './ui';
import { Logo } from './Logo';
import { confirmDialog } from './Dialogs';

const PAGES = [['appearance', Palette], ['general', Globe], ['files', FileText], ['window', AppWindow], ['about', Info]] as const;
type PageId = typeof PAGES[number][0];

const AUTHOR = 'minhtrong67';
const PROFILE_URL = 'https://github.com/minhtrong67';

function Row({ icon: I, title, desc, children, col }: { icon: Icon; title: string; desc?: string; children?: React.ReactNode; col?: boolean }) {
  return (
    <div className={cx('srow', col && '!flex-wrap')}>
      <span className="si"><I size={20} /></span>
      <div className="st"><b>{title}</b>{desc && <span>{desc}</span>}</div>
      {children && <div className={cx('flex flex-none items-center gap-2', col && 'w-full pl-9')}>{children}</div>}
    </div>
  );
}

function Accent() {
  const s = app.settings, auto = s.accentAuto;
  const isPreset = PRESETS.some(([c]) => c.toLowerCase() === s.accent.toLowerCase());
  const custom = !auto && !isPreset;
  const sys = swatchColor(systemAccent());
  const RAINBOW = 'conic-gradient(#f44336,#ff9800,#ffeb3b,#4caf50,#00bcd4,#3f51b5,#e91e63,#f44336)';
  return (
    <Row icon={Palette} title={t('set.accent')} desc={t('set.accentDesc')} col>
      <div className="flex w-full flex-col gap-3">
        <div className="swgrid" role="radiogroup" aria-label={t('set.accent')}>
          <button className={cx('swatch', auto && 'on')} role="radio" aria-checked={auto} style={{ ['--c' as string]: sys, ['--on' as string]: onColor(sys) }} onClick={() => applySetting('accentAuto', true)} {...tip(t('set.auto'))}>
            <WandSparkles size={16} className="swauto" /><Check size={16} />
          </button>
          {PRESETS.map(([c, n]) => {
            const on = !auto && c.toLowerCase() === s.accent.toLowerCase(), col = swatchColor(c);
            return <button key={c} className={cx('swatch', on && 'on')} role="radio" aria-checked={on} style={{ ['--c' as string]: col, ['--on' as string]: onColor(col) }} onClick={() => setAccent(c)} {...tip(t('color.' + n))}><Check size={16} /></button>;
          })}
          <label className={cx('swatch', custom && 'on')} role="radio" aria-checked={custom} style={{ ['--c' as string]: custom ? s.accent : RAINBOW, ['--on' as string]: onColor(s.accent) }} {...tip(t('set.custom'))}>
            {custom ? <Check size={16} /> : <Plus size={16} className="swauto swplus" />}
            <input type="color" className="absolute inset-0 size-full cursor-default opacity-0" value={s.accent} onChange={e => setAccent(e.target.value)} />
          </label>
        </div>
        <p className="m-0 flex items-center gap-2 text-xs text-fg2"><i className="size-2.5 flex-none rounded-full" style={{ background: 'var(--f-accent)' }} />{auto ? t('set.autoNow', { c: systemAccent() }) : resolvedAccent().toUpperCase()}</p>
      </div>
    </Row>
  );
}

function Appearance() {
  const s = app.settings;
  return (
    <>
      <div className="shead !mt-0">{t('set.sectionTheme')}</div>
      <Row icon={SunMoon} title={t('set.theme')} desc={t('set.themeDesc')}>
        <Segmented value={s.theme} onChange={v => applySetting('theme', v)} options={[{ v: 'system', label: t('theme.system'), icon: Monitor }, { v: 'light', label: t('theme.light'), icon: Sun }, { v: 'dark', label: t('theme.dark'), icon: Moon }]} />
      </Row>
      <Accent />

      <div className="shead">{t('set.sectionEffect')}</div>
      <div className="fxgrid" role="radiogroup" aria-label={t('set.effect')}>
        {MATERIALS.map(id => (
          <button key={id} className={cx('fxtile', s.material === id && 'on')} role="radio" aria-checked={s.material === id} onClick={() => applySetting('material', id)}>
            <span className={cx('fxprev', id)} /><span className="fxname">{t('mat.' + id)}</span><Check size={14} className="fxcheck" />
          </button>
        ))}
      </div>
      <p className="mx-0.5 mb-0 mt-2 text-xs text-fg2">{t('mat.' + s.material + 'Desc')}</p>
      {!matState.ok && <p className="mx-0.5 mb-0 mt-2 flex items-center gap-2 text-xs text-warn"><Warning size={16} />{t('set.effectUnsupported')}</p>}

      <div className="shead">{t('set.sectionText')}</div>
      <Row icon={ALargeSmall} title={t('set.fontSize')} desc={t('set.fontSizeDesc')}>
        <Segmented<SizeId> value={s.fontSize} onChange={v => applySetting('fontSize', v)} options={[{ v: 'small', label: t('size.small') }, { v: 'medium', label: t('size.medium') }, { v: 'large', label: t('size.large') }]} />
      </Row>

      <div className="shead">{t('set.sectionGrid')}</div>
      <Row icon={Rows3} title={t('set.density')} desc={t('set.densityDesc')}>
        <Segmented value={s.density} onChange={v => applySetting('density', v)} options={[{ v: 'compact', label: t('density.compact') }, { v: 'normal', label: t('density.normal') }, { v: 'comfy', label: t('density.comfy') }]} />
      </Row>
      <Row icon={Table2} title={t('set.zebra')} desc={t('set.zebraDesc')}><Switch checked={s.zebra} onChange={v => applySetting('zebra', v)} label={t('set.zebra')} /></Row>
      <Row icon={Columns3} title={t('set.lines')} desc={t('set.linesDesc')}><Switch checked={s.gridLines} onChange={v => applySetting('gridLines', v)} label={t('set.lines')} /></Row>
    </>
  );
}

function General() {
  const s = app.settings;
  return (
    <>
      <Row icon={Languages} title={t('set.language')} desc={t('set.languageDesc')}>
        <Segmented value={s.lang} onChange={v => applySetting('lang', v)} options={[{ v: 'system', label: t('lang.system'), icon: Monitor }, { v: 'en', label: 'English' }, { v: 'vi', label: 'Tiếng Việt' }]} />
      </Row>
      <Row icon={Sparkles} title={t('set.anim')} desc={t('set.animDesc')}><Switch checked={s.anim} onChange={v => applySetting('anim', v)} label={t('set.anim')} /></Row>
      <Row icon={PanelRight} title={t('set.details')} desc={t('set.detailsDesc')}><Switch checked={s.details} onChange={v => applySetting('details', v)} label={t('set.details')} /></Row>
      <Row icon={LifeBuoy} title={t('set.autosave')} desc={t('set.autosaveDesc')}><Switch checked={s.autosave} onChange={v => applySetting('autosave', v)} label={t('set.autosave')} /></Row>
      <Row icon={Keyboard} title={t('app.shortcuts')} desc={t('set.shortcutsDesc')}><button className="btn" onClick={() => openShortcuts()}>{t('set.open')}</button></Row>
      <Row icon={RotateCcw} title={t('set.resetAll')} desc={t('set.resetAllDesc')}>
        <button className="btn btn-danger-tonal" onClick={async () => {
          const r = await confirmDialog({ title: t('set.resetAll'), body: t('set.resetAllConfirm'), tone: 'warning', buttons: [{ id: 'ok', label: t('set.reset'), icon: 'restore', variant: 'danger' }, { id: 'cancel', label: t('cancel'), icon: 'x', variant: 'tonal' }] });
          if (r === 'ok') resetSettings();
        }}>{t('set.reset')}</button>
      </Row>
    </>
  );
}

function Files() {
  const s = app.settings;
  return (
    <>
      <Row icon={Quote} title={t('set.quoteAll')} desc={t('set.quoteAllDesc')}><Switch checked={s.quoteAll} onChange={v => applySetting('quoteAll', v)} label={t('set.quoteAll')} /></Row>
      <Row icon={FilePlus2} title={t('set.newBom')} desc={t('set.newBomDesc')}><Switch checked={s.newBom} onChange={v => applySetting('newBom', v)} label={t('set.newBom')} /></Row>
      <Row icon={CornerDownLeft} title={t('set.newEol')} desc={t('set.newEolDesc')}>
        <Segmented value={s.newEol} onChange={v => applySetting('newEol', v)} options={[{ v: 'crlf', label: 'CRLF' }, { v: 'lf', label: 'LF' }]} />
      </Row>
      <Row icon={FolderClock} title={t('set.recent')} desc={t('set.recentDesc', { n: s.recent.length })}>
        <button className="btn" disabled={!s.recent.length} onClick={() => applySetting('recent', [])}>{t('set.clear')}</button>
      </Row>
    </>
  );
}

function Window() {
  const s = app.settings;
  const opt = (v: 'remember' | 'maximized', I: Icon, ttl: string, desc: string) => (
    <button className={cx('radio', s.windowMode === v && 'on')} role="radio" aria-checked={s.windowMode === v} onClick={() => applySetting('windowMode', v)}>
      <span className="dot" /><I size={20} className="flex-none" />
      <span className="flex min-w-0 flex-1 flex-col"><b className="font-normal">{ttl}</b><span className="text-xs text-fg2">{desc}</span></span>
    </button>
  );
  return (
    <>
      <div className="shead !mt-0">{t('set.sectionStart')}</div>
      <div className="flex flex-col gap-1" role="radiogroup" aria-label={t('set.sectionStart')}>
        {opt('remember', AppWindow, t('win.remember'), t('win.rememberDesc'))}
        {opt('maximized', Maximize, t('win.maximized'), t('win.maximizedDesc'))}
      </div>
      <div className="shead">{t('set.sectionSize')}</div>
      <Row icon={RotateCcw} title={t('set.resetSize')} desc={t('set.resetSizeDesc')}>
        <button className="btn" onClick={() => resetWindowSize()}>{t('set.reset')}</button>
      </Row>
    </>
  );
}

function Info2({ icon: I, label, value, sub, action }: { icon: Icon; label: string; value: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="srow">
      <span className="si"><I size={20} /></span>
      <div className="st"><span>{label}</span><b className="!font-semibold">{value}</b>{sub && <span>{sub}</span>}</div>
      {action}
    </div>
  );
}

function About() {
  return (
    <>
      <div className="mb-5 flex items-center gap-4 px-1">
        <Logo size={72} className="flex-none drop-shadow-[0_8px_14px_rgb(0_0_0/.18)]" />
        <div className="min-w-0">
          <h2 className="m-0 font-[family-name:var(--font-display)] text-2xl font-semibold leading-8">Fluent CSV</h2>
          <p className="m-0 mt-0.5 text-sm text-fg2">{t('about.version')} {APP_VERSION}</p>
          <p className="m-0 mt-1 max-w-md text-sm leading-5 text-fg2">{t('about.desc')}</p>
        </div>
      </div>
      <Info2 icon={Code2} label={t('about.author')} value={AUTHOR} sub={'GitHub: ' + AUTHOR}
        action={<button className="btn" onClick={() => openLink(PROFILE_URL)}><ExternalLink size={16} />{t('about.profile')}</button>} />
      <Info2 icon={Heart} label={t('about.ai')} value="Claude Sonnet 5.5" sub="Anthropic" />
      <Info2 icon={ShieldCheck} label={t('about.license')} value={t('about.licenseValue')} sub={t('about.built')} />
    </>
  );
}

export function SettingsDialog({ initialPage, onClose }: { initialPage?: string; onClose: () => void }) {
  useApp();
  const [page, setPage] = useState<PageId>((initialPage as PageId) || 'appearance');
  const [scrolled, onScroll] = useScrolled(240);
  return (
    <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
      <nav className="flex flex-none gap-1 overflow-x-auto bg-[var(--f-dialog-foot)] p-2 sm:w-56 sm:flex-col sm:overflow-visible sm:p-3" aria-label={t('c.app.settings')}>
        <div className="mb-2 hidden items-center gap-2 px-2 py-2 sm:flex"><Cog size={20} /><b className="font-[family-name:var(--font-display)] text-base font-semibold">{t('c.app.settings')}</b></div>
        {PAGES.map(([id, I]) => (
          <button key={id} className={cx('mi relative !h-10 flex-none !gap-3 !px-3', page === id && 'bg-[var(--f-sel)]')} onClick={() => setPage(id)} aria-current={page === id}>
            {page === id && <i className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-sm bg-accent" />}
            <I size={18} /><span>{t('set.p.' + id)}</span>
          </button>
        ))}
      </nav>
      <div className="relative min-h-0 min-w-0 flex-1">
        <div data-scroll-main className="h-full overflow-y-auto p-4 sm:px-8 sm:py-6" onScroll={onScroll}>
          <div className="mb-4 flex items-center justify-between"><h3 className="m-0 font-[family-name:var(--font-display)] text-[1.75rem] font-semibold leading-9">{t('set.p.' + page)}</h3>
            <button className="ibtn" onClick={() => onClose()} {...tip(t('close'), 'Esc')}><X size={18} /></button></div>
          <div key={page} className="[animation:rise_.22s_var(--ease)_both]">
            {page === 'appearance' && <Appearance />}{page === 'general' && <General />}{page === 'files' && <Files />}{page === 'window' && <Window />}{page === 'about' && <About />}
          </div>
        </div>
        <ScrollTopFab show={scrolled} />
      </div>
    </div>
  );
}
