#!/bin/zsh -l
# Builds Retrofy as a real Mac app and puts it in Applications.
cd "$(dirname "$0")"
exec > >(tee build-log.txt) 2>&1
echo "== Building Retrofy =="
set -e
[ -d node_modules/electron-builder ] || npm install
ARCH=$(uname -m | sed 's/x86_64/x64/')
npx electron-builder --mac dir --$ARCH
APP=$(ls -d dist/mac*/Retrofy.app | head -1)
echo "Built: $APP"
xattr -cr "$APP"
codesign --force --deep --sign - "$APP"     # local signature so macOS lets it open
pkill -f "node_modules/electron/dist/Electron.app" || true   # close the old dev window (same data folder)
osascript -e 'quit app "Retrofy"' 2>/dev/null || true          # close the running Retrofy so the new one replaces it
sleep 1; pkill -x Retrofy || true
sleep 1
rm -rf /Applications/Retrofy.app
cp -R "$APP" /Applications/
echo "== Installed to /Applications/Retrofy.app =="
open /Applications/Retrofy.app
echo "BUILD_OK"
