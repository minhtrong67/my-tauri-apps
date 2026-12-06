import { create } from "zustand";

/** Facts about the host system, filled in once at startup. Not persisted. */
export const useEnv = create<{ ready: boolean; accent: string | null; micaSupported: boolean }>()(() => ({
  ready: false, accent: null, micaSupported: false,
}));
