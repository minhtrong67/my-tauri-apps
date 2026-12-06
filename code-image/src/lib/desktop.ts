import { useEffect } from "react";
import { isTauri } from "./tauri";

/** Make the webview behave like a desktop app: no browser context menu, reload or page zoom. */
export function useDesktopGuards() {
  useEffect(() => {
    if (!isTauri()) return;
    const menu = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest("textarea,input")) e.preventDefault(); };
    const wheel = (e: WheelEvent) => { if (e.ctrlKey) e.preventDefault(); };
    const keys = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "f5" || (e.ctrlKey && ["r", "+", "-", "=", "0"].includes(k))) e.preventDefault();
    };
    window.addEventListener("contextmenu", menu);
    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("contextmenu", menu);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", keys);
    };
  }, []);
}
