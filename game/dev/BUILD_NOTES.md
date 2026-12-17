> Build status (DONE / REMAINS) lives in [STATUS.md](STATUS.md) (2026-12-17). This file is engineering notes only.

# Road to Her - build notes (dev copy /game/dev/, formerly /game4/)

> 2026-12-05: `/game/` is the release, `/game/dev/` the dev copy (formerly `/game4/`); `game3/` and `game4/` were removed from the repo (last commit containing them `0b6c74e`). Owner's 1M-tri source GLBs (formerly `game3/assets/models/`) are in `game/dev/assets/models/originals/` (dev only, never published). Notes below that mention /game3, /game4 or "do not replace /game/" are history.

## Status

This folder is a standalone browser prototype based on the existing Babylon.js
Phase 1 implementation. It contains the home prologue, Enchanted Meadow
training, the Pink Cello and portal sequence, and two playable Whispering Woods
stages: Level 1 with Shadow Man's first test, then Level 2's Quiet Grove. Level
2 is a prototype extension, not a confirmed canon title. It is not the finished
369-level game.

The full design authority is [README.md](README.md). Its nine realms, later
levels, full store catalogue, mounts, Pink Whale hub, endings and other
systems are design requirements, not claims that those features are already
playable here.

## Engine recommendation

**Continue with Babylon.js** for this web-first game. It is free and
open-source under Apache-2.0, imports glTF 2.0/GLB assets, and runs directly in
modern browsers from static hosting. This repository already has a working
Babylon.js prototype, controller input, and GLB loading, so continuing it
avoids a risky engine migration while keeping the `/game/dev/` build deployable
without a server-side runtime.

Godot is also free (MIT) and supports GLB and web exports, but moving this
existing browser implementation to Godot would require rebuilding gameplay and
validating its separate web-export pipeline. Babylon.js is the lower-risk fit
for the current scope; Three.js is not used.

## Repository baseline and deployment

- The inspected `main` baseline has a full design bible and Phase 1 build in
  `/game3/`. The prior `/game2/` directory was removed before this baseline;
  its `GAME-BIBLE.md` and the earlier `/game/README.md` were consolidated into
  the current design bible.
- The current `/game/` is the public games landing page and shop, not the
  playable prototype. It remains unchanged. `/game3/` and its assets also
  remain unchanged.
- Vercel serves the repository root as static output, so `/game/dev/` is
  reachable at `/game/dev/` without editing deployment configuration or the
  existing `/game/` route. The site replacement is deliberately deferred
  until the replacement game is complete and verified.
- The runtime assets needed by this build are included under `/game/dev/`.
  Original, full-size source GLBs remain in `/game/dev/assets/models/originals/` and are
  not duplicated here. No music files are included.

## Included prototype systems

- Babylon.js scene, third-person camera, quality settings and procedural world
  geometry for the meadow and first forest level.
- Keyboard/mouse, touch, Xbox and PlayStation input paths with dynamic prompt
  glyphs.
- Browser smoke testing reached Lesson 1 and confirmed WASD changes the
  player's position. A Babylon shadow-map crash caused by registering
  `TransformNode` roots as casters is fixed; the helper now registers their
  descendant meshes. The retest had no JavaScript errors, but this is not
  hardware, controller, or performance certification.
- Browser QA verified the Level 1 boss completion advances to Level 2 at the
  forest path start, Level 2 loads its three-enemy encounter and Quiet Grove
  objective, clearing the encounter enables grove restoration, and completion
  persists across the save. Legacy saves with a cleared Level 1 migrate to
  Level 2. Music streaming still logs the documented unavailable-source
  warnings; no JavaScript runtime errors were observed during these checks.
- Local save/settings, title screen, HUD, cutscene/dialogue, training,
  exploration, combat, pickups, checkpoints, and the first boss encounter.
- Level 2 forest path, encounter, completion objective, save flag, and grove
  restoration scene. The second stage is intentionally small and does not
  complete the rest of the 41-level Whispering Woods realm.
- Merchant interactions for the prototype's local items, weapon upgrades and
  broken-heart-to-SYN trade.
- Metadata-only shuffled soundtrack logic and synthesized sound effects.

These are prototype systems. Controller mappings have not been verified on
physical Xbox or PlayStation hardware, and gameplay has not been performance
certified on real desktop or mobile GPUs.

## Asset and rigging assessment

All eight delivered source GLBs were inspected: each has zero glTF skins and
zero animation clips. They are unrigged source models.

The existing optimized runtime copies are different: `LIL_SYNN`, `GIRL` and
`SHADOW_MAN` each contain a generated single skin and four animation groups.
They are prototype auto-rigs, not approved final character rigs; their
deformations and animation quality need artist review and proper re-rigging.
`CAT`, `THE_KEEPER`, `THE_SHARDWRIGHT`, `DRAGON` and `WHALE` have no skin or
animation clips in the runtime copies. They currently rely on limited
procedural motion. A production game needs character-appropriate rigging and
authored locomotion, expression/secondary motion, combat, and cinematic
animations wherever those characters act on screen. The non-humanoid models
need suitable creature rigs rather than a humanoid skeleton.

The source assets should be preserved as provided. The current runtime
optimizations and three generated humanoid rigs do not satisfy the final
animation requirement.

## Music limitations

- `/game/dev/tracklist.json` is metadata only; it contains no audio. The deleted
  `/game/audio/music/` directory and `/game/audio/tracks.json` have not been
  restored, and music is not hosted in this folder.
- The inherited player shuffles its track metadata and excludes the configured
  ending track. The opening track remains unset. The metadata identifies
  **"Rescue You (Acoustic)"** as the ending track, but the complete ending and
  its playback trigger are not implemented in this prototype.
- The inherited direct Google Drive stream has a documented cross-origin
  browser CORS failure, so soundtrack playback is not verified and should be
  treated as unavailable in this build. Public artist-service links do not by
  themselves provide an authorized, full-track, audio-only source that can be
  automatically shuffled by this game. A compatible source/playlist and
  required platform approval are still needed; do not bypass service playback
  restrictions or copy audio into GitHub.

## Not implemented yet

- Realms 2-9, the remaining 367 levels, the other eight realm bosses, the full
  Pink Whale hub, secret worlds, full memory/side-quest content, and the final
  Dragon/Mirror/reunion/concert sequence.
- Production character rigs and animation clips for all eight models.
- Mounts, creature riding, the attacking-mount catalogue, and a working
  mounted traversal system.
- The full premium store, account/wallet synchronization, purchases, and
  integration with the existing `/game/shop/`. The in-game premium-store view
  is a placeholder; no purchase can be made from this prototype.
- Full catalogue inventory/equipment effects, long-term progression balance,
  cloud saves, the opening music choice, and a verified monetized music source.
- Final browser/device accessibility, performance, compatibility, and
  controller QA.

Do not replace or delete `/game/`, `/game2/` history, `/game3/`, or their live
assets based on this Phase 1 prototype.

## Firefox-only performance path (2026-12-04 ~11 PM PT)
The owner's lag is Firefox-only (Windows, AMD Radeon iGPU; Chrome/Edge fine). `js/gfx.js` has `isFirefox`; Firefox-only behaviour: engine without MSAA/stencil and with an opaque canvas, `FF_DPR` = 1 (max 1 device px per CSS px on every preset), governor gated 2 s over / 4 s under budget with fixed scale steps (`FF_STEPS`), skeletons use uniform bone arrays (`actors.js`, `useTextureToStoreBoneMatrices=false` when it fits). CSS: `html.ff` / `body.ff` (added in `createEngine()`, after the access gate) turns off every `backdrop-filter` and the title's background-position animations. Rule for new UI: never put `backdrop-filter`, animated `filter`, or animated `background-position` over the live canvas without an `html.ff` fallback; animate with transform/opacity. Draw-call helpers (all browsers): `enemyTpl()` / `mergeIntoParent()` in `entities.js`, instanced blob shadows (`G._blobTpl`), small-prop LOD culling (`setupPropCull`/`refreshPropCull`, LOW/MEDIUM), merged flower field (`Tex.flowerAtlas`).


## Start sequence + animated title art (2026-12-05)

- `js/intro.js` (classic script, before the game modules): PLAY NOW button → intro video (Supabase Storage
  `game-media/rth-intro-1080.mp4`, has music so never in the repo) → WebGL title background + header → access gate.
  `main.js` adds `body.rth-in` after the code, skips `scene.render()` while the art covers the title, and calls
  `RTH_intro.hide()` when the game starts (layer destroyed, WebGL context released). `audio.js` adopts `window.__rthAC`.
- Assets in `assets/title/`: `bg-wide*.webp`, `bg-tall*.webp` (art + `-half` for small screens), `bg-*-mask*.webp`
  (lossless: R silhouette, G distance-to-silhouette falloff), `header*.webp`, `play-now*.webp`. Masks were built in the
  sandbox from the art (dark-pixel component of the figure + hand polygons for the hood/pupil split; rembg models
  failed on this art). Build scripts live outside the repo (`work/title-build/`).
- Loop maths: every term uses `ph = (t mod 16)/16` through sin/cos(2πk·ph) or `fract(4·ph)` with crossfade weights that
  are 0 at each reset, so t=16 s renders exactly t=0. Head/hand are a smooth global warp (no cut-out layer).
- Not verified on the owner's Firefox/AMD iGPU PC or Moto G.


## Graphics pipeline + quality tiers (2026-12-13, owner log 153)
- `js/graphics-pipeline.js` is the one place for tier logic (`tier()`, `autoCap()`), SSAO2 (`syncSSAO`, created before the DefaultRenderingPipeline; geometry buffer, `renderListPredicate` keeps only occluders within ~38 m), IBL (`loadIBL` at boot so `freeNew` never frees it; `levelAtmosphere` picks HDRI vs the sky probe per level and follows the daynight sun), `motes()` (one ParticleSystem for the session; colour gradients, not size gradients: size gradients REPLACE the size), `WindPlugin` (MaterialPluginBase, `CUSTOM_VERTEX_UPDATE_WORLDPOS`, height weight from `positionUpdated.y`), `rockPBR`, `scatterFerns` (thin instances per 32 m chunk + LOD null).
- `js/vfx.js`: every effect is pooled or a single reused TrailMesh (`reset()` + `start()` per use). `FX.burst` forwards to it.
- Gotchas: `pkill -f "node gfxui"` in a sandbox shell kills the shell itself (its own command line matches); use `kill $(pgrep -f "^node gfxui.mjs")`. Texture `.clone()` and a second `new Texture(sameUrl)` share one GPU copy (Babylon URL cache), so `texMB` over-counts; `texUniqueMB` (main.js perfStats) counts GPU copies once.
- KTX2 / Basis is in the vendored babylon.js but no transcoder is vendored; textures stay webp (decoded to RGBA8 on the GPU, so memory is width x height x 4 x 1.33 either way). The budget is kept by tiering sizes, not by compression.
