#!/usr/bin/env bash
# Capy Desktop — local build script
# Builds the Electron desktop client for the HOST operating system
# and writes installers to ./dist/.
#
# Usage:
#   ./build.sh              # build for current OS (default)
#   ./build.sh dir          # quick unpacked build, no installer
#   ./build.sh win          # cross-build Windows installer (NSIS/portable/zip)
#   ./build.sh mac          # cross-build macOS dmg/zip (only works ON macOS)
#   ./build.sh linux        # cross-build Linux AppImage/deb/tar.gz
#
# Output:
#   capy-desktop/dist/   <-- installers, portable archives, unpacked app

set -euo pipefail

cd "$(dirname "$0")"

TARGET="${1:-host}"

# --- preflight -----------------------------------------------------
command -v node >/dev/null 2>&1 || { echo "❌ node not found. Install Node.js >=18 from https://nodejs.org" >&2; exit 1; }
command -v npm  >/dev/null 2>&1 || { echo "❌ npm not found." >&2; exit 1; }

NODE_VERSION=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_VERSION" -lt 18 ]; then
  echo "❌ Node.js >=18 required (you have $(node -v))." >&2
  exit 1
fi

echo "▶ Node $(node -v) / npm $(npm -v)"

# --- install -------------------------------------------------------
if [ -f package-lock.json ]; then
  echo "▶ Installing dependencies (npm ci)…"
  npm ci
else
  echo "▶ Installing dependencies (npm install)…"
  npm install
fi

# --- typecheck + build ---------------------------------------------
echo "▶ Typechecking…"
npm run typecheck

echo "▶ Building bundles…"
npm run build

# --- package -------------------------------------------------------
case "$TARGET" in
  dir)
    echo "▶ Packaging (unpacked dir, no installer)…"
    npm run package:dir
    ;;
  win|windows)
    echo "▶ Packaging for Windows…"
    npm run package:win
    ;;
  mac|macos|darwin)
    echo "▶ Packaging for macOS…"
    npm run package:mac
    ;;
  linux)
    echo "▶ Packaging for Linux…"
    npm run package:linux
    ;;
  host|"")
    echo "▶ Packaging for host OS…"
    npm run package
    ;;
  *)
    echo "❌ Unknown target: $TARGET" >&2
    echo "   Use one of: dir, win, mac, linux, host" >&2
    exit 1
    ;;
esac

echo ""
echo "✅ Done. Artifacts in: $(pwd)/dist/"
ls -lh dist/ 2>/dev/null || true
