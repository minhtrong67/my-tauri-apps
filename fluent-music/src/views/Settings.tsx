import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { getActiveLang, tr } from '../lib/i18n';
import { Button, Chip, Icon, Logo, Segmented, Select, Switch } from '../components/ui';
import { engine } from '../lib/audio';
import { backdropSupport, getBackupDir, openFolder, openUrl, scrobbleValidate, type BackdropSupport } from '../lib/tauri';
import { ACCENT_COLORS, FONT_OPTIONS, SYSTEM_ACCENT, resolveAccent } from '../lib/theme';
import { BACKDROPS, type BackdropKind } from '../lib/types';
import { useDerived, useStore } from '../lib/store';
import { fmtSize } from '../lib/utils';
import { ScrollPage } from '../components/ScrollPage';

/* ───────────── building blocks ───────────── */

function Section({ id, title, icon, children }: { id: string; title: string; icon: string; children: ReactNode }) {
  return (
    <section id={`set-${id}`} className="mb-6">
      <h2 className="flex items-center gap-2 px-1 mb-3 text-title-md"><Icon name={icon} size={20} className="text-primary" />{title}</h2>
      <div className="fl-card overflow-hidden divide-y divide-card-stroke">{children}</div>
    </section>
  );
}

/** A settings row: title + description on the left, control on the right (wraps below on narrow windows) */
function Row({ title, desc, children, tone }: { title: string; desc?: string; children?: ReactNode; tone?: 'danger' }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-2.5 min-h-[56px] ${tone === 'danger' ? 'bg-error-container/40' : ''}`}>
      <div className="flex-1 min-w-[220px]">
        <div className={`text-body-lg ${tone === 'danger' ? 'text-error' : 'text-on-surface'}`}>{title}</div>
        {desc && <div className="text-body-md text-on-surface-variant mt-0.5">{desc}</div>}
      </div>
      {children && <div className="shrink-0 flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** A row whose whole surface toggles the switch (bigger click target, keyboard friendly) */
function ToggleRow({ title, desc, checked, onChange }: { title: string; desc?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation(); // Space must not start / pause the music here
      onChange(!checked);
    }
  };
  return (
    <div
      role="switch" aria-checked={checked} aria-label={title} tabIndex={0} onClick={() => onChange(!checked)} onKeyDown={onKey}
      className="flex items-center gap-6 px-4 py-2.5 min-h-[56px] cursor-default select-none outline-none transition-colors duration-fast hover:bg-subtle active:bg-subtle-2 focus-visible:bg-subtle"
    >
      <div className="flex-1 min-w-0">
        <div className="text-body-lg text-on-surface">{title}</div>
        {desc && <div className="text-body-md text-on-surface-variant mt-0.5">{desc}</div>}
      </div>
      <Switch checked={checked} decorative />
    </div>
  );
}

/** Row with a full-width control underneath (colour grid, font list…) */
function BlockRow({ title, desc, aside, children }: { title: string; desc?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="min-w-0">
          <div className="text-body-lg text-on-surface">{title}</div>
          {desc && <div className="text-body-md text-on-surface-variant mt-0.5">{desc}</div>}
        </div>
        {aside}
      </div>
      {children}
    </div>
  );
}

const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
};

const colorName = (hex: string) => {
  const c = ACCENT_COLORS.find((m) => m.hex.toLowerCase() === hex.toLowerCase());
  return c ? (getActiveLang() === 'vi' ? c.vi : c.en) : tr('customColor');
};

function Stat({ value, label, icon }: { value: string | number; label: string; icon: string }) {
  return (
    <div className="rounded-lg bg-ctl border border-card-stroke px-3 py-2.5 flex items-center gap-3 min-w-0">
      <span className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center shrink-0"><Icon name={icon} size={16} /></span>
      <div className="min-w-0">
        <div className="text-title-sm truncate tabular-nums">{value}</div>
        <div className="text-body-sm text-on-surface-variant truncate">{label}</div>
      </div>
    </div>
  );
}

/** Audio output picker: lists the devices the system offers and follows plug / unplug */
function OutputDevice() {
  const device = useStore((st) => st.settings.audioDevice);
  const update = useStore((st) => st.updateSettings);
  const [list, setList] = useState<{ id: string; label: string }[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => void engine.listOutputDevices().then((l) => alive && setList(l));
    load();
    navigator.mediaDevices?.addEventListener?.('devicechange', load);
    return () => { alive = false; navigator.mediaDevices?.removeEventListener?.('devicechange', load); };
  }, []);
  const options = list.some((d) => d.id === '') ? list : [{ id: '', label: tr('deviceDefault') }, ...list];
  // the saved device may be unplugged right now: keep it visible instead of silently showing another one
  const known = options.some((d) => d.id === device);
  const all = known ? options : [...options, { id: device, label: tr('deviceMissing') }];
  return <Select label={tr('audioOutput')} icon="speaker" value={device} onChange={(v) => update({ audioDevice: v })} options={all.map((d) => ({ value: d.id, label: d.label }))} minWidth={260} />;
}


/** A tiny drawing of each window effect so the choice is visible before it is applied */
function MaterialPreview({ kind }: { kind: BackdropKind }) {
  const sheet = 'absolute border';
  const bg: Record<BackdropKind, string> = {
    mica: 'linear-gradient(135deg, rgb(var(--fl-primary) / 0.22), rgb(var(--fl-primary) / 0.08))',
    'mica-alt': 'linear-gradient(135deg, rgb(var(--fl-primary) / 0.3), rgb(0 0 0 / 0.2))',
    acrylic: 'linear-gradient(160deg, rgb(255 255 255 / 0.35), rgb(var(--fl-primary) / 0.22))',
    frosted: 'radial-gradient(circle at 20% 20%, rgb(var(--fl-primary) / 0.35), transparent 60%), radial-gradient(circle at 85% 90%, rgb(var(--fl-primary) / 0.25), transparent 60%), rgb(255 255 255 / 0.2)',
    liquid: 'radial-gradient(circle at 15% 15%, rgb(var(--fl-primary) / 0.7), transparent 55%), radial-gradient(circle at 90% 25%, rgb(var(--fl-primary) / 0.5), transparent 55%), radial-gradient(circle at 60% 110%, rgb(var(--fl-primary) / 0.6), transparent 55%)',
  };
  const pane: Record<BackdropKind, string> = {
    mica: `${sheet} left-[30%] top-2 right-0 bottom-0 rounded-tl-lg bg-layer border-r-0 border-b-0 border-card-stroke`,
    'mica-alt': `${sheet} left-[28%] top-2 right-2 bottom-2 rounded-lg bg-white/80 dark:bg-white/15 border-card-stroke shadow-md`,
    acrylic: `${sheet} left-[30%] top-2 right-0 bottom-0 rounded-tl-lg bg-white/25 border-white/40 border-r-0 border-b-0`,
    frosted: `${sheet} left-[30%] top-2 right-2 bottom-2 rounded-xl bg-white/55 dark:bg-white/20 border-white/60`,
    liquid: `${sheet} left-[30%] top-2 right-2 bottom-2 rounded-2xl bg-gradient-to-br from-white/50 to-white/10 border-white/70 shadow-[inset_0_1.5px_0_rgba(255,255,255,.8)]`,
  };
  const nav = kind === 'frosted' || kind === 'liquid'
    ? `${sheet} left-2 top-2 bottom-2 w-[22%] ${kind === 'liquid' ? 'rounded-2xl' : 'rounded-xl'} bg-white/40 dark:bg-white/15 border-white/50`
    : 'absolute left-2 top-3 w-[20%] h-1.5 rounded-full bg-on-surface/25';
  return (
    <span className="block h-12 rounded-lg border border-card-stroke overflow-hidden relative bg-surface-container" aria-hidden>
      <span className="absolute inset-0" style={{ background: bg[kind] }} />
      <span className={nav} />
      <span className={pane[kind]} />
    </span>
  );
}

/** Window effect picker: five materials, each with its own look */
function BackdropRow() {
  const kind = useStore((st) => st.settings.backdrop);
  const applied = useStore((st) => st.backdropApplied);
  const update = useStore((st) => st.updateSettings);
  const [support, setSupport] = useState<BackdropSupport | null>(null);
  useEffect(() => { void backdropSupport().then(setSupport); }, []);
  const names: Record<BackdropKind, string> = { mica: tr('backdropMica'), 'mica-alt': tr('backdropMicaAlt'), acrylic: tr('backdropAcrylic'), frosted: tr('backdropFrosted'), liquid: tr('backdropLiquid') };
  const hints: Record<BackdropKind, string> = { mica: tr('backdropHintMica'), 'mica-alt': tr('backdropHintMicaAlt'), acrylic: tr('backdropHintAcrylic'), frosted: tr('backdropHintFrosted'), liquid: tr('backdropHintLiquid') };
  const ok = (k: BackdropKind) => !support || (k === 'mica' ? support.mica : k === 'mica-alt' ? support.micaAlt : support.acrylic || support.blur);
  const note = applied === 'none'
    ? tr('backdropFallback', { kind: names[kind] })
    : kind === 'mica-alt' && applied === 'mica' ? `${tr('backdropFallback', { kind: names[kind] }).split('.')[0]}. ${tr('backdropAppliedAs', { kind: names.mica })}` : '';
  return (
    <BlockRow title={tr('backdropTitle')} desc={tr('backdropDesc')}>
      <div className="rounded-lg border border-card-stroke overflow-hidden divide-y divide-card-stroke" role="radiogroup" aria-label={tr('backdropTitle')}>
        {BACKDROPS.map((k) => (
          <button
            key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => update({ backdrop: k })} disabled={!ok(k)}
            className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors duration-fast focus-ring disabled:opacity-40 ${kind === k ? 'bg-primary-container' : 'bg-ctl hover:bg-ctl-hover'}`}
          >
            <span className="w-24 shrink-0"><MaterialPreview kind={k} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-body-lg font-medium truncate">{names[k]}</span>
              <span className="block text-body-md text-on-surface-variant truncate">{hints[k]}</span>
            </span>
            <Icon name={kind === k ? 'check_circle' : 'circle'} fill={kind === k} size={20} className={kind === k ? 'text-primary shrink-0' : 'text-outline shrink-0'} />
          </button>
        ))}
      </div>
      {note && <div className="mt-3 rounded-lg bg-warning-container text-on-surface px-3 py-2 flex gap-2 text-body-md"><Icon name="info" size={16} className="shrink-0 mt-0.5 text-warning" />{note}</div>}
    </BlockRow>
  );
}

/** ListenBrainz token field + test button */
function ScrobbleToken() {
  const token = useStore((st) => st.settings.scrobbleToken);
  const update = useStore((st) => st.updateSettings);
  const [busy, setBusy] = useState(false);
  const test = async () => {
    const toast = useStore.getState().showToast;
    setBusy(true);
    try {
      const user = await scrobbleValidate(token);
      toast(tr('scrobbleOk', { u: user || '✓' }), undefined, undefined, 'success');
    } catch {
      toast(tr('scrobbleBad'), undefined, undefined, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <input
        type="password" value={token} onChange={(e) => update({ scrobbleToken: e.target.value.trim() })} placeholder={tr('scrobbleToken')} aria-label={tr('scrobbleToken')}
        autoComplete="off" spellCheck={false}
        className="fl-input w-[260px] max-w-full text-body-lg select-text"
      />
      <Button variant="tonal" icon="check_circle" disabled={busy || !token} onClick={test}>{tr('scrobbleTest')}</Button>
    </>
  );
}

/* ───────────── page ───────────── */

const AUTHOR = 'minhtrong67';
const AUTHOR_URL = 'https://github.com/minhtrong67';
const REPO_URL = 'https://github.com/minhtrong67/my-tauri-apps';
const openLink = (url: string) => void openUrl(url).catch(() => useStore.getState().showToast(tr('openLinkFail'), undefined, undefined, 'error'));


const JUMPS: { id: string; icon: string; label: () => string }[] = [
  { id: 'general', icon: 'settings', label: () => tr('generalSection') },
  { id: 'appearance', icon: 'palette', label: () => tr('appearance') },
  { id: 'playback', icon: 'graphic_eq', label: () => tr('playbackSection') },
  { id: 'library', icon: 'library_music', label: () => tr('librarySection') },
  { id: 'online', icon: 'radio', label: () => tr('scrobbleSection') },
  { id: 'about', icon: 'info', label: () => tr('aboutSection') },
];

const TAB_KEY = 'fm-settings-tab';
const loadTab = () => { try { const v = localStorage.getItem(TAB_KEY); return JUMPS.some((j) => j.id === v) ? (v as string) : 'general'; } catch { return 'general'; } };

/** Category list (left on wide windows, a chip row on narrow ones) */
function SettingsNav({ tab, onTab }: { tab: string; onTab: (id: string) => void }) {
  return (
    <>
      <nav aria-label={tr('navSettings')} className="hidden md:flex w-56 shrink-0 flex-col gap-0.5 pt-1">
        {JUMPS.map((j) => {
          const on = tab === j.id;
          return (
            <button
              key={j.id} type="button" aria-current={on ? 'page' : undefined} onClick={() => onTab(j.id)}
              className={`relative h-10 px-3 rounded-lg flex items-center gap-3 text-body-lg text-left transition-colors duration-fast focus-ring ${on ? 'bg-subtle text-on-surface font-medium' : 'text-on-surface hover:bg-subtle'}`}
            >
              {on && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-primary" />}
              <Icon name={j.icon} size={18} className={on ? 'text-primary' : 'text-on-surface-variant'} />
              <span className="truncate">{j.label()}</span>
            </button>
          );
        })}
      </nav>
      <nav aria-label={tr('navSettings')} className="md:hidden flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
        {JUMPS.map((j) => <Chip key={j.id} icon={j.icon} selected={tab === j.id} onClick={() => onTab(j.id)}>{j.label()}</Chip>)}
      </nav>
    </>
  );
}

export function SettingsView() {
  const [tab, setTabState] = useState(loadTab);
  const setTab = (id: string) => { setTabState(id); try { localStorage.setItem(TAB_KEY, id); } catch { /* ignore */ } };
  const s = useStore((st) => st.settings);
  const update = useStore((st) => st.updateSettings);
  const st = useStore.getState();
  const { all, albums, artists } = useDerived();
  const playlists = useStore((x) => x.playlists);
  const size = all.reduce((a, t) => a + t.size, 0);
  const font = FONT_OPTIONS.find((f) => f.id === s.fontFamily) ?? FONT_OPTIONS[0];
  const isSystem = s.seedColor === SYSTEM_ACCENT;
  const seed = isSystem ? SYSTEM_ACCENT : s.seedColor.toUpperCase();
  const isCustom = !isSystem && !ACCENT_COLORS.some((c) => c.hex.toLowerCase() === seed.toLowerCase());
  const vi = getActiveLang() === 'vi';

  return (
    <div className="h-full flex flex-col">
      <div className="px-8 pt-7 pb-3 shrink-0">
        <h1 className="text-headline-lg">{tr('navSettings')}</h1>
        <p className="text-body-md text-on-surface-variant mt-0.5">{tr('settingsSub')}</p>
      </div>
      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-x-6 px-8 pb-2">
        <SettingsNav tab={tab} onTab={setTab} />
        <div className="flex-1 min-w-0 min-h-0">
        <ScrollPage className="pr-2">
      <div key={tab} className="max-w-3xl pb-10 animate-fade-in">

        {/* General */}
        {tab === 'general' && <Section id="general" title={tr('generalSection')} icon="settings">
          <Row title={tr('language')} desc={tr('languageDesc')}>
            <Segmented value={s.language} onChange={(v) => update({ language: v })} options={[{ value: 'auto', label: tr('langAuto') }, { value: 'en', label: 'English' }, { value: 'vi', label: 'Tiếng Việt' }]} />
          </Row>
          <Row title={tr('startMode')} desc={tr('startModeDesc')}>
            <Segmented value={s.startMode} onChange={(v) => update({ startMode: v })} options={[{ value: 'remember', label: tr('startModeRemember'), icon: 'straighten' }, { value: 'maximized', label: tr('startModeMaximized'), icon: 'fit_screen' }]} />
          </Row>
          <ToggleRow title={tr('closeToTray')} desc={tr('closeToTrayDesc')} checked={s.closeToTray} onChange={(v) => update({ closeToTray: v })} />
          <ToggleRow title={tr('alwaysOnTop')} desc={tr('alwaysOnTopDesc')} checked={s.alwaysOnTop} onChange={(v) => update({ alwaysOnTop: v })} />
        </Section>}

        {/* Appearance */}
        {tab === 'appearance' && <Section id="appearance" title={tr('appearance')} icon="palette">
          <BackdropRow />
          <Row title={tr('colorMode')} desc={tr('themeModeDesc')}>
            <Segmented value={s.themeMode} onChange={(v) => update({ themeMode: v })} options={[{ value: 'system', label: tr('themeSystem'), icon: 'brightness_auto' }, { value: 'light', label: tr('themeLight'), icon: 'light_mode' }, { value: 'dark', label: tr('themeDark'), icon: 'dark_mode' }]} />
          </Row>

          <BlockRow
            title={tr('themeColor')} desc={tr('themeColorDesc')}
            aside={
              <span className="shrink-0 inline-flex items-center gap-2 h-8 pl-2 pr-3 rounded-lg bg-ctl border border-card-stroke text-body-lg">
                <span className="w-4 h-4 rounded-full ring-1 ring-outline-variant" style={{ background: resolveAccent(seed) }} />
                {isSystem ? tr('accentSystem') : colorName(seed)}
              </span>
            }
          >
            <button
              type="button" aria-pressed={isSystem} onClick={() => update({ seedColor: SYSTEM_ACCENT })}
              className={`w-full flex items-center gap-3 rounded-lg border px-3 py-2.5 mb-3 text-left transition-colors duration-fast focus-ring ${isSystem ? 'bg-primary-container border-primary/60' : 'bg-ctl border-card-stroke hover:bg-ctl-hover'}`}
            >
              <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-white" style={{ background: resolveAccent(SYSTEM_ACCENT) }}><Icon name="window" size={18} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-body-lg font-medium">{tr('accentSystem')}</span>
                <span className="block text-body-sm text-on-surface-variant">{tr('accentSystemDesc')}</span>
              </span>
              {isSystem && <Icon name="check_circle" fill size={18} className="text-primary shrink-0" />}
            </button>
            <div className="grid grid-cols-8 gap-2.5">
              {ACCENT_COLORS.map((c) => {
                const on = !isSystem && c.hex.toLowerCase() === seed.toLowerCase();
                const name = vi ? c.vi : c.en;
                return (
                  <button
                    key={c.hex} type="button" title={name} aria-label={name} aria-pressed={on}
                    onClick={() => update({ seedColor: c.hex })} style={{ background: c.hex }}
                    className={`relative aspect-square rounded-lg flex items-center justify-center transition-transform duration-fast hover:scale-105 active:scale-95 focus-ring ${on ? 'ring-2 ring-offset-2 ring-offset-surface-container-lowest ring-on-surface' : ''}`}
                  >
                    {on && <Icon name="check" size={18} className={`animate-pop ${isLight(c.hex) ? 'text-black/80' : 'text-white'}`} />}
                  </button>
                );
              })}
              <label
                title={tr('customColor')}
                className={`relative aspect-square rounded-lg border flex items-center justify-center cursor-default transition-transform duration-fast hover:scale-105 focus-within:outline focus-within:outline-2 ${isCustom ? 'border-transparent ring-2 ring-offset-2 ring-offset-surface-container-lowest ring-on-surface' : 'border-outline text-on-surface-variant hover:bg-subtle'}`}
                style={isCustom ? { background: seed } : undefined}
              >
                <Icon name="colorize" size={16} className={isCustom ? (isLight(seed) ? 'text-black/80' : 'text-white') : ''} />
                <input type="color" className="absolute inset-0 opacity-0 cursor-default" aria-label={tr('customColor')} value={resolveAccent(seed).toLowerCase()} onChange={(e) => update({ seedColor: e.target.value.toUpperCase() })} />
              </label>
            </div>
          </BlockRow>

          <ToggleRow title={tr('dynamicColor')} desc={tr('dynamicColorDesc')} checked={s.dynamicColor} onChange={(v) => update({ dynamicColor: v })} />

          <Row title={tr('fontFamily')} desc={tr('fontDesc')}>
            <Select label={tr('fontFamily')} icon="font" value={font.id} onChange={(v) => update({ fontFamily: v })} options={FONT_OPTIONS.map((f) => ({ value: f.id, label: f.id === 'system' ? tr('fontSystem') : f.label }))} minWidth={200} />
          </Row>
          <div className="px-4 py-3" style={{ fontFamily: font.stack }}>
            <div className="text-title-md truncate">{tr('fontPreview')}</div>
            <div className="text-body-md text-on-surface-variant mt-0.5">Aa Bb Cc 0123456789 — ă â ê ô ơ ư đ</div>
          </div>
        </Section>}

        {/* Playback */}
        {tab === 'playback' && <Section id="playback" title={tr('playbackSection')} icon="graphic_eq">
          <ToggleRow title={tr('restoreSession')} desc={tr('restoreSessionDesc')} checked={s.restoreSession} onChange={(v) => update({ restoreSession: v })} />
          <ToggleRow title={tr('gapless')} desc={tr('gaplessDesc')} checked={s.gapless} onChange={(v) => update({ gapless: v })} />
          <Row title={tr('crossfade')} desc={tr('crossfadeDesc')}>
            <Segmented value={String(s.crossfade)} onChange={(v) => update({ crossfade: Number(v) })} options={[0, 3, 6, 10].map((n) => ({ value: String(n), label: n ? tr('cfSec', { n }) : tr('cfOff') }))} />
          </Row>
          <Row title={tr('replayGain')} desc={tr('replayGainDesc')}>
            <Segmented value={s.replayGain} onChange={(v) => update({ replayGain: v })} options={[{ value: 'off', label: tr('rgOff') }, { value: 'track', label: tr('rgTrack') }, { value: 'album', label: tr('rgAlbum') }]} />
          </Row>
          <ToggleRow title={tr('globalMediaKeys')} desc={tr('globalMediaKeysDesc')} checked={s.globalMediaKeys} onChange={(v) => update({ globalMediaKeys: v })} />
          <ToggleRow title={tr('globalHotkeys')} desc={tr('globalHotkeysDesc')} checked={s.globalHotkeys} onChange={(v) => update({ globalHotkeys: v })} />
          <Row title={tr('audioOutput')} desc={tr('audioOutputDesc')}>
            <OutputDevice />
          </Row>
          <ToggleRow title={tr('sleepFade')} desc={tr('sleepFadeDesc')} checked={s.sleepFade} onChange={(v) => update({ sleepFade: v })} />
          <Row title={tr('audioEq')} desc={tr('audioEqDesc')}>
            <Button variant="tonal" icon="tune" onClick={() => st.openDialog({ type: 'audio' })}>{tr('open')}</Button>
          </Row>
          <Row title={tr('sleepTitle')} desc={tr('sleepDesc')}>
            <Button variant="tonal" icon="bedtime" onClick={() => st.openDialog({ type: 'sleep' })}>{tr('setTimer')}</Button>
          </Row>
        </Section>}

        {/* Library */}
        {tab === 'library' && <Section id="library" title={tr('librarySection')} icon="library_music">
          <div className="px-4 py-3 grid gap-2 grid-cols-[repeat(auto-fit,minmax(130px,1fr))]">
            <Stat icon="music_note" value={all.length} label={tr('songsTitle')} />
            <Stat icon="album" value={albums.length} label="Album" />
            <Stat icon="person" value={artists.length} label={tr('navArtists')} />
            <Stat icon="queue_music" value={playlists.length} label={tr('playlists')} />
            <Stat icon="storage" value={fmtSize(size)} label={tr('infoSize')} />
          </div>
          <ToggleRow title={tr('autoScanMusic')} desc={tr('autoScanMusicDesc')} checked={s.autoScanMusic} onChange={(v) => update({ autoScanMusic: v })} />
          <ToggleRow title={tr('watchFolders')} desc={tr('watchFoldersDesc')} checked={s.watchFolders} onChange={(v) => update({ watchFolders: v })} />
          <BlockRow title={tr('supportedFormats')} desc={tr('supportedFormatsDesc')}>
            <div className="flex flex-wrap gap-2">
              {['MP3', 'FLAC', 'WAV', 'OGG', 'Opus', 'M4A', 'AAC'].map((f) => <span key={f} className="fl-badge !h-7 !px-3 !text-body-md">{f}</span>)}
            </div>
          </BlockRow>
          <Row title={tr('importGroup')} desc={tr('importGroupDesc')}>
            <Button icon="create_new_folder" onClick={st.importFolder}>{tr('addFolder')}</Button>
            <Button icon="audio_file" variant="tonal" onClick={st.importFiles}>{tr('addFiles')}</Button>
          </Row>
          <Row title={tr('maintainGroup')} desc={tr('maintainDesc')}>
            <Button icon="sync" variant="tonal" onClick={() => st.syncLibrary(false, true)}>{tr('rescanLibrary')}</Button>
            <Button icon="link_off" variant="tonal" onClick={st.removeMissing}>{tr('removeMissing')}</Button>
          </Row>
          <Row title={tr('dupTitle')} desc={tr('dupDesc')}>
            <Button icon="merge" variant="tonal" onClick={() => st.nav({ name: 'duplicates' })}>{tr('dupOpen')}</Button>
          </Row>
          <Row title={tr('autoBackup')} desc={tr('autoBackupDesc')}>
            <Button icon="folder_open" variant="tonal" onClick={() => void getBackupDir().then((d) => d ? openFolder(d) : undefined).catch(() => st.showToast(tr('openFolderFail'), undefined, undefined, 'error'))}>{tr('openFolder')}</Button>
          </Row>
          <Row title={tr('backupGroup')} desc={tr('backupDesc')}>
            <Button icon="download" variant="outlined" onClick={st.backup}>{tr('backup')}</Button>
            <Button icon="upload" variant="outlined" onClick={st.restore}>{tr('restore')}</Button>
          </Row>
        </Section>}

        {/* Online */}
        {tab === 'online' && <Section id="online" title={tr('scrobbleSection')} icon="radio">
          <ToggleRow title={tr('autoLyrics')} desc={tr('autoLyricsDesc')} checked={s.autoLyrics} onChange={(v) => update({ autoLyrics: v })} />
          <ToggleRow title={tr('scrobbleTitle')} desc={tr('scrobbleDesc')} checked={s.scrobble} onChange={(v) => update({ scrobble: v })} />
          <Row title={tr('scrobbleToken')} desc={tr('scrobbleTokenDesc')}>
            <ScrobbleToken />
          </Row>
        </Section>}

        {/* About */}
        {tab === 'about' && <Section id="about" title={tr('aboutSection')} icon="info">
          <div className="px-4 py-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Logo size={64} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-title-lg">Fluent Music</span>
                <span className="fl-badge">{tr('version')} {__APP_VERSION__}</span>
              </div>
              <div className="text-body-md text-on-surface-variant mt-0.5">{tr('aboutTagline')}</div>
            </div>
          </div>
          <Row title={tr('aboutAuthor')} desc={AUTHOR}>
            <Button variant="tonal" icon="open_in_new" onClick={() => openLink(AUTHOR_URL)}>{tr('aboutGithub')}</Button>
          </Row>
          <Row title={tr('aboutAi')} desc={tr('aboutAiName')}>
            <span className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center"><Icon name="auto_awesome" fill size={18} /></span>
          </Row>
          <Row title={tr('aboutSource')} desc={`${tr('aboutSourceDesc')} · ${tr('aboutLicense')}`}>
            <Button variant="tonal" icon="link" onClick={() => void navigator.clipboard?.writeText(REPO_URL).then(() => st.showToast(tr('linkCopied'), undefined, undefined, 'success'), () => undefined)}>{tr('copyLink')}</Button>
            <Button icon="open_in_new" onClick={() => openLink(REPO_URL)}>{tr('aboutOpen')}</Button>
          </Row>
          <Row title={tr('shortcutsBtn')} desc={tr('shortcutsDesc')}>
            <Button variant="tonal" icon="keyboard" onClick={() => st.openDialog({ type: 'shortcuts' })}>{tr('open')}</Button>
          </Row>
        </Section>}
      </div>
        </ScrollPage>
        </div>
      </div>
    </div>
  );
}
