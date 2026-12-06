<div align="center">

<img src="src-tauri/icons/128x128@2x.png" width="112" alt="Material Weather logo" />

# Material Weather

**A fast, beautiful weather app for the desktop, designed with Material 3 Expressive.**

![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

</div>

## Overview

Material Weather shows live conditions, hourly and 7-day forecasts, air quality and practical tips for any city. It is small, starts fast, works offline with cached data and follows Material 3 Expressive: dynamic color, shape-morphing controls, spring motion and a morphing loading indicator.

Weather data comes from [Open-Meteo](https://open-meteo.com/). No account, API key, ads or tracking.

## Features

**Weather**
- Current conditions: temperature, feels-like, humidity, wind, pressure, UV, visibility, cloud cover, precipitation and a comparison with yesterday.
- Hourly chart (temperature, rain, wind, humidity) and a 7-day forecast with per-day details.
- Air quality (US AQI) with a pollutant breakdown and health advice.
- Smart tips for rain, UV, heat, cold, wind and air quality.
- Optional desktop alerts before rain or thunderstorms.
- Animated weather effects (rain, snow, clouds, stars) that can be turned off.

**Personalization**
- Light, dark or system theme.
- **Auto color** follows your system accent color, **Weather color** follows the current conditions, or pick any color. Three palette styles: Tonal, Vibrant, Expressive.
- English, Tiếng Việt or system language.
- Uses your system font. Text size: small, medium, large.
- °C / °F, km/h / m/s / mph, 12 / 24-hour time.

**Desktop**
- Remembers window size and maximized state, or always opens maximized.
- Always-on-top mode and a single running instance.
- Saved places with a home location (`Alt+↑/↓` to switch).
- Settings backup and restore through the clipboard.
- Keyboard first: `Ctrl+K` search, `F5` refresh, `Ctrl+,` settings, `?` shortcuts.

## Getting started

Requirements: [Node.js](https://nodejs.org/) 20+, [pnpm](https://pnpm.io/) 10+, [Rust](https://www.rust-lang.org/tools/install) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS.

```bash
pnpm install        # install dependencies
pnpm dev            # run the desktop app with hot reload
pnpm build          # build the installer (NSIS on Windows)
```

The installer is written to `target/release/bundle/` of the Cargo workspace.

| Script | Description |
|---|---|
| `pnpm dev` | Tauri app in development mode |
| `pnpm build` | Production build and installer |
| `pnpm vite:dev` | Frontend only, in the browser |
| `pnpm typecheck` | TypeScript check |

### Troubleshooting

- **`ERR_PNPM_IGNORED_BUILDS` (esbuild):** already handled by `pnpm.onlyBuiltDependencies` in `package.json`. If it still appears, run `pnpm approve-builds`.
- **Tauri version mismatch** (for example `tauri` 2.12 vs `@tauri-apps/api` 2.13): align both sides with `cargo update -p tauri` or `pnpm up @tauri-apps/api @tauri-apps/cli`.

## Project structure

```text
src/
  components/    UI: settings, dialogs, hero, charts, Material 3 controls (ui/)
  lib/           store, theme and accent color, window, API, i18n, formatting
  locales/       en.ts, vi.ts
  styles/        Tailwind entry, Material tokens, shape morphing
src-tauri/
  src/           Rust: window, single instance, system accent color
  icons/         App, installer and uninstaller icons
  installer/     NSIS wizard images and hooks
design/          Icon sources (SVG) and the icon generator
```

## Icons

App, installer and uninstaller icons are generated from the SVG sources in `design/`:

```bash
pip install cairosvg pillow
python design/gen_icons.py
pnpm tauri icon design/app-icon.png    # PNG set and .icns
python design/gen_icons.py --ico-only  # restore the full-size .ico files
```

## Privacy

Location is requested only when you allow it and stays on your computer. Only place names or coordinates are sent to Open-Meteo to get the forecast.

## Credits

Created by **minhtrong67** with **Claude Sonnet 5.5** (Anthropic). Weather data by [Open-Meteo](https://open-meteo.com/).

## License

[MIT](LICENSE)
