<div align="center">

<img src="src/assets/logo.svg" alt="Fluent File logo" width="112" height="112">

# Fluent File

**A fast, modern file manager for Windows with Microsoft Fluent Design.**<br>
Tabs, dual pane, drag and drop to any app, a command palette and a lot of small details, in a tiny native app.

[English](README.md) · [Tiếng Việt](README.vi.md)

![Tauri](https://img.shields.io/badge/Tauri-2.x-24C8DB?logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Platform](https://img.shields.io/badge/Windows-10%20%7C%2011-0067C0?logo=windows&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

---

## Overview

Fluent File keeps what you use in File Explorer every day (Quick access, drives, tabs, breadcrumbs, details and icon views, copy / cut / paste, Recycle Bin, search) and adds what Explorer is missing: **dual pane, colour tags, a command palette, per-folder icons, batch and random rename, and drag and drop straight into Chrome, Google Drive or any other app**.

It is built with Tauri and the system WebView, so it starts fast, stays smooth with very large folders (virtualised list) and uses little memory.

## Screenshots

| Light | Dark |
| --- | --- |
| ![Light theme](screenshots/image01.png) | ![Dark theme](screenshots/image02.png) |
| ![Icon view and details pane](screenshots/image03.png) | ![Dual pane and settings](screenshots/image04.png) |

## Features

### Browse
- **Tabs, breadcrumbs, folder tree and history**, with a resizable sidebar and a reorderable Quick access list.
- **Dual pane (`F9`)** with drag and drop between the panes.
- **Details, small, medium and large icon views**, grouping, type filters, per-folder view memory, auto-fit columns (drag a column header to reorder the columns, drag its edge to resize), folder sizes.
- Thumbnails that show the **whole picture**, real icons for `.exe` and `.lnk`, and a Space **quick look** for images, video, audio, PDF, Markdown, JSON, CSV / TSV tables, archive contents, fonts, text and code.
- The list **refreshes by itself** when files change.

### Work with files
- Copy, move, rename and delete with progress, cancel and a conflict dialog. Deleting sends items to the Recycle Bin **without asking**, and `Ctrl+Z` brings them back.
- **Drag files out of the window** into other apps (Chrome and Google Drive uploads, Explorer, chat apps). A small card with the icon, name and item count follows the pointer.
- **Archives:** compress to ZIP or RAR, extract here or to a folder. Select several archives and extract them all in one click.
- **Batch rename** with live preview, and **random rename** with built-in and custom patterns.
- **This PC** shows drive capacity as a bar, thin line, ring, gauge, blocks or tiles. **Home** shows the full date with a live clock, and recent files that no longer exist disappear by themselves.
- **Own Recycle Bin view** inside the file list (restore, delete permanently, empty, list / grid, rubber-band selection, context menu) and an option to make Fluent File the **default file manager** (reversible in Settings). With it on, opening a folder from Windows reuses the running window as a new tab.
- **Open with** submenu with real program icons (VS Code, Zed, Cursor, Android Studio, Visual Studio, Notepad++ ... plus programs you add). Uninstalled programs disappear from the menu by themselves.
- Colour **tags**, pinned folders, per-folder icons and colours (3,000+ logos and emoji).

### Find and navigate quickly
- **`Ctrl+K` command palette** for folders, files and commands. It ignores accents (`tai lieu` finds `Tài liệu`), matches several words in any order, searches the whole current folder including hidden items, and looks into sub-folders.
- Filter as you type, recursive search, and **advanced search** with regex, type, size and date filters plus saved searches.

### Make it yours
- Light, dark or system mode, Windows accent colour (or your own), Mica window material (Windows 11) with flyouts, dialogs and menus that follow the WinUI Mica layers, and ten readable fonts including bundled Inter and Roboto (system font by default).
- Solid, outline or thin icons, UI and file-name text size, date and time formats.
- **Language: System, English or Tiếng Việt.**
- An editable **context menu**: colour-coded and grouped (quick actions, open, archives, organise, properties), with your own commands.
- Optional tray mode, global shortcut `Ctrl+Alt+E`, restore tabs, remembered window size and position.
- System tools (Control Panel, Task Manager, Device Manager, Services, Registry Editor, clean temp files) and `Ctrl+Alt+T` to open a terminal in the current folder.

### Keyboard shortcuts

| Action | Shortcut | Action | Shortcut |
| --- | --- | --- | --- |
| Command palette | `Ctrl+K` | Settings | `Ctrl+,` |
| New tab / close tab | `Ctrl+T` / `Ctrl+W` | New window | `Ctrl+N` |
| Address bar | `Ctrl+L` | Search / advanced search | `Ctrl+F` / `Ctrl+Shift+F` |
| New folder | `Ctrl+Shift+N` | Rename | `F2` |
| Copy / cut / paste | `Ctrl+C` / `X` / `V` | Delete / delete permanently | `Del` / `Shift+Del` |
| Undo | `Ctrl+Z` | Copy path | `Ctrl+Shift+C` |
| Back / forward / up | `Alt+←` / `→` / `↑` | Properties | `Alt+Enter` |
| Quick look | `Space` | Details pane | `Alt+P` |
| Dual pane | `F9` | Full screen | `F11` |
| Details / icon view | `Ctrl+1` / `Ctrl+2` | Terminal here | `Ctrl+Alt+T` |

## Installation

1. Download the latest installer from [Releases](https://github.com/minhtrong67/my-tauri-apps/releases).
2. Run `Fluent-File-Setup.exe`. It installs for the current user, no administrator rights needed.
3. If Windows SmartScreen warns about an unsigned app, choose **More info → Run anyway**.

Requires **Windows 10 or 11 (64-bit)** with WebView2 (already included in Windows 11). Window effects look best on Windows 11; where Windows does not support an effect, the window stays solid.

## Development

Prerequisites: [Node.js 20+](https://nodejs.org), [pnpm](https://pnpm.io) (or npm), [Rust](https://rustup.rs) and the [Tauri prerequisites for Windows](https://tauri.app/start/prerequisites/) (WebView2 and MSVC build tools).

```bash
pnpm install        # install dependencies (the Tauri JS API and the Rust crate must share the same minor version, both are pinned to 2.12)
pnpm dev            # run the desktop app with hot reload (tauri dev)
pnpm web:dev        # UI only, in a browser, with an in-memory demo file system
pnpm web:build      # type-check and build the frontend
```

## Build

```bash
pnpm build              # tsc + vite build + tauri build → NSIS installer
pnpm build:portable     # single .exe → download/Fluent-File-Portable.exe
pnpm icons              # regenerate the app, installer and uninstaller icons (Python + Pillow)
pnpm clean              # remove build output, caches, junk files, empty folders and leftovers of older versions
pnpm clean:deep         # the same + node_modules and the Rust target folder
pnpm unused             # report unused files, exports and dependencies (knip)
```

The installer is written to `target/release/bundle/nsis/`. Copy it to `download/Fluent-File-Setup.exe` for the landing page. If a build fails with `ERR_PNPM_IGNORED_BUILDS`, keep the provided `pnpm-workspace.yaml`.

For a smaller, faster-starting executable add this to the **root** `Cargo.toml` (cargo ignores `[profile]` in a member package, and warns about it). It is optional:

```toml
[profile.release]
opt-level = 3
lto = "thin"
codegen-units = 1
panic = "abort"
strip = true
```

## Tech stack

| Layer | Technology |
| --- | --- |
| Shell / backend | [Tauri 2](https://tauri.app) + Rust (`notify`, `image`, `regex`, `trash`, `sysinfo`, `windows`) |
| Drag out | [`tauri-plugin-drag`](https://github.com/crabnebula-dev/drag-rs) |
| UI | React 18 + TypeScript 5, Vite 6 |
| Styling | Tailwind CSS 4 with Fluent colour tokens |
| State | Zustand |
| Icons | [Fluent System Icons](https://github.com/microsoft/fluentui-system-icons), Lucide, [Simple Icons](https://simpleicons.org) |

## Project structure

```
fluent-file/
├─ index.html              landing page
├─ src/                    Vite app (components, store, hooks, lib, i18n)
├─ src-tauri/              Rust backend, capabilities, icons and installer images
├─ tools/                  icon, glyph and preset generators
├─ scripts/                portable build and cleanup helpers
├─ screenshots/            image01.png … image04.png
└─ download/               installers for the landing page
```

## Limitations

- Windows first: Recycle Bin restore, WinRAR / 7-Zip integration, wallpaper and the Explorer context-menu entry are Windows features.
- The installer is unsigned, so SmartScreen warns on first run.

## Credits

Designed and developed by **minhtrong67**, built with **Claude Sonnet 5.5** (Anthropic).
Icons by [Fluent System Icons](https://github.com/microsoft/fluentui-system-icons), [Lucide](https://lucide.dev) and [Simple Icons](https://simpleicons.org).

## License

Released under the [MIT License](LICENSE).
