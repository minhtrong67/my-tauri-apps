# Changelog

## 1.3.0
- **Changed** M3 audit: Settings uses plain sections instead of cards; segmented buttons show a check mark and morph smoothly, with arrow-key navigation; info dialogs close with a text button
- **Changed** calmer motion for utility UI (menus open at 240 ms, no item stagger, no decorative logo shadow); full reduced-motion support
- **Changed** theme colors: 11 Material presets + custom picker as full-width tiles; "Match device color" is off by default
- **Changed** long lists (font, size, number format) open as compact scrollable menus; menus regrouped (new Format menu)
- **Changed** wider, always-visible scrollbars; slower, smoother motion; icon frames removed from Settings / About
- **Fixed** dark theme: bright cell fills are toned down and text auto-contrasts; light theme: file borders drawn as 1 px, softened
- **Added** dynamic color: the theme follows the device accent color (on by default, switch off to pick a color)
- **Added** language option "System" next to English and Vietnamese; changing language no longer closes Settings
- **Changed** Settings redesigned: balanced color grid, shorter labels, in-place updates; About dialog redesigned and credits Claude Sonnet 5.5
- **Changed** the app now uses the device's system font (bundled fonts removed, installer is ~500 KB smaller)
- **Changed** fewer notifications (no more "Copied", "Opened", …); shorter text, duration scales with length
- **Fixed** "Remember window size" / "Start maximized": the choice is applied by Rust before the window shows, and the window state is saved on every exit path
- **Improved** startup: the xlsx engine loads on demand, the intro animation runs only once the window is visible
- **Removed** landing page, social images, web manifest, Vietnamese README and unused icon/test leftovers

## 1.2.0
- **Added** more file formats: open `.xlsm` / `.xltx` / `.xltm` (macros dropped) and `.json`; export sheet as `.tsv` / `.json`; unsupported types (`.xls`, `.ods`, `.xlsb`) now show a clear message; supported formats are documented in the README, landing page and open dialog
- **Fixed** opening a `.csv` / `.json` / `.xlsm` and pressing Save could overwrite the original file with `.xlsx` data; now Save asks for a new `.xlsx` name and templates open as untitled
- **Changed** new Material 3 Expressive icon set in M3 green: "cookie" tile app icon, installer icon (download badge), uninstaller icon (trash badge), Windows Store tiles, `.ico` / `.icns`, SVG favicon and share image; regenerate with `python scripts/make-icons.py`
- **Changed** landing page: eased smooth scrolling for every in-page link (also with reduced-motion, just shorter), back-to-top button with a scroll-progress ring
- **Added** ~35 functions: SKEW, KURT, PERCENTRANK, TRIMMEAN, FISHER, BINOM.DIST, POISSON.DIST, EXPON.DIST, ERF, SUMX2MY2 / SUMXMY2 / SUMX2PY2, BITAND / BITOR / BITXOR / shifts, ROMAN / ARABIC, BASE / DECIMAL, COT, ACOSH / ASINH / ATANH and more (now 247, all covered by tests)
- **Added** crash recovery: automatic draft every 45 s, restore prompt on next launch
- **Added** single-instance mode, `open-file` hand-over, `.xlsx` / `.csv` / `.tsv` file associations
- **Added** Vite bundling (`npm run dev` / `npm run build` now use Vite + Tauri)
- **Added** Material 3 Expressive layer (spring motion, shape morphing, connected button groups)
- **Added** landing page: theme customiser (presets, custom colour / hex, random, reset), morphing hero shapes, "What's new" section
- **Changed** file I/O uses binary IPC instead of base64; only `.xlsx/.csv/.tsv/.txt` can be read or written
- **Security** strict CSP, sanitised colours read from files (print preview, tab colours), no `innerHTML` for error text
- **Fixed** version fallback, window show timeout (6 s → 3 s), README now lists 4 screenshots

## 1.1.0
- Charts, conditional formatting, data validation, custom sort, format as table, bundled fonts
