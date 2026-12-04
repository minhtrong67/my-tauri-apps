<div align="center">

<img src="public/icon.svg" width="120" alt="Material PDF logo" />

# Material PDF

**A fast, private PDF reader and editor with a Material Design 3 Expressive interface.**

[![License: MIT](https://img.shields.io/badge/License-MIT-red.svg)](LICENSE)
![Tauri 2](https://img.shields.io/badge/Tauri-2-24C8DB)
![React 18](https://img.shields.io/badge/React-18-61DAFB)
![Platforms](https://img.shields.io/badge/Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-lightgrey)

</div>

Material PDF reads, annotates and reorganizes PDF files entirely offline. Nothing is uploaded and there is no account or telemetry. The interface follows Material 3 Expressive, with dynamic color, spring motion and shape-morphing controls.

## Features

**Read**
- Multiple tabs, continuous or single-page layout, fit width / fit page / custom zoom
- Thumbnails, outline, full-text search with highlighted matches
- Night mode, presentation mode (F5), print
- Opens password-protected files

**Annotate and fill**
- Highlight, pen, rectangle, text notes (full Unicode) and eraser, with undo / redo
- Saved as standard PDF annotations, so other readers show them too and they stay editable
- Fill forms (text, checkboxes, radio buttons, dropdowns); links and bookmarks are clickable

**Edit**
- Merge, split and extract pages, reorder / rotate / delete pages
- Images to PDF, export pages as PNG, edit document properties

**Personalize**
- Light, dark or system theme with 12 theme colors, or **system accent color** (on by default)
- English, Vietnamese or system language; uses your system font
- Window: remember size and position, or always open maximized

**Built to be quick**
- Starts hidden and shows once the window is restored, so there is no flicker or jump
- Page bitmaps are cached with a hard memory cap and freed when a file is closed
- Drag and drop, recent files, "Open with" support (a second launch opens in the running window), crash-safe saving

## Keyboard shortcuts

| Action | Shortcut |
|---|---|
| Open / Save / Print | `Ctrl+O` / `Ctrl+S` / `Ctrl+P` |
| Search | `Ctrl+F` |
| Close tab | `Ctrl+W` |
| Zoom in / out / fit width | `Ctrl +` / `Ctrl -` / `Ctrl 0` |
| Presentation | `F5` |

## Getting started

Requirements: [Node.js](https://nodejs.org) 20+, [pnpm](https://pnpm.io) 10+, [Rust](https://rustup.rs) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS.

```bash
pnpm install
pnpm dev          # desktop app with hot reload
```

## Build

```bash
pnpm build        # creates the installer (NSIS on Windows)
```

The installer is written to `target/release/bundle/` of the Cargo workspace. In a standalone checkout it is `src-tauri/target/release/bundle/`.

## Scripts

| Script | Description |
|---|---|
| `pnpm dev` | Run the desktop app in development |
| `pnpm build` | Build the production installer |
| `pnpm web:dev` | Run only the web UI at `localhost:1420` |
| `pnpm web:build` | Type-check and build the web UI |
| `pnpm icons` | Regenerate app icons from `public/icon.svg` |

## Project structure

```
material-pdf/
├── public/            # app icon, pdf.js cmaps and fonts (copied on install)
├── scripts/           # postinstall: copies pdf.js assets
├── src/
│   ├── components/    # Toolbar, Viewer, Sidebar, Dialogs, Toasts, ...
│   └── lib/           # store, i18n, theme, PDF engine, annotations, native bridge, window
└── src-tauri/         # Rust backend, Tauri config, capabilities, icons
```

## Tech stack

Tauri 2 (Rust) · React 18 + TypeScript · Vite · Tailwind CSS 4 · pdf.js · pdf-lib · Zustand · Lucide · Material Color Utilities

## Notes

- The Cargo workspace root (`../Cargo.toml`) holds the shared release profile. If you build this project on its own, copy the `[profile.*]` sections into `src-tauri/Cargo.toml`.
- Window size, position and maximized state are stored by the Rust side (`tauri-plugin-window-state`).

## License

[MIT](LICENSE)
