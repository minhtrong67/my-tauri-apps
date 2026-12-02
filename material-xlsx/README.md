<div align="center">

<img src="src-tauri/icons/128x128@2x.png" alt="Material Xlsx" width="112" height="112">

# Material Xlsx

**A fast, offline spreadsheet editor for `.xlsx` files — designed in Material 3 Expressive.**

[![License: MIT](https://img.shields.io/badge/license-MIT-1B6B3A.svg)](LICENSE)
![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-1B6B3A)
![Built with Tauri 2](https://img.shields.io/badge/built%20with-Tauri%202-1B6B3A)

</div>

## Overview

Material Xlsx is a lightweight desktop spreadsheet app. It opens and saves Excel workbooks, calculates 200+ functions and
keeps everything on your device — no account, no cloud, no telemetry. The interface follows Material 3 Expressive: spring
motion, morphing shapes, dynamic color and full light / dark support.

## Features

**Spreadsheet**
- Multiple sheets — add, rename, duplicate, reorder, color and delete tabs
- 200+ functions: math, statistics, financial, logic, text, date/time and lookup (`XLOOKUP`, `SUMIFS`, `IFS`, `PMT`, `IRR`, …) with auto-complete
- Rich formatting: fonts, colors, borders, alignment, wrap, merge, number formats (including custom codes), format painter, cell styles, format as table
- Sort (multi-level), filter, freeze panes, hide / unhide, AutoFit, fill handle with series, paste special, remove duplicates, text to columns
- Conditional formatting (rules, color scales, data bars), data validation, hyperlinks and notes
- Charts: column, bar, line, area, pie, doughnut and scatter
- Unlimited undo / redo, find & replace across sheets, status-bar statistics, zoom 50–200 %, print
- Virtualized grid — 100,000+ rows stay smooth

**Desktop experience**
- **Dynamic color** — follows your device accent color by default, or pick any theme color
- Light / dark / system appearance, English / Vietnamese / system language, system UI font
- Remembers the window size and position, or always starts maximized (Settings → Window)
- Crash recovery (automatic backup every 45 s), single-instance window, drag & drop, "Open with" and file associations
- Short, unobtrusive notifications — only for results you can't already see

## Supported file formats

| | Format | Notes |
|---|---|---|
| **Open** | `.xlsx` | Values, formulas, styles, merges, conditional formats, validation, notes, hyperlinks |
| | `.xlsm`, `.xltx`, `.xltm` | Opened as normal workbooks; macros are dropped on save, templates open as a new document |
| | `.csv`, `.tsv`, `.txt` | Delimiter detected automatically, UTF-8 |
| | `.json` | Array of objects, array of arrays, or `{ "data": [...] }` |
| **Save / export** | `.xlsx` | *Save* and *Save as* always write `.xlsx` |
| | `.csv`, `.tsv`, `.json` | *Export sheet as…* writes the active sheet |
| | PDF | *Print* → "Save as PDF" |

Opening anything other than a real `.xlsx` never overwrites the original: **Save** asks for a new `.xlsx` name.

## Install

Download the installer for your platform from the [Releases](https://github.com/minhtrong67/material-xlsx/releases) page,
or build it yourself (below).

## Development

Requirements: [Node.js](https://nodejs.org) 18+, [pnpm](https://pnpm.io) 9+, [Rust](https://rustup.rs) (stable) and the
[Tauri 2 prerequisites](https://tauri.app/start/prerequisites/) for your OS.

```bash
pnpm install
pnpm dev           # run the desktop app with hot reload
pnpm build         # production bundle + installer (target/release/bundle)
pnpm web:dev       # UI only, in the browser (file access falls back to the browser)
```

Regenerate the icon set (app, installer, uninstaller, Windows tiles) after changing the design:

```bash
pip install pillow numpy
python scripts/make-icons.py
```

## Project structure

```
src/                 UI (vanilla ES modules, bundled by Vite)
  js/app.js          application controller: menus, toolbar, dialogs, settings, files
  js/grid.js         virtualized canvas grid, selection, editing
  js/model.js        workbook model, undo / redo
  js/formula.js      parser + evaluator   (functions-ext.js adds more functions)
  js/io.js           .xlsx / CSV / JSON import and export
  js/theme.js        Material 3 color roles, device accent color
  js/tauri.js        thin wrapper around the Tauri API (browser fallbacks)
  public/vendor/     ExcelJS and Material Color Utilities
src-tauri/           Rust backend: file access, clipboard, drafts, window state
scripts/             icon generator
```

## Keyboard shortcuts

| Shortcut | Action | Shortcut | Action |
|---|---|---|---|
| `Ctrl+N / O / S` | New / Open / Save | `Ctrl+Shift+S` | Save as |
| `Ctrl+Z / Y` | Undo / Redo | `Ctrl+C / X / V` | Copy / Cut / Paste |
| `Ctrl+B / I / U` | Bold / Italic / Underline | `Ctrl+F / H` | Find / Replace |
| `Ctrl+D / R` | Fill down / right | `Ctrl+Arrows` | Jump to data edge |
| `F2` | Edit cell | `Alt+Enter` | New line in cell |
| `Alt+=` | AutoSum | `Ctrl+= / − / 0` | Zoom in / out / reset |
| `F11` | Full screen | `Ctrl+,` | Settings |
| `Ctrl+K` | Hyperlink | `Ctrl+Alt+V` | Paste special |

Press `F1` in the app for the full list.

## Known limitations

Images, pivot tables, sparklines and dynamic-array spills (`FILTER`, `SORT`, `UNIQUE`) are not supported yet.
Dynamic color relies on the web engine exposing the system accent color; otherwise the selected theme color is used.

## License

Released under the [MIT License](LICENSE) © 2026 minhtrong67.

<div align="center">

Created by **minhtrong67** with **Claude Sonnet 5.5**

</div>
