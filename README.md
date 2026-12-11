# Plume

**Plume** is a lightweight desktop Markdown editor, designed primarily for Linux. It opens a `.md` file on double-click, displays it comfortably, lets you edit it and save it, with no unnecessary features.

## Features

- Opens a `.md` / `.markdown` file passed as an argument (double-click from the file manager).
- New document (`Ctrl+N`), open (`Ctrl+O`), save (`Ctrl+S`), save as (`Ctrl+Shift+S`).
- Editing in a simple text area, Markdown preview (tables, strikethrough, task lists).
- Edit / Preview toggle, light / dark theme.
- Unsaved-changes indicator and confirmation before closing.
- Clear error messages on read and write failures.
- Single instance: opening another file reuses the existing window.

## Privacy and security

- Plume **makes no network requests**: no HTTP client, no telemetry, no remote resources.
- Raw HTML in a document is displayed as text, never executed.
- Images are not loaded in the preview.
- Links open only on click, only for `http`, `https` and `mailto`, in the system's default browser.
- Files larger than 10 MB or not valid UTF-8 are rejected.

## Tech stack

- [Tauri 2](https://tauri.app) (Rust) for the desktop app.
- [`pulldown-cmark`](https://crates.io/crates/pulldown-cmark) for Markdown rendering on the Rust side.
- Plain HTML, CSS and TypeScript (no framework), built with Vite.

## Requirements

- **Rust** (2024 edition, so a recent version): <https://rustup.rs>
- **Node.js** and **npm**
- **Tauri system dependencies** (including WebKitGTK):

Arch Linux / CachyOS:

```bash
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
  appmenu-gtk-module libappindicator-gtk3 librsvg xdotool
```

Debian / Ubuntu:

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

Other distributions: see <https://tauri.app/start/prerequisites/>.

## Clone and install

```bash
git clone https://github.com/Clem256/Plume
cd plume
npm install
```

## Development

```bash
npm run tauri dev
```

Starts Vite on `localhost:1420` and opens the Plume window with hot reload.

## Build the binary

```bash
npm run tauri build -- --no-bundle
```

The binary is produced at:

```
src-tauri/target/release/plume
```

Without `--no-bundle`, Tauri also generates packages (`.deb`, `.rpm`, AppImage) in `src-tauri/target/release/bundle/`.

### The binary is self-contained

The front end is embedded in the executable. Once built, you can copy `plume` anywhere and **delete the source code**: it keeps working. It only depends on WebKitGTK being installed on the system.

```bash
mkdir -p ~/.local/bin
cp src-tauri/target/release/plume ~/.local/bin/plume
```

Make sure `~/.local/bin` is in your `PATH`. For a system-wide install:

```bash
sudo install -m755 src-tauri/target/release/plume /usr/local/bin/plume
```

> Copy the binary **before** deleting the project folder: it lives in `src-tauri/target/`.

## Linux desktop integration

Once the binary is in your `PATH`, install the icon and menu entry:

```bash
bash install.sh
```

The script copies the icon to `~/.local/share/icons/` and `plume.desktop` to `~/.local/share/applications/`. It does **not** install the binary.

To make Plume the default application for Markdown files:

```bash
xdg-mime default plume.desktop text/markdown
```

## Uninstall

```bash
rm -f ~/.local/bin/plume \
      ~/.local/share/applications/plume.desktop \
      ~/.local/share/icons/hicolor/256x256/apps/plume.png
```

## Project structure

```
src/            TypeScript interface (main.ts, api.ts, styles.css)
src-tauri/      Rust application (commands, files, Markdown rendering)
packaging/      .desktop file
assets/         logo and banner
prototype/      reference HTML mockups
install.sh      application menu integration
```

## License

No license has been chosen yet: all rights reserved by default.
