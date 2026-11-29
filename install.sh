#!/bin/sh
# Installs or updates Mochi on macOS or Linux, then opens it. Run it again any time to update.
set -eu
FOLDER="${1:-$HOME/Mochi}"
REPOSITORY="${MOCHI_REPOSITORY:-https://github.com/Idk507/mochi}"

for tool in git node npm; do
  command -v "$tool" >/dev/null 2>&1 || {
    echo "$tool is needed first. Install Git and Node.js 22.12 or newer, then run this again." >&2
    exit 1
  }
done
node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=12)?0:1)' || {
  echo "Node.js $(node --version) is too old. Install 22.12 or newer." >&2
  exit 1
}

if [ -d "$FOLDER/.git" ]; then
  # A running copy would keep serving the old build.
  [ -f "$FOLDER/plugin/dist/cli.js" ] && node "$FOLDER/plugin/dist/cli.js" stop || true
  echo "==> Updating Mochi"
  git -C "$FOLDER" pull --ff-only
else
  echo "==> Downloading Mochi"
  git clone "$REPOSITORY" "$FOLDER"
fi

cd "$FOLDER"
echo "==> Installing packages"
npm install --no-fund --no-audit
echo "==> Fetching the desktop runtime"
npx install-electron
echo "==> Building"
npm run build
echo "==> Starting Mochi"
node plugin/dist/cli.js start
echo
echo "Mochi is running. Click the speech icon beside the pet to finish connecting Claude."
