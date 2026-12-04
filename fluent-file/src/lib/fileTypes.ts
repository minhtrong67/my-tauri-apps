import type { Entry, Kind } from './types';
import { extOf } from './paths';

type Cat = 'image' | 'video' | 'audio' | 'archive' | 'doc' | 'sheet' | 'slide' | 'code' | 'exe' | 'text';
const CATS: Record<Cat, string> = {
  image: 'png jpg jpeg gif webp bmp svg ico avif tif tiff heic',
  video: 'mp4 mkv avi mov wmv webm flv m4v mpg mpeg',
  audio: 'mp3 wav flac aac ogg m4a wma opus',
  archive: 'zip rar 7z tar gz bz2 xz iso cab',
  doc: 'doc docx pdf odt rtf',
  sheet: 'xls xlsx csv ods tsv',
  slide: 'ppt pptx odp',
  code: 'js ts jsx tsx html htm css json xml py rs go java c cpp h hpp cs php rb sh bat cmd ps1 yml yaml toml md ini sql vue lua kt swift',
  exe: 'exe msi apk dll com',
  text: 'txt log'
};
const EXT2CAT: Record<string, Cat> = {};
(Object.keys(CATS) as Cat[]).forEach((c) => CATS[c].split(' ').forEach((e) => { EXT2CAT[e] = c; }));

const ARCHIVE_EXT = new Set(['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz', 'iso', 'cab']);
export const catOfExt = (ext: string): Cat | undefined => EXT2CAT[ext];
export const catOf = (e: Pick<Entry, 'name' | 'isDir'>): Cat | 'folder' | 'file' => (e.isDir ? 'folder' : EXT2CAT[extOf(e.name)] || 'file');
export const isArchive = (e: Pick<Entry, 'name' | 'isDir'>) => !e.isDir && ARCHIVE_EXT.has(extOf(e.name));
/** images decoded by the shell/Rust, plus video / PDF / Office files that the Windows shell can thumbnail */
export const THUMB_EXT = new Set(['png', 'jpg', 'jpeg', 'jfif', 'gif', 'webp', 'bmp', 'ico', 'tif', 'tiff', 'heic', 'heif', 'avif', 'mp4', 'mkv', 'mov', 'avi', 'webm', 'wmv', 'm4v', 'pdf', 'docx', 'xlsx', 'pptx']);
export const isRaster = (e: Entry) => !e.isDir && THUMB_EXT.has(extOf(e.name));
/** files whose own icon (shortcuts, programs) should come from the Windows shell */
const NATIVE_ICON_EXT = new Set(['lnk', 'exe', 'url', 'msi', 'appref-ms', 'scr', 'cpl', 'msc', 'bat', 'cmd']);
export const hasNativeIcon = (e: Pick<Entry, 'name' | 'isDir'>) => !e.isDir && NATIVE_ICON_EXT.has(extOf(e.name));
export const isSvg = (e: Entry) => !e.isDir && extOf(e.name) === 'svg';

export const KIND_CATS: Record<string, string[]> = {
  docs: ['doc', 'sheet', 'slide', 'text'], images: ['image'], video: ['video'], audio: ['audio'], archives: ['archive'], code: ['code', 'exe']
};
/** Extensions used by the advanced search for each kind filter. */
export function extsForKind(kind: Kind): string[] {
  const cats = KIND_CATS[kind];
  return cats ? cats.flatMap((c) => CATS[c as Cat].split(' ')) : [];
}

/* file types the quick look (Space) can show */
const IMG = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif']);
const VID = new Set(['mp4', 'webm', 'mkv', 'mov', 'm4v', 'ogv']); const AUD = new Set(['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac', 'opus']);
const TXT = new Set(['txt', 'md', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'css', 'scss', 'sass', 'less', 'html', 'htm', 'xml', 'svg', 'yml', 'yaml', 'toml', 'ini', 'cfg', 'conf', 'properties', 'env', 'log', 'rs', 'py', 'sh', 'bash', 'zsh', 'bat', 'cmd', 'ps1', 'psm1', 'sql', 'c', 'cpp', 'cc', 'h', 'hpp', 'cs', 'vb', 'java', 'kt', 'kts', 'swift', 'go', 'rb', 'php', 'lua', 'dart', 'scala', 'pl', 'r', 'gradle', 'vue', 'svelte', 'astro', 'tex', 'rst', 'diff', 'patch', 'lock', 'gitignore', 'editorconfig', 'npmrc', 'sln', 'csproj', 'vcxproj', 'plist', 'srt', 'vtt', 'lrc']);
const TEXT_NAMES = new Set(['dockerfile', 'makefile', 'license', 'readme', 'changelog', '.gitignore', '.gitattributes', '.env', '.editorconfig', '.npmrc', '.prettierrc', '.eslintrc']);
const FONT_EXT = new Set(['ttf', 'otf', 'woff', 'woff2']);
type PreviewKind = 'img' | 'vid' | 'aud' | 'pdf' | 'md' | 'csv' | 'json' | 'arc' | 'font' | 'txt' | 'none';
/** How the quick look (Space) shows a file: pictures, video, audio, PDF, Markdown, tables (csv / tsv), JSON, archive contents, fonts, text and code. */
export const previewKind = (e: Pick<Entry, 'name' | 'isDir'>): PreviewKind => {
  if (e.isDir) return 'none';
  const x = extOf(e.name); const n = e.name.toLowerCase();
  if (IMG.has(x)) return 'img'; if (VID.has(x)) return 'vid'; if (AUD.has(x)) return 'aud';
  if (x === 'pdf') return 'pdf'; if (x === 'md' || x === 'markdown') return 'md';
  if (x === 'csv' || x === 'tsv') return 'csv'; if (x === 'json' || x === 'jsonc' || x === 'json5' || x === 'webmanifest') return 'json';
  if (ARCHIVE_EXT.has(x)) return 'arc'; if (FONT_EXT.has(x)) return 'font';
  return TXT.has(x) || TEXT_NAMES.has(n) ? 'txt' : 'none';
};
export const isPreviewable = (e: Entry) => previewKind(e) !== 'none';
