# HANDOFF: Shadow Man remake (for the next model / LLM)

Written 2026-12-05 10:45 AM PT by Hark. Owner (LIL SYNN) said 10:40 AM PT: "shadow man gen will need to be handed off to another llm".
Status: **NOT IMPLEMENTED** (nothing generated or rigged yet). Live /game still uses the old rigged `assets/models/runtime/SHADOW_MAN.glb`.

## What the owner wants (his words, 2026-12-05 10:35 AM PT)
- Use his new art. "i made the pen and book bigger" → the art with big props is `shadow_man/owner_frontback_BIG_PROPS.webp`.
- "the book needs to clearly say LYRICS, which it doesnt rn" → cover text must be crisp and readable in game.
- "the golden 'S' on his back is classic" → keep the gold S / $ emblem on the coat back exactly.
- Owner already approved rigging him into /game/dev (10:35 AM PT). Publishing to /game needs a separate owner OK after he sees renders.

## Source files in `docs/handoff/shadow_man/`
| File | What it is |
|---|---|
| `owner_frontback_BIG_PROPS.webp` | **Primary reference.** Owner art, front + back, big pen (staff) in his right hand, big book in his left. |
| `SM2_FRONT_white.webp`, `SM2_BACK_white.webp` | That art split, background removed, centred on white, 1024². Ready for image-to-3D multi-view (front + back). |
| `owner_turnaround_6view.webp` | Owner 6-view turnaround sheet (grey bg). |
| `owner_dark_{FRONT,BACK,LEFT,RIGHT,TOP,BOTTOM}.webp` | Owner 6 views on black, arms-out pose, SMALL props. Use for side/top detail only. Black bg fails Hunyuan "Detection failed": remove bg first. |
| `current_owner_glb_render.jpg` | Headless render of the earlier owner-supplied Hunyuan GLB (49,344 tris, 8K PBR, unrigged). Looks good, but the book has no readable LYRICS and props are fused to the body. That GLB is NOT in the repo (105 MB). |

## Generation notes (free tools only, owner rule)
- Hark used Tencent HY 3D Global (hy3d.tencent.ai), model 3DGeneration-V3.1, PBR, image-to-3D multi-view. Free tier ≈ 1–5 gens/day, jobs can queue 30+ min. Commercial licence on the free tier is NOT confirmed (owner must read it).
- NEVER mix poses across views in one multi-view job (mixing T-pose and arms-down produced extra hands on LIL SYNN). Front + back from the same sheet are the same pose: safe.
- Black/dark backgrounds fail detection. Use the white versions.
- Backup free option: Meshy free (100 credits/mo, CC BY 4.0 credit required).

## After generation (required pipeline)
1. **Split props.** Separate the pen and the book from the body mesh (Blender: select linked / bisect at the wrists). Body gets skinned; props are parented rigidly to the right-hand and left-hand bones so they never bend.
2. **LYRICS cover.** AI generators blur text. Paint a crisp "LYRICS" title onto the book cover in the base-colour texture (gold foil look, matching the S), or add a separate cover quad with its own texture. Check it reads at phone size (800x360 landscape).
3. **Keep the gold S on the back** intact through decimation and texture resizing.
4. **Rig.** `tools/character-pipeline/rig_hy.mjs` (gltf-transform + meshoptimizer + draco3dgltf; `node --max-old-space-size=6000`).
   Usage: `node rig_hy.mjs SHADOW_MAN RATIO OUT.glb SRC.glb TEXSIZE` — copies skeleton, nearest-vertex weights and Idle/Walk/Run/Attack clips from `assets/models/runtime/SHADOW_MAN.glb`. Set `MODELS=` env if not run from the repo.
   ⚠️ The new GLB is unscaled (~0.68 × 1.07 × 0.57) while the runtime rig is about ±2 × ±3 with a different origin: scale and align the new mesh to the runtime bind pose BEFORE weight transfer. Hunyuan textures are 8192 px: resize to 2048 (ultra/high) and 1024 (runtime/low) first.
5. **Tiers.** Write `assets/models/ultra/`, `high/`, `runtime/`, `low/` SHADOW_MAN.glb (Girl used 2K ≈1 MB for ultra/high, 1K ≈0.7 MB for runtime).
6. **Prove it.** Render Idle/Walk/Run/Attack with `tools/tests/materials.html?dir=ultra&only=SHADOW_MAN&anim=Walk&t=0.3` (headless SwiftShader is not owner hardware; say so). Show owner before any /game publish.
7. Purple aura VFX from the art is separate (NOT IMPLEMENTED, owner has not said yes).

## Repo rules (never bend)
Work only in `game/dev/`. Babylon.js only. No secrets/music in repo. Author `LILSYNNOFFICIAL <255895656+LILSYNNOFFICIAL@users.noreply.github.com>`, `git pull --rebase`, stage specific files, never force-push. After changes update HANDOFF NEWEST, README owner log, WORKLIST.
