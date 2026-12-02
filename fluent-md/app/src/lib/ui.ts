import { create } from 'zustand';
import type { FluentIcon } from './icons';

/* ---------------------------------------------------------------- toasts */
/** Toasts are for results the user cannot see in the interface itself (errors, warnings, exports). Keep them short. */
export type ToastKind = 'info' | 'success' | 'warning' | 'error';
export interface ToastItem { id: number; kind: ToastKind; msg: string; action?: { label: string; run: () => void }; ms: number }
export const useToasts = create<{ items: ToastItem[] }>(() => ({ items: [] }));
const DURATION: Record<ToastKind, number> = { info: 2400, success: 2400, warning: 4000, error: 4500 };
let toastId = 0;
function push(kind: ToastKind, msg: string, action?: ToastItem['action']) {
  const id = ++toastId, ms = action ? 6000 : DURATION[kind];
  useToasts.setState((s) => ({ items: [...s.items.filter((x) => x.msg !== msg), { id, kind, msg, action, ms }].slice(-2) }));
  return id;
}
export const toast = {
  info: (m: string, action?: ToastItem['action']) => push('info', m, action),
  success: (m: string, action?: ToastItem['action']) => push('success', m, action),
  warning: (m: string, action?: ToastItem['action']) => push('warning', m, action),
  error: (m: string, action?: ToastItem['action']) => push('error', m, action),
  dismiss: (id: number) => useToasts.setState((s) => ({ items: s.items.filter((x) => x.id !== id) })),
};

/* ------------------------------------------------------------------ menus */
export interface MenuItem {
  label?: string; icon?: FluentIcon; shortcut?: string; sub?: string; run?: () => void; disabled?: boolean; sep?: boolean; header?: string; checked?: boolean;
}
export interface MenuState { anchor: HTMLElement | { x: number; y: number }; items: MenuItem[]; alignRight?: boolean }
export const useMenu = create<{ menu: MenuState | null }>(() => ({ menu: null }));
export const openMenu = (anchor: MenuState['anchor'], items: MenuItem[], opts: { alignRight?: boolean } = {}) => useMenu.setState({ menu: { anchor, items, ...opts } });
export const closeMenu = () => useMenu.setState({ menu: null });

/* ---------------------------------------------------------------- confirm */
export type Tone = 'filled' | 'tonal' | 'outlined' | 'text' | 'error' | 'success' | 'warning';
export interface ConfirmAction { id: string; label: string; icon?: FluentIcon; tone?: Tone }
export interface ConfirmState { title: string; body: string; icon?: FluentIcon; kind?: 'info' | 'warning' | 'error' | 'primary'; actions: ConfirmAction[]; resolve: (id: string) => void }
export const useConfirm = create<{ c: ConfirmState | null }>(() => ({ c: null }));
export function confirmDialog(o: Omit<ConfirmState, 'resolve'>): Promise<string> {
  return new Promise((resolve) => useConfirm.setState({ c: { ...o, resolve } }));
}

/* --------------------------------------------------------------- overlays */
export type Overlay = 'settings' | 'shortcuts' | 'templates' | 'badge' | 'palette' | null;
export const useOverlay = create<{ open: Overlay }>(() => ({ open: null }));
export const showOverlay = (o: Overlay) => useOverlay.setState({ open: o });
