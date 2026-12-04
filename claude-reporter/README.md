<div align="center">

<img src="assets/icon.png" alt="Claude Reporter" width="112" />

# Claude Reporter

**Know which Claude account is ready before you open Chrome.**

A lightweight Windows app that tracks Claude usage limits and reset times across your Chrome profiles, built with Fluent Design and the Mica material.

[![License: MIT](https://img.shields.io/badge/license-MIT-c6613f.svg)](LICENSE)
![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078d4)
![Tauri](https://img.shields.io/badge/Tauri-2-24c8db)
![React](https://img.shields.io/badge/React-18-61dafb)

</div>

---

## Overview

If you use several Claude accounts, one per Chrome profile, it is hard to tell which one still has capacity and when the others come back. Claude Reporter solves this with two parts:

- **Chrome extension.** Runs in each profile and reports its limits to the desktop app.
- **Desktop app.** Receives the reports on `127.0.0.1` only and shows live countdowns, usage trends and notifications.

Everything stays on your computer. Nothing is sent to any server.

> Claude Reporter is an independent project and is not affiliated with Anthropic or Microsoft.

## Features

- Live dashboard of every account: ready, waiting, or no data
- Countdown and progress to the next reset, usage history and a "may run out" forecast
- One-click open of the right Chrome profile, or the best available account
- Windows notifications for low limits and resets, with quiet hours
- Pin, rename, hide and restore accounts; export history to CSV
- English and Vietnamese, light and dark mode, both following the system by default
- Mica window material, remembered window size or always-maximized start
- Tray icon, optional start with Windows, single-instance
- Small and fast: native Rust backend, no bundled browser engine, timers paused while hidden in the tray

## Install

### From source

Requirements: [Node.js 18+](https://nodejs.org), [Rust](https://rustup.rs) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for Windows (WebView2, MSVC build tools).

```bash
npm install
npm run build      # installer in src-tauri/target/release/bundle/
```

For development: `npm run dev`. To preview the UI in a browser with demo data: `npm run dev:mock`.

### Chrome extension

Repeat for each Chrome profile:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `extension` folder.
3. Open the extension's **Settings** and enter the **port** and **token** shown in the app under **Settings → Connection**.
4. Stay signed in to claude.ai in that profile.

## Settings

| Section | What you can set |
| --- | --- |
| General | Language (English, Tiếng Việt, System), color mode, launch size, tray, autostart |
| Notifications | Low-limit warning and level, reset alert, quiet hours |
| Connection | Port, token, setup steps, diagnostics |
| Data | Restore or delete hidden accounts, export CSV |
| About | Version, author, license, shortcuts |

Shortcuts: `Ctrl+R` refresh · `Ctrl+F` search · `Ctrl+1` dashboard · `Ctrl+,` settings · `Ctrl+B` sidebar.

## Window and Mica

Mica is the only material and is applied automatically on Windows 11. On Windows 10 the app falls back to a solid background that matches the theme. **On launch** can reopen the window at its last size and position, or start maximized. The size is saved when you close the window or quit from the tray.

## Project layout

```
app/          React + TypeScript UI
src-tauri/    Rust backend (tray, server, notifications, window)
extension/    Chrome extension (Manifest V3)
scripts/      Icon generator
assets/       Logo
```

Regenerate icons with `python scripts/make_icons.py` (needs Pillow).

## Privacy

The extension talks only to `claude.ai` (with your own session) and `127.0.0.1`. Requests to the app carry a secret token that you can regenerate at any time.

## Credits

Created by **minhtrong67** with **Claude Sonnet 5.5**.

## License

[MIT](LICENSE)
