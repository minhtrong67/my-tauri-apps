// Fake @tauri-apps/api/event for `npm run dev:mock` (plain browser, no Tauri)
export async function listen(_event: string, _cb: () => void): Promise<() => void> {
  return () => {};
}
