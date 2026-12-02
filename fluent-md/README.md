<div align="center">

<img src="assets/app-icon.svg" width="112" alt="Fluent MD">

# Fluent MD

**A fast, native-feeling Markdown editor and viewer for Windows.**

Fluent Design interface, live preview, and five window effects: Mica, Mica Alt, Acrylic, Frosted Glass and Liquid Glass.

[![Version](https://img.shields.io/badge/version-1.0.0-0078D4)](package.json)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4)](#install)
[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB)](https://tauri.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-2E7D32)](LICENSE)

</div>

## Overview

Fluent MD pairs a CodeMirror 6 editor with a block-by-block live preview, so long documents stay smooth. The interface follows Microsoft Fluent Design: tabs in the title bar, a command bar, Fluent System Icons and settings made of Fluent cards. It uses the font and accent color of your device, supports English and Vietnamese, and works fully offline. Your files never leave your computer.

## Features

**Write**
- Edit, Split and Preview layouts with synchronized scrolling and a draggable divider.
- Formatting toolbar and shortcuts for headings, emphasis, code, links, images, lists, task lists, quotes, tables and rules.
- Paste or drop an image: it is saved to an `assets` folder next to your file and linked for you.
- Templates (README, API reference, changelog, meeting notes), shields.io badges and a generated table of contents.
- Find and replace with case, regular expression and match counter.
- Command palette (`Ctrl+Shift+P`) and a full shortcut list (`F1`).

**Read**
- GitHub-style rendering: tables, task lists, front matter, alerts (`> [!NOTE]`) and highlighted code with a copy button.
- Tick a task in the preview and the Markdown source updates.
- Outline that follows your position, local images and links between `.md` files.
- Export to standalone HTML or print to PDF.

**Work safely**
- Tabs you can reorder, with Close others, Close all, Copy path and Show in folder.
- Autosave, session restore, atomic saves and a prompt when a file changes on disk.
- `.md` file association, drag and drop, and a single running instance.
- LF or CRLF detection, and a warning for files that are not valid UTF-8.
- Focus mode (`F11`).

## Personalization

Open **Settings** with `Ctrl+,`.

| Setting | Options |
| --- | --- |
| Theme | System, Light, Dark |
| Accent color | **Auto** (follows your system accent, on by default), or 12 presets and any custom hex color |
| Window effect | Mica, Mica Alt, Acrylic, Frosted Glass, Liquid Glass |
| Text | Size (small, medium, large) and zoom (60 to 220%) |
| Language | English, Tiếng Việt, System |
| Window on launch | Remember the last size, or always open maximized |
| Files and editor | Default folder, autosave, restore session, word wrap, line numbers, synchronized scrolling, spell check |

The app always uses your system font (Segoe UI Variable on Windows 11).

### Window effects

The window is transparent and Windows paints the backdrop; the interface then restyles itself to match, so each effect has its own character.

| Effect | Look | Requires |
| --- | --- | --- |
| **Mica** (default) | Flat and calm, tinted by your wallpaper | Windows 11 |
| **Mica Alt** | Stronger tint, raised content layer with rounded top corners | Windows 11 22H2+ |
| **Acrylic** | See-through, blurred backdrop, bright hairline edges, fine grain | Windows 10 or 11 |
| **Frosted Glass** | Milky haze with soft floating panels | Windows 10 or 11 |
| **Liquid Glass** | Clear glossy glass, rim light, capsule controls, springy presses | Windows 10 or 11 |

If an effect is not available, the app falls back to the closest one (Mica, then solid colors), and Settings tells you which is active. Acrylic, Frosted Glass and Liquid Glass use the Windows acrylic backdrop, which can feel less smooth while dragging or resizing the window on some systems. Mica and Mica Alt do not have this limitation.

## Install

Fluent MD is distributed as source. Build the installer (`Fluent MD_1.0.0_x64-setup.exe`) by following [Build](#build). It installs for the current user and does not need administrator rights.

Requires 64-bit Windows 10 or 11 with Microsoft Edge WebView2 (included with current Windows).

## Development

Requirements: [Node.js](https://nodejs.org) 20+, [pnpm](https://pnpm.io), [Rust](https://rustup.rs) (stable) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/).

```bash
pnpm install     # install dependencies
pnpm dev         # run the desktop app with hot reload
pnpm web:dev     # run the UI alone in a browser (no window effects)
```

## Build

```bash
pnpm build       # type-check, bundle the UI and create the installer
```

The installer is written to `target/release/bundle/nsis/` in the Cargo workspace root (or `src-tauri/target/release/bundle/nsis/` when the project is built on its own).

| Command | Purpose |
| --- | --- |
| `pnpm web:build` | Type-check and build the UI into `dist/` |
| `node tools/icons/make-icons.mjs` | Regenerate the app icon, uninstall icon and installer images (needs `sharp` and Python Pillow) |

### Icons

All icons are generated from `assets/app-icon.svg` and `assets/uninstall-icon.svg`. `icon.ico` and `uninstall.ico` contain 16, 20, 24, 32, 40, 48, 64, 96, 128 and 256 px images (small sizes use a simplified mark), covering the taskbar, title bar, file lists and large icon views at every display scale. The installer uses a 164×314 sidebar and a 150×57 header image.

## Tech stack

| Area | Technology |
| --- | --- |
| Shell | [Tauri 2](https://tauri.app) (Rust) |
| UI | React 19, TypeScript, Vite, Tailwind CSS 4, Zustand |
| Editor | CodeMirror 6 |
| Markdown | marked, DOMPurify, highlight.js |
| Design | Microsoft Fluent 2 tokens, [Fluent System Icons](https://github.com/microsoft/fluentui-system-icons) |

## Project structure

```text
fluent-md/
├── app/                 Desktop UI (Vite root)
│   └── src/
│       ├── components/  Title bar and tabs, workspace, settings, dialogs, base widgets
│       ├── lib/         Controller, editor, markdown, theme, appearance, i18n, settings, Tauri bridge
│       └── styles/      app.css (Fluent tokens and window effects), markdown.css
├── src-tauri/           Rust backend, Tauri config, capabilities, icons
├── assets/              Icon sources (SVG)
├── tools/icons/         Icon generator
└── package.json
```

## Credits

Designed and developed by **minhtrong67**, with **Claude Sonnet 5.5** (Anthropic) as AI assistant.

## License

Released under the [MIT License](LICENSE). Project home: <https://github.com/minhtrong67/my-tauri-apps>
