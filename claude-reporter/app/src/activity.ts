import { listen } from "@tauri-apps/api/event";

/**
 * Whether the UI is actually on screen. The window can be hidden in the tray without the page being
 * marked hidden, so the backend also reports it via the `app-visible` event.
 * Timers and animations pause while inactive, so the tray-resident app costs almost nothing.
 */
let hiddenByTray = false;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());

export const isActive = () => !document.hidden && !hiddenByTray;

/** Subscribe to active/inactive changes; returns an unsubscribe function. */
export function onActivity(cb: () => void): () => void {
  subs.add(cb);
  return () => void subs.delete(cb);
}

document.addEventListener("visibilitychange", () => {
  document.documentElement.toggleAttribute("data-paused", !isActive());
  notify();
});
listen<boolean>("app-visible", (e) => {
  hiddenByTray = !e.payload;
  document.documentElement.toggleAttribute("data-paused", !isActive());
  notify();
}).catch(() => {});
