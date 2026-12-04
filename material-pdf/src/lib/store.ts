import { create } from "zustand";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { purge } from "./render";
import { DEFAULT_SEED, type ThemeMode } from "./theme";
import { detectLang, translate, type Key, type Lang } from "./i18n";

export type FontSize = "small" | "medium" | "large";
export type Tool = "none" | "highlight" | "pen" | "text" | "rect" | "eraser";
export type Fit = "width" | "page" | "custom";
export type SideTab = "thumbs" | "outline" | "annots" | "search";

export interface Settings {
  themeMode: ThemeMode; seed: string; autoColor: boolean; fontSize: FontSize; lang: Lang | "auto";
  startup: "remember" | "maximize"; defaultFit: "width" | "page" | "100"; nightPages: boolean; animations: boolean;
  layout: "continuous" | "single";
}
export const DEFAULT_SETTINGS: Settings = {
  themeMode: "system", seed: DEFAULT_SEED, autoColor: true, fontSize: "medium", lang: "auto", startup: "remember",
  defaultFit: "width", nightPages: false, animations: true, layout: "continuous",
};

export type Annot =
  | { id: string; type: "highlight"; page: number; x: number; y: number; w: number; h: number; color: string }
  | { id: string; type: "rect"; page: number; x: number; y: number; w: number; h: number; color: string; width: number }
  | { id: string; type: "pen"; page: number; pts: [number, number][]; color: string; width: number }
  | { id: string; type: "text"; page: number; x: number; y: number; text: string; color: string; size: number };

export interface Doc {
  id: string; name: string; path: string | null; bytes: Uint8Array; base: Uint8Array; pdf: PDFDocumentProxy; password?: string;
  numPages: number; sizes: { w: number; h: number }[]; page: number; scale: number; fit: Fit; dirty: boolean;
  annots: Annot[]; past: Annot[][]; future: Annot[][]; rev: number;
  /** typed-in form field values by field name (written into the PDF on save) */
  forms: Record<string, string | boolean>;
}
export type ToastType = "info" | "success" | "warning" | "error";
export interface ToastItem { id: number; msg: string; type: ToastType }
/** How long each kind of toast stays (ms): short for confirmations, longer when the user must read a problem. */
export const TOAST_LIFE: Record<ToastType, number> = { info: 2400, success: 2200, warning: 3400, error: 4200 };
export interface RecentFile { path: string; name: string; time: number }
export interface SearchHit { page: number; idx: number; snippet: string }

const load = <T,>(k: string, d: T): T => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) ?? "{}") }; } catch { return d; } };
/** Saved settings, merged over the defaults; keys that no longer exist (e.g. the old font choice) are dropped. */
const loadSettings = (): Settings => {
  const merged = load<Settings>("mpdf.settings", DEFAULT_SETTINGS);
  return Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map((k) => [k, (merged as any)[k]])) as unknown as Settings;
};

interface State {
  settings: Settings; setSettings: (p: Partial<Settings>) => void; resetSettings: () => void;
  recent: RecentFile[]; addRecent: (f: RecentFile) => void; removeRecent: (p: string) => void; clearRecent: () => void;
  docs: Doc[]; activeId: string | null;
  addDoc: (d: Doc) => void; patchDoc: (id: string, p: Partial<Doc>) => void; removeDoc: (id: string) => void; setActive: (id: string) => void;
  sidebarOpen: boolean; sideTab: SideTab; setSidebar: (o: boolean, tab?: SideTab) => void;
  tool: Tool; color: string; strokeW: number; textSize: number; annotBar: boolean;
  setTool: (t: Tool) => void; patchTool: (p: Partial<Pick<State, "color" | "strokeW" | "textSize" | "annotBar">>) => void;
  search: { q: string; hits: SearchHit[]; cur: number; busy: boolean; jump: number };
  setSearch: (p: Partial<State["search"]>) => void;
  present: boolean; setPresent: (v: boolean) => void;
  dialog: { kind: string; props?: any } | null; openDialog: (kind: string, props?: any) => void; closeDialog: () => void;
  toasts: ToastItem[]; showToast: (msg: string, type?: ToastType) => void; dismissToast: (id: number) => void;
  dragging: boolean; setDragging: (v: boolean) => void;
  /** number of long-running jobs in flight (drives the global loading bar) */
  busy: number; setBusy: (delta: 1 | -1) => void;
}

let toastId = 0;
export const useStore = create<State>((set, get) => ({
  settings: loadSettings(),
  setSettings: (p) => set((s) => { const settings = { ...s.settings, ...p }; localStorage.setItem("mpdf.settings", JSON.stringify(settings)); return { settings }; }),
  resetSettings: () => { localStorage.setItem("mpdf.settings", JSON.stringify(DEFAULT_SETTINGS)); set({ settings: DEFAULT_SETTINGS }); },
  recent: (() => { try { return JSON.parse(localStorage.getItem("mpdf.recent") ?? "[]"); } catch { return []; } })(),
  addRecent: (f) => set((s) => { const recent = [f, ...s.recent.filter((r) => r.path !== f.path)].slice(0, 12); localStorage.setItem("mpdf.recent", JSON.stringify(recent)); return { recent }; }),
  removeRecent: (p) => set((s) => { const recent = s.recent.filter((r) => r.path !== p); localStorage.setItem("mpdf.recent", JSON.stringify(recent)); return { recent }; }),
  clearRecent: () => { localStorage.removeItem("mpdf.recent"); set({ recent: [] }); },
  docs: [], activeId: null,
  addDoc: (d) => set((s) => ({ docs: [...s.docs, d], activeId: d.id, search: { q: "", hits: [], cur: -1, busy: false, jump: 0 } })),
  patchDoc: (id, p) => set((s) => ({ docs: s.docs.map((d) => (d.id === id ? { ...d, ...p } : d)) })),
  removeDoc: (id) => set((s) => {
    const i = s.docs.findIndex((d) => d.id === id); const docs = s.docs.filter((d) => d.id !== id);
    if (s.docs[i]) { purge(s.docs[i].pdf); s.docs[i].pdf.destroy(); }
    return { docs, activeId: s.activeId === id ? (docs[Math.min(i, docs.length - 1)]?.id ?? null) : s.activeId };
  }),
  setActive: (id) => set({ activeId: id, search: { q: "", hits: [], cur: -1, busy: false, jump: 0 } }),
  sidebarOpen: true, sideTab: "thumbs",
  setSidebar: (o, tab) => set((s) => ({ sidebarOpen: o, sideTab: tab ?? s.sideTab })),
  tool: "none", color: "#FFEB3B", strokeW: 3, textSize: 16, annotBar: false,
  setTool: (tool) => set((s) => ({ tool, color: tool === "highlight" ? "#FFEB3B" : tool !== "none" && s.color === "#FFEB3B" ? "#F44336" : s.color })),
  patchTool: (p) => set(p),
  search: { q: "", hits: [], cur: -1, busy: false, jump: 0 },
  setSearch: (p) => set((s) => ({ search: { ...s.search, ...p } })),
  present: false, setPresent: (present) => set({ present }),
  dialog: null, openDialog: (kind, props) => set({ dialog: { kind, props } }), closeDialog: () => set({ dialog: null }),
  toasts: [],
  showToast: (msg, type = "info") => {
    const id = ++toastId;
    // same message already on screen -> refresh it instead of stacking duplicates
    set((s) => ({ toasts: [...s.toasts.filter((x) => x.msg !== msg || x.type !== type), { id, msg, type }].slice(-2) }));
    setTimeout(() => get().dismissToast(id), TOAST_LIFE[type]);
  },
  dismissToast: (id) => set((s) => (s.toasts.some((x) => x.id === id) ? { toasts: s.toasts.filter((x) => x.id !== id) } : s)),
  dragging: false, setDragging: (dragging) => set({ dragging }),
  busy: 0, setBusy: (d) => set((s) => ({ busy: Math.max(0, s.busy + d) })),
}));

/** Runs a long task while the global loading indicator is shown. */
export async function withBusy<T>(job: () => Promise<T>): Promise<T> {
  useStore.getState().setBusy(1);
  try { return await job(); } finally { useStore.getState().setBusy(-1); }
}

export const useDoc = () => useStore((s) => s.docs.find((d) => d.id === s.activeId) ?? null);

export function useLang(): Lang {
  const l = useStore((s) => s.settings.lang);
  return l === "auto" ? detectLang() : l;
}
export function useT() {
  const lang = useLang();
  return (key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars);
}
export const tr = (key: Key, vars?: Record<string, string | number>) => {
  const l = useStore.getState().settings.lang;
  return translate(l === "auto" ? detectLang() : l, key, vars);
};
const TOAST_TYPE: Partial<Record<Key, ToastType>> = {
  saved: "success", exported: "success", splitDone: "success",
  saveFailed: "error", openFailed: "error", encryptedEdit: "error",
};
export const toast = (key: Key, vars?: Record<string, string | number>, type?: ToastType) =>
  useStore.getState().showToast(tr(key, vars), type ?? TOAST_TYPE[key] ?? "info");
