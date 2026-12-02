# LIL SYNN: Broken Hearts — The Handbook

> **Read this first.** This is the complete guide to Broken Hearts (`/game/classic/` on lilsynn.com). It is written so that a new developer (human or AI) who knows nothing about this game can pick it up and keep building without asking Jarred to re-explain anything. `README.md` in the same folder is the short **status summary** (what is done / planned). This file is the **how and why**.
>
> Owner: **Jarred Gainer** (artist name **LIL SYNN**, label Syntient Records). Repo: `LILSYNNOFFICIAL/LILSYNNOFFICIAL`, branch `main` deploys to **lilsynn.com** (Cloudflare in front). Road To Her (`/game2/` and everything under `/game/` outside `classic/`) is a **separate game** — never change it while working on Broken Hearts.

---

## 0. Ten rules you must never break

1. **Never change the lead characters' identities or locked looks** (section 3). Upgrades, gear and cosmetics change **stats and effects only**, never the character's look.
2. **Bump the cache tag** (`?v=…`) in every file on every code push. Cloudflare caches `.js`/`.css` for up to 4 hours; a missed bump ships new HTML with old code (this broke the pause MAIN MENU on 2026-12-01).
3. **Procedural geometry only.** Everything 3D is built in code from three.js primitives. No new 3D model files (Jarred, 2026-12-02: the triverse GLB character models are for Road To Her only; Broken Hearts builds every character in code to its canon spec). Textures are drawn on canvases or in shaders.
4. **Free assets only:** CC0 or CC-BY (credit CC-BY in the README). No paid/unknown-license assets.
5. **No secrets in the repo.** Only a Supabase *anon* key may ever appear in client code. Service keys, SMTP keys, Stripe keys, Drive service-account JSON live in GitHub/Supabase secrets.
6. **Never break old saves.** `lsbh_save_v1` must keep loading; every new field gets a default (`progress.js` `blank()` and `rpg.js` `rpgDefaults()`).
7. **Keep `window.__LSBH`** (the debug/test handle used by the Playwright scripts) and every existing feature (369 levels, codes, saves, `lilsynn.classicCleared`, hotbar/cards, gear, SYN, merchant, music bar + `tracks.json`, touch, gamepad, quality presets).
8. **Test before pushing**: headless Playwright, zero page errors, and title → play → pause → main menu must work (section 9).
9. **Commit identity:** `git -c user.name=LILSYNNOFFICIAL -c user.email=LILSYNNOFFICIAL@users.noreply.github.com commit …`. Work on a branch, keep every pushed commit playable, merge to `main` when Jarred asks.
11. **No platforms, ever** (2026-12). Levels are explorable ground; `tests/levelcheck.mjs` must report 0 failures.
10. **Low-end phones must stay playable.** `?q=low` / mobile turns heavy effects off. Budget in section 10.

---

## 1. Vision

**Tomb Raider meets Final Fantasy, in LIL SYNN's world.** Third-person 3D adventure: walk, explore, open chests, find secrets, fight with a card hotbar, upgrade gear, talk to a merchant, follow a story told in in-engine cutscenes. It is an **adventure and exploration** game (Final Fantasy × Grand Fantasia × Tomb Raider), **never a platformer: no platforms in any level** (Jarred, 2026-12). Every level is continuous walkable ground — trails, ruins, plazas, camps, caves, groves, halls, bridges, hubs that branch and converge. Jump exists for flavour only and is never required (`tests/levelcheck.mjs` enforces it).

**Theme: kindness and patience — with others, and most importantly with yourself.** Every system should serve that theme: the broken hearts you collect are the pieces of her heart you broke; bosses are parts of LIL SYNN himself (fear, pride, impatience…); the "enemy" Shadow Man turns out to be the patient part of him.

Tone: warm, a little sad, hopeful, neon-pop. Music is LIL SYNN's own catalogue.

Platform: browser (desktop + phone), 9:16 portrait stage on phones (fills the screen on desktop if `lsbh_fill` is set), three.js r160, plain ES modules, no build step.

---

## 2. The full story, beat by beat

All dialogue lives in `story.json` (edit freely; cache-tag rule applies). Keys are named in brackets.

### 2.1 Opening — home (`introScene`)
**Built 2026-12-02** (`main.js playIntro`, beat-tagged lines in `story.json introScene`; the README section 1.1/6 has the shot list). It stages:
1. **Establishing:** the big wooden house, warm light. LIL SYNN and the Girl in the Yellow Dress at home, happy (laughing, sharing music).
2. **The argument builds:** small things — she wants to hear his new song, he's stressed from working in the studio, voices rise.
3. **The line:** LIL SYNN snaps **"That's why you're stupid!"**
4. She **freezes**. Then she **runs off crying** (tear particles, a crying shake) — the **first broken hearts fall** from her.
5. **LIL SYNN alone, regret** (head down, slow push-in).
6. **Shadow Man appears** (dramatic entrance: purple burst, rises from shadow) and talks to LIL SYNN:
   - "There's a lesson to be learned from hurting someone."
   - "You must become kind and patient with others, and most importantly, yourself."
   - "The fate of you two is now in jeopardy. I must train you if you want to win her heart back."
7. **Outside:** she is in the garden dropping broken hearts. LIL SYNN runs after her shouting **"Wait!"**
8. Shadow Man explains **the yellow bow** ("The only way to calm her is a yellow bow") and **hands it over**.

### 2.2 Training (Level 0, `training.lessons`, `training.bowGive`)
First lesson: walk to her. Second: give her the yellow bow (short scene `training.bowGive` — he apologizes, ties the bow in her hair, she calms: "I'll stay close. But you have to show me you mean it."). From then on **she follows LIL SYNN** (like the cat) through every training lesson. Shadow Man stands at each station with one line per lesson (section 5.1).

### 2.3 The black portal (`training.portalScene`)
They walk to the portal hand in hand. LIL SYNN steps through. Behind him **Shadow Man takes the yellow bow**: "Sorry is a word. Kindness is a road. I'll keep the bow until you've walked it." **The portal turns black.** She cries "LIL SYNN!", **her heart breaks into a thousand broken hearts**, Shadow Man gathers every one: "Nine worlds. Three hundred and sixty-nine steps. Collect the broken hearts, and learn what each one cost her." LIL SYNN: "I'll find you. And this time I'll be someone who deserves you." She is **not seen again until level 369** (no cage in level 1 or any boss arena).

### 2.4 The nine worlds (`worlds[0..8]`)
41 levels per world, 369 total. Level 41, 82, … 369 are bosses. Each world: `intro` (level card line), `scene` (short cutscene the first time you enter the world, save list `scenesSeen`), `lessons` (rotating level-card lines), `preBoss`, `postBoss`, `bossName`. Each boss is Shadow Man wearing a part of LIL SYNN:

| # | World (theme key) | Boss | Lesson |
|---|---|---|---|
| 1 | Neon Playground (`playground`) | Fear | Don't lash out when afraid |
| 2 | Graffiti Alley (`alley`) | Pride | Stop needing to be right; words stay on the wall |
| 3 | Sunrise Rooftops (`rooftops`, void) | Impatience | Wait for the right moment |
| 4 | Sunset City (`sunset`) | The Crowd | Only her eyes matter; just be kind |
| 5 | Rainy Neon Street (`rain`) | Anger | Feel it without hurting anyone |
| 6 | Underground Relics (`underground`) | Shame | Be kind to yourself; forgive yourself |
| 7 | Archive Vault (`archive`) | The Record | You can't unsay it; say better things after |
| 8 | Nebula Path (`nebula`, void) | The Void | Trust grows slowly; be honest |
| 9 | Cosmic Portal (`portal`, void) | The Mirror | Not how to win, but how to love |

Shadow Man softens across the worlds from stern teacher to open friend. `bossTaunt` is a shared line used in boss intros.

### 2.5 Level 369 — the rescue (`finale`, `reveal`)
The cage at the heart of the portal cracks. She: "You came. All this way." He: "I'm sorry. For what I said, and for how long it took me to learn how to say this." He holds out the yellow bow (Shadow Man quietly gave it back). Reveal: Shadow Man's shadows fall away — "I was never your enemy… I was the patient part of you." She ties the bow back: "I forgive you. Let's go home." Final line: **"Be kind. Be patient. And when you hurt someone, be brave enough to make it right."** → TO BE CONTINUED… (true clear writes `lilsynn.classicCleared`, section 6.18).

### 2.6 Girl mode — the reversed story (`girlMode`)
Unlocked with the **YELLOWDRESS** code ("Play as Her"). Same beats, roles reversed:
- **She** is the player and says the hurtful thing; **LIL SYNN** gets upset and **runs**, dropping broken hearts.
- The calming item is **his pink glasses** (not the bow): "The only way to calm him is his glasses. He left them behind."
- At the portal **Shadow Man takes the glasses**; LIL SYNN's heart breaks; she chases him through the nine worlds.
- At 369 she holds out his glasses.
- She is a **mage**: bow & arrow and magic staff/orb weapon line (Lv1-10), magic cards (Arcane Arrow, Star Burst, Moon Heal, + more) on the same hotbar.
- `girlMode` keys: `introScene`, `lessonOverrides` (per-lesson replacement lines), `bowGive`, `portalScene`, `finale`. `main.js` reads them when `G.asGirl` is true (`playIntro`, `playPortalScene`, `trainLine`).
- **Do not change her look** to make her a mage: the mage feel comes from weapons, cards and spell effects.

### 2.7 Other story data
`prologue` (3 lines, used on level-1 card / recap), `level1Encounter`, `catMissions` (templates: kittens / notes / crowns with `{n}`), `rewards` (cat-token milestones), `arc` (long-form summary), `title`.

---

## 3. Characters and their LOCKED looks

Built procedurally in `characters.js`. **Rule: upgrades are stats/effects only.** Do not swap colors, outfits or silhouettes when adding gear, armor, cosmetics or quality upgrades. Better *shading* (smoother normals, rim light) is allowed; changing *what they wear* is not.

| Character | Builder | Locked look |
|---|---|---|
| **LIL SYNN** | `makeLilSynn()` | **Canon 1.0, built 2026-12-02 (G):** oversized black pullover hoodie (one lathe shell, dropped shoulders, kangaroo pocket, ribbed hem/cuffs, drawstrings with silver aglets), **deep hood always up** (custom shell with an oval face opening, soft peak, folds, dark inner lining, thick hem), **organic lathe head under a thin black cloth** (no features, faint weave normal map), **pink aviators** (`makeAviators`: teardrop lenses, thin double bridge, temple arms; lens texture `lensTexture()` = stars, nebulas, a supernova; clearcoat on HIGH+), **black leather gloves** over the wrists, **dark blue jeans** (canvas denim map + twill normal, ankle stacking) with a **silver wallet chain** (instanced links, swings), **black lace-up combat boots** (lug sole), **golden cross** on a gold chain. `rig.crown` (crown pendant) exists but is **hidden** until the late-game scene sets `rig.crown.visible = true` (he keeps the cross). `rig.eyes` (blue eyes) show only while `rig.glasses.visible === false` (girl mode). Secondary motion: hood lag, chain, drawstrings. |
| **The Girl in the Yellow Dress** | `makeGirl()` | **Canon 1.0 (G):** yellow **high-low** dress (V-neck bodice, spaghetti straps, ruched waistband, ruffle cascade, opaque skirt + sheer chiffon over-layer on MEDIUM+, short in front, long behind, sways with movement), **long wavy brown hair** (cap with centre part + 28 ribbon strands that sway; 10 on LOW), **hazel eyes** (canvas iris), **pink flats**, **small silver heart locket**. **Yellow bow** (`girl.bow`, `makeBow()`) visible only when the story says she has it. |
| **The cat** | `makeCat()` | **Canon 1.0 (G):** **black Maine Coon** (built 1.22x bigger inside `body`, so `root.scale` stays free for the MEOW/CAT DAD cheats; fluffy merged fur clumps, lion ruff, long lynx ear tufts, whiskers, bushy 7-segment tail), **black hoodie on his head**, the **same pink aviators** as LIL SYNN (perched low on the muzzle), **purple eyes** above them. `makeRoundShades` removed. |
| **Shadow Man** | `makeShadowMan()` | **Canon 1.0 (G):** shadow body + purple aura, **red eyes**, **long razor-sharp teeth**, **fedora** with a long **neon feather** in the band (`rig.hatFeather`), **giant fountain pen** in his right hand (`rig.pen`, also `rig.feather` for old callers), **LYRICS book shield** on his left forearm (`rig.book`, canvas cover), **Gothic boots**, **long elegant coat** with satin lapels and a **pointed triangle tail** (`rig.tail`, sways). No hand-held peacock feather. Boss `fan` projectiles are now **ink slashes from the pen** (`makeInkBlade`, exported also as `makePeacockFeather` for boss.js; same size/telegraph). |
| **Merchant** | in `rpg.js` | Hooded figure with a lantern. |

`animateHumanoid(rig, t, dt, st)` drives walk/run/idle/jump. `tryGLB()` exists for optional rigged models from Jarred later; current builds use the procedural rigs only.

---

## 4. File-by-file map (`game/classic/`)

| File | Lines (approx.) | What lives there |
|---|---|---|
| `index.html` | 170 | Stage, HUD markup, menus (title, level select, pause, codes, cards, story card, level card), import map → `vendor/three/`. Loads `main.js?v=TAG` and `game.css?v=TAG`. |
| `game.css` | 130 | All 2D UI styling (HUD, hotbar, menus, touch buttons). Portrait-first. |
| `main.js` | 1270 | The game: renderer, quality, assets, audio/music, input (keys, mouse click-to-move, touch, gamepad), state machine `G`, player `P`, physics, camera, level flow, intro/portal cutscene staging, training (`TR`), codes, cat, bosses hookup, minimap, daily challenge, cosmetics, jukebox, `window.__LSBH`. |
| `camera.js` | 150 | Follow camera: collision sphere cast vs colliders, fast-in/slow-out, occluder fade, springs, look-ahead, recenter, interiors, lock-on/boss framing, camera settings (section 14). |
| `world.js` | 805 | Level building: `buildLevel()` returns `L` (root group, colliders, hearts, checkpoints, exit, mobs spawn data, pockets…), the **api** used by chunks (`floor`, `box`, `plat`, `wisp`, `heartSlot`, `checkpoint`, `exit`, `sign`, `sideWalls`, `wallMat`, `decor`, `arena`, `hiddenSlot`…), `training(api)` (Level 0 house + grounds), `level1(api)`, `CHUNKS`, `pocket()`, `generate(api, n)`, sky (`makeSky`), broken heart meshes. |
| `decor.js` | 450 | Per-world art direction: `PROC` canvas textures, `STYLES` per world (materials, hazards, wisps, particles, set pieces), `decorPiece()`, `makeAmbient()`, `decorMats()`, `underDetail()`. Shared geometries `SHARED_GEOS`. |
| `themes.js` | 36 | `THEMES` (sky, fog, hemi, moon light, exposure, bloom, ground type solid/void, palette, decor key, wall type, music) incl. `meadow` for training; `WORLD_THEMES`, `LEVELS_PER_WORLD=41`, `TOTAL_LEVELS=369`, `worldOf`, `levelInWorld`, `isBossLevel`, `themeFor`, `difficulty(n)` (0..1 sawtooth per world on a global ramp). |
| `textures.js` | 150 | Procedural PBR helpers (graphics G): canvas normal/roughness maps (wood, stone, carpet, plaster, brick, grass), `addRelief()`, height fog patch, instanced wind grass. MEDIUM+ only. |
| `characters.js` | 700 | Procedural rigs (section 3, canon 1.0 looks): canvas normal maps (fleece, knit, denim, leather, cloth, fur), `lensTexture()`, `makeAviators()`, `makeInkBlade()`, secondary-motion springs, `setCharQuality(Q)` (LOW = lighter shells/standard materials, MEDIUM = + normal maps, HIGH/ULTRA = + MeshPhysicalMaterial sheen/clearcoat). Viewer for screenshots: `tests/charview.html?view=front|side|back|close|sm&q=low|high`. |
| `boss.js` | 280 | `BOSSES` (per world: damage, aura color, phases of attack patterns `orbs`, `fan`, `ring`, `hands`, `sweep`, `rain`, `dashAt`, `summon`), `class Boss` (phases, stagger, HP), `HINTS` per attack. |
| `rpg.js` | 540 | RPG layer: `RATE=10` (hearts per SYN), `WEAPONS`, `CARDS`, armor (`ARMOR_NAME`, block chance, extra hearts), costs, `rpgDefaults(s)` (save defaults), `makeRPG(ctx)` → mobs, hotbar UI, card panel, merchant + shop, chests, combos, beat bonus, lock-on, damage numbers, boss loot. |
| `explore.js` | 260 | NPC travelers + side quests, world memories, obelisks, the journal (QUESTS / MEMORIES / CHESTS / BACKPACK). |
| `ui.js` | 60 | Menu navigation for keyboard (arrows/Enter/Esc), gamepad (D-pad/A/B) and touch. |
| `tests/` | — | `levelcheck.mjs` (369 levels walkable, no platforms), `smoke.py`, `train_test.py` (also `GIRL=1`), `boss_test.py`. |
| `cutscene.js` | 75 | `makeCutscenes()` → `play(shots, done, opts)`, `update(dt)`, `advance()`, `finish()`. Letterbox, speaker + typed text, camera moves. |
| `progress.js` | 30 | Save: `load()`, `save()`, `reset()`, `recordLevel()`, `maxHearts()`, `trailColor()`. Cloud adapter hook (see 6.19). |
| `story.json` | 615 | All story text (section 2). |
| `assets/` | — | `sky/`, `sprites/`, `textures/`, `ui/`, `teaser.webp`. |
| `vendor/three/` | — | Self-hosted three.js **r160** (`three.module.js` + `examples/jsm/` addons used). |
| `README.md` | — | Status summary. |
| `HANDBOOK.md` | — | This file. |

Shared outside the folder: `/game/audio/music/*.mp3` + `/game/audio/tracks.json` (song library), `.github/workflows/sync-music.yml` + `.github/scripts/sync_music.py`.

### 4.1 Key objects in `main.js`
- `Q` — quality: `{ low, shadows, reflections, pixelRatio, bloom }`. `?q=low` / `?q=high` override; mobile = low.
- `G` — game state: `state` (`title | levelcard | play | paused | cut | win | …`), `time`, `levelTime`, `n` (level number, 0 = training), `cpIndex`, `asGirl`, `bowGiven`, `daily`.
- `P` — player: `pos`, `vel`, `r`, `h`, `onGround`, `hp`, `maxHp`, `face`, dash/jump state.
- `L` — the current level from `buildLevel()`.
- `SAVEDATA` — the save object; `SAVE` = `progress.js`.
- `CUT` — cutscenes; `RPG` — RPG layer; `TR` — training state; `TW` + `tweenTo()` — simple tweens for cutscene acting; `hearten()` — a shower of broken hearts; `giveBow()`.
- Main loop `frame()` → `pollPad`, `updatePlayer`, `updateWorld`, `RPG.update`, `updateCat`, `updateGirlFollow`, `updateTraining`, `updateCamera` (or `CUT.update`), minimap, composer render.
- `window.__LSBH` — test/debug handle (exposes G, P, L, SAVEDATA, helpers). **Never remove it**; tests rely on it.

---

## 5. Level 0 (training) and level generation

### 5.1 Training
Built by `world.js → training(api)`, theme `meadow`. Lessons are a list in `main.js` (`TR`), each with a key, a station position (`at` may be a function), a done-check and a line from `story.json → training.lessons[key]` (girl mode: `girlMode.lessonOverrides[key]`). A light column (`TR.beacon`) marks the station; Shadow Man is placed beside it (`trainingPlaceShadow`). **No platforming lessons.** Order: move → bow → look → examine (mailbox letter, E) → explore (open a hidden door in the house) → chest → map (quest arrow to the old well) → hearts → cat → npc (the Wanderer) → journal → puzzle (two plates + lever gate) → checkpoint → pause → hotbar → slot → aoe → mobs → trade → buy → equip → portal. Lessons also advance while a shop/cards/journal panel is open (state `shop`). Reaching the portal plays `playPortalScene`, then the Training Complete card, and sets `training: "done"`. Training never changes level progress.

**Flow rule (built 2026-12-01):** no TRAINING button. `needsTraining()` in `main.js` = `training !== 'done'` and no level progress (`unlocked <= 1`, no `levels`). While true, PLAY plays the intro (once, `introSeen`) then `startLevel(0)`; Level Select and Daily Challenge buttons toast "Finish training first". ROSIE (unlocked=369) bypasses it. After training, PLAY continues at `last`.

**House (built 2026-12-01 in `house.js`, see README Training section for the tour):** `buildHouse(api)` is called from `world.js → training()`. Heights `HF = {F:2.4 ground, U:5.4 upstairs, A:8.4 attic, D:11 roof deck}`; footprint x −11..11, z 0..34, front door at z 0. Stairs = `L.ramps` + visual steps. Hidden doors = `L.doors` (panel + collider removed on open), triggers = `L.acts` (E/tap prompt via `rpg.js updateProps`) and `L.steps` (stand-on switches, `main.js updateTraining`), memories = `L.memories` (save `memories[]`), chests = `L.houseChests` (built in `rpg.js setupLevel` for n=0). `houseVisibility()` hides floors above the player each frame. `L.anchors` holds cutscene marks. Original plan: the brick house becomes a big **wooden house** with red carpets, ground floor, working stairs to an upstairs (bedrooms, balcony), basement, music studio, pool, attic + rooftop stargazing, hidden doors (book, lever, piano notes, rug pattern, fireplace, painting) to secret rooms with chests and **memory collectibles** (photos/notes of the couple), and a secret tunnel from the basement to the garden. Training stations fold into the house and grounds. Check README for what shipped.

### 5.2 Level generator (`generate(api, n)`) — rewritten 2026-12-02, see README section 5 for the chunk list
The text below this line describes the older platform generator and is kept only as history; the current rules are: corridor half-width `api.CW = 12`, `api.ground()` floors everything (void worlds: solid floors + rails from `api.sideWalls/edgeRail`), chunk pool = meadow, trail, ruins, bridge, cave, fork, plaza, camp, plates, levers, statues, keydoor, arena, grove, pools, hall (+ rest/pocket every 4th, + the `approach` hub at the end), gated chunks max 2 per level, `L.chunks` records the sequence, and `tests/levelcheck.mjs` must pass.

- Deterministic per level: `mulberry32(seed)` from the level number, so level 200 is always the same level.
- Start pad + back wall + sign `W-L`. Then `count = 11 + round(d*5)` chunks (4 for bosses) picked from a **weighted pool** (adventure first): `trail 2.4, ruins 1.8, bridge 1.2, cave 1.4 (0.5 on void worlds), arena 0.9+0.8d, run 0.6, switches, keydoor, slide, ledges, steps, zigzag, tower, bars, movers` (platform chunks are rare spice). The same chunk never repeats twice in a row.
- Every 4th chunk is a `rest` chunk (checkpoint + heart shrine) plus a `pocket()` (walled side room, or floating island on void worlds) with landmark obelisk, chest and often a guard mob.
- Each chunk takes `z` and returns the new `z` (levels run toward −z). `api.sideWalls(z0, z, 11)` walls each chunk.
- Boss levels end in `api.arena(cz, R=19)`; others end with `api.exit(0, z-8)` (portal).
- `api.decor(start+10, z-10)` scatters set dressing (one piece / 6 m, / 11 m on low).
- Cat mission hidden slots are topped up to at least 6.

### 5.3 How to add things
- **A level chunk:** add `CHUNKS.myChunk(api, z) { … return zEnd; }` in `world.js` using api builders (`ground`, `box`, `heartSlot`, `wisp`, `plate`, `lever`, `statue`, `camp`, `obelisk`, `npcSpot`, chests via `L.pockets`). It must call `api.ground` over its whole length (gated chunks: length + 1). **Never use `plat`, `bar` or `mover`.** Add `['myChunk', weight]` to the pool in `generate()`, then run `tests/levelcheck.mjs` (0 failures). Budget ≤ ~40 meshes per chunk.
- **A whole hand-made level:** like `level1(api)` / `training(api)`: branch on `n` in `buildLevel()`.
- **A mob:** in `rpg.js`, mob kinds are built from primitives in the world palette (blob / bat / brute). Add a builder + stats (hp, speed, reach, damage, fly) and add it to the spawn choice. Mobs drop broken hearts and sometimes potions.
- **A card:** add to `CARDS` in `rpg.js` with `kind` (`attack | aoe | heal | buff | item | reset`), `cd`, and kind-specific fields (`radius`, `mult`, `color`, `heal`, `dur`). Set `price` to sell it at the merchant, or `boss: worldIndex` to make it boss loot. Handle new kinds in the card-use switch in `makeRPG`.
- **A weapon:** add to `WEAPONS` (`name, icon, dmg, range, cd, color, price, desc`). Damage scales `+16%/level`, upgrade cost `level*3` SYN. Ranged weapons follow the Star Wand pattern (projectile to nearest/locked foe).
- **A cutscene:** build `shots = [{ who, text, cam: { pos, look, pos2?, look2? }, on?(), hold?, cut? }]` and call `CUT.play(shots, done, { resume })`. `shotsAt(lines, focus, side, dist, h)` turns story lines into shots framed on a point; override `cam`/`on` per shot for staging. `on()` runs when the shot starts (move actors with `tweenTo`, spawn `burst`/`hearten`, show props). A shot without text auto-advances after `hold` seconds.
- **A story line:** edit `story.json`. New keys must be read in `main.js`. Bump the cache tag (story.json is loaded with `?v=`).
- **A theme/world look:** `themes.js` (light/fog/sky) + `decor.js STYLES` (materials, hazards, set pieces).

---

## 6. Every system

### 6.1 Controls
Desktop: WASD/arrows move; **click ground to walk** (double-click or held click runs; ring marker), drag to look, wheel zoom; Space jump/double jump; **hold Shift = run** (walk is the default, 3.8 m/s; run 7.2), **quick Shift tap or X = dash**; **Q = headbutt** (Girl: shove); 1-8 hotbar; J attack; click a mob to lock + attack; Tab cycle lock-on; E interact (merchant/chest); I cards; Esc/P pause; C Pink Cello (code); N or ] next song, B or [ previous, `,` / `.` also previous/next; M mute; F fullscreen. Cutscenes: Space/Enter/J/click advance, Esc skip.
Touch: left thumbstick or tap-to-move; drag on the right to look; JUMP, DASH, RUN (toggle), 🤕 (headbutt / shove), tap hotbar slots, tap a mob to lock, tap the yellow prompt, II pause, ♫ cello.
Gamepad (`pollPad`): left stick move, right stick camera, A jump (and advance cutscenes), B dash, L3 run (until the stick is released), X/Y/LB/RB/LT/RT = hotbar 1-6, D-pad up lock-on, down journal, left interact, right interact or headbutt, Back = cards, Start = pause.
`clickWorld(cx, cy, run)` raycasts the ground for click-to-move; a drag is told from a click by movement distance.

**Shipped 2026-12-02 (J1-J4; J2-J4 re-landed after the red-screen fix):** the journal button is in the top HUD row; walk/run/dash/headbutt as above. Original plan text:  the 📖 journal button moves from the bottom-left to the top of the screen; walking gets a real walk speed with eased accel/turning (today one `RUN = 7.2` m/s speed feels too fast); a dedicated **RUN** control; an unarmed **HEADBUTT** melee when he can't use a weapon. Update this section when they ship.

### 6.2 Hotbar & cards
8 slots, cooldown sweeps, keys 1-8. Defaults: 1 Strike, 2 Shockwave, 3 Heart Potion. Cards panel (I / 🂠 / pause → CARDS & GEAR): drag a card to a slot, or tap card then slot; swap slots; CLEAR. Strike can't be removed. Saved as `hotbar` and `cards`. The panel doubles as the equipment panel.

### 6.3 Combos
Within 3 s: Strike→Strike→Strike = **Triple Verse** (bonus hit ×1.5); Strike→Strike→any AoE = **Encore** (extra ring ×2).

### 6.4 Beat bonus
A hit within ~14% of a beat of the current song does ×1.25 (♪ ON BEAT). BPM from optional `bpm` on the `tracks.json` entry, else 120.

### 6.5 Lock-on
Tab / click / tap a mob; red ring under the target. Strike, Star Wand and combo hits go to the locked target in reach.

### 6.6 Mobs
Shadow Blob (hops), Wisp-Bat (flies), Hulking Brute (slow, heavy). Wander → chase → attack; HP bar once hit; white flash; death burst; drop broken hearts (sometimes a potion). Count/HP scale with `difficulty(n)`; void worlds favor bats.

### 6.7 Bosses
One per world (`BOSSES[0..8]` + `prologue`), phases of attack patterns, stagger windows: a dash, weapon or AoE hit on a staggered boss counts. Boss intro cutscene: name + `preBoss`, LIL SYNN's answer, `bossTaunt`. First win drops the world's loot card.

### 6.8 Gear
Weapons Lv1-10: Pink Mic (starter), Melody Blade (15 SYN), Bass Hammer (30), Star Wand (25, ranged). +16% dmg/level; upgrade cost level×3 SYN. Armor **Neon Hoodie** Lv1-10 (cost level×4): +5.5% block chance per level (max 50%), +1 max heart at Lv4/7/10. **Gear never changes the look; only equipped cosmetics (bought/unlocked) do, cutscenes included (2026-12-02).**

### 6.9 SYN
Broken hearts go into the heart bank (`bank`). The merchant trades **10 💔 = 1 ◈ SYN** (`RATE`). SYN buys potions (2), cards, weapons, upgrades. (**Changed 2026-12-02:** Broken Hearts will get a real-money store too: SYN packs $5-$700 via Stripe Checkout + Supabase Edge Functions, mounts, items, weapons, accessories, clothing, sunglasses. Spec: README section 7.10.)

### 6.10 Merchant
Hooded lantern NPC in training and near the first checkpoint of each level. Tabs: TRADE, ITEMS, WEAPONS, ARMOR. E / tap prompt.

### 6.11 Chests
1-3 per level, in pockets/alcoves/niches; give SYN, potions or hearts; opened ids saved in `chests`.

### 6.12 Shrines & checkpoints
Checkpoint lamps (respawn point, `G.cpIndex`); a heart shrine beside each mid-level checkpoint mends every heart once per level.

### 6.13 Minimap & quest arrow
`MM` canvas (top right, rotates with camera): walls, hearts (pink), mobs (red), chests (gold), merchant, objective (cyan, pinned to the rim). `questTarget()` feeds the gold arrow at the player's feet.

### 6.14 Stars
Up to 3 ★ per level: all hearts, the cat mission, under par (45 s + 5 s per heart). `levels[n].stars`.

### 6.15 Daily challenge
`dailyLevel(dateKey)` picks a level from the date; best times in `daily` (last 30 days). No level progress. Online board waits on accounts.

### 6.16 Cat helper & cat missions
The cat follows, fetches dropped mob hearts, hisses + arrow when a mob is near. After training (every level except Level 0, both stories) it also picks up loose broken hearts near the player: within 3.5 m of LIL SYNN, |dy| < 2 m, line of sight, one at a time (0.4 s gap), never more than 6 m away; same credit as a player pickup (`main.js catPickTarget`, `collectHeart`). Each level has a cat mission (kittens / notes / crowns) for a cat token. Tokens unlock `rewards` (max hearts, trails, Cat Dash) and buy cosmetics in the 🐾 shop (Level Select): dash trails, pickup sparkles — effects only; `cosmetics.spent`.

### 6.17 Music & jukebox
- Library: **65 songs** from Jarred's Drive music folder (ACOUSTIC / SINGLES / ALBUMS: HELLO GOODBYE, ENOUGH, HEAL), as 96 kbps loudness-levelled MP3s in `/game/audio/music/<slug>.mp3` (~186 MB, committed), listed in `/game/audio/tracks.json` (`id, title, file, driveId, driveMd5, album, folder, duration, rotation`, optional `bpm`).
- **All random:** every level start picks a random rotation song; when it ends another random one plays. `rotation:false` skips a song. If `tracks.json` is missing/empty, the built-in `PLAYLIST` in `main.js` is used. Boss fights loop the boss track.
- **Now-playing bar** (top centre): "♪ title", ◀/▶ with shuffle-aware history (`skipTrack`, `shuffleTrack`, `startTrack`). Manual pick holds until the next level.
- **Jukebox** (pause): one song unlocks per world cleared.
- **Re-sync from Drive:** run the GitHub Action **sync-music** (`.github/workflows/sync-music.yml` → `.github/scripts/sync_music.py`). It needs repo secrets **`GDRIVE_SA_JSON`** (a Google service-account JSON with read access to the shared Drive folder) and **`SYNC_PASSCODE`** (the workflow asks for it as an input so random people can't trigger it); optional `GDRIVE_FOLDER_ID` (defaults to folder `1qoviagtzcS9naG0HqsAoBPx_zgoaUtKo`). It downloads new/changed files (by md5), converts with ffmpeg `loudnorm` to 96 kbps, writes `tracks.json`, commits. **Manual alternative:** download the files with the connected Google account, run the same ffmpeg command, write the same `tracks.json` shape, commit. Watch repo size (keep total music under ~150-200 MB; drop to 64 kbps if needed).

### 6.18 Codes
CODES button on main menu and pause (CTRL / ✦ also on main menu). Case/space-insensitive. Saved in `cheats` in `lsbh_save_v1`. Full table in README. Key ones: ROSIE (unlock all 369 + token rewards), SHADOW MAN (double hearts), CELLO (C shockwave, 10-min cooldown persisted), GOD MODE / INFINITE HEARTS (toggles), BOSS MASTER, PURPLE RAIN, CAT DAD, MEOW, LIL SYNN (blade dash), LOST KITTENS, PINK, JARRED, **YELLOWDRESS / YELLOW DRESS → "Play as Her"** (girl mode, section 2.6). Unknown codes change nothing; Road-To-Her-only codes show "This one unlocks in the full game: Road To Her." Codes entered from pause apply mid-run (`applyCodesMidRun`).

### 6.19 Saves
`localStorage['lsbh_save_v1']`: `unlocked, last, levels{n:{hearts,total,cat,time,done,stars}}, tokens, rewards[], training ('' | 'done' | 'skipped'), cheats{}` + RPG fields from `rpgDefaults` (`syn, bank, weapons, weapon, armor, potions, cards, hotbar, chests, introSeen, scenesSeen, daily, cosmetics…`) + `character` ('lil' | 'girl'). Old saves get defaults. Other keys: `lsbh_muted`, `lsbh_fill`.
**Cloud hook:** `progress.js` exports `setCloudAdapter(adapter)`. An adapter is `{ async pull() → save|null, async push(save) }`. When set, `save()` still writes locally first (local-first) and then calls `push` (debounced, errors ignored); `syncFromCloud()` pulls and keeps the newer save by `updatedAt` (higher `unlocked` as tie-break). **Connected 2026-12-02 by `auth.js`** (Supabase, table `saves`, `game='classic'`); merge keeps the save further along (`progressScore`), then the newer `updatedAt`, and backs up the loser in `lsbh_save_v1_backup`. supabase-js loads lazily from esm.sh via the import map, so offline play never touches the network.

### 6.20 The Road To Her handoff
A real (no power code, no `?dev=1`/`?level=`) win over the level-369 boss calls `markClassicCleared()` → `localStorage['lilsynn.classicCleared'] = {"cleared":true,"at":ISO,"tokens":n}`. Blocked by ROSIE/BOSS MASTER ever used or any active gameplay cheat. Road To Her reads it for its secret opening. Later it moves to the cloud `saves` table slot `classic`.

### 6.21 Cutscenes
See 5.3. HUD hides (`body.incut`). Scenes: intro, bowGive, portalScene, world scenes, boss intros, finale + reveal.

### 6.22 Quality presets
`Q.low` (mobile or `?q=low`): pixel ratio ≤1.25, no shadows, half-res bloom, no MSAA, sparser decor, shorter far plane (130 vs 190). `adapt(dt)` can lower pixel ratio when frame time is bad. `?q=high` forces desktop quality.

---

## 7. Conventions

- **Cache tag:** every import between modules, `index.html → main.js/game.css`, and the `story.json` fetch carry `?v=YYYYMMDDx`. Bump the letter on every code push (current `20261202i`): find/replace the old tag (find/replace in `game/classic`), then grep for leftovers. Docs-only pushes don't need a bump.
- **Commit:** identity in rule 9; clear messages ("Broken Hearts: …"). Push to `main`. GitHub Pages / Cloudflare picks it up within minutes; JS may be cached up to 4 h without a new tag.
- **Comments:** one line explaining *why* above non-obvious code. Keep the file style (compact, two-space indent).
- **Story text** only in `story.json`; UI strings may live in `main.js`.
- **Never** introduce a bundler or npm build step; plain ES modules + import map.

## 8. Adding a three.js addon
Copy the file (and its relative imports) from the **three@0.160.0** package into `vendor/three/examples/jsm/<same path>`. Import as `three/addons/…`. Don't mix versions.

## 9. Testing
Server from the repo root: `python3 -m http.server 8765`, open `http://localhost:8765/game/classic/`.
Headless Playwright scripts (kept in `/workspace/work/` of the Hark workspace; recreate if missing):
- `lsbh_test.py` — boots, title → PLAY → gameplay → pause → MAIN MENU, collects page errors, checks `window.__LSBH`.
- `story_test.py` — intro cutscene plays/skips, portal scene, world scene.
- `train_test.py` — walks the training lessons via `__LSBH` helpers to Training Complete.
Pass = **zero page errors** + the title→play→pause→menu flow. Use `?q=low` for speed. Use a fresh `localStorage` for fresh-save flows.

## 10. Performance budget (low-end phones)
Target 30+ fps on a 3-4 year-old Android at `q=low`: ≤ ~250 draw calls, ≤ ~300k triangles visible, one shadow-casting light (desktop only), no realtime reflections on low, textures ≤ 512² on low (1024² desktop), particle counts halved on low. Merge static geometry (`BufferGeometryUtils.mergeGeometries`) and use `InstancedMesh` for repeats; hide rooms you're not in (indoor culling by room bounds).

---

## 11. GRAPHICS UPGRADE PLAN (Jarred 2026-12-02 11:02 PT: this is now the NEXT job, before the gameplay items; see README HANDOFF (5) item G)

Jarred's goal: Broken Hearts should look **as good as three.js can go with code-made graphics**. His words: it's a programming fault, not an engine fault. Everything below is procedural (no model files) and must keep `q=low` playable.

### 11.1 Where we are
three.js **r160** (self-hosted). `main.js`: `WebGLRenderer({antialias:false})`, `ACESFilmicToneMapping`, exposure 1.05 (per-theme `exposure`), `SRGBColorSpace`, PCFSoftShadowMap (desktop) from one directional light (`moon`, 2048² map, ±22 m frustum), hemisphere light, one point key light on the player, `EffectComposer` with HalfFloat target (MSAA 4 on desktop) → `RenderPass` → `UnrealBloomPass` → `OutputPass`. `PMREMGenerator` exists. Fog is `FogExp2`. Materials are mostly `MeshStandardMaterial` with canvas textures from `decor.js PROC` / `world.js procWallTexture`.

### 11.2 Step-by-step (priority order)
1. **Renderer + light correctness (cheap, big win).** r160 already uses physically correct light units (`useLegacyLights=false` default); re-tune intensities per theme in `themes.js` (sun 2-4, hemi 0.4-0.8). Try `AgXToneMapping` vs ACES per theme (add `tone:'agx'|'aces'` to THEMES). Keep `outputColorSpace = SRGB`; make sure every color texture has `colorSpace = SRGBColorSpace` and data textures (normal/roughness) stay linear. *Files:* `main.js` (`applyTheme`), `themes.js`.
2. **Environment lighting (IBL).** Per level, build an env map: `pmrem.fromScene(new RoomEnvironment(), 0.04)` for interiors (house), and for outdoors render the procedural sky (`makeSky`) into a cube camera once → `pmrem.fromCubemap` → `scene.environment`. Set `envMapIntensity` 0.6-1.2. Copy `RoomEnvironment.js` into vendor. *Files:* `main.js`, `world.js makeSky`.
3. **PBR materials + procedural textures.** A `textures.js` module generating, on canvases (or a one-time shader render to a `WebGLRenderTarget`), tileable: **wood grain** (stretched fbm + rings, plus a derived normal map via Sobel), **red carpet** (fine fiber noise, roughness 0.95, `sheen` on `MeshPhysicalMaterial`), **stone/cobble** (Voronoi cells + height → normal), **plaster** (low-freq noise), **brick**, **metal** (brushed), **water normals** (two scrolling fbm normals). Generate albedo + normal + roughness (+ AO) per material, cache by key, 512² on low / 1024² on desktop. Use `MeshStandardMaterial` everywhere; `MeshPhysicalMaterial` only for hero surfaces (lacquered wood clearcoat, glass, pool tiles, sunglasses lenses). *Files:* new `textures.js`, `decor.js PROC/decorMats`, `world.js` materials.
4. **Shadows.** Desktop: keep PCFSoft (or `VSMShadowMap` with `radius` 4 and `blurSamples` 8 for softer contact), map 2048 (4096 on high), and make the shadow frustum **follow the player** (snap to texel grid to stop shimmering) with a tight ±14 m box — "cascade-like" tuning: a second low-res wide shadow light for distant objects only if budget allows. Tune `bias`/`normalBias` per scene. Medium preset: 1024 map. Low: off (fake blob shadows under characters).
5. **Postprocessing stack** (`EffectComposer`, order): RenderPass → **GTAOPass** (r160 has `GTAOPass`; or `SSAOPass`) at half res, desktop only → **UnrealBloomPass** (threshold ~0.85 so only emissives/neon bloom) → **color grade**: a `ShaderPass` with a procedural 3D LUT (or lift/gamma/gain + saturation + split-toning per theme) → **BokehPass** DOF **only during cutscenes** (focus on the speaker) → **OutputPass** → **SMAAPass** (desktop) or FXAA (`ShaderPass(FXAAShader)`, medium). Vignette + subtle film grain in the grade pass. *Files:* `main.js` composer setup; copy passes/shaders into vendor.
6. **Fog and light shafts.** Replace `FogExp2` look with height fog: patch `fog_fragment` via `onBeforeCompile` to add exponential height falloff + noise. God rays: cheap screen-space radial blur pass from the sun's screen position (occlusion mask from a dark-silhouette render at quarter res), desktop only; or billboarded additive "shaft" cones at windows/canopies (works on low too).
7. **Water.** Pools and rivers: `Water` (water2 `Water.js`, needs `Reflector`/`Refractor`) on desktop for the pool and bridge rivers; on low, a `MeshPhysicalMaterial` with scrolling normal maps, `transmission` off, env reflections from step 2. Caustics: a projected animated caustic texture on the pool floor. *Files:* `world.js` (`bridge` chunk, training pool), vendor `objects/Water2.js`, `Reflector.js`, `Refractor.js`.
8. **Grass and foliage.** `InstancedMesh` of curved blade quads (5-7 verts) with a wind vertex shader (`onBeforeCompile`, sin + noise by world position, time uniform), colour gradient root→tip, density by quality (e.g. 20k desktop / 4k low / off very low), only near the camera (chunked fields, culled by distance). Flowers/bushes instanced the same way. *Files:* new `foliage.js`, `world.js training()` and outdoor chunks.
9. **Skies.** Physical `Sky.js` (Preetham) for day themes driven by theme sun position; layered procedural clouds (fbm on a dome, scrolling); night themes keep the starfield/nebula with a better star shader (twinkle, size by magnitude). Feed the sky into step 2's env map.
10. **Character shading.** Smooth normals (`computeVertexNormals` after merging, higher segment counts on desktop for lathe/cylinders), optional `LoopSubdivision`-style one-level subdivision done once at build time on desktop, **rim light** (fresnel term added via `onBeforeCompile` with theme colour), subtle **SSS look** on skin-like/cloth parts (wrap lighting + `sheen` on the hoodie fabric), contact shadows under feet. **Looks stay identical** (same shapes/colours).
11. **LOD and toggles.** `THREE.LOD` for decor pieces (full / simplified / hidden), distance culling, indoor room culling, `frustumCulled` on. A single `GFX` table: `{ ao, bloom, smaa, dof, shafts, water, grass, shadowSize, texSize, envmap }` per preset **low / medium / high / ultra**, picked from `?q=` and auto-adapted by `adapt()`. Add a Graphics option in pause.

### 11.3 Files to change
`main.js` (renderer, composer, presets, adapt, cutscene DOF), `themes.js` (tone, exposure, light units, grade params), `world.js` (materials, sky, water, grass hooks, house), `decor.js` (PROC → `textures.js`, materials), `characters.js` (normals, rim/sheen; no look changes), new `textures.js`, `foliage.js`, `post.js`; vendor additions from three@0.160.0.

### 11.3b Status (W5, 2026-12-02)
- Done: characters (section 3), `textures.js` (canvas normal/roughness maps; `addRelief(mat, maps, scale)` keeps the colour map and adds relief), height fog (`installHeightFog()`, patched `fog_*` chunks; vFogY from the view matrix so sprites/points work too), wind grass (`windGrass(parent, {count, area, base, tip, height, seed})`, InstancedMesh + `onBeforeCompile`, clock `grassTime(G.time)`), sky horizon glow. All MEDIUM+; `setTexQuality(Q)` must be called before levels build (main.js does). Node tests never call it, so they stay on the LOW path.
- Open: light shafts, water, cutscene DOF, PMREM sky IBL, AgX per theme, hit/heart FX polish, real-device fps.

### 11.4 Acceptance checks
Take before/after screenshots (Playwright `?shot` + `preserveDrawingBuffer`) at desktop 1280×720 and phone 390×844 `q=low` of: **training (house interior + garden + pool), level 2, level 41 (boss), level 200, level 369 (finale arena), and the opening cutscene (close-up on Shadow Man)**. Pass when: no banding/blown-out whites, shadows soft and stable when walking, neon blooms but walls don't, water reflects, grass moves, characters read clearly with their locked looks, **≥55 fps desktop and ≥30 fps low-end phone**, zero console errors, and every existing test still passes.

---

## 12. Planned items and open questions

### 12.1 Cloud saves (Supabase) — backend ready, client not built
Current status (project `lilsynn-games`, URL, publishable key, `public.saves` table, RLS, email auth, what is missing) is in README → HANDOFF FOR THE NEXT AI, item (4). The text below is the original design.
From `game/README.md` (accounts section): one login for **both games**. Supabase project exists (Free, us-west-1). Sign-in **Google + email only (no Apple)**. One `saves` table, **one row per player per game** (`game` = `classic` or `roadtoher`), columns roughly `user_id uuid, game text, data jsonb, updated_at timestamptz, primary key (user_id, game)`. **RLS:** `user_id = auth.uid()` for select/insert/update. Only the public **anon key** in client code. **Local-first:** play always works offline from localStorage; on sign-in pull the cloud row, keep the newer one (by `updatedAt`, ask the player if both changed since last sync), push on every save (debounced). Road To Her reads the `classic` row for a true clear. **Free tier pauses after ~1 week of inactivity** — move to paid before launch (open question 7). Blockers listed in `game/README.md`: Supabase dashboard password reset, custom SMTP (Brevo, contact@lilsynn.com), Site URL + redirects, Google OAuth client. **Built 2026-12-02:** `auth.js` (`window.LSAuth`), project URL + publishable key in client code (public); remaining: Brevo SMTP, Google OAuth, both-changed conflict prompt.

### 12.2 Girl unlock
**Built 2026-12-02.** Unlocks **only** with the code **YELLOW DRESS** (also `YELLOWDRESS`), saved as `girlUnlocked`; PLAY then shows character select (`character`). The "open 10 chests" idea was dropped by Jarred. In code, `lil` is always the player rig and `girl` the partner rig (`setCharacter` swaps `lilRig`/`girlRig`); `rpg.js switchCharacter` keeps a weapon + hotbar per character.

### 12.3 Open questions for Jarred
- Shadow Man's prop: settled (README 1.0); boss "fan" becomes an ink fan from the pen.
- ~~Real-money SYN only in Road To Her, or Broken Hearts too?~~ Both (2026-12-02, README 7.10). SYN per tier set (README 7.10, 500 SYN/$1 + bonus up to 50%; $100 launch deal = 100,000 SYN (40% off); premium store prices, e.g. speed mounts 80k-250k SYN). Bought/unlocked cosmetics show everywhere, cutscenes included; canon look is the default.
- Daily challenge online board (needs accounts).
- Two new characters announced (details TBD).
- ~~Graphics upgrade (section 11) priority vs. new content.~~ Answered 2026-12-02: graphics first (README HANDOFF (5) item G), then J1-J4.
- Girl mode unarmed move for the headbutt feature (J4): her own shove / push, or none?


## 13. Graphics presets and post chain (2026-12-02)
`quality.js` → `Q` (preset auto/low/medium/high/ultra; `localStorage lsbh_quality`; `?q=` overrides). Post chain in `main.js`: RenderPass → GTAOPass (ultra) → UnrealBloom → Grade/vignette ShaderPass (medium+) → OutputPass (ACES + sRGB) → FXAA (low/medium) | SMAA (ultra). Shadows: map size per preset, `snapShadow()` keeps them stable while following the player. Liquids: `fx.js waterize(mat)` (animated ripple normals; `FX.time` advanced in `frame()`). Vendor new addons from three **r160** into `vendor/three/examples/jsm/` (same folder layout) so they match the self-hosted build. `adapt()` still lowers pixel ratio / shadows / bloom at runtime if fps drops. `tests/gfx_test.py` must pass after renderer changes.

**Ambient motes** (`particles.js`, 2026-12-02): `makeMotes({scene,Q,theme,renderer})` → `{points, update(center), dispose()}`; one Points draw call, GPU drift (kind 0 firefly · 1 ember · 2 petal · 3 dust) wrapped in a 34×9×34 box around the player with edge fade; realm → kind/colour table `BY_THEME` keyed by `theme.name`; counts per preset in `COUNT` (low off). Created after `buildLevel` and disposed on every `loadLevel`; time comes from `FX.time`. New realm? add a `BY_THEME` row (missing row = no motes).

**Rim light** (`fx.js rimify`, 2026-12-02): fresnel rim on character materials, MEDIUM+; skips transparent materials and any material that already has an `onBeforeCompile` hook (e.g. `waterize`); tags `material.userData.rim`. Call it again on any new character mesh (e.g. a GLB swap).

## 14. Camera (`camera.js`, 2026-12-02)
- `makeFollowCam({camera, cam, P, getL, getBoss, getLock, getState, isLow})` → `FC` in `main.js` (`updateCamera` calls `FC.update(dt, cam.shake)` for every state except the staged `win` / `cine` boss shots; `cut` still returns early when `CUT.update` drives the camera). `cam` keeps the player's wish (`yaw`, `pitch`, `dist`, `manualT`); `FC` owns the smoothed values. Always orbit / zoom through `FC.orbit(dx, dy)` / `FC.zoom(d)` so sensitivity, invert Y and the recenter idle timer apply.
- **Collision rule:** the camera may only stop against solid AABB colliders. A new collider that must not block the camera (invisible guard, trigger volume) gets `rail: true`, `noCam: true` or `trigger: true`. Pull-in is instant, ease-out is a spring; never smooth the final position (that is how cameras end up inside walls).
- **Occluder fade** works on plain meshes under `L.root` (gathered once per level). Set `mesh.userData.noFade = true` for something that must never fade. Meshes larger than 9 m (ground, merged floors) never fade.
- Shake moves the aim, not the position. Teleports > 8 m, a new level, and returning to `play` from a cutscene snap the springs.
- Settings live in `localStorage['lsbh_cam']` (`{sens, invertY}`), not in the save.
- Test: `tests/camera_test.py` (steps `FC.update` directly because headless WebGL draws only a few frames a second).
