import { bus } from '../bus';
import * as docs from '../docs';
import { ed } from '../editor';
import { icon } from '../icons';
import { t } from '../i18n';
import { currentView, setView } from '../nav';
import { pickFiles } from '../tauri';
import { esc, toast } from '../ui';

let views: HTMLElement;
let el: HTMLElement;

/** Start screen shown whenever no document is open (after the last tab is closed, or on a fresh start). */
export function mountWelcome(host: HTMLElement) {
  views = host;
  el = document.createElement('div');
  el.id = 'welcome';
  el.hidden = true;
  host.appendChild(el);
  el.addEventListener('click', onClick);
  const refresh = () => paint();
  bus.on('docs', refresh); bus.on('active', refresh); bus.on('view', refresh); bus.on('lang', refresh);
  paint();
}

function paint() {
  const on = docs.isWelcome() && currentView() !== 'settings';
  views.classList.toggle('welcome-on', on);
  document.documentElement.dataset.welcome = on ? '1' : '0';
  if (!on) { el.hidden = true; return; }
  const recent = docs.recent().slice(0, 6);
  el.innerHTML = `
    <div class="wl-card">
      <img src="/icon.png" alt="" width="72" height="72">
      <h1>${esc(t('appName'))}</h1>
      <p class="wl-sub">${esc(t('welcome.sub'))}</p>
      <div class="wl-actions">
        <button class="btn accent" data-a="new">${icon('filePlus')}<span>${esc(t('act.new'))}</span></button>
        <button class="btn" data-a="open">${icon('open')}<span>${esc(t('act.open'))}</span></button>
      </div>
      ${recent.length ? `<div class="wl-recent">
        <div class="wl-head"><h2>${esc(t('act.recent'))}</h2><button class="btn subtle" data-a="clear">${esc(t('recent.clear'))}</button></div>
        <ul>${recent.map((p) => {
          const name = p.replace(/^.*[\\/]/, '');
          const dir = p.slice(0, Math.max(0, p.length - name.length - 1));
          return `<li><button class="wl-item" data-p="${esc(p)}" title="${esc(p)}">${icon('file')}<span class="wl-name">${esc(name)}</span><span class="wl-dir">${esc(dir)}</span></button></li>`;
        }).join('')}</ul></div>` : ''}
      <p class="wl-hint">${esc(t('welcome.drop'))}</p>
    </div>`;
  el.hidden = false;
}

async function onClick(e: Event) {
  const tg = e.target as HTMLElement;
  const item = tg.closest<HTMLElement>('[data-p]');
  if (item) { await docs.openPaths([item.dataset.p!]); if (!docs.isWelcome()) setView('editor'); else paint(); return; }
  const a = tg.closest<HTMLElement>('[data-a]')?.dataset.a;
  if (a === 'new') { docs.create(''); setView('editor'); ed.focus(); }
  else if (a === 'open') {
    try { const files = await pickFiles(); if (files.length) { docs.openLoaded(files); setView('editor'); } } catch { toast(t('toast.readError'), 'error'); }
  } else if (a === 'clear') { docs.clearRecent(); paint(); }
}
