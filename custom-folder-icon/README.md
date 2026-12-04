<div align="center">
  <img src="public/icon.png" width="96" alt="Custom Folder Icon logo" />

# Custom Folder Icon

**Change folder icons and colors on Windows 10 and 11.**
A lightweight Fluent Design desktop app. Icons stay after a restart, and you can style many folders at once.

![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0067C0)
![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB)
![React](https://img.shields.io/badge/React-18-61DAFB)
![pnpm](https://img.shields.io/badge/pnpm-10%2B-F69220)

</div>

## Features

- **Folder design** – 8 styles (Windows 11, Windows 10, Minimal, Classic, Flat, Outline, Glass, Neon), solid, linear and radial fills, ready-made colors and gradients, and 7 patterns.
- **8,000+ icons** – Material Design, Font Awesome, app logos, emoji, Lucide, or your own image. Optional backdrop shape, opacity, offset, shadow and blend modes.
- **Text on folders** – size, color, spacing, outline and shadow, drawn with your system font.
- **Icons that stick** – applied through the native `desktop.ini`, so they survive reboots and move with the folder.
- **Batch apply** – drag in many folders and apply one design to all of them, or apply only selected parts (style, color, pattern, icon, text).
- **Presets** – 28 built-in presets. Save your own, import and export them as JSON.
- **Folder list** – customized folders are remembered, shown with their real icons in list or grid view, and removed automatically when deleted.
- **One-click restore** – return folders to the default icon without leaving `desktop.ini` files behind.
- **Export `.ico`** – multi-size icon file (256 to 16 px).
- **Explorer integration** – optional right-click entry and a safe “Restart Explorer” button.

### Settings

| Setting | Options |
|---|---|
| Theme | System, Light, Dark |
| Accent color | Automatic (follows your Windows accent), preset colors, or any custom color |
| Language | System, English, Tiếng Việt |
| On startup | Remember window size, or always open maximized |

The window uses the Windows 11 **Mica** backdrop. On systems without Mica (such as Windows 10), the app falls back to a solid background.

## Getting started

**Requirements:** Windows 10 or 11, [Node.js](https://nodejs.org) 20+, [pnpm](https://pnpm.io) 10+, [Rust](https://rustup.rs) (MSVC toolchain) and the [WebView2 runtime](https://developer.microsoft.com/microsoft-edge/webview2/) (preinstalled on Windows 11).

```bash
pnpm install
pnpm dev          # run the desktop app with hot reload
pnpm build        # build the NSIS installer (src-tauri/target/release/bundle)
```

Other scripts:

```bash
pnpm web:dev      # UI only, in a browser (previews work, applying icons does not)
pnpm typecheck    # TypeScript check
```

> This project uses **pnpm**. Please do not commit `package-lock.json` or `yarn.lock`.

## How icons are applied

1. The design is drawn on a canvas and encoded as a multi-size `.ico`.
2. The backend writes `custom-folder-icon-<timestamp>.ico` (hidden and system) into the folder and updates `desktop.ini`. A fresh file name each time defeats Explorer's icon cache, and the old icon is kept until the new one is in use, so the folder never flashes the default icon.
3. The folder keeps the read-only attribute that Windows needs to honor `desktop.ini`. Explorer is notified immediately and again a few times over the next seconds.
4. Old icon files are deleted about 15 seconds later, only if `desktop.ini` no longer references them.
5. **Restore** removes the icon keys from `desktop.ini` (the file is deleted when nothing else remains) and then the icon file.

## Project structure

```
src/                React UI (render.ts draws folders on a canvas)
  components/       panels, settings, toast, tooltip
  lib/              settings, i18n, icon sets, rendering, .ico encoder
src-tauri/          Rust backend (desktop.ini, shell refresh, registry, window setup)
public/             app logo
```

## Tech stack

[Tauri 2](https://tauri.app) · [React 18](https://react.dev) · [Tailwind CSS 4](https://tailwindcss.com) · [Vite](https://vite.dev) · TypeScript · Rust

## Credits

Icon sets: [Material Design Icons](https://pictogrammers.com/library/mdi/) (Apache-2.0), [Font Awesome Free](https://fontawesome.com) (CC BY 4.0), [Simple Icons](https://simpleicons.org) (CC0), [Lucide](https://lucide.dev) (ISC). Emoji data: [Emojibase](https://emojibase.dev) (MIT).

Made by **minhtrong67**, with code written by Claude Sonnet 5.5 from the author's prompts.
