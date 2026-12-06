# Material Calculator

A fast, lightweight desktop calculator built with **Tauri 2** and designed in **Material 3 Expressive**.

## Features

- **Five modes:** Standard, Scientific, Programmer, Converter and Date
- **Dynamic color:** pick a preset, choose a custom color, or use **Auto** to follow your Windows accent color
- **Light, dark and system themes** with smooth, springy animations
- **History and memory** panel with one-click reuse
- **English and Tiếng Việt** (or follow the system language)
- **Smart window:** remember the last size or always open maximized, plus always-on-top
- **Keyboard first:** type expressions, copy and paste results, switch modes with shortcuts
- **Small and quick:** system font, no heavy frameworks, offline

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Enter` | Calculate |
| `Esc` | Clear all |
| `Backspace` | Delete last digit |
| `Ctrl + C` / `Ctrl + V` | Copy result / paste |
| `Ctrl + 1…5` | Switch calculator mode |
| `Ctrl + H` | Show or hide history |
| `Ctrl + ,` | Open settings |

## Development

Requirements: [Node.js](https://nodejs.org) 20+, [pnpm](https://pnpm.io), [Rust](https://rustup.rs) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/).

```bash
pnpm install     # install dependencies
pnpm dev         # run the desktop app with hot reload
pnpm build       # build the installer (src-tauri/target/release/bundle)
pnpm dev:web     # run the UI only, in the browser
```

> Keep the `@tauri-apps/*` npm packages and the `tauri` Rust crate on the same minor version (currently 2.12, shared by the workspace).

## Project structure

```
src/            UI (vanilla JS + CSS)
  js/             engine, views, theme, window handling
  styles/         Material 3 tokens and components
src-tauri/      Rust shell, icons and installer assets
tools/          icon generator (Python + Pillow)
```

## Icons

Run `pnpm icons` to regenerate the app, setup and uninstall artwork. The Windows `.ico` contains 16 to 256 px sizes so it stays sharp on every display scale.

## Credits

Made by **minhtrong67** with **Claude Sonnet 5.5**.

## License

[MIT](LICENSE)
