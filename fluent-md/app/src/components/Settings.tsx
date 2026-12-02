import { useEffect, useState } from 'react';
import {
  IcClose, IcPaint, IcSettings, IcEdit, IcInfo, IcSystem, IcSun, IcMoon, IcColor, IcLayer, IcDoc, IcZoomIn, IcLanguage, IcWindow, IcFolder, IcOpen, IcDelete, IcSave,
  IcRecent, IcWrap, IcNums, IcSync, IcCheck, IcReset, IcSparkle, IcPerson, type FluentIcon,
} from '../lib/icons';
import { useSettings, type Material, type SizeKey, type LangPref } from '../lib/settings';
import { useOverlay, showOverlay, confirmDialog } from '../lib/ui';
import { useT, PALETTE_EN, PALETTE_VI, resolveLang, type Key } from '../lib/i18n';
import { PALETTE } from '../lib/theme';
import { isHex, isLightColor, cx } from '../lib/utils';
import { api, isTauri } from '../lib/tauri';
import { probeSupport, resolveFx, type FxSupport } from '../lib/material';
import { getSystemAccent } from '../lib/appearance';
import * as C from '../lib/controller';
import { useApp } from '../lib/controller';
import { Btn, IconBtn, Modal, Seg, Switch, SettingRow, Toggle } from './base';

declare const __APP_VERSION__: string;

type Page = 'appearance' | 'general' | 'editor' | 'about';
const PAGES: { id: Page; icon: FluentIcon; label: Key }[] = [
  { id: 'appearance', icon: IcPaint, label: 's_appearance' },
  { id: 'general', icon: IcSettings, label: 's_general' },
  { id: 'editor', icon: IcEdit, label: 's_editor' },
  { id: 'about', icon: IcInfo, label: 's_about' },
];
let lastPage: Page = 'appearance';

function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return <section className="sx">{title && <h4>{title}</h4>}<div className="card">{children}</div></section>;
}

const EFFECTS: { id: Material; name: Key; desc: Key }[] = [
  { id: 'mica', name: 'fx_mica', desc: 'fx_mica_d' },
  { id: 'alt', name: 'fx_alt', desc: 'fx_alt_d' },
  { id: 'acrylic', name: 'fx_acrylic', desc: 'fx_acrylic_d' },
  { id: 'frosted', name: 'fx_frosted', desc: 'fx_frosted_d' },
  { id: 'liquid', name: 'fx_liquid', desc: 'fx_liquid_d' },
];

/* ---------------------------------------------------------------- appearance */
function AppearancePage() {
  const t = useT();
  const S = useSettings();
  const names = resolveLang(S.lang) === 'vi' ? PALETTE_VI : PALETTE_EN;
  const [hex, setHex] = useState(S.accent);
  const [sup, setSup] = useState<FxSupport | null>(null);
  useEffect(() => { setHex(S.accent); }, [S.accent]);
  useEffect(() => { probeSupport().then(setSup); }, []);
  const slider = ((S.zoom - 60) / 160) * 100;
  const cur = EFFECTS.find((e) => e.id === S.material)!;
  const active = sup ? resolveFx(S.material, sup) : S.material;
  const fallback = isTauri && sup && active !== S.material;
  const activeName = active === 'off' ? t('fx_solid') : t(EFFECTS.find((e) => e.id === active)!.name);
  const same = (a: string) => a.toLowerCase() === S.accent.toLowerCase();

  return (
    <>
      <Section>
        <SettingRow icon={IcPaint} title={t('s_theme')} desc={t('s_theme_d')}>
          <Seg compact value={S.mode} onChange={(v) => S.set({ mode: v })} label={t('s_theme')} items={[
            { value: 'system', icon: IcSystem, label: t('theme_system') },
            { value: 'light', icon: IcSun, label: t('theme_light') },
            { value: 'dark', icon: IcMoon, label: t('theme_dark') },
          ]} />
        </SettingRow>
        <div className="setting">
          <div className="s-head">
            <span className="s-ic"><IcColor aria-hidden="true" /></span>
            <span className="tx"><b>{t('s_accent')}</b><small>{S.accentAuto ? t('accent_auto_d') : t('accent_pick_d')}</small></span>
            <span className="sys-dot" style={{ ['--c' as string]: S.accentAuto ? getSystemAccent() : S.accent }} aria-hidden="true" />
            <Toggle label={t('auto')} checked={S.accentAuto} onChange={(v) => S.set(v ? { accentAuto: true } : { accentAuto: false, accent: getSystemAccent() })} />
          </div>
          <div className={cx('fold', S.accentAuto && 'off')} inert={S.accentAuto}>
            <div>
              <div className="swatches" role="radiogroup" aria-label={t('s_accent')}>
                {PALETTE.map((p) => (
                  <button key={p.id} type="button" role="radio" aria-checked={same(p.hex)} aria-label={names[p.id]} data-tip={names[p.id]}
                    className={cx('swatch', same(p.hex) && 'on')} style={{ ['--c' as string]: p.hex, ['--ck' as string]: isLightColor(p.hex) ? '#1a1a1a' : '#fff' }} onClick={() => S.set({ accent: p.hex })}>
                    <IcCheck aria-hidden="true" />
                  </button>
                ))}
              </div>
              <div className="custom-c">
                <input type="color" aria-label={t('pick_color')} data-tip={t('pick_color')} value={isHex(S.accent) ? S.accent.toLowerCase() : '#0078d4'}
                  onChange={(e) => S.set({ accent: e.target.value.toUpperCase() })} />
                <label className="fb-field">
                  <span aria-hidden="true">#</span>
                  <input value={hex.replace('#', '')} maxLength={6} aria-label={t('s_custom')} spellCheck={false}
                    onChange={(e) => { const v = '#' + e.target.value.replace(/[^0-9a-f]/gi, '').slice(0, 6); setHex(v); if (isHex(v)) S.set({ accent: v.toUpperCase() }); }} />
                </label>
              </div>
            </div>
          </div>
        </div>
      </Section>

      <Section title={t('s_effect')}>
        <SettingRow stack title={t('s_effect')} className="no-head">
          <div className="fxs" role="radiogroup" aria-label={t('s_effect')}>
            {EFFECTS.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={S.material === m.id} className={cx('fx', S.material === m.id && 'on')} onClick={() => S.set({ material: m.id })}>
                <span className={cx('fx-prev', m.id)}><i /><i /><i /></span>
                <b>{t(m.name)}</b>
                {S.material === m.id && <IcCheck className="fx-ck" aria-hidden="true" />}
              </button>
            ))}
          </div>
          <small className="hint">{isTauri ? (fallback ? t('fx_fallback', { m: activeName }) : t(cur.desc)) : t('fx_browser')}</small>
        </SettingRow>
      </Section>

      <Section title={t('s_text')}>
        <SettingRow icon={IcDoc} title={t('s_size')}>
          <Seg<SizeKey> compact value={S.size} onChange={(v) => S.set({ size: v })} label={t('s_size')} items={[
            { value: 'sm', label: t('size_sm') }, { value: 'md', label: t('size_md') }, { value: 'lg', label: t('size_lg') },
          ]} />
        </SettingRow>
        <SettingRow icon={IcZoomIn} title={t('opt_zoom')}>
          <div className="slider-row">
            <input type="range" min={60} max={220} step={10} value={S.zoom} aria-label={t('opt_zoom')} style={{ ['--p' as string]: slider + '%' }} onChange={(e) => C.setZoom(+e.target.value)} />
            <output>{S.zoom}%</output>
          </div>
        </SettingRow>
      </Section>
    </>
  );
}

/* -------------------------------------------------------------------- general */
function GeneralPage() {
  const t = useT();
  const S = useSettings();
  const winMode = useApp((s) => s.winMode);
  const pickDir = async () => { const p = await api.pickDir(S.saveDir); if (p) S.set({ saveDir: p }); };
  const reset = async () => {
    const r = await confirmDialog({
      title: t('reset_q_title'), body: t('reset_q'), icon: IcReset, kind: 'warning',
      actions: [{ id: 'ok', label: t('reset'), tone: 'filled' }, { id: 'cancel', label: t('cancel'), tone: 'tonal' }],
    });
    if (r === 'ok') C.resetEverything();
  };
  return (
    <>
      <Section>
        <SettingRow icon={IcLanguage} title={t('s_language')} desc={t('s_language_d')}>
          <Seg<LangPref> compact value={S.lang} onChange={(v) => S.set({ lang: v })} label={t('s_language')} items={[
            { value: 'en', label: 'English' }, { value: 'vi', label: 'Tiếng Việt' }, { value: 'system', label: t('lang_system') },
          ]} />
        </SettingRow>
        <SettingRow icon={IcWindow} title={t('s_launch')}>
          <Seg<'remember' | 'maximized'> compact value={winMode} onChange={(v) => C.setWindowMode(v)} label={t('s_launch')} items={[
            { value: 'remember', label: t('win_remember') }, { value: 'maximized', label: t('win_max') },
          ]} />
        </SettingRow>
      </Section>

      <Section title={t('s_files')}>
        <SettingRow icon={IcFolder} title={t('save_dir')} desc={t('save_dir_d')} stack>
          <div className="path-field">
            <div className={cx('pf', S.saveDir && 'set')} data-tip={S.saveDir || undefined}><IcFolder aria-hidden="true" /><span>{S.saveDir || t('save_dir_none')}</span></div>
            <Btn tone="tonal" icon={IcOpen} size="sm" onClick={pickDir}>{t('browse')}</Btn>
            {S.saveDir && <IconBtn icon={IcDelete} size="sm" tip={t('clear')} onClick={() => S.set({ saveDir: '' })} />}
          </div>
        </SettingRow>
        <Switch icon={IcSave} checked={S.autosave} onChange={(v) => S.set({ autosave: v })} title={t('opt_auto')} desc={t('opt_auto_d')} />
        <Switch icon={IcRecent} checked={S.restore} onChange={(v) => S.set({ restore: v })} title={t('opt_restore')} desc={t('opt_restore_d')} />
      </Section>

      <Btn tone="tonal" icon={IcReset} onClick={reset} className="reset-btn">{t('reset')}</Btn>
    </>
  );
}

/* --------------------------------------------------------------------- editor */
function EditorPage() {
  const t = useT();
  const S = useSettings();
  return (
    <Section>
      <Switch icon={IcWrap} checked={S.wrap} onChange={(v) => { S.set({ wrap: v }); C.applyEditorOptions(); }} title={t('opt_wrap')} desc={t('opt_wrap_d')} />
      <Switch icon={IcNums} checked={S.lineNumbers} onChange={(v) => { S.set({ lineNumbers: v }); C.applyEditorOptions(); }} title={t('opt_nums')} desc={t('opt_nums_d')} />
      <Switch icon={IcSync} checked={S.syncScroll} onChange={(v) => S.set({ syncScroll: v })} title={t('opt_sync')} desc={t('opt_sync_d')} />
      <Switch icon={IcEdit} checked={S.spellcheck} onChange={(v) => { S.set({ spellcheck: v }); C.applyEditorOptions(); }} title={t('opt_spell')} desc={t('opt_spell_d')} />
    </Section>
  );
}

/* ---------------------------------------------------------------------- about */
function AboutPage() {
  const t = useT();
  return (
    <div className="about">
      <div className="ab-hero">
        <img src="icon.png" alt="" draggable={false} />
        <h3>{t('app_name')}</h3>
        <span className="ab-ver">{t('version')} {__APP_VERSION__}</span>
        <p>{t('about_tag')}</p>
      </div>
      <div className="ab-people">
        <div className="ab-card">
          <span className="s-ic"><IcPerson aria-hidden="true" /></span>
          <small>{t('about_dev')}</small>
          <b>minhtrong67</b>
        </div>
        <div className="ab-card ai">
          <span className="s-ic ai"><IcSparkle aria-hidden="true" /></span>
          <small>{t('about_ai')}</small>
          <b>Claude Sonnet 5.5</b>
          <em>{t('about_ai_d')}</em>
        </div>
      </div>
      <div className="ab-stack">
        <small>{t('about_built')}</small>
        <div>{['Tauri 2', 'React 19', 'TypeScript', 'CodeMirror 6'].map((x) => <span key={x} className="ab-chip">{x}</span>)}</div>
      </div>
      <p className="ab-copy">{t('copyright')}</p>
    </div>
  );
}

/* --------------------------------------------------------------------- dialog */
function Body() {
  const t = useT();
  const [page, setPage] = useState<Page>(lastPage);
  const go = (p: Page) => { lastPage = p; setPage(p); };
  const close = () => showOverlay(null);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const i = PAGES.findIndex((p) => p.id === page), n = PAGES[(i + (e.key === 'ArrowDown' ? 1 : -1) + PAGES.length) % PAGES.length].id;
    go(n); requestAnimationFrame(() => document.getElementById('st-tab-' + n)?.focus());
  };
  return (
    <div className="st">
      <header className="st-head">
        <h2>{t('settings')}</h2>
        <IconBtn icon={IcClose} tip={t('close')} sc="Esc" onClick={close} />
      </header>
      <div className="st-main">
        <nav className="st-nav" role="tablist" aria-orientation="vertical" onKeyDown={onKey}>
          {PAGES.map((p) => (
            <button key={p.id} id={'st-tab-' + p.id} type="button" role="tab" aria-selected={page === p.id} tabIndex={page === p.id ? 0 : -1} className={cx('st-tab', page === p.id && 'on')} onClick={() => go(p.id)}>
              <p.icon aria-hidden="true" /><span>{t(p.label)}</span>
            </button>
          ))}
        </nav>
        <div className="st-page" role="tabpanel" aria-labelledby={'st-tab-' + page}>
          <div className="st-in" key={page}>
            {page === 'appearance' ? <AppearancePage /> : page === 'general' ? <GeneralPage /> : page === 'editor' ? <EditorPage /> : <AboutPage />}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsDialog() {
  const t = useT();
  const open = useOverlay((s) => s.open === 'settings');
  return <Modal open={open} onClose={() => showOverlay(null)} className="settings" label={t('settings')}><Body /></Modal>;
}
