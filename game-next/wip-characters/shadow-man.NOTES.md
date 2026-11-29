# SHADOW MAN — NOTES

## Output
- `/workspace/work/rth/characters/shadow-man.glb` (1.1 MB, glTF 2.0 binary, Y-up, meters, faces +Z, origin at feet)
- `/workspace/work/rth/characters/shadow-fx.js` (optional runtime look: smoke-noise violet emission, fresnel rim, wispy alpha edges, dissolve for `vanish`, drifting smoke sprites, neon boost for feather/grin)
- Build script (re-runnable, headless Blender): `shadow-man.build.py`; preview render script `shadow-man.shot.py`; working copies in `shadowwork/`
- Preview: `shots/shadow-man.png` (Cycles CPU, head/shoulders close-up, idle frame 10)
- Run: `build/bl.sh -b --python shadow-man.build.py` (Blender 4.3.2 extracted to /tmp/blroot by the LIL SYNN worker; /tmp is not durable, so re-extract if it's gone)

## Sources / licenses
- Body + skeleton + animations: Quaternius **Universal Animation Library [Standard]**, `UAL1_Standard.glb` (mannequin mesh + 65-joint UE-style humanoid skeleton). **CC0 1.0**. Local copy: /workspace/work/rth/charwork/ (fetched by another worker). Credit optional: Quaternius (quaternius.com).
- Fedora, band, peacock feather, grin: modelled procedurally in the build script (original, no third-party asset).

## Contents
- Clips (lowercase, from UAL): idle (Idle_Loop, 2.50 s), walk (Walk_Formal_Loop, 1.33 s), talk (Idle_Talking_Loop, 2.92 s), beckon (Interact, 2.00 s, an approximation of beckon), vanish (Death01, 2.38 s; pair it with `fx.setDissolve(0→1)` so it reads as melting into smoke, not dying), point (Spell_Simple_Shoot, 0.50 s, a one-arm forward thrust used as point)
- Tris: 14,723 total (body 13,743; hat 500; feather 336; grin 144). 1 skin, 65 joints.
- Materials: M_Shadow (near-black violet, low violet emissive), M_Fedora (black), M_HatBand (violet emissive), M_Feather (teal/blue emissive), M_FeatherEye (violet emissive), M_Grin (white emissive). The hat, feather and grin are bone-parented to `Head`.
- Height: body ~1.88 m, top of hat ~2.0 m. Torso/limbs are thinned 20% front-to-back to make him slimmer.

## Known gaps
- Silhouette is still the mannequin build: thinned only front-to-back, not side-to-side. Tall/slender is only partly there.
- The grin is one thick white crescent. It has no teeth geometry and is not yet "wide sharp" enough.
- Wispy edges exist only through shadow-fx.js. The GLB alone is a solid dark-violet figure.
- beckon and point are stand-in clips, not made for these actions.
- Not checked in the three.js Playwright harness. The only check was the Blender Cycles render.

## STATUS (06:02 PST, 2026-11-29)
- DONE: GLB exported and checked (6 clips, bounds, tris); fx module written; notes.
- NEXT: (1) side-to-side slimming by scaling vertices toward their bone axis using weights, and longer legs/arms by scaling the thigh/calf/upperarm bones in edit mode; (2) wider and sharper grin with tooth notches (a zigzag strip); (3) a stronger peacock feather (several thin blades plus the eye); (4) check shadow-fx.js in the Playwright three.js harness; (5) replace beckon/point with custom keyed arm poses layered on idle.
