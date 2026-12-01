<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="112" alt="Fluent JSON logo">

# Fluent JSON

**A fast, offline JSON editor and toolbox for Windows, designed with Microsoft Fluent Design.**

Tree view · JSONPath · Diff · Schema validation · Format converters · Command palette · Five window effects

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Built with Tauri](https://img.shields.io/badge/Built%20with-Tauri%202-FFC131.svg)](https://tauri.app)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6.svg)](#installation)

</div>

---

## Overview

Fluent JSON is a free, open-source desktop app for working with JSON. Open a file or paste some text, then format, repair, explore, query, compare, validate and convert it. Everything runs locally and offline.

The app is built on [Tauri](https://tauri.app) (Rust + the system WebView2), so it stays small and light on memory. The interface follows Windows 11 conventions: navigation pane, tab view, command bar, setting cards, flyouts and content dialogs.

## Features

### Editor
- CodeMirror 6 with syntax highlighting, line numbers, folding, bracket matching, find and replace, undo and redo
- Live error markers with exact line and column; the status bar shows the JSONPath of the cursor (click to copy)
- Multiple tabs, unsaved indicators, drag and drop, recent files, session restore and "Open with" support
- **Format**, **Minify**, **Sort keys**, **Repair** (comments, trailing commas, single quotes, unquoted keys), escape and unescape
- Edits touch only the text that changed, so scroll position, folds and undo history stay intact
- Large numbers keep their exact value when formatting

### Tools
| Tool | What it does |
|---|---|
| **Tree** | Lazy tree with search, copy path or value, inline edit, add and delete, click to select in the editor |
| **Query** | JSONPath with `$`, `..`, `[*]`, slices and filters such as `[?(@.price < 10)]`, plus query history |
| **Compare** | Structural change list and side-by-side line diff, with optional "ignore key order" |
| **Schema** | Validate against JSON Schema draft-07, 2019-09 or 2020-12, or generate a schema from your data |
| **Convert** | JSON to YAML, CSV, XML, TypeScript and JSON Schema, and YAML, CSV and XML back to JSON |
| **Command palette** | `Ctrl+K` opens every action, plus document statistics |

### Personalization
- **Theme:** light, dark or system, with a circular reveal animation
- **Accent color:** follows your system accent automatically (on by default), or pick one of 15 colors or a custom color
- **Window effects:** Mica, Mica Alt, Acrylic, Frosted Glass and Liquid Glass (see below)
- **Fonts:** the UI always uses your system font; choose a code font (Cascadia, JetBrains Mono, Fira Code, Source Code Pro, Roboto Mono, IBM Plex Mono, Consolas or the default) and a text size
- **Languages:** English and Vietnamese, or follow the system language
- **Window:** remember size and position, or always start maximized
- **Animations** can be turned off; `prefers-reduced-motion` is respected

### Window effects

Settings → Appearance → **Window effect**

| Effect | Look and feel | Requires |
|---|---|---|
| **Mica** (default) | Calm, tinted by your wallpaper, flat Fluent layout | Windows 11 |
| **Mica Alt** | Deeper tint with the content lifted above the tab strip | Windows 11 22H2+ |
| **Acrylic** | See-through layers with a grain texture and a bright edge | Windows 10 1809+ / 11 |
| **Frosted Glass** | Milky blur with soft corners and no wallpaper color | Windows 10 / 11 |
| **Liquid Glass** | Floating glossy panels, specular rims and pill-shaped controls | Windows 10 1809+ / 11 |

Effects are applied natively and follow the app theme. If Windows cannot show the chosen effect, the app falls back to solid Fluent surfaces and tells you.

### Keyboard shortcuts

| Action | Shortcut |
|---|---|
| New, open, save, save as, close tab | `Ctrl+N`, `Ctrl+O`, `Ctrl+S`, `Ctrl+Shift+S`, `Ctrl+W` |
| Command palette | `Ctrl+K` |
| Next or previous tab | `Ctrl+Tab`, `Ctrl+Shift+Tab` |
| Format, minify | `Alt+Shift+F`, `Alt+Shift+M` |
| Find and replace | `Ctrl+F` |
| Switch view (Editor, Query, Compare, Convert, Schema) | `Ctrl+1` to `Ctrl+5` |
| Settings | `Ctrl+,` |

## Installation

Download the installer (`Fluent JSON_<version>_x64-setup.exe`), or [build it yourself](#build). It installs per user and needs no administrator rights.

**Requirements:** Windows 10 or 11 and the WebView2 runtime (preinstalled on Windows 11).

## Development

**Prerequisites:** [Node.js](https://nodejs.org) 18+, [pnpm](https://pnpm.io), [Rust](https://rustup.rs) (stable) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/).

```bash
pnpm install         # install dependencies
pnpm dev             # run the desktop app with hot reload
```

```bash
pnpm vite:dev       # frontend only, in a browser (http://localhost:1420, no native effects)
pnpm vite:build     # type-check and build the frontend
python scripts/generate-icons.py   # regenerate every icon (pip install pillow)
```

## Build

```bash
pnpm build
```

The installer is written to `src-tauri/target/release/bundle/nsis/` (or to the workspace `target/` folder when the project is part of a Cargo workspace).

## Tech stack

| Layer | Technology |
|---|---|
| Shell | [Tauri 2](https://tauri.app) (Rust) with the dialog and single-instance plugins |
| UI | TypeScript, [Vite](https://vitejs.dev) and hand-written Fluent CSS (no UI framework) |
| Editor | [CodeMirror 6](https://codemirror.net) |
| Icons | [Lucide](https://lucide.dev) |
| Validation | [Ajv](https://ajv.js.org), loaded on first use |
| Conversion | [js-yaml](https://github.com/nodeca/js-yaml) and custom CSV, XML and type-inference code |

## Project structure

```text
fluent-json/
├── index.html               # app shell
├── public/                  # static assets
├── scripts/
│   └── generate-icons.py    # app, installer and uninstaller icons, NSIS banners
├── src/
│   ├── main.ts              # bootstrap, navigation, toolbar, tabs, status bar, shortcuts
│   ├── docs.ts, editor.ts   # open documents and the CodeMirror wrapper
│   ├── json.ts, jsonpath.ts, convert.ts, diff.ts
│   ├── theme.ts             # accent color, light/dark, window effect sync
│   ├── settings.ts, i18n.ts # preferences and English / Vietnamese strings
│   ├── ui.ts, icons.ts, palette.ts, tooltip.ts
│   ├── tauri.ts             # window, file and effect helpers (time-boxed native calls)
│   ├── views/               # tree, query, compare, convert, schema, settings
│   └── styles/              # tokens and window effects, shell, views, code fonts
└── src-tauri/               # Rust shell, icons and installer configuration
```

## License

Released under the [MIT License](LICENSE).

---

<div align="center">

Made by **[minhtrong67](https://github.com/minhtrong67)** with **Claude Sonnet 5.5** (AI assistant).

</div>
