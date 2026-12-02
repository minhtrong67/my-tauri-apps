import { load, save } from "./storage";
import { getSystemAccent } from "./tauri";

const KEY = "mtb.systemAccent";

/** The last accent color read from the device, so the very first frame already uses it (no color flash). */
export const cachedSystemAccent = (): string | null => load<string | null>(KEY, null);

export const rememberSystemAccent = (hex: string): void => save(KEY, hex);

/** Reads the device accent before the first render (the window is still hidden). Never waits longer than `timeoutMs`. */
export async function primeSystemAccent(timeoutMs = 400): Promise<void> {
  const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs));
  const hex = await Promise.race([getSystemAccent(), timeout]);
  if (hex) rememberSystemAccent(hex);
}
