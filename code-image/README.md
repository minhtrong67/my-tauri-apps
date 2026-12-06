<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="112" alt="Code Image logo" />

# Code Image

**Turn your code into beautiful, shareable images.**

A fast, private desktop app for Windows. Paste code, pick a theme, export a crisp image.

![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

## Screenshots

| | |
|---|---|
| ![Main window](screenshots/image01.png) | ![Dark mode with focus lines](screenshots/image02.png) |
| ![Settings](screenshots/image03.png) | ![Narrow window](screenshots/image04.png) |

## Features

**Images**
- 14 code themes with live mini-previews (Dracula, Tokyo Night, Nord, Catppuccin, GitHub, Monokai, Gruvbox and more)
- Gradient, solid or transparent backgrounds, with 12 gradient presets
- Social-ready ratios (16:9, 4:3, 1:1, 4:5, 9:16 and more) with automatic fit
- JetBrains Mono with optional ligatures, adjustable size, padding, corner radius and shadow
- macOS or Windows window frame, file name, line numbers and watermark
- Line highlighting, focus mode and diff coloring
- Quick presets for X, LinkedIn, Instagram and README, plus your own

**Editor**
- Syntax highlighting for 35+ languages with automatic detection
- Format on paste and a Format button, powered by Prettier
- Auto-indent, `Tab` / `Shift+Tab`, line and column status
- Open a file with `Ctrl+O` or drag and drop it in

**Export**
- PNG, JPG or SVG at 1× to 4×
- Save to a folder or copy straight to the clipboard

**Desktop experience**
- Mica backdrop on Windows 11
- Light, dark or system theme; the accent color can follow your Windows accent automatically
- English and Vietnamese, or follow the system language
- Remembers the window size, or always opens maximized
- Warns before closing with an unexported image

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+S` | Save image |
| `Ctrl+Shift+C` | Copy image |
| `Ctrl+O` | Open file |
| `Ctrl+B` / `Ctrl+Alt+B` | Toggle editor / style panel |
| `Ctrl+,` | Settings |
| `Shift+Alt+F` | Format code |

## Development

Requirements: [Node.js](https://nodejs.org) 18+, [pnpm](https://pnpm.io), [Rust](https://rustup.rs) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/).

```bash
pnpm install
pnpm dev          # run the desktop app
pnpm build        # build the Windows installer
pnpm web:dev      # UI only, in the browser
```

The installer is written to `target/release/bundle/nsis/` in the Cargo workspace root.

> This project is a member of a shared Cargo workspace, so all apps reuse one `target` folder.

## Project structure

```
code-image/
├── src/                  # React + TypeScript UI (Vite root)
│   ├── components/       # AppBar, EditorPanel, StylePanel, Preview, SettingsDialog, ...
│   └── lib/              # store, i18n, material, tauri, highlight, export, ...
├── src-tauri/            # Rust shell, capabilities, icons, installer config
├── screenshots/
└── LICENSE
```

## Tech stack

Tauri 2 · React 18 · TypeScript · Vite · Tailwind CSS · Zustand · highlight.js · html-to-image · Prettier · Lucide

## License

Released under the [MIT License](LICENSE).

---

<div align="center">

Created by **[minhtrong67](https://github.com/minhtrong67)** with **Claude Sonnet 5.5**
Source: [github.com/minhtrong67/my-tauri-apps](https://github.com/minhtrong67/my-tauri-apps)

</div>
