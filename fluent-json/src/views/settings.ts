import { MATERIALS, PALETTE, settings, update, resetSettings, type Material, type Settings } from '../settings';
import { applyTheme, hasNativeMaterial, syncMaterial, systemAccentHex } from '../theme';
import { setLang, t, type Key } from '../i18n';
import { bus } from '../bus';
import { icon, type IconName } from '../icons';
import { currentView } from '../nav';
import { captureWindow, isTauri } from '../tauri';
import { esc, h, Select, toast } from '../ui';

let el: HTMLElement;
let codeSel: Select | null = null;

const MAT: Record<Material, [Key, Key]> = {
  mica: ['set.mica', 'set.micaD'], 'mica-alt': ['set.micaAlt', 'set.micaAltD'], acrylic: ['set.acrylic', 'set.acrylicD'],
  frosted: ['set.frosted', 'set.frostedD'], liquid: ['set.liquid', 'set.liquidD'],
};
export const materialName = (m: Material) => t(MAT[m][0]);

const CODE_FONTS: [Settings['codeFont'], string][] = [
  ['default', ''], ['jetbrains-mono', 'JetBrains Mono'], ['fira-code', 'Fira Code'], ['cascadia-code', 'Cascadia Code'],
  ['source-code-pro', 'Source Code Pro'], ['roboto-mono', 'Roboto Mono'], ['ibm-plex-mono', 'IBM Plex Mono'], ['consolas', 'Consolas'],
];
const SHORTCUTS: [Key, string][] = [
  ['sc.k.new', 'Ctrl+N'], ['sc.k.open', 'Ctrl+O'], ['sc.k.save', 'Ctrl+S'], ['sc.k.saveAs', 'Ctrl+Shift+S'], ['sc.k.close', 'Ctrl+W'],
  ['sc.k.next', 'Ctrl+Tab'], ['sc.k.format', 'Alt+Shift+F'], ['sc.k.minify', 'Alt+Shift+M'], ['sc.k.find', 'Ctrl+F'],
  ['sc.k.palette', 'Ctrl+1 … 5'], ['sc.k.settings', 'Ctrl+,'],
];

export function mountSettings(host: HTMLElement) {
  el = host;
  el.addEventListener('click', onClick);
  el.addEventListener('change', onChange);
  bus.on('view', () => { if (currentView() === 'settings') render(); });
  bus.on('lang', () => { if (currentView() === 'settings') render(); });
  bus.on('accent', () => { if (currentView() === 'settings') sync(); });
  bus.on('settings', (keys: string[]) => { if (currentView() !== 'settings') return; if (keys.length > 6) render(); else sync(); });
}

/* ───────────── building blocks ───────────── */
const seg = (name: string, cur: unknown, items: [unknown, string, IconName?][], disabled = false) =>
  `<div class="seg" role="radiogroup" data-seg="${name}">${items.map(([v, l, ic]) =>
    `<button role="radio" data-v="${String(v)}" aria-checked="${cur === v}" ${disabled ? 'disabled' : ''}>${ic ? icon(ic) : ''}<span>${esc(l)}</span></button>`).join('')}</div>`;
const sw = (id: string, on: boolean, disabled = false) => `<span class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} ${disabled ? 'disabled' : ''}><i></i></span>`;
const head = (ic: IconName, title: string, desc: string) =>
  `<div class="set-head">${icon(ic)}<div class="set-text"><strong>${esc(title)}</strong>${desc ? `<span>${esc(desc)}</span>` : ''}</div></div>`;
const row = (ic: IconName, title: string, desc: string, ctl: string, cls = '') =>
  `<div class="set-row${cls ? ' ' + cls : ''}">${head(ic, title, desc)}<div class="set-ctl">${ctl}</div></div>`;
const stack = (ic: IconName, title: string, desc: string, ctl: string, body: string, cls = '') =>
  `<div class="set-row col${cls ? ' ' + cls : ''}"><div class="set-top">${head(ic, title, desc)}${ctl ? `<div class="set-ctl">${ctl}</div>` : ''}</div>${body}</div>`;
const section = (title: string, body: string) => `<section class="set-section"><h2>${esc(title)}</h2>${body}</section>`;

const isCustom = () => !autoOn() && !PALETTE.some((c) => c.toLowerCase() === settings.color.toLowerCase());
/** "Automatic" only really applies when the OS exposes an accent colour. */
const autoOn = () => settings.systemAccent && !!systemAccentHex();

function render() {
  const scroll = el.scrollTop;
  const desktop = isTauri;
  const sys = systemAccentHex();
  const custom = isCustom();
  el.innerHTML = `
  <div class="page">
    <h1 class="page-title">${esc(t('set.title'))}</h1>

    ${section(t('set.appearance'), `
      ${row('palette', t('set.theme'), '', seg('theme', settings.theme, [['light', t('set.light'), 'sun'], ['dark', t('set.dark'), 'moon'], ['system', t('set.system'), 'monitor']]))}
      ${stack('palette', t('set.accent'), t('set.accentDesc'),
        `${sys ? `<i class="dot" style="--c:${sys}"></i>` : ''}<span class="on-off">${esc(t('set.accentAuto'))}</span>${sw('set-auto', autoOn(), !sys)}`,
        `<div class="swatch-host"><div class="swatches" role="radiogroup">${PALETTE.map((c) =>
          `<button class="swatch" role="radio" aria-checked="${!autoOn() && c.toLowerCase() === settings.color.toLowerCase()}" style="--c:${c}" data-color="${c}" title="${c}" aria-label="${c}">${icon('check')}</button>`).join('')}
          <label class="swatch custom" role="radio" aria-checked="${custom}" title="${esc(t('set.custom'))}" style="--c:${custom ? settings.color : 'transparent'}">${custom ? icon('check') : icon('plus')}<input type="color" id="set-color" value="${custom ? settings.color : '#0078d4'}"></label>
        </div></div>`)}
      ${stack('blend', t('set.effect'), desktop ? t('set.effectDesc') : t('set.effectOnly'), '',
        `<div class="radio-cards" role="radiogroup">${MATERIALS.map((m) => `
          <button class="radio-card" role="radio" data-material="${m}" aria-checked="${settings.material === m}" ${desktop ? '' : 'disabled'}>
            <span class="mat-prev" data-m="${m}"><i></i></span><strong>${esc(t(MAT[m][0]))}</strong><span>${esc(t(MAT[m][1]))}</span></button>`).join('')}</div>`, desktop ? '' : 'dim')}
      ${row('language', t('set.language'), '', seg('lang', settings.lang, [['system', t('set.system')], ['en', 'English'], ['vi', 'Tiếng Việt']]))}
      ${row('text', t('set.fontSize'), '', seg('fontSize', settings.fontSize, [['small', t('set.small')], ['medium', t('set.medium')], ['large', t('set.large')]]))}
      ${row('sparkles', t('set.motion'), t('set.motionDesc'), sw('set-motion', settings.motion))}
    `)}

    ${section(t('set.window'), row('window', t('set.startup'), desktop ? '' : t('set.desktopOnly'),
      seg('windowMode', settings.windowMode, [['remember', t('set.remember')], ['maximized', t('set.maximized')]], !desktop), desktop ? '' : 'dim'))}

    ${section(t('set.editor'), `
      ${row('code', t('set.codeFont'), t('set.codeFontDesc'), '<div class="select-host" id="set-code"></div>')}
      ${row('braces', t('set.indent'), '', seg('indent', settings.indent, [[2, t('set.spaces', { n: 2 })], [4, t('set.spaces', { n: 4 })], ['tab', t('set.tab')]]))}
      ${row('wrap', t('set.wrap'), t('set.wrapDesc'), sw('set-wrap', settings.wrap))}
      ${row('history', t('set.restore'), t('set.restoreDesc'), sw('set-restore', settings.restore))}
    `)}

    ${section(t('set.shortcuts'), `<div class="set-row col"><div class="keys">${SHORTCUTS.map(([k, v]) => `<div><span>${esc(t(k))}</span><span>${v.split('+').map((x) => `<kbd>${esc(x.trim())}</kbd>`).join('')}</span></div>`).join('')}</div></div>`)}

    ${section(t('set.about'), `
      <div class="set-row col about">
        <div class="about-hero">
          <img src="/icon.png" alt="" width="64" height="64">
          <div><h2>${esc(t('appName'))}</h2><span class="ver">${esc(t('set.version', { v: __APP_VERSION__ }))}</span><p>${esc(t('set.aboutDesc'))}</p></div>
        </div>
        <div class="about-grid">
          <div>${icon('heart')}<span>${esc(t('set.author'))}</span><strong>minhtrong67</strong></div>
          <div>${icon('sparkles')}<span>${esc(t('set.ai'))}</span><strong>Claude Sonnet 5.5</strong></div>
          <div>${icon('layers')}<span>${esc(t('set.built'))}</span><strong>Tauri · Rust · TypeScript</strong></div>
        </div>
      </div>
      ${row('reset', t('set.reset'), t('set.resetDesc'), `<button class="btn" id="set-reset">${esc(t('set.reset'))}</button>`)}
    `)}
  </div>`;
  codeSel = new Select(el.querySelector('#set-code')!, (v) => { update({ codeFont: v as Settings['codeFont'] }); applyTheme(); });
  codeSel.set(CODE_FONTS.map(([id, name]) => ({ value: id, label: id === 'default' ? t('set.codeDefault') : name })), settings.codeFont);
  el.scrollTop = scroll;
}

function origin(e: Event) {
  const r = (e.target as HTMLElement).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function onClick(e: Event) {
  const tg = e.target as HTMLElement;
  const segBtn = tg.closest<HTMLButtonElement>('[data-seg] button');
  if (segBtn && !segBtn.disabled) {
    const name = (segBtn.parentElement as HTMLElement).dataset.seg as keyof Settings;
    let v: unknown = segBtn.dataset.v;
    if (name === 'indent' && v !== 'tab') v = Number(v);
    update({ [name]: v } as Partial<Settings>);
    if (name === 'theme' || name === 'fontSize') applyTheme(name === 'theme' ? origin(e) : undefined);
    else if (name === 'lang') setLang(v as Settings['lang']);
    else if (name === 'windowMode' && v === 'remember') void captureWindow();
    return;
  }
  const sw = tg.closest<HTMLElement>('.swatch[data-color]');
  if (sw) { update({ color: sw.dataset.color!, systemAccent: false }); applyTheme(origin(e)); return; }
  const mat = tg.closest<HTMLElement>('.radio-card[data-material]');
  if (mat && !mat.hasAttribute('disabled')) { void chooseMaterial(mat.dataset.material as Material); return; }
  if (tg.closest('#set-reset')) { resetSettings(); applyTheme(); setLang(settings.lang); toast(t('set.resetDone'), 'success'); }
}

/** Switch the window effect; warn only if Windows can't show it. */
export async function chooseMaterial(m: Material) {
  update({ material: m });
  applyTheme();
  const ok = await syncMaterial(true);
  if (!ok && !hasNativeMaterial() && isTauri) toast(t('toast.materialFail'), 'warning');
}

function onChange(e: Event) {
  const i = e.target as HTMLInputElement;
  if (i.id === 'set-color') { update({ color: i.value, systemAccent: false }); applyTheme(); }
  else if (i.id === 'set-auto') { update({ systemAccent: i.checked }); applyTheme(); }
  else if (i.id === 'set-motion') { update({ motion: i.checked }); applyTheme(); }
  else if (i.id === 'set-wrap') update({ wrap: i.checked });
  else if (i.id === 'set-restore') update({ restore: i.checked });
}

/** Reflect the current settings on the existing controls: no re-render, so nothing flashes or jumps. */
function sync() {
  const on = (b: Element, v: boolean) => b.setAttribute('aria-checked', String(v));
  el.querySelectorAll<HTMLElement>('[data-seg]').forEach((g) => {
    const cur = String(settings[g.dataset.seg as keyof Settings]);
    g.querySelectorAll<HTMLElement>('button').forEach((b) => on(b, b.dataset.v === cur));
  });
  el.querySelectorAll<HTMLElement>('.swatch[data-color]').forEach((b) => on(b, !autoOn() && b.dataset.color!.toLowerCase() === settings.color.toLowerCase()));
  const dot = el.querySelector<HTMLElement>('.dot'); if (dot && systemAccentHex()) dot.style.setProperty('--c', systemAccentHex()!);
  el.querySelectorAll<HTMLElement>('.radio-card[data-material]').forEach((b) => on(b, b.dataset.material === settings.material));
  codeSel?.set(CODE_FONTS.map(([id, name]) => ({ value: id, label: id === 'default' ? t('set.codeDefault') : name })), settings.codeFont);
  const sws: [string, boolean][] = [['set-auto', autoOn()], ['set-motion', settings.motion], ['set-wrap', settings.wrap], ['set-restore', settings.restore]];
  for (const [id, v] of sws) { const i = el.querySelector<HTMLInputElement>('#' + id); if (i && i.checked !== v) i.checked = v; }
  const custom = isCustom();
  const lab = el.querySelector<HTMLElement>('.swatch.custom');
  if (lab) {
    on(lab, custom);
    lab.style.setProperty('--c', custom ? settings.color : 'transparent');
    const want = custom ? 'check' : 'plus';
    if (lab.dataset.ic !== want) { lab.dataset.ic = want; lab.querySelector('svg')?.replaceWith(h(icon(want))); }
    const inp = lab.querySelector<HTMLInputElement>('input');
    if (inp && custom && inp.value.toLowerCase() !== settings.color.toLowerCase()) inp.value = settings.color;
  }
}
