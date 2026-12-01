import { useEffect, useState, type ReactNode } from 'react';
import { getVersion } from '@tauri-apps/api/app';
import { AuthorCredit, Button, Icon, IconButton, InfoBar, Logo, Segmented, Switch } from '../components/ui';
import { NavView } from '../components/NavView';
import type { IconName } from '../components/icons';
import { ACCENT_PRESETS, DEFAULT_ACCENT, effectiveAccent, isDarkMode, isHex } from '../lib/theme';
import { useStore } from '../lib/store';
import { getDefaultScreenshotDir, pickFolder } from '../lib/tauri';
import { useT } from '../lib/useT';
import type { Key } from '../lib/i18n';
import type { Backdrop } from '../lib/types';

type Tab = 'appearance' | 'playback' | 'library' | 'subtitles' | 'window' | 'data' | 'about';
const TABS: { id: Tab; icon: IconName; title: Key; desc: Key }[] = [
  { id: 'appearance', icon: 'palette', title: 'appearance', desc: 'appearanceDesc' },
  { id: 'playback', icon: 'play_circle', title: 'playback', desc: 'playbackDesc' },
  { id: 'library', icon: 'video_library', title: 'library', desc: 'libraryDesc' },
  { id: 'subtitles', icon: 'closed_caption', title: 'subtitles', desc: 'subtitlesDesc' },
  { id: 'window', icon: 'desktop_windows', title: 'window', desc: 'windowDesc' },
  { id: 'data', icon: 'database', title: 'data', desc: 'dataDesc' },
  { id: 'about', icon: 'info', title: 'about', desc: 'aboutDesc' },
];

/** A stack of setting cards (WinUI Settings page) */
function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h3 className="text-body-strong mb-2 px-0.5">{title}</h3>}
      <div className="flex flex-col gap-0.5">{children}</div>
    </section>
  );
}

const cardBase = 'rounded bg-card border border-stroke-card';

/** Icon + title / description, shared by every card header */
function Heading({ icon, title, desc }: { icon?: IconName; title: string; desc?: string }) {
  return (
    <>
      {icon && <Icon name={icon} size={20} className="text-fg shrink-0" />}
      <div className="min-w-0 flex-1 basis-[180px]">
        <div className="text-body">{title}</div>
        {desc && <div className="text-caption text-fg-2 mt-0.5">{desc}</div>}
      </div>
    </>
  );
}

/** SettingsCard: heading on the left, the control on the right */
function Row({ icon, title, desc, children }: { icon?: IconName; title: string; desc?: string; children?: ReactNode }) {
  return (
    <div className={`${cardBase} flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 min-h-[60px]`}>
      <Heading icon={icon} title={title} desc={desc} />
      {children && <div className="shrink-0 max-w-full">{children}</div>}
    </div>
  );
}

/** Black or white check mark depending on the swatch brightness */
const onSwatch = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const l = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return l > 160 ? 'text-black/80' : 'text-white';
};

/** Radio tile: bordered, accent border + subtle fill when selected */
function Tile({ on, onClick, children, className = '' }: { on: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button" role="radio" aria-checked={on} onClick={onClick}
      className={`relative text-left rounded border p-3 transition-colors duration-200 ease-fluent focus-ring active:bg-subtle-press ${on ? 'border-accent bg-subtle' : 'border-stroke hover:bg-subtle'} ${className}`}
    >
      {children}
      <span className={`absolute right-2 top-2 w-4 h-4 rounded-full bg-accent text-on-accent flex items-center justify-center transition-all duration-200 ease-fluent ${on ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`}><Icon name="check" size={12} /></span>
    </button>
  );
}

/** Mini window drawn with the layering of each effect, so the choice is easy to judge */
const PREVIEW: Record<Backdrop, { light: [string, string]; dark: [string, string]; blur: string; glow?: boolean }> = {
  mica: { light: ['rgb(243 243 243 / .84)', 'rgb(255 255 255 / .5)'], dark: ['rgb(40 40 40 / .84)', 'rgb(70 70 70 / .3)'], blur: 'blur(18px)' },
  'mica-alt': { light: ['rgb(228 228 228 / .96)', 'rgb(255 255 255 / .85)'], dark: ['rgb(14 14 14 / .96)', 'rgb(40 40 40 / .8)'], blur: 'blur(22px)' },
  acrylic: { light: ['rgb(243 243 243 / .42)', 'rgb(255 255 255 / .3)'], dark: ['rgb(32 32 32 / .45)', 'rgb(255 255 255 / .05)'], blur: 'blur(6px) saturate(1.5)', glow: true },
};

function BackdropPreview({ kind, dark }: { kind: Backdrop; dark: boolean }) {
  const p = PREVIEW[kind];
  const [base, layer] = dark ? p.dark : p.light;
  return (
    <div className="relative h-[68px] rounded-[3px] overflow-hidden mb-3" style={{ background: 'linear-gradient(135deg,#4f86d0 0%,#9a78d0 55%,#e8869f 100%)' }} aria-hidden>
      <div className="absolute inset-x-2 top-2 bottom-0 rounded-t overflow-hidden border border-b-0 border-white/40" style={{ background: base, backdropFilter: p.blur }}>
        {p.glow && <div className="absolute inset-0" style={{ background: 'radial-gradient(120px 60px at 0% 0%, rgb(var(--accent) / .35), transparent 70%)' }} />}
        <div className="relative h-3 flex items-center gap-1 px-1.5"><span className="w-1.5 h-1.5 rounded-full bg-fg-3" /><span className="h-1 w-8 rounded-full bg-fg-3" /></div>
        <div className="absolute left-1.5 top-5 bottom-0 w-5 rounded-t bg-fg/10" />
        <div className="absolute left-8 right-1.5 top-5 bottom-0 rounded-tl border-t border-l border-white/30" style={{ background: layer }} />
      </div>
    </div>
  );
}

function BackdropSection() {
  const t = useT();
  const kind = useStore((x) => x.settings.backdrop);
  const mode = useStore((x) => x.settings.themeMode);
  const applied = useStore((x) => x.backdropApplied);
  const update = useStore((x) => x.updateSettings);
  const dark = isDarkMode(mode);
  const opts: { id: Backdrop; title: Key; desc: Key }[] = [
    { id: 'mica', title: 'backdropMica', desc: 'backdropMicaDesc' },
    { id: 'acrylic', title: 'backdropAcrylic', desc: 'backdropAcrylicDesc' },
    { id: 'mica-alt', title: 'backdropMicaAlt', desc: 'backdropMicaAltDesc' },
  ];
  const label = (k: Backdrop) => t(opts.find((o) => o.id === k)!.title);
  return (
    <div className={cardBase}>
      <div className="flex items-center gap-4 px-4 pt-3 pb-3 min-h-[60px]"><Heading icon="paint" title={t('backdrop')} desc={t('backdropDesc')} /></div>
      <div className="px-4 pb-4 space-y-3">
        <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label={t('backdrop')}>
          {opts.map((o) => (
            <Tile key={o.id} on={kind === o.id} onClick={() => update({ backdrop: o.id })}>
              <BackdropPreview kind={o.id} dark={dark} />
              <div className="text-body-strong">{t(o.title)}</div>
              <div className="text-caption text-fg-2 mt-0.5">{t(o.desc)}</div>
            </Tile>
          ))}
        </div>
        {applied === 'none' && <InfoBar tone="warning">{t('backdropNone')}</InfoBar>}
        {applied && applied !== 'none' && applied !== kind && <InfoBar>{t('backdropFallback', { name: label(kind) })}</InfoBar>}
      </div>
    </div>
  );
}

function ColorSection() {
  const t = useT();
  const auto = useStore((x) => x.settings.accentAuto);
  const manual = useStore((x) => x.settings.accentColor);
  const system = useStore((x) => x.systemAccent);
  const update = useStore((x) => x.updateSettings);
  const [hex, setHex] = useState('');
  const shown = effectiveAccent(auto, manual, system);
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

  // choosing any color switches off "match system"
  const pick = (c: string) => update({ accentColor: c, accentAuto: false });
  useEffect(() => { void useStore.getState().refreshAccent(); }, []);
  const toggleAuto = (on: boolean) => {
    if (on) { update({ accentAuto: true }); void useStore.getState().refreshAccent(); }
    else update({ accentAuto: false, accentColor: shown }); // keep the current color instead of jumping to an old one
  };
  const commitHex = () => {
    const v = (hex.startsWith('#') ? hex : `#${hex}`).trim();
    if (isHex(v)) pick(v.toUpperCase());
    setHex('');
  };
  const customOn = !ACCENT_PRESETS.some((p) => same(p.hex, manual));

  return (
    <div className={`${cardBase} overflow-hidden divide-y divide-divider`}>
      <div className="flex items-center gap-4 px-4 py-3 min-h-[60px]">
        <Heading icon="palette" title={t('themeColor')} desc={t('themeColorDesc')} />
        <span className="shrink-0 inline-flex items-center gap-2 text-caption text-fg-2 tabular-nums" title={auto ? t('systemColor') : undefined}>
          <span className="w-4 h-4 rounded-sm border border-stroke-strong transition-colors duration-300" style={{ background: shown }} />{shown.toUpperCase()}
        </span>
      </div>
      <div className="flex items-center gap-4 px-4 py-3 min-h-[60px]">
        <Heading icon="desktop_windows" title={t('accentAuto')} desc={t('accentAutoDesc')} />
        <Switch checked={auto} onChange={toggleAuto} />
      </div>
      <div className="px-4 py-4 space-y-4">
        <div className="grid grid-cols-9 gap-2.5" role="radiogroup" aria-label={t('themeColor')}>
          {ACCENT_PRESETS.map((c) => {
            const on = !auto && same(manual, c.hex);
            return (
              <button
                key={c.hex} type="button" role="radio" aria-checked={on} aria-label={c.name} title={c.name}
                onClick={() => pick(c.hex)} style={{ background: c.hex }}
                className={`h-9 rounded inline-flex items-center justify-center transition-transform duration-200 ease-fluent hover:scale-[1.06] active:scale-95 focus-ring ${on ? 'outline outline-2 outline-offset-2 outline-[var(--fg)]' : ''}`}
              >
                {on && <Icon name="check" size={16} className={`animate-pop ${onSwatch(c.hex)}`} />}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2.5">
          <label
            title={t('customColor')}
            className={`relative h-8 w-9 shrink-0 rounded inline-flex items-center justify-center cursor-pointer border border-stroke-strong text-fg-2 transition-transform duration-200 hover:scale-110 focus-within:outline focus-within:outline-2 focus-within:outline-[var(--fg)] ${!auto && customOn ? 'outline outline-2 outline-offset-2 outline-[var(--fg)]' : ''}`}
            style={!auto && customOn ? { background: manual } : undefined}
          >
            <Icon name="colorize" size={16} className={!auto && customOn ? onSwatch(manual) : ''} />
            <input type="color" className="sr-only" value={isHex(manual) ? manual : DEFAULT_ACCENT} onChange={(e) => pick(e.target.value.toUpperCase())} />
          </label>
          <input
            aria-label={t('hexColor')}
            value={hex} onChange={(e) => setHex(e.target.value)} onBlur={commitHex} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            placeholder={shown.toUpperCase()} maxLength={7} spellCheck={false}
            className="fluent-input w-32 px-3 text-body tabular-nums uppercase"
          />
          {!auto && <Button variant="tonal" icon="restart_alt" className="ml-auto" onClick={() => toggleAuto(true)}>{t('accentAuto')}</Button>}
        </div>
      </div>
    </div>
  );
}

function Appearance() {
  const t = useT();
  const language = useStore((x) => x.settings.language);
  const mode = useStore((x) => x.settings.themeMode);
  const update = useStore((x) => x.updateSettings);
  return (
    <>
      <Group>
        <Row icon="language" title={t('language')}>
          <Segmented value={language} onChange={(v) => update({ language: v })} options={[{ value: 'en', label: 'English' }, { value: 'vi', label: 'Tiếng Việt' }, { value: 'auto', label: t('langSystem') }]} />
        </Row>
        <Row icon="dark_mode" title={t('theme')}>
          <Segmented value={mode} onChange={(v) => update({ themeMode: v })} options={[{ value: 'system', label: t('themeSystem'), icon: 'brightness_auto' }, { value: 'light', label: t('themeLight'), icon: 'light_mode' }, { value: 'dark', label: t('themeDark'), icon: 'dark_mode' }]} />
        </Row>
      </Group>
      <Group><BackdropSection /></Group>
      <Group><ColorSection /></Group>
    </>
  );
}

function ScreenshotFolder() {
  const t = useT();
  const dir = useStore((x) => x.settings.screenshotDir);
  const update = useStore((x) => x.updateSettings);
  const [def, setDef] = useState('');
  useEffect(() => { getDefaultScreenshotDir().then((d) => setDef(d ?? '')).catch(() => {}); }, []);
  const choose = async () => {
    const d = await pickFolder(t('screenshotFolder'));
    if (d) update({ screenshotDir: d });
  };
  const shown = dir || def;
  return (
    <div className={`${cardBase} flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 min-h-[60px]`}>
      <Heading icon="photo_camera" title={t('screenshotFolder')} desc={shown || t('screenshotFolderDesc')} />
      <div className="shrink-0 flex items-center gap-2">
        {dir && <Button variant="tonal" icon="restart_alt" onClick={() => update({ screenshotDir: '' })}>{t('defaultFolder')}</Button>}
        <Button variant="tonal" icon="folder_open" onClick={() => void choose()}>{t('chooseFolder')}</Button>
      </div>
    </div>
  );
}

function Playback() {
  const t = useT();
  const s = useStore((x) => x.settings);
  const update = useStore((x) => x.updateSettings);
  return (
    <Group>
      <Row icon="schedule" title={t('resumePlayback')} desc={t('resumePlaybackDesc')}><Switch checked={s.resume} onChange={(v) => update({ resume: v })} /></Row>
      <Row icon="playlist_play" title={t('autoQueue')} desc={t('autoQueueDesc')}><Switch checked={s.autoQueue} onChange={(v) => update({ autoQueue: v })} /></Row>
      <Row icon="forward_10" title={t('seekStep')}>
        <Segmented value={String(s.seekStep)} onChange={(v) => update({ seekStep: Number(v) })} options={[{ value: '5', label: '5 s' }, { value: '10', label: '10 s' }, { value: '15', label: '15 s' }]} />
      </Row>
      <Row icon="view" title={t('hideControls')}>
        <Segmented value={String(s.hideDelay)} onChange={(v) => update({ hideDelay: Number(v) })} options={[{ value: '1500', label: '1.5 s' }, { value: '2500', label: '2.5 s' }, { value: '5000', label: '5 s' }]} />
      </Row>
      <ScreenshotFolder />
    </Group>
  );
}

function LibrarySettings() {
  const t = useT();
  const s = useStore((x) => x.settings);
  const syncing = useStore((x) => x.syncing);
  const update = useStore((x) => x.updateSettings);
  const st = useStore.getState();
  return (
    <>
      <Group>
        <Row icon="folder_open" title={t('autoScanVideos')} desc={t('autoScanVideosDesc')}><Switch checked={s.autoScanVideos} onChange={(v) => update({ autoScanVideos: v })} /></Row>
        <Row icon="refresh" title={t('scanNow')}>
          <Button variant="tonal" icon="refresh" disabled={syncing} onClick={() => void st.syncLibrary(false, true)}>{syncing ? t('scanning') : t('refresh')}</Button>
        </Row>
      </Group>
      <Group>
        <div className={`${cardBase} divide-y divide-divider`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 min-h-[60px]">
            <Heading icon="folder" title={t('libraryFolders')} desc={t('libraryFoldersDesc')} />
            <Button variant="tonal" icon="create_new_folder" onClick={st.addLibraryFolder}>{t('addFolder')}</Button>
          </div>
          {s.libraryFolders.length === 0 ? (
            <div className="px-4 py-4 text-body text-fg-2">{t('noFolders')}</div>
          ) : (
            s.libraryFolders.map((f) => (
              <div key={f} className="flex items-center gap-3 h-11 pl-4 pr-2 animate-rise">
                <Icon name="folder" size={16} className="text-fg-2" />
                <div className="flex-1 min-w-0 truncate text-body" title={f}>{f}</div>
                <IconButton icon="close" size="sm" title={t('removeFolder')} onClick={() => st.removeLibraryFolder(f)} />
              </div>
            ))
          )}
        </div>
      </Group>
    </>
  );
}

function SubtitleSettings() {
  const t = useT();
  const autoSubs = useStore((x) => x.settings.autoSubs);
  const update = useStore((x) => x.updateSettings);
  const st = useStore.getState();
  return (
    <Group>
      <Row icon="closed_caption" title={t('autoSubs')} desc={t('autoSubsDesc')}><Switch checked={autoSubs} onChange={(v) => update({ autoSubs: v })} /></Row>
      <Row icon="text_fields" title={t('subStyleTitle')} desc={t('subStyleDesc')}><Button variant="tonal" onClick={() => st.openDialog({ type: 'subs' })}>{t('customize')}</Button></Row>
    </Group>
  );
}

function WindowSettings() {
  const t = useT();
  const startMode = useStore((x) => x.settings.startMode);
  const alwaysOnTop = useStore((x) => x.settings.alwaysOnTop);
  const update = useStore((x) => x.updateSettings);
  return (
    <Group>
      <Row icon="straighten" title={t('startMode')} desc={t(startMode === 'remember' ? 'startModeRememberDesc' : 'startModeMaximizedDesc')}>
        <Segmented value={startMode} onChange={(v) => update({ startMode: v })} options={[{ value: 'remember', label: t('startModeRemember') }, { value: 'maximized', label: t('startModeMaximized') }]} />
      </Row>
      <Row icon="push_pin" title={t('alwaysOnTop')}><Switch checked={alwaysOnTop} onChange={(v) => update({ alwaysOnTop: v })} /></Row>
    </Group>
  );
}

function DataSettings() {
  const t = useT();
  const st = useStore.getState();
  return (
    <Group>
      <Row icon="delete_sweep" title={t('clearHistory')} desc={t('clearHistoryDesc')}>
        <Button variant="tonal" danger icon="delete"
          onClick={() => st.openDialog({ type: 'confirm', title: t('clearHistory'), text: t('clearHistoryText'), confirmLabel: t('clear'), danger: true, onConfirm: st.clearHistory })}>
          {t('clear')}
        </Button>
      </Row>
    </Group>
  );
}

function About() {
  const t = useT();
  const st = useStore.getState();
  const [ver, setVer] = useState('');
  useEffect(() => { getVersion().then(setVer).catch(() => {}); }, []);
  return (
    <Group>
      <div className={`${cardBase} flex flex-col items-center text-center px-6 py-8 gap-1`}>
        <div className="animate-pop"><Logo size={72} /></div>
        <div className="text-subtitle mt-3">Fluent Media</div>
        {ver && <span className="mt-1 rounded bg-control border border-stroke px-2.5 py-0.5 text-caption text-fg-2">{t('version')} {ver}</span>}
        <p className="text-body text-fg-2 mt-2 max-w-sm">{t('aboutTagline')}</p>
        <div className="mt-4"><AuthorCredit center /></div>
        <p className="text-caption text-fg-2 mt-4">{t('aboutLicense')}</p>
        <div className="mt-4"><Button variant="tonal" icon="keyboard" onClick={() => st.openDialog({ type: 'shortcuts' })}>{t('shortcuts')}</Button></div>
      </div>
    </Group>
  );
}

const PANELS: Record<Tab, () => JSX.Element> = {
  appearance: Appearance, playback: Playback, library: LibrarySettings, subtitles: SubtitleSettings, window: WindowSettings, data: DataSettings, about: About,
};

export function SettingsView() {
  const t = useT();
  const [tab, setTab] = useState<Tab>('appearance');
  const cur = TABS.find((x) => x.id === tab)!;
  const Panel = PANELS[tab];
  return (
    <NavView selected={tab} onSelect={setTab} items={TABS.map((x) => ({ id: x.id, icon: x.icon, label: t(x.title) }))}>
      <div className="h-full overflow-y-auto">
        <div key={tab} className="mx-auto w-full max-w-[760px] px-8 pt-6 pb-10 space-y-5 animate-rise">
          <header>
            <h1 className="text-title">{t(cur.title)}</h1>
            <p className="text-body text-fg-2">{t(cur.desc)}</p>
          </header>
          <Panel />
        </div>
      </div>
    </NavView>
  );
}
