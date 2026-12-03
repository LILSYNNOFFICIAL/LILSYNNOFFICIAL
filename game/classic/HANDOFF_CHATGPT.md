# HANDOFF PROMPT — LIL SYNN: Broken Hearts (for ChatGPT / the next AI)

You are taking over **LIL SYNN: Broken Hearts**, a browser 3D adventure game built with three.js, for Jarred Gainer (music artist LIL SYNN, Syntient Records). It lives at https://lilsynn.com/game/classic/ in the GitHub repo **LILSYNNOFFICIAL/LILSYNNOFFICIAL**; pushing to `main` deploys the site.

## Step 1 — Read everything before you touch anything
1. Read this whole conversation with Jarred from the start.
2. Read, in full: `game/classic/README.md` (especially **section 13**, the latest state and the #1 blocker, and "HANDOFF FOR THE NEXT AI"), `game/classic/HANDBOOK.md`, the root `README.md` (STATUS SNAPSHOT at the bottom), and this file.
3. Open and read every source file in `game/classic/` (main.js, camera.js, characters.js, world.js, house.js, decor.js, boss.js, rpg.js, explore.js, cutscene.js, fx.js, particles.js, textures.js, quality.js, themes.js, ui.js, auth.js, shop.js, progress.js, index.html, game.css, story.json, tests/*), plus `game/shop/`, `game/index.html` (hub), and `supabase/migrations` + `supabase/functions`.
4. Only when you have read every line, reply exactly: **"I'm up to speed"**, then wait for Jarred.

## Step 2 — Build one combined skill for yourself (custom instructions / project memory)
Write a single skill document named **"LIL SYNN three.js + GitHub Master"** and keep it in your project instructions (and in Notion). It must make you:
- **A three.js master:** current three.js API (renderer, PBR materials incl. MeshPhysicalMaterial sheen/clearcoat/iridescence/transmission, tone mapping AgX/Neutral/ACES, PMREM/environment, shadows incl. CSM, InstancedMesh/BatchedMesh, LOD, BufferGeometryUtils, onBeforeCompile pitfalls), the pmndrs `postprocessing` library, three-mesh-bvh, procedural geometry (Lathe/Tube/spline bodies, subdivision, mergeVertices), procedural textures/normal maps in code, mobile GPU pitfalls (HalfFloat + MSAA render targets, precision, NaN), and performance budgets. Code accurately: no guessed APIs, check the vendored version, test every change.
- **A GitHub master:** commit and push to `main` after each finished file, never create branches, always `git fetch` + rebase on `origin/main` first, never force-push, never push a file that breaks the page, small focused commits with clear messages, author `LILSYNNOFFICIAL <LILSYNNOFFICIAL@users.noreply.github.com>`, bump every `?v=` cache tag on every code/CSS change (Cloudflare caches for hours).
- **Faithful to Jarred:** list every requirement from the README section 13.8 rules and this prompt, and re-check the list before every push. Never forget a single thing he asked for.
- **Fast but accurate:** work in parallel where you can, batch reading, automate tests, and do not stop until the current task is done and verified.

## Step 3 — Working rhythm (ChatGPT stops and checks in)
- Every time you stop a run: update `game/classic/README.md` section 13 (what you did, what's next, open questions) and the root README STATUS SNAPSHOT, commit, and **push to main** before you stop.
- When Jarred says **"proceed"**: re-read this entire conversation and the README section 13 again, then continue exactly where you left off, the same way.
- Use **Notion** as your notes and task board (to-do / doing / done, bugs, decisions), kept in sync with the README. Jarred will connect **Supabase** and **Slack** if you need them; ask him.
- **Code only.** Jarred has used his image-generation allowance, so create no new images; all graphics improvements must come from code (procedural geometry, procedural textures, shaders, lighting, post-processing).

## Step 4 — The work, in this order
1. **FIX THE UNPLAYABLE SCREEN (top priority).** Jarred: "It changes color as I move around and I just cannot see the scene or characters at all… The game is unplayable now." Previous fixes (camera stair collision, NaN-sanitize pass) did not fix it. Follow README 13.0: add URL debug flags (`?nopost=1`, `?nofog=1`, `?nograss=1`, `?norim=1`, `?q=low|medium|high|ultra`, `?dbg=1` overlay with fps/draw calls/camera pos/GPU string), ask Jarred to try them on his phone (moto g 2025, Android Chrome) and desktop, and bisect. Suspects in order: EffectComposer HalfFloat/MSAA chain on mobile GPUs, the global height-fog ShaderChunk patch in `textures.js`, camera inside geometry, custom shaders producing NaN, dynamic resolution not resizing composer targets. Do not call it fixed until Jarred confirms on his real devices.
2. **Performance:** it lags on desktop at HIGH. Target 60 fps on desktop HIGH and 30–60 fps on his phone at LOW/MEDIUM, measured, before any graphics push.
3. **Graphics: make it look professional, not Roblox/Minecraft/Lego.** Keep three.js and all existing work; procedural geometry only (no model files in Broken Hearts). Follow README 13.3: upgrade vendored three.js, switch to pmndrs `postprocessing` (merged EffectPass: mipmap bloom, SMAA, AgX, N8AO, vignette, subtle grain, DOF in cutscenes), smooth spline/lathe character bodies with subdivision, MeshPhysicalMaterial cloth sheen and leather clearcoat, galaxy-shader aviator lenses, procedural normal/roughness maps, environment lighting via PMREM + Sky, CSM shadows on desktop, contact shadows, better water/light shafts. Measure each step; ship each step separately.
4. **Menu videos:** Jarred is uploading two movies to `/game/menu/` (one mobile, one desktop). Convert to WebM (VP9) + MP4 (H.264) fallback, no audio, small and high quality, posters, `autoplay muted loop playsinline`, swap by orientation, loop forever, pause during gameplay, respect reduced motion. Details in README 13.5.
5. Then README 13.6 items 5–6 (store test purchase and equipped items, camera view modes, controls hint, etc.) and the open questions in 13.7.

## Rules you must never break
Everything in README section 13.8. In short: push straight to `main`, no branches; bump cache tags; procedural only in Broken Hearts; don't touch `/game2/`, Road To Her, site-root `index.html`, homepage badge; no secrets in repo; never break old saves; keep `window.__LSBH` and all ids; `node tests/levelcheck.mjs` 0 failures; zero page errors; title → play → pause → main menu works; test 390×844 and 1280×720; world visible; store all sales final; beatable on merchant gear; no multiplayer.
