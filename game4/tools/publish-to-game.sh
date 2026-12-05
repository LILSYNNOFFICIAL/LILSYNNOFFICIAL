#!/usr/bin/env bash
# Publish game4 -> /game (owner approved 2026-12-04 10:07 PM PT: "yes do /game with my code idea").
# game4/ stays the development copy (https://lilsynn.com/game4/). Run this from the repo root after changes are tested,
# then commit game4/ AND game/ together. It never touches game/shop/, game/store/, game/icons/ or game/sw.js.
set -euo pipefail
cd "$(dirname "$0")/../.."
[ -d game4 ] && [ -d game ] || { echo "run inside the repo"; exit 1; }
# remove previously published game files (keep the storefront, the /game/store redirect, icons, retired sw.js)
for p in index.html tracklist.json js css assets vendor; do rm -rf "game/$p"; done
cp -R game4/index.html game4/tracklist.json game4/js game4/css game4/assets game4/vendor game/
rm -rf game/assets/models/low game/assets/models/next   # not loaded by the game (every preset uses runtime/)
# absolute /game4/ paths (base href, import map, module loader) -> /game/
sed -i 's#/game4/#/game/#g' game/index.html
grep -q '/game4/' game/index.html && { echo "leftover /game4/ path in game/index.html"; exit 1; }
echo "published game4 -> game ($(du -sh game | cut -f1))"
