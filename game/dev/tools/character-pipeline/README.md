# Character pipeline (Blender, headless) — how the new models in assets/models/next/ were made

Run with Blender 4.x in background mode: `blender -b -P <script>.py -- <args>`. Scripts take positional args (shown in each file's first comment when present). These are working scripts from one session, not a polished tool; read a script before running it.

## Stages, in order
1. **Inspect / proxy** — `dump.py` (print mesh/bone stats), `mkproxy.py` (drop small loose components), `proxy_vox.py`, `voxsdf.py`, `proxy_occ.py`, `proxycol.py`, `proxy_L.py`, `add_proxy.py` (make a clean watertight proxy from the source scan/AI mesh; albedo is stored sRGB, converted to linear).
2. **Repose to A-pose** — `joints_L.py`, `labels_L.py` (find joints, label body parts), `repose_L.py`, `repose2_L.py` (pose to bind pose; hands = components below a Z threshold), `build_hi.py` (reposed high-poly .blend from glb + posed npz). `Lcommon.py`, `Ltab.py`, `rlib.py` are shared helpers.
3. **Retopo** — `retopo.py`, `retopo2.py` (Quadriflow to a target face count, outputs LOW object with UVs), `crease.py`, `uvdraw.py`, `uvimg.py` (UV checks).
4. **Bake** — `bake.py` (high → low: albedo/normal/AO passes; args hiblend lowblend prefix passes cfg).
5. **Rig + skin** — `rig.py` (Mixamo-named skeleton from joints.json), `fixw.py`, `fixw2.py` (weight fixes), `bendtest.py`, `posetest.py` (deformation checks).
6. **Animate** — `an1.py`…`an6.py` (Idle / Walk / Run / Attack authoring passes), `relax_anim.py` (**arms-down clips on the A-pose rig — this is the fix for the girl's arms-out pose**), `animcheck.py` (render frames from set views to check).
7. **Export / game build** — `make_game.py`, `export.py`, `export2.py`, `post.py` (glTF export, Draco, webp 2048 textures, LOD1). Note: `glb/LIL_SYNN_game.glb` from an early export is BROKEN — never use it.
8. **Quality gate** — `gate_render.py`, `gate_sheet.py`, `sheet.py`, `render_blend.py`, `render_sel.py`, `render_wire.py` (turntable, wireframe and clay renders composed into contact sheets). A model passes only if the sheets show no holes, no faceting, clean hands/hair and correct proportions.

## Results
- `LIL_SYNN.glb`: PASSED gate. 72,456 tris, 22 Mixamo bones (`mixamorig:*`), 2048 webp, Draco. `LIL_SYNN_LOD1.glb`: ~20k tris, use on LOW.
- `GIRL.glb`: ~60k-tri mesh with re-authored arms-down Idle/Walk/Run/Attack. Her full retopo and 4K bake are NOT done: the 275k-tri attempt had holes and faceted hair and was rejected.
- Neither model is wired into the game. `js/game.js` `attachWeapon()` looks for bone `handR`; the new rigs use `mixamorig:RightHand`. Map it and retune offset/rotation or the mic floats at the hip. Load them in `js/actors.js`.
- Mixamo auto-rig/animations would need the owner's Adobe ID (not available).

## Re-skin of the runtime leads (2026-12-04) — `reskin_*`
Fixes "LIL SYNN tears and wobbles when he runs like his legs are broken" without changing the look (same textures, same material, same mesh surface; 17-bone rig and clip names kept).
- Cause: (1) the auto-rig's Walk/Run clips bent both KNEES BACKWARDS (shin swung forward of the thigh) and hyper-extended the elbows; (2) the auto weights put LIL SYNN's hands on the thigh bones (hands rest against the hips) so every arm move (Attack, run swing) stretched the sleeve/hand down to the hip; (3) the retopo mesh is one closed surface where the puffy sleeves and hands are fused to the hoodie flank/hips, so any arm swing stretched a web.
- Fix: `reskin_dump.py` (Blender: dump mesh/uv/normals/weights/bones to npz) -> `reskin_weights.py` (native numpy/scipy: weld, geodesic region labels torso/arms/legs, cut arm-vs-body below the armpit and cap the openings with flat-colour fans, bone assignment + 30-step graph diffusion, 4 influences, normalized) -> `reskin_rebuild.py` (Blender: rebuild mesh, re-author Walk/Run with correct knee/elbow/foot motion, keep Idle/Attack, export GLB Draco + same webp textures).
- Blender on this aarch64 sandbox: x86 Blender 4.2 via qemu-user (`reskin_blender_arm64.sh`; needs `setarch -L` so guest pointers stay 47-bit, plus libc6:amd64 and X/GL libs :amd64).
- Check renders: `reskin_view.html` + `reskin_rigshot.mjs` (Playwright; serve a dir containing view.html and a `gamedev` symlink to game/dev).
- Known limit: Walk and Run play with different speedRatios in js/actors.js, so during the walk<->run blend their leg phases drift; syncing the two groups' normalized time in actors.js would remove the remaining blend wobble.
