# ROAD TO HER — Handoff prompt for the next AI

You are taking over development of **ROAD TO HER**, a 3D single-player action-adventure browser game by the music artist **LIL SYNN** (owner: Jarred Gainer). Read this whole prompt, then `game4/README.md` (the design bible; it wins over any other doc), then `game4/BUILD_NOTES.md`.

## Where things are
- Repo: GitHub `LILSYNNOFFICIAL/LILSYNNOFFICIAL`, branch `main`, served by GitHub Pages at https://lilsynn.com/
- The game lives ONLY in `game4/` → https://lilsynn.com/game4/ . Do not touch other folders (`game3/` is a separate development; leave it alone). Always `git pull --rebase` before committing; stage `game4/` paths only.
- Final deploy step (NOT yet approved): copy game4 to /game/, replace the old /game/, rename. Do only when the owner approves.

## Hard rules from the owner
- Engine: **Babylon.js** (WebGPU when available, WebGL2 fallback). **Never three.js.**
- 3D adventure (not a platformer), single-player, no multiplayer.
- Controls: desktop = WASD **or click-to-move**, click-and-drag (left or right) to look, wheel zoom, free cursor by default (no pointer lock) so HUD/pause/hotbar are clickable; mobile = joystick (left 40%) + drag to look, big Attack, dedicated always-visible JUMP beside Attack, skills in an arc, ≥14px gaps, 44px tap targets; Xbox/PlayStation gamepads.
- **Music is never committed to GitHub.** It streams from Google Drive folder "LIL SYNN" (id 1eV-ACs7fMOgQIkWJkmkyBkEZQ1zviBH0) via Drive API v3 `files/ID?alt=media&key=KEY` with a browser-restricted API key (referrers lilsynn.com + localhost, Drive API only). Only that key may be in the repo. The key has NOT been created yet (Google sign-in pending). Random order except opening track (TBD by owner) and ending "Rescue You (Acoustic)".
- **Stripe is TEST MODE ONLY** until the owner explicitly approves live. Never create live products or take real payments.
- Quality bar: AAA-feeling, "a work of art", premium menus. Never ship something that merely works — screenshot, critique, iterate. Owner tests on a Moto G 2025 (landscape ~800×360) and a desktop.

## Backend (live, test mode)
- Supabase project `lilsynn-games` (ref hmhyfzwxvghagmkqlquh): tables + RLS for saves (game `roadtoher`), wallet, inventory, catalogue (20 items). RPCs: rth_wallet, rth_earn (≤100/call, ≤1500/24h), rth_spend, rth_merge_guest, rth_buy, rth_use_item. Edge functions: syn-checkout (Stripe Checkout, refuses live keys unless RTH_ALLOW_LIVE=1), stripe-webhook, shop-buy. Migration: game4/supabase/migrations/20261203190000_rth_accounts_wallet.sql.
- Client: game4/js/online.js (auth, cloud save, wallet, checkout) and game4/js/online-ui.js (premium store SYN PACKS · ITEMS · MY ITEMS, account screens). Store art in game4/assets/store/. Test card 4242 4242 4242 4242.

## Character models
- Originals: game4/assets/models/*.glb (~1M tris each, single fused AI-generated meshes, 4K albedo + metal-rough, NO normal maps, arms down — not rig-friendly). Source of truth: owner's Drive GAME > FINAL_GLBs.
- Plan: repose to A-pose → quad retopo 60–80k (+LOD) → bake 4K albedo/normal/roughness from the 1M original → Mixamo-compatible rig (Mixamo needs owner's Adobe ID; Blender auto-weights as fallback) → Mixamo clips (idle, walk, run, sprint, jump, dodge, combo, heavy, hit, death, interact; Girl follow/idle; Shadow Man cast/stagger) → side-by-side quality gate vs original before shipping.
- Sandbox notes: Blender 4.3 arm64 reinstall script /workspace/work/rth/blender/install.sh (Hark-specific; another environment just needs Blender ≥4.2).

# STATUS (2026-12-04, regenerated at the hard stop)

- **Base commit before the hard stop:** `ec22346`. The commit that adds this file ("ROAD TO HER: hard stop at 90% daily, README status + HANDOFF.md") is the branch tip on `main`: run `git log -1 -- game4/HANDOFF.md`.
- **Priority one: performance.** The owner plays on **Firefox on a weak PC with an integrated GPU**. Earlier fps numbers came from a software renderer and were misleading; the game was reported "laggy as hell". Budget for LOW: ≤150k triangles, ≤80 draw calls, textures 1024 (LOW) / 2048 (HIGH), no grass/post-FX/reflections on LOW, no per-frame allocations, one render loop. F3 shows FPS/draw calls/triangles/GPU and detects software rendering. Verify on a real integrated GPU (Firefox with hardware acceleration enabled, which the owner turned on).

## Done
- game4 base: prologue, Level 0 meadow, portal, Realm 1 Level 1, Whispering Woods Level 2.
- Ported from game3: fix for characters not rendering (shadow-caster crash on MED/HIGH), perf presets + frame governor, desktop click-to-move + drag-look via pointer events, centered menus, premium touch HUD with dedicated Jump, design system + SVG icons, input feel fixes.
- Supabase backend (test mode) + client code + store art; LOW-quality character models in `assets/models/low/` (~14k tris, 1024 px).

## Half-done
- game4-only performance pass (diagnostics, integrated-GPU budgets): committed but never measured on real hardware.
- Store UI exists but is not wired/verified end to end.
- Known unverified: 1366 px / touch / width sweep, click-marker and settings-wrap fixes; the music pill overlaps icons below 900 px.
- New character models are **not in the repo**: `/workspace/work/rth-retopo/final/` (sandbox only; see `README_characters.md` there). LIL SYNN (`LIL_SYNN.glb` 72k tris, LOD1 20k, Mixamo bone names, 2048 webp textures) **passed the quality gate**. Girl (`GIRL.glb`, 60k) is the current mesh with new arms-down Idle/Walk/Run/Attack clips; her full retopo and 4K bake are not finished (holes in the back of the dress, faceted hair). Do not use the old `LIL_SYNN_game.glb` from the crashed run. If that folder is gone, redo from the originals in the owner's Drive GAME > FINAL_GLBs.

## Next steps, in order
1. Measure and fix performance on a real integrated GPU in Firefox (F3 overlay); keep LOW genuinely light.
2. Integrate the new LIL SYNN model: **game4 weapon code must map bone `handR` to `mixamorig:RightHand`** in `game.js attachWeapon()` and retune the weapon offset/rotation (bone axes differ). Optionally hook up `LIL_SYNN_LOD1.glb` as a distance LOD. Integrate the Girl's new clips (her bone names are unchanged, so `tieBow()` on `head` still works).
3. Finish the Girl retopo + 4K bake and run the side-by-side quality gate.
4. Wire the store UI (`online-ui.js`) to the backend; test Stripe checkout in test mode only.
5. Music: Drive API key and streaming, opening track, "Rescue You (Acoustic)" ending.
6. Verify the unverified items above, then Realms 2-9 and remaining content.

## Owner decisions pending
- Drive API key: needs the owner's Google sign-in.
- Mixamo animation clips: need the owner's Adobe ID.
- Stripe live-mode approval (stay in test mode until given).
- Opening music track choice.
- Final deploy swap into /game/ is not approved.
