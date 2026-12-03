# LIL SYNN: Broken Hearts (classic)

> 📘 **New to this game? Read [HANDBOOK.md](HANDBOOK.md) and the [HANDOFF FOR THE NEXT AI](#handoff-for-the-next-ai) section at the bottom of this file.** This README is the complete player-facing and designer-facing description of the game as it is built today (story, bosses, mobs, cutscenes, training, systems, codes, controls). HANDBOOK.md explains files, conventions and the graphics plan.

Live at **lilsynn.com/game/classic/** (static files, Cloudflare in front). Code: plain three.js r160 ES modules + an import map, **no build step**. Current cache tag: **`20261202n`**.

**What kind of game it is:** a third-person 3D **adventure / exploration RPG** — *Final Fantasy meets Grand Fantasia meets Tomb Raider* — in LIL SYNN's neon world. **It is not a platformer.** Think adventure and **broad landscapes**: a real video game with an entire world inside to explore, mobs to fight, NPCs, secrets, and cutscenes for dialogue. LIL SYNN can **run, jump and climb**, but platforms are kept to a **minimum** and a level is **never** "jump across a billion squares to pass" (Jarred, 2026-12-02). Every one of the 369 levels (and training) is built on continuous walkable ground: open land, trails, ruins, courtyards, plazas and towns, caves and canyons, groves, pillared halls, bridges, mob camps, hubs that branch and converge. Theme: **kindness and patience — with others, and most of all with yourself.** Goal: make it good enough to win awards.

---

## 1. The story

All dialogue lives in `story.json` (keys in brackets). Cutscenes are staged in code (`main.js`), see section 6.

### 1.0 Canon — characters and story (Jarred, 2026-12-02) — SOURCE OF TRUTH
> This block is Jarred's own description, organized. Where older text, `story.json` or code disagrees, **this wins**; bring the code in line (HANDOFF (5) item 03). Items marked *Hark's proposal* fill gaps so the story holds together; confirm with Jarred before treating them as canon.

**LIL SYNN** (the player)
- Black hoodie, **hood always up**. His face and head are completely covered by a **thin black cloth**: no facial features, no skin, no nose, mouth or eyes ever show.
- **Pink aviator sunglasses** (aviator shape, NOT round, NOT a doughnut) whose lenses **reflect stars, nebulas and supernovas**.
- **Black leather gloves**: no skin or wrists ever show.
- **Dark blue jeans with a silver chain** on them; **black combat boots**.
- **Necklace: a golden Christian cross**, a gift from the Girl at breakfast (opening). It is a symbol of the faith in him; the story does not talk about religion, the image of the cross is enough.
- **The crown necklace comes later**, towards the end of the game (not at the start). *(Approved by Jarred, 2026-12-02.)* Shadow Man gives it to him after the Purple Dragon falls, right before the final fight; he keeps the cross on too.
- **His eyes are never shown**, with one exception: in the **Yellow Dress version** (the player enters the code YELLOW DRESS and plays as the Girl, section 1.7) he starts without his glasses, and for the first time he is seen with **strikingly beautiful blue eyes**, until she gives the glasses back to calm him.

**The Girl in the Yellow Dress**
- **Flowy long yellow dress**, **brown hair**, **hazel eyes**, **pink flats**, a **small silver heart locket**.
- The **yellow bow** is a gift from LIL SYNN (via Shadow Man) in the story; she wears it from the bow scene on until she loses it.

**The cat**
- **Black Maine Coon** (big, fluffy, tufted ears) wearing a **black hoodie on his head** and **the same pink star-and-nebula aviator sunglasses** as LIL SYNN. **Beautiful purple eyes.**

**Shadow Man**
- A man made of shadow, with **long razor-sharp teeth** and **red eyes**.
- **Fedora with a long neon feather** in the hat. (This settles the old "peacock feather vs pen and book" question: the feather lives in his hat; he does not wield it.)
- **Weapon: a very large fountain pen. Shield: a large book with "LYRICS" on the front.**
- **Elegant Gothic boots** and an **elegant long coat that ends in a triangle (tail) at the bottom**, like a stylish tailcoat at a wedding reception.
- He looks scary and he is a boss in the game, **but he helps LIL SYNN** through it: teaching him **love, kindness, respect, courage and strength**, and most importantly **how to love and respect himself first**, so he can love and respect the Girl in the Yellow Dress.

**Design pillars (Jarred, 2026-12-02)**
- **Adventure, not platforming:** broad landscapes and a whole world to explore. Running, jumping and **climbing** are part of moving through it (climb a cliff face, a vine wall, a ladder to a lookout), but platforms stay **to a minimum** and are never a chain of jumps the player must survive to pass. Climbing and jumping are routes and shortcuts, never the core challenge. (`tests/levelcheck.mjs` keeps proving every level is passable on foot.)
- **Feels like a real video game:** mobs and camps, NPCs and side quests, secrets, merchants, leveling, gear, and **cutscenes for dialogue** at every story beat.
- **Broken hearts are optional per level:** collecting every heart is **not** required to pass a level. Hearts are only required **in total** to beat the final boss (1.6).
- **The Pink Whale airship:** a giant flying pink whale that LIL SYNN rides as an **airship** to **return to any level he has already beaten**, so players can go back for missed hearts, chests, memories, side quests and cat missions. It is the game's fast-travel hub **It unlocks at level 15** (Jarred, 2026-12-02), with a short arrival cutscene. (*Hark's proposal:* it docks at each world's start, and its deck shows the world map with hearts missing per level.).
- **Award-worthy polish:** cinematic cutscenes, strong art direction (see 1.0 looks and HANDOFF items 00-03), great camera (item 00), music, and zero soft-locks.

**The story in one breath**
Breakfast: she gives him a golden cross and he puts it on → he goes to work in his studio → the fight ("That's why you're stupid!") → she runs off crying → Shadow Man rises, gives him the yellow bow to calm her → training together → she **chases a magical duck**, **loses the bow**, **activates the portal and falls through** → he **starts crying all over again**, follows her through the portal, and **his broken hearts are scattered through every level** → nine worlds of lessons and bosses → he must **pick up every broken heart** (not needed to pass levels; the **Pink Whale** airship flies him back to any beaten level) → the **Purple Dragon** → the **final boss: himself** → the reunion.

### 1.1 Opening — breakfast, then the fight at home (`introScene`, plays on the first PLAY)
**Breakfast (new, before the studio):** morning in the big wooden house in the meadow. At the kitchen table the Girl gives LIL SYNN a small box: a **golden cross on a chain**. He puts it on; a quiet, warm moment (no religious dialogue, the image says enough). Then he heads to his **music studio** to work.
**The fight:** later, the Girl walks into the studio and asks to hear the sunrise song. He brushes her off; she says she just wants to be part of it; he snaps *"Part of it? You don't even get what I'm doing in here!"*; she says *"Then explain it to me. I'm trying."* — and he says **"That's why you're stupid!"** A silent beat on her face. *"...Okay."* She **runs off crying**, down the hall and out of the front door, **dropping broken hearts** with every step. LIL SYNN alone, his hand on the cross she just gave him: *"...What did I just do?"* The studio lights dim and **Shadow Man rises out of the floor** (red eyes, fedora with the neon feather, giant fountain pen, LYRICS book): *"There's a lesson to be learned from hurting someone." / "You must become kind and patient with others, and most importantly, yourself." / "The fate of you two is now in jeopardy. I must train you if you want to win her heart back."* Outside, she stands crying in the garden among broken hearts. LIL SYNN runs out: **"Wait!"** Shadow Man appears on the porch: *"Not like that. The only way to calm her is a yellow bow."* He hands over **the yellow bow**: *"Take it. Go to her gently. Then we begin."*

### 1.2 Training (Level 0) and the bow
LIL SYNN walks to her and gives her the bow (`training.bowGive`): *"I'm sorry. I didn't mean it."* — she calms: *"I'll stay close. But you have to show me you mean it."* From then on **she follows him calmly** through training (section 4), wearing the bow. Shadow Man teaches; the cat helps.

### 1.3 The magical duck and the portal (`training.portalScene`) — rewritten to canon
Near the end of training a **magical, glowing duck** waddles out by the old portal stones. She laughs (the first time since the fight) and **chases it**. The duck hops through the stones; she follows, and **the yellow bow slips off her hair**. Her touch **activates the portal** and **she falls through**. It snaps shut behind her.
LIL SYNN reaches the stones too late. He **starts crying all over again**. *(Approved by Jarred, 2026-12-02.)* He picks the **yellow bow** up off the grass and keeps it. Shadow Man: *"Nine worlds. Three hundred and sixty-nine steps. Every piece of your broken heart is out there. Gather them all, or you won't be whole enough to face what waits at the end."* LIL SYNN: *"I'll find you. And this time I'll be someone who deserves you."* He steps through, and **his broken hearts scatter through every level** of every world. She is not seen again until the end.
(Replaces the old version where Shadow Man took the bow, the portal turned black and her heart broke into hearts he gathered.)

### 1.4 The nine worlds (41 levels each; every 41st level is a boss)
Each world has a first-visit scene (`worlds[i].scene`), level-card lines (`intro`, `lessons`), a boss (`bossName`, `preBoss`, `postBoss`). Each world boss is Shadow Man wearing a part of LIL SYNN (a teacher in a scary form). After world 9 come the Purple Dragon and the final boss, LIL SYNN himself (1.6).

| World | Levels | Story beat (scene) | Boss · lesson |
|---|---|---|---|
| 1 Neon Playground | 1-41 | Broken hearts glow on the path like breadcrumbs. *"Don't run from what you did. Walk toward it."* | **Fear** — don't lash out when afraid |
| 2 Graffiti Alley | 42-82 | The words he said are sprayed on a wall. *"Words stay longer than the moment."* | **Pride** — stop needing to be right |
| 3 Sunrise Rooftops | 83-123 | A flash of yellow between the water towers. *"Rushing is how you fell last time."* | **Impatience** — wait for the right moment |
| 4 Sunset City | 124-164 | Her face in one of a thousand windows. *"Say it to her, not to the city."* | **The Crowd** — only kindness matters |
| 5 Rainy Neon Street | 165-205 | Her footprints only in reflections. *"Anger is a storm. What you say during it stays."* | **Anger** — feel it without hurting anyone |
| 6 Underground Relics | 206-246 | Every mistake carved in stone. *"Forgive the one who made them. That's you."* | **Shame** — be kind to yourself |
| 7 Archive Vault | 247-287 | A tape labelled THE DAY I HURT HER. *"Listen to all of it."* | **The Record** — you can't unsay it; say better things |
| 8 Nebula Path | 288-328 | Crystal walkways over nothing; her voice from far away. | **The Void** — trust grows slowly; be honest |
| 9 Cosmic Portal | 329-369 | The portal hums the sunrise song. *"She's at the center. So is the last lesson."* | **The Mirror** — not how to win, but how to love |

Level 1 is the hand-made **prologue** (an explorable park) ending in Shadow Man's first test (`level1Encounter`).

### 1.5 Memories
Golden picture frames that tell the couple's backstory; picking one up plays a short card and saves it (`memories`, `memoryText`). Read them in the **Journal → MEMORIES**.
- **8 at home** (house.js): the Cellar, the Hearth Room, the Library, the Pantry, the Studio Vault, the Wardrobe, the Song Room, the Attic, the Rooftop (hidden behind the secret doors).
- **18 across the worlds** (`story.json → memories[world]`, two per world, on level-in-world **9** and **27**, at a landmark spot): e.g. *The First Swing*, *The Mural*, *Sunrise*, *Golden Hour*, *The Umbrella*, *The Buried Letter*, *The Recording*, *The Pink Star*, *Home*.

### 1.6 Ending — the dragon, himself, and home (`finale`, `reveal`)
- **Every broken heart:** LIL SYNN must have **picked up every broken heart** (all levels) to defeat the final boss. *(Approved by Jarred, 2026-12-02.)* The final fight can be entered any time, but its last phase only breaks when the heart count is complete; the pause/journal shows "Broken hearts: X / total" and the world map marks levels with hearts still missing.
- **The Purple Dragon** is the boss right before the end (level 369, first fight at the heart of the portal; *Hark's proposal*: it guards the cage she's held in). After it falls, Shadow Man gives him the **crown necklace** (approved, see 1.0).
- **The final boss is himself:** LIL SYNN's own shadow self, him at his worst (the voice that said "That's why you're stupid"). It mirrors his moves and weapons. He wins not by out-hitting it but by what Shadow Man taught: love and respect **himself first**. (*Hark's proposal:* the last hit is a non-damaging "forgive" action that only works with every heart collected.)
- **Reunion:** the cage cracks. *"You came. All this way."* — *"I'm sorry. For what I said, and for how long it took me to learn how to say this."* He holds out **the yellow bow** she lost chasing the duck. Shadow Man's shadows fall away: *"I was never your enemy. I was the patient part of you."* She ties the bow back: *"I forgive you. Let's go home."* Final line: **"Be kind. Be patient. And when you hurt someone, be brave enough to make it right."** → TO BE CONTINUED… A true clear writes `lilsynn.classicCleared` for Road To Her (section 9).

### 1.7 Girl mode — the reversed story (`girlMode`)
Unlocked **only** with the code **YELLOW DRESS** (also `YELLOWDRESS`), saved as `girlUnlocked`. Then PLAY shows **character select**. As **The Girl in the Yellow Dress** the same story plays with roles reversed: *(Hark's proposal for the breakfast mirror: he gives her the small silver heart locket at breakfast.)* She is busy in the studio, LIL SYNN wants to play her the sunrise song, *she* says "That's why you're stupid!", **he** runs out dropping broken hearts and **leaves his pink sunglasses behind**, so for the first time he is seen with his **strikingly beautiful blue eyes** (the only time his eyes are ever shown; the black cloth still covers the rest of his face). Shadow Man: *"The only way to calm him is his glasses."* She gives them back in training, and his eyes are hidden again. *(Hark's proposal for the portal mirror: he chases the magical duck, the glasses slip off, he falls through; she cries, keeps the glasses and follows, and her broken hearts scatter through the levels.)* She chases him through the nine worlds, the Purple Dragon, and a final fight against **herself**; at the end she holds out his glasses. Her first girl-mode run plays her intro + training (a save that already finished training can **SKIP TRAINING** on the level card). She is a **mage** (section 7.3). Her look never changes (yellow dress, brown hair, hazel eyes, pink flats, silver heart locket); magic is effects only.

---

## 2. Bosses (`boss.js`)
Boss fights happen in an **open circular arena** (radius 19 m) at the end of every 41st level, reached through the level's final converging hub. A barrier rises when the fight starts; a checkpoint sits at the arena gate. **No attack ever needs a jump**: every attack is telegraphed on the ground and is beaten by walking out of it, finding its gap, getting close, or dashing through it.

**Flow:** intro cutscene (boss name + `preBoss`, LIL SYNN *"Where is she?"*, `bossTaunt`) → phases. In each phase Shadow Man runs his attack sequence, then **staggers** (gold stars circle his head). While staggered, **Strike him, hit him with an AoE or a ranged shot, or dash into him**; each landed hit counts. Enough hits → next phase (roar, knock-back, `PHASE n / N`). After the last phase he kneels/dissolves and the `postBoss` line plays.

**Attacks** (a hint toast explains each the first time it appears):
| Attack | Telegraph | How to beat it |
|---|---|---|
| Shadow orbs (`orbs`) | thrown from his raised hand; later phases home in | keep moving, or dash through them |
| Feather fan (`fan`) | feather raised 0.8 s, the danger wedge glows red on the ground | step into a gap between the blades, or dash through |
| Shock ring (`ring`) | a ring expands from him with **green gaps** (3 gaps → 1 gap in later phases) | walk to a green gap, or dash through the wave |
| Shadow hands (`hands`) | red circles under you, spikes 0.9 s later | walk off the circles |
| Sweeping beam (`sweep`) | the beam fades in for 0.8 s, then rotates; it starts 3 m out from him | stand close to him (the safe eye), or dash through it |
| Wisp summon (`summon`) | wisps spawn around him and chase you | strike them, AoE them, or dash into them |
| Shadow rain (`rain`) | red circles on the ground, orbs fall from the sky | walk out of the circles |
| Charge (`dashAt`) | a flashing red line from him to you | side-step the line |

| Boss | Level | Phases → attack sequences | Damage | First-win loot card |
|---|---|---|---|---|
| Shadow Man (prologue) | 1 | orbs+fan · orbs+fan · orbs+ring+fan | 1 | — |
| **Fear** | 41 | orbs+fan · orbs+ring+fan · hands+orbs+fan+ring | 1 | 🛡️ Shield Chorus |
| **Pride** | 82 | orbs+hands · ring+hands+fan · summon+orbs+hands+ring | 1 | 🎨 Graffiti Burst |
| **Impatience** | 123 | fan+ring · dashAt+fan+orbs · dashAt+ring+dashAt+fan | 1 | 🌅 Skyline Dive |
| **The Crowd** | 164 | orbs+sweep · sweep+hands+orbs · rain+sweep+fan+dashAt | 1 | 🌇 Golden Hour |
| **Anger** | 205 | rain+ring · rain+sweep+dashAt · rain+hands+sweep+orbs | 2 | ⚡ Thunder Verse |
| **Shame** | 246 | summon+hands · hands+ring+fan+orbs · summon+sweep+hands+dashAt | 2 | 🏺 Relic Echo |
| **The Record** | 287 | orbs+rain+fan · sweep+dashAt+hands · rain+ring+sweep+orbs+fan | 2 | 🔁 Archive Loop |
| **The Void** | 328 | dashAt+ring+orbs · sweep+rain+hands · summon+dashAt+sweep+fan+ring | 2 | 🌌 Nebula Nova |
| **The Mirror** (final) | 369 | 4 phases, everything | 2 | 🪞 Mirror Chorus + the rescue |

Beating a world boss also unlocks that world's **jukebox** song. Boss music: "Before" (loops).

## 3. Mobs (`rpg.js`)
Built from primitives in each world's palette. They **roam** the open levels (spread along the route, wander near home, chase when you come close, return home when you run far) and **guard camps** (tents + campfire packs in `camp` / `fork` / `approach` chunks) and side pockets. They show an HP bar once hit, flash white, burst on death and **drop broken hearts** (sometimes a Heart Potion), and give **XP**. Count and HP scale with difficulty. The cat hisses a warning (with a direction arrow) when one is near.

| Mob | Look | Behaviour | Where |
|---|---|---|---|
| **Shadow Blob** | spiky dark blob with glowing eyes | hops toward you, bites in reach (1 dmg) | everywhere on solid worlds, camps, training Combat Yard |
| **Wisp-Bat** | octahedron body, flapping neon wings | flies at head height, fast, swoops | everywhere; most mobs on the void worlds (3, 8, 9) |
| **Hulking Brute** | big slow body with heavy arms | slow, lunges, 2 dmg at high difficulty, 70 HP base | difficulty ≥ 0.25; camp leaders |
| **Shadow wisps** | Shadow Man's floating sparks (per-world shape) | orbit a spot; touching hurts | wisp rings (`arena` chunk gate), trails, boss summons. Break them with any attack or a dash |

## 4. Training — Level 0 at home (`world.js training()`, `house.js`, `main.js TR`)
The **big wooden house** (basement pool hall + wine cellar + secret tunnel, ground floor living room / kitchen / **music studio**, upstairs bedrooms + balcony, attic, rooftop stargazing deck, 7 hidden doors, secret rooms with chests and 8 memories), then the garden (picket fence, arbor with a chest, mailbox), the meadow (the **old well** behind a hedge, the **Wanderer**, a stepping-stone + lever **puzzle gate**, checkpoint + heart shrine, a stream with a **wooden footbridge**), the Combat Yard, the merchant and the portal. **No platforming lessons.** Shadow Man stands at each station; a light column marks the target; lines from `story.json training.lessons`.

1. **move** — walk to her in the garden · 2. **bow** — give her the yellow bow (scene; she follows from now on) · 3. **look** — turn the camera / zoom · 4. **examine** — read the letter in the mailbox (**E** / tap the prompt) · 5. **explore** — go back inside and open a hidden door (fireplace, red book, kitchen lever…) · 6. **chest** — open a treasure chest · 7. **map** — follow the gold quest arrow / mini-map to the old well · 8. **hearts** — collect 3 broken hearts · 9. **cat** — follow the cat's hint to a hidden kitten · 10. **npc** — talk to the Wanderer (he gives 2 SYN) · 11. **journal** — open the journal (**L** / 📖) · 12. **puzzle** — stand on both stones and pull the lever · 13. **checkpoint** — pass the lamp · 14. **pause** · 15. **hotbar** — Strike twice · 16. **slot** — put Shockwave (her: Star Burst) on the hotbar · 17. **aoe** — use it · 18. **mobs** — defeat two shadow blobs · 19. **trade** — hearts → SYN at the merchant · 20. **buy** — a potion or an upgrade · 21. **equip** — equip the gift (Melody Blade; her: Moon Staff) · 22. **portal** — walk to the portal together → portal scene → Training Complete.

PLAY on a fresh save = intro + training; Level Select and Daily Challenge open after training (ROSIE skips it). Training never changes level progress.

## 5. Levels 2-369 (`world.js generate()`)
Deterministic per level (seeded). Corridor half-width 12 m (walls on solid worlds; **glowing rails with invisible tall colliders on void worlds** — floors are solid crystal/rooftop, there are no gaps). Each level: an open first chunk → a **fork hub** → 9-13 chunks from the pool → every 4th a **rest stop** (checkpoint + heart shrine + merchant near the first) with a **side pocket** (walled room or railed crystal terrace, obelisk, chest, often a guard) → a final **approach hub** whose three lanes converge on the portal or boss arena.

Chunk pool (all walkable): `meadow` (boulders, tufts), `trail` (stone path, pillars, ramp to a lookout with a hidden item), `ruins` (archway courtyard, walled alcoves with chests), `bridge` (river / lava fissure / data stream crossed on wide railed bridges, sometimes a second crossing), `cave` (canyon passage, side niche), `fork` (a ridge splits the way; branches hold a **mob camp**, a **lever vault** with a chest, or a quiet cache; obelisk on the ridge), `plaza` (town square: fountain, market stalls, two houses — one you can walk into with a chest — and an NPC), `camp` (a shadow camp; half the time the gate stays shut until it's beaten), `plates` (pressure plates), `levers` (two levers, one hidden), `statues` (turn 3 statues to face the door with **E**), `keydoor` (key in a walled garden, gold gate), `arena` (standing stones + wisps; gate opens when they're gone), `grove` (trees / crystal spires), `pools` (hazard pools you walk around, one lane always clear; solid worlds), `hall` (pillared interior with arches and a chest niche). Gated chunks are capped at two per level. Hazards are ground zones (stream, shadow pool, toxic paint, tar, live puddle, lava, corrupted data); stepping in costs half a heart and returns you to safe ground.

**Verified by `tests/levelcheck.mjs`:** builds all 369 levels + training headlessly and checks no platform chunk types, no monkey bars / moving platforms, and that the exit/arena, every heart, cat item, switch, lever, statue, key, chest spot, interactable, NPC spot and camp are reachable **on foot without jumping** (grid flood fill). Current result: 370 levels, 0 failures.

## 6. Cutscenes (`cutscene.js` + staging in `main.js`)
Letterbox, speaker name + typed text, camera shots (`cam.pos → pos2` slow push-ins, `cut` hard cuts), silent beats (shots with no text auto-advance after `hold`). Advance: tap / click / Space / Enter / J / gamepad A; **SKIP ▶▶** or Esc skips. Actors act via `ACT` poses: `idle, run, talk, sad, cry, angry, point, reach, look, cast, cheer` (`characters.js animateHumanoid`).

| Cutscene | Trigger | What happens |
|---|---|---|
| **Opening** (`introScene`, beat-tagged) | first PLAY (and first girl-mode PLAY) | 21 shots: exterior establishing wide → studio interior → over-the-shoulder argument → push-in close-up on "That's why you're stupid!" → silent close-up on her → she runs out dropping hearts (tracking down the hall) → he's alone (slow push-in) → Shadow Man rises from the floor (low angle) → his three lines (OTS, close-up, two-shot) → garden wide → "Wait!" → porch two-shot, the bow passes hand to hand |
| **Bow scene** (`training.bowGive`) | lesson 2, reaching her | he ties the bow in her hair; she follows |
| **Memory** | picking up a memory frame | title + text card |
| **NPC talk / side quests** | **E** at a traveler | short dialogue (offer, waiting, thanks) |
| **Portal scene** (`training.portalScene`) | reaching the training portal | bow taken, black portal, her heart breaks, hearts gathered |
| **World scene** (`worlds[i].scene`) | first start of each world's first level (`scenesSeen`) | 2-3 lines at the start |
| **Boss intro** | walking into a boss arena | name + `preBoss`, his answer, `bossTaunt` (camera cuts between them) |
| **Boss defeat** | last phase cleared | he dissolves; `postBoss` story card |
| **Finale + reveal** | defeating The Mirror at 369 | cage breaks, she floats down and runs to him, `finale` + `reveal` lines, ending screen |

## 7. Systems

### 7.1 Attack bar (card hotbar)
8 slots at the bottom (Grand Fantasia style), keys **1-8**, click/tap, gamepad X/Y/LB/RB/LT/RT = slots 1-6, cooldown sweeps. Default: 1 Strike, 2 Shockwave, 3 Heart Potion (her: Strike, Arcane Arrow, Star Burst, Moon Heal, Potion). **Cards & Gear** panel (I / 🂠 / pause): drag a card onto a slot (or tap card then slot), swap slots, CLEAR. Strike can't be removed. Each character keeps its own hotbar. **J** = Strike, click/tap a mob = lock + attack, **Tab** cycles lock-on.
**Combos** (within 3 s): Strike→Strike→Strike = **Triple Verse** (bonus hit ×1.5); Strike→Strike→any AoE = **Encore** (extra ring ×2). **Beat bonus**: a hit within ~14% of the song's beat does ×1.25 (♪ ON BEAT).

### 7.2 Cards
| Card | Kind | Cooldown | Effect | How to get |
|---|---|---|---|---|
| ⚔️ Strike | attack | weapon | your weapon's hit (ranged weapons shoot) | always |
| 💥 Shockwave | AoE 4.5 m ×1.4 | 6 s | pink rings | start |
| 🔊 Bass Drop | AoE 6.5 m ×2.4 | 12 s | big purple ring | merchant 12 SYN |
| 🎵 Healing Note | heal 1 heart | 18 s | no potion needed | merchant 6 SYN |
| ⏩ Speed Tempo | buff | 20 s | +50% speed 6 s | merchant 8 SYN |
| 💬 Kind Word | heal + shield | 25 s | mends 1 heart, shield 3 s | side-quest reward |
| ⏳ Patience | calm | 30 s | every foe stops still 4 s | side-quest reward |
| 🧪 Heart Potion | item | 1 s | mends 2 hearts, uses a potion | merchant 2 SYN, drops, chests |
| ✴️ Arcane Arrow | magic shot ×2.2 | 4 s | heavy arrow up to 10 m | **her** starter |
| 🌟 Star Burst | AoE 5.5 m ×1.9 | 9 s | star ring | **her** starter |
| 🌕 Moon Heal | heal 2 hearts | 22 s | moonlight | **her** starter |
| Boss loot | — | — | Shield Chorus, Graffiti Burst, Skyline Dive, Golden Hour, Thunder Verse, Relic Echo, Archive Loop, Nebula Nova, Mirror Chorus (one per world boss, see section 2) | first boss win |

### 7.3 Gear (weapon lines, levels, upgrades)
Weapons **Lv 1-10**, +16% damage per level, upgrade cost **level × 3 SYN**. Gear never changes a character's look.
- **LIL SYNN (fighter):** 🎤 Pink Mic (starter, fast) · 🗡️ Melody Blade (15 SYN, reach) · 🔨 Bass Hammer (30 SYN, heavy splash) · 🪄 Star Wand (25 SYN, ranged star).
- **The Girl (mage):** 🏹 Heart Bow (starter, ranged 8.5 m arrows) · 🌙 Moon Staff (15 SYN, bolts burst in a small ring) · 🔮 Star Orb (30 SYN, slow heavy star blasts with splash). Ranged shots also hit a staggered boss.
- **Armor:** Neon Hoodie Lv 1-10 (cost level × 4): +5.5% block chance per level (max 50%), +1 max heart at Lv 4/7/10.

### 7.4 Leveling up / XP
**Adventurer level** (save `xp`): mobs give XP (blob/bat 2, brute 5, scaled by difficulty), chests 8, memories 10, side quests 15. Level n→n+1 needs 30 + 15·n XP. Each level: **+1 SYN** and **+3% damage**; a LEVEL popup plays. Shown as ✦ in the HUD and in the journal. Weapons and armor level separately (7.3).

### 7.5 Backpack / inventory
**Journal → BACKPACK**: broken hearts (bank), SYN, potions, keys held in this area, equipped weapon + owned weapons, cards, cat tokens, memories. Cards & Gear shows weapon, armor, SYN and potions too.

### 7.6 SYN and merchants
Every broken heart goes to your heart bank. The **merchant** (hooded figure with a lantern) stands **in training by the Combat Yard and near the first checkpoint of every level** (or near the start). Tabs: **TRADE** (10 💔 = 1 ◈ SYN, trade one or all), **ITEMS** (Heart Potion 2 SYN; cards: Healing Note 6, Speed Tempo 8, Bass Drop 12), **WEAPONS** (buy / equip / upgrade the current character's line), **ARMOR** (upgrade).

### 7.7 Exploration: chests, obelisks, NPCs, side quests, journal
- **Chests**: in pockets, alcoves, niches, vaults, houses, camps and off the path; SYN / potions / hearts; saved by id.
- **Landmark obelisks** (forks and side pockets): **E** to touch — +3 💔, a carved lesson line, and the level's chests are marked (journal CHESTS).
- **Interactables**: letters, the well, levers, statues, studio keys, books, paintings, fireplaces, speakers (next song).
- **NPC side quests** (`story.json npcs[world]`): a traveler with a gold **!** on levels-in-world **3, 14, 25, 36** of every world (36 quests). Kinds: **find** 3 keepsakes in the level, **hunt** N shadows, **clear a camp**. Reward: 4 + 2·world SYN, a Heart Potion, 15 XP, and the world's first quest also gives a card (Healing Note, Speed Tempo, Kind Word, Bass Drop, Patience…). Saved in `quests`.
- **Journal** (L / 📖 / pause / gamepad D-pad down; the 📖 button is moving from the bottom-left to the top of the screen, HANDOFF (5) J1): **QUESTS** (current objective, side quest, adventurer level), **MEMORIES**, **CHESTS** (this area + total), **BACKPACK**.

### 7.8 Other systems (unchanged, all kept)
Checkpoints + heart shrines (mend every crack once per level) · mini-map (walls, hearts, mobs, chests, merchant, objective) + gold quest arrow · **stars** (all hearts, cat mission, under par 45 s + 5 s/heart) · **cat helper** (fetches mob hearts, hisses at mobs; **after training** (any level but Level 0, both stories) it also picks up loose broken hearts near the player: only within **3.5 m** of LIL SYNN / the Girl, |dy| < 2 m, clear line of sight, one at a time with a 0.4 s gap, never strays past 6 m; same credit/sound/counter as picking it up yourself — Jarred 2026-12-02, `main.js catPickTarget` / `collectHeart`) + **cat missions** (kittens / notes / crowns) → cat tokens → rewards (max hearts, trails, Cat Dash) and the 🐾 cosmetic shop · **daily challenge** · **music**: 65 songs from Drive in random rotation, now-playing bar ◀ ▶, jukebox (one song per world cleared) · Road To Her teasers (pink whale, dragon wing) · touch, gamepad, **graphics presets AUTO / LOW / MEDIUM / HIGH / ULTRA** (🎨 GRAPHICS on the title and pause menus; `?q=low|medium|high|ultra` overrides for one visit).

### 7.9 Camera (`camera.js`, 2026-12-02)
Action-RPG follow camera (Tomb Raider / FF style). **Collision:** a sphere cast (ray against every solid AABB collider grown by the 0.28 m camera radius) from the head pivot toward the wanted spot; the camera snaps in to the hit (minus a margin) instantly and eases back out slowly, so it never sits inside walls, house walls, ruins, rocks or tree trunks. Ignored: void-world rails, opened gates/doors, anything with `noCam`/`trigger`; solid ground is a floor plane (camera ≥ 0.3 m above it). **Occluder fade:** meshes between camera and player that collision can't avoid (fences, decor, canopies) fade to 22 % and come back. **Tracking:** critically-damped springs (frame-rate independent) on pivot, yaw, pitch and distance; look-ahead in the movement direction; auto-recenter behind the movement after ~1 s without manual orbit; aim point just above the head. **Interiors:** a ceiling ray + side rays tighten the distance (≤ 3.6 m) and keep the pitch under the ceiling (meadow house, caves, narrow corridors). **Lock-on / bosses:** swings behind the player facing the target; in a boss fight it pulls back with the gap and aims between player and boss. Cutscenes, boss intro (`cine`) and ending (`win`) shots are unchanged. Settings: **🎥 CAMERA** sensitivity (slow / normal / fast / very fast) and **⇅ INVERT Y** in the pause menu, stored in `localStorage['lsbh_cam']` (outside the save). Debug: `__LSBH.FC.dbg` (hit, dist, interior, boss, occ).

> ⚠️ **Feedback 2026-12-02 (Jarred):** this camera follows **too close** and can end up inside LIL SYNN. Next AI: restore the previous follow distance and add selectable view modes (NORMAL that turns with the character, FIRST PERSON, OVERHEAD). Full spec: HANDOFF (5) item 00.

### 7.10 Store: real-money SYN and items (Jarred, 2026-12-02 11:06 PT) 🟡 storefront + in-game shop LIVE (test-mode checkout), see status below
**Build status (W2, 2026-12-02, cache `20261202s`):**
- **Code:** `game/shop/shop-core.js` (shared: client via `window.LSAuth.client()` in game or its own supabase-js on `/game/shop` with the same storage key `lsbh_auth` = one session; reads `shop_items` (game='classic'), `wallets`, `inventory`; procedural SVG art per item/pack (no image files); buy = `shop-buy` Edge Function with a two-tap CONFIRM; equip = RPC `shop_equip`; packs = `PACK_LINKS` + `?client_reference_id=<user id>`; "All sales final" + `/terms.html#game-store`; fallback "Shop stocking up, check back soon"). `game/shop/index.html` (crawlable storefront: hero + 40% OFF deal, What's hot / On sale / New / Available now, tabs SYN PACKS · ITEMS · MY ITEMS, sign-in dialog, static price list, `?paid=1` thank-you toast). `game/classic/shop.js` (overlay `#lsGameShop`, z 35: above merchant `#shopCard` z 20, below account panel z 40; opens from 🛒 SHOP on the title `#btnShop`, pause `#btnShopP`, merchant `#btnShopM` re-added after every merchant redraw, and the **O** key; Esc / O / CLOSE close it; loaded before main.js so its keys win). `auth.js` adds `LSAuth.client()`. Test: `tests/shop_test.py` (ROOT/PORT/SHOTS env).
- **Checkout:** public players see "Checkout opening soon" (no live Stripe links yet). **Test mode:** open `/game/shop/?shoptest=1` (or the game with `?shoptest=1`; `?shoptest=0` exits) to use W3's Stripe TEST Payment Links (card 4242 4242 4242 4242); a yellow STRIPE TEST MODE bar shows.
- **Server (live project `hmhyfzwxvghagmkqlquh`):** migration `supabase/migrations/20261202130000_shop.sql` APPLIED 2026-12-02 ~13:20 PT (idempotent, matched to the schema the lost bh-shop branch had created): added columns description/icon/hot/sale/is_new/was_price/sale_ends/featured/created_at (shop_items), game/equipped (inventory), game (syn_ledger); kinds + outfit, boost; SELECT grants (catalogue to anon+authenticated, own rows to authenticated; there were none, so nothing was readable before); EXECUTE on `buy_item` / `credit_purchase` service_role only; new `shop_equip` (authenticated, own rows); seeded 20 classic items (sunglasses 5k-12k, accessories 15k-25k, clothing 20k-45k, outfits 100k-150k, boosts 1.5k-8k, special weapons 60k-120k with earnable notes, speed mounts 80k-250k). Verified: anon reads the catalogue, anon gets "permission denied" on wallets and `credit_purchase`.
- **Edge Functions:** `shop-buy` (Verify JWT ON) and `stripe-webhook` (Verify JWT OFF) were already deployed and are unchanged; their sources are now in `supabase/functions/*/index.ts` (copied from the dashboard). `STRIPE_WEBHOOK_SECRET` set 2026-12-02 (value only in Supabase + Hark vault); a bad signature now returns 400.
- **Not done:** an end-to-end test purchase (needs a signed-in test account: pay a test link, check `purchases` / `wallets` / `syn_ledger`, then buy an item); equipped cosmetics/mounts/weapons do nothing in the game yet (items are owned + equipped server-side only, procedural looks/stats still to build); attacking mounts and legendary sets not in the catalogue; live Stripe links; deal end date; whether `shop-buy`'s legacy "Verify JWT" accepts user tokens from the new key system (confirm on the first real buy; if 401, turn it off — the function checks the user itself).

> **Decision change:** Broken Hearts now **gets a real-money store** (earlier docs said "Broken Hearts stays classic: no currency, no store, no admin"; this replaces that). SYN stays the one in-game currency (the merchant's 10 💔 = 1 ◈ SYN trade keeps working).

**Where players shop (Jarred, 2026-12-02 12:05 PT): both in-game and at `/game/shop`.**
- **In-game shop** stays the main place to buy and equip.
- **`/game/shop` web storefront** also sells, and advertises: *What's hot*, *On sale* (e.g. the $100 = 100,000 SYN 40% OFF deal), *New*, and *Available now*. It is a normal page on lilsynn.com, so it is crawlable and linkable from the homepage and socials.
- **One login, one wallet.** `/game/shop` uses the same Supabase Auth as the game (same origin, same session; sign in once and both are signed in). SYN, purchases and items live server-side (`wallets`, `inventory`, `syn_ledger`), so anything bought at `/game/shop` is in the game on next load or on returning to the menu, and vice versa. Signed-out visitors can browse; Buy asks them to sign in.
- **Same backend, no second checkout:** SYN packs use the same Stripe Payment Links (`client_reference_id` = user id) and webhook; items bought with SYN call the same `shop-buy` Edge Function. Stripe returns to `/game/shop?paid=1` or back into the game, depending on where checkout started.
- **Games are separate.** Every shop row has a `game` key: `classic` (Broken Hearts) now. Road To Her (`/game2/`) is built by another team and gets **no items yet**; when it does, it uses its own `game` key, its items never appear in Broken Hearts and the reverse. **Open (Jarred to decide):** is SYN one wallet shared across games, or separate per game? Until decided, all SYN is Broken Hearts SYN.
- Storefront content (hot / sale / new flags, sale end dates, featured order) comes from `shop_items` columns, so a sale is a database change, not a code push.

**What players can buy**
- **SYN** (the game's currency) in packs.
- **Mounts** that move faster than running; some mounts also **attack** (e.g. a charge, a stomp or a ranged blast) as their own hotbar card while mounted.
- **Items** (potions, keys, boosts), **weapons**, **accessories**, **clothing**, **different sunglasses**, and more.
- Most items can be bought **with SYN** (earned or bought); SYN packs are the only thing bought directly with real money (simplest to run, one checkout flow). *Hark's proposal; confirm.*

**Price tiers (USD):** $5, $10, $20, $30, $50, $60, $100, $150, $200, $250, $300, $325, $400, $450, $500, $700. SYN per tier (Jarred, 2026-12-02 11:13 PT: "the $100 package is currently 40% off and gets you 100k SYN - the price for items ... like mounts ... must be worth a lot so it gives player incentive to buy"). Regular rate **500 SYN per $1** plus a bonus that grows with the pack. **Launch deal: the $100 pack gives 100,000 SYN instead of its regular 60,000** (= 40% off per SYN: 100,000 SYN at the regular rate costs about $167). Store shows a "40% OFF" badge on it. ⚠️ The "40% off" claim must stay truthful: the regular 60,000 must be what the pack really sells for when the deal ends, and the deal needs a real end date (Jarred to set) — no permanent "sale" (consumer-protection rules on fake discounts, and app-store rules if it ever ships there).

| Price | Bonus | **SYN credited** | SYN per $ |
|---|---|---|---|
| $5 | +0% | **2,500** | 500 |
| $10 | +2% | **5,100** | 510 |
| $20 | +5% | **10,500** | 525 |
| $30 | +8% | **16,000** | 533 |
| $50 | +12% | **28,000** | 560 |
| $60 | +15% | **34,500** | 575 |
| $100 | +20% | **60,000** (sale: **100,000** while 40% off) | 600 |
| $150 | +24% | **93,000** | 620 |
| $200 | +27% | **127,000** | 635 |
| $250 | +30% | **162,500** | 650 |
| $300 | +33% | **199,500** | 665 |
| $325 | +35% | **219,500** | 675 |
| $400 | +38% | **276,000** | 690 |
| $450 | +42% | **319,500** | 710 |
| $500 | +45% | **362,500** | 725 |
| $700 | +50% | **525,000** | 750 |

**Store SYN prices (premium scale, so packs feel worth buying):** sunglasses / small accessories 5,000-25,000 SYN; clothing pieces 15,000-50,000; full outfits 60,000-150,000; items/boosts 1,000-10,000; special weapons 40,000-150,000; speed mounts 80,000-250,000; mounts that attack 250,000-750,000; legendary sets 1,000,000+. So the $100 deal (100,000 SYN) buys one speed mount or a full outfit; an attacking mount takes roughly $300-$700 of SYN. **Not pay to win:** the existing earned economy (10 💔 = 1 SYN, chests, boss loot, weapons 15-30 SYN) stays as is for the core game, and every combat-relevant store item (attacking mounts, special weapons) must also be **earnable in play** some other way (rare boss drop, world completion, achievements) — money is the fast route, play is the slow one. Cosmetics can be store-only.

**All sales final** (shown at checkout and in the Terms).

**Store terms (published 2026-12-02 in `/terms.html#game-store`; show this text in the in-game 🛒 STORE before checkout):**
> **All sales are final. There are no refunds** on SYN purchases or on items bought with SYN, except where the law requires otherwise. SYN and in-game items are a limited, non-transferable license to use them inside the game; they have no cash value, can't be exchanged for money, and can't be sold or moved to another account. Under 18: a parent or guardian's permission is needed. Purchase didn't arrive? Email contact@lilsynn.com with your account email and receipt. Full terms: lilsynn.com/terms#game-store.

**Fairness:** "not pay to win, but can be" (Jarred). Everything that helps in fights (weapons, mounts that attack) must also be **earnable in play**; money is a shortcut, never the only way. Story, levels, bosses and the true clear (`lilsynn.classicCleared`) never require a purchase. *Hark's proposal:* purchases made with real-money SYN don't block the Road To Her classic-clear reward (only cheat codes do).

**Cosmetics vs the locked looks — DECIDED (Jarred, 2026-12-02 11:10 PT):** clothing, sunglasses, accessories and other cosmetics a player has **bought or unlocked** and equipped **show everywhere, cutscenes included**. The canon 1.0 look (README/rule 0.1) stays the **default look**: what every character wears with nothing equipped, what new saves start with, and what an "Unequip all / Canon look" button restores. Rule 0.1 now reads: *gear and levels change stats only; only equipped cosmetics change the look.* Cosmetics are built procedurally like everything else (no model files).

**Shop item stats (Jarred, 2026-12-02 11:14 PT: "stats on items player gets in shop (not from merchant) must be good enough for player to want to buy it"):**
- The **store (🛒, SYN from packs)** is a separate, premium catalogue from the in-game **merchant** (hearts → SYN, potions, starter weapons/upgrades). Store gear must be **clearly better** than merchant gear at the same point in the game:
  - **Weapons:** base damage about **1.5-2× the best merchant weapon at Lv1**, upgrade cap **Lv15** (merchant cap Lv10), plus **one unique effect** each (e.g. lifesteal hearts, chain lightning, beat-synced crits, knockback, burn/freeze), and their own attack animation/FX.
  - **Armor/clothing with stats:** higher block chance cap (up to 65% vs merchant 50%), extra max hearts earlier, and a set bonus for wearing a full outfit (e.g. +10% damage or faster dash cooldown).
  - **Accessories / sunglasses:** small passive stats (+crit, +SYN from hearts, +pickup radius, faster card cooldowns) on top of the look.
  - **Mounts:** 1.4-2.2× running speed by tier; attacking mounts add a mount-only hotbar attack (charge, stomp, ranged blast) that is stronger than any merchant card.
  - **Items/boosts:** stronger than merchant potions (full heal + shield, 2× hearts for 10 min, revive token).
- **Balance guard:** bosses and levels stay beatable with merchant gear only (tests and the true clear assume no purchases). Every **combat** store item has an **earnable version** in play (rare boss drop / world completion / achievement) at the same stats but slower to get; store-only items may be cosmetic or convenience. Show stats side by side with the player's current gear in the store ("+48% dmg vs your Bass Hammer") so the upgrade is obvious.

**How payments work (recommended: Stripe + Supabase together)**
- **Supabase cannot take payments by itself**; it is the database and accounts. **Stripe** takes the money. Use both:
  1. Player must be **signed in** (existing `auth.js`, Supabase) to buy; purchases attach to their account, so they follow them across devices.
  2. The store calls a **Supabase Edge Function `create-checkout`** with the pack id → it creates a **Stripe Checkout Session** (price ids live server-side) and returns the URL → the player pays on Stripe's hosted page (cards, Apple Pay, Google Pay; no card data ever touches our code).
  3. Stripe calls a **webhook** → Supabase Edge Function **`stripe-webhook`** verifies the Stripe signature, then credits SYN (or grants the item) to the player **server-side only**. The game client can never add SYN or paid items itself.
  4. Every purchase and credit goes in a **`ledger`** table (user, pack, amount, Stripe session id, time) and an **`entitlements`** / `inventory` table for owned items; the save's `syn` balance becomes server-owned for signed-in players (local play keeps earned SYN as today).
  5. Secrets (Stripe secret key, webhook secret, Supabase service key) live **only** in Supabase Edge Function secrets. Only the publishable keys ever appear in client code.
- **Alternatives considered:** Stripe Payment Links (no server code, but crediting still needs the webhook, so no real saving); Paddle / Lemon Squeezy as merchant of record (they handle sales tax/VAT for a higher fee; worth it if selling a lot outside the US). Recommendation: **Stripe Checkout + Supabase Edge Functions**; turn on **Stripe Tax** if needed.
- **Admin:** reuse the Road To Her `/game/admin` plan (`game/README.md`): one-time-code sign-in for contact@lilsynn.com, look up players, grant SYN/items for "didn't receive my SYN" tickets, every change logged in the `ledger`.

**Needs before building**
1. A **Stripe account** for LIL SYNN / SYNTIENT RECORDS (business details, bank for payouts). Jarred creates it or tells Hark to.
2. SYN per price tier, the first item catalogue (mounts, weapons, accessories, clothing, sunglasses) with SYN prices, and the answer on the look conflict above.
3. ✅ Terms of Service + refund policy update: virtual currency, no cash value, all sales final, age (under-18 purchases need a parent) — done 2026-12-02 (`/terms.html#game-store`); the in-game store must show the store-terms text above before checkout.
4. Supabase on a **paid plan** before launch (free projects pause after a week idle; a paused project would block purchases).
5. Mount system (riding, speed, mount attacks) built in the game first; then the store UI (title + pause → 🛒 STORE).

**Multiplayer:** none (single player). A community **/game/forum** may be built later (would reuse the same Supabase accounts).

## 8. Menus
**Look (G2, 2026-12-02): sleek dark neon matching lilsynn.com** (`game.css` "G2" block at the end; replaces the gold/serif fantasy skin). Layered dark glass panels (blur + a magenta→violet→cyan neon top edge), the site's tokens (`--pink #ff008f`, `--hot #ff4fd8`, violet `#9a4dff`, cyan `#29e0ff`) and fonts (**Orbitron** display, **Rajdhani** UI; self-hosted in `assets/fonts/`, SIL OFL), magenta-gradient primary buttons with a sheen, glass secondary buttons, hover glow, press scale, a cyan focus ring for keyboard/gamepad (`ui.js` sets `body.navkeys` on arrows/Enter/Esc/D-pad and clears it on pointer), panels slide/fade in, an animated galaxy (drifting nebula + star field) behind the title logo, ≥40-44 px touch targets, safe-area padding on every card. Panels built in JS (`rpg.js` cards & gear / merchant `#shopCard` / jukebox, `explore.js` journal, `cutscene.js` captions, `auth.js` account) are re-skinned from `game.css` with `#stage`-scoped selectors, so their markup and ids are untouched. Touch buttons share `.tbtn` (JUMP cyan, others magenta; new touch buttons get the look automatically). `prefers-reduced-motion` turns the animations off.
**Screens:** **Title** (PLAY full width, then WORLD MAP · DAILY CHALLENGE · ✦ CODES · 👤 SIGN IN · ACCOUNT · 🎨 GRAPHICS in a two-column grid; extra buttons slot in), **character select**, **world map** (nine world nodes on a winding road, progress x/41, 👑 when the boss is beaten, then that world's level grid), **level card**, **pause** (RESUME, JOURNAL, WORLD MAP, RESTART AREA, CODES, ACCOUNT, GRAPHICS, CAMERA, INVERT Y, MUTE, JUKEBOX, CARDS & GEAR, MAIN MENU, track ◀ ▶), **cards & gear**, **merchant**, **journal**, **codes**, **account**, **you faded / level complete / story / end** cards. HUD: glass top buttons (📖 journal first, II pause cyan), hearts counter pill, level tag pill, glass now-playing bar, neon boss bar with sheen, glass hotbar, cyan-ringed minimap, glass training box and cutscene caption box. Keyboard: arrows move focus, Enter/Space choose, Esc back. Gamepad: D-pad move, A choose, B back. Touch: big buttons. **SIGN IN / ACCOUNT** opens the account panel (`auth.js`, `window.LSAuth.open()`): sign in, create account, email me a sign-in link, sync now, sign out, sync status. **🎨 GRAPHICS** cycles the quality preset (reloads from the title; from pause it applies next load). Before/after screenshots of every screen: `/workspace/work/shots/w4_before_*.png`, `w4_after_*.png` (m = 390×844, d = 1280×720).

## 9. Codes
CODES on the main menu and pause (also CTRL / ✦ on the title). Case- and space-insensitive; saved in `cheats`. A code never deletes progress.

| Code | Effect |
|---|---|
| `ROSIE` | Unlocks all 369 levels and every cat-token reward |
| `YELLOW DRESS` / `YELLOWDRESS` | **Play as Her**: unlocks the Girl in the Yellow Dress (character select on PLAY) |
| `SHADOW MAN` | Doubles max hearts |
| `CELLO` | Pink Cello: C / ♫ shatters wisps within 9 m, 10-min cooldown |
| `LIL SYNN` | Blade dash: breaks wisps from further away |
| `GOD MODE` / `INFINITE HEARTS` | Toggles invincibility / last half-heart never breaks |
| `BOSS MASTER` | All boss levels open for replay |
| `LOST KITTENS` | The cat points to cat-mission items first |
| `PURPLE RAIN` · `CAT DAD` · `MEOW` · `PINK` · `JARRED` | Purple dash trail · cat crown · giant cat · Lost Microphone flag · costume flag (Road To Her) |
| `PINK MAGIC`, `SONIC BOOM`, `CROWN`, `BLACK CAT`, `GALAXY`, `WINGS`, `UNDERWATER`, `FAST LANE`, `MUSIC BOX`, `PINK STORM`, `369`, `GOLDEN TICKET`, `STAGE LIGHTS`, `ACOUSTIC`, `SHADOW HUNTER`, `HEADLINER`, `ENCORE`, `SYNTIENT`, `LIL LEGEND` | "This one unlocks in the full game: Road To Her." |

**Road To Her handoff:** a real win over the level-369 boss writes `localStorage['lilsynn.classicCleared'] = {"cleared":true,"at":ISO,"tokens":n}`; blocked by ROSIE/BOSS MASTER ever used, any active gameplay cheat (GOD MODE, INFINITE HEARTS, SHADOW MAN, CELLO, LIL SYNN) or `?dev=1` / `?level=`. Playing as the Girl is allowed.

## 10. Controls
| Action | Desktop | Touch | Gamepad |
|---|---|---|---|
| Move | WASD / arrows, or click the ground (double-click / hold = run) | left thumbstick or tap the ground | left stick |
| Camera | drag, wheel zoom (sensitivity + invert Y in pause → 🎥 CAMERA / ⇅ INVERT Y) | drag on the right | right stick, R3 cycles zoom |
| Interact (chests, NPCs, levers, statues, merchant) | **E** / click the yellow prompt | tap the prompt | D-pad left/right |
| Hotbar | 1-8, J = Strike, click a mob | tap slots / a mob | X Y LB RB LT RT |
| Lock-on | Tab | tap a mob | D-pad up |
| Cards & Gear / Journal | I / L | 🂠 / 📖 | Back / D-pad down |
| Walk (default, 3.8 m/s) | WASD / arrows (sticks keep their magnitude) | thumbstick | left stick |
| **Run** (7.2 m/s, J3 ✅) | **hold Shift** | **RUN** toggle button | **L3** click (runs until the stick is released) |
| Dash · Jump (optional) | **X** or a quick Shift tap (< 0.2 s) · Space | DASH · JUMP | B · A |
| **Headbutt / her shove** (unarmed melee, J4 ✅) | **Q** | 🤕 button | **D-pad right** (interacts instead when a prompt is up) |
| Pause | Esc / P / II | II | Start |
| Music next/back, mute, fullscreen | N ] . / B [ , · M · F | pause menu | — |
| Cutscenes | Space/Enter/click advance, Esc skip | tap, SKIP | A |

> **Movement (J2/J3, re-landed 2026-12-02 after the red-screen fix):** walk 3.8 m/s by default with eased accel (7.5) / decel (10), turn rate capped (11 rad/s) and eased; leg cadence follows ground speed (no foot sliding). Run 7.2 m/s on hold Shift / RUN toggle / L3. Click-to-move walks; double-click / held click runs. Strike with a ranged weapon and a foe point-blank (< 1.2 m), or with no usable weapon, headbutts instead (J4).
> **Red-screen guard (2026-12-02):** Jarred saw a solid red screen on a phone in Level 0 with the first J2-J4 build (rolled back). Fixes now in: `main.js` SanitizeShader pass right after the scene render (NaN/Inf → 0, HDR clamped to 64 before bloom, so one bad half-float pixel can't be blurred over the whole frame), `sanePlayer()` (non-finite velocity/position/facing reset; velocity capped 60 m/s), `characters.js animateHumanoid` clamps speed/dt/phase, mob knock-back guarded, and `camera.js` never parks the camera inside a flight of stairs (house stairs are visual-only boxes with no colliders; the red-carpet steps filled the screen when the camera sat inside them).

## 11. Saves
`localStorage['lsbh_save_v1']` (old saves load; every new field has a default): `unlocked, last, levels, tokens, rewards, training, cheats, character, girlUnlocked, girlTrained, introSeen, girlIntroSeen, syn, bank, weapons, weapon, alt{lil,girl}, armor, potions, cards, hotbar, chests, xp, quests, memories, memoryText, scenesSeen, daily, cosmetics`. **Cloud saves (built 2026-12-02):** `auth.js` signs in with Supabase and installs a `setCloudAdapter({pull, push})` adapter on table `public.saves` (`game='classic'`, `version 1`, `data` = the whole save, `updated_at`). Local-first: localStorage is always written first; pushes are debounced 1.5 s; on sign-in `syncFromCloud` keeps the save that is **further along** (`progressScore`: unlocked → levels done → XP → training), then the newer `updatedAt`; the losing copy is kept in `localStorage['lsbh_save_v1_backup']`. Auth session in `localStorage['lsbh_auth*']`; preset in `lsbh_quality`.

## 12. Tests (`tests/`)
`node --import ./register.mjs levelcheck.mjs` (all levels, no platforms, connectivity) · `python3 camera_test.py` (camera never inside collision while walking along a level-2 wall at 30/60/144 fps and through every floor of the meadow house; player never occluded; settings) · `python3 smoke.py` (boot → PLAY → intro → training → level 1 → pause → main menu, zero page errors) · `python3 train_test.py` and `GIRL=1 python3 train_test.py` (every training lesson to Training Complete, both characters) · `python3 boss_test.py` (bosses at 41/123/369 run their phases) · `python3 auth_test.py` (account panel online against the real Supabase project + offline with the network blocked) · `python3 gfx_test.py` (boots every graphics preset into level 2, zero errors). Python tests need `pip install playwright && python3 -m playwright install chromium` and serve the repo root on a local port. Run python tests one at a time (each serves its own port; ~1-2 min each). In a sandbox behind an HTTPS proxy, `auth_test.py` reads `HTTPS_PROXY` for its online pass. Last run (2026-12-02, cache `20261202m`): gfx_test + smoke pass, all `node --check` clean (other suites last run at `20261202h`/`i`, all pass), levelcheck 0 failures, zero page errors.

---

## HANDOFF FOR THE NEXT AI

You are picking up **LIL SYNN: Broken Hearts**, a browser 3D adventure by Jarred Gainer (artist LIL SYNN). Read this section, then HANDBOOK.md, then the code. Work on branch `bh-overhaul-2026-12` (it may be merged to `main` at any time, so keep every pushed commit playable). Commit identity: `LILSYNNOFFICIAL <LILSYNNOFFICIAL@users.noreply.github.com>`.

### (1) Done in the 2026-12 overhaul (item by item, with files)
1. **No platforms anywhere** — `world.js`: new walkable chunk set (meadow, trail, ruins, bridge, cave, fork hub, plaza/town with an enterable house, camp, plates, levers, statues, keydoor, wisp arena, grove, pools, hall, approach hub, rest + side pocket); removed steps/zigzag/tower/bars/movers/run/slide/ledges/switch-platform chunks and the void stepping islands; void worlds get solid floors + rails (`api.sideWalls`, `api.edgeRail`, `api.railVisual`); new api pieces `ground, plate, lever, statue, obelisk, camp, npcSpot`; Level 1 rewritten as an explorable park; `tests/levelcheck.mjs` proves all 369 levels are walkable and contain no platforms. Hazard messages in `decor.js` updated.
2. **Training without platforming** — `world.js training()` (garden fence + arbor chest, mailbox letter, old well, Wanderer spot, plate+lever puzzle gate, footbridge), `main.js TR` (22 exploration → combat lessons), `story.json training.lessons` + `girlMode.lessonOverrides`; lessons in shop/journal panels advance while the panel is open.
3. **Opening cutscene rewrite** — `main.js playIntro` (beat-staged: `stage[beat]`, `ACT` poses, `walkPath`, `turnTo`), `story.json introScene` / `girlMode.introScene` (each line has a `beat`), new poses in `characters.js animateHumanoid` (talk, sad, cry, angry, point, reach, look, cast), house floor cut-away follows the cutscene camera. Ending unchanged.
4. **Playable girl mode** — `main.js` (`lilRig/girlRig`, `lil` = player, `girl` = partner, `setCharacter`, `partnerToken`, `tokenProp`, character select, girl intro/training/skip), `rpg.js` (`WEAPONS` lines `lil|girl`: Heart Bow, Moon Staff, Star Orb; cards Arcane Arrow, Star Burst, Moon Heal; `switchCharacter` keeps a weapon + hotbar per character; ranged strike generalised), unlock **only** via the YELLOW DRESS / YELLOWDRESS code (Jarred, 2026-12-02; the 10-chests idea was dropped).
5. **Menus** — `index.html` (title, character select, world map, pause grid, account buttons, skip training), `game.css` overhaul block, new `ui.js` (keyboard/gamepad/touch navigation), world map in `main.js drawSelect`, `openAccount()` → `window.LSAuth?.open()`.
6. **Exploration depth** — new `explore.js` (NPC travelers + 36 side quests, world memories, obelisks, journal with QUESTS / MEMORIES / CHESTS / BACKPACK), `story.json npcs, memories, wanderer, training.letter`; `rpg.js` adventurer **XP / levels**, new cards Kind Word + Patience, camps spawn mob packs (`L.camps`, `campCleared`), mobs/merchant/shrines on void worlds too.
7. **Bosses without jumps** — `boss.js`: fan wedge telegraph, rings with walk-through gaps, sweeping beam with a safe eye, dash passes through blades/rings/beam, weapon/AoE/ranged hits break minions and hit a staggered boss; new hints.
8. **Docs/tests** — this README, HANDBOOK.md, `tests/` (levelcheck, smoke, training ×2 characters, bosses).
9. **Cloud saves + sign in (step A, done 2026-12-02)** — new `auth.js` (`window.LSAuth = {open, close, status, user}`; email + password sign in / sign up with "check your email" for confirmation, email magic link, sign out, sync now + status line; `emailRedirectTo https://lilsynn.com/game/classic/`), supabase-js v2 via the import map (`@supabase/supabase-js` → `https://esm.sh/@supabase/supabase-js@2`), loaded **lazily** (only when the panel opens or a session/link exists) so the game boots and plays with no network. `progress.js`: `progressScore`, `pickSave`, merge by progress then `updatedAt`, backup of the losing save. `main.js`: dynamic `import('./auth.js')` + `initAuth({SAVE, getSave, setSave, toast})`. Uses only the public publishable key. `tests/auth_test.py`.
10. **Graphics pass (step B, partial)** — new `quality.js` (presets auto/low/medium/high/ultra, auto-detect: phones → low, or medium on ≥6 GB / ≥8 cores; desktop → high; fields `low, shadows, shadowSize, reflections, pixelRatio, bloom, bloomScale, msaa, aa, grade, ao`), 🎨 GRAPHICS button on title + pause (`index.html btnGfx/btnGfxP`); `main.js` post chain RenderPass → **GTAO** (ultra) → bloom → **colour grade + vignette** (custom ShaderPass, medium+) → OutputPass (ACES + sRGB) → **FXAA** (low/medium) or **SMAA** (ultra); per-preset shadow map size 512-4096 with soft radius + normalBias; **stable shadows** (shadow camera follows the player, snapped to texels in light space: `snapShadow`); new `fx.js` (`FX.time`, `waterize(mat)`: animated world-space ripple normals + emissive shimmer on every liquid hazard: streams, pools, lava, data streams, the training stream). Vendored r160 addons: `postprocessing/SMAAPass.js, GTAOPass.js`, `shaders/FXAAShader.js, SMAAShader.js, VignetteShader.js, GTAOShader.js, PoissonDenoiseShader.js`, `math/SimplexNoise.js`. `tests/gfx_test.py`. Already present before: ACES tone mapping, sRGB output, PMREM IBL from the procedural sky, bloom, per-world fog, adaptive quality (`adapt()`).
11. **Follow camera (2026-12-02, branch `bh-camera-fix`)** — new `camera.js` (collision sphere cast, fast-in/slow-out, occluder fade, springs, look-ahead, recenter, interiors, lock-on / boss framing), `main.js` wiring + 🎥 CAMERA / ⇅ INVERT Y pause buttons, `tests/camera_test.py`. See section 7.9.
12. **Ambient particles (2026-12-02, branch `bh-gfx-particles`)** — new `particles.js` (`makeMotes`): one `THREE.Points` per level, procedural canvas sprite, additive, all drift + wrap in the vertex shader (box follows the player, edge fade), per realm: fireflies (Home Meadow + training), embers (Sunset City, Underground Relics, Graffiti Alley), petals (Sunrise Rooftops), dust/sparks (other realms); count low 0 / medium 110 / high 240 / ultra 420; created + disposed in `main.js loadLevel`, `__LSBH.motes`; `gfx_test.py` checks the counts.
13. **Character rim light (2026-12-02)** — `fx.js rimify(root, color, strength)`: view-space fresnel added to emissive via `onBeforeCompile` on every opaque MeshStandardMaterial of LIL SYNN (pink 0.32), the Girl (warm 0.22) and Shadow Man / the boss rig (purple 0.55); medium+ only (`main.js` after the rigs are made); looks unchanged; `gfx_test.py` checks it.
14. Cache tag now **`20261202m`**.

### (2) What we learned (rules)
- **Platforms to a minimum (Jarred, 2026-12-02; was "no platforms, ever").** Run, jump and climb exist, but never a level built on jumping between platforms. Broken Hearts is explorative: *Final Fantasy × Grand Fantasia × Tomb Raider*. Every level is continuous walkable ground; puzzles, NPCs, chests, camps and secrets replace jumping. Jump and climb may open routes and shortcuts but must never be required to pass a level. Run `tests/levelcheck.mjs` after touching `world.js` — it must report 0 failures.
- **Cache tag rule:** every changed file ships with a bumped `?v=YYYYMMDDx` everywhere (imports between modules, `index.html`, the `story.json` fetch). Cloudflare caches JS/CSS for hours; a missed bump ships new HTML with old code.
- **Locked looks (canon 1.0, Jarred 2026-12-02):** LIL SYNN (black hoodie, hood up, thin black cloth over the whole face, eyes never shown except girl mode before she returns his glasses (blue eyes), pink aviator sunglasses reflecting stars/nebulas/supernovas, black leather gloves, dark blue jeans with silver chain, black combat boots, golden cross necklace; crown necklace only near the end), the Girl (flowy long yellow dress, brown hair, hazel eyes, pink flats, small silver heart locket; yellow bow only while the story gives it), the cat (black Maine Coon, black hoodie on his head, the same pink galaxy aviators, purple eyes), Shadow Man (shadow body, long razor-sharp teeth, red eyes, fedora with a long neon feather, giant fountain pen, LYRICS book shield, Gothic boots, elegant long coat ending in a triangle tail). Gear, magic, levels and poses change stats and effects only, never the look.
- **Framework decision:** plain three.js ES modules served as static files with the existing **import map** (self-hosted r160 in `vendor/three/`). Per threejsresources.com/frameworks, the Vite + plain three.js route is the one "best for demos and games" (no SSR); we keep that plain-three.js architecture **without a required build step** (Vite may be used locally for dev only, never required to deploy).
- Procedural only (no model files); free assets only; never break old saves; keep `window.__LSBH` (tests use it); test before pushing.

### (3) Reference document
A three.js **r187** study guide named **THREEJS.txt**, in the root of Jarred's Google Drive (the synovamedia@gmail.com account). Use Part B ("Start making a Game"), Part D (frameworks) and its rendering / post-processing / performance sections when planning engine work. (The game itself stays on self-hosted r160; vendor any addon from the r160 tag so versions match.)

### (4) Backend status (cloud saves)
- Supabase project **lilsynn-games** · URL `https://hmhyfzwxvghagmkqlquh.supabase.co` · publishable key `sb_publishable_QUNafxqIsSYO6WwcHbKWAw_WV0R2HGv` (public, safe in client code).
- Table **`public.saves`**: `user_id uuid default auth.uid()`, `game` (`'classic'` | `'roadtoher'`), `version int`, `data jsonb`, `updated_at`; primary key `(user_id, game)`; RLS own-row policies (select/insert/update/delete where `user_id = auth.uid()`); exposed to the Data API and granted to `authenticated`.
- Auth: **email** sign-in on, with confirm email; Site URL `https://lilsynn.com` + redirect URLs set.
- **Cloud-save client: DONE** (`auth.js`, see (1) item 9). Verified 2026-12-02 against the live project: the publishable key is accepted by supabase-js (auth + REST), a wrong password returns "Email or password is wrong", offline shows "saved on this device". Not yet verified end-to-end with a real confirmed account across two browsers (needs a real inbox).
- **Email (done 2026-12-02):** Supabase auth mail goes through Brevo custom SMTP from "LIL SYNN Games" <game@lilsynn.com>, rate limit 100/hour; replies to game@ and contact@ forward to Jarred's inbox.
- **Not done:** Google OAuth (add a "Continue with Google" button in `auth.js` with `signInWithOAuth({provider:'google'})` once the client is configured), and a conflict prompt when both sides changed (today: further progress wins, loser kept as backup).
- **Never put a service_role key (or any secret) in the repo.**

### (4b) LIVE STATUS — 2026-12-02 12:15 PT (who is doing what)
**On main now:** README 7.10 store spec (tiers, gear rules, /game/shop + in-game shop, shared login/wallet, per-game `game` key), Terms "all sales final" (`terms.html#game-store`, `afa9ad8`), homepage animated LIL SYNN GAMES badge in header linking `/game` (`e2841b3`). Main green at cache tag `20261202m` (levelcheck 370 levels 0 failures, smoke zero page errors, old-save test pass).
**In progress (branches, merge to main when tests pass):**
- ✅ **G characters on main (W5, cache `20261202s`)**: all four rigs rebuilt to canon 1.0 in `characters.js` (procedural, no model files; see HANDBOOK 3). LOW builds lighter shells; MEDIUM adds canvas normal maps; HIGH/ULTRA add `MeshPhysicalMaterial` sheen/clearcoat. No GLB probes any more (zero console 404s). Viewer: `tests/charview.html`. ✅ **G world part 1 (W5, cache `20261202s`)**: new `textures.js` (canvas normal/roughness maps for wood, stone, carpet, plaster, brick, grass) adds relief to the house planks, floors, foundation stone and carpets; **height fog** (fog chunk patch: thick near the ground, ~45% by 12 m up); **instanced wind grass** (one draw call per patch, wind in the vertex shader) on the training lawn/meadow and on solid-ground meadow chunks (replaces the cone tufts); procedural skies get a soft horizon glow and a deeper zenith. All of it MEDIUM+ only; LOW is unchanged. Not done yet: light shafts, water, cutscene DOF, hit/heart FX polish, PMREM sky IBL.
- `bh-graphics2` — per-world looks for the nine worlds, boss arenas, ability/pickup/portal VFX, post-processing.
- ✅ J2-J4 re-landed on main 2026-12-02 (worker W1) with the red-screen guard (sanitize pass before bloom, player/animation NaN guards, camera kept out of stairs) + cat helper picks up hearts within 3.5 m after training. Open: girl shove vs hair flip, Q vs G, 3.8 m/s walk OK?
- ✅ `/game/` landing page DONE (`533e374`): LIL SYNN GAMES hero (existing PLAY button kept), story tabs BROKEN HEARTS (default; plot, features, store coming soon) / ROAD TO HER (W3 2026-12-02: now a COMING SOON panel only, no story text, chapter rail removed), deep links `#broken-hearts` / `#road-to-her`; 🛒 Shop and store link go to `/game/shop/`.
**Store (W2, on main, cache `20261202s`):** `/game/shop/` storefront + in-game 🛒 overlay (title, pause, merchant, O key) + shop-core; migration applied to the live project (grants, new columns, `shop_equip`, 20 seeded items); `STRIPE_WEBHOOK_SECRET` set; checkout shows "opening soon" publicly, W3's Stripe TEST links via `?shoptest=1`. Next: one end-to-end test purchase with a test account; in-game effects of equipped items. Details: 7.10 build status.
- ✅ **G2 menus + UI look (Worker 4) on main, cache `20261202p`:** dark neon glass UI matching lilsynn.com on every screen (title, character select, world map, level card, pause, codes, account, cards & gear, merchant, journal, HUD, hotbar, boss bar, training box, cutscene captions, touch buttons, loading, faded/complete/story cards); Orbitron + Rajdhani self-hosted; keyboard/gamepad focus ring. All ids unchanged; smoke + train_test + levelcheck green, zero page errors. The held fantasy-gold G2 commit `86254d8` was not used.
**Open decisions (Jarred):** $100 40%-off deal end date; build Stripe products in test mode first; girl-mode headbutt (shove vs hair flip); RUN vs dash key and melee key (Q or G); camera spec (HANDOFF 00); shared SYN across games or per game; keep "except where the law requires otherwise" in the no-refunds line.

### (5) WHAT COMES NEXT (in order, with acceptance criteria)
> **ORDER SET BY JARRED (2026-12-02 11:02 PT):** do the **GRAPHICS UPDATE first** (item G below, which folds in items 01-03 and the step-B leftovers in item 0), then the gameplay feedback items J1-J4, then the rest of this list. Broken Hearts uses **no 3D model files**: every character is built in code to its canon spec (1.0). The triverse GLB models are for **Road To Her** (`/game2/`) only; do not load them here (`tryGLB` stays unused).

G. **[CHARACTERS DONE 2026-12-02, W5, cache `20261202s`: items 01, 02 (Hark's read of the renders; the Drive reference PNGs were not compared side by side) and the look half of 03 are in `characters.js`. World half: see (4b).]** **GRAPHICS UPDATE: push three.js much harder (Jarred, 2026-12-02 11:02 PT) — DO THIS FIRST.** Jarred: "three.js needs to be pushed harder." Every character has a specification (1.0 canon + item 02 reference renders) and the procedural rigs must be rebuilt to match it, built in code, no model files.
   - **Characters (biggest visible win):** do items 01 (LIL SYNN head), 02 (look pass vs. reference renders) and the look half of 03 (pink star/nebula aviators, black cloth face, leather gloves, jeans + silver chain, combat boots, golden cross; the Girl's flowy yellow high-low dress, brown hair, hazel eyes, pink flats, silver locket; the cat as a black Maine Coon in a hoodie with the pink aviators and purple eyes; Shadow Man with red eyes, razor teeth, fedora + neon feather, giant fountain pen, LYRICS book, Gothic boots, tailcoat). Organic shells (lathe / merged + smoothed geometry), procedural fabric/leather/denim/metal maps, `MeshPhysicalMaterial` sheen/clearcoat where it sells the material, secondary motion on hood, dress, hair and chain. Locked looks never change.
   - **World:** the step-B leftovers in item 0: procedural PBR texture set (`textures.js`), height fog + light shafts, instanced wind grass, better skies, water, cutscene DOF, hit/heart FX.
   - *Accept:* before/after screenshots (characters front/side/back and in the intro; training house + garden; levels 2, 41, 200, 369) clearly better; LOW preset still ≥30 fps on a mid phone; zero console errors; all tests green; cache tag bumped; this README + HANDBOOK sections 3, 11 and 13 updated.

G2. **[DONE 2026-12-02 (Worker 4), cache `20261202p`: sleek dark neon matching lilsynn.com, see section 8; Jarred may still redirect the style]** **MENUS + UI LOOK OVERHAUL — part of the graphics update (Jarred, 2026-12-02 11:11 PT: "the menus need to look way better too - everything does for the classic game").** Title screen, main menu, pause, settings, codes, level select, merchant/shop, card panel, journal, hotbar, HUD (hearts, SYN, boss bar), dialogue boxes, level cards, loading and game-over screens: one consistent premium neon-pop style matching the new world graphics (layered glass panels, depth and glow, animated backgrounds, smooth transitions, crisp type, hover/press feedback, gamepad focus states). Must keep every button id/function the tests and `window.__LSBH` use, stay readable on phone and desktop, and keep title → play → pause → main menu working. *Accept:* before/after screenshots of every screen, 0 page errors.

S. **STORE (real money) — after G and J1-J4, unless Jarred moves it up.** Full spec: section 7.10 (Stripe Checkout + Supabase Edge Functions + webhook crediting, price tiers $5-$700, SYN/mounts/items/weapons/accessories/clothing/sunglasses, not pay-to-win, look-conflict question, needs list). *Accept:* a test-mode purchase credits SYN server-side to the signed-in player and shows in the ledger; the client can't grant itself SYN; offline play unaffected.

J1. **[DONE 2026-12-02, cache `20261202n`: `#btnJournal` is inserted first in `#hud .topBtns` (top-right HUD row, 44 px)]** **JOURNAL BUTTON MOVES UP TOP (Jarred, 2026-12-02 11:02 PT).** The 📖 journal button (`#btnJournal`, created and styled in `explore.js`, today `left:8px; bottom:…` = bottom-left, where it sits on top of the move stick / touch area) must move **somewhere along the top of the screen**, in the HUD row with the other top controls (e.g. top-left beside the health hearts / adventurer level, or next to the pause button), clear of the minimap (top right), the now-playing bar (top centre) and phone notches (`env(safe-area-inset-top)`). Keep the L key, gamepad D-pad down and the pause-menu JOURNAL button. *Accept:* the button is at the top on desktop and phone (portrait 9:16 stage), overlaps nothing at 390×844 and 1280×720, touch target ≥44 px, tests green.

J2. ✅ **movement half DONE, re-landed 2026-12-02 with the red-screen guard (camera anti-lurch still item 00)** **MOVEMENT + CAMERA FEEL: walking is awkward / too fast (Jarred, 2026-12-02 11:02 PT).** Today every movement input moves LIL SYNN at one speed, `RUN = 7.2` m/s (`main.js` physics constants), with a snappy accel (`ctrl` 16 on the ground), so plain walking feels like sprinting and turns are twitchy; the follow camera (item 00) adds to it. Fix:
   - A real **walk** as the default (~3.2-3.8 m/s) with eased acceleration/deceleration and a smoothed facing turn (no instant snaps), animation speed matched to ground speed so feet don't slide.
   - Analog sticks keep their magnitude (light push = slow walk). Click/tap-to-move walks; double-click/hold still runs.
   - Tune together with the camera (item 00): the camera should not swing or lurch with every small direction change.
   - *Accept:* walking reads as walking on keyboard, stick, touch and click-to-move; no foot sliding; Jarred approves the feel.

J3. ✅ **DONE (re-landed 2026-12-02): hold Shift = run, quick Shift tap or X = dash, touch RUN toggle (`#tRun`), gamepad L3. Title controls hint not yet updated.** **RUN BUTTON (Jarred, 2026-12-02 11:02 PT).** Add a dedicated **RUN** control on top of the new walk (~7-7.5 m/s, today's speed): keyboard hold **Shift** (move DASH to another key, e.g. **Ctrl** or **X**, or make a quick Shift tap = dash and Shift hold = run; pick one and document it), gamepad **L3 click or hold RB/LT** (whichever stays free of the hotbar), and a **RUN** touch button (toggle) beside JUMP/DASH. Run animation + slightly wider camera (speed-aware distance in item 00). *Accept:* run works on all three input types, shown in section 10 Controls and the controls hint on the title screen.

J4. ✅ **DONE (re-landed 2026-12-02): `rpg.js headbutt()` (8 dmg × level/armor, 0.8 s cd, knock-back + stun, BONK!), Q / 🤕 `#tMelee` / D-pad right; Strike falls back to it point-blank. Girl: SHOVE — PROVISIONAL, Jarred to confirm. Not yet: training `melee` lesson line, hotbar card.** **HEADBUTT MELEE when he can't use a weapon (Jarred, 2026-12-02 11:02 PT).** Add an **unarmed melee** button: **LIL SYNN headbutts the target** when he can't use his weapon (no weapon equipped / weapon unusable, e.g. a ranged weapon with the target too close, a weapon on cooldown or broken once durability exists, or a scene that takes weapons away). Short-range (≈1.3 m), small damage + knock-back + brief stun, short cooldown, its own animation (lean back, snap the hooded head forward) with a hit flash and a "BONK"-style impact. Works on mobs, wisps and a staggered boss. Controls: a **MELEE** key (e.g. **F** is fullscreen today, so use **Q** or **G**; document it), a gamepad button, and a touch button; optionally also a hotbar card **🤕 Headbutt** that can't be removed (like Strike). Girl mode: decide with Jarred whether she gets her own unarmed move (suggestion: a shove / hair-flip push) since she never changes look. *Accept:* the headbutt lands, damages and knocks back; it never needs a jump; it is in section 10 Controls, the HANDBOOK controls, and the training lessons get one line from Shadow Man teaching it (`story.json training.lessons`, a new `melee` lesson after `hotbar`).

00. **CAMERA VIEW MODES — TOP PRIORITY (Jarred, 2026-12-02 10:01 PT).** Jarred's feedback on the 2026-12-02 follow camera (`camera.js`, section 7.9): it now sits **too close**; he runs into things and the camera ends up **inside LIL SYNN's body** (you see the inside of the character). He wants the follow distance back to how it was **before** the camera rewrite (pre-`cbf9364`), and a **VIEW** button so each player picks what works for them:
   - **NORMAL (default):** the old, further follow distance, improved: the camera **turns with the character** (auto-follows his facing / movement direction) so players don't have to drag the screen or mouse every time he turns. Manual orbit still allowed, then it eases back behind him. Keep wall collision, but never let the camera come closer than a safe minimum; if it must, fade/hide the player mesh instead of clipping into it (hide the body when the camera is within ~0.8 m of the head).
   - **FIRST PERSON ("his perspective"):** camera at LIL SYNN's eye height looking where he faces; hide his own body/hood/glasses so you only see the scene in front of him, for easier navigating. Mouse/stick look; walking follows the view direction.
   - **OVERHEAD / AERIAL:** high top-down (slightly angled) view of the level and map around him, for orientation and exploration; zoom in/out allowed; walls/canopies between camera and player fade.
   - Optional extra presets are fine (e.g. a "close" and "far" follow), but the three above are required.
   - UI: a **👁 VIEW** button in the pause menu and a hotkey (e.g. `V` on keyboard, a gamepad button, and a touch button) cycling NORMAL → FIRST PERSON → OVERHEAD; remembered in `localStorage['lsbh_cam']` next to the existing sensitivity / invert-Y settings (outside the save). Cutscenes, boss intro/ending shots keep their own cameras; boss fights may force NORMAL (or keep the boss in frame in every mode).
   - *Accept:* camera never inside the player mesh or walls in any mode (extend `tests/camera_test.py` per mode); NORMAL distance at least the pre-`cbf9364` default; turning the character turns the NORMAL camera without input; FIRST PERSON shows no part of his body; OVERHEAD shows the surrounding level; all existing tests green; bump the cache tag; document the modes in section 7.9 and section 10 (Controls).
   - **Hark's extra suggestions (approved by Jarred to include, 2026-12-02):**
     - **Over-the-shoulder offset** in NORMAL: frame LIL SYNN slightly left of centre (camera ~0.5 m right of the spine) so the path ahead isn't blocked by his body; flip sides when hugging a wall on the right.
     - **Auto-turn dead zone + delay:** only swing behind him after he has moved steadily in a new direction for ~0.4 s and more than ~25°, so small strafes and walking toward the camera don't make it whip around. Expose an **AUTO-TURN** setting: off / gentle / strong.
     - **Anticipating walls, not snapping:** add 2-3 short "whisker" rays left/right of the camera so it slides along walls before it hits them; with the safe minimum distance, use a dithered fade on the player mesh instead of ever entering it.
     - **Speed-aware distance:** pull back a little while running, settle closer when standing still or talking to NPCs.
     - **RECENTER button:** one tap (keyboard `R` or `Q`, gamepad R3 short press, a touch icon) snaps the camera behind him.
     - **FOV slider** (60-90°, default ~70) in the camera settings; wider helps on phones and in first person.
     - **Comfort options:** camera shake on/off, reduce motion (no head bob in first person, softer springs), for players who get motion sick.
     - **First person extras:** small centre reticle that highlights interactables (chests, NPCs, levers) when looked at; show only his hands/weapon or nothing (no glasses or hood in view).
     - **Overhead extras:** north-up vs. rotate-with-player toggle, a ring/marker under LIL SYNN so he's easy to spot, objective/quest arrows on the ground, roofs and canopies cut away; good default for puzzles and the world map.
     - **Context switching (optional, setting "SMART VIEW"):** automatically move to a closer NORMAL indoors, pull back in boss arenas, and offer OVERHEAD hint when a puzzle room starts; always return to the player's chosen mode after.
     - **Touch:** a dedicated 👁 button near the joystick cycles views; two-finger pinch zooms; one-finger drag on the right half orbits.
     - **Minimap** (corner, MEDIUM+ or always) so NORMAL and FIRST PERSON players keep orientation without switching to OVERHEAD.
01. **[DONE 2026-12-02 W5: organic lathe head under a thin black cloth (weave normal map), deep custom hood shell with oval opening, peak, folds, dark lining and hem, pink aviators with the star/nebula/supernova lens, hood lag spring; LOW head+hood ≈1.5k tris]** **LIL SYNN HEAD REWORK (Jarred, 2026-12-02: "lil synn's head needs work").** Still procedural, no model files, and the locked look stays exactly the same (see 1.0: hood up, black hoodie, thin black cloth over the whole face, pink star-and-nebula aviators, golden cross necklace). Ways to make it look built rather than primitive:
   - **One organic mesh instead of stacked primitives:** blend skull, jaw and neck with three's `MarchingCubes` addon (metaball-style sum of spheres/capsules), bake once to a static `BufferGeometry` at load, so seams disappear and the silhouette reads as a real head.
   - **Lathe-profiled skull and hood:** build the head from a hand-tuned 2D side profile with `LatheGeometry` (forehead, brow, cheek, chin), then squash in X for a natural oval; the hood as a thicker lathe/shell with an opening cut and a soft peak.
   - **Smooth it:** subdivide once (Loop subdivision, vendor a small helper) or `computeVertexNormals` after merging with `mergeVertices`, so lighting rolls smoothly across the face.
   - **Hood cloth:** vertex-displaced folds around the face opening and neck, a procedural canvas normal map for fabric weave, a slight sheen (`MeshPhysicalMaterial.sheen`), and a drawstring pair; inner hood darker so the face sits in shadow.
   - **Shades that sell it:** **aviator** frame (teardrop lenses, thin metal double bridge) from an extruded `Shape`/tubes, glossy lenses with a procedural star/nebula/supernova texture using `MeshPhysicalMaterial` (clearcoat, transmission or env reflection from the PMREM sky) so they catch light, thin pink rim; tiny hinge detail.
   - **Matte-black face with form:** keep it black but give it subtle shape read: very low roughness variation, a faint rim light (`rimify` already exists) and AO from GTAO; optional barely-visible nose/cheek bumps through a normal map.
   - **Proportions + motion:** check head-to-body ratio and neck length against the character sheet; add idle head sway, look-at toward NPCs/targets, and slight hood lag (spring) when turning.
   - *Accept:* side-by-side screenshots (front, 3/4, profile, close-up in the intro) clearly better than before; no visible seams; same look; ≤ ~3k triangles for the head at LOW, more allowed at HIGH/ULTRA; no fps drop; all tests green; cache tag bumped.
02. **[DONE 2026-12-02 W5 against the written read below (renders themselves not compared; ask Jarred for a side-by-side check): oversized hoodie + pocket + ribbed hem/cuffs + drawstrings, leather gloves, denim map with wash, wallet chain (instanced links), lace-up combat boots with lug sole, gold cross; Girl high-low dress with bodice/straps/ruched waist/ruffle cascade/chiffon layer, 28 hair ribbons, hazel iris texture, flats, locket; cloth/hair/chain/tail springs. Not done: anisotropic hair spec, character-select 3D turntable, contact shadows]** **CHARACTER LOOK PASS — match the reference renders (Jarred, 2026-12-02).** Reference images are in Jarred's Google Drive (synovamedia@gmail.com), by name: `LIL_SYNN_FRONT.png`, `LIL_SYNN_SIDE.png`, `LIL_SYNN_BACK.png`, `LIL_SYNN_T_POSE.png` and `GIRL_FRONT.png`, `GIRL_SIDE.png`, `GIRL_BACK.png`, `GIRL_LEFT.png`, `GIRL_RIGHT.png`, `GIRL_TOP.png`, `GIRL_BOTTOM.png` (newest copies 2026-12-01; the "(1)/(2)" files are alternates). Ask Jarred to share/export them if you can't reach Drive. Build everything procedurally to match them; do not import the images as models.
   - **LIL SYNN, what the renders show (Hark's read, verify against the files):**
     - Oversized black pullover hoodie, hood up and deep, kangaroo pocket, ribbed cuffs and hem bunching at the wrists/waist; boxy dropped shoulders.
     - Full black balaclava face inside the hood (matte, no features).
     - Shades: **pink aviators** (canon, 1.0; the current in-game round/doughnut shades are wrong). Glossy lenses with a procedural canvas texture of stars, nebulas and supernovas (magenta → violet → deep blue, star specks, a bright burst) plus env reflection.
     - Necklace: **golden Christian cross** on a gold chain (canon). The render's **crown pendant** (gold, blue stones) is the **late-game** necklace only.
     - Black leather gloves (glossy, knuckle creases).
     - Black belt with a silver crown belt buckle (render detail) and the canon **silver chain** on the jeans, looping to the back pocket.
     - Dark indigo slim/straight denim with fading on the thighs and stacking at the ankle (procedural denim twill normal + lighter wash gradient).
     - Black lace-up combat boots, chunky lug sole.
     - Proportions: tall, lean, long legs; head small relative to the big hoodie.
   - **The Girl, what the renders show:**
     - Yellow chiffon **high-low wrap dress**: V-neck with spaghetti straps, a ruched/gathered waistband, a diagonal **ruffle cascade** down the front opening, sheer layered hem that is short in front and floor-length behind.
     - Long wavy brown hair past the shoulders with a centre part (strand-card or layered-ribbon hair, not a sphere cap).
     - Pink flats; **small silver heart locket** (canon); **hazel eyes**.
     - Slim build; skin with soft subsurface feel (`MeshPhysicalMaterial` sheen/transmission off, warm emissive tint instead of SSS).
   - **Techniques (all procedural, cheap):**
     - **Silhouette first:** build clothes as their own shells over the body (lathe/extruded profiles, `TubeGeometry` for straps/chains), not painted on primitives; the hoodie and dress silhouettes are what players read from the follow camera.
     - **Fabric:** canvas-generated normal + roughness maps per material (cotton fleece, denim twill, leather, chiffon); `sheen` on hoodie and dress, clearcoat on gloves/boots, metalness on chain, pendant, buckle.
     - **Cloth motion:** spring-driven secondary motion for the dress hem/ruffles, the hood, the hair and the wallet chain (a few bones or vertex-shader sway driven by velocity); no physics engine.
     - **Hair (Girl):** 20-40 curved ribbon cards with an alpha strand texture, anisotropic-ish highlight via a tangent-based spec term in `onBeforeCompile`.
     - **Shoes/gloves:** lathe + bevel shapes with lug sole and laces as small instanced tubes.
     - **Jewelry pop:** golden cross (and later the crown) via extruded `Shape`; the Girl's silver heart locket; emissive glint at bloom threshold so it sparkles in cutscenes.
     - **Shared:** keep `rimify` (item 13), contact shadows under feet, and a character-select turntable using the real 3D rigs instead of CSS portraits.
     - **LOD:** full detail in cutscenes/character select and HIGH/ULTRA; simplified shells on LOW.
   - *Accept:* side-by-side comparison screenshots (front/side/back) of each rig next to the reference renders look like the same character; locked-look rules respected (and the shades question answered by Jarred); no fps loss on LOW; tests green; cache tag bumped.
03. **[LOOK HALF DONE 2026-12-02 W5: LIL SYNN aviators/cloth face/gloves/jeans+chain/boots/cross (crown hidden as `rig.crown`, blue `rig.eyes` show when his glasses are off), Girl hazel/flats/locket, cat Maine Coon + hoodie + aviators + purple eyes, Shadow Man full canon set; boss `fan` = ink slashes from the pen (same telegraph). Story half (breakfast, duck portal, finale, heart gate) still open]** **BRING CODE IN LINE WITH CANON 1.0 (Jarred, 2026-12-02).** Checklist:
   - `characters.js makeLilSynn`: replace round/doughnut `makeShades` with **pink aviators** with a star/nebula/supernova lens texture; full black cloth face (no features); black leather gloves covering wrists; dark blue jeans + silver chain; black combat boots; **golden cross** pendant instead of the crown (crown added only in the late-game scene). Girl-mode variant: **no glasses + blue eyes** until she returns them.
   - Girl rig: hazel eyes, pink flats, **silver heart locket**.
   - `makeCat`: **black Maine Coon** (bigger, fluffy, ear tufts, bushy tail), black hoodie on his head, the **same pink aviators** (drop `makeRoundShades` as his default), **purple eyes**.
   - `makeShadowMan`: shadow body, **red eyes**, long razor-sharp teeth, **fedora with a long neon feather**, **giant fountain pen** (weapon) and **LYRICS book** (shield, text on the cover via canvas texture), Gothic boots, long coat ending in a triangle tail. Remove the hand-held peacock feather; re-theme the boss `fan` attack as an **ink fan from the pen** (same telegraph and gaps); the book can block/reflect.
   - `story.json` + `main.js playIntro`: add the **breakfast** beat (cross gift) before the studio; Shadow Man's look in the intro.
   - `training.portalScene` / `playPortalScene`: the **magical duck** chase, bow slips off, she activates the portal and falls; he cries, picks up the bow, follows; hearts scatter. Remove Shadow Man taking the bow and the "heart breaks into a thousand hearts" beat.
   - Finale: **Purple Dragon** boss, crown necklace moment, **final boss = LIL SYNN's shadow self** gated by **every broken heart collected** (show X / total in journal + world map), then the reunion. Keep the existing 9 world bosses.
   - Girl mode mirrors: blue eyes reveal, glasses scene, (proposals in 1.7 to confirm).
   - *Accept:* all looks match 1.0; intro, portal and finale scenes play in order with no soft-locks; heart gate works and is visible; tests green; cache tag bumped; HANDBOOK character table updated.
04. **ADVENTURE WORLD UPGRADE (Jarred, 2026-12-02).**
   - **Climbing:** add climbable surfaces (cliff faces, vine walls, ladders, ruined towers) with a simple climb state (press toward the surface, up/down/left/right, mantle at the top), used for lookouts, shortcuts and secrets. Never required to finish a level; `levelcheck` stays green.
   - **Broader landscapes:** bigger open areas per level with landmarks visible from far away (towers, giant hearts, the portal glow), vistas from lookouts, multiple routes to the exit, and optional pockets with secrets.
   - **Pink Whale airship (unlocks at level 15):** procedural giant pink whale with a deck/gondola; ride cutscene; **fast-travel to any beaten level** from its deck (world map UI with per-level missing hearts, chests, memories, side quests, cat missions); returns the player to the whale afterwards. Hearts collected on revisits count toward the final-boss total. Must never block progress.
   - **Hearts not required per level:** make sure the exit/boss never requires all hearts; show "Broken hearts X / total" in the journal and world map (ties into the final-boss gate, 1.6).
   - **Cutscenes for dialogue:** NPC and story conversations as short framed cutscenes (camera cuts, names, portraits), not only toasts.
   - *Accept:* climb works on keyboard, gamepad and touch; whale travel works from any world to any beaten level and back; no level requires all hearts; tests green; cache tag bumped; README + HANDBOOK updated.
0. **[PARTLY DONE 2026-12-02 W5: `textures.js` PBR relief (house), height fog, instanced wind grass, sky horizon glow; still open: light shafts, water, cutscene DOF, hit/heart FX, AgX, real-device fps]** **Remaining graphics pass (step B leftovers):** PBR procedural textures (`textures.js`: wood, carpet, stone, plaster, brick, metal, water normals; HANDBOOK 11.3), AgX per theme (test against ACES; keep ACES default), height fog + light shafts, instanced grass with wind, particle polish for hit/heart FX (ambient motes are done, item 12), cutscene DOF, character rim light (done, item 13; GLB models loaded by `tryGLB` would need `rimify` called again), real-device fps check (≥55 desktop High, ≥30 mid phone Low/Medium) and before/after screenshots. Then real-device check of sign-in across two browsers, Brevo SMTP, Google OAuth.
1. **Finish/verify my scope on a real device** — play training and levels 1, 2, 41, 90, 200, 369 on a phone and a desktop. *Accept:* no softlocks; every gate opens; NPC quests complete; girl mode reaches level 1; menus fully usable by keyboard, gamepad and touch; `tests/` all green. Known gaps: character-select portraits are CSS art (could be live 3D renders); Shadow Man's look/props: settled by canon 1.0 (neon feather in his fedora, fountain pen + LYRICS book), see item 03.
2. **Graphics pass** (HANDBOOK section 11): renderer + tone mapping (AgX/ACES per theme), **PMREM IBL** from the procedural sky / RoomEnvironment, PBR procedural textures (wood, carpet, stone, water normals), soft stable shadows following the player, **GTAO/SSAO** (desktop), tuned **bloom**, colour grade, cutscene DOF, **water** for pool/streams/bridges, height **fog** + light shafts, instanced grass with wind, character rim/sheen (looks unchanged), presets **low / medium / high / ultra** + a Graphics option in pause. *Accept:* ≥55 fps desktop, ≥30 fps on a 3-4-year-old Android at `low`, zero console errors, screenshots of training, level 2, 41, 200, 369 and the opening close-ups look clearly better, all tests pass.
3. **Cloud saves + sign-in UI** — `auth.js` defining `window.LSAuth` (email sign-in/up with confirm, sign-out, status), Supabase JS from a pinned CDN ESM or vendored, an adapter for `setCloudAdapter` writing `saves` rows (`game='classic'`), conflict prompt when both sides changed, then Brevo SMTP + Google OAuth. *Accept:* progress follows a player across two browsers; offline play still works; RLS prevents reading anyone else's row; no secrets in the repo.
4. **Road To Her** (`/game2/`, separate game) — reads the `classic` save / `lilsynn.classicCleared` for its secret opening; do not touch it while working on Broken Hearts.

---

## 13. HARK SESSION LOG + STATE OF THE GAME (2026-12-02, written for the next AI)

> Written by Hark (the previous AI) at the end of its session, on Jarred's instruction. Read every word. Main at time of writing: `10deb03`, cache tag `20261202s`. This section overrides any older "status" line elsewhere in this README where they disagree.

### 13.0 THE #1 BLOCKER — the game is UNPLAYABLE on Jarred's devices (fix this before anything else)

**Jarred's exact report (2026-12-02, 16:10 PST):** *"The screen issue is still present. It's not that it's red, it's that it changes color as I move around and I just cannot see the scene or characters at all. I'm not sure if this is due to how the camera is tracking the character or what. The game is unplayable now."*

What that means:
- The whole canvas becomes one flat colour (sometimes red/carpet-like, sometimes other colours) and the colour **shifts as the player moves**. No world, no characters visible. HUD/menus (HTML) still draw on top.
- It happens on his real phone (moto g 2025, Android, Chrome) and he also reports desktop lag at high settings (see 13.4). It has **never reproduced in the sandbox** (headless Chromium + SwiftShader CPU renderer, which renders <1 fps and does not match a real GPU). **Every "fixed" claim so far was verified only in SwiftShader. Do not trust them. Verify on a real GPU.**

What Hark tried (commit `58895c7`, cache `20261202o`), and it did NOT fix it:
1. `camera.js` — treated staircases (training-house porch steps, stair hall) as solid for the follow-camera collision so the camera can't park inside the red-carpet steps. Theory was "camera inside a big mesh fills the screen with one colour". This was real but evidently not the (only) cause.
2. `main.js` — a `SanitizeShader` pass between `RenderPass` and `UnrealBloomPass` that zeroes NaN/Inf and clamps HDR values to 64. Theory: one NaN pixel in the HalfFloat render target gets blurred over the whole frame by bloom.
3. Guards on player velocity/position/facing, leg-animation phase, mob knock-back.

**Ranked hypotheses for the next AI (most likely first) — test each with a toggle, on a real phone:**
1. **Post-processing chain on mobile GPUs.** Pipeline in `main.js` ~L46–95: `WebGLRenderer({antialias:false})` → `WebGLRenderTarget(HalfFloatType, samples: Q.msaa)` → `EffectComposer` → `RenderPass` → (`GTAOPass` on ultra) → `SanitizeShader` → `UnrealBloomPass` → `GradeShader` → `OutputPass` → `FXAA` or `SMAA`. A screen that is "one colour that changes as you move" is the classic symptom of a broken render target / MSAA-on-HalfFloat on some Adreno/Mali/PowerVR drivers, or of bloom mips being sampled garbage. **First test:** add a URL flag `?nopost=1` that skips the composer and calls `renderer.render(scene, camera)` directly. If the world appears, the bug is in the composer chain; then re-enable passes one at a time (`samples: 0`, `UnsignedByteType` instead of `HalfFloatType`, bloom off, grade off).
2. **Height-fog shader patch** (`textures.js installHeightFog`, added by Hark's graphics worker AFTER the red-screen fix, MEDIUM+ only). It rewrites the global `THREE.ShaderChunk.fog_*` chunks. If `vFogY` or `vFogDepth` goes wrong on some driver, every fogged material becomes pure fog colour — and fog colour is themed per level and shifted per level in `main.js` ~L413–429, which matches "changes colour". **Test:** `?nofog=1` that skips `installHeightFog()` and sets `scene.fog = null`.
3. **Camera inside geometry or far-plane/near-plane issues** (`camera.js`, near 0.1, far 130 mobile / 190 desktop, FogExp2 0.016 × theme). If the camera ends up inside a large mesh (house walls, a terrain chunk, the sky dome, a transparent effect volume like the whale or a fog card), the screen fills with that mesh's colour, and it changes as you move. **Test:** a debug overlay (`?dbg=1`) printing camera position, distance to player, and the name of the first mesh hit by a ray from camera to player.
4. **Wind grass instancing / shader** (`textures.js windGrass`, MEDIUM+), the `rimify` `onBeforeCompile` patch (`fx.js`), or any custom shader producing NaN in the vertex stage (a whole-screen triangle).
5. **Auto quality / dynamic resolution** (`main.js` ~L1226 lowers pixel ratio at runtime and calls `onResize`). If the composer's render targets are not resized together with the renderer, a stale or zero-size target is displayed.

**Diagnostic tooling is now in `main.js` and cache-busted by `index.html`:** `?nopost=1` bypasses EffectComposer and calls the renderer directly; `?nofog=1` skips the global height-fog shader patch and scene fog; `?nograss=1` disables wind-grass instancing; `?norim=1` skips character rim shader hooks; `?q=low|medium|high|ultra` selects a quality preset; `?dbg=1` shows FPS, draw calls, triangles, camera position, quality, GPU renderer string (when exposed), and active toggles. The overlay is local-only and sends no telemetry.

**Desktop browser observations (2026-12-03, Chrome / Apple M5 Pro, WebGL2):** after pressing PLAY, both `?q=low&dbg=1` and `?q=high&dbg=1` reached the level 0 training card and rendered the playable meadow, house, hearts, character, and HUD for more than 10 seconds. No page/console errors occurred in either normal post-processing run, and the user's reported flat/changing-colour failure was not reproduced. LOW showed about 3.1 FPS (556 draws, 58,468 triangles); HIGH showed about 0.2–0.7 FPS (545 draws, 81,626 triangles). Treat these automation-environment FPS values as a severe performance warning, not as representative measurements of the user's own computer.

**Diagnostic-path defect found and corrected:** the first `?nopost=1` Play test threw `TypeError: Cannot set properties of null (setting 'strength')` at `applyTheme()` because the theme loader unconditionally updated `bloom.strength` after the composer had been disabled. `?nofog=1` had the analogous null-fog dereference. `main.js` now guards optional bloom and fog updates, including per-level fog adjustments. The main-module cache tag was advanced to `20261203b`. This repairs the diagnostic modes only; it does not establish the original device-specific rendering issue as fixed.

**Diagnostic-mode verification (2026-12-03, served `main.js?v=20261203b`):** `?nopost=1&dbg=1&q=low` reached the playable level 0 training world after PLAY/START with the world/player visible for 8 seconds, POST BYPASS, no errors, ~3.9 FPS, 777 draws, 87,954 triangles. Separately, `?nofog=1&dbg=1&q=medium` rendered the world/player/cat for 8 seconds, POST ON / FOG OFF, no errors, ~0.7 FPS, 770 draws, 99,447 triangles. These confirm the null guards and both diagnostic modes work in the Apple M5 Pro desktop browser.

**Next:** ask Jarred to test one switch at a time on the affected desktop and Moto G 2025 Android Chrome. The original changing-colour failure has not been reproduced on the test M5 Pro, so do not claim resolution until the user's devices confirm it. The measured automation FPS remains extremely low and must be profiled separately.

### 13.1 What Hark shipped on 2026-12-02 (all on `main`, all pushed directly, in order)
| Commit | Cache | What |
|---|---|---|
| `58777da` | — | `/game/` hub logo uses `assets/img/lsg/lsg-logo.webp`, round. |
| `58895c7` | `20261202o` | Attempted screen fix (13.0). Re-landed J2–J4 controls: walk 3.8 m/s eased; RUN = hold Shift / touch RUN toggle / gamepad L3; DASH = X or quick Shift tap; melee headbutt (girl: shove) = Q / touch 🤕 / D-pad right. Cat helper: after training (every level except Level 0, both characters) the cat collects loose broken hearts within 3.5 m of the player, \|dy\| < 2 m, line of sight, one at a time, 0.4 s apart, never > 6 m from player; same credit/sound/counter. New `tests/cat_test.py`, `tests/camera_test.py`. |
| `f4ed7b2` | — | `/game/` hub: Road To Her tab shows only a big **COMING SOON** panel (buttons: Play Broken Hearts → `/game/classic/`, Get notified → `/#signal`). Chapter rail removed; old `#ch-0N` / `#road-to-her` deep links open Coming Soon. 🛒 Shop → `/game/shop/`. |
| `ba3ba51` | `20261202p` | G2 menus: dark neon glass UI matching lilsynn.com (#ff008f / #ff4fd8 / violet / cyan), Orbitron + Rajdhani self-hosted in `game/classic/assets/fonts/` (OFL), animated galaxy title, 2-col title grid, focus ring in `ui.js` for keyboard/gamepad, reduced-motion support, all ids kept. Mostly `game.css`. |
| `d6354a5` `a611995` `dd352dc` `39ec8ee` | `20261202p→r` | Store: `game/shop/index.html` + `game/shop/shop-core.js` storefront (deal banner, What's hot / On sale / New / Available now, tabs SYN PACKS / ITEMS / MY ITEMS, sign-in, "All sales final" → `/terms.html#game-store`, `?paid=1` thank-you). In-game shop `game/classic/shop.js` overlay `#lsGameShop` (z 35) opened by 🛒 `#btnShop` (title), `#btnShopP` (pause), `#btnShopM` (merchant), key **O**; Esc/O/CLOSE closes. `auth.js` gains `LSAuth.client()`. Migration `supabase/migrations/20261202130000_shop.sql` APPLIED to live Supabase (idempotent; matched to tables that already existed; added hot/sale/is_new/was_price/sale_ends/featured/description, game/equipped, kinds outfit/boost, read grants, 20 seeded classic items; `buy_item` and `credit_purchase` locked to service role). Edge Function sources copied from dashboard into `supabase/functions/shop-buy` and `stripe-webhook`. `STRIPE_WEBHOOK_SECRET` set in Supabase (value only in Supabase + Hark vault, never in repo). |
| `2a9f685` `5993b0b` | `20261202q` | Characters toward canon 1.0 (procedural, `characters.js`): LIL SYNN faceless black cloth head, hood, pink teardrop aviators with galaxy lenses, gloves, jeans + wallet chain, combat boots, golden cross, hidden crown (`rig.crown`), blue eyes only without glasses. Girl: high-low yellow dress, wavy brown hair, hazel eyes, pink flats, heart locket. Cat: black Maine Coon, hoodie, pink aviators, purple eyes. Shadow Man: red eyes, teeth, fedora + neon feather, giant fountain pen, LYRICS book shield, tailcoat; fan attack now throws ink slashes. GLB probe removed (no more 404s). **Jarred has not been able to see any of this because of 13.0.** |
| `10deb03` | `20261202s` | World part 1 (MEDIUM+ only): `textures.js` canvas relief maps (wood/stone/carpet), height fog (see 13.0 hypothesis 2), instanced wind grass, sky horizon glow. |

Stripe (TEST mode only, account `acct_1UiIsFH7LHuLomXt`, nothing in live mode): 16 SYN pack products + Payment Links (syn_5 … syn_700, metadata `pack_id` + `syn`, $100 = 100,000 SYN launch deal), redirect `https://lilsynn.com/game/shop/?paid=1`, webhook `we_1UiLCxH7LHuLomXt7i37LyEY` → `https://hmhyfzwxvghagmkqlquh.supabase.co/functions/v1/stripe-webhook` (`checkout.session.completed`). Test links only activate with `?shoptest=1` (yellow TEST MODE bar). Public visitors see "Checkout opening soon".

### 13.2 What three.js setup this game actually uses (honest assessment)
- **three.js r160**, self-hosted in `game/classic/vendor/three/` via an import map in `index.html` (`three` and `three/addons/`). No bundler, no build step, plain ES modules, no framework on top (no React Three Fiber, no pmndrs `postprocessing`, no Rapier, no Theatre.js).
- Rendering: `WebGLRenderer` + the stock `examples/jsm` `EffectComposer` chain listed in 13.0, ACES Filmic tone mapping, sRGB output, PCFSoft shadows from one directional "moon" light with texel snapping, hemisphere light, one pink point key light, PMREM generator, FogExp2.
- Geometry: 100% procedural (Box/Sphere/Cylinder/Capsule/Lathe/Tube + merges) in `characters.js`, `world.js`, `house.js`, `decor.js`. Materials are mostly flat `MeshStandardMaterial` colours with `rimify()` fresnel. **This is why it reads as "Roblox meets Minecraft / Lego": primitive silhouettes, flat albedo, no normal/roughness detail at scale, no skin/cloth shading, no proper GI or reflections.**
- Quality presets in `quality.js` (auto/low/medium/high/ultra): pixelRatio, msaa, shadows/shadowSize, bloom/bloomScale, grade, aa (fxaa/smaa), ao (GTAO, ultra). Auto: phones → low (medium on ≥6 GB/≥8 cores), desktop → high.

### 13.3 What Hark recommends for much better graphics (code only, no new image files, keep three.js and all existing work)
Jarred's goal: professional, high-quality, cinematic look; NOT Roblox/Minecraft/Lego; no lag; procedural geometry (no 3D model files in Broken Hearts — GLBs are only for Road To Her); keep three.js.
1. **Upgrade three.js r160 → current stable** (vendored, same import map). Gains: better PBR, `MeshPhysicalMaterial` sheen/clearcoat/transmission fixes, `AgXToneMapping` / `NeutralToneMapping`, `BatchedMesh`, better shadows. Bump every `?v=` tag and re-test.
2. **Replace the stock composer with pmndrs `postprocessing`** (vendored ESM, MIT): one merged `EffectPass` (Bloom with mipmap blur + luminance threshold, SMAA, ToneMapping AgX, Vignette, ChromaticAberration subtle, Noise film grain, DepthOfField for cutscenes, N8AO for ambient occlusion). It is faster on mobile than chained ShaderPasses and fixes many HalfFloat/MSAA driver issues (directly relevant to 13.0).
3. **Character quality without model files:** build bodies from `LatheGeometry`/`TubeGeometry` along splines + `mergeVertices` + `computeVertexNormals` + subdivision-like smoothing (three's `LoopSubdivision` from `three-subdivide`, MIT) instead of boxes/capsules; use `MeshPhysicalMaterial` with `sheen` for cloth (hood, dress, hoodie), `clearcoat` for leather/boots, `iridescence` or a custom galaxy shader for the aviator lenses, `transmission` only on HIGH+. Generate normal/roughness maps procedurally in code (canvas or a `WebGLRenderTarget` noise shader) for denim, leather, fur, fabric. Add contact shadows (`ContactShadows` technique or a blurred depth projection) under feet. Secondary motion via simple spring bones already exists — keep and extend it.
4. **Lighting/environment:** procedural environment map with `RoomEnvironment` or a generated gradient-sky scene through `PMREMGenerator` so every PBR material gets image-based reflections; `three/addons/objects/Sky.js` (Preetham) for a physical sky; cascaded shadow maps (`three/addons/csm/CSM.js`) on desktop HIGH+; fog via a single custom height-fog in the post pass instead of patching global ShaderChunks.
5. **World:** `three-mesh-bvh` (MIT) for fast camera/physics raycasts (also fixes camera-in-geometry robustly); instanced/batched foliage with wind (already started); terrain with procedural noise normals; `Reflector`/`Water` (three/addons) for water; god rays via a screen-space light-shaft pass.
6. **Performance so HIGH doesn't lag on desktop (see 13.4):** `renderer.info` overlay; merge static geometry per chunk (`BufferGeometryUtils.mergeGeometries`) and use `InstancedMesh`/`BatchedMesh` to cut draw calls; frustum + distance culling with LOD (`THREE.LOD`); share materials; cap shadow map at 2048 on high, 4096 only on ultra; render bloom at half res; dynamic resolution that targets 60 fps (desktop) / 30–60 (mobile) and resizes the composer with the renderer; avoid `onBeforeCompile` variants that explode shader permutations; precompile with `renderer.compileAsync`.
7. Optional heavier path if Jarred approves later: migrate to `WebGPURenderer` + TSL (three's node materials) for better post and compute; only after the game is stable on WebGL.

### 13.4 Performance problem (documented per Jarred)
**Broken Hearts currently lags on desktop at HIGH graphics settings.** Jarred wants very high quality AND no lag. Every graphics change must be measured (fps, frame time, draw calls, triangles) on a real desktop GPU and a real mid-range Android phone (his: moto g 2025) before pushing. No graphics feature ships if it drops HIGH below 60 fps on a normal desktop or LOW/MEDIUM below 30 fps on that phone.

### 13.5 New task: looping menu background videos (`/game/menu/`)
Jarred will upload **two movie files to `/game/menu/`**: one for **mobile** (portrait) and one for **desktop** (landscape). They are the looping background of the Broken Hearts menus/title.
- Convert both with ffmpeg to **WebM (VP9, `libvpx-vp9`, CRF ~32, `-b:v 0`, `-row-mt 1`, no audio `-an`)** as the primary source, plus an **MP4 (H.264, `-crf 23 -preset slow -movflags +faststart -pix_fmt yuv420p -an`)** fallback for Safari/iOS. ("webmp" is not a format; WebM is the right choice.) Cap mobile at 720×1280 and desktop at 1920×1080, 24–30 fps, and aim for well under ~4 MB each. Also export a first-frame `.webp` poster for each.
- Markup: `<video autoplay muted loop playsinline preload="auto" poster="…">` with `<source type="video/webm">` then `<source type="video/mp4">`; choose mobile vs desktop with `matchMedia('(orientation: portrait)')` / width and swap sources on change. It must loop forever, never show controls, and pause when the game is running (only plays on title/menus) so it costs nothing in gameplay. Respect `prefers-reduced-motion` (show the poster). Bump cache tags.
- Keep the original uploads only if Jarred wants them; otherwise keep only the optimized files to keep the repo small.

### 13.6 What comes next (priority order)
1. Fix 13.0 (bisect with URL flags on Jarred's real phone). Nothing else matters while the game is unplayable.
2. Performance pass (13.4) and the `?dbg=1` overlay.
3. Graphics upgrade per 13.3 (three.js upgrade → pmndrs postprocessing → characters → lighting → world), each step measured and pushed separately.
4. Menu videos (13.5).
5. Store: end-to-end TEST purchase (`?shoptest=1`, signed-in test account → check `purchases`, `wallets`, `syn_ledger`, then buy an item). Note: `shop-buy` has "Verify JWT with legacy secret" ON in the Supabase dashboard and may 401 player tokens; turn it off if so (the function verifies the user itself). Then make equipped items actually change looks/stats in game. Live Stripe links only when Jarred says so.
6. Camera view modes (HANDOFF 00), title-screen controls hint (still shows old keys), training lesson for headbutt, headbutt hotbar card, world leftovers (light shafts, water, cutscene DOF, AgX), story beats in item 03 (breakfast beat, duck portal, finale, every-heart gate).

### 13.7 Open questions still waiting on Jarred
- End date of the $100 → 100,000 SYN "40% OFF" deal (badge says "while the launch deal runs" until then).
- One SYN wallet shared across games (incl. Road To Her) or per game?
- Keep Stripe test links hidden behind `?shoptest=1` until live links exist? (current behaviour)
- Title background: meadow behind galaxy, or pure galaxy? (menu videos in 13.5 may replace this)
- Girl unarmed move: shove (built) or hair-flip? Keys OK (hold Shift run, X / quick Shift dash, Q melee)? Walk speed 3.8 m/s OK? Cat pickup radius 3.5 m OK?
- Compare characters against his reference renders in Drive (`/game/classic/tests/charview.html?view=front|side|back|close`). Cat aviators low on muzzle, plain belt buckle (crown saved for late game) OK?

### 13.8 Rules that still bind every AI (from Jarred)
Push straight to `main`, no extra branches. Commit as `LILSYNNOFFICIAL <LILSYNNOFFICIAL@users.noreply.github.com>`. Bump every `?v=` cache tag above main's current one on any code/CSS change. Broken Hearts = procedural geometry only (GLBs only in Road To Her `/game2/`). Don't touch `/game2/`, Road To Her, site-root `index.html`, homepage badge (`assets/img/lsg/lsg-front.webp`). No secrets in the repo. Never break old saves. Keep `window.__LSBH` and all element/button ids. Platforms to a minimum, levels walkable. `node tests/levelcheck.mjs` = 0 failures; zero page errors; title → play → pause → main menu works; test 390×844 and 1280×720; world visible. Canon look is default; cosmetics change looks, gear/levels change stats only. Store: all sales final, no refunds; shop items beat merchant gear but the game is beatable on merchant gear; no multiplayer.


### 13.9 Follow-up investigation — Hark handoff and version discrepancy (2026-12-03)

**Git history check (read-only):** compared `fed765f` directly with `origin/main` / current `main`. At the initial comparison, the branch was 9 commits ahead and 0 behind. This investigation then added two documentation-only commits, so the current comparison is 11 commits ahead and 0 behind. The complete changed-path list is `README.md`, `game/classic/AGENTS.md`, `game/classic/README.md`, `game/classic/index.html`, `game/classic/main.js`, and `game/classic/textures.js`. There are no changes to `world.js`, `characters.js`, `decor.js`, save/progress logic, or the level generator in those nine commits. No file was reverted in `fed765f...main`; all nine commits are additive/forward commits. See https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/compare/fed765f...main.

**What was opened for testing:** only the public URL `https://lilsynn.com/game/classic/`. No older copy was served, no alternate folder or preview URL was opened, no branch was created, and no separate public test copy was deployed. The nine commits were pushed to `main`; no manual deployment of an older game was performed. The repo's existing main-to-site deployment behaviour was not changed.

**Current source identity:** `main.js` imports `world.js?v=20261203a` and `characters.js?v=20261203a`. The live public-page inspection observed `main.js?v=20261203b`, `world.js?v=20261203a`, and `characters.js?v=20261203a` among the loaded assets. Hark's preceding check reported the live `main.js`, `world.js`, and `characters.js` as byte-identical to `main`. Some secondary modules still import unchanged dependencies with the older `20261202s` query tag (for example, `boss.js`, `explore.js`, `rpg.js`, and `world.js` imports). Those stale query strings are a cache-tag inconsistency, not proof of an older implementation; the affected files have not changed since their December 2 source commits. Do not mass-bump tags until the rendered discrepancy is isolated.

**Level 1 source check:** `world.js` has a dedicated `level1(api)` implementation titled “The Neon Playground prologue” and explicitly described as an explorable park with no platforming (around lines 485–520). `buildLevel()` dispatches `n === 1` to `level1(api)` (around line 367); only levels 2–369 use `generate(api, n)`. Level 1 contains swings, a slide and carousel to walk around, a sandbox, branching route, footbridge, ruins, and the first Shadow Man arena. The Neon Playground theme uses `ground: 'solid'`; the builder creates a continuous solid-world ground plane (around line 398). The per-world `STYLES.*.plat` values in `decor.js` are material definitions and do not by themselves mean the level is a platform-jumping layout. The source therefore still describes the updated park/adventure game, not the old platform game.

**Tests not completed:** interactive Browser Use runs were attempted at 390×844 normal mode and 1280×720 with `?dbg=1`, but both runs failed; the next attempt was rejected for insufficient Browser Use credits. No title→PLAY→training→Level 1 screenshots or visual result were obtained in this pass. A local clone attempt to run `node tests/levelcheck.mjs` could not reach GitHub because network name resolution failed; the test remains unrun and must not be reported as passing. No new page-error-free claim is made. The earlier M5 Pro observations in 13.0 remain limited to that prior test environment and do not verify Jarred's phone or the two requested viewports.

**Next, before any code change:** restore access to a real interactive browser and run a genuinely fresh save through title → PLAY → Level 0 training → Level 1 at 390×844 and 1280×720, once in normal mode and once with `?dbg=1`. Capture the actual rendered level and console errors; verify that the player is in the Level 1 Neon Playground park. Separately continue the original 13.0 device bisect on Jarred's Moto G 2025, one flag at a time, and record exactly which flag (if any) makes the world visible. Do not infer that result from desktop tests. Do not alter level generation, saves, cache tags, or deployment until these observations identify the cause.
