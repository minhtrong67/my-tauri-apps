# Changelog

## 1.2.0

### Added
- **System accent color**: the theme follows the device accent color; on by default and can be turned off to pick one of 12 colors.
- Language choice is now System, English or Tiếng Việt.
- Global loading bar for long jobs (open, save, print, export).
- New app icon set (app, installer, uninstaller) built on the Material 3 Expressive cookie shape. The uninstaller now has its own icon (via an NSIS hook).

### Changed
- Settings reorganized into Appearance, Reading and General, with shorter, clearer text.
- Redesigned About dialog; AI assistant listed as Claude Sonnet 5.5.
- App now always uses the system font (font picker and bundled fonts removed).
- Window size, position and maximized state are restored by the Rust side before the window is shown.
- Toasts only for results the user cannot see (saved, exported, errors); shorter text and timing, at most two at once.
- Lower memory use: smaller page bitmap cache, freed when a document is closed; no backdrop blur on dialogs.
- Tauri npm packages and Rust crates pinned to the same minor versions to avoid the "version mismatched Tauri packages" error.
- Color settings: one tonal card; changing the accent no longer lags.
- Switched to pnpm; frontend moved to the project root.

### Removed
- Landing page, screenshots, bundled font packages and other unused files.
- Fixed icons inside organic shapes not rendering on the welcome screen.

## 1.1.0

### Added
- **Standard PDF annotations**: highlights, rectangles, pen strokes and text notes are written as real PDF annotations with appearance streams and stay editable after reopening the file. Annotations from other tools are never modified.
- **Annotations list** in the sidebar (jump to the page, delete).
- **Forms**: fill text fields, checkboxes, radio buttons and dropdowns; values are saved into the PDF.
- **Links**: internal links, bookmarks and web / mail links are clickable (opened in the system browser).
- **Typed toasts** (info / success / warning / error) for light and dark themes, stacked, with a countdown bar.
- **Tailwind CSS 4** (utilities only, coexisting with the Material styles).
- Single-instance behaviour: opening another PDF while the app is running opens it in the existing window.
- Landing page: floating navigation, organic shapes, spring motion, new feature cards, absolute SEO / social meta, `robots.txt`, `sitemap.xml`.

### Changed
- Material 3 Expressive pass: spring motion, shape-morphing buttons, connected button groups, inset rounded reading canvas, floating annotation toolbar, morphing loading indicator, organic shape icons.
- Saving is crash-safe (temp file + atomic rename).
- Large documents open immediately; exact page sizes are read in the background.
- App / Viewer subscribe to the store with selectors (less re-rendering).
- Window position is restored only when it is still on a connected monitor.
- Dialogs trap focus and return it on close; menus and segmented controls support arrow keys.
- README now ships four screenshots (`image01`–`image04`).

## 1.0.0
- First release: reading, search, basic annotations, merge / split / organize, images to PDF, themes, fonts, EN / VI.
