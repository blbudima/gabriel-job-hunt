#!/usr/bin/env bash
# Locks the tracker page and pushes it. Usage: JH_PASSWORD=<password> tools/deploy.sh <unlocked index.html>
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; repo="$(dirname "$here")"
[ -d "$here/node_modules/staticrypt" ] || (cd "$here" && npm install --silent)
node "$here/encrypt.js" "$1" "$repo/index.html" "$repo/.staticrypt.json"
grep -q staticryptEncryptedMsgUniqueVariableName "$repo/index.html" || { echo "STOP: page is not locked"; exit 1; }
cd "$repo" && git add -A && { git diff --cached --quiet && echo "no changes" && exit 0; } ; git commit -qm "Update tracker ${2:-}" && git push -q origin main
