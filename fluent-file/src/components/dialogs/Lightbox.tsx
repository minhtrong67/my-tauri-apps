import { useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { ChevronLeft, ChevronRight, ExternalLink, Minus, Plus, RotateCcw, X, FileQuestion } from '../../lib/icons';
import { closeModal, openModal, useUI } from '../../store/ui';
import { useT } from '../../lib/i18n';
import { api, convertFileSrc } from '../../lib/api';
import type { Entry } from '../../lib/types';
import { previewKind } from '../../lib/fileTypes';
import { getView, useExplorer, openEntry } from '../../store/explorer';
import { IconButton } from '../ui/Buttons';
import { createPortal } from 'react-dom';

const kindOf = previewKind;

function ImageView({ src }: { src: string }) {
  const [z, setZ] = useState(1); const [p, setP] = useState({ x: 0, y: 0 }); const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  useEffect(() => { setZ(1); setP({ x: 0, y: 0 }); }, [src]);
  const zoom = (d: number) => setZ((v) => Math.min(8, Math.max(0.2, +(v * d).toFixed(3))));
  return (
    <div className="relative size-full overflow-hidden" onWheel={(e) => zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15)}
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, ox: p.x, oy: p.y }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const d = drag.current; if (d) setP({ x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }); }} onPointerUp={() => { drag.current = null; }}
      onDoubleClick={() => { setZ(z === 1 ? 2 : 1); setP({ x: 0, y: 0 }); }}>
      <img src={src} alt="" draggable={false} className="absolute top-1/2 left-1/2 max-h-full max-w-full select-none" style={{ transform: `translate(-50%,-50%) translate(${p.x}px,${p.y}px) scale(${z})`, transition: drag.current ? 'none' : 'transform .25s var(--ease-emph)', cursor: z > 1 ? 'grab' : 'zoom-in' }} />
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-lg bg-inverse-surface/90 px-2 py-1 text-inverse-on-surface" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
        <IconButton icon={Minus} label="−" side="top" small onClick={() => zoom(1 / 1.25)} className="!text-inverse-on-surface" /><span className="w-12 text-center text-xs font-semibold tabular-nums">{Math.round(z * 100)}%</span>
        <IconButton icon={Plus} label="+" side="top" small onClick={() => zoom(1.25)} className="!text-inverse-on-surface" /><IconButton icon={RotateCcw} label="100%" side="top" small onClick={() => { setZ(1); setP({ x: 0, y: 0 }); }} className="!text-inverse-on-surface" />
      </div>
    </div>
  );
}
function useText(path: string, limit = 262144) {
  const [txt, setTxt] = useState<string | null>(null);
  useEffect(() => { let live = true; setTxt(null); api.readText(path, limit).then((r) => live && setTxt(r)).catch(() => live && setTxt('')); return () => { live = false; }; }, [path, limit]);
  return txt;
}
function TextView({ e, md, json }: { e: Entry; md: boolean; json?: boolean }) {
  const raw = useText(e.path);
  const txt = useMemo(() => { if (raw && json) { try { return JSON.stringify(JSON.parse(raw), null, 2); } catch { return raw; } } return raw; }, [raw, json]);
  const html = useMemo(() => (md && txt ? DOMPurify.sanitize(marked.parse(txt, { async: false }) as string) : ''), [md, txt]);
  if (txt === null) return <div className="skeleton m-6 h-40" />;
  return md ? <article className="prose-md mx-auto max-w-3xl p-8 select-text" dangerouslySetInnerHTML={{ __html: html }} /> : <pre className="m-0 h-full overflow-auto p-6 font-mono text-[0.8125rem] leading-5 whitespace-pre-wrap break-words select-text">{txt}</pre>;
}

/** csv / tsv as a table: quoted fields, the delimiter is picked from the first line, first row is the header; 500 rows are shown */
function parseCsv(text: string, tab: boolean): string[][] {
  const first = text.split('\n', 1)[0]; const d = tab ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
  const rows: string[][] = []; let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length && rows.length < 501; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === d) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
function CsvView({ e }: { e: Entry }) {
  const txt = useText(e.path);
  const rows = useMemo(() => (txt ? parseCsv(txt, e.name.toLowerCase().endsWith('.tsv')) : []), [txt, e.name]);
  if (txt === null) return <div className="skeleton m-6 h-40" />;
  if (!rows.length) return <div className="p-6 text-center opacity-70">—</div>;
  const cols = Math.min(60, Math.max(...rows.map((r) => r.length)));
  return (
    <div className="h-full overflow-auto select-text">
      <table className="min-w-full border-collapse text-[0.8125rem]">
        <thead className="sticky top-0 bg-[var(--preview-bg)]"><tr><th className="w-10 border-b border-black/15 px-2 py-1.5 text-right font-normal opacity-50">#</th>{Array.from({ length: cols }, (_, c) => <th key={c} className="border-b border-black/15 px-3 py-1.5 text-left font-semibold whitespace-nowrap">{rows[0][c] ?? ''}</th>)}</tr></thead>
        <tbody>{rows.slice(1).map((r, i) => <tr key={i} className="odd:bg-black/[.03]"><td className="px-2 py-1 text-right opacity-50 tabular-nums">{i + 1}</td>{Array.from({ length: cols }, (_, c) => <td key={c} className="max-w-[28rem] truncate px-3 py-1 whitespace-nowrap">{r[c] ?? ''}</td>)}</tr>)}</tbody>
      </table>
      {rows.length > 500 && <div className="p-3 text-center text-xs opacity-60">500+</div>}
    </div>
  );
}

/** what is inside an archive (read by the tar that ships with Windows) */
function ArchiveView({ e }: { e: Entry }) {
  const [names, setNames] = useState<string[] | null>(null);
  useEffect(() => { let live = true; setNames(null); api.listArchive(e.path).then((r) => live && setNames(r)).catch(() => live && setNames([])); return () => { live = false; }; }, [e.path]);
  if (names === null) return <div className="skeleton m-6 h-40" />;
  if (!names.length) return <div className="grid h-full place-items-center p-6 text-center opacity-70">—</div>;
  return (
    <div className="h-full overflow-auto p-4 select-text">
      <div className="mb-2 text-xs opacity-60">{names.length >= 3000 ? '3000+' : names.length}</div>
      <ul className="m-0 list-none p-0 font-mono text-[0.8125rem] leading-6">{names.map((n, i) => { const dir = n.endsWith('/'); const depth = n.replace(/\/$/, '').split('/').length - 1; return <li key={i} className="truncate" style={{ paddingLeft: Math.min(depth, 8) * 14 }} title={n}><span className="opacity-50">{dir ? '▸ ' : '· '}</span>{n.replace(/\/$/, '').split('/').pop()}</li>; })}</ul>
    </div>
  );
}

/** a font file drawn with the font itself: sizes, upper / lower case, digits and Vietnamese */
function FontView({ e, src }: { e: Entry; src: string }) {
  const [fam, setFam] = useState<string | null>(null); const [bad, setBad] = useState(false);
  useEffect(() => {
    let live = true; setFam(null); setBad(false);
    const name = 'pv-' + Math.abs([...e.path].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
    const f = new FontFace(name, `url("${src}")`);
    f.load().then((ff) => { document.fonts.add(ff); if (live) setFam(name); }).catch(() => live && setBad(true));
    return () => { live = false; };
  }, [e.path, src]);
  if (bad) return <div className="grid size-full place-items-center text-white/80">—</div>;
  return (
    <div className="mx-auto h-full max-w-4xl overflow-auto rounded-t-lg bg-[var(--preview-bg)] p-8 text-[var(--preview-fg)] shadow-[var(--shadow-3)] select-text" style={{ fontFamily: fam ? `"${fam}"` : undefined, opacity: fam ? 1 : 0.4 }}>
      <div className="text-6xl leading-tight">Aa Bb Cc</div>
      <div className="mt-4 text-3xl leading-snug">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br />abcdefghijklmnopqrstuvwxyz<br />0123456789 !?&amp;@#%</div>
      <div className="mt-4 text-2xl leading-snug">Tiếng Việt: Quá khứ, hiện tại và tương lai.</div>
      {[12, 16, 20, 28].map((px) => <p key={px} className="mt-3" style={{ fontSize: px }}>{px}px · The quick brown fox jumps over the lazy dog</p>)}
    </div>
  );
}

/** Quick preview (Space): images with zoom/pan, video, audio, PDF, Markdown, JSON, csv tables, archive contents, fonts and text. ← → browse the folder. */
export function Lightbox() {
  const t = useT(); const e = useUI((s) => s.modals.lightbox) as Entry | undefined; const id = useExplorer((s) => s.activePane);
  const list = useMemo(() => (e ? getView(id).list.filter((x) => !x.isDir && kindOf(x) !== 'none') : []), [e, id]);
  const idx = e ? list.findIndex((x) => x.path === e.path) : -1;
  const go = (d: number) => { if (list.length > 1 && idx >= 0) openModal('lightbox', list[(idx + d + list.length) % list.length]); };
  useEffect(() => {
    if (!e) return;
    const h = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); closeModal('lightbox'); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); go(1); } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(-1); }
    };
    window.addEventListener('keydown', h, true); return () => window.removeEventListener('keydown', h, true);
  });
  if (!e) return null;
  const k = kindOf(e); const src = convertFileSrc(e.path);
  return createPortal(
    <div className="fixed inset-0 z-[120] flex flex-col bg-black/92 anim-fade" style={{ backdropFilter: 'blur(6px)' }} role="dialog" aria-modal="true" aria-label={e.name}>
      <header className="flex flex-none items-center gap-2 px-4 py-2 text-white">
        <span className="min-w-0 flex-1 truncate text-base font-semibold">{e.name}</span>
        {list.length > 1 && <span className="text-xs opacity-70">{idx + 1} / {list.length}</span>}
        <IconButton icon={ExternalLink} label={t('cmd.open')} onClick={() => { closeModal('lightbox'); void openEntry(e, id); }} className="!text-white" />
        <IconButton icon={X} label={t('common.close')} kbd="Esc" onClick={() => closeModal('lightbox')} className="!text-white" />
      </header>
      <div className="relative min-h-0 flex-1" onPointerDown={(ev) => { if (ev.target === ev.currentTarget) closeModal('lightbox'); }}>
        <div key={e.path} className="mx-auto size-full animate-[pop-in_.167s_var(--ease-fast)]">
          {k === 'img' && <ImageView src={src} />}
          {k === 'vid' && <div className="grid size-full place-items-center p-4"><video src={src} controls autoPlay className="max-h-full max-w-full rounded-lg" /></div>}
          {k === 'aud' && <div className="grid size-full place-items-center"><audio src={src} controls autoPlay className="w-[min(32rem,90%)]" /></div>}
          {k === 'pdf' && <iframe src={src} title={e.name} className="size-full rounded-t-lg border-0 bg-white" />}
          {(k === 'txt' || k === 'md' || k === 'json') && <div className="mx-auto h-full max-w-4xl overflow-auto rounded-t-lg bg-[var(--preview-bg)] text-[var(--preview-fg)] shadow-[var(--shadow-3)]"><TextView e={e} md={k === 'md'} json={k === 'json'} /></div>}
          {k === 'csv' && <div className="mx-auto h-full max-w-6xl overflow-hidden rounded-t-lg bg-[var(--preview-bg)] text-[var(--preview-fg)] shadow-[var(--shadow-3)]"><CsvView e={e} /></div>}
          {k === 'arc' && <div className="mx-auto h-full max-w-3xl overflow-hidden rounded-t-lg bg-[var(--preview-bg)] text-[var(--preview-fg)] shadow-[var(--shadow-3)]"><ArchiveView e={e} /></div>}
          {k === 'font' && <FontView e={e} src={src} />}
          {k === 'none' && <div className="grid size-full place-items-center text-white"><div className="text-center"><FileQuestion className="mx-auto mb-3 size-14 opacity-70" />{t('preview.none')}</div></div>}
        </div>
        {list.length > 1 && <>
          <button type="button" aria-label="Previous" onClick={() => go(-1)} className="ibtn ripple absolute top-1/2 left-3 !size-10 -translate-y-1/2 !rounded-full bg-white/10 !text-white"><ChevronLeft /></button>
          <button type="button" aria-label="Next" onClick={() => go(1)} className="ibtn ripple absolute top-1/2 right-3 !size-10 -translate-y-1/2 !rounded-full bg-white/10 !text-white"><ChevronRight /></button></>}
      </div>
    </div>, document.body);
}
