// Draft recovery: unsaved tabs are mirrored to IndexedDB so a crash never loses work.
// Drafts are written only when typing pauses, so serialising a big table never competes with editing.
import { app, rebuildView, type Doc } from './store';
import { serialize, docFromText, parseInto } from './io';

const DB = 'fluentcsv', STORE = 'drafts';
const MAX_DRAFT_ROWS = 150_000;
interface Draft { id: number; name: string; path: string | null; text: string; delim: string; enc: string; bom: boolean; eol: string; hasHeader: boolean; t: number }

let conn: Promise<IDBDatabase> | null = null;
/** One shared connection (opening a new one for every write would leak). */
function db(): Promise<IDBDatabase> {
  conn ||= new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => { r.result.onclose = () => { conn = null; }; ok(r.result); };
    r.onerror = () => { conn = null; no(r.error); };
  });
  return conn;
}
const tx = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const d = await db();
  return new Promise((ok, no) => { const r = f(d.transaction(STORE, mode).objectStore(STORE)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
};

export const listDrafts = () => tx<Draft[]>('readonly', s => s.getAll()).catch(() => [] as Draft[]);
export const clearDrafts = () => tx('readwrite', s => s.clear()).catch(() => undefined);

const lastSaved = new Map<number, number>();
const lastSeen = new Map<number, number>();
let timer: ReturnType<typeof setInterval> | null = null;
let busy = false;

export async function flushDrafts() {
  if (!app.settings.autosave || busy) return;
  busy = true;
  try {
    const live = new Set<number>();
    for (const d of app.docs) {
      if (!d.dirty) continue;
      live.add(d.id);
      // still being edited since the last check: wait for a pause
      if (lastSeen.get(d.id) !== d.version) { lastSeen.set(d.id, d.version); continue; }
      if (lastSaved.get(d.id) === d.version || d.rows.length > MAX_DRAFT_ROWS) continue;
      lastSaved.set(d.id, d.version);
      await tx('readwrite', s => s.put({ id: d.id, name: d.name, path: d.path, text: serialize(d, { eol: '\n' }), delim: d.delim, enc: d.enc, bom: d.bom, eol: d.eol, hasHeader: d.hasHeader, t: Date.now() } satisfies Draft));
    }
    for (const id of [...lastSaved.keys()]) if (!live.has(id)) { lastSaved.delete(id); lastSeen.delete(id); await tx('readwrite', s => s.delete(id)); }
  } catch { /* storage unavailable */ }
  finally { busy = false; }
}

export function startRecovery() {
  if (timer) return;
  timer = setInterval(() => { if (!document.hidden || app.docs.some(x => x.dirty)) flushDrafts(); }, 3000);
}

export function draftToDoc(x: Draft): Doc {
  const d = docFromText(x.text, { name: x.name, path: x.path, enc: x.enc, bom: x.bom });
  d.delim = x.delim; d.eol = x.eol; d.hasHeader = x.hasHeader;
  parseInto(d, x.text); rebuildView(d);
  d.dirty = true; d.cleanId = -1;
  return d;
}
