# ROAD TO HER — character runtime GLBs (for game4 integration)

None of this is in the repo. Nothing was committed or pushed.

## Files
| file | what | tris | bones | textures |
|---|---|---|---|---|
| LIL_SYNN.glb | new retopo LOD0 (from the 1M-tri original), baked maps | 72,456 | 22, Mixamo names (`mixamorig:Hips` …) | 2048 webp albedo / normal / ORM (4K PNG masters in ../tex/) |
| LIL_SYNN_LOD1.glb | optional far LOD, same rig and clips | 20,000 | 22 | same |
| GIRL.glb | **current runtime mesh** (not retopo'd), new clips only | 60,000 | 17 (`root spine chest neck head upperarmL…`, unchanged) | 2048 webp albedo / MR |

All are Draco + EXT_texture_webp (same as current runtime). gltf-validator: 0 errors.
Bind pose = A-pose. Clips: `Idle` (3.47 s loop: breathing, slight sway, weight on the left hip, arms down with soft elbows), `Walk`, `Run`, `Attack`. Arms are down in every clip, so the A-pose never shows.

## Drop-in test (local copy of game4 in /tmp, repo untouched)
Both files were copied into game4/assets/models/runtime/. With game4's existing actors.js unchanged:
- heights 1.80 / 1.68
- Idle plays by default
- hands at about 0.84–0.90 m, shoulders at about 1.37–1.39 m (arms down)
- 0 console errors

Screenshots are in /workspace/work/rth-shots/: 81_gameplay_, 81_girl_idle_, 81_lilsynn_idle_1920x1080.png.

## Integration todo (game4 code)
- `game.js attachWeapon()` looks up `bone('handR')`. The new LIL SYNN rig calls it `mixamorig:RightHand`, so the mic currently falls back to floating near the hip (you can see it in 81_lilsynn_idle). Map the name and re-tune the weapon offset and rotation, because the bone axes differ.
- The Girl's bone names are unchanged, so `tieBow()` on `head` still works.
- Optional: hook up LIL_SYNN_LOD1.glb as a distance LOD.

## Do NOT use
- ../glb/LIL_SYNN_game.glb from the crashed run. Its export moved connected bones twice, so the joints sit up to about 0.9 m off. It looks fine in the bind pose, but it tears as soon as any bone rotates. This is fixed in scripts/export2.py: the whole armature now moves once.

## Still open
- Girl full retopo and 4K bake: not finished (the proxy has holes in the back of the dress and faceted hair).
- Mixamo animation clips: these need the owner's Adobe sign-in. The LIL SYNN rig already uses Mixamo bone names.
