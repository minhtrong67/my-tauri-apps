<div align="center">

<img src="design/logo.svg" width="96" alt="Material Docx logo" />

# Material Docx

**A fast, Word-style word processor with Material Design 3 Expressive and real `.docx` support.**

[![Version](https://img.shields.io/badge/version-2.4.0-185ABD)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Built with Tauri](https://img.shields.io/badge/built%20with-Tauri%202-24C8DB)](https://tauri.app)

</div>

## Features

- **Word-style ribbon** with paginated print layout, rulers, headers/footers, tables, pictures and styles.
- **Real `.docx`** import and export. Also opens `.odt`, `.rtf`, `.html`, `.md`, `.csv` and `.txt`.
- **Multiple documents** in tabs, crash recovery for unsaved work, and a floating format toolbar.
- **Material 3 Expressive** look: dynamic color, shape morphing and spring motion. Respects reduced-motion settings.
- **Follows your system**: theme (light/dark), accent color and interface language.
- **English and Vietnamese** interface.
- **Window memory**: reopens at the last size and position, or always maximized.
- **Small and private**: no accounts, no network access, no bundled web fonts.

## Getting started

Requirements: [Node.js](https://nodejs.org) 20+, [pnpm](https://pnpm.io), [Rust](https://rustup.rs) and the
[Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS.

```bash
pnpm install
pnpm dev        # run the app in development
pnpm build      # build the installer 
```

The app has no front-end build step: `src/` is served as-is.

## Settings

| Setting | Options |
| --- | --- |
| Theme | Light, Dark, System |
| Accent color | Match system (default), 11 presets, or any custom color |
| Text size | Small, Medium, Large |
| Window | Remember size, or always open maximized |
| Language | English, Tiếng Việt, System |

The interface always uses your system font.

## Project structure

```
src/            Front end (plain ES modules, no bundler)
src-tauri/      Rust shell: file access, window state, installer
  icons/        App, installer and uninstaller icons
design/         Logo masters (SVG)
```

To regenerate platform icons from a new master, run `pnpm tauri icon <1024px-png>` and keep
`installer.ico`, `uninstaller.ico` and the `nsis-*.bmp` images from `src-tauri/icons`.

## Keyboard shortcuts

Open **Settings → Keyboard shortcuts** (or press `Ctrl+,`) for the full list. Common ones:
`Ctrl+S` save · `Ctrl+F` find · `Ctrl+,` settings · `F11` full screen.

## Credits

Created by **minhtrong67** with **Claude Sonnet 5.5**.
Released under the [MIT License](LICENSE).
