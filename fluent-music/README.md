<div align="center">

<img src="src-tauri/icons/icon.png" width="112" alt="Fluent Music" />

# Fluent Music

**A fast, offline music player for Windows with a Fluent 2 (Windows 11) look.**

[![License: MIT](https://img.shields.io/badge/license-MIT-0078D4.svg)](LICENSE)
![Platform: Windows](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4)
![Built with Tauri 2](https://img.shields.io/badge/built%20with-Tauri%202-24C8DB)

[Tiếng Việt](README.vi.md)

</div>

Fluent Music plays the music already on your PC: no accounts, no streaming, no ads. It is built with [Tauri 2](https://tauri.app), React and Rust, so it starts quickly and stays light on memory.

## Features

**Library**
- MP3, FLAC, WAV, OGG, Opus, M4A and AAC, with albums, artists, playlists, smart playlists, favorites, history and statistics.
- Add folders or files, drag and drop, automatic folder watching, duplicate finder, backup and restore.

**Playback**
- Gapless playback, crossfade, ReplayGain, 10-band equalizer, sleep timer, output device selection.
- Synced lyrics from `.lrc` files, embedded tags or [LRCLIB](https://lrclib.net) (only when you ask), now-playing view with a spectrum visualizer, mini player.
- Media keys, global hotkeys, tray icon, optional [ListenBrainz](https://listenbrainz.org) scrobbling.

**Look and feel**
- Light, dark or system mode; accent color that follows Windows automatically, a 15-color palette, or any custom color; optional color from the album art.
- Five window effects, each with its own style: **Mica**, **Mica Alt**, **Acrylic**, **Frosted Glass** and **Liquid Glass**.
- Resizable sidebar, smooth animations, English and Vietnamese (or follow the system language).

## Requirements

- Windows 10 or 11 (64-bit) with the Microsoft Edge WebView2 runtime.
- Window effects: Mica needs Windows 11, Mica Alt needs Windows 11 22H2+, Acrylic and the glass effects work on Windows 10 1809+. Unsupported effects fall back to solid colors.

## Build from source

Requires Node 20+, [pnpm](https://pnpm.io) 10, stable Rust and the [Tauri prerequisites](https://tauri.app/start/prerequisites/).

```bash
pnpm install
pnpm dev          # run in development
pnpm build        # installer in src-tauri/target/release/bundle/nsis (copied to download/)
pnpm portable     # optional: portable zip in download/
```

Other scripts: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm check:i18n`, `pnpm icons` (regenerates every icon from `public/icon.svg`).

## Project layout

```
fluent-music/
├─ src/
│  ├─ index.css          design tokens, surfaces, window effects, motion
│  ├─ components/        UI kit, title bar, sidebar, player bar, now playing
│  ├─ views/             library views, settings, statistics
│  └─ lib/               store (zustand), audio engine, theme, i18n, Tauri bridge
├─ src-tauri/            Rust backend: scanning, tags, lyrics, tray, window state and effects
├─ public/               app icon (SVG master + PNG)
├─ scripts/              icon generation, installer / portable packaging, i18n check
└─ tools/preview/        fake backend + Playwright script to screenshot the UI in a browser
```

## How the window effects work

Mica, Mica Alt and Acrylic are drawn by Windows behind the transparent window (`src-tauri/src/window.rs`). Frosted Glass and Liquid Glass ask Windows only for a blur; the glass panels, highlights and color wash are drawn by the page itself (`src/index.css`, selected with `data-material` on `<html>`). The choice is saved and applied before the window first appears.

## Window size and startup

The window remembers its size, position and maximized state. In *Settings → General* you can instead always open maximized. The state lives in `window.json` and `prefs.json` in the app data folder.

## Author

Made by [**minhtrong67**](https://github.com/minhtrong67) with the help of Claude Sonnet 5.5.
Source code: [github.com/minhtrong67/my-tauri-apps](https://github.com/minhtrong67/my-tauri-apps)

## License

[MIT](LICENSE)
