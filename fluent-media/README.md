<div align="center">

<img src="public/icon.png" alt="Fluent Media" width="112" />

# Fluent Media

**A fast, lightweight video player for Windows, built with Fluent Design.**

![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4)
![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB)
![License](https://img.shields.io/badge/license-MIT-green)
![AI assistant](https://img.shields.io/badge/AI%20assistant-Claude%20Sonnet%205.5-8764B8)

</div>

Fluent Media is a native-feeling video player with a Microsoft Fluent Design interface. It starts quickly, uses little memory and plays what you throw at it, using the hardware video decoding of the system WebView2 runtime.

## Features

**Playback**
- Resume where you left off, playlist with shuffle and repeat, and automatic queueing of the other videos in a folder
- Speed control, frame stepping, A-B loop, bookmarks, sleep timer and a mini player
- Picture controls (brightness, contrast, saturation, hue, zoom, rotate, flip) and audio controls (volume boost, night mode)
- Screenshots saved to `Pictures\Fluent Media`, or copied straight to the clipboard

**Subtitles**
- Loads `.srt`, `.vtt` and `.ass` / `.ssa` files, with automatic detection of matching files next to the video
- Adjustable delay, size, color, position and background

**Library**
- Scans your Videos folder and any extra folders, with grid and list views, search and sorting
- Cached thumbnails and a "Continue watching" shelf

**Design**
- Mica, Mica Alt and Acrylic window effects, each with its own look
- Light, dark or system theme; accent color follows Windows by default, or pick your own
- English and Vietnamese interface (follows the system language by default)
- Uses the system font, so text always matches the rest of Windows

## Install

Download the latest installer from the **Releases** page and run `Fluent Media_<version>_x64-setup.exe`. It installs per user and needs no administrator rights.

Requirements: Windows 10 or later, 64-bit. The WebView2 runtime is included with Windows 11 and is installed automatically if it is missing.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` / `K` | Play / pause |
| `←` / `→` | Skip back / forward |
| `J` / `L` | Skip 10 seconds |
| `↑` / `↓` | Volume up / down |
| `M` | Mute |
| `[` / `]` | Slower / faster |
| `,` / `.` | Previous / next frame |
| `Shift+N` / `Shift+P` | Next / previous video |
| `C` / `V` | Switch / toggle subtitles |
| `G` / `H` | Subtitle delay − / + |
| `S` | Screenshot |
| `Q` | Playlist |
| `R` | Rotate 90° |
| `T` | Mini player (`Esc` to exit) |
| `0` – `9` | Jump to 0 – 90 % |
| `Ctrl+O` | Open a file (`Shift` for a folder) |

Double-click the left or right side of the video to skip, and double-click the middle to maximize or restore the window.

## Development

Prerequisites: [Node.js](https://nodejs.org) 18+, [pnpm](https://pnpm.io), [Rust](https://www.rust-lang.org/tools/install) (stable) and the [Tauri prerequisites for Windows](https://tauri.app/start/prerequisites/) (Microsoft C++ Build Tools and WebView2).

```bash
pnpm install        # install dependencies
pnpm dev            # run the app in development mode
pnpm build          # build the installer
pnpm typecheck      # type-check the frontend
```

The installer is written to `src-tauri/target/release/bundle/nsis/`.

## Project structure

```
src/            React + TypeScript frontend
  components/   Player, controls, dialogs and shared UI
  views/        Home and Settings
  lib/          State store, translations, theme and window helpers
src-tauri/      Rust backend (window state, media scanning, thumbnails, window effects)
public/         Static assets
```

## Tech stack

[Tauri 2](https://tauri.app) · [React 18](https://react.dev) · TypeScript · [Vite](https://vitejs.dev) · [Tailwind CSS](https://tailwindcss.com) · [Zustand](https://zustand-demo.pmnd.rs) · [Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons)

## Credits

Created by **minhtrong67**, with the support of the AI assistant **Claude Sonnet 5.5**.

## License

Released under the [MIT License](LICENSE).
