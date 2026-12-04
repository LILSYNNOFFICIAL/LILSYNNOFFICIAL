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
