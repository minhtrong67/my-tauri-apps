<div align="center">

<img src="icon-512.png" alt="Fluent Photos" width="120" />

# Fluent Photos

**A fast, modern photo viewer and editor for Windows, built with Microsoft Fluent Design.**

Tauri 2 · React 18 · TypeScript · Tailwind CSS 4 · Rust

</div>

<p align="center">
  <img src="screenshots/image01.png" alt="Library" width="49%" />
  <img src="screenshots/image02.png" alt="Viewer" width="49%" />
</p>
<p align="center">
  <img src="screenshots/image03.png" alt="Editor" width="49%" />
  <img src="screenshots/image04.png" alt="Settings" width="49%" />
</p>

## Highlights

- **Fluent Design.** Windows 11 look and feel with a system font, Lucide icons and your Windows accent color.
- **Window effects.** Mica, Mica Alt, Acrylic, Acrylic Alt, Frosted glass, Liquid glass, or solid colors. Each has its own style.
- **A viewer that stays out of the way.** No toolbar, button or panel is ever drawn on top of a picture. Full screen hides every control.
- **Built for large libraries.** Virtualized grid, cached thumbnails and recursive folder scanning stay smooth with thousands of pictures.
- **Light on resources.** Only the picture on screen is kept in memory; heavy screens load on demand.
- **Local and private.** Everything stays on your PC. No account, no cloud, no tracking.
- **English and Vietnamese.** Follows your system language, or choose one.

## Features

**Library**
- Scans a folder and all of its sub folders (default: your Pictures folder, or any folder you choose).
- Group by day, sort, filter by folder or format, and search by name.
- A timeline scroll bar with month and year markers: drag it to jump through thousands of pictures.
- Favorites, albums, duplicate finder, batch rename, copy or move to a folder, and move to the Recycle Bin with undo.
- Drag and drop pictures or folders, or open them from Explorer.

**Viewer**
- Smooth zoom and pan, fit or 100%, rotate, full screen and slideshow (fade, slide or zoom).
- Details panel with EXIF data, histogram and map link. Optional picture strip.
- Copy the image, copy its path, set as wallpaper, show in Explorer.

**Editor**
- Crop with aspect ratios, rotate, flip and straighten.
- Brightness, contrast, saturation, warmth, tint, highlights, shadows, sharpness, vignette and more, with auto enhance and presets.
- Filters, drawing, shapes, text, stickers and blur.
- Undo and redo, before/after compare, save, save as, and export with quality control. EXIF data is kept when saving JPEGs.

**Formats:** JPG, PNG, GIF, WebP, BMP, ICO, AVIF and SVG.

## Settings

| Section | Options |
|---|---|
| Appearance | Theme, window effect, accent color (automatic, preset or custom), text size, language, reduce motion |
| Sidebar | Drag its edge to resize (double-click to reset) |
| Window | Remember size and position, or always open maximized |
| Library | Library folder, scan on startup |
| Viewer | JPEG quality, keep EXIF data, confirm before deleting |

**Window effects:** Mica and Mica Alt need Windows 11. Acrylic works on Windows 10 and 11 and can slow down resizing on some PCs. Frosted glass and Liquid glass are drawn by the app on top of Acrylic. If an effect is not supported, the app falls back to solid colors.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `←` `→` | Previous / next picture |
| `+` `-` `Ctrl + Wheel` | Zoom |
| `0` `1` | Fit / actual size |
| `F` | Full screen |
| `I` | Details |
| `H` | Favorite |
| `S` | Slideshow |
| `R` `Shift+R` | Rotate right / left |
| `E` | Edit |
| `Ctrl+C` | Copy image |
| `Del` | Delete |
| `Ctrl+A` | Select all |
| `Ctrl+Z` `Ctrl+Y` | Undo / redo |
| `Ctrl+S` | Save |
| `Ctrl+F` | Search |
| `Ctrl+O` | Open folder |
| `F5` | Refresh |
| `Ctrl+,` | Settings |
| `Esc` | Back / close |

## Getting started

### Requirements

- Windows 10 (1809 or later) or Windows 11 with the [WebView2 runtime](https://developer.microsoft.com/microsoft-edge/webview2/) (included in Windows 11)
- [Node.js](https://nodejs.org) 20 or later and [pnpm](https://pnpm.io)
- [Rust](https://www.rust-lang.org/tools/install) (stable) with the MSVC build tools, see the [Tauri prerequisites](https://tauri.app/start/prerequisites/)

### Run

```bash
pnpm install
pnpm dev        # run the app (Tauri + Vite) with hot reload
```

### Build the installer

```bash
pnpm build
```

The NSIS installer is written to `target/release/bundle/nsis/` (or `src-tauri/target/release/bundle/nsis/` when the project is built on its own).

### Other commands

| Command | Description |
|---|---|
| `pnpm web` | Run only the interface in a browser |
| `pnpm typecheck` | Type-check the TypeScript code |
| `cargo test` (in `src-tauri`) | Run the Rust unit tests |

## Project structure

```
fluent-photos/
├── src/                  Interface (React + Vite)
│   ├── components/       Buttons, menus, dialogs, toasts, select
│   ├── features/         Gallery, Viewer, Editor, Settings, Dialogs
│   ├── lib/              State, translations, theme and window effects, actions, editor engine
│   └── public/           App icon
├── src-tauri/            Desktop app (Rust)
│   ├── src/lib.rs        Commands: scanning, thumbnails, EXIF, saving, Recycle Bin, window handling
│   ├── src/winstate.rs   Window size and position memory (unit tested)
│   ├── icons/            App icons (ICO 16-256 px, PNG)
│   └── installer/        Installer and uninstaller icons and images
└── screenshots/
```

## Tech stack

| Area | Technology |
|---|---|
| Shell | [Tauri 2](https://tauri.app) (Rust, WebView2) |
| Interface | React 18, TypeScript, Vite 6, Tailwind CSS 4 |
| Icons | [Lucide](https://lucide.dev) |
| Imaging | Canvas (editor), `image` and `kamadak-exif` crates (Rust) |

## Credits

Created by **minhtrong67**. Built with the help of Claude Sonnet 5.5.

## License

Released under the [MIT License](LICENSE).
