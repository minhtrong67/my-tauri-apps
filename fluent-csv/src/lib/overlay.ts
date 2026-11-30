// Stores for transient UI: toasts, modal dialogs and flyout menus.
import { useSyncExternalStore, type ReactNode } from 'react';
import type { Icon } from './icons';

function createStore<T>(init: T) {
  let state = init;
  const subs = new Set<() => void>();
  return {
    get: () => state,
    set: (v: T | ((s: T) => T)) => { state = typeof v === 'function' ? (v as (s: T) => T)(state) : v; subs.forEach(f => f()); },
    use: () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state),
  };
}

/* -------------------------------- toasts -------------------------------- */
// Toasts are only for results the UI does not already show (errors, bulk-operation counts). Short text, short life.

export type ToastKind = 'info' | 'success' | 'error' | 'warning';
export interface ToastItem { id: number; msg: string; kind: ToastKind; ms: number; leaving?: boolean }
export const toasts = createStore<ToastItem[]>([]);
let tid = 0;

const BASE_MS: Record<ToastKind, number> = { info: 2200, success: 2200, warning: 3400, error: 4600 };
const MAX_VISIBLE = 2;
const timers = new Map<number, { t: ReturnType<typeof setTimeout>; left: number; at: number }>();

function arm(id: number, ms: number) {
  const old = timers.get(id);
  if (old) clearTimeout(old.t);
  timers.set(id, { t: setTimeout(() => dismissToast(id), ms), left: ms, at: Date.now() });
}

export function dismissToast(id: number) {
  const e = timers.get(id);
  if (e) { clearTimeout(e.t); timers.delete(id); }
  if (!toasts.get().some(x => x.id === id && !x.leaving)) return;
  toasts.set(l => l.map(x => (x.id === id ? { ...x, leaving: true } : x)));
  setTimeout(() => toasts.set(l => l.filter(x => x.id !== id)), 200);
}

/** Pause the countdown while the pointer is over a toast. */
export function holdToast(id: number) {
  const e = timers.get(id);
  if (!e) return;
  clearTimeout(e.t);
  e.left = Math.max(800, e.left - (Date.now() - e.at));
}
export function releaseToast(id: number) {
  const e = timers.get(id);
  if (e) arm(id, e.left);
}

/** Shows a toast. The time on screen follows the kind and the text length. The same message never stacks. */
export function toast(msg: string, kind: ToastKind = 'info', ms?: number) {
  const dur = ms ?? Math.min(6000, BASE_MS[kind] + Math.max(0, msg.length - 32) * 40);
  const id = ++tid;
  toasts.get().filter(x => x.msg === msg).forEach(x => { const e = timers.get(x.id); if (e) clearTimeout(e.t); timers.delete(x.id); });
  toasts.set(l => [...l.filter(x => x.msg !== msg && !x.leaving).slice(-(MAX_VISIBLE - 1)), { id, msg, kind, ms: dur }]);
  arm(id, dur);
}

/* -------------------------------- modals -------------------------------- */

export interface ModalOpts { size?: 'sm' | 'md' | 'lg' | 'xl'; dismissable?: boolean; className?: string; align?: 'center' | 'top' }
export interface ModalItem { id: number; render: (close: (v?: unknown) => void) => ReactNode; opts: ModalOpts; closing?: boolean; resolve: (v: unknown) => void }
export const modals = createStore<ModalItem[]>([]);
let mid = 0;

export function closeModal(id: number, value?: unknown) {
  const m = modals.get().find(x => x.id === id);
  if (!m || m.closing) return;
  modals.set(l => l.map(x => (x.id === id ? { ...x, closing: true } : x)));
  setTimeout(() => { modals.set(l => l.filter(x => x.id !== id)); m.resolve(value); }, 170);
}

export function openModal<T = unknown>(render: (close: (v?: T) => void) => ReactNode, opts: ModalOpts = {}): Promise<T | undefined> {
  return new Promise(resolve => {
    const id = ++mid;
    modals.set(l => [...l, { id, render: render as ModalItem['render'], opts, resolve: resolve as (v: unknown) => void }]);
  });
}
export const closeAllModals = () => modals.get().forEach(m => closeModal(m.id));
export const hasModal = () => modals.get().some(m => !m.closing);

/* --------------------------------- menus --------------------------------- */

export interface MenuItem {
  label?: string; icon?: Icon; kbd?: string; run?: () => void; disabled?: boolean; checked?: boolean; danger?: boolean;
  sep?: boolean; header?: string;
}
export interface MenuState { target: HTMLElement | { x: number; y: number }; items: MenuItem[]; align: 'left' | 'right'; minWidth?: number; token: number }
export const menu = createStore<MenuState | null>(null);
let mtok = 0;
export function showMenu(target: MenuState['target'], items: MenuItem[], opts: { align?: 'left' | 'right'; minWidth?: number } = {}) {
  const cur = menu.get();
  if (cur && target instanceof HTMLElement && cur.target === target) { menu.set(null); return; }
  menu.set({ target, items, align: opts.align || 'left', minWidth: opts.minWidth, token: ++mtok });
}
export const closeMenu = () => menu.set(null);
export const menuOpen = () => !!menu.get();
