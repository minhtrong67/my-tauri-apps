<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="112" alt="M3E Theme Builder logo" />

# M3E Theme Builder

**Design, preview and export Material 3 Expressive color themes in a fast, lightweight desktop app.**

[![License: MIT](https://img.shields.io/badge/License-MIT-6750A4.svg)](LICENSE)
![Tauri 2](https://img.shields.io/badge/Tauri-2-24C8DB)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)
![Platforms](https://img.shields.io/badge/Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-lightgrey)

</div>

---

## Overview

Pick a source color (or extract one from an image), choose a dynamic-color variant, tune contrast, and watch your theme come alive on real Material 3 components in light, dark or side by side. When it looks right, export it in the format your project needs.

The app is built with Tauri: small installer, low memory use, instant start-up, and it works fully offline. Your themes never leave your device.

## Features

**Generate**
- Source color picker with HEX input, HCT sliders, random color, clipboard paste and a screen eyedropper
- Extract a palette from an image and assign its colors to primary, secondary and tertiary
- 9 dynamic-color variants, 4 contrast levels, custom brand colors that harmonize with the source
- Undo / redo history

**Import and export**
- Import from `.mtb.json`, CSS variables, Android XML, Jetpack Compose or Flutter sources
- Export to CSS, Tailwind, SCSS, JSON, Jetpack Compose, Compose Multiplatform, Flutter, SwiftUI, Android XML and Figma tokens
- Save one file, or every format at once as a `.zip`

**Preview and inspect**
- Live phone mockup and component gallery, in light, dark or both
- Color-vision-deficiency simulation, full role table and tonal palettes
- WCAG and APCA contrast checks

**Library and compare**
- Save, rename, tag, search and sort themes, with version history and one-click restore
- Compare any two themes role by role

**Settings**
- Light, dark or system mode
- Theme color: **follows your device accent color by default**, or pick one of 18 Material colors
- Language: English, Vietnamese or system
- Window: remember the last size, or always start maximized
- Text size: small, medium or large. The app always uses your system font

## Download

Get the latest installer from the [Releases](../../releases) page.

| Platform | Package |
|---|---|
| Windows | `.exe` (NSIS installer) |
| macOS | `.dmg` (build from source) |
| Linux | `.deb`, `.AppImage` (build from source) |

## Build from source

Requirements:

- [Node.js](https://nodejs.org) 20 or newer and [pnpm](https://pnpm.io/installation) 9 or newer
- [Rust](https://www.rust-lang.org/tools/install) (stable)
- [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS

```bash
pnpm install
pnpm dev      # desktop app with hot reload
pnpm build    # production installers
```

| Command | Description |
|---|---|
| `pnpm dev` | Run the desktop app in development |
| `pnpm build` | Build the installers (`src-tauri/target/release/bundle/`) |
| `pnpm dev:web` | Run the UI only, in a browser |
| `pnpm build:web` | Type-check and build the frontend |
| `pnpm test` | Run the unit tests (Vitest) |
| `pnpm icons` | Regenerate the app, installer and uninstaller icons |

## How it works

- **Window state.** The Rust shell stores the window size and maximized state in the app config folder (`window.json`) when the window closes, and restores them before the window is shown, so there is no flicker. This works the same in development and in installed builds.
- **System color.** The accent color is read from the OS (Windows registry, macOS defaults, GNOME settings) with a CSS `AccentColor` fallback. It refreshes when the window regains focus.
- **Performance.** No bundled fonts, no continuous animations and no backdrop blur. Theme colors animate through registered CSS properties on the GPU compositor.

## Project structure

```
m3e-theme-builder/
├── app/                 # Frontend (Vite root)
│   └── src/
│       ├── components/  # UI kit, dialogs, color picker, previews, tabs
│       ├── lib/         # Theme engine, import / export, i18n, Tauri bridge (+ tests)
│       ├── pages/       # Builder, Library, Compare, Settings
│       └── state/       # Builder, settings and toast contexts
├── src-tauri/           # Rust shell, capabilities, icons, installer artwork
└── scripts/             # Icon and expressive-CSS generators
```

## Tech stack

Tauri 2 · React 19 · TypeScript · Vite 6 · Tailwind CSS 4 · [`@material/material-color-utilities`](https://github.com/material-foundation/material-color-utilities) · [Lucide](https://lucide.dev)

## Credits

Created by **minhtrong67** with the assistance of **Claude Sonnet 5.5** by Anthropic.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. For security issues, see [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE).
