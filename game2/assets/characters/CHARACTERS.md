# Road To Her: lead characters (locked)

**Source models:** Jarred's own character models, made with triverse.ai. Owned by Jarred / SYNTIENT RECORDS. Their look is locked. The game files are reduced and rigged from them without any redesign.
**Animations:** Quaternius *Universal Animation Library* (Standard), CC0. Clips were retargeted onto each fitted skeleton by copying world-space bone rotations and then baking.

Shared contract for all four (see `js/characters/character.js`): glTF 2.0 binary, Y-up, meters, faces +Z, origin at the feet, one skinned mesh with one PBR material. Textures are WebP at 2048 inside the GLB (`EXT_texture_webp`, which three.js supports). Clip names are lowercase. Single-frame previews are in `rth/characters/final_shots/` (build workspace, not in the repo).

## Pipeline
1. The source GLB (Draco, ~1.5M tris, 4K textures) is decoded, welded, and collapse-decimated with UVs kept. It is scaled to its target height, its origin moved to the feet, and it faces +Z.
2. Humanoids: the Quaternius UAL skeleton (fingers removed, hands rigid) is fitted to the body landmarks. Skin weights come from distance to the bones, because these meshes are a single fused shell with the arms touching the body, so Blender's bone-heat weights fail on them. The arm and body surfaces are ripped apart below the armpit so the hands don't drag the hips. Head-worn parts (glasses, hood, hat) are rigid on the Head bone.
3. Clips are baked per frame. In locomotion clips (walk/run/sprint/jump/fall/land/crouch_walk/walk_formal) the upper-arm swing is damped to keep the fused sleeves from tearing.

## lil-synn.glb
- 1.80 m, 50,000 tris, 22 joints, 2 textures (albedo + metal/rough) WebP 2048, 4.5 MB.
- Clips (29): idle walk run sprint jump fall land dodge attack attack_jab attack_sword cast cast_enter cast_idle hit hit_head death talk interact pickup push crouch_idle crouch_walk sit_idle dance kneel_interact walk_formal swim swim_idle.
- Notes: the hood, mask and glasses are rigid on Head, and the chain pendant rides on the chest. In the source mesh the arms are fused to the hoodie sides. They are split below the armpit, and the arm joints were fitted to the measured sleeve centres. Walk is clean. On big run/sprint back-swings a small dark open seam can still show behind the shoulder. Arm swing in locomotion is damped to 45%. The decimated mesh holds the source detail well, so no normal bake was needed.

## girl.glb
- 1.68 m, 50,000 tris, 22 joints, 2 textures WebP 2048, 4.8 MB.
- Clips (29): same set as lil-synn.
- Notes: hair and face are rigid on Head from the jaw up. Long hair below the shoulders follows the upper spine. The dress below the waist is weighted smoothly: 45% to the pelvis and the rest blended between the thighs/calves (no calf-sharp weights), so the skirt swings with the legs instead of splitting between them. The model's feet stand off-centre (right foot 8 cm out, left 2.5 cm in), and the leg bones follow the real feet. Shoe soles are ripped from the floor-length hem. Limits: idle, walk, talk, interact and cast read well. Run/sprint/jump strides pull the high-low hem and show small torn patches at the dress sides by the hands and under the lifted foot. For the companion, walk or a slowed run is safest. A cloth sim or a split skirt mesh would be the real fix.

## shadow-man.glb
- 2.00 m including the hat, 50,000 tris, 22 joints, 2 textures WebP 2048, 5.6 MB.
- Clips (29): same set as lil-synn.
- Notes: the hat and grin are rigid on Head. The peacock-feather wand is rigid on hand_r and ripped free of the body so it never stretches. The right arm copies the clips at reduced strength (upper arm 50%, forearm 45%, hand 20%) so the wand stays roughly upright: it reads like he is carrying it. As a result his right-handed punches are subdued, so use cast/attack_sword for him. The smoke wisps are part of the mesh and follow the nearest bone. Limits: on run back-swings the left sleeve shows a small dark seam where it is ripped from the torso below the armpit. No FX are baked in, so the purple glow and smoke still need runtime FX (the old shadow-fx.js idea).

## cat.glb
- Maine Coon scale: 0.45 m sitting height. 40,000 tris, 23 joints in a custom quadruped rig: hips, spine1, chest, neck, head, a tail chain tail1-6, and front and hind legs (up/lo/paw for each side). 2 textures WebP 2048, 3.5 MB.
- Clips (3, keyframed procedurally for the sitting pose): sit_idle (96 f loop: breathing, lazy tail swish along the floor, small head drift), look_around (120 f: head and neck turn ±35° and back), tail_flick (30 f: the tail tip lifts and flicks).
- Notes: the glasses, hood front and ears are rigid on head, and the crown chain pendant is rigid on chest. The model is sculpted sitting, with the hoodie fused to the body, so there is no stand-up or walk clip: lifting the haunches would tear the hoodie and fur. For a walking cat, a standing variant of the model would need to be made and rigged. Leg bones exist (front paws can be keyed for a paw-lift or wave), but no clip uses them yet.
