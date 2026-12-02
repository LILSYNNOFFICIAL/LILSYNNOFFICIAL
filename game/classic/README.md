# LIL SYNN: Broken Hearts (classic)

> 📘 **New to this game? Read [HANDBOOK.md](HANDBOOK.md) first.** It explains the vision, the full story, every system, every file, the rules (cache tag, commit identity, tests, locked looks) and the graphics upgrade plan. This README is the short status summary.

## Overhaul 2026-12

Jarred's "pimp out Broken Hearts" plan. Marks are kept current with each push.

| Item | Status |
|---|---|
| Random music: random song each level start and on song end (tracks.json, fallback playlist); boss track kept | ✅ Done |
| Story arc in `story.json`: Shadow Man took the girl, LIL SYNN chases her through 9 worlds, she is saved only at level 369 | ✅ Done |
| Cutscene system: letterbox, camera moves, speaker + typed text, tap/Space to advance, SKIP. Intro on first PLAY, world openers, boss intros, final rescue | ✅ Done |
| Girl removed from level 1 (no cage); she appears only in training (follows LIL SYNN) and in the final rescue | ✅ Done |
| Girl follows LIL SYNN in training (like the cat) | ✅ Done |
| Mobs: shadow blob, wisp-bat, brute (procedural, theme colors), AI, HP bars, hit flash, death burst, drop broken hearts, scale with difficulty | ✅ Done |
| Bosses: one per world (existing Boss system) with cutscene intros | ✅ Done |
| Weapons (Pink Mic, Melody Blade, Bass Hammer, Star Wand) levels 1-10 | ✅ Done |
| Armor levels 1-10 (max HP / defense) | ✅ Done |
| SYN coin (broken hearts → SYN at a fixed rate) and a Merchant NPC with a shop | ✅ Done |
| Card hotbar (Grand Fantasia style): 8 slots, keys 1-8, tap on touch, cooldown sweeps; attacks/AoEs/potions are cards; Cards panel with drag (or tap-card-then-slot) to arrange; saved | ✅ Done |
| Click/tap-to-move: click ground to walk, double-click/hold to run, ground marker; drag still turns the camera; WASD + thumbstick stay | ✅ Done |
| Shadow Man teaches everything in training: movement, hotbar + slotting a card, attack, AoE, a mob fight, trading hearts for SYN, buying/upgrading/equipping gear, portal | ✅ Done |
| Exploration: side pockets off every rest stop (walled side rooms on solid worlds, floating islands on void worlds) with a glowing landmark obelisk, a treasure chest and often a guard mob; extra chests off the path; denser set dressing; per-level fog/light variety | ✅ Done |
| Polish: damage numbers, level-up popups, equipment panel in pause | ✅ Done |
| 8. Heal/buff cards: Healing Note, Shield Chorus, Speed Tempo | ✅ Done |
| 9. Auto-target / lock-on (Tab on desktop, tap a mob on mobile) | ✅ Done |
| 10. Combo chains: set card orders trigger a bonus hit | ✅ Done |
| 11. Beat-timed attacks: bonus when a hit lands near the track's beat | ✅ Done |
| 12. Checkpoint heart shrines mid-level | ✅ Done |
| 13. Mini-map + quest arrow | ✅ Done |
| 14. Boss loot: each boss drops a unique card | ✅ Done |
| 15. Cat helper: fetches dropped hearts, warns about nearby mobs (look unchanged) | ✅ Done |
| 16. Song unlocks: jukebox in pause, one track per world cleared | ✅ Done |
| 17. Gamepad support (hotbar on face + shoulder buttons) | ✅ Done |
| 18. Star ratings ✅ Done · Road To Her teasers ✅ Done · daily challenge ✅ Done (local best; online board waits on player accounts) · cat-token cosmetic shop (effects/trails only) ✅ Done |
| 19. Music from Drive: 65 songs (ACOUSTIC / SINGLES / ALBUMS: HELLO GOODBYE, ENOUGH, HEAL) as 96 kbps MP3s in `/game/audio/music/` (~186 MB) + `/game/audio/tracks.json`, all in random rotation | ✅ Done |
| 20. Now-playing bar during gameplay: "♪ song title" at the top centre with ◀ previous / ▶ next (thumb-sized on phones), keys , and . (N/B and [ ] still work). Shuffle-aware history: ◀ goes back through the songs that actually played, ▶ goes forward again, then shuffles a fresh one | ✅ Done |
| 21. New story (kindness and patience): opening scene at home in the meadow house (the fight, Shadow Man's lesson, she runs out dropping broken hearts, the yellow bow), all lines in `story.json` | ✅ Done |
| 22. New training: the brick house in the meadow (explore inside: living room, bedroom, kitchen, training corner; outside: garden, stone path, stream, pond, arbor, meadow). Replaces the Neon Playground for training | ✅ Done |
| 23. Yellow bow built in code on her head; giving it to her is the second training lesson (short scene), then she follows LIL SYNN | ✅ Done |
| 24. End of training scene: they walk to the portal, LIL SYNN steps through, Shadow Man takes the bow, the portal turns black, her heart breaks into broken hearts and Shadow Man gathers them. She is not seen again until level 369 | ✅ Done |
| 25. World openers, boss lines, finale and reveal rewritten so the 9 worlds read as one story about kindness and patience (each boss is a part of LIL SYNN: fear, pride, impatience, anger, shame...) | ✅ Done |
| 26. LIL SYNN look fix (procedural stand-in): one continuous closed hoodie (lathe-built body from waistband to collar, shoulder caps, elbow joints, cuffs, ribbed waistband, collar where the hood meets the body), no split sides. Sunglasses are now dark magenta-tinted wayfarer lenses (rounded rectangles, wider at the top) with a pink frame, bridge and temple arms. Hood, matte-black face covering, crown pendant and colours unchanged. The cat keeps its own round shades | ✅ Done |
| 27. Less platforming, more adventure (Tomb Raider meets Final Fantasy): the level generator now mostly builds ground-based land. New chunks: **trail** (open land, winding stone path, broken pillars, rubble, a ramp up to a lookout ledge with a hidden item), **ruins** (courtyard with an archway and walled alcoves holding chests), **bridge** (a river or gap crossed on a wide walkable bridge with rails and ramps), **cave** (canyon passage with boulders and a side niche with a chest). Floating platform chains, monkey bars and moving platforms are now rare. Jump still works and is handy for ledges. Applies to all 369 levels; boss arenas and the portal at the end are unchanged | ✅ Done |
| 28. Playable girl (mage) with the role-reversed story: she plays, LIL SYNN gets upset and runs, she calms him with his glasses, Shadow Man takes the glasses at the portal; bow and arrow + magic staff/orb weapon line; Arcane Arrow, Star Burst and Moon Heal cards. The role-reversed lines are already written in `story.json` → `girlMode`, and the cutscene code already switches on a girl-mode flag, but she is **not playable yet**: Broken Hearts currently has no girl unlock (the `YELLOWDRESS` code only shows the Road To Her message), so the unlock, her player model, weapons and cards are still to build. Plan: unlock with the `YELLOWDRESS` code or by opening 10 chests | ⏳ Planned |
| 29. README: story, training, music bar + Drive songs, look fixes, adventure direction, girl mode | ✅ Done |

## Training (Level 0)

**The home (2026-12-01, `house.js`):** a big wooden house with red carpets on a stone foundation. **Basement** (garden level): pool hall you can wade in, wine cellar, and a secret tunnel out to the garden (pull the old wine bottle). **Ground floor** (porch steps up): living room (sofa, fireplace, bookshelf), kitchen, **music studio** (mixing desk, monitors, mic booth, neon, studio keys, playable speakers = next song), stairs up and down. **Upstairs:** master bedroom, second bedroom, balcony. **Attic** and a **rooftop stargazing deck** (telescope, star lights). **Hidden doors:** light the fireplace → Hearth Room; pull the red book → Library; kitchen lever → Pantry; play the studio keys (C·E·G) → Studio Vault; step on the heart in the bedroom rug → Wardrobe; straighten the painting → Song Room; wine bottle → tunnel. Secret rooms hold 5 chests and **8 memories** (photos/notes of the couple, saved as `memories`). Floors above you hide so the camera always sees your room; static meshes are merged per floor. The outdoor training course is unchanged.

Training happens at **home**: a little brick house in a sunny meadow where LIL SYNN and the girl live together. It is built in code in `world.js` → `training()` (no 3D models):
- **Inside the house:** living room (fireplace with a flickering fire, pink sofa, rug, coffee table, bookshelf, guitar, floor lamp, plants, a photo on the wall), a doorway into the back room (bed with the yellow blanket, kitchen counter, table and chairs) and a **training corner** (blue mat and a wooden dummy). The roof hides while LIL SYNN is inside so the camera can see the rooms.
- **Outside:** the front garden (stone path, flower beds, mailbox), then the meadow course between two long hedges: garden step (jump), hedge block (double jump), the garden wall (ledge climb), a cold stream (dash), the broken hearts she dropped, the cat's hidden kitten, the pond with stepping stones and a drifting stone, a checkpoint lamp, the arbor (monkey bars), Shadow Man's wisp and gate, then the meadow for the hotbar, cards, mobs, merchant and gear, and finally the portal.

How it plays: the opening scene ends with Shadow Man handing LIL SYNN the yellow bow. Lesson 1 is walking out of the front door to her; lesson 2 is giving her the bow (a short scene, the bow appears on her head) and from then on she follows him. Shadow Man stands beside each station and gives one prompt at a time; his lines come from `story.json` → `training.lessons` (one per lesson). A light column marks where the current lesson happens. When LIL SYNN reaches the portal, the end-of-training scene plays (`training.portalScene`), then the Training Complete card.

The lessons, in order:
1. Walk to her (WASD / arrows, the left thumb on touch, or click/tap the ground)
1b. Give her the yellow bow (short scene; she follows from here on)
2. Look (drag to turn the camera, mouse wheel to zoom)
3. Jump onto a platform
4. Double jump onto the tall block
5. Climb a ledge (jump at the wall and keep pushing toward it)
6. Dash (jump + air-dash across a shadow strip)
7. Collect 3 broken hearts
8. Follow the cat to a hidden kitten (cat token)
9. Cross a shadow pool on the platforms, including a moving one (hazard)
10. Pass a checkpoint lamp (green hearts mend a crack)
11. Monkey bars over a second pool
12. Break a wisp (dash into it or stomp it) to open the gate
13. Pause and resume (Esc / P, or the II button)
14. Hotbar: Strike twice with slot 1 (key 1, click or tap the slot)
15. Slot a card: open Cards (I or 🂠) and put Shockwave in a slot (drag, or tap card then slot)
16. AoE: use Shockwave
17. Mob fight: defeat two shadow blobs in the Combat Yard (they drop broken hearts)
18. Trade hearts for SYN at the merchant 🏮 (10 💔 = 1 SYN; Shadow Man tops your bag up to 20 hearts if needed)
19. Spend SYN: buy a potion or upgrade the Pink Mic / Neon Hoodie
20. Equip a weapon: Shadow Man gifts the Melody Blade; equip it in the WEAPONS tab
21. Step into the portal (now at the far end, past the Combat Yard)

The Girl in the Yellow Dress follows LIL SYNN through the whole training run (like the cat).

- **PLAY starts training (2026-12-01 night build).** There is no TRAINING button any more. The first PLAY on a fresh save plays the opening cutscene and goes straight into training. Training must be finished before **Level Select** and the **Daily Challenge** open (they show "Finish training first. Press PLAY."). Codes that unlock levels (ROSIE) still skip it, as before. After training, PLAY continues at your last level. Old saves that already have level progress are not forced back into training.
- Training never touches level progress. It only sets `training: "done"` in the save.

## Secret codes

- Open the codes screen with the **CODES** button on the **main menu** or the **pause menu** (Jarred, 2026-12-01). On the main menu, **CTRL** or the faint ✦ in the bottom-left corner still work too. Codes can't be typed during live gameplay; pause first.
- A code entered from the pause menu takes effect in the current run (Pink Cello button, doubled hearts, cat crown) without restarting the level. BACK returns to the pause menu.
- Any power code still blocks the true-clear flag (`lilsynn.classicCleared`), wherever it was entered.
- Codes are case-insensitive, and extra spaces don't matter (`lil   synn` = `LIL SYNN`).
- Unlocks are saved as `cheats: {…}` in the existing save (`lsbh_save_v1`). Older saves load with the new fields set to defaults. A code never deletes or resets progress. An unknown code shows a friendly message and changes nothing.
- Codes for things this game doesn't have are still accepted, with the message "This one unlocks in the full game: Road To Her."

| Code | Effect in Broken Hearts |
| --- | --- |
| `ROSIE` | Unlocks all 369 levels and every cat-token reward (max hearts, all dash trails, Cat Dash). The Level 369 sword is in Road To Her. |
| `LIL SYNN` | Your dash gets a blade's edge and breaks wisps from further away. The Level 5 magic sword is in Road To Her. |
| `YELLOW DRESS` | Saved, then shows the full-game message (the girl is playable in Road To Her). |
| `SHADOW MAN` | Doubles your maximum hearts for the whole game. |
| `CELLO` | Pink Cello: press **C** (or ♫ on touch) for a pink shockwave that shatters every wisp within 9 m. 10-minute cooldown, which survives a page reload. |
| `PINK` | Starts the Lost Microphone quest with the cat (a saved flag; the quest itself continues in Road To Her). Gives no reward. |
| `JARRED` | Saved, then shows the full-game message (the exclusive costumes are in Road To Her). |
| `GOD MODE` | Invincibility. Enter it again to turn it off. |
| `INFINITE HEARTS` | Your last half-heart never breaks. Enter it again to turn it off. |
| `BOSS MASTER` | Opens every boss level in Level Select for replay. |
| `LOST KITTENS` | The cat points to the hidden cat-mission items first. |
| `PURPLE RAIN` | Pink and purple magic dash trail. |
| `CAT DAD` | A tiny gold crown for the cat. |
| `MEOW` | Giant cat until the page is reloaded. |
| `PINK MAGIC`, `SONIC BOOM`, `CROWN`, `BLACK CAT`, `GALAXY`, `WINGS`, `UNDERWATER`, `FAST LANE`, `MUSIC BOX`, `PINK STORM`, `369`, `GOLDEN TICKET`, `STAGE LIGHTS`, `ACOUSTIC`, `SHADOW HUNTER`, `HEADLINER`, `ENCORE`, `SYNTIENT`, `LIL LEGEND` | Accepted with "This one unlocks in the full game: Road To Her." |

## Beating the game, for Road To Her

When the player defeats the final Level 369 boss for real, the game writes this localStorage key on the same origin (lilsynn.com):

```
lilsynn.classicCleared = {"cleared":true,"at":"<ISO date>","tokens":<cat tokens>}
```

The ending screen then shows: "Something waits for you at the start of Road To Her." Road To Her reads the key to play its secret opening cut-scene.

The key is **not** written if any of these are true: ROSIE or BOSS MASTER was ever used, a gameplay cheat is on (GOD MODE, INFINITE HEARTS, SHADOW MAN, CELLO, LIL SYNN), or the URL has `?dev=1` or `?level=`.

## Controls

| Action | Desktop | Touch |
|---|---|---|
| Move | WASD / arrows, or **click the ground** to walk there (double-click or a held click runs). A ring marks the spot. | Left thumbstick, or **tap the ground** to walk there |
| Look | Drag (a drag is told from a click by movement), wheel zooms | Drag on the right side |
| Jump / double jump | Space | JUMP |
| Dash | Shift | DASH |
| Hotbar slots 1-8 | Keys **1-8** (or click a slot) | Tap a slot |
| Basic attack | Slot 1 by default (Strike), also **J**, or click a mob | Slot 1, or tap a mob |
| Cards panel | **I**, the 🂠 button at the end of the hotbar, or CARDS & GEAR in pause | 🂠 button |
| Lock-on | **Tab** cycles the nearest foes (red ring under the target); clicking a mob locks it too | Tap a mob |
| Merchant / chest | **E** (or click the yellow prompt) when close | Tap the yellow prompt |
| Pause | Esc / P / II | II |
| Pink Cello (code) | C | ♫ |
| Gamepad | Left stick move, right stick camera, A jump, B dash, X / Y / LB / RB / LT / RT = hotbar 1-6, D-pad up/down lock-on, D-pad left/right merchant/chest, Back = Cards, Start = pause, A advances cutscenes | — |
| Music next / back, mute, fullscreen | N or ] / B or [, M, F | pause menu |

## Combat, mobs and the card hotbar

`rpg.js` holds the RPG layer. The **hotbar** (Grand Fantasia style) sits at the bottom: 8 slots with key numbers and cooldown sweeps. Attacks, AoEs and potions are **cards**. Default layout: 1 Strike, 2 Shockwave, 3 Heart Potion. Open **Cards** to rearrange: drag a card onto a slot (desktop) or tap a card then tap a slot (touch); tap/drag two slots to swap; CLEAR empties a slot. Strike can't be removed from the bar. The layout is saved (`hotbar`, `cards`).

Heal / buff cards: **Healing Note** 🎵 (mends 1 heart, 18 s, merchant 6 SYN), **Speed Tempo** ⏩ (+50% run speed for 6 s, 20 s, merchant 8 SYN), **Shield Chorus** 🛡️ (blocks every hit for 5 s, boss loot World 1).

**Boss loot**: each world boss drops a unique card the first time you beat it: Shield Chorus (W1), Graffiti Burst (W2), Skyline Dive (W3), Golden Hour (W4, mends 3 hearts), Thunder Verse (W5), Relic Echo (W6), Archive Loop (W7, resets other cooldowns), Nebula Nova (W8), Mirror Chorus (W9). New cards drop into the first free slot with a NEW CARD popup.

**Polish**: floating damage numbers (crits in gold, BLOCK / SHIELD on you), LEVEL UP popups for weapon and armor upgrades, and the Cards panel doubles as the **equipment panel** (weapon, armor, SYN, hearts, potions) from the hotbar 🂠 or pause → CARDS & GEAR.

**Lock-on**: Strike, the Star Wand and combo hits go to the locked mob when it's in reach. **Combos** (within 3 s): Strike → Strike → Strike = **Triple Verse** (bonus hit ×1.5); Strike → Strike → any AoE = **Encore** (extra white ring, ×2). **Beat timing**: an attack that lands within ~14% of a beat of the current song does ×1.25 damage (♪ ON BEAT). BPM comes from an optional `bpm` field on a `tracks.json` entry, else 120.

Cards now: **Strike** (equipped weapon), **Shockwave** (AoE 4.5 m, 6 s cooldown, pink rings), **Bass Drop** (AoE 6.5 m, 12 s, bought from the merchant), **Heart Potion** (mends 2 hearts, uses a potion).

**Mobs** are built from primitives in the world's palette: **Shadow Blob** (hops), **Wisp-Bat** (flies, flaps), **Hulking Brute** (slow, heavy, 2 damage at high difficulty). They wander near home, chase when you're close, attack in reach, show an HP bar once hit, flash white on hits, burst on death and **drop broken hearts** (sometimes a potion). Count and HP scale with difficulty; void worlds are mostly bats. Attacks also break wisps, and a weapon or AoE hit counts as a hit on a **staggered boss** (like a dash).

## Mini-map, quest arrow, stars

- **Mini-map** (top right, rotates with the camera): walls/blocks, broken hearts (pink), mobs (red), chests (gold), merchant (gold square) and the objective (cyan square, pinned to the rim when far).
- **Quest arrow**: a small gold arrow at LIL SYNN's feet points to the objective (the portal, the boss arena, or the current training lesson).
- **Star ratings**: up to 3 ★ per level: every broken heart, the cat mission, and finishing under par time (45 s + 5 s per heart). Best stars are saved (`levels[n].stars`) and shown in Level Select.

## Daily challenge and Road To Her teasers

- **DAILY CHALLENGE** (title screen, under Level Select): one level a day, picked from the date. It doesn't touch level progress; your best time per day is kept locally (`daily`, last 30 days). An online board waits on player accounts.
- **Teasers**: a translucent pink whale drifts in the sky of Worlds 7-9, and a purple dragon wing rises behind the final arena (level 369).

## Shrines, cat helper, jukebox

- **Heart shrines**: a stone pedestal with a floating heart beside each mid-level checkpoint (and in training). Step on it while cracked to mend every heart, once per level.
- **Cat helper** (look unchanged): runs to fetch dropped mob hearts near you (they go to your heart bank) and hisses a warning in the hint line, with a direction arrow, when a mob is close but hasn't noticed you yet.
- **Jukebox** (pause → JUKEBOX): one song unlocks per world cleared (its boss beaten). PLAY picks it until the next level starts.

## Exploration

Every rest stop (each 4th chunk) opens a **side pocket**: a walled side room on solid worlds, a floating island reached by a small stepping platform on void worlds. Each pocket has a glowing landmark obelisk with a spinning ring, a treasure chest, a heart spot and often a guard mob. 1-2 more chests sit off the main path. Set dressing is denser (one piece per 6 m, 11 m on q=low), and fog density, light and fog tint vary a little per level inside each world's theme.

**Adventure direction (2026-12):** levels are mostly walkable land now (trails, ruins, bridges, caves) instead of jumping between floating platforms. The chunk pool in `world.js` → `generate()` weights `trail`, `ruins`, `bridge`, `cave` and mob arenas highest; the old platforming chunks (`steps`, `zigzag`, `tower`, `bars`, `movers`) still appear now and then as a small extra. Ruins alcoves and cave niches add to `L.pockets`, so they get treasure chests and sometimes a guard.

## Gear and SYN coin

- **SYN coin**: trade broken hearts at the merchant at a fixed **10 💔 = 1 ◈ SYN**. Every heart you pick up (and every mob drop) goes into your heart bank (`bank`).
- **Weapons** (levels 1-10, +16% damage per level, upgrade costs level × 3 SYN): Pink Mic 🎤 (starter, fast), Melody Blade 🗡️ (15 SYN, longer reach), Bass Hammer 🔨 (30 SYN, slow, heavy splash), Star Wand 🪄 (25 SYN, shoots a star at the nearest foe up to 7.5 m).
- **Armor**: Neon Hoodie, levels 1-10 (upgrade costs level × 4 SYN). Each level adds a 5.5% chance to block a hit (max 50%), plus +1 max heart at Lv 4, 7 and 10.
- **Merchant**: a hooded figure with a lantern, in training and near the first checkpoint of each level (or the start). Shop tabs: TRADE, ITEMS (potions 2 SYN, cards), WEAPONS (buy, equip, upgrade), ARMOR.
- **Treasure chests**: 1-3 per level, off to the sides; they give SYN, potions or hearts, and stay open once looted (`chests`).
- Save fields added (all default safely for old saves): `syn`, `bank`, `weapons`, `weapon`, `armor`, `potions`, `cards`, `hotbar`, `chests`, `introSeen`, `scenesSeen`.

## Story

**Broken Hearts is a story about kindness and patience.** LIL SYNN and the Girl in the Yellow Dress live together in a little brick house in a peaceful meadow, in love. One afternoon an argument turns sharp and LIL SYNN says something hurtful. She cries, and Shadow Man appears: *"There's a lesson to be learned from hurting someone. You must become kind and patient with others, and most importantly, yourself."* Then: *"The fate of you two is now in jeopardy. I must train you if you want to win her heart back."*

She runs outside, dropping broken hearts everywhere (those are the hearts LIL SYNN collects in every level). LIL SYNN runs after her: *"Wait!"* Shadow Man: *"The only way to calm her is a yellow bow."* He hands LIL SYNN the bow; LIL SYNN gives it to her, and she calmly follows him through training.

At the end of training they walk to the portal together. LIL SYNN steps through, and behind him Shadow Man takes her yellow bow. The portal turns **black**, her heart breaks into a thousand broken hearts, and Shadow Man gathers every one. That is the quest: LIL SYNN follows those hearts through nine worlds. Each world's boss is a part of himself he has to face (fear, pride, impatience, the crowd, anger, shame, the record of what he said, the void, the mirror), and Shadow Man slowly turns from stern teacher into an open friend.

He finds her only at the very end, at the heart of the Cosmic Portal (level 369). He wins her back by saying sorry and meaning it, and holds out the yellow bow Shadow Man quietly gave back. Shadow Man is revealed as the patient, kind part of LIL SYNN that never gave up on him: *"Be kind. Be patient. And when you hurt someone, be brave enough to make it right."*

All lines live in `story.json` (edit freely): `introScene` (opening at home), `training.lessons` / `training.bowGive` / `training.portalScene`, `worlds[i].intro / scene / lessons / preBoss / postBoss`, `finale`, `reveal`, and `girlMode` (the same story with roles reversed).

## Cutscenes

`cutscene.js` is the reusable in-engine cutscene system: letterbox bars, camera moves (each shot frames a point and drifts), speaker name + typed text. **Tap / click / Space / Enter / J** advances (first press finishes the typing), **SKIP ▶▶** or **Esc** skips the whole scene. The HUD hides while a scene plays. Scenes:
- `introScene`: plays on the first PLAY (save flag `introSeen`) inside the meadow house, then training starts. Characters move during it (she runs out of the door and drops broken hearts; the bow passes from Shadow Man to LIL SYNN).
- `training.bowGive`: when LIL SYNN reaches her in the garden.
- `training.portalScene`: at the training portal (bow taken, portal turns black, hearts gathered).
- `worlds[i].scene`: a short scene the first time you start each world's first level (save list `scenesSeen`).
- Boss intros: boss name + `preBoss` line, LIL SYNN's answer, then `bossTaunt` (camera cuts between them).
- Final rescue (level 369): `finale` lines, then the `reveal` lines, then the ending screen.

The girl is **not** in level 1 or any world-boss arena (no cage). She appears only in training and in the final rescue at level 369.

## Music (shuffle)

Every level start picks a **random** song, and when a song ends another random one plays. Songs come from `/game/audio/tracks.json` (written by `.github/workflows/sync-music.yml` from the Drive music folder into `game/audio/music/`; entries with `"rotation": false` are skipped). If that manifest is missing or empty, the built-in `PLAYLIST` in `main.js` is used. Boss fights keep the boss track (it loops). **Now-playing bar:** during gameplay a small bar at the top centre shows "♪ <song title>" with ◀ and ▶. ◀ (or the , key) goes back through the songs that actually played (shuffle history), ▶ (or the . key) goes forward and, at the end of the history, shuffles a new song. N / ] and B / [ and the pause-menu buttons do the same. A manual pick holds until the next level starts.

**How songs get from Drive into the game:** every audio file under the Drive music folder (ACOUSTIC, SINGLES, ALBUMS/<album>) is downloaded, turned into a 96 kbps stereo MP3 with loudness levelling (ffmpeg `loudnorm`), saved as `game/audio/music/<slug>.mp3`, and listed in `game/audio/tracks.json` (id, title, file, driveId, driveMd5, album, folder, duration, rotation). `.github/scripts/sync_music.py` does this automatically once its Drive secret is set; the same format can also be written by hand from the connected Google account. Status: all 65 songs are committed and in rotation.

## Pause menu

Esc or P (or the round II button, top right, thumb-sized on touch) pauses. The pause menu has Resume, Mute, Restart Level, Level Select and **Main Menu**. Main Menu stops the music and gameplay, clears input, and rebuilds the title backdrop with the same renderer and loop (no duplicate canvases or listeners).

## Worlds look different

Each world has its own style in `decor.js` (`STYLES`), on top of the sky/fog/light settings in `themes.js`: platform material, ground texture, side walls, what the "gap" hazard is (shadow pool, toxic paint, hot tar, live puddle, lava, corrupted data), wisp shape and color, heart glow, drifting particles, and signature set pieces (carousels, graffiti and fire escapes, water towers and billboards, palms and towers, neon shop signs and lightning, statues and crystals under a cave ceiling, vinyl records and server racks, ringed planets and crystal spires, monoliths and vortex rings).

## three.js

three.js r160 is self-hosted under `vendor/three/` (no CDN). The import map in `index.html` points `three` and `three/addons/` there. If you add a new addon import, copy that file (and its relative imports) from the three@0.160.0 package into the same path under `vendor/three/examples/jsm/`.

## Cache busting (lilsynn.com sits behind Cloudflare)

Cloudflare caches `.js` / `.css` for up to 4 hours, so players could get a new `index.html` with old code (that's what broke the pause **MAIN MENU** button on 2026-12-01). Every classic file is loaded with a `?v=` version tag (`index.html` → `main.js` / `game.css`, every `import` between modules, and `story.json`). **When you change any classic file, bump the tag everywhere** (one find-and-replace of the old tag, e.g. `20261201u`).

## 📋 Older plan (2026-12-01)

Most of this list is now in the Overhaul 2026-12 table above (animated intro, star ratings, teasers, daily challenge, controller support are done). The **cat token shop** is done too: Level Select → 🐾 Cat token shop sells dash trails (Mint, Sunset, Ice, Prism) and heart-pickup sparkles (Gold, Cyan). Effects only, no character look changes. Spent tokens are tracked in `cosmetics.spent`, so spending never re-locks the token rewards.

## Next build plan (requested 2026-12-01 10:14 PM, status: Planned)
Road To Her stays as is. All of this is for Broken Hearts.

1. ✅ Done: **No TRAINING button.** Pressing PLAY the first time starts training. Training must be finished before the levels open.
2. **Opening cutscene rewrite (start of training).** LIL SYNN and the girl argue at home. He snaps: "That's why you're stupid!" She runs off crying. Shadow Man appears and talks with LIL SYNN: there's a lesson in hurting someone; become kind and patient with others, and most of all yourself. The fate of you two is in jeopardy, and I must train you to win her heart back. Then come the broken hearts trail, the yellow bow, and her following him calmly. The ending is unchanged (Shadow Man takes the bow, the portal turns black). Camera work, pacing and acting beats need to feel natural, not awkward.
3. ✅ Done (first pass, 2026-12-01): `house.js`. **The house becomes a big wooden house** with red carpets and tons to explore:
   - Upstairs (bedrooms, a balcony) and a basement.
   - Hidden doors that open a space in the wall, triggered by things like pulling a book, a lever, playing a note on the piano, or stepping on a rug pattern.
   - An indoor/outdoor pool.
   - **A music studio**, where LIL SYNN stays out during the fight (mixing desk, monitors, mic booth, neon).
   - Extra ideas: an attic with old photos (story lore), a secret wine-cellar-style tunnel to the garden, a fireplace passage, a rooftop stargazing spot, collectible memories (photos/notes of the couple) that reveal backstory, and a cat bed and toys for the cat.
4. **Graphics pushed to the max (procedural, no models) for training, all 369 levels and cutscenes:**
   - Physically based materials with procedural textures (wood grain, carpet, stone, water).
   - Image-based lighting/environment maps, soft shadows, and ambient occlusion (SSAO/GTAO).
   - Bloom, color grading/tone mapping, depth of field in cutscenes, and volumetric-style fog and light shafts.
   - Real reflective water for the pool and rivers, instanced grass and foliage with wind, better skies.
   - Smoother character shading.
   - Quality presets keep low-end phones playable (q=low turns off the heavy effects).
5. **Cloud saves with player login (Supabase).** Hook ready: `progress.js` → `setCloudAdapter({ pull, push })` and `syncFromCloud(local)` (local-first, newer save wins); not connected until Jarred sends the project URL + anon key. Email login (magic link or password). Saves sync to Supabase so progress survives clearing the browser or switching devices; the local save stays as a backup. Needs the Supabase project URL and the public anon key. The anon key is safe in code; the service key is never in the repo.
6. **Playable girl on the YELLOWDRESS code.** Roles are reversed, glasses replace the bow, and she's a mage (bow & arrow, magic cards).
