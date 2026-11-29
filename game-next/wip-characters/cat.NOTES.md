# Cat companion (black Maine Coon, hood + pink sunglasses) — NOTES

## STATUS (2026-11-29 06:04 PST) — UNFINISHED, paused on timebox
**Not delivered yet:** `cat.glb`, `cat-fur.js`, `shots/cat-*.png`. Only a WIP base-body silhouette exists.

Done:
- Read spec (LIL SYNN GAME §4.2, GAME ART §4) + refs (stoop-with-the-cat, cat-on-the-ledge): cat wears a full black HOODIE (hood up, ears poking through the hood), pink round/aviator sunglasses with galaxy lenses, gold crown chain pendant; very long layered black fur, huge plume tail, big chest ruff, cheek fluff.
- Evaluated CC0 base: Vuena `animal_cat.glb` (CC0, github.com/Vuena/free-low-poly-animals-cc0) — REJECTED as a base: chibi toy style (big head/eyes, orange tabby), only 19 bones / 2 tail bones. Spec says never toy-like. Copy kept at /workspace/work/work_cat/animal_cat.glb for reference only. Quaternius packs have no cat. Decision: build our own procedurally (no third-party mesh => no attribution needed).
- Tooling verified: no Blender/bpy (arm64). Python has numpy, scipy, scikit-image, trimesh, pygltflib, fast-simplification (pip installed). three@0.170 + @gltf-transform installed in /workspace/work/work_cat/node_modules (symlinked into catwork/). CC0 HDRI: Poly Haven `studio_small_09_1k.hdr` (CC0) at catwork/env.hdr.
- `catwork/body.py`: SDF (smooth-union capsules/ellipsoids: torso, chest, haunch, neck, skull, muzzle, cheeks, ears, 4 legs w/ paws, 4-seg tail) -> marching cubes @5 mm -> Taubin -> decimate to 10k tris. Output `catwork/body_wip.glb` / `.npz`. Dims OK: length 0.90 m incl. tail, head top 0.50 m (ear tips), shoulder ~0.33 m, faces +Z, feet at y=0.
- Harness: `catwork/view.html` + `catwork/shot.mjs` (usage: `cd catwork; LD_LIBRARY_PATH=/workspace/work/libs/usr/lib/aarch64-linux-gnu node shot.mjs <file.glb> <azimuthDeg> out.png`; `&keepmat=1` URL param not yet wired into shot.mjs). Works headless (~20 s).

Known issues in WIP body (see catwork/wip_body.png, current = 3/4 view, 14k tris, grey preview material):
- Shading fixed in viewer (computeVertexNormals + key/hemi light); still write NORMAL attr in the final GLB.
- 3-4 long thin SPIKE artifacts sticking out of the mid-torso (z≈-0.02..0.05, under belly + one up through the spine). Persist at 14k tris + 40 Taubin iters, so likely from marching cubes/decimation creating a few degenerate long triangles, not the SDF. FINDING (06:0x): the long edges (max 0.23 m) already exist BEFORE decimation, right after marching_cubes+Taubin, so the culprit is Taubin smoothing on a few non-manifold MC vertices (or MC itself). body.py currently culls faces with edges >3 cm, which leaves holes (fill_holes fails) — REVERT that cull line. Real fix: run `trimesh.repair`/merge_vertices + keep largest component BEFORE Taubin, or smooth the SDF grid (scipy.ndimage.gaussian_filter, sigma 1) instead of Taubin. Earlier idea: check mesh BEFORE decimation (export raw MC mesh) to locate; then drop faces with edge length > 2 cm / remove non-manifold slivers, or use trimesh.remesh/`fast_simplification` with lower aggressiveness.
- Hind leg reads a bit crouched; muzzle a little short; tail too thin (fur cards will carry the plume volume anyway).

## NEXT STEPS (in order)
1. Fix normals + artifacts; tune silhouette vs refs (deeper chest, bigger ruff volume, slightly larger head-to-body for charm, not chibi).
2. Skeleton (~32 bones): root, hips, spine1-2, chest, neck, head, jaw, ear_L/R, tail1-6, per leg upper/lower/foot x4. Skin weights = distance-to-bone-segment falloff, top-4, normalized, Laplacian-smoothed.
3. Fur: procedural 1024 alpha strand-clump atlas (PIL/numpy), ~2.5-3k curved 3-segment cards (≈18k tris) sampled on the surface, density/length by region (ruff 6-8 cm, cheeks, britches, tail plume 8-12 cm radial, ear tufts/lynx tips, body 3-4 cm); cards copy skin weights of root point. Body material: near-black albedo with variation, rough 0.55, KHR_materials_sheen (cool blue-violet sheen) so black isn't a flat silhouette. alphaTest cutout.
4. Optional runtime shells: `cat-fur.js` adds N shell copies of the SkinnedMesh (onBeforeCompile normal extrusion + noise discard). GLB must look good without it.
5. Hoodie: thick-shell SDF `abs(body_sdf-0.015)-0.006` intersected with shoulder/chest/neck/hood region, face opening cut, ear holes; black cotton (rough 0.85). Drawstrings + small gold crown pendant.
6. Sunglasses: pink frame, bridge, temples to head; galaxy lens texture (procedural nebula+stars, slight emissive). Head-weighted 100%. Eyes/nose/whiskers (thin tapered strips).
7. Clips (procedural keyframes, 30 fps, in place): idle, walk, run, jump, sit, sleep, groom, play, hiss (+ point, pet if cheap).
8. Write glTF (pygltflib) w/ embedded PNG textures ≤1024 → `cat.glb`; verify ≤40k tris; screenshots side / 3/4 / sit / walk → `shots/cat-*.png`; fill sections below.

## Sources & licenses
- Own procedural geometry/textures (this repo) — no third-party mesh used so far.
- HDRI for preview only (not shipped in GLB): Poly Haven studio_small_09, CC0.
- Considered, not used: Vuena free-low-poly-animals-cc0 cat (CC0).

## Clip list / triangle count / texture sizes
TBD (not built yet).
