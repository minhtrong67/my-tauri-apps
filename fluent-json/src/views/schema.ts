import { analyze, nodeAtPath, toValue, type PathSeg } from '../json';
import { toJsonSchema } from '../convert';
import { bus } from '../bus';
import { active, docs, displayName, textOf, create, switchTo } from '../docs';
import { ed } from '../editor';
import { icon } from '../icons';
import { t } from '../i18n';
import { currentView, setView } from '../nav';
import { esc, Select } from '../ui';

let el: HTMLElement, body: HTMLElement, sel: Select;
let schemaId = '';
let errors: { path: PathSeg[] }[] = [];

export function mountSchema(host: HTMLElement) {
  el = host;
  el.innerHTML = `
    <div class="page wide">
      <h1 class="page-title" id="sc-title"></h1>
      <div class="card">
        <div class="field-row wrap">
          <div class="field grow"><label id="sc-l"></label><div id="sc-sel" class="select-host"></div></div>
          <button class="btn" id="sc-gen">${icon('sparkles')}<span id="sc-gen-l"></span></button>
        </div>
      </div>
      <div id="sc-body"></div>
    </div>`;
  body = el.querySelector('#sc-body')!; sel = new Select(el.querySelector('#sc-sel')!, (v) => { schemaId = v; render(); });
  el.querySelector('#sc-gen')!.addEventListener('click', () => {
    const r = analyze(ed.text());
    if (!r.ok || !r.node) return void render();
    const cur = active().id;
    const d = create(toJsonSchema(toValue(r.node)), { name: 'schema.json', activate: false });
    schemaId = d.id; switchTo(cur); render();
  });
  body.addEventListener('click', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (!li) return;
    const r = analyze(ed.text());
    const hit = r.node && nodeAtPath(r.node, errors[+li.dataset.i!].path);
    if (hit) { setView('editor'); setTimeout(() => ed.selectRange(hit.node.start, hit.node.end, true), 60); }
  });
  const refresh = () => { if (currentView() === 'schema') render(); };
  bus.on('view', refresh); bus.on('content', refresh); bus.on('active', refresh); bus.on('docs', refresh); bus.on('lang', refresh);
}

/** Ajv is loaded on first use, so it costs nothing at start-up. */
interface AjvLike { compile(schema: Record<string, unknown>): ((data: unknown) => boolean) & { errors?: { instancePath: string; message?: string; params?: Record<string, unknown> }[] | null } }
let ajvLib: { make(schema: Record<string, unknown>): AjvLike } | null = null;
let ajvLoading = false;
function loadAjv() {
  if (ajvLoading) return;
  ajvLoading = true;
  void Promise.all([import('ajv'), import('ajv/dist/2019'), import('ajv/dist/2020'), import('ajv-formats')]).then(([a, b, c, f]) => {
    const pick = <T,>(m: { default?: T } | T) => ((m as { default?: T }).default ?? m) as T;
    const Ajv = pick(a) as new (o: object) => AjvLike, Ajv2019 = pick(b) as new (o: object) => AjvLike, Ajv2020 = pick(c) as new (o: object) => AjvLike;
    const addFormats = pick(f) as (x: unknown) => void;
    ajvLib = {
      make(schema) {
        const v = String(schema.$schema ?? '');
        const opts = { allErrors: true, strict: false, validateFormats: true };
        const inst = v.includes('2020-12') ? new Ajv2020(opts) : v.includes('2019-09') ? new Ajv2019(opts) : new Ajv(opts);
        addFormats(inst);
        return inst;
      },
    };
    if (currentView() === 'schema') render();
  }).catch((e) => { ajvLoading = false; console.error('ajv', e); });
}

const unesc = (s: string) => s.replace(/~1/g, '/').replace(/~0/g, '~');

function render() {
  el.querySelector('#sc-title')!.textContent = t('sc.title');
  el.querySelector('#sc-l')!.textContent = t('sc.schema');
  el.querySelector('#sc-gen-l')!.textContent = t('sc.generate');
  const cur = active();
  const others = docs.filter((d) => d.id !== cur.id && !d.placeholder);
  if (!others.find((d) => d.id === schemaId)) schemaId = others[0]?.id ?? '';
  sel.set(others.map((d) => ({ value: d.id, label: displayName(d) })), schemaId, !others.length);
  errors = [];
  const box = (ic: Parameters<typeof icon>[0], title: string, cls = '', sub = '') => `<div class="card"><div class="empty ${cls}">${icon(ic)}<strong>${esc(title)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}</div></div>`;
  if (!others.length) { body.innerHTML = box('schema', t('sc.noSchema')); return; }
  const data = analyze(ed.text());
  if (!data.ok || !data.node) { body.innerHTML = box('error', t('sc.invalidDoc')); return; }
  const sch = analyze(textOf(docs.find((d) => d.id === schemaId)!));
  if (!sch.ok || !sch.node) { body.innerHTML = box('error', t('sc.badSchema', { msg: displayName(docs.find((d) => d.id === schemaId)!) })); return; }
  try {
    if (!ajvLib) { loadAjv(); body.innerHTML = ''; return; }
    const schema = toValue(sch.node) as Record<string, unknown>;
    const validate = ajvLib.make(schema).compile(schema);
    const ok = validate(toValue(data.node));
    if (ok) { body.innerHTML = box('ok', t('sc.valid'), 'ok'); return; }
    const errs = validate.errors ?? [];
    errors = errs.map((e) => ({ path: e.instancePath.split('/').slice(1).map(unesc).map((x) => (/^\d+$/.test(x) ? Number(x) : x)) }));
    body.innerHTML = `<div class="card"><div class="res-head"><strong>${errs.length === 1 ? t('sc.error') : t('sc.errors', { n: errs.length })}</strong></div>
      <ul class="diff-list">${errs.map((e, i) => `<li class="diff change clickable" data-i="${i}"><span class="badge">!</span>
        <code class="p">${esc(e.instancePath || t('sc.root'))}</code><span class="vals">${esc(e.message ?? '')}${e.params && 'additionalProperty' in e.params ? ` <code>${esc(String(e.params.additionalProperty))}</code>` : ''}${e.params && 'missingProperty' in e.params ? ` <code>${esc(String(e.params.missingProperty))}</code>` : ''}</span></li>`).join('')}</ul></div>`;
  } catch (e) { body.innerHTML = box('error', t('sc.badSchema', { msg: e instanceof Error ? e.message : String(e) })); }
}
