<div align="center">

<img src="brand/logo-512.png" width="112" alt="Fluent CSV logo" />

# Fluent CSV

**A fast CSV editor for Windows, designed with Microsoft Fluent Design.**

[![Tauri 2](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://tauri.app)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](#license)

</div>

| | |
|---|---|
| ![Welcome](screenshots/image01.png) | ![Grid](screenshots/image02.png) |
| ![Settings](screenshots/image03.png) | ![Dark](screenshots/image04.png) |

## Highlights

- **Spreadsheet-style editing**: virtualized grid, multi-cell selection, formula bar, fill, Excel copy/paste, undo/redo.
- **Many formats**: open CSV, TSV, TXT, XLSX, XLS, XLSM, ODS; export to CSV, TSV, JSON, Excel, Markdown, HTML.
- **Data tools**: sort, quick and advanced filters, find & replace (regex), column statistics, remove duplicates.
- **Workflow**: tabs, drag & drop, row details pane, table / card / list views, command palette (`Ctrl+Shift+P`), crash recovery.
- **Light on resources**: system fonts only, virtual rendering, capped undo memory, drafts saved only when you pause typing.
- **Languages**: English, Vietnamese, or follow the system.

## Fluent Design

- Windows 11 title bar with tabs, WinUI-style controls, flyouts, dialogs and compact InfoBar toasts.
- Light, dark or system theme. The accent color can **follow Windows automatically**, use a preset, or any custom color.
- Uses your system font (Segoe UI Variable on Windows 11).

### Window effects

Settings → Appearance → Window effect. Each effect has its own look:

| Effect | Look | Needs |
|---|---|---|
| **Mica** | Calm and soft, tinted by the wallpaper (default) | Windows 11 |
| **Mica Alt** | Deeper tint with a darker title bar | Windows 11 22H2+ |
| **Acrylic** | Blurred glass with a fine grain | Windows 10 1903+ |
| **Frosted Glass** | Bright, milky frost with soft white edges | Windows 10 / 11 |
| **Liquid Glass** | Clear, floating glass panels with glowing edges | Windows 10 / 11 |

Unsupported systems fall back to a solid background. Acrylic and blur effects can feel laggy while resizing: this is a Windows limitation.

### Window behavior

Settings → Window: **remember size and position**, or **always open maximized**. The start mode is applied by the Rust side before the window is shown, so there is no flicker. A window restored off-screen (unplugged monitor) is moved back automatically.

## Getting started

Requirements: Node.js 20+, [pnpm](https://pnpm.io), Rust and the [Tauri prerequisites for Windows](https://tauri.app/start/prerequisites/).

```bash
pnpm install
pnpm dev        # desktop app with hot reload
pnpm build      # Windows installer (NSIS)
pnpm web:dev    # UI only, in the browser (window effects are simulated)
```

The installer is written to `target/release/bundle/nsis/` (shared Cargo workspace target folder).

## Project structure

```
src/            React UI: components, and lib (store, theme, csv, io, ops ...)
src-tauri/      Rust side: file IO, accent color, window mode, single instance, installer config
public/         Favicon, logo, Excel reader
brand/          Logo sources (SVG) and exports
screenshots/    README images
```

## App icon

`brand/logo.svg` is the source. A simplified `logo-small.svg` is used for 16–32 px so the icon stays sharp. `src-tauri/icons/` holds the full set: multi-size `icon.ico` (16–256 px, used by the app, installer and uninstaller), `icon.icns`, PNG and Windows tile sizes, and the installer banners.

## Author

| | |
|---|---|
| Author | [minhtrong67](https://github.com/minhtrong67) |
| AI assistant | Claude Sonnet 5.5 (Anthropic) |
| Source code | [github.com/minhtrong67/my-tauri-apps](https://github.com/minhtrong67/my-tauri-apps) |

## License

MIT, open source.
