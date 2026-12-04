// Operating-system accent colour. Desktop: asked from the Rust side; browser: CSS `AccentColor` when supported.
const tauri = window.__TAURI__;

function cssAccent() {
  try {
    if (!CSS.supports('color', 'AccentColor')) return null;
    const p = document.createElement('span');
    p.style.cssText = 'position:fixed;left:-9px;top:-9px;width:1px;height:1px;color:AccentColor';
    document.body.append(p);
    const m = getComputedStyle(p).color.match(/\d+(\.\d+)?/g);
    p.remove();
    if (!m || m.length < 3) return null;
    return '#' + m.slice(0, 3).map((v) => Math.round(+v).toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}

/** Resolves to '#rrggbb', or null when the system colour is not available. */
export async function systemAccent() {
  try {
    if (tauri && tauri.core) {
      const c = await tauri.core.invoke('system_accent');
      if (/^#[0-9a-f]{6}$/i.test(c || '')) return c.toLowerCase();
    }
  } catch { /* fall through */ }
  return cssAccent();
}
