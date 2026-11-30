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

## 🔁 HANDOFF: READ THIS FIRST (rebuild status, 2026-11-29)

> This section is the complete handoff for any developer or LLM taking over the build. Everything below the HANDOFF describes the **current live prototype** in `game/`, which is being **rebuilt from scratch** in `game-next/`. Where this section and older sections disagree, **this section wins**.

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
| Rebuild `game-next/` | Public at `lilsynn.com/game-next/` because `main` deploys. Engine scaffold only (`js/engine/` engine, camera, input, post, quality, atmosphere; `js/characters/` character + player; `js/realms/meadow/trees/*.json`). Small (~1k lines), **not confirmed to run**, no gameplay yet. |
| Lead characters | Jarred's own models, **LOCKED** in look. Reduced, rigged and animated in `game-next/assets/characters/` (details in `CHARACTERS.md` there). **But they tear ("rip") when they move**, see §4. Jarred is re-making them in A-pose. |
| Training level (tutorial) | **Not started** in the rebuild. Requirements in §6. |
| Realms 1–8 + finale | Not started in the rebuild. |
| Music | 15 MP3s in `game/audio/music/`, manifest `game/audio/tracks.json`. Drive → game sync workflow `.github/workflows/sync-music.yml` exists but **must not be run**: secrets `GDRIVE_SA_JSON` and `SYNC_PASSCODE` are not set. |

Recent commits on `main`: `9a96ff8` (game-next scaffold), `931ca6c` / `3d6a389` / `7b6ec78` / `f0abcb5` / `6e9c820` (locked characters rigged, README status).

### 3. Jarred's requirements (firm)
- **Quality bar:** "PS3-era" quality at minimum, and **the whole game must carry the quality of his Triverse GLB models throughout**. Nothing may look silly, cheap, cartoony-plastic or placeholder. Never blame the phone for low quality.
- **Lead characters are locked.** LIL SYNN, the girl, the cat and Shadow Man keep their look forever. Only resize/rig/animate them. Upgrades are **stats only**: the character always looks the same.
- **Graphics source:** use **triverse.ai** for as much of the 3D art as possible (environments, props, enemies, weapons, NPCs). It's free with plenty of starting points; it has an API and MCP, or sign in and generate in the web studio. Jarred has a second account if points run out. Triverse **does not rig**; rigging/animation is done in Blender.
- **Free only:** CC0 / CC-BY assets and free tools. No paid assets, no non-commercial (NC) licenses, no ripped assets. Log every third-party asset in an `ASSET_LICENSES.md`.
- **Engine:** web, three.js (r160 vendored), no build step. Unity is ruled out.
- **Rebuild from scratch:** no old `game/` code reused. Old `game/` code is deleted only when the new build replaces it (git history keeps it). Keep: story/spec docs, the controls list, the save concept, all music, `audio/tracks.json`, the Drive sync workflow.
- **Order of work:** art approval first → training level / core gameplay → realms one at a time. Jarred approves visuals before gameplay builds on them.
- **Git:** commit and **push to `main` for everything** (approved). No branches/PRs needed. Use commit author `LILSYNNOFFICIAL`.
- **Usage budget (Hark):** **hard stop at 90% of daily or monthly usage** → stop work, update this README, commit and push to `main`. Jarred wants the **monthly kept low**: one worker at a time, efficient, no long trial-and-error loops. Roughly, a full day of work ≈ 20% of the month. A 15%/day cap was suggested but **not** set.
- **Visual direction note (unresolved):** chat said "semi-realistic cinematic, not cel-shaded"; `GAME ART.txt` says "high-quality stylized 3D fantasy" with "storybook charm". Builders have blended the two. With the Triverse models now setting the bar, match them.

### 4. Characters: what Jarred is sending, and what we learned
**Current files** (`game-next/assets/characters/`, contract: GLB, Y-up, meters, faces +Z, origin at feet, one skinned mesh, one PBR material, WebP 2048 textures):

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
- **Pink Dragon:** final boss; must not look grotesque. Its lore must come from the original "Rescue You" video and is **pending Jarred's confirmation**.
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
1. 369 playable levels, or the 369-level magic sword (spec)?
2. Keep `game-next/` publicly visible at `lilsynn.com/game-next/`, or hide it until approval?
3. Pink Dragon lore from the "Rescue You" video.
4. Daily usage cap (15% suggested, not set).

### 8. How to hand back
After each piece: update this HANDOFF (status table, commits, what's next), commit, push to `main`, and put any review render in the Drive `RENDERING` folder for Jarred.

---

## The story

The adventure begins in a beautiful enchanted meadow, where **LIL SYNN** lives peacefully alongside a mysterious **girl in a yellow dress** and his fluffy black **cat** companion. But beneath the beauty of this magical world lies an ancient power waiting to be discovered.

LIL SYNN soon learns that music is more than sound: it is magic. Through his enchanted **microphone** he can absorb the hearts left behind by defeated enemies and transform them into **pink magical energy** that fuels his musical attacks.

Everything changes when a mysterious figure known as **Shadow Man** appears and takes the girl away through an unstable magical portal. Confused and determined, LIL SYNN sets out after her with his loyal cat.

At first LIL SYNN believes Shadow Man is his enemy. But things are not what they seem. **Shadow Man isn't evil. He is a mysterious guide** who has set a series of challenges in motion to teach LIL SYNN some of life's most important lessons: how to be brave when he's afraid, strong when life becomes difficult, kind when others need help, and compassionate even when he doesn't understand someone else's struggles.

The journey crosses enchanted forests, ancient kingdoms, underwater civilizations, floating islands, corrupted cities, forgotten realms and the far reaches of outer space. Ancient inscriptions reveal fragments of power that affect whole worlds, a spreading corruption, and a much larger mystery involving the origins of musical magic and a magnificent **Pink Dragon**. Along the way LIL SYNN helps the cat find its missing kittens, recovers his own lost microphone, and meets the gentle **Dreaming Whale**, whose glowing world connects dimensions.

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
| Finale | **Dragon's Realm**: the Pink Dragon, the rescue, and the *Rescue You (Acoustic)* concert | planned |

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
- **Lore:** see [`LORE_NOTES.md`](LORE_NOTES.md). Pink Dragon lore is pending confirmation from the creator.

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
- [x] Lore notes: Pink Dragon lore pending confirmation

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
- [ ] Bosses and the Pink Dragon finale (lore to be confirmed by the creator)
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
