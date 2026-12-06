<div align="center">

<img src="src-tauri/icons/icon.png" width="128" alt="Material Music" />

# Material Music

**A fast, offline music player for your local library, designed with Material 3 Expressive.**

![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-stable-DEA584?logo=rust&logoColor=black)
![Platform](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?logo=windows&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

English · [Tiếng Việt](README.vi.md)

</div>

---

## Overview

Material Music plays the songs stored on your computer. It is **offline-first and focused on local files**: no accounts, no streaming, no tracking. Built with [Tauri](https://tauri.app), React and Rust, it starts quickly and stays light on memory.

- **Material 3 Expressive** interface: shape-morphing buttons, spring motion, tonal surfaces and a scalloped app icon.
- **Material You colors**: follow your device accent color, pick one of 15 presets, choose a custom color, or let the album art decide.
- **English and Vietnamese**, or follow the system language.

## Screenshots

| Home | Songs |
|:---:|:---:|
| ![Home](screenshots/image01.png) | ![Songs](screenshots/image02.png) |

| Albums | Now Playing |
|:---:|:---:|
| ![Albums](screenshots/image03.png) | ![Now Playing](screenshots/image04.png) |

## Features

**Library**
- Add folders (they become playlists), files, or drag and drop. Open audio files with the app from Explorer.
- Automatic Music folder scan on startup, with live folder watching.
- Songs, Albums, Artists, Playlists, Favorites, Recent and Statistics, in list or grid view, with fast accent-insensitive search (`Ctrl+F`).
- Virtualized lists that stay smooth with tens of thousands of songs.
- Tag editor, duplicate finder, smart playlists (built-in and your own rules), M3U import and export.
- Safe storage: atomic writes, automatic recovery, daily backups, manual backup and restore.

**Playback**
- Gapless playback, crossfade, ReplayGain, 10-band equalizer, playback speed and visualizer.
- Queue with drag to reorder, sleep timer with fade-out, mini player, audio output selection.
- Synced lyrics from `.lrc` files or embedded tags. Missing lyrics can be looked up on [LRCLIB](https://lrclib.net) when you ask for it.
- Optional [ListenBrainz](https://listenbrainz.org) scrobbling (off by default).

**Desktop**
- Resizable sidebar (drag its edge, double-click to reset), collapsible to icons.
- Window size and position are remembered, or start maximized. Close to tray. Always on top.
- Media keys, optional global hotkeys, fully customizable shortcuts.

**Supported formats**: MP3, FLAC, WAV, OGG, Opus, M4A, AAC.

### Keyboard shortcuts

| Key | Action | Key | Action |
|---|---|---|---|
| `Space` | Play / pause | `M` | Mute |
| `Ctrl+←` `Ctrl+→` | Previous / next | `S` | Shuffle |
| `←` `→` | Seek 5 s | `R` | Repeat |
| `↑` `↓` | Volume | `L` | Favorite |
| `Q` | Queue | `N` | Now Playing |
| `Ctrl+F` | Search | `F5` | Rescan library |

Every shortcut can be changed in *Settings → About → Keyboard shortcuts*.

## Installation

1. Download the latest `Material-Music_<version>_x64-setup.exe` from the **Releases** page.
2. Run it. It installs per user and needs no administrator rights. If SmartScreen appears (the installer is not code-signed), choose **More info → Run anyway**.
3. Launch **Material Music**. Your Music folder is scanned automatically.

Requirements: Windows 10 (1809+) or Windows 11, 64-bit, Microsoft Edge WebView2 (preinstalled on current Windows).

Uninstall from *Settings → Apps*. App data lives in `%APPDATA%\com.minhtrong67.material-music` and the cover cache in `%LOCALAPPDATA%\com.minhtrong67.material-music`.

## Development

Prerequisites: [Node.js](https://nodejs.org) 18+, [Rust](https://rustup.rs) stable and the [Tauri prerequisites](https://tauri.app/start/prerequisites/).

```bash
npm install
npm run dev        # desktop app with hot reload
npm run build      # Windows installer (output copied to download/)
```

| Command | Purpose |
|---|---|
| `npm run typecheck` · `npm run lint` · `npm test` | Quality checks |
| `npm run check:i18n` | English and Vietnamese must match |
| `npm run icons` | Regenerate every app, installer and uninstaller icon (`pip install pillow`) |
| `npm run portable` | Portable zip after a build |
| `cargo check` (in `src-tauri`) | Check the Rust backend |

## Project structure

```
src/                React + TypeScript UI
  components/       Shared UI (navigation, player, dialogs, M3E controls)
  views/            Library views, Settings, Statistics, Duplicates
  lib/              Audio engine, store (Zustand), theme, i18n, helpers
src-tauri/          Rust backend: scan, tags, lyrics, window state, tray, system
  icons/            Complete icon set (ico, icns, png, Windows tiles, installer art)
scripts/            Icon generator, i18n check, release helpers
```

## Credits

Created by **minhtrong67**, with the help of the AI assistant **Claude Sonnet 5.5** (Anthropic).

## License

[MIT](LICENSE)
