#!/usr/bin/env bash
# Publish the dev copy to the release: game/dev/ (https://lilsynn.com/game/dev/) -> game/ (https://lilsynn.com/game/).
# Owner 2026-12-05 2:12 AM PT: /game is the release, /game/dev is where work happens (replaces game4/ + publish-to-game.sh).
# Run from anywhere inside the repo after the dev copy is tested, then commit game/ (which includes game/dev/).
# Copies ONLY the runtime: index.html, tracklist.json, js/, css/, assets/, vendor/.
# Never touches game/dev/, game/shop/, game/store/, game/icons/, game/sw.js; docs (*.md), tools/ and supabase/ stay in dev only.
set -euo pipefail
cd "$(dirname "$0")/../../.."          # repo root
SRC=game/dev; DST=game
[ -f "$SRC/index.html" ] && [ -d "$DST/shop" ] || { echo "run inside the LILSYNNOFFICIAL repo"; exit 1; }
for p in index.html tracklist.json js css assets vendor; do rm -rf "$DST/$p"; done
cp -R "$SRC/index.html" "$SRC/tracklist.json" "$SRC/js" "$SRC/css" "$SRC/assets" "$SRC/vendor" "$DST/"
rm -rf "$DST/admin"; cp -R "$SRC/admin" "$DST/admin"   # admin panel (README "Admin panel"): /game/dev/admin -> /game/admin
rm -rf "$DST/assets/models/low" "$DST/assets/models/next" "$DST/assets/models/originals"   # never loaded by the game (every preset uses runtime/); originals = owner 1M-tri source GLBs, dev only
# absolute /game/dev/ paths (base href, import map, module loader) -> /game/
sed -i 's#/game/dev/#/game/#g' "$DST/index.html"
if grep -rqI '/game/dev/' "$DST/index.html" "$DST/js" "$DST/css"; then echo "leftover /game/dev/ path in release"; exit 1; fi
echo "published $SRC -> $DST ($(du -sh --exclude=dev "$DST" | cut -f1) excl. dev)"
