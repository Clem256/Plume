set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

ICON_SRC="$REPO_DIR/assets/logo.png"
DESKTOP_SRC="$REPO_DIR/packaging/plume.desktop"

ICON_DEST_DIR="$HOME/.local/share/icons/hicolor/256x256/apps"
DESKTOP_DEST_DIR="$HOME/.local/share/applications"

mkdir -p "$ICON_DEST_DIR"
mkdir -p "$DESKTOP_DEST_DIR"

cp "$ICON_SRC" "$ICON_DEST_DIR/plume.png"
cp "$DESKTOP_SRC" "$DESKTOP_DEST_DIR/plume.desktop"

if command -v gtk-update-icon-cache >/dev/null 2>&1; then
    gtk-update-icon-cache -f -t "$HOME/.local/share/icons/hicolor" || true
fi

if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$DESKTOP_DEST_DIR" || true
fi

echo "Plume a été installé avec succès dans votre menu d'applications."