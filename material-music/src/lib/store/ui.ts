import type { GetFn, SetFn, UiSlice } from './types';

let toastTimer: number | undefined;

export const createUiSlice = (set: SetFn, get: GetFn): UiSlice => {
  return {
    view: { name: 'home' },
    backStack: [],
    query: '',
    showQueue: false,
    showNowPlaying: false,
    navCollapsed: false,
    navWidth: 256,
    miniMode: false,
    viewModes: {},
    dragOver: false,
    toast: null,
    dialog: null,
    menu: null,

    set: (p) => set(p),
    nav: (v) =>
      set((s) => ({
        view: v,
        backStack: [...s.backStack.slice(-19), s.view],
        query: '',
        showNowPlaying: false,
      })),
    back: () =>
      set((s) => {
        const prev = s.backStack[s.backStack.length - 1];
        if (!prev) return {};
        return { view: prev, backStack: s.backStack.slice(0, -1), query: '' };
      }),
    setQuery: (q) => set({ query: q }),
    showToast: (text, actionLabel, action, kind = 'info') => {
      const id = Date.now();
      // short and to the point: 2.5 s for a confirmation, a little longer when there is a button or something went wrong
      const dur = actionLabel ? 5000 : kind === 'error' ? 4000 : kind === 'warning' ? 3200 : 2500;
      const cur = get().toast;
      if (cur && cur.text === text && cur.kind === kind) return; // the same message is already on screen
      set({ toast: { id, text, kind, dur, actionLabel, action } });
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        if (get().toast?.id === id) set({ toast: null });
      }, dur);
    },
    openDialog: (d) => set({ dialog: d }),
    openMenu: (x, y, items) => set({ menu: { x, y, items } }),
    closeMenu: () => set({ menu: null }),

    setViewMode: (key, mode) => set((s) => ({ viewModes: { ...s.viewModes, [key]: mode } })),
  };
};
