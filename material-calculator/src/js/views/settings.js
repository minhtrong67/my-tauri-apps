// Settings view. The DOM is built once; changes only toggle state, so nothing re-renders or flickers.
import { settings } from '../store.js';
import { t } from '../i18n.js';
import { SEEDS } from '../theme.js';
import { history, memory } from '../history.js';
import { icon } from '../icons.js';
import { h, $, $$, esc, confirmDialog } from '../ui.js';

const seg = (key, items) => `<div class="segmented" role="radiogroup" data-seg="${key}">${items.map(([v, label, ic]) =>
  `<button role="radio" data-v="${v}" data-ripple>${ic ? icon(ic) : ''}<span>${esc(label)}</span></button>`).join('')}</div>`;
const row = (title, control, desc = '') => `<div class="row"><div class="row-text"><div class="row-title">${esc(title)}</div>${desc ? `<div class="row-desc">${esc(desc)}</div>` : ''}</div>${control}</div>`;
const sw = (key, title, desc) => row(title, `<button class="switch" role="switch" data-sw="${key}" aria-label="${esc(title)}" data-ripple><span class="thumb"></span></button>`, desc);
const radio = (v, title, desc) => `<button class="radio-row" role="radio" data-win="${v}" data-ripple><span class="radio"></span><span class="row-text"><span class="row-title">${esc(title)}</span><span class="row-desc">${esc(desc)}</span></span></button>`;
const card = (ic, title, body) => `<section class="card"><header class="card-head">${icon(ic)}<h2>${esc(title)}</h2></header>${body}</section>`;
const info = (ic, label, value) => `<div class="about-row">${icon(ic)}<span class="about-key">${esc(label)}</span><span class="about-val">${value}</span></div>`;

const SHORTCUTS = [['Enter', 'sc.calc'], ['Esc', 'sc.clear'], ['Backspace', 'sc.back'], ['Ctrl + C / V', 'sc.copyPaste'], ['Ctrl + 1…5', 'sc.modes'], ['Ctrl + H', 'sc.history'], ['Ctrl + ,', 'sc.settings']];

export function createSettingsView() {
  const el = h(`<section class="view view-settings" aria-label="${esc(t('set.title'))}"></section>`);
  el.innerHTML = [
    card('palette', t('set.appearance'),
      row(t('set.theme'), seg('theme', [['light', t('theme.light'), 'sun'], ['dark', t('theme.dark'), 'moon'], ['system', t('theme.system'), 'auto']])) +
      `<div class="row row-col"><div class="row-title">${esc(t('set.color'))}</div>
        <div class="swatches" role="radiogroup">
          <button class="swatch swatch-auto" role="radio" data-seed="auto" title="${esc(t('color.auto'))}" aria-label="${esc(t('color.auto'))}" data-ripple>${icon('wand')}${icon('check')}</button>
          ${SEEDS.map(([id, hex]) => `<button class="swatch" role="radio" data-seed="${hex}" style="--sw:${hex}" title="${esc(t('color.' + id))}" aria-label="${esc(t('color.' + id))}" data-ripple>${icon('check')}</button>`).join('')}
          <label class="swatch swatch-custom" title="${esc(t('set.colorCustom'))}" data-ripple><input type="color" aria-label="${esc(t('set.colorCustom'))}">${icon('plus')}${icon('check')}</label>
        </div><div class="hint" data-auto-hint>${esc(t('set.colorAutoHint'))}</div></div>` +
      row(t('set.motion'), seg('motion', [['auto', t('motion.auto')], ['on', t('motion.on')], ['off', t('motion.off')]]))),
    card('window', t('set.general'),
      row(t('set.language'), seg('lang', [['system', t('lang.system')], ['en', t('lang.en')], ['vi', t('lang.vi')]])) +
      `<div class="row row-col"><div class="row-title">${esc(t('set.windowOpen'))}</div><div class="radio-group" role="radiogroup">${radio('remember', t('win.remember'), t('win.rememberDesc'))}${radio('maximize', t('win.maximize'), t('win.maximizeDesc'))}</div></div>` +
      sw('alwaysOnTop', t('set.onTop'), t('set.onTopDesc'))),
    card('standard', t('set.calculator'),
      row(t('set.angleDefault'), seg('angle', [['deg', t('angle.deg')], ['rad', t('angle.rad')], ['grad', t('angle.grad')]])) +
      sw('grouping', t('set.grouping'), t('set.groupingDesc'))),
    card('history', t('set.data'), `<div class="row btn-row">
      <button class="btn btn-text" data-do="hist" data-ripple>${icon('trash')}<span>${esc(t('set.clearHistory'))}</span></button>
      <button class="btn btn-text" data-do="mem" data-ripple>${icon('memory')}<span>${esc(t('set.clearMemory'))}</span></button>
      <button class="btn btn-tonal" data-do="reset" data-ripple>${icon('reset')}<span>${esc(t('set.reset'))}</span></button></div>`),
    card('keyboard', t('set.shortcuts'), `<ul class="shortcuts">${SHORTCUTS.map(([k, d]) => `<li><kbd>${esc(k)}</kbd><span>${esc(t(d))}</span></li>`).join('')}</ul>`),
    `<section class="card about">
      <div class="about-hero"><img class="about-logo" src="/icon.png" alt="" width="72" height="72" decoding="async"><div>
        <div class="about-name">${esc(t('app.name'))}</div><div class="about-ver">${esc(t('about.version', { v: __APP_VERSION__ }))}</div></div></div>
      <p class="about-tag">${esc(t('about.tagline'))}</p>
      <div class="about-list">
        ${info('code', t('about.developer'), 'minhtrong67')}
        ${info('sparkle', t('about.ai'), 'Claude Sonnet 5.5')}
        ${info('info', t('about.license'), 'MIT')}
      </div></section>`,
  ].join('');

  const colorInput = $('input[type=color]', el), customSwatch = $('.swatch-custom', el), hint = $('[data-auto-hint]', el);

  function sync() {
    $$('[data-seg]', el).forEach((g) => { const cur = String(settings.get(g.dataset.seg)); $$('button', g).forEach((b) => { const on = b.dataset.v === cur; b.classList.toggle('active', on); b.setAttribute('aria-checked', on); }); });
    $$('[data-sw]', el).forEach((b) => { const on = !!settings.get(b.dataset.sw); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    $$('[data-win]', el).forEach((b) => { const on = b.dataset.win === settings.get('windowMode'); b.classList.toggle('active', on); b.setAttribute('aria-checked', on); });
    const seed = settings.get('seed').toLowerCase();
    let preset = false;
    $$('[data-seed]', el).forEach((b) => { const on = b.dataset.seed.toLowerCase() === seed; preset ||= on; b.classList.toggle('active', on); b.setAttribute('aria-checked', on); });
    const custom = !preset && seed !== 'auto';
    customSwatch.classList.toggle('active', custom);
    customSwatch.style.setProperty('--sw', custom ? seed : 'transparent');
    if (custom) colorInput.value = seed;
    hint.hidden = seed !== 'auto';
  }

  const ask = async (kind) => {
    const hist = kind === 'hist';
    if (await confirmDialog({ title: t(`dlg.${kind}.t`), message: t(`dlg.${kind}.m`), confirmLabel: t('common.confirmClear'), icon: 'trash', tone: 'danger' })) (hist ? history : memory).clear();
  };

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b)) return;
    const g = b.closest('[data-seg]');
    if (g) return settings.set(g.dataset.seg, b.dataset.v);
    if (b.dataset.sw) return settings.set(b.dataset.sw, !settings.get(b.dataset.sw));
    if (b.dataset.win) return settings.set('windowMode', b.dataset.win);
    if (b.dataset.seed) return settings.set('seed', b.dataset.seed);
    const act = b.dataset.do;
    if (act === 'hist' || act === 'mem') ask(act);
    else if (act === 'reset') confirmDialog({ title: t('dlg.reset.t'), message: t('dlg.reset.m'), confirmLabel: t('common.reset'), icon: 'reset', tone: 'primary' }).then((ok) => ok && settings.reset());
  });
  let raf = 0;
  colorInput.addEventListener('input', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => settings.set('seed', colorInput.value)); });

  const unsub = settings.on('*', sync);
  sync();
  return { el, mode: 'settings', refresh() {}, onShow() { sync(); }, onKey: () => false, copy() {}, destroy() { unsub(); } };
}
