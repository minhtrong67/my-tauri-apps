// Removes junk from the project: build output, caches, editor / OS leftovers, empty folders and files that older versions left behind
// (copying a new version over an old folder keeps files the new version no longer has).
//
//   pnpm clean         build output, caches, junk files, empty folders, stale files
//   pnpm clean:deep    the same + node_modules and the Rust target folder (run `pnpm install` / a full build afterwards)
//   pnpm clean:dry     only lists what would be removed
//   pnpm clean:stale   only the stale files from older versions
import { existsSync, readdirSync, rmSync, lstatSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const args = new Set(process.argv.slice(2));
const dry = args.has('--dry'); const deep = args.has('--deep'); const staleOnly = args.has('--stale-only');
const root = process.cwd();
if (!existsSync(join(root, 'src-tauri', 'tauri.conf.json'))) { console.error('Run this from the project root (the folder with src-tauri).'); process.exit(1); }

/** build output and caches: always safe to delete, they are rebuilt on demand */
const CACHE_DIRS = ['dist', '.vite', '.turbo', '.parcel-cache', '.cache', 'coverage', 'node_modules/.vite', 'node_modules/.cache', 'src-tauri/gen/schemas'];
/** big folders: removed only with --deep */
const DEEP_DIRS = ['node_modules', 'src-tauri/target', 'target'];
/** files from earlier versions that no longer exist in this one */
const STALE = [
  'src/components/dialogs/DupesDialog.tsx', 'src/components/dialogs/UsageDialog.tsx', 'src/components/dialogs/UpdateDialog.tsx',
  'src/components/dialogs/RecycleBinDialog.tsx', 'src/lib/treemap.ts', 'src/fonts.css', 'src/assets/fonts', 'src/lib/folderStyle.ts',
  'download/Material-File-Setup.exe'
];
/** junk files by exact name / extension / pattern */
const JUNK_NAMES = new Set(['thumbs.db', 'desktop.ini', '.ds_store', 'npm-debug.log', 'yarn-error.log', 'pnpm-debug.log']);
const JUNK_EXT = ['.log', '.tmp', '.temp', '.bak', '.orig', '.rej', '.swp', '.swo'];
const isJunk = (name) => { const n = name.toLowerCase(); return JUNK_NAMES.has(n) || n.startsWith('~$') || n.endsWith('~') || JUNK_EXT.some((e) => n.endsWith(e)); };
/** never walked and never emptied */
const SKIP = new Set(['.git', 'node_modules', 'target']);
const KEEP_EMPTY = new Set(['screenshots', 'download']);

let removed = 0, bytes = 0;
const rel = (p) => relative(root, p).split(sep).join('/');
const sizeOf = (p) => { try { const s = lstatSync(p); if (!s.isDirectory()) return s.size; return readdirSync(p).reduce((n, f) => n + sizeOf(join(p, f)), 0); } catch { return 0; } };
const fmt = (b) => (b >= 1 << 30 ? (b / (1 << 30)).toFixed(1) + ' GB' : b >= 1 << 20 ? (b / (1 << 20)).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const remove = (p) => {
  if (!existsSync(p)) return;
  const b = sizeOf(p); bytes += b; removed++;
  console.log(`${dry ? 'would remove' : 'removed'}  ${rel(p)}  (${fmt(b)})`);
  if (!dry) rmSync(p, { recursive: true, force: true });
};

// 1. stale files from older versions
for (const p of STALE) remove(join(root, p));

if (!staleOnly) {
  // 2. build output and caches (+ big folders with --deep)
  for (const d of [...CACHE_DIRS, ...(deep ? DEEP_DIRS : [])]) remove(join(root, d));

  // 3. junk files anywhere in the sources
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (SKIP.has(name)) continue;
      const p = join(dir, name); const st = lstatSync(p);
      if (st.isDirectory()) walk(p); else if (isJunk(name)) remove(p);
    }
  };
  walk(root);

  // 4. empty folders (repeat until none is left, because removing one can empty its parent)
  const empties = (dir) => {
    let n = 0;
    for (const name of readdirSync(dir)) {
      if (SKIP.has(name)) continue;
      const p = join(dir, name);
      if (!lstatSync(p).isDirectory()) continue;
      n += empties(p);
      if (!KEEP_EMPTY.has(name) && (dry ? readdirSync(p).every((f) => !existsSync(join(p, f))) : readdirSync(p).length === 0)) {
        console.log(`${dry ? 'would remove' : 'removed'}  ${rel(p)}/  (empty folder)`); if (!dry) rmSync(p, { recursive: true }); removed++; n++;
      }
    }
    return n;
  };
  while (empties(root) > 0 && !dry);
}

console.log(removed ? `\n${dry ? 'Would free' : 'Freed'} ${fmt(bytes)} in ${removed} item(s).` : '\nNothing to clean.');
if (deep && !dry && !staleOnly) console.log('node_modules / target were removed: run `pnpm install`, then `pnpm dev` or `pnpm build` (the first Rust build takes a few minutes).');
