<div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r160-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-2.0-990000?style=for-the-badge&logo=webgl&logoColor=white)
![GLSL](https://img.shields.io/badge/GLSL-shaders-5586A4?style=for-the-badge&logo=opengl&logoColor=white)
![Python](https://img.shields.io/badge/Python-asset%20tooling-3776AB?style=for-the-badge&logo=python&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-main-181717?style=for-the-badge&logo=github&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline%20ready-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
![Hark AI](https://img.shields.io/badge/Hark%20AI-coded%20by-FF5FBF?style=for-the-badge)
![ChatGPT](https://img.shields.io/badge/ChatGPT-assisted-74AA9C?style=for-the-badge&logo=openai&logoColor=white)
![Claude](https://img.shields.io/badge/Claude-advice-D97757?style=for-the-badge&logo=anthropic&logoColor=white)

# LIL SYNN - ROAD TO HER

**A magical 3D fantasy action-adventure powered by music.**
Collect hearts, turn them into pink magic with your microphone, and follow the song through the portal.

**▶ Play: [lilsynn.com/game](https://lilsynn.com/game/)** · Classic prototype: [lilsynn.com/game/classic](https://lilsynn.com/game/classic/)

</div>

---

## ✅ WHAT I NEED FROM JARRED (start here)

> Everything Hark is waiting on, in one place. Tick a box (edit this file, or just tell Hark) when it's done. Status key used in this whole README: **✅ DONE** · **🔨 IN PROGRESS** · **📋 PLANNED** · **❓ UNCONFIRMED** (needs Jarred's answer).

### A. Re-made character GLBs in A-pose (blocks clean animation: the current ones tear when they move)
- [ ] **LIL SYNN** in A-pose
- [ ] **The girl** in A-pose (yellow dress kept exactly; skirt will get spring bones)
- [ ] **Shadow Man** in A-pose, **peacock feather held out away from his body** (not touching the hat, arm or coat)
- [ ] **The cat** **standing on all fours, legs apart, tail straight out behind** (the current one is sculpted sitting and can never walk)

How to make each one (same look, only the pose changes):
1. Open **triverse.ai** → **Image Tools → "T Pose & A Pose"**.
2. Upload the character's existing reference PNG (the ones already in the Drive `3D` folder).
3. Choose **A-pose**: arms about 45° down, **not touching the body**, legs slightly apart, fingers apart if possible, nothing fused together. (T-pose is OK too; A-pose deforms better at the shoulders.)
4. Generate the 3D model from that posed image with: **Polycount 50K**, **Texture 2K**, export **textured GLB**.
5. Check it quickly: arms clear of the torso, the dress hem clear of the legs, the cat's four paws on the ground with space under the belly.
6. Drop the GLB (and the posed PNG) in the Drive **3D folder `1TjpeCDZpjUrLwwRl9MfOBbakwjdrO4PE`**, and tell Hark. Hark does the rest (§ Characters → "How Hark rigs a model").

Height doesn't matter (Hark rescales: LIL SYNN 1.80 m, girl 1.68 m, Shadow Man 2.00 m with hat, cat ~0.30 m at the shoulder). Don't pick 500K/1M polycount or 4K textures: they get cut back to 50K/2K anyway and only cost points.

### B. Triverse access for Hark
- [ ] Either an **API key**, entered through **Hark's secure form** (never paste keys in chat or in this repo), **or** let Hark sign in to triverse.ai in its browser (Hark asks for any login/code on its own form).
- [ ] If points run out, the **second Triverse account** (same way: secure form or sign-in).
- Pricing/points: **verify current terms** on triverse.ai; this README doesn't assume any number.

### C. More 3D models (only if you want to make them yourself in Triverse; otherwise Hark generates them once it has access)
Same settings unless noted: 50K polycount, 2K textures, textured GLB. Creatures that move must be posed with limbs apart (like the A-pose rule).

| Model | Pose / notes | Needed for |
|---|---|---|
| **Purple Dragon** | Standing on all fours, wings **spread open**, tail out, mouth closed or slightly parted with **sharp teeth modeled** (jaw is rigged to open). In-game size: about **600 cm tall** standing (LIL SYNN is 180 cm). Majestic, beautiful, **not** grotesque. Can go to 80–100K polys (it's the final boss, seen big). | Foreshadowing, Dragon's Realm, final boss |
| **Pink Whale** | Side view, fins out, mouth closed or slightly parted, **no teeth** (jaw rigged to open so players ride inside). Gentle, ancient, pink. In-game size: about **1,000 cm tall, 4,000 cm long**. 80–100K OK. | Dreaming Whale adventure, whale cloud foreshadow |
| **Castle / Lost Kingdom** | Split into pieces: tower, wall section, gate, ruined arch, stairs (each its own GLB) so they can be reused like LEGO. | Level 2 and the skyline of other realms |
| **Portal** | Standing stone ring / archway, empty center (the swirling energy is a shader). | Meadow ending + every realm exit |
| **Shadow Man's smoke** | Not a model: done as particles/shader in-engine. Reference image of how you picture it is enough. | Shadow Man everywhere |
| **Gloomlings + enemies per realm** | One small "gentle corrupted creature" per realm (forest, ruins, sea, sky, city, ancient, cosmic, shadow). Cute, not scary. Legs/arms apart. | Combat in each realm |
| **Bosses** | One per realm (8) + optional bosses (Forgotten Realm). Limbs apart. | End of each realm |
| **Pink Cello** | Upright, strings visible, bow as a separate GLB. | Secondary weapon (training level) |
| **Magic sword stages** | 5–7 versions of the same sword growing in glory (e.g. Lv1, 9, 36, 69, 123, 246, 369). | 369-level sword |
| **Microphone** | The magic mic (+ a "special skin" version for the PINK quest reward). | Core mechanic |
| **Key props** | Chest, health pack, heart pickup, kitten (x several, each a bit different), Moon Pearl, practice drums, golden bells, vines wall, crystal, lantern. | Training level + quests |

### D. Answers to open questions ❓
1. **"369 levels" and "23 realms."** The master spec says **369 = the magic sword's levels**, and lists **Tutorial + 8 levels + Dragon's Realm** (10 worlds), plus the **Dreaming Whale** and **secret worlds** (Cloud Kingdom, Giant Garden, Crystal Symphony, Sweet Kingdom, Musical Dimensions, Hidden Concert Stages, Magical Kitten Sanctuaries). In your 11-29 request you wrote **"369 levels and 23 different realms."** **Please list the 23 realms (names) or confirm which count is right, and say whether 369 means 369 playable levels or the 369-level sword.** Hark plans for either (§ Level and realm design → "Scaling to 369 / 23").
2. **Purple Dragon lore** from the original **"Rescue You"** video: who/what the dragon is, why it has the girl's world, how it ends. (Spec forbids inventing it.) A link or a few sentences is enough.
3. **Keep or hide** `lilsynn.com/game2/` (the rebuild preview is public because `main` deploys)?
4. **Daily usage cap** for Hark (15%/day was suggested, not set; current rule is the 90% hard stop).
5. **Visual direction:** "semi-realistic cinematic" (what you said in chat) vs "stylized storybook" (`GAME ART.txt`). Default until you say otherwise: **match your Triverse GLBs** (they sit in between).
6. **Pink Cello damage:** spec says the `CELLO` code gives **75% AoE damage**; your 11-29 training rule says **AoE, attack 30%, 10-minute cooldown**, found in free roam. Plan: the training-level rule wins; `CELLO` unlocks it early. OK?

### E. Music sync (only if you want the Drive → game music sync turned on)
- [ ] Add repo secrets (GitHub → repo → Settings → Secrets and variables → Actions): **`GDRIVE_SA_JSON`** (Google service-account key JSON; share the Drive music folder with that service account as Viewer) and **`SYNC_PASSCODE`** (any passphrase you choose). Optional `GDRIVE_FOLDER_ID`. Until then the workflow must not run. Full details in "Music sync" below.
- [ ] Confirm the **music-rights register** fields in `MUSIC_RIGHTS.md` before any public/commercial release (spec §22.2).

### F. Approvals (nothing ships as "final" without your eye)
- [ ] Re-rigged characters review sheet (Drive `RENDERING` folder `1a6OKdVAkvqezkmudy8AkMiadHi6r22AY`)
- [ ] Enchanted Meadow look (first preview)
- [ ] Training level playthrough
- [ ] Each realm's look before its gameplay is built
- [ ] Purple Dragon + Dreaming Whale models
- [ ] Final concert sequence

---

## 📚 Table of contents
1. What I need from Jarred (above)
2. HANDOFF: read this first (current status)
3. Game bible
   - B1. Technical architecture
   - B2. Graphics and rendering plan (with math and code)
   - B3. Gameplay systems
   - B4. Level and realm design (+ scaling to 369 / 23)
   - B5. Characters (current and new)
   - B6. Secret codes and Easter eggs
   - B7. Future paths: Android, Unity, Unreal, Blender animation, building environments
   - B8. Tools Hark uses
   - B9. Rules: budget, git, quality bar, licensing, legal
   - B10. Roadmap
4. The story, gameplay, mechanics and realms of the current prototype
5. Tech of the current prototype, music sync, licensing, workflow, work list, credits

---

## 🔁 HANDOFF: READ THIS FIRST (rebuild status, 2026-11-29)

> This section is the complete handoff for any developer or LLM taking over the build. Everything below the HANDOFF describes the **current live prototype** in `game/`, which is being **rebuilt from scratch** in `game2/`. Where this section and older sections disagree, **this section wins**.

### 1. Who and what
- **Creator / owner:** Jarred Gainer, aka **LIL SYNN** (SYNTIENT RECORDS / Synova Media, Fresno, CA). First time making a video game; learning as we go. Explain things simply.
- **Game:** *LIL SYNN - ROAD TO HER*, a 3D fantasy action-adventure powered by music, played in the browser at `lilsynn.com/game`. Repo: `LILSYNNOFFICIAL/LILSYNNOFFICIAL` (static site, Vercel auto-deploys `main`).
- **Master spec (source of truth for story and design):** Google Drive game folder `1gBdEvdNzIkVmV_cKcMQDefoQmycc5CzX`:
  - `LIL SYNN GAME.txt` (59 KB, full game spec: characters, story, worlds, systems, sword, codes).
  - `GAME ART.txt` (visual brief: premium stylized 3D fantasy that balances realism and stylization, "storybook charm", never plastic or cheap).
  - `EXAMPLE ART/` (19 reference images).
  - `3D/` folder `1TjpeCDZpjUrLwwRl9MfOBbakwjdrO4PE`: `3D.txt` (index), Jarred's character GLBs + reference PNGs (see §4).
  - `RENDERING/` folder `1a6OKdVAkvqezkmudy8AkMiadHi6r22AY`: render sheets for Jarred to review.
  - Concept art in this repo: `assets/art/visuals/LIL_SYNN_triptych_views_2K_*.jpeg`, `assets/art/scenes/` (12 scenes).

### 2. Where we are right now
| Area | State |
|---|---|
| Live game `game/` | Old prototype, **untouched** by the rebuild. Known bug: the live page can stall at "Growing the meadow…"; `/game/js/pipeline.js` is referenced but missing (404). Not yet fixed. |
| Rebuild `game2/` | Public at `lilsynn.com/game2/` because `main` deploys. Engine scaffold only (`js/engine/` engine, camera, input, post, quality, atmosphere; `js/characters/` character + player; `js/realms/meadow/trees/*.json`). Small (~1k lines), **not confirmed to run**, no gameplay yet. |
| Lead characters | Jarred's own models, **LOCKED** in look. Reduced, rigged and animated in `game2/assets/characters/` (details in `CHARACTERS.md` there). **But they tear ("rip") when they move**, see §4. Jarred is re-making them in A-pose. |
| Training level (tutorial) | **Not started** in the rebuild. Requirements in §6. |
| Realms 1–8 + finale | Not started in the rebuild. |
| Music | 15 MP3s in `game/audio/music/`, manifest `game/audio/tracks.json`. Drive → game sync workflow `.github/workflows/sync-music.yml` exists but **must not be run**: secrets `GDRIVE_SA_JSON` and `SYNC_PASSCODE` are not set. |

Recent commits on `main`: `9a96ff8` (game2 scaffold), `931ca6c` / `3d6a389` / `7b6ec78` / `f0abcb5` / `6e9c820` (locked characters rigged, README status).

### 3. Jarred's requirements (firm)
- **Quality bar:** "PS3-era" quality at minimum, and **the whole game must carry the quality of his Triverse GLB models throughout**. Nothing may look silly, cheap, cartoony-plastic or placeholder. Never blame the phone for low quality.
- **Lead characters are locked.** LIL SYNN, the girl, the cat and Shadow Man keep their look forever. Only resize/rig/animate them. Upgrades are **stats only**: the character always looks the same.
- **Graphics source:** use **triverse.ai** for as much of the 3D art as possible (environments, props, enemies, weapons, NPCs). It's free with plenty of starting points; it has an API and MCP, or sign in and generate in the web studio. Jarred has a second account if points run out. Triverse **does not rig**; rigging/animation is done in Blender.
- **Free only:** CC0 / CC-BY assets and free tools. No paid assets, no non-commercial (NC) licenses, no ripped assets. Log every third-party asset in an `ASSET_LICENSES.md`.
- **Engine:** web, three.js (old `game/` vendors r160; the rebuild `game2/` vendors r187), no build step. Unity is ruled out.
- **Rebuild from scratch:** no old `game/` code reused. Old `game/` code is deleted only when the new build replaces it (git history keeps it). Keep: story/spec docs, the controls list, the save concept, all music, `audio/tracks.json`, the Drive sync workflow.
- **Order of work:** art approval first → training level / core gameplay → realms one at a time. Jarred approves visuals before gameplay builds on them.
- **Git:** commit and **push to `main` for everything** (approved). No branches/PRs needed. Use commit author `LILSYNNOFFICIAL`.
- **Usage budget (Hark):** **hard stop at 90% of daily or monthly usage** → stop work, update this README, commit and push to `main`. Jarred wants the **monthly kept low**: one worker at a time, efficient, no long trial-and-error loops. Roughly, a full day of work ≈ 20% of the month. A 15%/day cap was suggested but **not** set.
- **Visual direction note (unresolved):** chat said "semi-realistic cinematic, not cel-shaded"; `GAME ART.txt` says "high-quality stylized 3D fantasy" with "storybook charm". Builders have blended the two. With the Triverse models now setting the bar, match them.

### 4. Characters: what Jarred is sending, and what we learned
**Current files** (`game2/assets/characters/`, contract: GLB, Y-up, meters, faces +Z, origin at feet, one skinned mesh, one PBR material, WebP 2048 textures):

| File | Height | Tris | Size | Clips |
|---|---|---|---|---|
| `lil-synn.glb` | 1.80 m | 50,000 | 4.5 MB | 29 |
| `girl.glb` | 1.68 m | 50,000 | 4.8 MB | 29 |
| `shadow-man.glb` | 2.00 m incl. hat | 50,000 | 5.6 MB | 29 |
| `cat.glb` | 0.45 m sitting | 40,000 | 3.5 MB | 3 (sit_idle, look_around, tail_flick) |

Humanoid clips (CC0 Quaternius Universal Animation Library, retargeted): idle, walk, run, sprint, jump, fall, land, dodge, attack, attack_jab, attack_sword, cast, cast_enter, cast_idle, hit, hit_head, death, talk, interact, pickup, push, crouch_idle, crouch_walk, sit_idle, dance, kneel_interact, walk_formal, swim, swim_idle. **Missing (no free source):** climb, glide, block, weapon switch, heal, microphone, victory, concert; these need hand-keyed or other CC0 clips.

**Problem: all characters rip when animated.** The source models were generated with the arms touching the torso and hands at the hips, so Triverse fused everything into one shell. Moving the limbs tears the shared skin (worst on the girl's dress in run/sprint/jump; small seams at the sleeves on the others). Shadow Man's right arm is damped so the feather wand stays upright (weak punches). The cat is sculpted sitting with the hoodie fused, so it cannot stand or walk.

**Fix in progress (Jarred):** he is regenerating each character in Triverse with the **same look** in a rig-friendly pose, then will drop the new GLBs into the Drive `3D` folder:
- Triverse **Image Tools → "T Pose & A Pose"** on the existing reference PNGs, then generate the model.
- **A-pose** preferred (arms ~45° down, not touching the body, legs slightly apart, nothing touching); T-pose OK. Shadow Man holds the feather out away from his body. **Cat: standing on all fours, legs apart, tail out behind.**
- Settings: **50K polycount**, **2K textures**, **textured GLB** export. (500K/1M would stutter in the browser and gets reduced to 50K anyway; detail lives in the texture and can be baked to a normal map. 4K textures get downsized.)
- Heights don't matter (rescaled on import). Targets: LIL SYNN 180 cm, girl 168 cm, Shadow Man 200 cm with hat, cat ~30 cm at the shoulder standing.

**When the new GLBs arrive:** decode (source GLBs may be Draco; `rth/final/` has `undraco.mjs`), reduce to ~50k if needed, normalize to the contract, rig humanoids by fitting the Quaternius UAL skeleton + automatic weights (hair/hat/glasses/mask/necklace rigid on head/neck), retarget the clips, re-export to the same filenames, render a review sheet into Drive `RENDERING`, push. **Girl's dress:** keep the design; split the skirt into its own part and drive it with spring ("jiggle") bones so it swings instead of tearing. **Cat:** quadruped rig (spine, neck, head, 6-bone tail, four legs) with hand-keyed idle, walk, run, jump, sit, sleep, groom, play, hiss. Rough cost estimates: cat rig + movement ~6–8% of a day; dress fix ~4%.

**Tools:** Blender 4.3.2 arm64 extracted under `/tmp/blroot` (non-persistent; reinstall steps in the build workspace's `final/README.md`, launcher `bl.sh`). Rebuild scripts for the current pass were kept outside the repo (Hark workspace `rth/final/`). Headless Playwright Chromium works for screenshots (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`).

### 5. Story and cast (from the master spec; full text in Drive)
- **LIL SYNN:** matte-black seamless full-head mask (no face or eyes visible), pink aviators with galaxy/star reflections and a subtle pink glow, hood up, black hoodie/fantasy streetwear, black leather gloves, dark blue jeans, black-and-silver belt, black combat boots, gold crown necklace with neon-blue tips. Never a ninja, superhero, soldier or Viking. Pink energy around the hands when charging. Music is magic: his **microphone** absorbs hearts from defeated enemies into pink mana.
- **The girl:** brunette, hazel eyes, yellow high-low ruffled dress, pink flats, heart locket. Becomes playable via code `YELLOW DRESS` with her own movement, combat, dialogue and alternate storyline. Abilities: Sonic Singing Blast, Musical Healing, Harmony Shield, AoE Singing Attack, Ultimate Vocal Ability.
- **The cat:** fluffy black Maine Coon in a black hoodie, pink/purple aviators, gold crown chain. An active companion, not decoration. Lost Kittens quest starts in Level 1.
- **Shadow Man:** smoky shadow figure, fedora, sharp white grin, neon purple peacock feather. Mysterious and playful, **never horror**. He seems to be the villain (takes the girl through the portal) but is a **mentor** teaching courage, strength, kindness and compassion.
- **Purple Dragon:** final boss; must not look grotesque. Its lore must come from the original "Rescue You" video and is **pending Jarred's confirmation**.
- **Arc:** Enchanted Meadow → Shadow Man takes the girl through a portal ("If you want her back… follow the music") → nine realms → Dragon's Realm → reunion → concert finale with the real recording of **"Rescue You (Acoustic)"**. Theme: *True strength isn't about how powerful you are, but about who you choose to be.*
- **Worlds:** Tutorial Enchanted Meadow; 1 Whispering Woods; 2 Lost Kingdom; 3 Sunken World; 4 Skybound Isles; 5 Shadow City; 6 Forgotten Realm; 7 Cosmic Frontier; 8 Shadow Dimension; Finale Dragon's Realm. Also the Dreaming Whale world and secret worlds.
- **369:** the spec defines **369 as the magic sword's levels** (code `LIL SYNN` → sword level 5, `ROSIE` → level 369, `HEADLINER` → secret concert level). Jarred once said "9 realms and 369 levels total"; **confirm with him** before designing 369 playable levels.
- **Codes:** main menu only (never in gameplay), case-insensitive, never touch progress: `ROSIE`, `LIL SYNN`, `YELLOW DRESS`, `SHADOW MAN`, `CELLO`, `PINK`, `JARRED`, `JUNE23`, `HEADLINER`; `MESS` is the one pause-menu code (see Mechanics below).

### 6. Next build: the Training Level (Jarred's newest rules, 2026-11-29)
- **Shadow Man guides the player through every control**: move, look/camera, run/sprint, jump/double jump, grab/pick up things, climb, crawl, swim/dive, melee attack, magic, interact, dodge, weapon switch, pause/settings (see the 19-lesson table below as the starting list; add **crawl** and **grab**).
- **Free roam after training is required**: when the lessons are done the player can keep running around and doing whatever they like, and **must** explore, because **the portal only opens after they find the secondary weapon**.
- **Secondary weapon: the Pink Cello.** Hidden in the meadow. **AoE damage, attack 30%, 10-minute cooldown.** (This replaces the older "75% area damage" Pink Magic Cello described in Mechanics.)
- **Progression:** weapons and health level up; LIL SYNN's **hoodie and sunglasses level up with stats**; special items unlock. **Appearance never changes**, stats only.
- Then: kidnap cutscene at the portal → Level 1 Whispering Woods.
- Rough cost: the full training level is ~25–40% of a day of Hark usage, so it spans more than one session under the budget rules.

### 7. Open questions for Jarred
(Full, current list with item 5 visual direction and item 6 Pink Cello damage: see **WHAT I NEED FROM JARRED** at the top; "23 realms" added 2026-11-29.)
1. 369 playable levels, or the 369-level magic sword (spec)?
2. Keep `game2/` publicly visible at `lilsynn.com/game2/`, or hide it until approval?
3. Purple Dragon lore from the "Rescue You" video.
4. Daily usage cap (15% suggested, not set).

### 8. How to hand back
After each piece: update this HANDOFF and the status marks in the GAME BIBLE below (status table, commits, what's next), commit, push to `main`, and put any review render in the Drive `RENDERING` folder for Jarred.

---

# 📖 GAME BIBLE (rebuild plan, written 2026-11-30)

> This is the full plan for **LIL SYNN - ROAD TO HER** (the master spec's working title is *LIL SYNN: THE MUSICAL REALMS*). The master spec in Drive (`LIL SYNN GAME.txt`, signed "I JARRED GAINER AKA LIL SYNN APPROVE") is the source of truth for story and features; this bible is how we build it. Every number below that is a **design proposal** is marked 📋 and can be tuned; facts from the spec are quoted as such.

## B1. Technical architecture

### B1.1 Languages
| Language | Where | Status |
|---|---|---|
| **JavaScript (ES2022 modules)** | All game code, loaded straight by the browser through an import map. No bundler, no build step. | ✅ in use |
| **HTML5** | `index.html` shell, menus, HUD overlays | ✅ |
| **CSS3** | Menus, HUD, touch controls, safe-area handling | ✅ |
| **GLSL (WebGL2 / GLSL ES 3.00)** | Sky, water, portal, wind on vegetation, color grade, magic FX | ✅ (grade in `post.js`), more 📋 |
| **Python 3 (Blender `bpy`)** | Character reduction, rigging, retargeting, baking, render sheets | ✅ (scripts in Hark workspace `rth/final/`) |
| **Node.js** | `gltf-transform` (compress/optimize GLBs, KTX2), `undraco.mjs` | ✅ |
| **SQL (Postgres)** | Optional Supabase cloud saves + Row Level Security policies | 📋 optional |
| **YAML / Python** | GitHub Actions music sync (`.github/workflows/sync-music.yml`, `.github/scripts/sync_music.py`) | ✅ built, not switched on |

### B1.2 Frameworks and packages (all free)
| Package | Version | License | Use | Status |
|---|---|---|---|---|
| **three.js** | **r187** in `game2/vendor/three/` (old `game/` uses r160) | MIT | Renderer, scene graph, materials, animation | ✅ vendored |
| GLTFLoader + **MeshoptDecoder** | ships with three | MIT (meshoptimizer MIT) | Load GLBs, compressed geometry | ✅ |
| **KTX2Loader + Basis Universal** transcoder | ships with three | Apache-2.0 (Basis) | GPU-compressed textures | ✅ wired in `engine.js` |
| DRACOLoader | ships with three | Apache-2.0 (Draco) | Only if a source GLB is Draco; we prefer meshopt | 📋 as needed |
| **HDRLoader** (RGBELoader successor) | ships with three | MIT | HDRI sky lighting (`assets/hdri/sky_1k/2k.hdr`) | ✅ |
| AnimationMixer / SkeletonUtils | ships with three | MIT | Clips, crossfades, cloning rigged characters | ✅ |
| **postprocessing** (pmndrs) | 6.39.6 | Zlib | EffectComposer, bloom, AgX tone mapping, SMAA, vignette | ✅ vendored |
| **N8AO** | vendored | CC0 | Screen-space ambient occlusion (high/ultra tiers) | ✅ vendored |
| **ez-tree** | vendored | MIT | Procedural trees (`js/realms/meadow/trees/*.json` presets) | ✅ vendored |
| **three-mesh-bvh** | — | MIT | Fast raycasts/collision against level meshes | 📋 |
| **Rapier** (`@dimforge/rapier3d-compat`, WASM) *or* **cannon-es** | — | Apache-2.0 / MIT | Physics: character controller, ragdoll-free props, vehicles (Shadow City) | 📋 pick one when driving/props are built; Rapier preferred (faster, has a kinematic character controller) |
| **Web Audio API** (built in) or **howler.js** | — | browser / MIT | Music + SFX buses | ✅ Web Audio in old game; keep it |
| **Playwright** + Chromium (SwiftShader) | — | Apache-2.0 | Automated play tests and screenshots | ✅ in Hark workspace |
| **@gltf-transform/cli** | — | MIT | `optimize`, `meshopt`, `ktx2`/`webp`, `resize`, `dedup`, `prune` | ✅ |
| Supabase JS client | — | MIT | Optional accounts/cloud saves | 📋 optional |
| Capacitor or Bubblewrap (TWA) | — | MIT / Apache-2.0 | Android wrapper | 📋 |

Every third-party library/asset gets a row in `game/ASSET_LICENSES.md` (spec §22.5): name, source, version, license, attribution, restrictions.

### B1.3 Folder layout (target for `game2/`, becomes `game/` when it takes over)
```
game2/
  index.html            import map → vendor/, boots js/main.js
  css/style.css
  manifest.json, sw.js  PWA (📋 copy pattern from old game/)
  vendor/               three, postprocessing, n8ao, ez-tree (+ rapier, three-mesh-bvh 📋)
  assets/
    characters/         lil-synn.glb girl.glb shadow-man.glb cat.glb + CHARACTERS.md   ✅
    hdri/               sky_1k.hdr sky_2k.hdr                                        ✅
    tex/                Poly Haven CC0 PBR sets (diff / nor / arm) as WebP           ✅
    models/             boulder_01.glb rock_moss_set_01.glb                         ✅
    realms/<realm>/     each realm's kit (GLBs, textures, level JSON)                📋
    audio/              → shared with game/audio (tracks.json + MP3s)                ✅ (in game/)
  js/
    engine/   engine.js camera.js input.js post.js quality.js atmosphere.js       ✅ scaffold
    characters/ character.js player.js                                          ✅ scaffold
    realms/   meadow/ (trees presets ✅), loader.js, <realm>/build.js            📋
    systems/  combat.js weapons.js mana.js progression.js inventory.js
              quests.js dialogue.js cutscene.js companion.js enemies.js          📋
    ui/       menu.js pause.js hud.js codes.js settings.js touch.js             📋
    audio/    audio.js music.js                                                 📋 (port the design, rewrite the code)
    save/     save.js cloud.js                                                  📋
```

### B1.4 Module APIs (contracts every new piece must follow)
| Module | API (current or 📋 planned) |
|---|---|
| **Engine** (`engine.js`) ✅ | `new Engine(canvas,{assetBase})` → `.renderer .scene .camera .clock .collision .post .loaders{gltf,ktx2,hdr,texture} .quality`; `.texture(path,{srgb,repeat})` cached; `.systems.push({update(dt,t,engine), order})` runs each frame; `.collision` has `setGround(fn)`, `groundAt(x,z)`, `addCircle(x,z,r,top)`, `resolve(x,z,radius,y)`. |
| **Quality** (`quality.js`) ✅ | Tiers `low / medium / high / ultra` (pixelRatio, msaa/smaa, ao, bloom, shadowSize, grass, flowers, treeDensity, particles). `Quality.guess()` (phone → low, desktop → high, `?q=` overrides). `.sample(dt)` steps down below 38 fps, up above 58 fps (with warm-up and cool-down). `.onChange(fn)`. |
| **Post** (`post.js`) ✅ | `build(tier, look)`: RenderPass → N8AO (if tier.ao) → Bloom (threshold > 1, magic only) → **AgX** tone map → split-tone grade (lifted violet blacks) → SMAA when no MSAA. |
| **Input** (`input.js`) ✅ | Keyboard/mouse/touch into one state: move vector, look delta, buttons (jump, run, attack, cast, interact, dodge, switch, mic, heal, pause). |
| **FollowCamera** (`camera.js`) ✅ | Third-person orbit with smoothing; 📋 add collision pull-in (raycast with three-mesh-bvh) and cutscene rails. |
| **Character contract** (`character.js`) ✅ | GLB, glTF 2.0 binary, Y-up, meters, faces +Z, origin at feet, one skinned mesh + one PBR material, WebP 2048 textures, lowercase clip names. `Character.play(name,{fade})` crossfades. |
| **Realm loader** 📋 | `loadRealm(id)` → reads `assets/realms/<id>/realm.json` (kit list, spawn points, triggers, enemies, secrets, music mood, look/grade) → builds scene → returns `{dispose()}` so the previous realm frees GPU memory (spec §25: never load every world at once). |
| **Systems** 📋 | Each system is `{ init(game), update(dt), save(), load(data) }` so save/load stays in one place and systems stay independent (spec §25). Gameplay never depends on Supabase, network or the music library being present. |

### B1.5 Save system 📋 (rules from spec §20–21, proven in the old prototype)
1. **Local first, always.** `localStorage` key `rth.save.v<N>`; 3 manual slots + autosave after each lesson/checkpoint.
2. **Versioned:** every save has `{ version, savedAt, checksum, data }`; `migrate(save)` walks `v1→v2→…` so updates never wipe progress.
3. **Safe writes:** write to `rth.save.tmp`, read it back, verify checksum, then swap; keep the previous good save as `rth.save.bak` and auto-recover from it if the main one is corrupt.
4. **What's saved** (spec list): completed levels, story progress, character progression, weapon unlocks/upgrades, inventory, collectibles, side quests, lost-kitten progress, microphone quest, achievements, unlocked characters/costumes, cheat-code unlock states, audio settings, preferences, ending/cutscene unlocks, cooldown timers (game-clock based).
5. **Optional Supabase cloud saves** (never required; game is fully playable offline):
   - Supabase Auth (email), table `saves(id uuid pk, user_id uuid references auth.users not null default auth.uid(), slot int, version int, data jsonb, updated_at timestamptz)`.
   - **Row Level Security ON** with policies `using (user_id = auth.uid())` and `with check (user_id = auth.uid())` for select/insert/update/delete; never trust a client-sent `user_id`.
   - Only the **publishable/anon key** may appear in client code. **Service-role/secret keys never ship** and never go in this repo.
   - On sign-in: offer upload / download, detect conflicts, show which is newer, never silently overwrite the more complete save, keep the previous version.
   - Account deletion deletes cloud rows only; local saves stay.

```sql
alter table saves enable row level security;
create policy "own saves" on saves for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
```

### B1.6 PWA / offline 📋
`manifest.json` + `sw.js` (pattern already working in `game/`): cache the app shell, engine and the current realm's assets; music cached as it plays; relative paths so the same build runs on Vercel, inside Capacitor, or a TWA.

---

## B2. Graphics and rendering plan

**Goal:** the whole game carries the quality of Jarred's Triverse character models: PS3-era at minimum, soft cinematic light, rich pink/gold/purple/magic-blue/green palette (spec §2), never plastic, never flat, never a "three.js demo" (GAME ART §2).
**Performance targets:** **60 fps desktop**, **30+ fps phones** at the phone tier, with no visible quality "cheats" that look broken (never blame the phone).

### B2.1 Pipeline (what each piece does)
| Technique | Plan | Status |
|---|---|---|
| **PBR materials** | `MeshStandardMaterial` / `MeshPhysicalMaterial` (sheen for fabric/fur, clearcoat for the aviators, transmission only for crystals on high). Every surface has albedo + normal + ARM (AO/Roughness/Metalness packed) maps. | ✅ meadow textures; 📋 per realm |
| **HDRI / IBL** | Equirect HDR → PMREM environment for ambient + reflections; one HDRI per realm mood (Poly Haven CC0). | ✅ meadow sky |
| **Tone mapping** | **AgX** (in `post.js`): softer highlight roll-off, keeps pink from turning salmon. ACES Filmic kept as a fallback option. | ✅ |
| **Shadows** | One sun `DirectionalLight` with a shadow camera **fitted to the camera frustum** every frame (tight box around the player = sharp shadows); 📋 2–3 cascades on high/ultra. PCF soft, `shadowSize` per tier (1024 → 4096). Baked AO/lightmaps for static architecture. | 🔨 |
| **SSAO** | N8AO on high/ultra; baked AO in ARM maps on all tiers. | ✅ |
| **Bloom** | Threshold > 1.0 so **only genuinely bright magic** glows (pink notes, portal, cello waves, glasses glow). No glowing walls. | ✅ |
| **Fog / volumetrics** | Exponential height fog; god rays as cheap screen-space light shafts or textured light cards; underwater uses depth-tinted fog + caustics texture. | 🔨 atmosphere.js |
| **Color grading per realm** | Split-tone grade uniforms (`shadows`, `highlights`, `amount`) + saturation/contrast per realm (table in B4). 📋 3D LUTs (`.cube`) later. | ✅ shader, 📋 per realm |
| **LOD** | `THREE.LOD` with 3 levels per prop (100% / 40% / 10% tris, made with gltf-transform `simplify` or Blender Decimate) + impostor cards for far trees. | 📋 |
| **Instancing + culling** | `InstancedMesh` (or `BatchedMesh`) for grass, flowers, rocks, trees; split instances into spatial chunks (e.g. 32 m cells) so each chunk can be frustum-culled. | 🔨 grass counts per tier set |
| **Texture compression** | **KTX2 / Basis** (UASTC for normals, ETC1S for color) → stays compressed on the GPU (≈4–8× less VRAM than PNG/JPG). WebP inside GLBs for download size. | ✅ loader, 📋 convert |
| **Atlases** | Small props of one realm share one 2K atlas → one material → fewer draw calls. | 📋 |
| **UV mapping** | Characters: Triverse UVs kept as-is (never re-UV a locked character). Props: non-overlapping UV0 for unique textures/bakes; tiling materials use world-scale UVs (meters × repeat). | ✅ rule |
| **Normal map baking** | High-poly (Triverse 500K–1.5M) → low-poly (50K) bake in Blender Cycles (Selected to Active, cage extrusion ~1–2 cm) so fine detail survives the reduction. | 📋 when needed |
| **Adaptive resolution** | Quality tier steps (B1.4) + a continuous pixel-ratio controller (B2.3). | ✅ tiers, 📋 continuous |
| **Asset streaming** | One realm loaded at a time; next realm preloaded in the background during the end-of-realm cutscene; disposed on exit. | 📋 |

### B2.2 Budgets per tier 📋 (targets to test against, tune after measuring)
| | Phone (`low`) | `medium` | Desktop (`high`) | `ultra` |
|---|---|---|---|---|
| Frame target | 30+ fps | 45–60 | 60 | 60 |
| Visible triangles | ≤ 400K | ≤ 800K | ≤ 1.5M | ≤ 3M |
| Draw calls | ≤ 120 | ≤ 200 | ≤ 300 | ≤ 450 |
| Characters on screen | 4 leads + 6 enemies | +10 | +20 | +30 |
| Texture memory | ≤ 200 MB (KTX2) | 300 MB | 500 MB | 800 MB |
| Shadow map | 1024 | 2048 | 2048 + cascades | 4096 + cascades |
| AO / AA | baked AO + SMAA | SMAA | N8AO + MSAA 4× | N8AO + MSAA 4× |
| Grass blades | 22K | 50K | 90K | 140K |
| Pixel ratio | 0.75–1.0 | 1.0 | 1.0 | 1.5 |

### B2.3 The math

**Tone mapping.** ACES fitted curve (Narkowicz), applied per channel to scene-linear color *x* after exposure:

```
f(x) = x(2.51x + 0.03) / ( x(2.43x + 0.59) + 0.14 )      → clamp to [0,1]
```
AgX (what we use) first converts to a log2 encoding between −12.47 and +4.03 EV, applies a sigmoid fitted by a polynomial, then converts back; it desaturates very bright light toward white instead of skewing hue, which keeps magic pink looking pink.

**Normal maps (tangent space).** A texel `rgb ∈ [0,1]` becomes `n_t = 2·rgb − 1`. With the vertex tangent **T**, bitangent **B = w·(N × T)** (w = tangent.w = ±1) and normal **N**:
```
n_world = normalize( [T B N] · n_t ) = normalize( n_t.x·T + n_t.y·B + n_t.z·N )
```
glTF and three.js use the **OpenGL convention (+Y green up)**. A DirectX-style map (green down) needs `n_t.y *= -1` (or `material.normalScale.y = -1`).

**LOD distances.** Projected screen height of an object with bounding radius *r* at distance *d*, vertical FOV *θ*, viewport height *H* pixels:
```
h_px ≈ (r / (d · tan(θ/2))) · H
```
Switch LOD when `h_px` drops below a threshold (📋 LOD1 at 300 px, LOD2 at 100 px, impostor at 30 px). Solving for distance: `d = r·H / (h_px · tan(θ/2))`. Example: a 2 m-radius tree, θ = 55°, H = 1080 → LOD1 at ≈13.8 m, LOD2 at ≈41 m, impostor at ≈137 m.

**Spring bones (the girl's skirt, hair ends, the cat's tail, Shadow Man's smoke tips).** Each spring joint keeps a tip position **p** and velocity **v**, pulled toward its animated rest position **p_rest** (a damped spring), then constrained to its bone length:
```
a = −k (p − p_rest) − c v + g
v ← v + a·dt            (semi-implicit Euler, dt ≤ 1/60 with substeps)
p ← p + v·dt
p ← parent + L · normalize(p − parent)        (keep bone length L)
ζ = c / (2√k)   (damping ratio, unit mass) → aim ζ ≈ 0.6–0.8 so the skirt settles without wobbling forever
```
Collision: push **p** out of capsules on the thighs/hips (`if |p − c| < R: p = c + R·normalize(p − c)`) so the dress never goes through the legs.

**AoE falloff (Pink Cello and other area attacks).** For an enemy at distance *d* from the center, radius *R*:
```
falloff(d) = 1 − smoothstep(0.6R, R, d)          (full damage in the inner 60%, smooth edge)
damage     = playerAttack × 0.30 × weaponLevelMult × falloff(d)
```
(“attack 30%” read as 30% of LIL SYNN's attack stat per hit; ❓ confirm with Jarred.)

**Cooldowns.** Stored as an absolute time on the **game clock** (pauses when the game is paused; 📋 ❓ confirm whether real time should count):
```
ready     = now ≥ readyAt
remaining = max(0, readyAt − now)
on use:   readyAt = now + 600 s       (10 minutes)
HUD ring fill = 1 − remaining / 600
```

**XP and levels 📋.** Player level *L* needs
```
xpToNext(L) = round(100 · L^1.5)        → L1→2: 100, L10→11: 3,162, L50→51: 35,355
```
Stats grow but **looks never change**:
```
stat(L) = base · (1 + 0.06·(L − 1)) + bonusFromGear
maxHP   = 100 · (1 + 0.05·(L − 1)) · (SHADOW MAN code ? 2 : 1)
```
Hoodie and sunglasses are gear with their own levels (same formula, smaller factors: hoodie → defense/HP, sunglasses → crit chance/aim assist/mana regen).

**369-level magic sword 📋** (spec: real gameplay value at every step, visible milestones):
```
forgeCost(L)    = round(12 · L^1.25) crystals + materials by tier
swordDamage(L)  = 20 · (1 + 0.025·(L − 1))      → L369 ≈ 10.2× L1
```
Milestones (a nod to 3-6-9): every **9** levels adds a small effect; **36, 69, 123, 246, 369** are big stage changes (new glow, new wave attack, new swing VFX). Code `LIL SYNN` → level 5, `ROSIE` or `369` → level 369.

**Adaptive resolution (continuous).** Every second, with measured frame time *t* and target *T* (16.7 ms or 33.3 ms):
```
pixelRatio ← clamp( pixelRatio · sqrt(T / t), minPR, maxPR )      (pixel count scales with PR²)
```

### B2.4 Code examples (short, real three.js; they show the patterns we will use)

**Load a GLB with KTX2 + meshopt (+ Draco if a source needs it):**
```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const ktx2 = new KTX2Loader().setTranscoderPath('./vendor/three/addons/libs/basis/').detectSupport(renderer);
const draco = new DRACOLoader().setDecoderPath('./vendor/three/addons/libs/draco/');
const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(draco);

const gltf = await loader.loadAsync('./assets/characters/lil-synn.glb');
gltf.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
scene.add(gltf.scene);
```

**AnimationMixer crossfade:**
```js
const mixer = new THREE.AnimationMixer(gltf.scene);
const actions = Object.fromEntries(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
let current = actions.idle.play();
function play(name, fade = 0.25) {
  const next = actions[name];
  if (!next || next === current) return;
  next.reset().setEffectiveWeight(1).play();
  current.crossFadeTo(next, fade, true);      // warp = true keeps feet in step
  current = next;
}
// each frame: mixer.update(dt);
```

**Instanced grass with chunk culling and wind:**
```js
const blade = new THREE.PlaneGeometry(0.05, 0.6, 1, 4).translate(0, 0.3, 0);
const mat = new THREE.MeshStandardMaterial({ color: 0x5a8f3a, side: THREE.DoubleSide });
mat.onBeforeCompile = (s) => {
  s.uniforms.uTime = { value: 0 }; mat.userData.shader = s;
  s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vec4 wp = instanceMatrix * vec4(position, 1.0);
    float bend = position.y * position.y;                 // tip moves, root stays
    transformed.x += sin(uTime * 1.8 + wp.x * 0.35 + wp.z * 0.2) * 0.12 * bend;`);
};
function grassChunk(cx, cz, count, heightAt) {
  const m = new THREE.InstancedMesh(blade, mat, count), d = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const x = cx + Math.random() * 32, z = cz + Math.random() * 32;
    d.position.set(x, heightAt(x, z), z); d.rotation.y = Math.random() * Math.PI;
    d.scale.setScalar(0.7 + Math.random() * 0.6); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  }
  m.computeBoundingSphere();      // lets three.js frustum-cull the whole 32 m chunk
  return m;
}
// each frame: if (mat.userData.shader) mat.userData.shader.uniforms.uTime.value = t;
```

**Spring-bone update (skirt chain):**
```js
// joint: { bone, tip: Vector3, vel: Vector3, len, k, c }
const g = new THREE.Vector3(0, -9.8, 0), rest = new THREE.Vector3(), tmp = new THREE.Vector3();
function updateSpring(j, dt, colliders) {
  j.bone.updateWorldMatrix(true, false);
  const root = new THREE.Vector3().setFromMatrixPosition(j.bone.matrixWorld);
  rest.set(0, -j.len, 0).applyMatrix4(j.bone.matrixWorld);           // where the animation wants the tip
  const a = tmp.copy(j.tip).sub(rest).multiplyScalar(-j.k).addScaledVector(j.vel, -j.c).add(g);
  j.vel.addScaledVector(a, dt); j.tip.addScaledVector(j.vel, dt);
  for (const c of colliders) {                                         // thigh/hip spheres
    const d = j.tip.distanceTo(c.center);
    if (d < c.radius) j.tip.sub(c.center).setLength(c.radius).add(c.center);
  }
  j.tip.sub(root).setLength(j.len).add(root);                         // keep bone length
  // then rotate j.bone so its -Y axis points from root to j.tip (quaternion from unit vectors)
}
```

**Pink Cello: AoE + 10-minute cooldown:**
```js
const CELLO = { radius: 8, share: 0.30, cooldown: 600 };    // 30% attack, 600 s
function playCello(player, enemies, now) {
  if (now < player.cello.readyAt) return { ok: false, wait: player.cello.readyAt - now };
  const p = player.position;
  for (const e of enemies) {
    const d = e.position.distanceTo(p);
    if (d > CELLO.radius) continue;
    const falloff = 1 - THREE.MathUtils.smoothstep(d, 0.6 * CELLO.radius, CELLO.radius);
    e.damage(player.stats.attack * CELLO.share * player.cello.levelMult * falloff);
  }
  player.cello.readyAt = now + CELLO.cooldown;                // now = game clock seconds
  fx.celloWave(p, CELLO.radius); audio.sfx('cello_wave');
  return { ok: true };
}
```

**Stat level-up (looks never change):**
```js
const xpToNext = (L) => Math.round(100 * L ** 1.5);
function addXP(p, xp) {
  p.xp += xp;
  while (p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level); p.level++;
    p.stats.attack  = Math.round(p.base.attack  * (1 + 0.06 * (p.level - 1)));
    p.stats.defense = Math.round(p.base.defense * (1 + 0.06 * (p.level - 1)));
    p.stats.maxHP   = Math.round(100 * (1 + 0.05 * (p.level - 1)) * (p.flags.shadowMan ? 2 : 1));
    ui.toast(`Level ${p.level}!`);        // stats only: the model and outfit never change
  }
}
```

**Code entry: main menu only (+ the one `MESS` pause-menu exception):**
```js
const norm = (s) => s.trim().toUpperCase().replace(/\s+/g, ' ');
const CODES = {
  'ROSIE':        (s) => unlockEverything(s),           // always spelled ROSIE, never ROSUE
  'LIL SYNN':     (s) => (s.sword.level = Math.max(s.sword.level, 5)),
  'YELLOW DRESS': (s) => (s.unlocks.girl = true),
  'SHADOW MAN':   (s) => (s.flags.shadowMan = true),    // double max HP
  'CELLO':        (s) => (s.unlocks.cello = true),
  'PINK':         (s) => quests.activate(s, 'lost_microphone'),   // activates, never grants the mic
  'JARRED':       (s) => s.unlocks.costumes.push(...JARRED_COSTUMES),
  'JUNE23':       (s) => (s.unlocks.songSelector = true),
  'HEADLINER':    (s) => (s.unlocks.secretConcert = true),
  // + optional codes (B6)
};
function submitCode(raw, screen, save) {
  const code = norm(raw);
  if (screen === 'pause') {
    if (code === 'MESS' && save.unlocks.songSelector) { music.setRepeat(null); return ok('Back to random songs'); }
    return info('Secret codes work from the main menu.');
  }
  if (screen !== 'mainMenu') return;                     // never during gameplay or combat
  const fx = CODES[code];
  if (!fx) return info('Hmm… that code does nothing. Keep listening.');   // friendly, harmless
  fx(save); save.codesUsed[code] = true; saveSystem.write(save);         // safe, versioned write
  return ok(`${code} unlocked!`);
}
```

---

## B3. Gameplay systems

### B3.1 Controls
The full desktop + touch table is kept unchanged under **Gameplay → Controls** (prototype section below). The rebuild keeps those keys and adds: **Grab / pick up** `F` (context), **Crawl** `Ctrl`-hold is avoided (Ctrl opens codes on the main menu) → **crawl = `X` hold** 📋, touch **CRAWL** context button. Settings: mouse/camera sensitivity, invert Y, remappable keys where practical, controller support (Gamepad API) 📋, subtitles on/size, brightness, quality tier, fullscreen (spec §24).

### B3.2 Training level (Enchanted Meadow) — Jarred's rules 2026-11-29 ✅ decided, 📋 to build
1. **Shadow Man guides through every control** (he walks ahead to each station, waits, speaks each hint as subtitles; the girl follows him; the cat stays with LIL SYNN): **move, look, run/sprint, jump/double jump, grab/pick up, climb, crawl, swim/dive, melee, magic (Sonic Blast on `E`), interact, dodge, weapon switch, pause/settings**, plus spec lessons hearts → microphone → mana, health packs, aiming crosshair (only while the mouse moves).
2. **Required free roam** after the lessons: the player can do anything, and must explore, because…
3. **The portal opens only after finding the secondary weapon, the Pink Cello** (hidden in the meadow; the cat hints at it). Cello: **AoE damage, 30% attack, 10-minute cooldown**.
4. Foreshadowing (spec §5, unexplained): a pink note briefly turns black, a distant shadow between trees, the cat staring at the forest, a dragon constellation, a whale-shaped cloud, the portal flickering pink, a strange melody, a flower wilting near Shadow Man.
5. Ending (spec §5): Shadow Man appears → takes the girl → LIL SYNN sees it → the cat reacts → Shadow Man disappears → portal unstable → cinematic into Level 1. ("If you want her back… follow the music.")

### B3.2b Openings, girl chase and "The Wish" ✅ decided 2026-11-30
Full spec in **`game/README.md`** (Road To Her: opening, training and "The Wish"): normal vs classic-cleared opening, yellow-bow chase, black/purple portal, The Wish (3 uses, 99M+ dmg), final dragon 80M HP.

### B3.3 Core loop systems
| System | Rule | Status |
|---|---|---|
| **Hearts → microphone → mana** | Enemies drop hearts/fragments; raise the mic (`R`) → hearts spiral in with notes and light → +20 mana each (prototype value). Absorb animation is a big reward moment. | ✅ prototype, 📋 rebuild |
| **Sonic Blast** | First magic, pink notes, `E`, 2 mana (prototype), impact rings, SFX. | ✅ prototype |
| **Weapons level up** | Each weapon has level, damage, effect, upgrades (B2.3 curves). 15 spec weapons: Star Wand, Heart Hammer, Crystal Bow, Bubble Blaster, Melody Sword, Plushie Launcher, Note Storm, Butterfly Wand, Rainbow Boomerang, Shooting Star Launcher, Pink Crystal Staff, Golden Bell, Candy Comet, Dreamcatcher Staff, Magical Microphone. | 📋 |
| **Musical abilities** | Sonic Blast, Bass Shockwave, Piano Strike, Drum Blast, Cello Wave, Musical Note Storm, Harmony Shield, Pink Energy Burst (mana, upgrade paths). | 📋 |
| **Health levels up** | Max HP grows with level; health packs collectible/usable (`H`). | 📋 |
| **Hoodie + sunglasses level up** | Gear with stat levels (defense/HP; crit/aim/mana regen). **Appearance NEVER changes — stats only.** (Costumes from codes like `JARRED` are separate, optional outfits.) | 📋 |
| **Special item unlocks** | Artifacts, accessories, cat accessories, quest items (inventory spec §12). | 📋 |
| **369-level magic sword + forging** | Collect materials → forge → level the sword (B2.3); visible stage changes at milestones; real gameplay value every step. | 📋 |
| **Inventory** | Weapons, health packs, mana items, materials, collectibles, quest items, artifacts, accessories, consumables, rewards; view/equip/use/inspect. | 📋 |
| **The girl playable** (`YELLOW DRESS`) | Own movement/combat animations, dialogue, abilities (Sonic Singing Blast, Musical Healing, Harmony Shield, AoE Singing Attack, Ultimate Vocal Ability), alternate storyline where she rescues LIL SYNN, converging with the main ending. | 📋 |
| **Cat companion** | Follows, sits, pets, plays, investigates, points, warns, finds treasure/secret passages, assists in some fights. Needs the standing cat model. | 🔨 model |
| **Lost Kittens quest** | Cat menu → quest; glowing pawprints; kittens hidden/trapped/guarded, each with personality; rewards (accessories, HP/mana upgrades, items, weapons, achievements, abilities); all kittens = special reward. Starts in Level 1. | 📋 |
| **PINK: Lost Microphone quest** | Code `PINK` (main menu) **activates** the quest only; find the cat → it knows where the mic is → pawprints/clues → hidden areas/puzzles (forest caves, ruins, underwater chambers, kitten hideout, inside the Dreaming Whale) → recovery cinematic → mic restored + special skin/upgrade + achievement + cat moment. | ✅ activation (prototype), 📋 quest |
| **Dreaming Whale adventure** | B4. | 📋 |
| **Achievements** | Every kitten, every secret, all weapons, sword 369, all bosses, musical memories, Dreaming Whale, PINK quest, all playable characters, no-cheat finish, all secret worlds, true ending. | 📋 |
| **Multiple endings** | Standard, True, Completionist, Secret Shadow Man lore ending (no full replay needed to see them). | 📋 |
| **Cutscenes** | Opening, between every level, before/after bosses, discoveries, introductions, revelations, ending; camera rails + subtitles; Cutscene Gallery replays them; music never interrupts dialogue. | 📋 |
| **Concert finale** | Dragon resolved → rescue → concert stage → lights → the **actual supplied recording of "Rescue You (Acoustic)"** → the girl reacts → LIL SYNN performs (lip-sync where possible) → credits. Respects mute; never interrupted by random music. | 📋 |
| **Music** | Random LIL SYNN tracks from `audio/tracks.json`, no immediate repeats, explore/combat/boss/cinematic moods, independent music/SFX/master (+dialogue/ambient) controls in **both** main and pause menus, persisted. | ✅ prototype |
| **Menus** | Main: New, Continue, Load, Character Select, Inventory, Upgrades, Achievements, Settings, Cutscene Gallery, Credits (+ secret `Ctrl` code entry). Pause: Resume, Inventory, Character/Equipment, Settings, Music/SFX, Save, Load, Main Menu (no code entry except `MESS`). | ✅ prototype, 📋 rebuild |


## B4. Level and realm design

### B4.1 How every realm is built (same recipe, different identity)
1. **Look sheet first:** palette, HDRI, fog color/density, grade, hero landmark, 3–5 reference images → Jarred approves (Drive `RENDERING`).
2. **Kit:** 15–40 reusable GLBs (Triverse + CC0), each with LOD0–2, sharing 1–3 texture atlases (KTX2).
3. **Layout as data:** `assets/realms/<id>/realm.json` (zones, terrain/heightmap, kit placements, spawn points, triggers, enemy waves, puzzles, secrets, kittens, music mood, cutscenes). The engine builds the realm from data, so new levels are content work, not new code.
4. **Gameplay pass:** traversal (B3) → enemies → puzzles → secrets/kittens → boss.
5. **Story beat cutscene** at the end (table below) → load next realm.
6. **Test:** Playwright route-through + screenshots on phone and desktop tiers; fps within budget (B2.2).

### B4.2 Realm table (from the master spec §6–7, §15)
| # | Realm | Look (📋) | Mechanics / content (spec) | Enemies & boss (📋 unless spec) | Story beat after it (spec) | Status |
|---|---|---|---|---|---|---|
| T | **Enchanted Meadow** | Warm sun, lush green, pink flowers, giant trees, stream, waterfall, distant mountains | Training level, free roam, Pink Cello, portal | Gloomlings (gentle, burst into flowers) | Shadow Man takes the girl | ✅ prototype, 🔨 rebuild scaffold |
| 1 | **Whispering Woods** | Deep emerald, god rays, bioluminescent plants, mist | Magical plants, hidden paths, secret caves, first major fights; Lost Kittens begins | Corrupted forest creatures (moss sprites, thorn foxes); boss: an ancient corrupted tree spirit | Forest creatures have become corrupted | 📋 |
| 2 | **Lost Kingdom** | Golden-hour stone, banners, ivy, purple dusk | Towers, ruins, climbing, platforming, inscriptions, magical mechanisms, environmental puzzles | Animated armor/statue guardians (cute-stern); boss: the Gate Golem | Ancient inscriptions reveal music has magical properties | 📋 |
| 3 | **Sunken World** | Ocean blues, caustics, coral glow, light shafts | Swimming, oxygen meter, underwater ruins/combat, hidden chambers, ancient guardian | Gloom jellies, crab knights; the **underwater guardian** (spec, an ally-figure) | Guardian: Shadow Man is collecting ancient power fragments | 📋 |
| 4 | **Skybound Isles** | Pastel sky, huge clouds, floating islands, waterfalls into the void | Flying, gliding, aerial combat, magical currents, sky puzzles, panoramas | Storm sprites, gloom gulls; boss: the Thunder Kite | Corruption is spreading to other worlds | 📋 |
| 5 | **Shadow City** | Neon pink/purple on wet streets, rooftops, lanterns | **Driving**, vehicle chases, obstacles, urban exploration, hidden alleys/rooftops | Shade drivers, graffiti wisps; boss: chase + rooftop duel | Shadow Man reveals he already knows LIL SYNN's abilities | 📋 |
| 6 | **Forgotten Realm** | Ancient teal-and-gold, overgrown temples, starlit sky | Ancient puzzles, secret chambers, lost civilizations, challenging enemies, **optional bosses**, hidden artifacts | Rune sentinels; optional bosses | Evidence Shadow Man may not be the ultimate threat | 📋 |
| 7 | **Cosmic Frontier** | Deep space purples, nebulae, ringed planets | Space travel, planets, asteroids, alien environments, **gravity mechanics**, cosmic musical puzzles | Comet critters; boss: the Constellation Beast | More about the Purple Dragon and the origins of musical energy | 📋 |
| 8 | **Shadow Dimension** | Inverted colors, floating geometry, soft violet dark (never horror) | Harder challenges, strange rules, Shadow Man encounters, story revelations | Mirror-shades; boss: Shadow Man trial (mentor test) | The truth revealed; prepare for the final confrontation | 📋 |
| F | **Dragon's Realm** | Spectacular pink-gold sky, crystal spires, sunset clouds | Multi-stage exploration, **Purple Dragon** final boss (aerial phases, pink fireballs, energy waves, crystals, hazards, telegraphed attacks, discoverable weaknesses), rescue, concert | Purple Dragon (lore from "Rescue You" ❓) | Rescue → "Rescue You (Acoustic)" concert → credits | 📋 |
| W | **Dreaming Whale** | Underwater-pink glow, floating gardens inside, waterfalls, glowing chambers | Discover (hidden ocean / floating world / secret dimension), talk to the whale, climb aboard, explore inside, help tiny creatures, musical puzzles, treasures, **a lost kitten**, awaken/help the whale through music, travel between dimensions; possible PINK mic location | Few enemies; wonder over combat | Optional; ties to dimensions/dragon | 📋 |
| S | **Secret worlds** | Each its own | Cloud Kingdom, Giant Garden, Crystal Symphony, Sweet Kingdom, Musical Dimensions, Hidden Concert Stages (`HEADLINER`), Magical Kitten Sanctuaries, + `SYNTIENT` developer room; each holds something meaningful (rare items, weapons, lore, characters, abilities, quests, achievements) | — | — | 📋 |

**Traversal (spec §7) placed where it fits:** ziplines (Lost Kingdom), swinging (Woods), wall jumps (Kingdom/City), gliding (Skybound), creature riding (Woods/Skybound), moving platforms (Kingdom/Forgotten), water currents (Sunken), gravity zones (Cosmic/Shadow Dimension), hidden climbing routes (everywhere).

### B4.3 Scaling to "369 levels" / "23 realms" ❓ UNCONFIRMED
The count is **not confirmed** (see "What I need from Jarred" D1). The architecture is data-driven so either answer works without rewriting the engine:
- **Realm → zones → stages.** A realm is a set of kits + a look; a **stage** is one `stage.json` (layout, objectives, enemies, secrets) built from that realm's kit. Adding a stage = new JSON + maybe a few props.
- **Option A — spec as written (10 worlds + Whale + secret worlds):** each world has 3–6 zones; 369 is the sword. (~45–60 stages total.)
- **Option B — 23 realms, 369 levels:** **23 realms × 16 stages = 368, + 1 final stage (Dragon's Realm concert) = 369.** Each realm: 12 story stages + 3 challenge/secret stages + 1 boss stage. The 10 spec worlds + Dreaming Whale + 7 secret worlds = 18; 5 more realms would need names/themes from Jarred.
- **Option C — 9 realms × 41 stages = 369** (matches Jarred's earlier "9 realms and 369 levels").
- Reuse rules so it stays high quality: each realm's kit is used by all its stages; stages vary by layout, time of day, weather, objectives (rescue, race, puzzle, arena, stealth, chase, music rhythm), and remix with procedural placement (seeded) under hand-placed landmarks. Story beats stay on the realm boundaries (spec beats are per realm).
- Effort honesty: 369 hand-made stages is a very large content job; Option B/C needs many sessions per realm (B10).

---

## B5. Characters

### B5.1 The four locked leads ✅ (details in HANDOFF §4 and `game2/assets/characters/CHARACTERS.md`)
LIL SYNN, the girl, the cat, Shadow Man: Jarred's own Triverse models, **look locked forever**. Current GLBs work but tear in motion → **A-pose re-makes requested** (top section). After re-rig: girl's skirt on spring bones (B2.3), cat gets a full quadruped set (idle, walk, run, jump, sit, sleep, groom, play, hiss, point, react), Shadow Man smoke/purple glow as runtime FX.
Missing humanoid clips (no free CC0 source yet): climb, glide, block, weapon switch, heal, microphone absorb, victory, concert performance, driving; 📋 hand-key in Blender or find CC0/Mixamo equivalents (license check first).

### B5.2 New characters needed
| Character | Needs a new 3D model? | Who makes it | Rig | Status |
|---|---|---|---|---|
| **Purple Dragon** | Yes (hero quality) | Jarred or Hark via Triverse | Custom: spine, neck, jaw, 4 legs, 2 wings (3 bones each + membrane), tail chain | 📋 ❓ lore |
| **Dreaming Whale** | Yes (hero quality) | Triverse | Spine chain, jaw, 4 fins, tail flukes (mostly procedural swim) | 📋 |
| **Kittens** (Lost Kittens quest, several) | Yes, 1 base + color/accessory variants | Triverse | Same quadruped rig as the cat, scaled | 📋 |
| **Gloomlings / realm enemies** (1–3 per realm) | Yes | Triverse | Simple rigs, shared clips per body type | 📋 |
| **Bosses** (1 per realm + optional) | Yes | Triverse | Custom per boss | 📋 |
| **Underwater guardian** (spec) | Yes | Triverse | Custom | 📋 |
| **NPCs / villagers / merchants / tiny creatures** | Yes, few bases + variants | Triverse | Shared humanoid UAL skeleton (gets all 29 clips free) | 📋 |
| **The girl (playable)** | No (same locked model) | — | + her own ability clips | 📋 |
| **JARRED costumes** (spec: gold-and-pink legendary, black-and-gold creator, SYNOVA MEDIA, crown-themed, secret premium) | Yes, as **separate outfit models** that keep the mask, pink aviators and silhouette | Triverse from LIL SYNN's ref | Same skeleton as LIL SYNN | 📋 |

### B5.3 How to make a new character in Triverse (right pose)
1. Make or pick a front reference image (Triverse image tools or concept art).
2. **Image Tools → "T Pose & A Pose"** → A-pose for humanoids; animals **standing on all fours, legs apart, tail out**; winged creatures with **wings spread**.
3. Generate 3D: **50K polycount** (heroes like the dragon/whale 80–100K), **2K textures**, **textured GLB**.
4. Check: limbs, wings, tail, dress/cape and props (feather, weapons) **not touching** the body.
5. Drop it in the Drive `3D` folder (or Hark saves it there when it generates).

### B5.4 How Hark rigs a model (Blender headless pipeline, scripts in Hark workspace `rth/final/`)
1. Decode (Draco → plain with `undraco.mjs`), weld, reduce to budget with UVs kept.
2. Normalize to the contract: meters, target height, Y-up, faces +Z, origin at feet.
3. **Humanoids:** fit the Quaternius UAL skeleton to body landmarks; skin with Blender automatic (bone-heat) weights (works once the model is in A-pose); rigid parts (mask/hood/glasses/hat/necklace) bound to Head/neck/chest.
4. **Quadrupeds / creatures:** custom rig (spine, neck, head, tail chain, legs, wings/fins), weights by heat or distance, clips hand-keyed procedurally in Python.
5. Retarget CC0 clips (world-space rotation copy, then bake), lowercase names.
6. Spring-bone chains for cloth/hair/tails exported as named bones; physics runs in-engine (B2.4).
7. Export GLB (WebP 2048 / KTX2), render a review sheet → Drive `RENDERING` → Jarred approves → push.

---

## B6. Secret codes and Easter eggs

### B6.1 Rules (spec §14 + Jarred)
- Entered from the **MAIN MENU only**: press `Ctrl` (desktop) or the **🔑 SECRET CODE** button / long-press the title (touch). **Never** in gameplay, combat or the pause menu.
- **Case-insensitive**; spaces normalized. Invalid code → friendly message, nothing changes.
- Codes **never corrupt or delete saves**; unlock states are saved.
- A code that starts a quest **activates the quest**, it does not hand over the reward (`PINK`).
- **`ROSIE` is always spelled ROSIE** (never ROSUE).
- **One exception:** `MESS` works only in the **pause menu** code box (and only after `JUNE23`).

### B6.2 Required codes
| Code | Effect | Status |
|---|---|---|
| `ROSIE` | Unlock everything: all levels, all items, fully unlocked **Level 369** magic sword | ✅ prototype |
| `LIL SYNN` | Magic sword **Level 5** | ✅ prototype |
| `YELLOW DRESS` | The girl becomes **playable** | ✅ flag (prototype), 📋 content |
| `SHADOW MAN` | **Double max HP** for the whole game | ✅ prototype |
| `CELLO` | Unlock the **Pink Cello** (spec: 75% AoE; rebuild rule: AoE, 30% attack, 10-min cooldown ❓) | ✅ prototype |
| `PINK` | **Activates** the Lost Microphone quest with the cat | ✅ activation |
| `JARRED` | Exclusive LIL SYNN **costumes** (keep mask, pink aviators, identity) | ✅ flag + Wardrobe (prototype), 📋 real outfits |
| `JUNE23` | **Song Selector** (🎵 SONGS in main + pause menu; picked song repeats; saved) | ✅ prototype |
| `MESS` | Pause menu only: back to random songs (after `JUNE23`) | ✅ prototype |
| `HEADLINER` | Unlock the **secret concert level** | ✅ flag (stored), 📋 level |

### B6.3 Optional codes (spec §14, bonus content, must not clash with the required ones)
| Code | Effect | | Code | Effect |
|---|---|---|---|---|
| `PINK MAGIC` | Unlimited mana | | `GOLDEN TICKET` | Unlock bonus areas |
| `GOD MODE` | Invincibility | | `STAGE LIGHTS` | Concert outfit |
| `INFINITE HEARTS` | Unlimited health | | `ACOUSTIC` | Acoustic performance mode |
| `SONIC BOOM` | Maximum Sonic Blast | | `SHADOW HUNTER` | Shadow Man-inspired outfit |
| `CROWN` | Royal golden outfit | | `PURPLE RAIN` | Pink and purple magical particles |
| `BLACK CAT` | Special cat abilities | | `CAT DAD` | Tiny crown for the cat |
| `LOST KITTENS` | Reveal kitten locations | | `MEOW` | Temporarily enlarge the cat |
| `GALAXY` | Cosmic outfit | | `ENCORE` | Replay the final performance |
| `WINGS` | Unlock flight where supported | | `SYNTIENT` | Secret developer-themed room |
| `UNDERWATER` | Unlimited oxygen | | `LIL LEGEND` | Legendary gold-and-pink outfit |
| `FAST LANE` | Unlock vehicles | | `369` | Maximum magic sword level |
| `BOSS MASTER` | Unlock boss replay | | `PINK STORM` | Powerful AoE ability |
| `MUSIC BOX` | Unlock all musical weapons | | | |

Using any cheat marks the save so the "Finish without cheats" achievement stays honest (spec §16).

### B6.4 Foreshadowing and hidden content
- Meadow foreshadowing (B3.2 list) repeats in new forms each realm: dragon constellation in skies, whale-shaped clouds/shadows, black notes near Shadow Man, the cat staring at secrets.
- **Musical memories** collectibles (achievement) tell the origin of musical magic.
- 3-6-9 motif: sword milestones, hidden 3/6/9-note melodies that open secret doors.
- Kitten Sanctuaries, Hidden Concert Stages, Crystal Symphony etc. reached by secret routes (B4.2 S).
- `SYNTIENT` room: a cozy studio with SYNTIENT RECORDS / SYNOVA MEDIA touches and developer notes.
- Secret Shadow Man lore ending for players who find all his hidden lore pieces.

---

## B7. Future paths (step by step)

### B7.1 (a) Downloadable Android game
**Path 1 — wrap the web build (fastest, keeps one codebase):**
1. Finish the PWA (`manifest.json`, `sw.js`, icons 192/512, offline shell) — same as the prototype.
2. **Option TWA (Trusted Web Activity):** install Node + JDK, `npm i -g @bubblewrap/cli`, `bubblewrap init --manifest https://lilsynn.com/game/manifest.json`, `bubblewrap build` → signed `.aab`. Add `/.well-known/assetlinks.json` to lilsynn.com so the app opens full-screen without a browser bar. Runs in the phone's Chrome engine (best WebGL performance), needs the site online for first load.
3. **Option Capacitor:** `npm i @capacitor/core @capacitor/cli @capacitor/android`, `npx cap init "Road To Her" com.synovamedia.roadtoher`, set `webDir` to the game folder, `npx cap add android`, `npx cap copy`, open in **Android Studio** (free) → build signed `.aab`. Assets ship inside the app (fully offline); larger download.
4. For "higher quality" on Android: ship the **ultra** texture set and higher tier defaults on capable phones (detect GPU via `WEBGL_debug_renderer_info` + fps sampling).
5. **Google Play Console**: one-time developer registration fee (**verify current terms**), store listing, content rating questionnaire, privacy policy URL (spec §22.7), upload `.aab`, internal test track → production.

**Path 2 — native port** (Unity or Unreal, B7.2) when you want console-level graphics; much more work, gameplay rewritten.

### B7.2 (b) Porting to Unity or Unreal Engine 5
**Licensing:** Unity Personal is free below a revenue/funding threshold; Unreal Engine is free with a royalty above a revenue threshold per product. **Verify current terms** on unity.com and unrealengine.com before committing (they have changed before).

**What transfers / what doesn't**
| Transfers | Has to be rebuilt |
|---|---|
| All GLBs (characters, props, creatures), textures, HDRIs, animations (glTF clips) | All gameplay code (JS → C# in Unity, Blueprints/C++ in Unreal) |
| Level layouts as data (`realm.json` → import script) | Shaders (GLSL → Shader Graph / Unreal materials) |
| Music, SFX, story, dialogue, cutscene scripts (as text) | Menus/HUD, save system, input, post FX |
| Design numbers (B2.3 formulas, codes table) | Web-only things (service worker, import map) |

**Unity (free Personal tier):**
1. Install **Unity Hub** → a current LTS editor → template **3D (URP)** for phones/web-like look, or **HDRP** for PC high-end.
2. Package Manager → add **glTFast** (`com.unity.cloud.gltfast`, Apache-2.0) → drag GLBs into `Assets/`.
3. For characters: import (or re-export from Blender as FBX) → Rig tab → **Animation Type: Humanoid** → Configure the avatar (the UAL skeleton maps cleanly) → clips retarget between all humanoids.
4. Materials: glTFast creates URP/HDRP Lit materials; check normal maps and set the ARM channels (URP uses a Mask Map: R metal, G AO, A smoothness = 1 − roughness).
5. Lighting: HDRI skybox, one directional light, Adaptive Probe Volumes / light probes, bake static lighting; post: Volume with Tonemapping (ACES/Neutral), Bloom, SSAO, Color Adjustments.
6. Rebuild gameplay: CharacterController or Rigidbody movement, Cinemachine camera, Animator state machine (idle/walk/run/jump…), Input System (keyboard, touch, gamepad), ScriptableObjects for weapons/codes/levels.
7. Build: Android (IL2CPP, ARM64, ASTC textures) or Windows; WebGL build possible too.

**Unreal Engine 5:**
1. Install **Epic Games Launcher** → Unreal Engine 5.x.
2. Enable the **glTF Importer** plugin (built in) → import GLBs (or FBX from Blender for skeletal meshes, often smoother).
3. Characters: create/assign a Skeleton; use **IK Rig + IK Retargeter** to map the UAL skeleton to UE's Mannequin so you can use its animation sets.
4. Materials: master material with BaseColor, Normal, packed ORM (R=AO, G=Roughness, B=Metallic) — glTF's ARM order matches.
5. Lighting: **Lumen** global illumination + reflections, Sky Atmosphere + Volumetric Clouds + Exponential Height Fog, HDRI Backdrop; **Nanite** for static environment meshes (not for skinned characters); Virtual Shadow Maps.
6. Rebuild gameplay with the Third Person template (Enhanced Input, Character Movement Component, Animation Blueprint, Blueprints/C++).
7. Package for Windows/Android (Android needs Android Studio + SDK/NDK; use scalability settings for mobile).

### B7.3 (c) Making your own animations in Blender from your GLBs
1. **Install Blender** (free, blender.org; 4.x LTS). 
2. **File → Import → glTF 2.0 (.glb)** → pick your character (use the **A-pose** version).
3. Check the pose: front view (`1` on numpad), arms ~45° down and clear of the body, model faces −Y in Blender (that's +Z in the game after export), feet on the ground at the origin. Apply scale: `Ctrl+A → All Transforms`.
4. **Rig it — pick one:**
   - **Rigify** (built into Blender, free): Edit → Preferences → Add-ons → enable Rigify → Add → Armature → Human (Meta-Rig) → line up bones with the body in Edit Mode → **Generate Rig** → select mesh, then rig → `Ctrl+P → With Automatic Weights`.
   - **Mixamo** (free with an Adobe account; **verify current terms**): export FBX from Blender → upload at mixamo.com → place chin/wrists/elbows/knees/groin markers → auto-rig → download with animations (FBX, "With Skin") → import into Blender.
   - **AccuRIG** by Reallusion (free; **verify current terms**): load FBX/OBJ → auto-rig → export FBX for Blender.
   - Or ask Hark: the game's rig is the **Quaternius UAL** skeleton, so your clips will play on every humanoid in the game.
5. **Weight painting basics:** select the mesh → Weight Paint mode → pick a bone (Ctrl+click) → red = moves fully with the bone, blue = not at all → brushes **Add / Subtract / Blur**; turn on **X-Mirror** for symmetry; test by posing (Pose Mode, `R` to rotate bones); fix armpits, elbows, knees, the dress hem.
6. **Keyframing:** Pose Mode → choose bones → `I` → *Location & Rotation* → move the time cursor → pose → `I` again. Use the **Dope Sheet → Action Editor** to name each action (lowercase: `idle`, `walk`, `climb`, `mic_absorb`, `concert`…), the **Graph Editor** to smooth curves. Loops: make the last frame match the first. Game speed: 30 fps is fine.
7. **NLA editor:** push each action down as an NLA strip ("Push Down") so several actions live in one file and all export.
8. **Export:** File → Export → glTF 2.0 → **GLB** → Include: Selected Objects; Data → Mesh: Apply Modifiers; **Animation:** on, mode **Actions** (or NLA Tracks), "Always Sample Animations" on; Y-up on. Drop the GLB in the Drive `3D` folder and tell Hark.
9. **Free animation sources** (check each license before use; log it in `ASSET_LICENSES.md`):
   - **Quaternius Universal Animation Library** — CC0 (already used in the game).
   - **Mixamo** — free with Adobe account, usable in games; raw files can't be redistributed on their own (**verify current terms**).
   - **CMU Graphics Lab Motion Capture Database** — free to use (the site states free for any use; **verify**), BVH conversions exist; needs retargeting/cleanup.
10. **Free mocap from video (verify each license first):** **FreeMoCap** (open source, multi-camera), **MediaPipe Pose** (Google, Apache-2.0) + Blender add-ons that convert it to a rig, **Rokoko Video** (free tier, account needed). Expect cleanup in the Graph Editor.
11. **Useful free add-ons:** Rigify (built in), **Auto-Rig Pro** is paid (skip), "Bone Widget", **Geometry Nodes** (built in), the built-in glTF exporter.

### B7.4 (d) Building environments for the characters
1. **Plan the space:** sketch the area: start point, landmark (something tall you can see from everywhere), paths, secrets, where the portal is.
2. **Gather pieces (free):**
   - **Triverse** for hero props/buildings in the LIL SYNN style (castle pieces, portal, cello, crystals).
   - **Poly Haven** (CC0): HDRIs, PBR textures, scanned models.
   - **ambientCG** (CC0): PBR textures.
   - **Quaternius** (CC0): nature, buildings, creatures kits.
   - **Kenney** (CC0): props, modular kits.
3. **Blender scene assembly:** `File → Import` each GLB, **Link/Append** reusable pieces, use **Shift+D** (copy) or **Alt+D** (linked copy, same mesh = instanced in game), keep real-world scale (a door ~2.1 m).
4. **Terrain:** Add → Mesh → Grid (high subdivision) → Sculpt mode (Draw, Smooth, Flatten) or the free **A.N.T. Landscape** add-on (an official free extension since Blender 4.2) → paint texture blends with vertex colors or a splat map (R=grass, G=dirt, B=rock).
5. **Scatter:** Geometry Nodes "Distribute Points on Faces" → "Instance on Points" for grass, flowers, rocks (export positions, the game re-creates them with instancing).
6. **Lighting look:** World → HDRI from Poly Haven; one Sun light; Filmic/AgX view transform; render a preview in EEVEE to judge mood.
7. **Bake (optional):** bake AO/lightmaps for static buildings (Cycles → Bake) to make them look rich in the browser.
8. **Export to the game:** GLB per piece or per zone, Y-up, apply transforms; or send Hark the `.blend` and Hark converts it into `realm.json` + optimized GLBs (gltf-transform meshopt + KTX2).
9. **Review:** Hark renders it in-engine and posts a sheet to Drive `RENDERING`.

---

## B8. Tools Hark uses (and will use)
| Tool | Use | Status |
|---|---|---|
| **Blender 4.3 (headless, Python `bpy`)** | Reduce, rig, weight, retarget, bake, render sheets (`/tmp/blroot`, reinstall per session; launcher `bl.sh`; scripts `rth/final/`) | ✅ |
| **gltf-transform** (Node) | meshopt, KTX2/WebP, resize, dedup, prune, simplify for LODs | ✅ |
| **ImageMagick** | Texture resizing, atlases, channel packing (AO/Rough/Metal → ARM), contact sheets | ✅ |
| **Playwright + Chromium (SwiftShader WebGL)** | Automated play tests and screenshots of the real game | ✅ |
| **git / GitHub** (`LILSYNNOFFICIAL/LILSYNNOFFICIAL`) | Push to `main`, author LILSYNNOFFICIAL | ✅ |
| **Google Drive** | Spec + `3D` folder `1TjpeCDZpjUrLwwRl9MfOBbakwjdrO4PE` (models in), **`RENDERING` folder `1a6OKdVAkvqezkmudy8AkMiadHi6r22AY`** (review renders out), music folder `1qoviagtzcS9naG0HqsAoBPx_zgoaUtKo` | ✅ |
| **Vercel** | Auto-deploys `main` to lilsynn.com | ✅ |
| **triverse.ai** (API/MCP or web studio) | Generate props, environments, enemies, creatures | 📋 waiting on access |
| GitHub Actions | Music sync (needs secrets) | ✅ built, off |

---

## B9. Rules

### B9.1 Usage budget (Hark)
- **Hard stop at 90% of daily or monthly usage:** stop, update this README, commit and push to `main`.
- Keep the **monthly low**: one worker at a time, economical sessions, no long trial-and-error loops (~a full day of work ≈ 20% of the month). A 15%/day cap was suggested, **not set** ❓.

### B9.2 Git workflow
- **Push to `main` for everything** (approved by Jarred). No branches or PRs. Author `LILSYNNOFFICIAL`. Vercel deploys automatically.
- After each piece: update HANDOFF status + this bible's status marks, commit, push, review render to Drive `RENDERING`.
- **No secrets in the repo, ever** (API keys, service-account JSON, Supabase service keys go in GitHub Secrets / Hark's secure form).

### B9.3 Quality bar
- **PS3-era minimum, and the quality of Jarred's Triverse GLBs throughout** — characters, props, environments, effects.
- Nothing silly, cheap, cartoony-plastic, or placeholder. Never horror. Never a generic three.js demo.
- **Never blame the phone**: lower tiers drop expensive effects, never the art quality of characters.
- Verify in a real browser before calling anything done (spec §26 test lists apply to every system).

### B9.4 Licensing
- **Free only: CC0 / CC-BY** assets, free/open-source tools (MIT, Apache-2.0, Zlib, BSD, CC0). No NC licenses, no paid assets, no ripped assets.
- Log everything in `game/ASSET_LICENSES.md` (name, source, version, license, attribution).
- Jarred's Triverse models: owned by Jarred / SYNTIENT RECORDS (Triverse output terms: **verify current terms**).
- Music: LIL SYNN recordings by owner's approval; `MUSIC_RIGHTS.md` register; master + sync rights confirmed before commercial release.

### B9.5 Legal pack before public/commercial release (spec §22.11)
Terms of Use / EULA · Privacy Policy · copyright and attribution notices · third-party license inventory · music-rights register · sync/master permissions · contributor agreements · trademark clearance · infringement contact procedure · account deletion/data retention (if accounts) · age-rating/platform docs · **attorney review**. Required credit wording (spec §23): **Made by Hark AI, ChatGPT by LIL SYNN / Jarred Gainer 2026 SYNOVA MEDIA**.

---

## B10. Roadmap (rough effort in Hark usage; one session ≈ part of one day under the budget rules)
| Phase | Work | Rough effort | Status |
|---|---|---|---|
| 0 | Characters locked, rigged, 29 clips | done | ✅ |
| 0b | Game bible + handoff (this README) | done | ✅ |
| 1 | **Re-rig A-pose characters** (girl spring-bone skirt, standing cat quadruped set, Shadow Man FX) | ~1 day (cat 6–8%, dress ~4%, others small) | ⏳ waiting on A-pose GLBs |
| 2 | Engine + **Enchanted Meadow** look preview → Jarred approves | 1–2 days | 🔨 scaffold |
| 3 | **Training level** (all lessons, free roam, Pink Cello, portal, kidnap cutscene) | 25–40% of a day per session → ~2–3 days | 📋 |
| 4 | Core systems: menus, save, audio, codes, HUD, inventory, progression, sword | 2–4 days | 📋 |
| 5 | Realms 1–8, one at a time (look sheet → kit → layout → gameplay → boss → beat) | ~2–4 days each with Triverse assets | 📋 |
| 6 | Quests (Lost Kittens, PINK), girl playable + alternate story, costumes | 3–5 days | 📋 |
| 7 | Dreaming Whale + secret worlds | 3–6 days | 📋 |
| 8 | Purple Dragon finale + "Rescue You (Acoustic)" concert + credits + endings | 3–5 days | 📋 ❓ lore |
| 9 | Optional Supabase cloud saves, PWA polish, Android wrapper | 1–3 days | 📋 |
| 10 | Full testing (spec §26), performance pass, legal pack | 2–4 days + attorney | 📋 |
| — | If **369 levels / 23 realms** is confirmed: multiply phase 5 accordingly (many weeks) | — | ❓ |

Effort numbers are estimates, not promises; they depend on Triverse access, approvals and the usage budget.

---

# 🕹️ CURRENT PROTOTYPE (game/) DOCS

## The story

The adventure begins in a beautiful enchanted meadow, where **LIL SYNN** lives peacefully alongside a mysterious **girl in a yellow dress** and his fluffy black **cat** companion. But beneath the beauty of this magical world lies an ancient power waiting to be discovered.

LIL SYNN soon learns that music is more than sound: it is magic. Through his enchanted **microphone** he can absorb the hearts left behind by defeated enemies and transform them into **pink magical energy** that fuels his musical attacks.

Everything changes when a mysterious figure known as **Shadow Man** appears and takes the girl away through an unstable magical portal. Confused and determined, LIL SYNN sets out after her with his loyal cat.

At first LIL SYNN believes Shadow Man is his enemy. But things are not what they seem. **Shadow Man isn't evil. He is a mysterious guide** who has set a series of challenges in motion to teach LIL SYNN some of life's most important lessons: how to be brave when he's afraid, strong when life becomes difficult, kind when others need help, and compassionate even when he doesn't understand someone else's struggles.

The journey crosses enchanted forests, ancient kingdoms, underwater civilizations, floating islands, corrupted cities, forgotten realms and the far reaches of outer space. Ancient inscriptions reveal fragments of power that affect whole worlds, a spreading corruption, and a much larger mystery involving the origins of musical magic and a magnificent **Purple Dragon**. Along the way LIL SYNN helps the cat find its missing kittens, recovers his own lost microphone, and meets the gentle **Dreaming Whale**, whose glowing world connects dimensions.

In the **Dragon's Realm**, LIL SYNN faces his greatest challenge. Victory depends not on strength alone but on everything Shadow Man has taught him: courage, compassion, kindness, and the ability to understand rather than simply fight. Finally reunited with the girl, the adventure becomes a concert: the lights rise and the real recording of **"Rescue You (Acoustic)"** begins, while Shadow Man watches from a distance, his purpose understood.

> *True strength isn't about how powerful you are, but about who you choose to be.*

---

## Gameplay

### Controls

| Action | Desktop | Mobile / touch |
|---|---|---|
| Move | `W` `A` `S` `D` / arrow keys | Left virtual joystick |
| Run / sprint | Hold `Shift` (keep running to sprint) | Push the stick all the way |
| Jump / double jump | `Space` (again in the air); jump near a ledge to grab and pull up | **JUMP** |
| Melee (mic swing) | `V` or right-click | **HIT** |
| Dodge roll (untouchable while rolling) | `C` | **ROLL** (context button) |
| Climb vines | Walk into the vines, `W` / `S` up/down, `A` / `D` sideways, `Space` leap off, `C` let go | Stick up/down, **JUMP** leaps off, **DROP** lets go |
| Swim / dive | Move to swim; hold `C` to dive, release to surface; `Space` to jump out | Stick to swim; hold **DIVE**; **JUMP** to climb out |
| Camera | Mouse (click the game to lock the mouse) or drag | Drag on the right side of the screen |
| Aim | Mouse: a small crosshair appears only while the mouse moves | Soft auto-aim at the nearest target in front |
| Sonic Blast / fire weapon | `E` or click | **♪** |
| Switch weapon | `Q`, mouse wheel, `1` `2` `3` | **⇄** |
| Microphone: absorb hearts into mana | `R` | **MIC** |
| Interact (chest, cat, the girl, Shadow Man) | `F` | **USE** |
| Use a health pack | `H` | **✚** |
| Pause | `Esc` / `P` | **II** |
| Music: next random song | `N` | **»** on the HUD music player / pause menu |
| Music: pause / play | `M` (saved as Music on/off) | **❚❚ / ▶** |
| Music: replay current song | `B` | **↺** |
| Song Selector (after code `JUNE23`) | Main menu or pause menu → **🎵 SONGS** | same |
| Pause-menu code box (only `MESS`) | `Ctrl` in the pause menu, or **🔑 CODE** | **🔑 CODE** |
| Secret codes | `Ctrl` **on the main menu only** | **🔑 SECRET CODE** button (or long-press the title) on the main menu |

The HUD music player (top right) shows the current song title with **↺ replay**, **❚❚/▶ pause-play** and **» next** buttons; the pause menu has the same controls in a **NOW PLAYING** panel (music keeps playing quietly while paused so you can use them). Keys `N` / `M` / `B` work in gameplay and in the pause menu. Next always picks a random song and never repeats the one that just played.

The game detects the input you are using and switches the on-screen hints and touch buttons automatically. On phones it fills the screen in portrait or landscape, respects notches and safe areas, and never scrolls or zooms.

### Tutorial: Shadow Man's lessons (Enchanted Meadow)

**Shadow Man** (a living shadow in a fedora, very white sharp grin, neon peacock feather: mysterious and playful, never horror) is the tutorial guide. He walks ahead to each lesson station, waits if you fall behind, and speaks every hint: the hint box is his dialog box (speaker **SHADOW MAN**) and his lines also appear as subtitles. **The girl** (brown hair, hazel eyes, yellow dress, pink flats) quietly follows *him* the whole tutorial, a few meters behind. **The cat** stays with LIL SYNN. Every lesson has a real check, with desktop or touch hints picked automatically.

| # | Lesson | How it is checked |
|---|---|---|
| 1 | Move | walk 5 m |
| 2 | Look / camera | turn the camera |
| 3 | Run / sprint | run down the path |
| 4 | Jump | clear the fallen log |
| 5 | Double jump + ledge grab | stand on top of the tall Echo Rock |
| 6 | Climb | climb the vine wall to the top (new climb state) |
| 7 | Swim + dive | swim the deep pool, dive for the Moon Pearl (AIR meter: runs out → you lose hearts), climb out |
| 8 | Melee | thump three practice drums with the mic swing |
| 9 | Sonic Blast | ring three golden bells from range |
| 10 | Interact | open the chest the cat found (Star Wand) |
| 11 | Weapon switch | ring the last bell with the Star Wand |
| 12 | Combat | free the gloomlings |
| 13 | Hearts | collect the hearts they leave |
| 14 | Microphone | absorb hearts into pink mana |
| 15 | Health pack | pick up and use a health pack |
| 16 | Dodge roll | roll twice |
| 17 | Abilities | a bigger gloom wave |
| 18 | Pause / settings | pause, look at settings and the music player, resume |
| 19 | Portal | follow Shadow Man to the portal → cutscene |

**Ending cutscene:** at the portal Shadow Man praises LIL SYNN ("the best lessons never end in a meadow"), takes the girl by the hand and steps into the light with her. She turns and reaches back ("Synn—!"), he says *"If you want her back… follow the music"*, the portal flares, then folds in on itself and seals her in another dimension. LIL SYNN and the cat are left in front of the sealed stones → **To be continued: Level 1 Whispering Woods**. It is played mysterious, not evil, because he is later revealed as a mentor. Older saves are mapped onto the new lessons automatically.

### Mechanics

- **Hearts → microphone → mana.** Purified enemies drop pink hearts. Collect them, then raise the microphone: hearts spiral into it with notes and light, and every heart becomes +20 pink mana.
- **Sonic Blast.** LIL SYNN's first magic fires pink musical notes (2 mana) with trails, impact rings and synthesized musical sound. More weapons arrive as you explore: the **Star Wand** (triple starburst, 8 mana) and the secret **Pink Magic Cello** (old prototype: 75% area wave; **rebuild rule: AoE, 30% attack, 10-minute cooldown, found in free roam and required to open the portal**, see HANDOFF §6).
- **Health hearts** crack and break as you take hits; **health packs** are collectible and usable.
- **Gloomlings** are gentle corrupted creatures, not monsters. Music washes the gloom away, they burst into sparkles, and a flower blooms where they stood.
- **The cat** follows you, sits, grooms, plays, naps, warns you about gloom, and has its own interaction menu. Its **Lost Kittens** quest begins in Level 1.
- **Secret codes** work from the main menu (never in gameplay), are case-insensitive, never touch your progress, and are saved: `ROSIE`, `LIL SYNN`, `YELLOW DRESS`, `SHADOW MAN`, `CELLO`, `PINK`, `JARRED`, `JUNE23` and more.
- **`JUNE23` → Song Selector.** Adds **🎵 SONGS** to the main menu and the pause menu, listing every song in `audio/tracks.json` (title, album/folder, length). Picking one plays it **on repeat**: it overrides the random rotation and locks **Next**, and the choice is saved, so it survives reloads (great for recording gameplay for TikTok with one song). Songs load only when picked.
- **`MESS` (pause menu only).** The single exception to the main-menu rule: the pause menu's **🔑 CODE** button (or `Ctrl` while paused) opens a code box that accepts only `MESS`. It does nothing unless `JUNE23` is unlocked; then it turns repeat off and returns to random songs. Any other code there gets a friendly "main menu only" message.
- **The 369-level magic sword** grows through normal play (codes can unlock Level 5 or Level 369).
- **The Dreaming Whale**, a gigantic pink whale with its own world inside, is foreshadowed from the very first meadow.
- **Saves**: autosave after every lesson, three manual slots, versioned with migrations and verified writes, with automatic recovery from a corrupted save.
- **Audio**: LIL SYNN's own music plays at random from `audio/tracks.json` (no back-to-back repeats, exploration vs. combat moods), and music and sound effects have independent on/off and volume controls in both the main menu and the pause menu.

### Realms

| | Realm | Status |
|---|---|---|
| Tutorial | **Enchanted Meadow** | ✅ playable |
| 1 | Whispering Woods | next |
| 2 | Lost Kingdom | planned |
| 3 | Sunken World | planned |
| 4 | Skybound Isles | planned |
| 5 | Shadow City | planned |
| 6 | Forgotten Realm | planned |
| 7 | Cosmic Frontier | planned |
| 8 | Shadow Dimension | planned |
| Finale | **Dragon's Realm**: the Purple Dragon, the rescue, and the *Rescue You (Acoustic)* concert | planned |

---

## Tech

- **Engine:** hand-written JavaScript on **Three.js r160** (vendored in `vendor/three/`, MIT). No build step, no server dependencies: a self-contained static site.
- **Rendering:** PBR materials, HDRI image-based lighting (Poly Haven), ACES tone mapping, soft real-time shadows, GTAO ambient occlusion on high quality, subtle bloom only on magic, exponential haze. Custom GLSL for the sky (moving clouds, sun, stars, the dragon constellation), stream water, waterfall, portal and wind-blown vegetation.
- **World:** instanced grass blades and Quaternius CC0 plants, flowers, trees and rocks with vertex-shader wind; 3D cumulus clouds; mountains; sunbeams; butterflies; pollen.
- **Quality presets:** `low` / `med` / `high` (auto-picked; overridable in Settings or with `?q=`). A post-processing hook loads an optional `js/pipeline.js` (`createPipeline(...)`) and falls back to the built-in composer.
- **Characters:** a swappable character layer driven by [`characters.json`](characters.json): rigged **GLB** (AnimationMixer with crossfades), **sprite/billboard** (illustrated frames), or the built-in **procedural** fallback. The current GLB characters are placeholders.
- **PWA / Android-ready:** `manifest.json` + `sw.js` (offline app shell, music cached as it plays), relative paths, installable; ready to wrap with Capacitor or a Trusted Web Activity later.
- **Audio:** Web Audio graph (master / music / SFX gains), lazy-loaded 96 kbps MP3 playlist, synthesized SFX.
- **Code map:** `js/main.js` (game, tutorial, UI), `js/world.js` (meadow), `js/characters.js` (character layer), `js/audio.js`, `js/save.js`, `js/cheats.js`, `js/textures.js` (procedural textures).

## Music sync (Google Drive → game)

Songs come from Jarred's Google Drive music folder (`ACOUSTIC/`, `SINGLES/`, `ALBUMS/<album>/`). The workflow [`.github/workflows/sync-music.yml`](../.github/workflows/sync-music.yml) (script: [`.github/scripts/sync_music.py`](../.github/scripts/sync_music.py)):

- lists every audio file in the folder tree with the Drive API v3 and a **service account**;
- downloads only **new or changed** files (Drive file id + `md5Checksum` stored in the manifest); songs that shipped before the sync just get their checksum recorded, with no re-download;
- transcodes with ffmpeg to **96 kbps stereo MP3**, loudness-normalized (`loudnorm I=-14 TP=-1.5`), into `game/audio/music/`;
- updates `game/audio/tracks.json`, and commits + pushes to `main` as **LIL SYNN &lt;contact@lilsynn.com&gt;** only when something changed. Songs removed from Drive stay in the manifest (remove them by hand).

**When it runs:** daily at **midnight Pacific** (two crons, 07:00 and 08:00 UTC, with a guard that only continues when it is hour 00 in `America/Los_Angeles`, so it stays at midnight in both PST and PDT), or on demand: open [Actions → Sync music](https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/actions/workflows/sync-music.yml) → **Run workflow** → enter the passcode → **Run**. Manual runs fail immediately unless the passcode equals the `SYNC_PASSCODE` secret, and GitHub only shows the button to signed-in users with write access.

**Secrets to set** (repo → Settings → Secrets and variables → Actions): `GDRIVE_SA_JSON` (service-account key JSON; share the Drive music folder with the service account's email as Viewer), `GDRIVE_FOLDER_ID` (optional; defaults to `1qoviagtzcS9naG0HqsAoBPx_zgoaUtKo`), `SYNC_PASSCODE`.

### SYNC: `audio/tracks.json` schema

```json
{
  "version": 1,
  "updatedAt": "2026-11-28",
  "tracks": [
    {
      "id": "fly",                      // stable id (file name slug); saved as the Song Selector choice
      "title": "Fly",                   // shown in the HUD, pause menu and Song Selector
      "artist": "LIL SYNN",
      "album": "HELLO GOODBYE",         // album name for ALBUMS/<album>/..., else the top folder
      "folder": "ALBUMS",               // ACOUSTIC | SINGLES | ALBUMS
      "mood": "explore",                // explore | combat (random rotation picks by mood)
      "rotation": true,                 // false = Song Selector only (e.g. the Rescue You finale)
      "file": "audio/music/fly.mp3",    // relative to game/, or an absolute https URL
      "duration": 270.6,                // seconds (null if unknown)
      "driveId": "1V1Eb…",              // Google Drive file id
      "drivePath": "ALBUMS/HELLO GOODBYE/Fly.mp3",
      "driveMd5": null,                 // Drive md5Checksum of the source (change detection)
      "bitrate": "96k"
    }
  ]
}
```

The game builds the random rotation and the Song Selector from this file at runtime, so new entries need no code change. Hand edits to `title`, `mood` and `rotation` survive future syncs. The legacy `game/tracks.json` is only a fallback.

## Licensing

- **Music:** LIL SYNN's recordings, used by the owner's approval. See [`MUSIC_RIGHTS.md`](MUSIC_RIGHTS.md) (fields still to be verified are marked). Not CC0 and not licensed for reuse.
- **3D assets, HDRIs, libraries:** see [`ASSET_LICENSES.md`](ASSET_LICENSES.md) (Quaternius CC0, Poly Haven CC0, Vuena CC0, three.js MIT).
- **Lore:** see [`LORE_NOTES.md`](LORE_NOTES.md). Purple Dragon lore is pending confirmation from the creator.

---

## Workflow

1. **Creator input.** Jarred / LIL SYNN gives direction (story, characters, features, approvals); the signed master spec and plot are the source of truth.
2. **Plan.** Hark AI breaks each request into stages that follow the spec's development order.
3. **Build.** Hark AI codes the game (with ChatGPT assistance and Claude technical advice); helper workers source CC0 assets and build character/graphics experiments outside the repo.
4. **Test.** Every stage is checked in a real headless Chromium (WebGL): scripted gameplay flow, cheat rules, audio persistence, saves, touch controls, and screenshot reviews.
5. **Ship.** Commit and push to `main` only (no branches, no pull requests). Vercel deploys lilsynn.com automatically.
6. **Track.** This work list is updated with every push.

## Work list

### Stage 1 — Enchanted Meadow (done)
- [x] Move Broken Hearts unchanged to `/game/classic/` (still playable)
- [x] Bright magical fantasy look: pink, gold, purple, magical blue, greens, warm sun, glowing particles
- [x] Enchanted Meadow: rolling hills, instanced grass and flowers with wind, giant trees, stream, waterfall, mountains, 3D clouds, sunbeams, butterflies, pollen, portal
- [x] LIL SYNN movement: walk, run, sprint, jump, double jump, fall, land, take damage; third-person camera with mouse look
- [x] Teach-by-doing tutorial: move, run, jump, camera, aim, interact, weapon switch, combat, hearts, microphone, health packs, abilities, portal
- [x] Microphone absorbs hearts into pink mana (animated), mana bar, cracking health hearts
- [x] Sonic Blast on `E` with pink note projectiles, impact FX and synthesized SFX; small crosshair only while the mouse moves
- [x] Weapons: Sonic Blast, Star Wand, Pink Magic Cello (75% area damage, tested)
- [x] Gentle corrupted enemies (gloomlings) that drop hearts; health packs
- [x] The cat (follows, sits, grooms, plays, sleeps, hisses at gloom, interaction menu) and the girl (follows, talks, cheers)
- [x] Foreshadowing: black note, distant shadow, cat stares, wilting flower, strange melody, dragon constellation, whale cloud, portal flicker
- [x] Ending cutscene: Shadow Man appears, takes the girl, the cat reacts, he vanishes, the portal destabilizes → "To be continued: Level 1 Whispering Woods" (replaced in stage 2 by the kidnap scene below)
- [x] Main menu (New, Continue, Load, Characters, Inventory, Upgrades, Achievements, Cutscene Gallery, Settings, Credits)
- [x] Pause menu (Resume, Inventory, Settings, Save, Load, Return to Main Menu), no cheat entry
- [x] Secret codes on the main menu only (`Ctrl`), case-insensitive, friendly invalid message; ROSIE, LIL SYNN, YELLOW DRESS, SHADOW MAN (double HP), CELLO, PINK (quest only), JARRED (costumes + Wardrobe) + optional codes stored
- [x] Independent music / SFX on-off + volume + master in both menus, persisted and applied instantly
- [x] Random LIL SYNN music: 15 tracks, 96 kbps, lazy-loaded, no back-to-back repeats, exploration/combat moods; music rights register
- [x] Versioned local save with migrations, verified writes and backup recovery; 3 manual slots + autosave
- [x] "Rescue You (Acoustic)" kept aside for the finale (not shipped yet)
- [x] Lore notes: Purple Dragon lore pending confirmation

### Creator requests (2026-11-28)
- [x] Rename the game to **LIL SYNN - ROAD TO HER**
- [x] Desktop + mobile controls, auto-detected hints, touch secret-code button, landscape and safe-area support
- [x] Android-ready PWA (manifest, service worker, offline shell, vendored engine, relative paths)
- [x] Premium visual upgrade, first pass: HDRI lighting, PBR, shadows, AO, CC0 nature kits
- [x] Swappable character-loading layer (GLB / sprite / procedural) and render-pipeline hook with quality presets
- [x] Ad art and Game Cover
- [x] This README
- [ ] Graphics push to the max: integrate the new render pipeline and upgraded characters (in progress, separate graphics worker; `js/pipeline.js` slot kept intact)
- [ ] Final LIL SYNN, cat, girl and Shadow Man character art (current models are placeholders)
- [ ] Android app (Capacitor or TWA wrapper)

### Creator requests (2026-11-28, 03:46–03:54) — stage 2
- [x] **Shadow Man is the tutorial guide**: walks ahead to every lesson station, waits for you, speaks every hint (dialog box speaker SHADOW MAN)
- [x] **The girl only follows Shadow Man** during the tutorial (a few meters behind him); the cat stays with LIL SYNN
- [x] Tutorial teaches every control with real checks: move, look, run, jump, double jump + ledge grab, **climb** (vine wall, new climb state), **swim** (deep pool: surface swim, dive, AIR meter, Moon Pearl), interact, **melee attack**, Sonic Blast, mic absorb, weapon switch, health pack, **dodge roll**, pause/settings; desktop + touch hints auto-detected
- [x] New touch buttons: **HIT** (melee) and a context button **ROLL / DIVE / DROP**
- [x] **Kidnap at the portal**: Shadow Man steps through with the girl, she reaches back, the portal flares and seals her in another dimension; LIL SYNN and the cat are left behind → To be continued: Level 1 Whispering Woods (mysterious, not evil)
- [x] **Music player**: Next (random, no immediate repeat), Pause/Play, Replay, current song title; HUD + pause menu + keys `N` / `M` / `B`; music on/off still saved
- [x] **`JUNE23` Song Selector** (main + pause menu, built from `audio/tracks.json` at runtime, song plays on repeat, choice saved) and **`MESS`** in the pause menu to return to random rotation
- [x] `game/audio/tracks.json` generated from the 15 shipped songs (titles, albums/folders, durations, Drive ids)
- [x] **Sync music** GitHub Actions workflow (Drive → 96 kbps loudness-normalized MP3 → manifest → push to main), daily at midnight Pacific + passcode-protected manual run; "Sync music now" section in the root README. Not run yet: secrets `GDRIVE_SA_JSON`, `SYNC_PASSCODE` (and optional `GDRIVE_FOLDER_ID`) still need to be set
- [ ] Final climb animation (the placeholder GLB has no climb clip; it uses a reach/push pose)
- [ ] Graphics push (in progress, see above)

### Next stages
- [ ] Level 1: Whispering Woods (corrupted forest creatures, hidden paths, secret caves)
- [ ] Lost Kittens quest with the cat
- [ ] PINK: The Lost Microphone quest (activation done; quest content next)
- [ ] Inventory, crafting materials, weapon forging and the 369-level magic sword
- [ ] More weapons and musical abilities (Heart Hammer, Crystal Bow, Bass Shockwave, Harmony Shield…)
- [ ] The girl as a playable character with her own alternate story (unlock flag already saved)
- [ ] JARRED costumes on the final character models
- [ ] Levels 2–8, the Dreaming Whale adventure, secret worlds
- [ ] Bosses and the Purple Dragon finale (lore to be confirmed by the creator)
- [ ] "Rescue You (Acoustic)" concert finale and credits sequence
- [ ] Achievements, cutscene gallery for every scene, multiple endings
- [ ] Optional accounts and cloud saves (offline-first)
- [ ] Legal pack before commercial release: Terms/EULA, privacy policy, verified music rights, attorney review

---

## Credits

**Programmed and made by Jarred aka LIL SYNN. Coded by Hark AI with assistance from ChatGPT and technical assistance/advice from Claude.**

In-game credit: *Made by Hark AI, ChatGPT by LIL SYNN / Jarred Gainer 2026 SYNOVA MEDIA*

<div align="center">

© 2026 Synova Media, SYNTIENT RECORDS. ALL RIGHTS RESERVED.

</div>
