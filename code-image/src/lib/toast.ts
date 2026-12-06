import { create } from "zustand";

export type ToastVariant = "info" | "success" | "warning" | "error";
export interface ToastAction { label: string; run: () => void }
export interface ToastItem { id: number; variant: ToastVariant; message: string; action?: ToastAction; ms: number }

interface ToastState { items: ToastItem[]; push: (t: Omit<ToastItem, "id" | "ms"> & { ms?: number }) => void; dismiss: (id: number) => void }
let seq = 0;

// How long each kind stays: long enough to read, short enough to stay out of the way.
const DURATION: Record<ToastVariant, number> = { info: 2800, success: 2800, warning: 4000, error: 5000 };

export const useToasts = create<ToastState>()((set) => ({
  items: [],
  push: (t) => {
    const ms = t.ms ?? (t.action ? Math.max(DURATION[t.variant], 4500) : DURATION[t.variant]);
    set((s) => ({ items: [...s.items.filter((x) => x.message !== t.message), { ...t, id: ++seq, ms }].slice(-3) }));
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));

type Opts = { action?: ToastAction; ms?: number };
const make = (variant: ToastVariant) => (message: string, o?: Opts) => useToasts.getState().push({ variant, message, ...o });
export const toast = { success: make("success"), warning: make("warning"), error: make("error") };
