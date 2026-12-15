> **UPDATE 2026-12-14 ~7:55 PM PT: APPLIED, VERIFIED (headless) AND PUBLISHED** on the owner's word (README 156, HANDOFF top). This file and the .patch are kept as history.

# Graphics pass 2 — STOPPED, NOT APPLIED, NOT VERIFIED (2026-12-14)

**Status:** the owner said **HARD STOP** at 2026-12-14 5:09 PM PT. Work was cancelled mid-run. Nothing from this pass is in `game/dev/js` or the live `/game/`. The diff is saved here only so it is not lost:

- `graphics-pass2-wip-2026-12-14.patch` — 14 files, +156 / -49, against `game/dev/` (applies cleanly to main at `0412f63` with `git apply --check`).
- `graphics-pass2-wip-pass2.mjs` — the before/after screenshot harness the pass was using (would go in `game/dev/tools/tests/`).

**Do not apply this without the owner saying so.** None of the standing checks (verify start / levels / ctxloss, gfxui hud / gate / perf) were run on it, and no after-screenshots were judged.

## Why it was started
Owner, 2026-12-14 ~4:10 PM PT: "yes improve graphics i dont want to set it low and have bad graphics - no one would play." Goal: the **LOW tier** (Moto G 2025, Firefox + AMD iGPU PC) should look good, not hazy or grey, without breaking the GPU rules (texture memory ≤ ~293 MB, no new large textures, ~150k triangle budget, watchContext recovery kept, 2K + SSAO only on High).

## What the patch does (unverified)
| File | Change |
|---|---|
| `js/actors.js` | On the LOW tier, loads THE_KEEPER, THE_SHARDWRIGHT and DRAGON with textures capped at 1024 px (`importCapped`, temporarily lowers `caps.maxTextureSize`, one model at a time, after the leads). Aim: Shadow City L124 316 → ~284 MB. LIL SYNN, the Girl, Shadow Man and the Cat are never touched (owner rule 2026-12-13). |
| `js/daynight.js` | Rain / storm fog multipliers 1.7 / 2.1 → 1.45 / 1.75; "after rain / wet street" levels count as clear; overcast fog keeps the level's own hue (`cloudFog`) instead of neutral grey; fog floor 1.6 → 1.45 / far. |
| `js/gfx.js` | LOW far plane 220 → 245 m; `FOG_K = 1.45` fog floor; AUTO runtime probe hook; "LOW+" tiny glow layer (12–15 % render target, unsigned byte) for glow-flagged meshes only; render up to 1.25 dpr on LOW+. |
| `js/graphics-pipeline.js` | `tierLook()` per-level grade written once per build (contrast/saturation lift on LOW/MEDIUM, denser fog colour, fog density ×0.85 outdoors on LOW, stronger vignette on LOW); `autoProbe()` (AUTO only: LOW → LOW+ → MEDIUM on computers after steady frames, undone after ~5 s over budget; never Firefox+iGPU, never after context loss); `lowPlusWanted()`. |
| `js/materials.js`, `meadow*.js`, `world.js`, `realms.js`, `fresno.js`, `game.js`, `vfx.js` | Smaller tweaks: tree/leaf materials, thin-instance clones get their material, glowLow flags, dash trail turn-off, a projectile line split fix. |
| `tools/tests/verify.mjs` | Harness tweak (5 lines). |

## Open items it was meant to close (still open)
1. L124 Shadow City LOW texture memory 316.0 MB (> ~293 MB rule).
2. Dash trail still enabled ~60 frames after a dash.
3. Low tier reads grey / hazy (Shadow City especially); High meadow has blocky trees, flat leaves, a dark LIL SYNN, 598k triangles.
4. Triangles over 150k on every preset.

## To resume (only on the owner's word)
1. `git apply game/dev/docs/handoff/graphics-pass2-wip-2026-12-14.patch`, move `graphics-pass2-wip-pass2.mjs` to `tools/tests/pass2.mjs`.
2. Run verify (start, levels, ctxloss) + gfxui (hud, gate, perf, texlist) + pass2 before/after shots on LOW 800x360 and HIGH 1440x900.
3. Judge screenshots, then `bash game/dev/tools/publish.sh`, stage specific paths, commit as LILSYNNOFFICIAL, push (never force).
