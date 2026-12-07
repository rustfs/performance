#!/bin/zsh
# Screenshot the local site with headless Chrome.
#   screenshot.sh <url> <out.png> <width> <height> [light|dark]
# Desktop: 1440 wide. Phones: use phones.html (Chrome will not open a window narrower than about 500px).
set -e
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[[ -x "$chrome" ]] || chrome="$(command -v google-chrome || command -v chromium)"
scheme=1; [[ "$5" == dark ]] && scheme=0
# A fresh profile per run, so a cached app.js or style.css never hides a change.
profile="$(mktemp -d "${TMPDIR:-/tmp}/rfs-perf-shots.XXXXXX")"
trap 'rm -rf "$profile"' EXIT
"$chrome" --headless=new --disable-gpu --hide-scrollbars \
  --user-data-dir="$profile" --force-device-scale-factor=1 \
  --blink-settings=preferredColorScheme=$scheme \
  --window-size="$3,$4" --virtual-time-budget=4000 --screenshot="$2" "$1" >/dev/null 2>&1
echo "$2"
