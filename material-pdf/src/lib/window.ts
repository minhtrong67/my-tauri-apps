import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauri } from "./native";

type Startup = "remember" | "maximize";

/**
 * Window size / position / maximized state is remembered by the Rust side (tauri-plugin-window-state), which
 * restores it while the window is still hidden. Here we only apply "always maximized" and then reveal the window,
 * so the app never shows at the wrong size or jumps.
 */
export async function initWindow(mode: Startup) {
  if (!isTauri) return;
  const win = getCurrentWindow();
  try {
    if (mode === "maximize" && !(await win.isMaximized())) await win.maximize();
  } finally {
    await win.show();
  }
}

export async function setFullscreen(on: boolean) {
  if (isTauri) await getCurrentWindow().setFullscreen(on);
  else if (on) await document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) await document.exitFullscreen();
}

export async function setWindowTitle(title: string) {
  document.title = title;
  if (isTauri) await getCurrentWindow().setTitle(title);
}

export async function onCloseRequest(handler: () => boolean | Promise<boolean>) {
  if (!isTauri) return;
  const win = getCurrentWindow();
  await win.onCloseRequested(async (e) => { if (await handler()) e.preventDefault(); });
}
export const destroyWindow = () => (isTauri ? getCurrentWindow().destroy() : Promise.resolve());
