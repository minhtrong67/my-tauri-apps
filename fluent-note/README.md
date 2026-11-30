<div align="center">

<img src="src-tauri/icons/icon.png" width="112" alt="Fluent Note logo">

# Fluent Note

**A fast, tabbed notepad for Windows, designed with Microsoft Fluent.**

[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4?logo=windows&logoColor=white)](#install)
[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://tauri.app)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

English · [Tiếng Việt](README.vi.md)

<img src="screenshots/editor-light.png" width="860" alt="Fluent Note with the Mica material">

</div>

## Highlights

- **Looks native on Windows 11** – Fluent 2 controls, Segoe UI Variable, Fluent icons, smooth motion.
- **Five window materials** – Mica, Mica Alt, Acrylic, Frosted Glass and Liquid Glass.
- **Built for writing** – tabs, find & replace (regex), line numbers, word wrap, focus mode, zoom.
- **Safe by default** – autosave, unsaved text restored after a restart, detects changes made by other programs.
- **Your language, your colors** – English and Vietnamese (or follow the system), 11 accent colors, or match Windows automatically.
- **Light on resources** – a small native Rust core; the interface only animates `opacity` and `transform`.

## Screenshots

| Light | Dark |
| :---: | :---: |
| <img src="screenshots/editor-light.png" alt="Light theme"> | <img src="screenshots/editor-dark.png" alt="Dark theme with Liquid Glass"> |
| **Settings** | **Side tabs (resizable)** |
| <img src="screenshots/settings.png" alt="Settings"> | <img src="screenshots/side-tabs.png" alt="Side tab layout"> |

<details>
<summary><b>Window effects</b></summary>

<img src="screenshots/window-effects.png" alt="The five window effects">

*Rendered over a sample wallpaper to show how each material lets the desktop through.*

| Effect | Look |
| --- | --- |
| **Mica** (default) | Solid content on a soft, wallpaper-tinted material. |
| **Mica Alt** | Mica with a darker, calmer title area. |
| **Acrylic** | Translucent, blurred surfaces. |
| **Frosted Glass** | Pale, hazy glass with white frost on the edges. |
| **Liquid Glass** | Clear glass, glossy edges, deeply rounded corners. |

Mica and Mica Alt need Windows 11. Other systems use a solid background.

</details>

## Features

| | |
| --- | --- |
| **Tabs** | Top or side layout (the side bar can be resized), drag to reorder, pin tabs, right-click menu. |
| **Editing** | Find & replace with regex, go to line, duplicate/delete line, insert time & date, spell check. |
| **Files** | Encoding detection (UTF-8, UTF-16, Windows code pages), CRLF/LF, drag & drop, recent files. |
| **Sessions** | Open tabs and unsaved drafts are saved to a file and restored on launch. |
| **Window** | Remembers size and position, or always opens maximized. Integrated or standard title bar. |
| **Settings** | Searchable, with export and import. Press `Ctrl+,`. |
| **Command palette** | Every command in one place: `Ctrl+Shift+P`. |

## Keyboard shortcuts

| Action | Shortcut | Action | Shortcut |
| --- | --- | --- | --- |
| New tab | `Ctrl+N` | Find / Replace | `Ctrl+F` / `Ctrl+H` |
| Open | `Ctrl+O` | Find next / previous | `F3` / `Shift+F3` |
| Save / Save as | `Ctrl+S` / `Ctrl+Shift+S` | Go to line | `Ctrl+G` |
| Close tab | `Ctrl+W` | Duplicate / delete line | `Ctrl+Shift+D` / `Ctrl+Shift+K` |
| Next / previous tab | `Ctrl+Tab` / `Ctrl+Shift+Tab` | Word wrap | `Alt+Z` |
| Command palette | `Ctrl+Shift+P` | Zoom in / out / reset | `Ctrl++` / `Ctrl+-` / `Ctrl+0` |
| Settings | `Ctrl+,` | Focus mode / Full screen | `Ctrl+Shift+Enter` / `F11` |

Press `Alt` to open the menu bar, then use the arrow keys.

## Install

1. [Build the installer](#build) (or use the one from your releases page).
2. Run **Fluent Note_x.y.z_x64-setup.exe**.

Requires Windows 10 or 11 (64-bit) and the WebView2 runtime, which Windows 11 already includes.

## Build

Requirements: [Node.js 20+](https://nodejs.org), [pnpm](https://pnpm.io), [Rust](https://rustup.rs) and the
[Tauri prerequisites for Windows](https://tauri.app/start/prerequisites/).

```bash
pnpm install        # install dependencies
pnpm dev            # run the desktop app with hot reload
pnpm build          # create the installer in src-tauri/target/release/bundle
```

Other scripts: `pnpm web:dev` (UI only, in a browser) and `pnpm icons` (regenerate every icon, needs Python + Pillow).

## Project structure

```text
fluent-note
├─ app/                    React frontend
│  └─ src/
│     ├─ components/       Editor, tabs, settings, dialogs, UI primitives
│     ├─ lib/              Theme, window effects, commands, i18n, session
│     └─ store/            Settings, documents and UI state (Zustand)
├─ src-tauri/              Rust core: files, encodings, window effects, session
│  └─ icons/               App, installer and uninstaller icons (.ico, .icns, .png)
├─ tools/generate_icons.py Draws the whole icon family from code
└─ screenshots/
```

## Good to know

- **Where data lives** – settings are kept by the web view; open tabs and drafts are saved to `session.json` in the app data folder.
- **Acrylic can feel heavy** while dragging the window on some Windows builds. Use Mica if you notice it.
- **Very large files** – line numbers turn off above a few million characters to keep typing instant.

## Tech stack

[Tauri 2](https://tauri.app) (Rust) · [React 18](https://react.dev) · TypeScript · [Vite](https://vite.dev) ·
[Tailwind CSS 4](https://tailwindcss.com) · [Zustand](https://zustand-demo.pmnd.rs) ·
[Fluent System Icons](https://github.com/microsoft/fluentui-system-icons) ·
fonts: Google Sans Flex, Roboto Flex, Roboto, Inter, Be Vietnam Pro, Open Sans, Noto Sans, Source Sans 3, Lora, JetBrains Mono (bundled, work offline).

## Credits

Created by [**minhtrong67**](https://github.com/minhtrong67) with the help of AI (Claude Sonnet 5.5).
Source code: [minhtrong67/my-tauri-apps](https://github.com/minhtrong67/my-tauri-apps).

## License

[MIT](LICENSE) © 2026 minhtrong67
