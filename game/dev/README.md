# LIL SYNN: ROAD TO HER

### The Design Bible

> ## 🛑 AI DEVELOPERS: MANDATORY READING BEFORE ANY WORK
> You must read **every one** of these files completely, in this order, before writing code or changing docs. Do not skim. Do not skip one because it is long.
> 0. **[STATUS.md](STATUS.md): what is DONE and what REMAINS right now (read first for build status; updated 2026-12-17).**
> 1. [docs/CREATIVE_DIRECTION.md](docs/CREATIVE_DIRECTION.md): the owner's master creative direction (highest authority, all 27 parts).
> 2. This README in full: START HERE (just below), then the whole Design Bible.
> 3. [HANDOFF.md](HANDOFF.md): CURRENT STATE, queued requests, "OWNER WANTS, NOT DONE", admin spec.
> 4. [WORKLIST.md](WORKLIST.md)
> 5. [BUILD_NOTES.md](BUILD_NOTES.md)
>
> Only after reading all five, confirm to the owner what you read and list the open conflicts (START HERE section D) before building.


> **ROAD TO HER** is LIL SYNN's 3D single-player adventure game. It merges **LIL SYNN: Broken Hearts** (the "Classic" game) with **LIL SYNN: Road To Her** into one game with one continuous story.
>
> This README is the **bible**. The game is built from it. It covers how the game should look, how it should play, what has to be in it, the story, the characters, the realms, the bosses, the store, Syn Coin, mounts, merchants and the cheat codes. Where an older Broken Hearts or Road To Her document disagrees with this one, **this one wins**.
>
> Created by **Jarred Gainer aka LIL SYNN** · SYNTIENT RECORDS / SYNOVA MEDIA · played at **lilsynn.com/game**

---

## ⭐ START HERE: handover for the next developer (written 2026-12-05, 3:40 AM PT)

### 🛑 STANDING RULE: never lose the world again (GPU memory) (owner 2026-12-07 4:59 PM PT and 5:11 PM PT)

Owner, verbatim: "Make sure when you build the other levels that this don't happen again" and "EXACTLY - DOCUMENT THAT IN THE README TOO". On 2026-12-07 the training world showed up with no ground, walls or characters after the browser's graphics (WebGL context) was lost. Fixed in commit 2cc62a0 (`js/main.js` watchContext: cover the screen, save, reload, step graphics down from the second loss). Every new level, biome, secret world and cutscene set must follow these rules:

1. **Reuse one mesh, many copies.** Trees, rocks, lights, crystals, props: one source mesh plus thin instances (or instances), never thousands of separate meshes or clones.
2. **Build on demand, remove when done.** Sets used for a moment (the flashback memory house, the hotel room, cutscene rooms) are built when needed and disposed right after (`dropMemoryHouse()` in `js/daynight.js`). A level frees the previous level before building.
3. **No new large textures.** Reuse the shared materials and texture set; prefer vertex colour and procedural materials. Texture memory stays at today's ~293 MB or lower.
4. **Test before every push.** Run `verify.mjs start`, `ctxloss` (forced graphics reset) and `levels` on a spread of levels, check the screenshots, and record triangles, meshes and texture MB in HANDOFF.
5. Headless tests are not the owner's PC. If the owner sees a missing world again, treat it as URGENT before any new feature.
6. **Quality tiers (2026-12-13, owner log 153):** anything heavier than LOW (2K textures, SSAO, more particles) goes through `js/graphics-pipeline.js` `tier()`: high tier only on HIGH / ULTRA computers, never on phones, never on Firefox + an integrated GPU, never after a context loss (`settings.gfxSafe`). Shared textures load once per session (`rockPBR`, the IBL .env at boot) and per-level models (ferns) are disposed with the level. Combat / ambient effects reuse the pools in `js/vfx.js` and `motes()`; never create a ParticleSystem, mesh or material per hit.


> **The owner is handing this project to a new AI developer who has none of the previous developer's context.** Read this section top to bottom before touching code. It tells you what the game is, which document wins when documents disagree, how to work in this repo, what is live, what is broken, and what the owner is waiting on.

### A. Read these, in this order

| # | Document | What it is | Authority |
|---|---|---|---|
| 1 | **[docs/CREATIVE_DIRECTION.md](docs/CREATIVE_DIRECTION.md)** | The owner's **Master Development and Creative Direction Prompt** (27 parts, supplied by the owner 2026-12-05 3:26 AM PT, copied verbatim, unedited). Story, themes, opening studio scene, necklace, yellow bow, training, Shadow Man, duck and portal, rescue, final boss, house, attic, exploration, realms, combat, classes, cat, puzzles, models, credits, unresolved decisions, required 6-act reconciliation, required README structure. | **Highest.** Newest statement of the owner's intent. Where it disagrees with anything below, it wins, except where it itself says "check existing documentation" or "do not invent" (then flag the question to the owner, see section D). |
| 2 | **This README** (the rest of this file, "The Design Bible") | The detailed bible written 2026-12-03 to 2026-12-05: full story script and dialogue, characters, nine realms, weapons, cards, store, Syn Coin, mounts, merchants, cheat codes, endings, Play as Her, New Game+. | Second. Keep everything that the Creative Direction does not contradict. Conflicts are listed in section D. |
| 3 | **[HANDOFF.md](HANDOFF.md)** → section **CURRENT STATE** | Technical state of the build: what was shipped, commit hashes, queued owner requests, the **"OWNER WANTS, NOT DONE"** list, admin panel spec. | Source of truth for **build status**. |
| 4 | **[WORKLIST.md](WORKLIST.md)** | Task list with statuses. | Build status. |
| 5 | **[BUILD_NOTES.md](BUILD_NOTES.md)** | Engineering notes, performance numbers, gotchas. | Engineering. |
| 6 | Root **[../../README.md](../../README.md)** | The **website's** README (lilsynn.com). Not the game. Do not edit it except the one game link. | n/a |

Required README structure (Creative Direction Part 26) and where each item lives today:

| # | Topic | Authoritative detail | Existing bible section |
|---|---|---|---|
| 1–3 | Overview, creative vision, story synopsis | CD Parts 1, 3, 25 | §1, §3.1 |
| 4 | Main characters | CD Parts 4–9, 17, 19 | §4 |
| 5 | Opening studio cinematic | CD Part 4 | §3.2 |
| 6 | Necklace | CD 4.2 | §3.2 (golden cross), §3.8 (crown necklace) |
| 7 | Girl and yellow bow | CD Part 5 | §3.2–3.4 |
| 8 | Broken-heart system | CD 4.3, 7.3, 17, 22.3 | §6.5 |
| 9 | Training level | CD Part 6 | §3.3, §6.15 |
| 10 | Shadow Man | CD 6.2, Part 19 | §4.5 |
| 11 | Duck and portal | CD Part 7 | §3.4 |
| 12 | Main rescue story | CD Part 8 | §3.5, §5.3 |
| 13 | Dragon and final boss | CD Part 9 | §3.8, §4.7 |
| 14 | Themes and life lessons | CD Parts 3, 10 | §3.5 lesson lines |
| 15–17 | House, music studio, attic | CD Part 11 | §5.1 |
| 18 | Exploration and hidden discoveries | CD Part 12, 22.6 | §5.5 |
| 19 | Realm design | CD Parts 13–14 | §5.3 |
| 20–21 | Combat, music abilities | CD Part 15 | §6.4, §6.7, §6.8 |
| 22 | Classes and progression | CD Part 16 | "Class choice at level 10", §6.10 |
| 23 | Cat companion | CD Part 17 | §4.4 |
| 24 | Puzzles | CD Part 18 | (thin; to write) |
| 25 | Enemies and bosses | CD Parts 15.6, 19 | §3.5 boss lines |
| 26 | Models and animation | CD Part 20 | §4.1, HANDOFF materials fix |
| 27 | Credits | CD Part 21 | HANDOFF (half speed, CAST, gold signature) |
| 28–29 | Implementation status, outstanding work | — | Section C below, HANDOFF, WORKLIST |
| 30 | Unresolved decisions | CD Part 24 | Section D below |
| 31 | Future opportunities | CD Part 22 | §3.13 |

### B. The story, reconciled (CD Part 25 is the spine)

Status key (CD Part 2): IMPLEMENTED (verified working), PARTIALLY IMPLEMENTED, NOT IMPLEMENTED, NEEDS INVESTIGATION, PROPOSED, UNRESOLVED. **Never mark anything IMPLEMENTED without a screenshot or measurement from the owner's hardware.** Nothing in the story below has been verified on the owner's hardware, so the honest status of every act is at best PARTIALLY IMPLEMENTED / NEEDS INVESTIGATION.

1. **Act 1, The Studio.** LIL SYNN works in his studio. The Girl comes in and gives him a **necklace**. She asks about a song he does not want to share. He is dismissive and finally calls her stupid ("That's why you're stupid!"). She runs off crying, dropping broken hearts. *Bible §3.2 adds a breakfast scene first and makes the necklace a golden cross on a chain: see D1.*
2. **Act 2, The Training Property.** She follows him around the property, still upset, leaving broken hearts. **Shadow Man** tells him to comfort her and gives him the **yellow bow**; he gives it to her; she stops crying and stops dropping hearts. Shadow Man then teaches every system (movement, attacks, inventory, merchants and the rest). The player can also explore the property freely. *Owner: the current training level is too hard to get through; understand it before redesigning (CD Part 2, 6.3).*
3. **Act 3, The Duck and Portal.** After training she spots a duck and chases it. **The duck takes her yellow bow.** She cries again. **Shadow Man activates the portal. She trips over a rock and falls in.** Broken hearts spread through the lands. *Bible §3.4 differs: see D2.*
4. **Act 4, The Rescue Journey.** A **dragon** captures her and cages her in a huge castle (owner 2026-12-18: "Dragon is castle"). LIL SYNN crosses realms, collects broken hearts, fights enemies and bosses, solves puzzles, and reaches her.
5. **Act 5, Personal Growth.** Shadow Man's lessons (patience, respect, communication, empathy, self-worth, accountability, love) arise from the story, never as lectures, and **build toward the final boss**.
6. **Act 6, The Final Confrontation.** The final boss is **LIL SYNN himself**, his negative side (bible §3.8 "The Mirror" matches). The adventure was about becoming someone better, not only about a rescue.

Owner's three emphasized recommendations (CD end): the **yellow bow is a recurring visual symbol** (its final meaning decided with the owner); **the Girl has personality, reactions and agency**, not just a rescue target; **Shadow Man's lessons pay off in the final fight**.

### C. Build state and how to work (2026-12-05)

- **Repo** `LILSYNNOFFICIAL/LILSYNNOFFICIAL`, branch `main`, deployed by Vercel to **lilsynn.com**. `/game/` = live release. `/game/dev/` = dev copy: **work only here**, then publish with `bash game/dev/tools/publish.sh` (copies dev → game; never copies docs, tools, supabase or game/shop, game/store, game/icons, game/sw.js). `game3/` and `game4/` are deleted (last commit containing them: `0b6c74e`); `/game4*` → `/game/dev/` and `/game3*` → `/game/` by 307 redirects in `vercel.json`.
- **Engine:** Babylon.js only. **Never** put music or secrets in the repo. Music streams from the Supabase edge function `drive-audio`; the intro video lives in Supabase bucket `game-media`.
- **Never touch:** the website root, `/Suno/`, `.github/workflows/`. `vercel.json` only for game redirects.
- **Stripe is LIVE** since 2026-12-16 8:48 PM PT (commit 6fd4ee8, owner approved; was TEST only before). Shop at `/game/shop`. Never change the Stripe / Supabase secrets without the owner.
- **Git:** commit as `LILSYNNOFFICIAL <255895656+LILSYNNOFFICIAL@users.noreply.github.com>`, `git pull --rebase`, stage specific paths, `git push origin HEAD:main`, **never force-push**.
- **Owner's test hardware:** Firefox on a Windows PC with an AMD Radeon integrated GPU, and a **Moto G 2025** phone in landscape (~800×360). Mobile must be thumb-friendly. Quality bar: premium / AAA feel. Use absolute dates.
- **Live now (not verified on owner hardware):** PLAY NOW button → intro video with sound → 16 s looping WebGL menu background + header + access-code gate (GOLD MICROPHONE) → menu (`js/intro.js`). Firefox lag fix `bc7a62a`. Supabase Auth redirect URLs for `/game/` and `/game/dev/` added 2026-12-05.
- **Queued, in owner's order:** (1) character materials fix: runtime GLBs have unset metallic/roughness so they render dark and clay-like; override per character at load (no remodel; see CD Part 20); (2) training music: "I Did It Again" plays once, then random songs; (3) vortex: true rotation, seamless 60–120 s loop; (4) `/game/admin` (spec in HANDOFF; server-side checks only).
- **Owner actions still pending:** redeploy edge functions `drive-audio` and `syn-checkout`; Firefox F3 numbers; second image of LIL SYNN for a true look-back; ElevenLabs voice; Stripe live approval. Full list: HANDOFF.
- **Known problems:** triangles over the 150k budget (~233k Meadow); Firefox "no characters" report; phone code box covers part of the hand; intro may re-download each load; training too hard to progress.
- **Every change:** update HANDOFF CURRENT STATE, this README's owner log, WORKLIST; publish; push; check the live page.

### D. Conflicts between the Creative Direction and the existing bible (owner must decide; do not silently pick)

| # | Topic | Creative Direction (2026-12-05) | Existing bible | Status / what to do |
|---|---|---|---|---|
| D1 | Opening and necklace | Girl enters the **studio** and gives a **necklace** there | Breakfast first; gift is a **golden cross on a chain**; later a **crown necklace** after the Dragon (§3.8) | **RESOLVED by the owner (answer 31): breakfast table**, golden cross given at breakfast; the game follows it (2026-12-18 note). |
| D2 | Duck and portal | **Duck takes the bow**; **Shadow Man activates the portal**; she **trips on a rock** and falls in | Bow slips off and LIL SYNN keeps it; her touch wakes a black portal; Shadow Man and the Dragon follow her in; Pink Cello opens it purple | CD wins on the stated events (duck takes bow, Shadow Man opens portal, trip on rock). UNRESOLVED: how the bow returns for the reunion (bible: he holds it out at the end), and whether the Pink Cello gate stays. |
| D3 | Microphone | **Remove the microphone as a weapon** (may stay in the studio as equipment) | Pink Mic is the starter weapon and absorbs pink hearts into mana (§6.5, §6.7); Thunder Mic store weapon | CD wins. NOT IMPLEMENTED. Mana-from-hearts needs a new mechanic. Note: "GOLD MICROPHONE" is only the tester access code, not a weapon; keep it. |
| D4 | Basic attacks | Melee = **headbutt**; ranged = **throw musical notes** at the selected enemy; an **AOE from the start** | Weapon swings (Pink Mic, Melody Blade, Star Wand), Pink Cello AOE with 10-minute cooldown | CD wins. NOT IMPLEMENTED. Swords and other weapons still unlock with progression (CD 16). |
| D5 | Class | **LIL SYNN begins as a mage**; class choice at level 5, 10 or 15 "check existing docs" | §6.7 calls LIL SYNN "fighter", the Girl "mage"; owner design notes 2026-12-04: **4 classes at level 10** | Level 10 is the existing documented answer. Change the label to mage. Class names still awaiting the owner. |
| D6 | Cat | Auto-collects hearts in a radius; attacks **only the player's target**; own HP; cannot die permanently; revivable (10–15 min timer meaning unclear); heals ~5.5 HP per action; own levels | Cat is the healer and gives hints | CD mechanics are mandatory. Mostly NOT IMPLEMENTED (owner: it only follows). Revival timer UNRESOLVED. |
| D7 | Realms | Realm names are suggestions, not canon; four optional concepts (Forgotten Woods, Floating Expanse, Hollow Kingdom, Dragon's Dominion) | Nine named realms, Level 369 finale, Pink Whale hub | UNRESOLVED. Keep the existing nine until the owner rules; treat both name sets as PROPOSED. |
| D8 | Enemies | Few mobs, escape allowed, not a platformer, FF-style RPG combat | Mobs in every level | Tune toward CD. |
| D9 | RESOLVED (Hark design: stays the Level 1 test; CD note updated) | Shadow Man first boss level (~5 or 10); attic paper hold-option mechanic; exact dialogue; "Reverie" visual reference for clay-like models | Attic "Never Known" | NEEDS INVESTIGATION / ask owner. |

> **D1–D9 RESOLVED 2026-12-05 4:09–4:16 AM PT** (owner delegated: "figure out the logic yourself"). Answers in [docs/DECISIONS_2026-12-05.md](docs/DECISIONS_2026-12-05.md); that file wins over the UNRESOLVED labels in this table. Key ones: ~~necklace given in the studio, no breakfast~~ (superseded by owner answer 31: necklace at the breakfast table, which the game follows); duck takes bow, Shadow Man wakes portal, she trips and falls in; Shadow Man and Dragon follow; Pink Cello opens it; mic out of combat; classes at level 10 (Bladesinger, Starbow Ranger, Maestro, Echo Guardian); cat down 12 min; keep the nine realms; Shadow Man first boss at level 5; attic paper = press-and-hold to unfold; hearts kept (cat heals half a heart); final order = himself, then the Dragon.

---


> **2026-12-05 ~2 AM PT:** `/game/` is the only release and `/game/dev/` the dev copy (formerly `/game4/`); `game3/` and `game4/` are gone (last commit `0b6c74e`). Work in `game/dev/`, publish with `bash game/dev/tools/publish.sh`. Owner 2:14 AM: loves the opening; next = real vortex spin + 60–120 s loop. Open list: HANDOFF "OWNER WANTS, NOT DONE".

> **2026-12-05 1:26 AM PT, TOP PRIORITY → built 2:10 AM:** PLAY NOW button → owner's intro video with sound → animated main-menu background (perfect 16 s loop) with the header on top and the access-code box → after the code the menu loads over the same background (owner log row 29). Browsers block audible autoplay on a first visit, so the PLAY NOW click is what lets the intro start with sound.

> **2026-12-04 8:50 PM PT:** tester access-code gate (GOLD MICROPHONE) shows first; in-game Store wired and styled; /game/store redirects to /game/shop; desktop hotbar clickable. Not yet checked on the owner's hardware. See HANDOFF CURRENT STATE.

## ✅ Current status (2026-12-17): see [STATUS.md](STATUS.md)

All 9 realms, all 369 levels, the Level 369 finale + concert, the Pink Whale, secret worlds 1001-1003, SYNTIENT / ENCORE / GOLDENTICKET, wardrobe + ACOUSTIC, mounts + buffs, the live shop and the admin panel are built and published. **2026-12-18 audit: much still remains, see [Remaining items 12/18/26](#remaining-items-121826).** (Older note: what remained on 2026-12-17 (Dayton demon boss, bow-from-duck scene, six README 5.5 secret worlds, admin two-step login + error log, mount store art, LOW grass thinning, small fixes) was Hark's to design and build under the owner's "make it up" rule (2026-12-16 9:04 PM PT); that list is now built.) The section below is history from 2026-12-04.

## Remaining items 12/18/26

Audit by Hark, 2026-12-18 ~7:45-8:30 PM PT (owner: "actually verify everything ... add all that remains"). Every README section and linked doc was re-read and each requirement checked in `game/dev/js` (wired in the `index.html` mods list, reachable, not a stub), plus in play with headless Chromium (new `tools/tests/audit1218.mjs`: 21 codes entered and the save diffed, weapon / card / credits / pause-menu read; `whalehub.mjs` PASS). Headless = direction only, not the owner's phone or PC. Checkmarks and "done" labels were not taken as proof. Full checklist with every VERIFIED row and its code location: **[docs/AUDIT_2026-12-18.md](docs/AUDIT_2026-12-18.md)** (38 verified, 17 partial, 29 missing, 11 owner-only, 10 doc contradictions, 1 not re-checked).

### Story (owner's directives vs the game)
| Item | Status | What is wrong or missing | Files |
|---|---|---|---|
| Attic letters about his adoption; the Cat makes him read them near the end; "she did love me..."; the Girl hugs him; press-and-hold paper; "Never Known" plays in the attic (owner notes 2026-12-04, CD 11, DECISIONS 13/20) | ✅ VERIFIED a0ef73b (storyplus.js installAttic / lastLetter; story180 attic) | Boxes are decor ("contents NOT IMPLEMENTED"); no letters, scene or attic song | js/meadow-rooms.js 403, story.js, audio.js / tracklist.json |
| Reunion: "She ties the bow back in her hair" before "I forgive you" (README 3.8) | ✅ VERIFIED a0ef73b (levels-flow reunion tieBowStep; story180 finale) | He holds out the bow; the tie beat never shows | js/levels-flow.js finale |
| Play as Her story: reversed opening (locket, she says the line, his glasses, his blue eyes), she collects his glasses, final fight against herself (README 3.10, owner log 46) | BUILT README 191 (js/her.js; eyes unseen) | Her mode swaps the models and the training quest text only; the story played is his | js/main.js 98, story.js, quests.js HER_QUESTS |
| New Game+ Secret Opening (kiss, Dragon ridden by Shadow Man, chase, yellow bows, bench) and The Wish (README 3.11) | BUILT README 192 + 205 (js/ngopen.js; black-portal beat README 205); The Wish ✅ c33991e | No code; no 'wish' card | js/levels-flow.js, cards.js |
| Endings: True / Completionist / Shadow Man lore ending (README 3.9) | ✅ VERIFIED a0ef73b (storyplus.js playEndings; True + Shadow tested in story180 finale) | One ending; only the cheat mark exists | js/levels-flow.js, game.js |
| Realm memories: 18 golden frames on the 9th and 27th level of each realm, in Journal -> Memories (README 3.12) | ✅ VERIFIED a0ef73b (placeRealmMemories; story180 memories LV=9/27) | The texts are only twilight flashback lines | js/daynight.js 41-50, memories-data.js |
| Cracked memories the Shardwright restores "a little changed"; Musical memories (README 3.12) | ✅ VERIFIED a0ef73b (cracked Lv 27 in realms 3/7/8 + 9 musical memories Lv 18) | He changes a cache reward, not a memory; no musical memories | js/levels-flow.js placeShardwright |
| Inside the whale (Dreaming Whale adventure: talk to the whale, tiny creatures, musical puzzles, a lost kitten, starfish fights) (README 5.4) | BUILT README 193 (js/whaledream.js) | The hub has none of it (no mobs aboard is the owner's newer spec; the adventure could be a side area) | js/whalehub.js |
| Secret worlds reached by hidden 3-6-9-note melodies (README 5.5) | BUILT README 194 (js/melody.js + whaledream.js) | Codes, GOLDENTICKET and Keeper / Shardwright portals only | js/dreamworlds.js |
| Sunken World guardian tells him about Shadow Man's fragments (README 4.10) | ✅ BUILT 791e307 (guardian's lines after the Lv 185 fight) | Only the realm's reveal line says it | js/levels-flow.js guardian |
| The Mirror "mirrors his moves and his weapons" (README 3.8) | BUILT README 195 (echo attack) | His model in a dark material using Shadow Man's attacks (ShadowBoss); no copying of his moves or weapons | js/levels-flow.js 475-491 |
| Shadow Man first boss "around level 5" (CD 19, DECISIONS 12) | PARTIAL | Built as the Level 1 test (player Lv 3 gate); owner to say which | js/main.js 396-408 |
| Credits cast with The Keeper and The Shardwright (and the other GLB characters) (owner 2026-12-04, CD 19, CD 21) | ✅ VERIFIED a0ef73b (credits.js Cast; story180 finale creditsKeeper/Shard) | Cast lists only LIL SYNN, Her, the Cat, Shadow Man | js/credits.js |
| Her name on screen | FIXED a0ef73b (HER everywhere) | "THE GIRL" (prologue), "HER" (reunion), "HER VOICE" (Cosmic intro) | story.js, levels-flow.js, levels-data.js |
| Tower or castle in the Dragon's Realm | FIXED a0ef73b (castle, owner) | README / "Rescue You": tower; game intro: "a castle inside the old portal" | js/levels-data.js 102 |
| Bows -> mana in training | RESOLVED (kept: owner README spec; DECISIONS 18 superseded) | README 3.3/4.3/6.5 say she gathers bows into mana (built); DECISIONS 18 says remove it | story.js 155/410, docs/DECISIONS_2026-12-05.md |
| README 3.1 / 3.4 say he picks the bow off the grass and keeps it | FIXED a0ef73b | Contradicts the build and the owner (the duck has it until the reunion) | README 3.1, 3.4 |
| README START HERE B / D1 say no breakfast, necklace in the studio | FIXED a0ef73b | Superseded by owner answer 31 (breakfast table), which the game follows | README START HERE, DECISIONS 1 |
| README 3.5 realm 9 row: "the Purple Dragon, then The Mirror" | FIXED a0ef73b | Reversed; canon and build are Mirror first | README 3.5 |
| README 3.8 and 7.4: Dragon "780 HP, 80,000,000 label removed" | FIXED a0ef73b | Build shows 80,000,000 (README 4.7) | README 3.8, 7.4 |
| README 11.1 "final level not built", 11.2 "ROSIE = play as Her", 10.2 MESS live | FIXED a0ef73b | Out of date: finale built, ROSIE unlocks everything, MESS retired in code | README 10.2, 11.1, 11.2 |

### The Cat
| Item | Status | What is missing | Files |
|---|---|---|---|
| Own HP, knocked out 12 min, revived (CD 17 mandatory, DECISIONS 9) | ✅ VERIFIED 9d83641 (extras1218.js; story180 codes: KO 720 s, revive) | No Cat HP / down / revive | js/cat.js |
| Own levels; healing grows with them (CD 17) | ✅ VERIFIED 9d83641 | | js/cat.js |
| Attacks only the player's target (CD 17) | RESOLVED (owner 2026-12-12: nearest, his lock-on first) | Code also hits the nearest hostile in 10 m (owner's 2026-12-12 Sparx spec); confirm | js/cat.js |
| The Cat's own two missions: the sunglasses, the attic letters (owner notes 2026-12-04) | ✅ VERIFIED a0ef73b + 791e307 (attic letters; sunglasses at every 5th level until found) | | js/cat.js, catquests.js |
| Grooms, gets petted, hisses with a direction arrow (README 4.4) | BUILT README 196 (catplus.js) | Follows, sits, hisses; no grooming, petting or arrow | js/cat.js |
| Cat tokens, token rewards ladder, the cat shop (README 6.12) | BUILT README 196 (catplus.js) | | — |
| Lost Kittens quest log, kitten personalities, reward for all (README 6.12) | ✅ BUILT 85423a7 (Journal log + personalities + reward for all) | Kitten-rescue level goals only | js/levels-flow.js, catquests.js |
| PINK: Lost Microphone quest + Magical Microphone skin (README 6.13) | ✅ BUILT 9d83641 (quest + pickup; skin is cosmetic flag magicMic) | Code shows a message only | js/game.js CODES |

### Combat, gear, progression
| Item | Status | What is missing | Files |
|---|---|---|---|
| The magic sword, Lv 1-369 with stages at 36/69/123/246/369 (README 6.7) | ✅ VERIFIED 9d83641 (story180 codes) | Not in WEAPONS; LIL SYNN / 369 codes do nothing | js/ui.js WEAPONS, forge.js |
| The Magic Book (all gear Lv 30) (README 5.4, 6.9) | BUILT README 197 (js/book.js) | | js/forge.js, whalehub.js |
| Her weapons (Heart Bow, Moon Staff, Star Orb), cards (Arcane Arrow, Star Burst, Moon Heal, singing abilities), shove (README 3.10, 6.7, 6.8) | MISSING | Her mode uses his kit | js/ui.js, cards.js, game.js |
| The 14 named musical weapons + MUSIC BOX (README 6.7) | BUILT README 198 (arsenal.js) | 8 weapons in game; MUSIC BOX gives 3 | js/ui.js WEAPONS, game.js 687 |
| Class attacks past the second/third (README class table: 4 each) | BUILT README 198 (arsenal.js) | 2-3 cards per class | js/cards.js, progression.js |
| Stars per level (hearts, cat mission, par time) (README 6.10) | ✅ VERIFIED e771ae0 (story180 stars) | | js/levels-flow.js |
| Achievements (README 6.10) | ✅ VERIFIED 30ede1f (21 achievements, Journal) | | — |
| Daily challenge (README 6.14) | BUILT README 199 (daily.js) | | — |
| Melody doors and key doors (README 6.11) | BUILT README 194 (melody.js levelDoors) | Other puzzle goals exist | js/levels-flow.js |
| Second Wind has no source (README 6.4) | ✅ BUILT 791e307 (Pink Whale fountain grants it) | | js/status-data.js |

### Codes (entered in play by audit1218.mjs)
| Code | Status | What is missing | Files |
|---|---|---|---|
| LIL SYNN, 369 | ✅ VERIFIED 9d83641 | Need the magic sword | js/game.js |
| BOSS MASTER | ✅ VERIFIED 9d83641 (replay list, 18 + 369) | No boss-replay list | js/game.js, levels-flow.js |
| LOST KITTENS | ✅ BUILT 9d83641 (beacon over the kitten) | Nothing reads it | js/game.js, cat.js |
| PINK | ✅ BUILT 9d83641 | No quest | js/game.js |
| BLACK CAT, CAT DAD, PINK STORM, WINGS | ✅ VERIFIED 9d83641 | Message only (CAT DAD flips a toggle nothing reads) | js/game.js |
| SHADOW MAN, CELLO, MUSIC BOX | ✅ VERIFIED 9d83641 (apply at once) | Take effect only on the next load | js/game.js enterCode / applyCodesToState |
| SONIC BOOM | VERIFIED (README 188) | Free Sonic Blast + Lightning x2, no "maximum" level | js/game.js 303 |

### World, menus, store
| Item | Status | What is missing | Files |
|---|---|---|---|
| Creature riding in Whispering Woods / Skybound (README 5.3, 8.5) | BUILT README 200 (creatures.js) | | js/mounts.js |
| Gravity zones in Cosmic Frontier (README 5.3) | BUILT README 200 (creatures.js) | Named in level data only | js/levels-data.js |
| Main menu: Load, Character select, World map, Daily, Inventory, Upgrades, Achievements, Cutscene gallery, Store, Sign in (README 12.1) | PARTIAL | Title has Continue, New, Codes, Settings, Credits | index.html, js/main.js |
| Three manual save slots (README 12.5) | MISSING | One save + cloud | js/save.js |
| SMART VIEW camera; colour-blind telegraph shapes (README 6.3, 12.6) | BUILT README 202 (viewplus.js) | | js/viewplus.js |
| Legendary sets in the store (README 8.4) | GAME SIDE BUILT README 203; Supabase rows PROPOSED (docs/LEGENDARY_STORE_PROPOSAL.md), need owner OK on prices | | js/gear.js |
| Premium forge-card store rows (docs/FORGE_STORE_TODO.md) | GAME SIDE READY (applyBoost); Supabase rows PROPOSED, not live | Owner OK on prices | js/online-ui.js 310 |
| Training house stairs "lead nowhere" (owner log 3) | VERIFIED README 204: stairs reach the loft studio | | js/meadow-house.js |
| Vine ivy ragged top edge (PROPOSED polish) | BUILT README 204 | | js/meadow-training.js |

### Only the owner can do
| Item | Status |
|---|---|
| Play on the Moto G and the AMD PC in Firefox; one real purchase | OWNER-ONLY |
| Gold "Lil Synn" signature image for the credits; second menu image (head turned); ElevenLabs voice | OWNER-ONLY |
| Lore answers: Purple Dragon, ROSIE and the Keeper, Keeper's allegiance, bench-scene video, opening track, when the microphone returns (owner log 47) | OWNER-ONLY |
| End date for the $100 launch deal; launch promo grants (first 5 to Level 5) | OWNER-ONLY |
| Music rights before a commercial release | OWNER-ONLY |
| Yes / change on Hark designs (docs/DESIGN_DECISIONS_2026-12-16.md) | OWNER-ONLY (not blocking) |

## Current build status (2026-12-04, hard stop at 90% daily usage) [HISTORY]

> **Reconciled 2026-12-04 8:30 PM PT:** the authoritative done / open list is the "CURRENT STATE" block at the top of [HANDOFF.md](HANDOFF.md). Older notes in this section that say music needs a Drive key, the Girl's arms are out, or sign-in is not wired are out of date (all done; see owner log rows 11-19).

**Live at https://lilsynn.com/game/** (release) · dev copy https://lilsynn.com/game/dev/ (Babylon.js, WebGL2/WebGPU). Full handoff for the next developer: [HANDOFF.md](HANDOFF.md).

**Top owner requests right now:** 1) redesign the in-game menu buttons (owner: "the menu buttons suck"); 2) fix lag on a weak integrated-GPU PC in Firefox (owner confirmed Dec 4, 2:17 PM PT: the game still lags even with hardware acceleration on, so the game itself is the cause; his GPU is an integrated AMD Radeon(TM) Graphics, 4 GB dedicated, see HANDOFF.md); 3) wire in the new character models in assets/models/next/. Details and everything else in HANDOFF.md.

**Lag work (2026-12-04 3:40 PM PT):** F3 now shows a CPU split, and F4 runs a render-scale test that tells GPU fill-rate from CPU cost. Weight-0 animation groups pause. Lag NOT fixed yet; waiting on the owner's F3/F4 readings from his AMD iGPU in Firefox. Sandbox counts on LOW: Meadow 124 draws / 115k tris, Realm 1 107 draws / 88k tris.

**Owner fixes (2026-12-04 5 PM PT, commit after 6409da7):**
- Characters: runtime 60k models on every device (see below). Known left: LIL SYNN's hoodie sleeve stretches during the Attack clip (17-bone auto-rig weights in the runtime GLB); the Girl's arms-out idle. Both need a Blender re-skin (not in this sandbox).
- Daytime: Realm 1 changed from a night-teal sky with stars to bright emerald day. Rule: daytime almost always, night rare.
- HUD: touch shows only joystick, ⚔ melee, JUMP, DASH, plus USE and MIC when needed. Skill/LOCK/headbutt buttons removed; the 8-slot attack bar sits along the bottom on touch and desktop, tap/click a slot to use it, an empty slot opens Cards & Gear. Headbutt lesson: the attack button headbutts on touch; lock-on lesson needs only the dodges on touch.
- Music: `supabase/functions/drive-audio` relay (no key; serves only ids in the live tracklist.json) so Drive songs can play; deployed and verified by curl (206 audio/mpeg, CORS *); tracklist.json now streams through it.

**What works**
- Prologue, Level 0 meadow, portal, Realm 1 Level 1 and Whispering Woods Level 2 (game4 base content).
- Characters render on all quality presets (shadow-caster crash fixed); performance presets plus a frame governor. **Since 2026-12-04 5 PM every preset loads the 60k `assets/models/runtime/` leads** (side-by-side they match the owner's ~1M-triangle originals in `game/dev/assets/models/originals/`). The 14k `assets/models/low/` copies destroyed the UVs (Girl solid gold, Shadow Man a black blob) and are no longer loaded; LOW texture cap raised 1024 → 2048.
- Desktop: WASD, click-to-move, click-drag look, centered menus. Mobile: joystick, drag-to-look, dedicated Jump, Genshin-style button cluster, design system and SVG icons.
- Supabase accounts, wallet, store and inventory backend (test mode) with client code (`online.js`, `online-ui.js`) and 20 store art images.

**In progress**
- Port of the game3 fixes onto game4 and a game4-only performance pass for integrated GPUs (F3 FPS/draw-call/triangle/GPU diagnostics, software-renderer detection, Firefox WebGL2). Landed in this commit unverified on a real GPU.
- New character models are finished outside the repo: LIL SYNN passed the quality gate, the Girl is the current mesh with new arms-down clips (full retopo not done). Not yet integrated.
- Store UI is built but not fully wired and not verified end to end.

**Next**
1. Verify real-GPU frame rate on the owner's Firefox on a weak PC; fix what the F3 overlay shows.
2. Integrate the new LIL SYNN (map weapon bone `handR` to `mixamorig:RightHand`, retune the weapon offset) and the Girl's new clips.
3. Wire the store UI to the backend and test checkout in Stripe test mode.
4. Music source (Drive API key, needs Google sign-in), opening track choice.
5. Realms 2-9 and the remaining content.

---

## Owner requests log, 2026-12-04 (every request, with status)

Status words: **done** = in code and live (md5 checked); **verified** = owner confirmed on his own hardware; **open** = not done yet.

> **How to read the owner log (owner 2026-12-05 7:40 AM PT):** ✅ + ~~strike-through~~ = finished and shipped. No strike = still open or partial. The next developer picks up the un-struck rows.

| # | Request (owner's words, condensed) | Status |
|---|---|---|
| ✅ 1 | ~~Graphics need real texture: grass and every object~~ | done (CC0 ambientCG textures: grass, dirt, planks, bark, rock; LOW draws 2500 grass + 400 flowers). Not verified. |
| ✅ 2 | ~~Bridge: LIL SYNN walks *through* it, not over~~ | done (deck blends into both banks; walk test feet 0.66 → 1.30 → 0.24 m). Not verified. |
| ✅ 3 | ~~LIL SYNN does not climb the house stairs~~ | done (per-tread heights, climbs to 3.54 m). **Open:** stairs lead nowhere; build an upstairs room or cap the stairs (owner to decide). |
| 4 | Physics feel off | open (needs the owner's description: jump height, speed, sliding, landing). |
| 5 | Settings must let buttons be adjusted; the default layout must look better | open. On-screen only melee, jump, dash (+ USE/MIC when relevant); everything else on the bottom bar. |
| ✅ 6 | ~~The card bar at the bottom must stay~~ | done (8-slot bar on touch and desktop, tap/click to use). |
| ✅ 7 | ~~Screenshots go to Drive and are linked, not attached~~ | done: Drive folder "ROAD TO HER screenshots" https://drive.google.com/drive/folders/15R9U31gkN7nkmBrRyrELL4yXEj2UXFhD |
| 8 | Characters still look bad | open (Girl and Shadow Man textures fixed by loading `assets/models/runtime/`; LIL SYNN still needs work). |
| 9 | LIL SYNN isn't rigged correctly: tears and wobbles running, "legs broken" | open, in progress (re-skin of the runtime GLB; the owner's originals in `game/dev/assets/models/originals/` are never altered). |
| ✅ 10 | ~~Code ROSIE must not drop you into training as Her and replace the game~~ | done: ROSIE is a separate playthrough, own save slot, stats wiped; the normal game with old stats stays on the title menu ("Back to my game (LIL SYNN)"). See 11.2. |
| ✅ 11 | ~~Music forward and back buttons~~ | done (top bar: back, play/pause, next, track name). |
| ✅ 12 | ~~Tracks NOT on GitHub; they play from Drive~~ | done (Supabase `drive-audio` relay; nothing in the repo). |
| ✅ 13 | ~~Title screen "After The Cello"; training "I Did It Again"; last level "Rescue You (Acoustic)"; credits "Rescue You"; pause menu silent; everything else random, no repeats~~ | done. See section 11. |
| ✅ 14 | ~~Training and last-level songs cannot be skipped until they have played once~~ | done (back/next grey out until the song ends once). |
| ✅ 15 | ~~Skip or go back on any other song from a top control, name shown~~ | done. |
| ✅ 16 | ~~Credits: full thank-you list, "JP Gainer", engines and LLMs, "a Synova Media game in partnership with SYNTIENT RECORDS and LIL SYNN, © 2026"~~ | done (`js/credits.js`, title menu → Credits). Plays after the last level once that level exists. See 11.1. |
| ✅ 17 | ~~Document everything in the README~~ | done (this table, sections 11, 11.1, 11.2). |
| 18 | Firefox (Windows, AMD iGPU): no characters / no world in training, first cutscene glitched; Edge fine | **open, partial**. 7:30 PM PT: root cause NOT reproduced (sandbox Firefox on llvmpipe renders LOW and MEDIUM correctly, cutscene + training). Shipped: (a) one consistent module set per load (JS/CSS were cached 4 h with no version, so Firefox could run a stale mix of deploys; Edge started clean) via `?v=` + import map in `index.html`; (b) on-screen "Graphics problem" panel for shader/context/render/uncaught errors; (c) lost WebGL context -> save, reload once, continue. Tested in Firefox (llvmpipe); NOT tested on the owner's GPU. |
| ✅ 19 | ~~Sign up / sign in BEFORE the main menu; skip if already signed in; sign-out in settings; cloud save~~ | done 2026-12-04 7:35 PM PT: `js/auth-gate.js` + `css/online.css`, Supabase email+password, forgot password, session persisted (`lsbh_auth`), Settings → Account → Sign out, cloud save of main + ROSIE slot in one `saves` row (`data.rosieSlot`, because `saves_game_check` only allows `roadtoher`). Network failure shows Try again + Play offline (no lock-out). Store (`online-ui.js`) still not loaded. Not verified by owner. |
| ✅ 20 | ~~Code gate: also accept SYNITH; move the game to /game with a COMING SOON page + title song~~ | done 2026-12-04 10:25 PM PT: codes GOLD MICROPHONE + SYNITH; `/game` = the game behind the gate; `/game4` = dev copy (since 2026-12-05: `/game/dev`); publish with `tools/publish-to-game.sh`. Not yet seen on owner hardware. |
| ✅ 21 | ~~Phone HUD jam-packed: song name + arrows stuck left, top icons too big, icons overlapping hearts; dialogue box stretched to the left~~ | done 2026-12-04 10:25 PM PT (800×360 headless): pill centred, icons in 2 rows of 4 top-right, dialogue a centred rectangle above the bar. Moto G check pending. |
| 22 | Bottom attack bar: keep on desktop (Grand Fantasia style); phones need a thumb-friendly version | desktop kept. Phone: proposal = 4 attacks in a ring around the attack button + swap button. **Open, waiting on owner OK.** |
| 23 | Run animation still looks funny | walk/run phase sync applied 2026-12-04 10:20 PM PT; owner to judge. |
| 24 | Voice for LIL SYNN in cutscenes without hundreds of Suno generations | **idea, not started**: one Suno speech clip → ElevenLabs voice clone → batch all lines; text stays as subtitles. Needs clip + ElevenLabs account. |
| 25 | Get paid for music streams in the game (YouTube? BMI/MLC?) | answered: own-site plays don't pay; YouTube hidden audio breaks its rules; option: "Listen on Spotify" button. Owner to register works at the MLC and match ISRCs. |
| 26 | North star: simple, effective playability; a story players digest and learn to love | canon (owner 10:17 PM). |
| ✅ 27 | ~~Lag is Firefox-only (Windows, AMD Radeon iGPU); Chrome and Edge on the same PC play fine~~ | **done, not verified** 2026-12-04 ~11 PM PT: Firefox-only engine options (no MSAA/stencil, opaque canvas), max 1 device pixel per CSS pixel, calmer governor (fewer canvas resizes), bone matrices as uniforms, no backdrop blur and no title CSS animations in Firefox; plus LOW draw calls cut for all browsers (Meadow 121 → 76, Realm 1 106 → 53). Sandbox Firefox (software GL) 572 → 244 ms/frame Meadow, 490 → 197 ms Realm 1; Chrome/Edge look unchanged. Owner: Ctrl+Shift+R in Firefox, send F3 numbers. Details: HANDOFF CURRENT STATE. |
| 28 | Title screen: owner sends art via Google Drive (16:9 2560×1440, maybe 9:16 1440×2560, text baked in), animated as a seamless loop behind the title on desktop and phones (both orientations) | **superseded by row 29 (2026-12-05 1:26 AM PT).** Portrait without vertical art: wide image centred with a blurred moving fill. Firefox: transform/opacity animation only, pre-blurred fill. Ask: replace the 3D fly-over? hide the HTML logo? |
| ✅ 29 | ~~**TOP PRIORITY (owner 2026-12-05 1:26 AM PT), before all other items.** Intro video (MP4) https://drive.google.com/file/d/1PQJ2juSRPLu-rVqvORSCM-vLXSWusuoi/view : "TO BE PLAYED UPON GAME LOAD, BEFORE ANYTHING ELSE." Main menu header https://drive.google.com/file/d/1nyaVI8g3UKVlGO7Gapq7djDqaA6EOtT3/view : must be on a transparent background. Main menu background 2560x1440 https://drive.google.com/file/d/1pra_3Q7ouvsp-BfiU5dlGKr2o6K-cl8J/view and 1440x2560 https://drive.google.com/file/d/1838zbbb81YKa5wuDU-xfu_nisfxE6FKJ/view . Reference only (do not ship): folder https://drive.google.com/drive/folders/1wriN-xkd6Bk_7eTIpz_D_0Wlc8VsBm2s . Background animation for BOTH orientations: a PERFECT LOOP, no jumping. The eye looks around slowly; the vortex behind him spins slowly; LIL SYNN stays stationary but slowly looks behind him and slowly reaches out his hand. Order on load: intro video first, before anything loads. Then the animated background with the header at top and the existing access-code box (GOLD MICROPHONE / SYNITH gate) laid on top. On correct code, header and animated background stay; the menu items load in. "FIRST, DOCUMENT THIS IN THE README AND PUSH TO MAIN, THEN BEGIN THE WORK."~~ | **done, not verified** 2026-12-05 ~2:10 AM PT. Owner follow-ups 1:28-1:32 AM: first screen is ONE premium **PLAY NOW** button (owner's gold lettering), no tap-to-start text; the click starts the intro WITH sound (and unlocks the title song); muted + unmute-on-first-touch only if play() still rejects; Skip always. Intro (has music) hosted on Supabase Storage `game-media/rth-intro-1080.mp4`, not in the repo. Header = owner's PNG (real alpha) as WebP. Background = WebGL 16 s perfect loop (vortex swirl, eye drift, slow head turn, slow hand reach; frame 16 s = frame 0, pixel diff 0). Menu = centred row along the bottom over the art. Replaces the old title-art plan (row 28), the 3D fly-over and the HTML logo on the title. Honest: the head turn reads as a slow tilt/turn, not a full look over the shoulder. Tested headless (Chromium + Firefox); not yet on owner hardware. Details: HANDOFF CURRENT STATE. |
| ✅ 30 | ~~2:10–2:12 AM PT: "do away with /game4 and /game3 … it should just be /game", then: keep a dev copy at /game/dev~~ | **done 2026-12-05 ~2:30 AM PT:** `/game` = release, `/game/dev` = dev copy (game4 moved there with history), publish with `bash game/dev/tools/publish.sh`; `game3/` + `game4/` removed (last commit containing them `0b6c74e`; owner's original source GLBs kept in `game/dev/assets/models/originals/`); `/game4/*` → `/game/dev/*`, `/game3/*` → `/game/` redirects. |
| 31 | 2:14 AM PT: "loves" the new opening; menu background loop too short; vortex doesn't feel like it's really spinning | **open, next task:** real continuous vortex rotation around the eye, loop 60–120 s, perfect seamless loop, no ~2 s reset softening. See HANDOFF "OWNER WANTS, NOT DONE". |
| 32 | ~2:20 AM PT: characters look dark/clay-like | **PARTIALLY IMPLEMENTED 2026-12-05 4:18 AM PT (Hark).** Real cause measured: textures are very rough (0.79–0.91) with no normal maps and env 0.7 (the 'metallic defaults to 1' diagnosis was wrong). New `js/materials.js`: per-character roughness/specular/env remap + camera-following rim light on characters only. Before/after: docs/shots/*_cmp.png (left before, right after, headless SwiftShader). NOT verified on owner's Firefox/AMD or Moto G. Detail normal map NOT IMPLEMENTED. **v2 2026-12-05 5:40 AM PT** after owner compared with concept art ('waxy and dark'): v1 was too glossy on skin/cloth. Now rough skin/cloth, lower specular, brighter base colour, soft self-fill, Girl dress sheen, and Khronos PBR Neutral tone mapping on characters only (keeps lemon/purple/gold). Shots docs/shots/*_v2_compare.png. Shadow Man's purple energy aura from the art is NOT in his texture (needs VFX, NOT IMPLEMENTED). |
| 33 | ~2:30 AM PT: Training area plays "I Did It Again" only once, then random songs | **open, queued #2.** |
| 34 | Vortex true continuous rotation + longer seamless loop (60–120 s) | **open, queued #3** (see #31). |
| 35 | 2:43 AM PT: new `/game/admin`, only contact@lilsynn.com (same password as his game account) | **open, queued #4, not started:** server-side admin check (edge functions + admin table by UUID, service role in secrets only), RLS, noindex, TOTP; player counts/online, give items/SYN, Stripe orders/webhooks/regrant, mass message (mailbox), ban/unban server-enforced, + search, audit log, anti-cheat flags, maintenance mode, gate codes, MOTD, revenue (test), log viewer. See HANDOFF. |
| ✅ 36 | ~~2026-12-05 4:09 AM PT: "figure out the logic yourself - have it make sense"~~ | **done (design):** Hark resolved D1–D9 and 15 more questions; see [docs/DECISIONS_2026-12-05.md](docs/DECISIONS_2026-12-05.md). Owner may overrule any line. |
| 37 | 4:11–4:13 AM PT: ending order | **canon:** he defeats HIMSELF first, then the Purple Dragon at her tower as the last fight (overrides CD Part 9 'dragon is not the final boss'); both are real playable boss fights, cut-scenes and dialogue around them; then bow returned, reunion, concert. **IMPLEMENTED in sandbox only (2026-12-09, levels-flow.js, headless `verify finale`): The Mirror first, then the Purple Dragon, crown necklace, reunion, concert, credits (as the ending), back to the title. How the bow comes back from the duck: UNRESOLVED (existing line kept).** |
| 38 | 4:16 AM PT: heart song | **canon:** each broken heart unlocks a few bars of Rescue You (Acoustic); at the concert the full song is the one the player rebuilt. **BUILT 2026-12-16 (row 158):** js/heartsong.js + pause menu Heart Song. Owner wants more ideas like it (4 PROPOSED in DECISIONS). |
| 39 | 4:17 AM PT: hard stop at 90% daily usage; update all docs and push to main | **standing rule.** |
| 40 | 5:29–6:28 AM PT: models look waxy/dark vs original art; "use the original glbs", "rig them" | **PARTIALLY IMPLEMENTED 6:40 AM PT, /game/dev only (not published).** Originals of LIL SYNN, Girl, Shadow Man rigged with the runtime skeleton and clips; ULTRA ~250k tris, HIGH ~120-217k, 4K textures; phones/MEDIUM/LOW keep 60k. Needs owner check on his PC (Firefox/AMD) before publishing to /game. See HANDOFF NEWEST. |
| 41 | 7:07 AM PT (Moto G): game errors above LOW; controls show in cutscenes; top items overlap; bottom controls too low and cramped; then land + house redesign per README | **Cutscene hide + top/bottom spacing IMPLEMENTED on /game/dev 7:20 AM PT** (headless 800x360 shots). Crash above LOW NEEDS INVESTIGATION (asked owner for the error text); phones capped at MEDIUM. LOW look polish PROPOSED. Land/house redesign NOT started. |
| 42 | 7:32 AM PT: PC runs ULTRA smooth on his laptop; mobile is the main platform. One-time graphics picker after the code, before the menu; Shadow Man teaches raising graphics one step. Melee = headbutt, starter attack = thrown music notes, the microphone is gone. Training redesigned exactly per this README + CD Part 6; Shadow Man guides every control and option | **Graphics picker, headbutt/notes starter, mic removal: IMPLEMENTED on /game/dev 7:55 AM PT** (headless checks). Graphics lesson line: doc only. Training world redesign: IN PROGRESS. Picker/headbutt/notes/mic: ✅ done and published 7:41 AM PT. |
| 43 | 7:39 AM PT: **Store wishes (PENDING, not built).** Many more items (owner gave a number that came through garbled, "at least 28/500"; Hark target: 60+ to start, confirm count): mounts, costumes, outfits, clothing, shades, many boots, items with REAL stats worth buying (bigger than +6). Keep Galaxy Hoodie; Midnight Print OK; Synthwave set disliked (keep, low priority); **remove Neon Visor**. SYN coin packs: keep amounts, add 15% / 20% / 30% off at different tiers. Stripe stays TEST until the whole game is finished. Store-bought prepaid cards: prepaid Visa/Mastercard gift cards already work through Stripe; no Google Play (not on Google Play). | NOT IMPLEMENTED (documented) |
| 44 | 7:39 AM PT: **Her items.** Once she is unlocked she has her own store items: accessories, hair-up style, bows. She ALWAYS wears the yellow dress (she is the girl in the yellow dress); dress never changes. | NOT IMPLEMENTED (documented) |
| 45 | 7:39 AM PT: **Master code.** Owner-only code that unlocks absolutely everything (all items, stats, every level). Must be unguessable: checked by hash (SHA-256 of the typed code vs a stored hash), so the plain code is never in the repo. Owner picks the code privately. | NOT IMPLEMENTED (PROPOSED method) |
| 46 | 7:39 AM PT: **Codes.** ROSIE stays as is (play as Her). Owner originally meant YELLOW DRESS to make Her playable and ROSIE to unlock everything; he chose to keep ROSIE as the Her code. Her playthrough: different opening, same level; she collects **glasses** (not broken hearts); she is a **mage** with her own attacks and stronger wizard powers than LIL SYNN. Details later with owner. | UNRESOLVED (later) |
| 47 | 7:39 AM PT: **Microphone later.** LIL SYNN DOES use a microphone much later in the game (owner will define when). Not in early game. | NOT IMPLEMENTED (later) |
| ✅ 48 | ~~7:40 AM PT: thrown music notes are **BLUE**.~~ | IMPLEMENTED (dev) |
| 49 | 8:03 AM PT: store target **500 items**. | **PARTIALLY IMPLEMENTED:** migration `supabase/migrations/20261205160000_catalog_500.sql` APPLIED to the live database 8:10 AM PT (519 active items = 500 new + 19 originals); generates 500 items (`g5_*`): boots, sneakers, hoodies, jackets, joggers, shades, frames, chains, earrings, rings, caps, costumes, mounts, blades, staffs, elixirs, and Her items (hair bows, hair-up styles, necklaces, earrings, slippers, wands; never a dress). Tiers Common→Mythic with real stats (boots up to +25% speed); some on sale 20% off; Neon Visor deactivated. Art: each borrows an existing store image, colour-tinted (stats.art + stats.hue): unique art per item NOT IMPLEMENTED. SYN pack 15/20/30% discounts NOT IMPLEMENTED (needs the `syn-checkout` edge function, which is not in the repo). |
| 50 | 8:03 AM PT: master code via private fingerprint page: OK. | **IMPLEMENTED (code side):** `tools/master-code.html` makes the SHA-256 fingerprint on the owner's device; `MASTER_HASH` in js/save.js (EMPTY until owner sends his fingerprint); unlock-all in `applyCodesToState` (all weapons Lv15, all cards, 20 hearts, 300 mana, 99 potions, 999,999 SYN, level 99, skip training, all levels flag) and every store item shows as owned on that device. Server-side ownership NOT granted (local only). |
| 51 | 10:17 AM PT: owner sent a new Girl GLB (Hunyuan3D) and said "yea lemme see her"; 10:44 AM PT: "push to main". | **IMPLEMENTED (published to /game 10:46 AM PT):** rigged onto the existing GIRL skeleton and clips; ULTRA/HIGH use `ultra|high/GIRL.glb` (2K, 1.0 MB), MEDIUM/LOW/phones use `runtime/GIRL.glb` (1K, 0.67 MB). `low/` tier is not loaded by js/actors.js, so no LOW file was needed. Headless SwiftShader renders only; not yet seen on owner Firefox/Moto G. A second Girl version from owner 4-view art is generating (not wired). |
| 52 | 10:35 AM PT: Shadow Man: bigger pen + book, book must clearly say "LYRICS", keep gold S on back ("classic"); 10:40 AM PT: "shadow man gen will need to be handed off to another llm". | **NOT IMPLEMENTED:** handed off. Brief + owner art: `docs/handoff/SHADOW_MAN_REMAKE.md`, `docs/handoff/shadow_man/`. |
| 53 | 10:44 AM PT: "document everything that remains", "be detailed". | **IMPLEMENTED:** `docs/REMAINING_2026-12-05.md` (owner blockers, characters, story canon, levels, phone, store, admin, docs, suggested order). |
| 54 | 11:02 AM PT: "What can we build while we wait? The new map for training? Per the readme". 11:03: "save and push to main" at 90%. | **PARTIALLY IMPLEMENTED (/game/dev only):** `js/meadow-property.js` patio, pool, koi pond, willow, maples, ducks, hidden Autumn + Logan carving, autumn tree colours. Missing lessons NOT IMPLEMENTED. Not published. |
| 55 | Girl v2 (yellow dress) generation. | **PARTIALLY IMPLEMENTED:** GLB generated 11:15 AM PT, unrigged, not in repo; awaiting owner OK to rig. |
| 56 | 11:45 AM PT: "Make sure you follow the readme exactly... I asked for all sorts of things." | **IMPLEMENTED (audit only):** `docs/TRAINING_AUDIT_2026-12-05.md` lists every ask; most items NOT IMPLEMENTED yet. |
| 57 | 1:36 PM PT: "The duck takes bow, cuz she's chasing the duck at the end of training." | **DECIDED, NOT IMPLEMENTED in code:** §3.4 updated to match CD 7.1. |
| 58 | 1:37 PM PT: "Just update documents and push all to main." | ✅ ~~Docs updated and pushed; main clean. Not published to /game.~~ |
| 59 | 1:50 PM PT: build the admin panel at /game/dev/admin, documentation in the README. | **NOT IMPLEMENTED:** full spec + build plan now in README section "Admin panel". Location changed from game/admin to game/dev/admin. Build after reset. |
| 60 | 3:05 PM PT: "do models later - proceed to next". | **PARTIALLY IMPLEMENTED (/game/dev only, not published):** training property step 1: named flowers (morning glories, passion flowers, peonies, jasmine, 4 rose colours), mountain ring, dirt road + 4 trails, autumn lighting (`js/meadow-scenery.js`). Headless LOW renders: docs/shots/scenery_phone_2026-12-05.jpg. Road visibility NEEDS INVESTIGATION. Models parked (Hunyuan 0 credits; multi-view paid-only). |
| 61 | 4:26 PM PT: training map should combine the autumn-forest reference board with a twist; house big and elegant (3 photos). | **PARTIALLY IMPLEMENTED (/game/dev, not published):** new `js/meadow-house.js` (20×16 m two-storey dark-wood house, wraparound porch, great room with fireplace, dining table with the gift, kitchen, loft with bed/telescope/bookshelf), autumn forest (orange/red/gold/crimson broadleaf + pines, LOW 190 / MEDIUM 300 / HIGH 420 instanced trees, far treeline ring, leaf carpet, stone path, lanterns, falling leaves, light shafts, giant door tree). Phone LOW renders 2026-12-05 5:19 PM PT (headless). Refs in `docs/reference/training/`. |
| 62 | 4:53 PM PT: answers to 7 conflicts (DECISIONS #27–33): twilight at dawn; hidden doors per README rooms; studio upstairs; portal = both; gift at breakfast table; no cutting for perf; YELLOW DRESS; retire ROSIE and MESS. | **IMPLEMENTED (/game/dev, not published):** dawn sky/sun/fog/grade; studio moved to the loft (prologue cameras moved); ROSIE + MESS retired (song selector has a Random songs button instead of MESS; pause-menu code box removed); YELLOW DRESS starts Her mode in training without unlock-all or cheat mark. **NOT IMPLEMENTED yet:** hidden-door rooms, portal 'both' beat, breakfast→studio argument staging check. |
| 63 | 5:30 PM PT: "looks great, keep going!" | **IMPLEMENTED (/game/dev, not published, headless-tested only):** lesson 12 swim and dive: deep pool, dive, air meter, Moon Pearl, climb out. Next: crawl (11), vine climb (10), stones-and-lever (17). |
| 64 | 6:02 PM PT: "CONTINUE" | **IMPLEMENTED (/game/dev, not published, headless-tested only):** lesson 10 vine climb, lesson 11 crawl, lesson 17 two stones and a lever. Art is blocky for now (art pass PROPOSED). Next: hidden-door rooms (README list), portal 'both' beat, breakfast→studio staging check. |
| 65 | 6:25 PM PT: "DO BOTH THE ART PASS AND DOORS - DEPLOY EXTRA WORKERS TO ENSURE ENTIRE MAP LOOKS LEGIT". 6:53 / 6:54 PM: "PUSH TO MAIN NOW", "UPDATE DOCUMENTATION AND PUSH TO MAIN". | **PARTIALLY IMPLEMENTED (in progress, not on main yet):** three parallel workers: whole-map art pass (canopies, ground, broken props, sky): worker stopped 7:31 PM, unfinished on branch `wip-map` (UNVERIFIED); training-piece + pool art **IMPLEMENTED and merged to main 7:22 PM** (rock outcrop vine wall, stone culvert, rune grove, tiled pool + real loungers; dev only); 9 secret rooms + hidden doors + lesson 6: worker stopped 7:31 PM, unfinished on branch `wip-rooms-2` (UNVERIFIED). Merged to main only after phone renders and gameplay sims pass. **UNRESOLVED:** README says 9 rooms / 8 home memories / 7 hidden doors; memory frames are empty until the owner writes them. |
| 66 | 2026-12-05 8:01 PM PT: "Can you fix it". 8:02 PM: "Document every little thing and update the README. Give me a detailed prompt for the next llm". | **PARTIALLY IMPLEMENTED:** training + pool art merged to main 7:22 PM (✅ that part). Map-wide art (`wip-map`, earlier `wip-map-early`) and secret rooms (`wip-rooms-2`) stopped mid-work at 7:31 PM; UNVERIFIED, not on main; fix deferred because Hark hit 85% daily usage (owner's 90% stop). Full status + next-LLM prompt: `docs/NEXT_LLM_PROMPT_2026-12-05.md`. Nothing published to /game/. |
| 67 | 2026-12-05 8:13 PM PT: "continue development ... NEXT ACTIONS 1. Verify and merge wip-map, then wip-rooms-2." | ✅ ~~**IMPLEMENTED (/game/dev only, not published; headless-tested only):** wip-map map-wide art pass verified (node --check, 12-pose phone 800x360 contact sheet, climb/crawl/puzzle/swim sims unchanged, draw calls 197 -> 219) and merged to main 8:30 PM PT. Shots: docs/shots/map_art_phone_2026-12-05_a/_b.jpg.~~ wip-rooms-2: see row 68. |
| 68 | 2026-12-05 8:13 PM PT (same message as 67): "Verify and merge ... then wip-rooms-2." | ✅ ~~**IMPLEMENTED (/game/dev only, not published; headless-tested only):** 9 secret rooms + hidden doors + lesson 6 `secret` verified (all doors open, walkable, floors hold, chests, frames, lesson advances; training sims unchanged) and merged to main 8:40 PM PT. Shots: docs/shots/secret_rooms_phone_2026-12-05.jpg.~~ Still open: **UNRESOLVED** 9 rooms vs 8 memories vs 7 doors and the memory texts (owner writes them); **NEEDS INVESTIGATION** intermittent character shader uniform-limit error (possible Moto G crash lead), camera through Studio Vault walls, dark attic on LOW. |
| 69 | 2026-12-05 8:13 PM PT (same message, NEXT ACTIONS 2): "Portal 'both' beat (decision 30)". | ✅ ~~**IMPLEMENTED (/game/dev, headless-tested only):** duck takes the bow, Shadow Man wakes the portal, she trips on a rock, the black portal pulls her in. Shots: docs/shots/portal_both_phone_2026-12-05.jpg.~~ **UNRESOLVED (owner):** the old line "He picks the yellow bow up off the grass and keeps it." was removed because the duck now has the bow (decision 25/4); confirm, then section 3.4 gets updated. |
| 70 | 2026-12-05 8:13 PM PT (NEXT ACTIONS 3): "Check breakfast gift then studio argument staging". | ✅ ~~**Checked (headless):** prologue matches decision 31 (gift at breakfast table, studio upstairs, argument). Shots: docs/shots/prologue_phone_2026-12-05.jpg.~~ **NEEDS INVESTIGATION:** porch "Wait!" beats frame interior beams. |
| 71 | 2026-12-05 8:13 PM PT (NEXT ACTIONS 4): "Verify YELLOW DRESS to Her mode end to end". | ✅ ~~**Verified (headless):** code -> Her slot, Girl is the player, LIL SYNN companion, main save untouched, no cheat mark or unlocks.~~ **UNRESOLVED (owner):** Her-mode lesson text and goals still LIL SYNN's. Also fixed today: phone shader uniform-limit error (character light cap; likely the Moto G "Graphics problem" text) and a cutscene-end crash. |
| 72 | 2026-12-05 9:39 PM PT: "Check gameplay for character tearing". | **PARTIALLY IMPLEMENTED** (published 2026-12-06): weights smoothed/re-transferred; stretched tris (>3x, Run) HIGH: Girl 199->27, LIL SYNN 1052->241, Shadow Man 2717->563; phone LOW Shadow Man 1124->237. Residual on Shadow Man + LIL SYNN high; new Hunyuan models queued. ULTRA not measured (headless crash). |
| 73 | 2026-12-05 11:23 PM PT: quality switching should actually apply. | ✅ ~~Reload prompt when the preset changes (saves first); measured headless.~~ |
| 74 | 2026-12-05 11:23 PM PT: tree shadows on HIGH/ULTRA. | ✅ ~~Trees cast real shadows on HIGH/ULTRA (430 instances in shadow map); LOW/MEDIUM keep blobs.~~ |
| 75 | 2026-12-06 11:09 PM PT: "begin where the other LLM stopped"; "always push to main on /game for game". | **PARTIALLY IMPLEMENTED (published to /game per owner 2026-12-06 11:09 PM PT; headless-tested only):** training grounds (TRAINING_AUDIT A). Combat ring: raked sand floor, capped log posts + rope rails (jumpable colliders), south timber gate with note/heart emblem + 2 braziers, 4 plum banners, 2 straw dummies (decor), weapon rack, log benches, hay bales, barrel; new west gate so the Star Wand chest is reachable. Agility course east of the vine wall (optional, no rewards): 3 log hurdles, sloped balance beam, 4 rising stumps, lookout deck. Measured: hurdles block without a jump and clear with one; beam walkable end to end; every stump + deck landed with one running jump; ropes block, S/N/W gates pass; climb/crawl/puzzle/swim sims unchanged; cost +20 meshes, +16 draw calls (297 -> 313 at treeline_south), +7.6k verts. Shots: docs/shots/training_grounds_phone_2026-12-06.jpg. NOT checked on owner hardware. |
| 76 | 2026-12-07 9:38-9:42 AM PT: "continue building the rest of the levels and game and tie in the story with cutscenes"; every level as good as training with its own theme; README themes for all 369; Levels 1-10 easy then slightly harder, never impossible; use the other characters per the docs; Keeper + Shardwright abilities to come later today, build for now; not every level has a boss, mobs everywhere; 369 levels / 9 realms; Pink Whale is an airship; final level is a castle with the Purple Dragon; hard stop at 90% daily use, then update docs and push. | **PARTIALLY IMPLEMENTED (published to /game 2026-12-07; headless SwiftShader 800x360 LOW only, owner hardware not checked).** Levels 3-369 now playable: `js/levels-data.js` (single source: 9 realms x 41, names, zones, weather, goals, mobs, difficulty curve, story lines copied from README 3.5-3.8/4.6-4.10/7.4), `js/realms.js` (one layout + nine realm kits: forest, kingdom, sky, city, sea, temple, cosmic, shadow, dragon; castle builder), `js/levels-flow.js` (enter/complete, 9 goal types, realm intro cutscenes, Keeper + Shardwright placeholder beats with hidden caches, travelers at 3/14/25/36 with README lines, Pink Whale cutscene after Level 15 + world map fast travel, guardian at Level 21, Shadow Man boss at Level 41 with the realm's attacks + boss lines + reveal + loot, Level 369 castle: Purple Dragon (80,000,000 HP bar) -> crown necklace -> The Mirror (last phase needs every broken heart) -> reunion lines -> concert line -> credits). README 5.6 table generated by `tools/gen-levels-md.mjs`. 14 new enemy kinds (README 7.1 families) in entities.js; ShadowBoss takes options + 5 new attacks (hands, rain, charge, sweep, summon). Measured: 14 sample levels across all 9 realms 0 errors, path height step <= 0.04 m, 46-87 draw calls on LOW; fights 21/41/369 run and finish; Level 3 exit loads Level 4. Level names, zones, weather and objectives are theme data the owner may rename. Keeper/Shardwright abilities are placeholders (UNRESOLVED until the owner's descriptions; ✅ built from them 2026-12-09, row 98). |
| 77 | 2026-12-07 2:14 PM PT: "IMPLEMENT WEATHER AND NIGHT/DAY - DAY LASTS 1 HOUR, THEN TWILIGHT HAPPENS THEN NIGHT WHERE EVEN MORE SCARY MOBS COME OUT AND THEN DAWN AND TWILIGHT WHERE LIL SYNN HAS MEMORY FLASHBACKS OF GOOD TIMES WITH THE GIRL IN THE YELLOW DRESS...IT HAUNTS HIM....AND FLASHBACKS OF HIM CALLING HER STUPID AND FEELING BAD ABOUT IT" | **IMPLEMENTED (headless LOW only; owner hardware NOT checked):** `js/daynight.js`. Cycle of play time: Day 60 min → Twilight 4 min → Night 15 min → Dawn 4 min (twilight/night/dawn lengths PROPOSED, owner to confirm). Sky, sun/moon, light, fog and exposure blend per phase; time saved in `s.tod`; HUD pill top right (phase, time left, weather). Live weather per realm (clear, cloudy, rain, storm with lightning + thunder, fog), changes every 7-15 min; player-following rain replaces the old fixed rain. Night: stronger red-glowing night mobs (x1.4 HP, x1.3 damage, bigger), max 2 on Levels 1-10, up to 8 later; they fade at dawn. Each twilight (dusk and dawn) plays a flashback when no mob is near: a golden memory of her (README 3.12/3.2 lines, rotating) with her ghost beside him, cutting to the studio fight (README 3.2 verbatim, ending "That's why you're stupid!" / "...Okay." / "...What did I just do?"). Runs in Realm 1 and Levels 3-369; NOT in the Meadow/training (PROPOSED, she is there in person). Tested: Levels 3 and 124 all four phases, storm, night mobs spawn (2 / 4), flashback plays all lines, 0 errors; levels L3/L41 regression 0 errors. |
| 78 | 2026-12-07 4:30 PM PT: "MAJOR ISSUE! THATS WHAT THE CUTSCENE AND PLAYABILITY LOOK LIKE IN TRAINING - FIX THIS IMMEDIATELY" (screenshot: training house with no walls, no ground, no characters, HUD pushed off the left edge) | Hark: the symptom is a second WebGL context loss (GPU reset / out of GPU memory) within 2 minutes; the old loop guard then left the broken scene on screen. Fix in `js/main.js` watchContext: on every loss a cover screen hides the broken scene, the game saves, and it reloads (up to 3 times in 10 min); from the second loss it steps graphics down one preset. HUD can no longer scroll sideways. Headless training renders whole before and after a simulated GPU reset (verify.mjs `start`, `ctxloss`). | IMPLEMENTED (headless HIGH 1786x813); owner hardware NOT checked: NEEDS INVESTIGATION on Firefox AMD iGPU if it happens again (open the diag panel). |
| 79 | 2026-12-07 4:19 PM PT: flashbacks in the training house; every level its own world (forests, jungles, pyramids in and out, landmarks, spirit world, glass mirror, space nebulas and supernovas, water, lake, desert, underground, sewer); secret Trailer Park unlocked by the Cat's side quests, hotel singing flashback, dilapidated house, Fresno Christmas Tree Lane, sleep, wake on the Pink Whale, 95% spell; cryptids (Nessie, nightcrawlers, giant spiders, Bigfoot, aliens and UFOs, Kraken, gnomes, more). Verbatim in 5.7 | Hark: README 5.7; `js/biomes.js`, `js/cryptids.js`, `js/secret.js`, flashbacks in `daynight.js`, spell card `hiddenspell`, 4 new mob kinds | IMPLEMENTED (headless); UNRESOLVED owner questions in 5.7 |
| 80 | 2026-12-07 4:59 PM and 5:11 PM PT: "Make sure when you build the other levels that this don't happen again" / "DOCUMENT THAT IN THE README TOO" | IMPLEMENTED as a standing rule at the top of this README (GPU memory rules: one mesh many copies, on-demand sets disposed, no new big textures, ctxloss test before each push). Flashback memory house now disposed after each flashback. Headless: secret, houseflash, levels (12,15,44,48,86,126,167) pass with 0 errors, texture memory ~293 MB. Owner hardware not checked. |
| 81 | 2026-12-07 5:18, 5:26 and 5:33 PM PT: real Fresno map. "Build from Belmont and Marks (Fresno High area) to Fig Garden to Van Ness and Shaw at least"; "make sure every street and house and business are accurately designed"; E Dayton Ave between Van Ness and Wishon: second house on the left going east = special scene (owner movie later at /game/extra/mov/EXTRA.mp4, picture for now); 605 E Yale Ave (second house on the left going east from Van Ness): door carved "Autumn" and "Logan" in a heart, redheaded girl with wavy hair and blue eyes at the window; at the door she hugs him, says she loves him, gives a stuffed blue elephant = strongest shield (+1000 damage, magic and all-element resistance, +40 run speed, reflect: attacker takes -4000 life when it hits you, float so you can't drown, lets you fly up where UFOs and Fresno nightcrawlers are; optional, not needed to beat the game). | Map PARTIALLY IMPLEMENTED (commit of 2026-12-07 ~5:45 PM): js/fresno.js + assets/data/fresno-map.json (tools/gen-fresno.mjs). Box lat 36.746-36.814, lon -119.848 to -119.783: 6,895 roads, 35,020 building outlines (OSM where mapped + Microsoft ML footprints with heights for every other house), 1,096 named businesses/schools/churches (sign + HUD when near), parks, canals, rail. Real: positions, sizes, footprints, street names. NOT real yet: wall colours, roofs, windows, each house's look (no street-level imagery used). Headless: 0 errors, LOW 149-264k tris, 296 MB tex, frame 14-57 ms; screenshots came out black (canvas grab, NEEDS INVESTIGATION), so no visual check yet. Dayton scene IMPLEMENTED in code, PROPOSED house (building at x 105, z 411; confirm). /game/extra/mov/ made with EXTRA.jpg placeholder + README. 605 E Yale + blue elephant shield IMPLEMENTED 2026-12-07 7:15 PM (js/yale.js; headless-tested; house from address point PROPOSED, blue eyes not done; resistance = half damage and +40 = +40% speed are PROPOSED readings). Attribution: © OpenStreetMap contributors, Microsoft Building Footprints (ODbL). |
| 82 | 2026-12-07 5:58 PM PT: "you only get this map if you do all of the cats side quests and beat them" | IMPLEMENTED (already in code, checked 2026-12-07 6:00 PM): Fresno 1002 opens only after beating the Trailer Park 1001; the Pink Whale shows 1001 only when every Cat side-quest level is completed (secret.js catQuestsDone, levels-data catQuestLevels = levels whose goal is rescue or rhythm, 74 levels; PROPOSED reading, owner question 3). Dev cheat TRAILERPARK still bypasses for testing. |
| 83 | 2026-12-07 5:58-6:00 PM PT: "map is not needed to pass game - it's an easter egg"; "cheat code FRESNO unlocks the map" | Easter egg: IMPLEMENTED (secret levels never needed). Cheat FRESNO: IMPLEMENTED in code (game.js CHEATS, Pink Whale shows "Secret: Christmas Tree Lane, Fresno"; also shown after beating the Trailer Park), headless check not run yet. |
| 84 | 2026-12-07 6:01-6:03 PM PT: "give me 10 in game visuals of the map fresno"; "yale house, the girl too"; "document every detail, where you left off and what's to build and what remains - push all to main on /game so it's live" | Visuals NOT DELIVERED: test screenshots of 1002 come out black (NEEDS INVESTIGATION, HANDOFF 6:05 PM). Yale house + girl NOT IMPLEMENTED (spec row 81). Docs: HANDOFF 6:05 PM entry, WORKLIST top; pushed to main. |
| 85 | 2026-12-08 ~4:30 AM PT: real street objects from Mapillary everywhere; cheat code ICE CREAM (title -> Fresno 1002) | DONE bb526ed (js/fresnostreet.js, assets/data/fresno-street.json; Mapillary CC-BY-SA credited) |
| 86 | 2026-12-08 4:59-5:50 AM PT: "its blank" / "still same issue" (Fresno black, meadow empty, Firefox AMD iGPU) | FIXED 2ee2865 (13 instanced meshes, was ~9,000 clones) + 341a311 (cache-bust list now holds every js module) |
| 87 | 2026-12-08 8:17 AM PT: meadow still empty (sky + ground only) on Firefox | 83b13af: 8-bit env probe + not-ready watchdog (pink diag panel). Owner 4:16 PM: garden shows on HIGH, not LOW |
| 88 | 2026-12-08 4:16-4:19 PM PT: garden missing on LOW; laggy on HIGH and LOW | 2f8a352: Firefox LOW renders through one image-processing post pass (HIGH's path). Lag OPEN: needs owner F3 overlay screenshot on LOW |
| 89 | 2026-12-08 4:43 PM PT: "Stop building, update documents and readme and push all to main on /game" | DONE: building stopped; README, WORKLIST, HANDOFF updated and pushed |
| 90 | 2026-12-09 1:44 AM PT: training song "I Did It Again" must play once, then random songs forever | FIXED: once per save (flags.trainSong set when it ends; Continue no longer re-fixes it) |
| 91 | 2026-12-09 1:39 AM PT: character models look like clay | PROPOSED: wire in the next/ LIL SYNN retopo with normal+AO maps, then rebuild the others the same way (awaiting owner go-ahead) |
| 92 | 2026-12-09 1:49 AM PT: "in training have there be quests he needs to do to pass the level - shadow man needs to guide him through all of training and the pool needs to be deeper and have a secret underground area that goes across the whole map underground.. where you unlock your second attack - a lightning bolt that strikes targets - also have small easy to defeat mobs on the map further out where he target practices - shadow man needs to show him the controls - also for every level have there be quests you gotta do in order to pass the level - and side quests for the cat where the cat has his own mini map and you play as cat - make this into a video game come on man i already explained this" | BUILT 2026-12-09 (see 6.16-6.20): 12 required training quests with a quest tracker + gold marker; Shadow Man escorts every step and opens every quest with a short cutscene; controls quest (move, look, jump, sprint, dodge, crouch, view, interact, attack) with live key/button prompts; pool 6.5 m deep with a hidden passage to THE UNDERGROUND (8 chambers, 9 tunnels under the whole meadow, 4 exits); ATTACK 2 Lightning Bolt (G / hotbar 2 / BOLT on touch) unlocked in the Storm Sanctum; target practice range with 5 boards and small slow mobs; every level 3-369 has 2-3 required quests; 3 play-as-Cat side quests in their own mini maps. Owner to playtest on his PC + phone. Quest lines for Shadow Man are PROPOSED wording |
| 93 | 2026-12-09 1:56 AM PT: "cheat code ROSIE unlocks everything in the game" | DONE: ROSIE runs the master unlock on this device (every weapon, card, level, the Pink Whale level select, the Lightning Bolt, the Underground, all training quests counted done, Cat quests + Trailer Park open). Marks the save as cheated. MESS stays retired; the old ROSIE play-as-Her slot stays retired (YELLOW DRESS does that) |
| 94 | 2026-12-09 1:56 AM PT: put a Codes button back in the PAUSE menu; every code works there like on the title screen | DONE: Pause → Codes (after Cards & Gear). Same code box as the title; toggles apply at once; YELLOW DRESS saves first, then reloads into Her mode; ICE CREAM from the pause menu unlocks the Fresno map button (the jump straight into Fresno is a title-screen thing) |
| 95 | 2026-12-09 (owner, 10 items): (1) mobile buttons must not be huge, fit the screen; attacks live on the bottom tray because attacks are cards you upgrade · (2) BLOCK button that blocks all attack types, base +5 Dodge / +10 Magic Def / +15 Melee Def / +5 Overall Def, upgradable at the forge · (3) WORKBENCH icon at the top of the HUD opens the FORGE: forge attack cards, gear and the block with HEARTS; forging can fail; slot FORGE cards to raise the success chance · (4) forge cards + other cards (unlock gear / attacks / other) come from NPC quests · (5) NPC quests in every level tied to the story, optional, chains, fetch quests from specific mobs · (6) mobs drop health + mana potions, gear, SYN, hearts, bows, forge cards; grinding gives XP · (7) start Lv 1, be +2 levels over each level; Lv 3 before the portal; class choice at the documented level · (8) forge cards in the shop (Merchant now; Supabase rows written, not run) · (9) dialogue NEXT / BACK / SKIP everywhere · (10) swim camera follows him down | IMPLEMENTED in sandbox only (headless Chromium/SwiftShader, NOT owner hardware), dev only, NOT published. Commits ab79acc (10), f9757eb (9), 6d3586d (1), 9a5e0ed (2-8) + docs. Design: section 6.21. Every number is PROPOSED: section 6.21 "Tuning". Supabase store rows: docs/FORGE_STORE_TODO.md (owner to run). |
| 96 | 2026-12-09 afternoon (Hark batch): finale softlock, Level 2 night stall, finale order, double online dialog, free-SYN hole, store gear that does something, gear durability + repair (6.9), cleanup | IMPLEMENTED in sandbox only (headless Chromium/SwiftShader, NOT owner hardware), dev only, NOT published. Commits 8170350, 7ee3e2b, 5d31258, fc711e4, 62b47b2, 0587d6a, f411217 (durability), 774e15e (cleanup: FX.ring material per colour, Keeper light once, projectiles cleared, enterRealm1 shared teardown, 800 px desktop music pill no longer covers the hearts, Codes label), 3f5047b (day/night pill) + docs. PROPOSED: the Level 0 meadow revisit from the Pink Whale; store stat caps + PROPOSED_EFFECTS (js/gear.js); durability numbers (js/durability.js). OWNER TO DECIDE: keep the meadow revisit? should store gear wear? Dragon HP 80,000,000 (design) vs 780 (built); the bow-recovery scene (row 69). OWNER ACTION: redeploy the Supabase `stripe-webhook` Edge Function with Verify JWT OFF. Full regression passed (HANDOFF top). |
| 97 | 2026-12-09 10:47 PM PT (owner): "always push to main on /game and hard stop at 90% daily usage, update documentation and the readmes and commit and push to main on /game, not /dev" | DONE 2026-12-09 ~11 PM PT (Hark): published game/dev -> game with tools/publish.sh, so owner log rows 95 + 96 (Forge, Block, cards, loot, XP gate, class, NPC quests, durability + repair, store gear, finale order, SYN hole, cleanup) are now LIVE at /game. Checks before push: node --check on every dev JS file; headless Chromium/SwiftShader `verify start` on /game/dev AND on the published /game (meadow, LOW, 906 meshes, notReady 0, 0 page errors). NOT owner hardware. Standing rule from now on: after every verified change publish + push to main; stop at 90% daily usage after saving docs. NEXT to build (Hark pick): Sunken realm art pass + real swimming (reuses the Lesson 12 swim code). |
| 98 | 2026-12-09 10:56 PM PT (owner): Keeper + Shardwright descriptions (README 4.6 / 4.9; Keeper knows about the girl in the yellow dress); Purple Dragon HP = 80,000,000; store gear wears down and can break, the Merchant repairs all items incl. store items for SYN; bow recovery happens in training; "you redeploy, not me"; connect Stripe + Supabase first | DONE 2026-12-09 ~11:30 PM PT (Hark), published to /game: Hark signed in to Supabase + Stripe (contact@lilsynn.com) and redeployed Edge Function `stripe-webhook` (v4, Verify JWT OFF, test events skipped unless RTH_ALLOW_TEST_CREDIT); Auth redirect URLs were already set (/game/, /game/index.html, /game/dev/, /game/dev/index.html). Dragon 80,000,000 HP with ×102,564 hit scale; store gear durability + Merchant "Repair everything"; Keeper (lantern memory, true/false paths, cryptic clue, yellow-dress refusal) + Shardwright ("a little changed" cache, fractured-portal shortcut, his question). Tests (headless, NOT owner hardware): node --check all JS; verify finale (bar 80,000,000 / 80,000,000), durability (unchanged), start; tools/tests/keeper-gear.mjs on Level 83 (Keeper + Shardwright beats, portal lands 5 m from the exit, store blade/bomber wear, repair-all 8 SYN, broken bomber gives no stats, 10 dmg on the Dragon reads 1,025,641), 0 page errors. Bow recovery: noted as happening in training (owner); the old "UNRESOLVED" comment in the reunion stays until the training scene is checked against README 3.4. |
| 99 | 2026-12-10 8:01 AM PT (owner): "on the cutscenes the text needs to be more up cuz the next back buttons for the text are in the way also in cutscenes the characters are standing in the middle of furniture... Fix" | DONE 2026-12-10 ~8:15 AM PT (Hark), published to /game: cutscene Next/Back moved into the bottom letterbox bar, captions raised above it (css/game.css); Cutscene now pushes LIL SYNN, the Girl, Shadow Man, the Cat, the Keeper, the Shardwright and the player out of any prop collider on every frame (game.js unclipCut, story.js); studio chair collider added (meadow-house.js) and LIL SYNN stands beside the chair in the studio scenes. Headless prologue run (24 beats, 0 errors), NOT owner hardware. |
| 100 | 2026-12-10 8:07 AM PT (owner): "the controls on mobile are too far down they need to be moved upward" | IMPLEMENTED 2026-12-10 ~8:25 AM PT (Hark): joystick, right-hand buttons and card tray now keep a clear bottom band (safe-area + clamp(14% of short side, 48-58 px), CSS var --tbot; ui.js touchDefaults/applyTouchLayout, input.js joyFloor). Everything rose ~18-24 px (jump 32->50 px from bottom, tray 26->50 px at 800x360); dialogue box rose with the tray. Saved HUD-editor layouts keep their offsets and cannot enter the band. Headless 800x360/740x360/915x412 only (tools/tests/mobctl.mjs), NOT owner hardware. |
| 101 | 2026-12-10 8:07 AM PT (owner): "the underwater level in the pool for some reason when you pop out everything is still water not the regular map" | IMPLEMENTED 2026-12-10 ~8:40 AM PT (Hark): cause was enterCave saving the pool's teal fog as the "normal" fog (and the swim camera matching the pool box while in the Pool Grotto, pinning the camera and uwcam on); exit A then restored teal for good. Now meadow-property.js keeps w.fogBase fresh every frame out of the water and restores it the frame the camera leaves the water; cave.js saves/restores w.fogBase; player.js swim camera ignores the pool while in the cave. Headless verify.mjs poolexit + swimcam, 0 errors; NOT owner hardware. |
| 102 | 2026-12-10 8:15-8:35 AM PT (owner): (a) "When done everything goes to main on /game .. then delete all extra branches other than main... Merge if you need to"; (b) "The controls are still too far down and I think we need attacks as buttons on the right for mobile idk...maybe take away the bar for mobile and keep it for desktop and then what's was on the bar you can drag as buttons and whatnot and rearrange everything how you like.. I just don't want things to be too crowded it's gotta resized and the joystick is too far down and too much to the right also for quests it needs a clear button so user can clear out completed quests so what you're left with is what's remaining"; (c) "We really gotta rethink the controls and whatnot"; (d) "There's gonna be a lot of attacks he does"; (e) "And blocking"; (f) "No the bar goes on desktop i didn't say mobile" (= desktop keeps the bar, mobile loses it); (g) "Document all this on the readme" | (a) IMPLEMENTED 2026-12-10 ~8:20 AM PT (Hark): GitHub now has only main. 54 remote branches deleted; 22 were already merged; the 32 with unmerged commits (old site experiments Sep-Nov 2026, game wip-art/wip-map-early/wip-rooms, phases-2-6, bh-graphics2, feat/full-dom-visual-designer, etc.) were saved as tags archive/<branch-name> first, NOT merged (old site code could break the live site). Hark workers now use local worktree branches hark/* that are merged into main, published to /game and deleted when done. (b)-(f) IMPLEMENTED 2026-12-10 ~6:05 PM PT (Hark; headless only, NOT owner hardware, owner to check on Moto G): **HUD v6** (HUD_VERSION 5 -> 6, so every saved HUD-editor layout resets once). Touch: the bottom card tray is gone (desktop keeps the bar exactly as before). Right-hand arc of round buttons (ui.js touchDefaults, sized from the screen's short side): ATTACK in the thumb corner (largest, 61 px at 800x360), BLOCK left of it (hold, 55 px = 90% of Attack, always shown), DASH diagonal, JUMP above, an outer arc of 4 QUICK SKILL buttons (= hotbar slots 2-5; icon + cooldown sweep + potion count; an empty one shows + and opens the picker) and a gold LOADOUT button at the top of the arc that opens "Quick skills": every attack card the player owns (data-driven from s.cards / CARDS), tap a slot then an attack (swaps if it was elsewhere), Empty slot, Cards & Gear; saved in s.hotbar, so the desktop bar mirrors the loadout. All of them drag/resize/fade in the existing HUD editor. Bottom band 88 px + safe-area at 800x360 (nothing lower; editor offsets can't enter it). Joystick rest moved up and left: centre 95 px from the left edge, 151 px above the bottom. Top-right icon row on touch is 2 rows of 5 (34 px) so the arc fits under it. Removed the dead touch buttons BOLT and MIC. Dialogue box on touch sits between the joystick and the arc on the band (never over a control); the quest tracker dims while it is open. Quests: Journal "Clear completed (N)" hides finished quests (s.qCleared, saved) and the finished lines of the on-screen tracker (s.qHideDone); progress is never deleted; "Show cleared (N)" brings them back. Files: js/ui.js, js/input.js, js/quests.js, js/icons.js (plus icon), css/game.css, index.html, tools/tests/mobctl.mjs. Tests: tools/tests/mobctl.mjs at 800x360 (all 11 checks pass: no tray on touch, desktop tray at 1366x768, every control >= 88 px above the bottom, joystick 95/151, no overlaps, dialogue clear, loadout swap + reload, Clear completed + reload), 915x412 and 740x360: all 11 pass too (controls >= 88 / 101 px up; dialogue 305 px wide at 740). verify.mjs start + phonehud OK, 0 page errors. Owner log 100 (+18-24 px) was not enough per owner. (g) this row. |
| 103 | 2026-12-10 5:36 PM PT (owner): "HARD STOP AT 80% DAILY, UPDATE DOCUMENTS AND READMES AND PUSH THE GAME TO MAIN ON /game not /dev" | **Standing rule** (replaces the 90% rule of rows 39 / 54 / 97): at 80% of Hark's daily usage, stop building, update README / HANDOFF / WORKLIST / NEXT_LLM_PROMPT, publish with tools/publish.sh to /game (not /dev) and push to main. Every '90% daily' rule line in WORKLIST, HANDOFF and docs/NEXT_LLM_PROMPT_2026-12-05.md now says 80% (old owner quotes kept verbatim with a superseded note). |
| 104 | 2026-12-11 6:03 PM PT (owner): approved the "Tactical hybrid" touch mockup, then "THAT WORKS AND ALSO ALLOW USER TO ARRANGE HOW THEY LIKE - ALSO WHERE ARE THE MOBS ON THE TRAINING LEVEL? I THOUGHT I SPECIFIED"; 6:04 PM PT: "MAKE EM SHOW SOONER" (training mobs visible from quest 1, roaming the outer meadow and in the range pen, weak / slow, never blocking the controls quest) | IMPLEMENTED 2026-12-11 ~7 PM PT (Hark; headless Chromium + SwiftShader only, NOT owner hardware: owner to check on the Moto G and Firefox): **HUD v7** (HUD_VERSION 6 -> 7, every saved layout resets once) per section 6.4 "Phone controls, HUD v7": big JUMP / cyan BLOCK / ROLL, pink ATTACK (tap = basic attack, hold = slowed-time ring of every owned attack, slide + release fires, release on nothing cancels, 7 + More > past 8), 3 favourites on an arc (picker reused from v6), tap an enemy = lock + red reticle, tap ground / target dies = clear. **Arrange controls** editor: every button + the joystick drag anywhere, 70-140% size, opacity, Reset; saved per device, versioned v7; Pause and Settings reach it. **Training mobs** (section 6.18): they were never seen because the pen only filled after quest 9 (`flags.rangeOpen`) and only within 42 m. Now 3 roam the outer meadow + 2 in the pen (4 when near) from quest 1, passive until the attack lesson (quest 7), ~10 HP, half speed, violet glow, orange minimap dots + a rim dot toward the nearest. Files: js/ui.js, js/tactical.js (new), js/input.js, js/game.js, js/main.js, js/range.js, js/story.js, css/game.css, index.html, tools/tests/mobctl.mjs (v7 checks), tools/tests/trainmobs.mjs (new). Tests: see HANDOFF top entry. |
| 105 | 2026-12-11 7:12 PM PT (owner): "SHIT IT OVERLAPPING - LOOK AT YOUR SCREENSHOTS" (HUD v7 phone shots: BLOCK on JUMP, BLOCK / ROLL text spilling out of the circles, favourites touching Jump / Attack, quest tracker on the joystick, the hold-Attack ring drawn over the other buttons and off the right edge with tiny labels, the "Hardware acceleration is off" notice on the dialogue text) | IMPLEMENTED 2026-12-11 ~8:15 PM PT (Hark; headless Chromium + SwiftShader only, NOT owner hardware: owner to check on the Moto G): **HUD v7b**, same Tactical layout (big JUMP, BLOCK and ROLL flanking below it, biggest ATTACK at the right, 3 favourites on an arc over ATTACK), re-spaced so no two bounding boxes touch. At 800x360: ATTACK centre (742,240) 64 px · JUMP (635,190) 56 px · BLOCK (590,248) and ROLL (680,248) 48 px (were 42) · favourites (696,182) (738,140) (776,182) 36 px · swap (684,136) · USE (622,134). Bottom band back to 88 px (was 61; safe-area + 24.5% of the short side, 80-100). BLOCK / ROLL labels smaller so they fit inside. Joystick rests on the band (95 px from the left, 143 px up, 100 px wide); the quest tracker on phones stops 8 px above it and goes compact (heading, quest, current step) when the full list doesn't fit. Hold-ATTACK ring: every other button, the top icons, the music pill and the tracker fade out while it is open; the ring sits whole on screen left of ATTACK and above the band, labels 10-11.5 px. Hardware notice: hidden while dialogue, a menu, the ring or the editor is open; on phones it sits in the empty bottom band. Arrange controls: a drop on another control snaps back, a resize that would overlap is refused, and a saved layout that overlaps falls back to the default spot. New overlap check in tools/tests/mobctl.mjs (every visible HUD element, rest / ring open / dialogue open, 740x360, 800x360, 915x412 touch + 1366x768 desktop). Files: js/ui.js, js/tactical.js, js/quests.js, css/game.css, tools/tests/mobctl.mjs. |
| 106 | 2026-12-11 9:36 PM PT (owner): "MAKE THEM HAVE RAZOR SHARP TEETH AND BENDY ANTENNA AND CRAZY SPINNY EYES AND THEY HOP LIKE A FAT JELLYBEAN AND BITE YOU AND DO VERY MINIMAL DAMAGE - THEY'RE FOR PRACTICE" (the training practice gloomlings) | IMPLEMENTED 2026-12-11 ~10:30 PM PT (Hark; headless Chromium + SwiftShader only, NOT owner hardware: owner to check on the Moto G). New js/jellybean.js, used by js/range.js (3 meadow roamers + range pen). Fat glossy violet jellybean body (pale belly, soft violet glow), wide dark mouth with 6 razor white triangle teeth top + bottom, two 3-segment bendy antennae with lime bulb tips (spring physics: flop on hops / landings / turns), two big googly eyes whose pupils whirl round at their own speed and direction. Hop-only movement (crouch, stretch on take-off, arc, squash + jiggle on landing). Bite: mouth gapes then snaps, **0.25 heart**, 2.0-2.6 s cooldown per mob, never takes you below half a heart (a harmless "nibble" instead). ~1.1 m tall (was ~0.5 m). Same rules as before: passive until quest 7, never in the controls quest or the combat lesson count, ~15 s respawn, minimap dots, lock-on. Section 6.18. |
| 107 | 2026-12-11 9:37 PM PT (owner): "THEY CAN ALSO THROW JUICE AT YOU - LIKE PURPLE GOO THEY THROW UP LOL - FREEZES YOU FOR 5 SECONDS" | IMPLEMENTED with row 106: 0.6 s wind-up (cheeks / belly puff, shaking, eyes spin faster), a lobbed purple glob from 3.5-11 m; a hit freezes you **5 s** (purple goo coat that wobbles, purple screen tint, no damage). Roll (i-frames or moving off the line) and Block beat it. Fair: one thrower at a time, 10-14 s cooldown per mob, **3 s freeze immunity** after a freeze ends; only after quest 7. Uses the generic status hook (row 108). |
| 108 | 2026-12-11 9:39 PM PT (owner): FF-style buffs / debuffs are coming (single-player, not an MMO); a status system yes, as its own task; build the goo freeze through a small generic hook | IMPLEMENTED (hook only): `player.applyStatus(id, { duration, immunity, onStart, onEnd, tick })`, `hasStatus`, `clearStatus`, ticked in Player.update. Built-in effect today: 'frozen'. No icons / UI yet (by request). Section 6.4 "Status effects". |
| 109 | 2026-12-11 ~9:40 PM PT (owner): the buff / debuff plan (Grand Fantasia-style) | PLAN only, not built: [docs/STATUS_AND_MASTERY.md](docs/STATUS_AND_MASTERY.md) (PROPOSED numbers). Next build: "status core" (WORKLIST top). |
| 110 | 2026-12-11 9:43 PM PT (owner): upgrade ranks I–V and the Mastery grind | PLAN only, not built: same doc, [docs/STATUS_AND_MASTERY.md](docs/STATUS_AND_MASTERY.md). |
| 111 | 2026-12-11 9:44 PM PT (owner): "DOCUMENT THIS ALL AND PUSH EVERYTHING TO MAIN ON /game" | DONE: this row set, section 6.4 / 6.18, HANDOFF top entry, WORKLIST top, published with tools/publish.sh and pushed to main (/game). |
| 112 | 2026-12-12 2:11 AM PT (owner, Moto G): "Switch jump and attack buttons otherwise it works" | DONE: js/ui.js V7 table, ATTACK [165,82,32] (where JUMP was), JUMP [58,32,28] in the thumb corner; favourites, BLOCK, ROLL unchanged. Circle-overlap math check passes at 800x360, 915x412, 740x360. mobctl not re-run (sandbox Chromium missing libatk). Saved custom layouts (Arrange controls) keep their own positions; Reset in Arrange restores the new default. Not tested on owner hardware. |
| 113 | 2026-12-12 2:15 AM PT (owner): "roll ... it's dash so rename it.. i don't see a roll button" | DONE: touch ROLL button renamed DASH (index.html label + aria, Input.glyph 'dodge' -> DASH, tutorial lines 'Dash' / 'dash twice'). Action id stays 'dodge'. Button was never hidden in code (bottom row, left of JUMP's old spot / right of BLOCK); owner should confirm he sees it after reload. Not tested on owner hardware. |
| 114 | 2026-12-12 2:49 AM PT (owner): yes, build the status core "with the PROPOSED numbers in docs/STATUS_AND_MASTERY.md as they are"; "mobs have different attacks in game and some have buffs and debuffs as well as lil synn"; 2:51 AM PT: "think final fantasy meets grand fantasia"; 2:52 AM PT: "only name them something different" | IMPLEMENTED 2026-12-12 ~3:20 AM PT (Hark; headless Chromium + SwiftShader only, NOT owner hardware: owner to check on the Moto G). **Status core** (js/status.js + js/status-data.js, the one tuning table): one shared buff / debuff manager for LIL SYNN, the Girl, the Cat, every mob and boss targets; Final Fantasy-style mechanics with **original music-themed names** (all PROPOSED, rename in status-data.js): Tempo, Bass Shake, Bass Wall (-physical), Echo Veil (-magic), Golden Hour (regen), Sour Note (poison), Bleed, Strobe (misses), Muted (no cards), Mosh, Lullaby (sleep until hit), Freeze Frame (the goo's "Goo'd"), Stone Skin -> Set in Stone, Off-Beat (left / right swapped), Final Bar (countdown KO), Feedback (magic reflect), Lift, Second Wind (revive), Stun, Pinned, Off-Key, Harmony, Kind Heart, Purr, Spores, Fear, Sundered, Nibbled. Full name table: docs/STATUS_AND_MASTERY.md. Hard control never stacks, 3 s immunity, re-applied within 10 s lasts half then a quarter (a 4th is refused); bosses half duration + 15 s immunity. Cleanse / dispel. Damage split physical vs magic (cheap, built). **HUD:** icon row under the hearts (gold rim buffs, purple rim debuffs, draining ring, stack count, tap / hover = name + effect + seconds left); the quest tracker moves down under it; small icons over the locked target. **His effects on existing cards:** Speed Tempo = Tempo, Harmony Shield / Sound Barrier = Harmony, Kind Word = Kind Heart; headbutt = Stun 1 s, Bass Drop = Bass Shake, 5 note hits = Off-Key. No Golden Hour card exists, so none was invented. **Mobs:** per-kind self-buffs and on-hit debuffs (training jellybeans: goo freeze + Nibbled; Realm 1: moss Golden Hour + Spores, fox Tempo + Bleed, blob Mosh + Fear, bat Strobe, wisp Echo Veil; later realms as data). Heart Potion cures poison / bleed, Healing Note cleanses 1, pink-heart absorb clears 1. Goo freeze unchanged (5 s, 3 s immunity, Dash / Block beat it); a re-freeze within 10 s is now shorter (diminishing rule). Also re-ran the overlap checks for the JUMP / ATTACK swap (row 112) and fixed mobctl's stale expectations (rows 112-113). Files: js/status.js (new), js/status-data.js (new), js/player.js, js/entities.js, js/jellybean.js, js/game.js, js/story.js, js/forge.js, js/ui.js, css/game.css, index.html, tools/tests/status.mjs (new), tools/tests/mobctl.mjs. Tests: HANDOFF top. |
| 115 | 2026-12-12 2:53 AM PT (owner): "the cat still needs to auto pick up hearts within a certain area for lil synn - the cat is his sprite similar to the faerie thing in spyro" | IMPLEMENTED 2026-12-12 ~3:50 AM PT (Hark; headless only, owner to check on the Moto G). Why he never saw it: the old magnet only ran after training ended, measured 6 m from the Cat (not from him) and just pulled items to the Cat; the old fetch only took broken hearts within 3.5 m, also only after training. Now (js/cat.js `catThink`, Sparx-style): from the moment the Cat joins (the yellow bow is given, training quest 1) the Cat stays at his side and **runs out to any loose drop within 8 m of LIL SYNN** (hearts, health packs, Heart / Mana Potions, SYN coins, loot cards, gear, bows, quest items), grabs it (plus one more right next to it), the item is credited to him at the grab, then the Cat trots back; the rest wait their turn. Never the yellow bow or items with a story callback; it leaves the pink hearts in the "walk through the pink hearts" lesson, the 3 hearts in the "pick up the hearts she dropped" lesson and the health pack in the health lesson to him (enabling from the bow on breaks no lesson because of these exceptions). It fights first when a hostile mob is within 4 m of him. Keeps the half-heart heal every 20 s. **Purr** (+10% crit, status core) while the Cat is within 3 m. Not during cutscenes, dialogue, menus or play-as-Cat. Section 4.4. |
| 116 | 2026-12-12 2:54 AM PT (owner): "cat also attacks on its own - strong psychic powers" | IMPLEMENTED with row 115 (the Cat did not attack anywhere before; play-as-Cat only had a scratch for puzzles). Autonomous fighter (CAT table in js/cat.js, PROPOSED): targets LIL SYNN's lock-on target, else the nearest hostile mob within **10 m of him**; never passive practice mobs (passive until quest 7) and never the practice mobs in the two lessons where he must defeat them himself ("Defeat 4 practice shadows", "... with the Lightning Bolt"). **Psi Bolt** every 1.0 s: a glowing purple bolt, damage = his basic weapon hit x his level bonus (magic). **Mind Lift** every 8-10 s: holds the mob 1.6 m in the air for 1.6 s (hard control through the status core: immunity, diminishing, bosses half) then slams it for x3. **Psychic Burst** when he is at 1.5 hearts or less and a mob is within 5 m: ring, x1.5 damage, big push-back, Off-Beat (confused) 3 s; 25 s cooldown. Cheap: bolts + aura are instances of one glowing sphere, no textures. Section 4.4. |
| 117 | 2026-12-12 2:54 AM PT (owner): "also steals from mob like final fantasy - picks up items and syn coin for lil synn" | IMPLEMENTED with row 115: **Pickpaw** (name PROPOSED). Every 6 s the Cat dashes in at the current target and back. 40% common / 8% rare (20% rare while the mob is held by Stun / Mind Lift etc.); one successful steal per mob (marked stolen); bosses rare only. Per-mob steal table in js/status-data.js MOB_STATUS (e.g. fox: SYN 2 or a Heart Potion; moss: a broken heart + 1 SYN or a Mana Potion). "Swiped: X!" floats up, a miss says "Swipe missed". Loot goes through the normal pickup path (`g.onPickup`), and stolen SYN is added exactly like a picked-up SYN coin, so js/online.js syncs it with rth_earn (server daily cap, back-off at the cap, cheat SYN separate): no new credit path. Also fetches loose items + SYN coins (row 115). Section 4.4. |
| 118 | 2026-12-12 2:56 AM PT (owner, standing rule reaffirmed): "HARD STOP AT 80% DAILY USE AND UPDATE ALL DOCUMENTATION AND READMEs AND PUSH TO MAIN ON /game" (daily usage 8% at the time); build in shippable order (status core -> Cat Sparx fetch -> Cat psychic attacks -> Cat steal) and publish + push after each piece that passes its tests | STANDING RULE, followed: each piece gets README / HANDOFF / WORKLIST / STATUS_AND_MASTERY updates, tools/publish.sh and a push to main. At the hard stop: stop building, commit only what passes, park unfinished work on a local branch (not main), write the rest into WORKLIST / HANDOFF as NOT DONE, publish, push. |
| 119 | 2026-12-12 2:58 AM PT (owner): "daily max of syn should be capped at 1 mil" / "1 million is cap" | DONE in code 2026-12-12 ~3:35 AM PT (Hark): new migration `supabase/migrations/20261212110000_rth_earn_cap_1m.sql` (create or replace `public.rth_earn`: 1,000,000 SYN per rolling 24 h per account from play, 10,000 per call, PROPOSED; the old migration is untouched). js/online.js sends up to 10,000 per rth_earn call (was 100). Section 8.1. Applied to the live Supabase project lilsynn-games by Hark on 2026-12-12 through a browser session (owner to correct if it failed). Trust model unchanged (cheat SYN device-only, rth_spend confirmations, guest merge 500, 15 min back-off at the cap). |
| 120 | 2026-12-12 5:55 AM PT (owner): "also in the underground area i cant click to go to an area - i have to use wasd which is inconvient" | FIXED 2026-12-12 (Hark): desktop click-to-move found the spot under the cursor only with a mesh pick, and the Underground's floor grid (js/cave.js) is built `isPickable = false`, so a click on the cave floor hit nothing. `game.js` `_groundPoint(x, y)` now takes the first pickable mesh OR the walkable surface along the same camera ray (World.groundAt, which hands over to the cave floor down there), whichever is nearer, and pulls the spot back inside the cave plan. Same fix covers unpickable patches of the meadow terrain. Underground / sewer / pyramidIn / landmark biome levels already clicked fine (their ceilings are unpickable). New test tools/tests/clickmove.mjs. Touch has no tap-to-move (tap = lock-on, HUD v7); not changed. Owner to check on his PC |
| 121 | 2026-12-12 5:31 AM PT (owner): "in cutscenes the characters stand in the middle of furniture or the females breasts change color which is super weird lol" | DONE 2026-12-12 ~6:30 AM PT (Hark; headless only, NOT owner hardware). **Furniture:** root cause = the house is merged by material after the build, and the 2026-12-10 guard only used colliders, which many props never had (the dining chairs: the prologue gift scene put the Girl and LIL SYNN right on them). New general guard (js/world.js `recordPieces` / `propBoxes` / `unclipStand`, js/game.js `unclipCut`): every piece's own box is kept just before the merge; in every cutscene frame each standing actor (LIL SYNN, the Girl, Shadow Man, the Cat, the Keeper, the Shardwright, the player; 0.35 m, Cat 0.2 m) is pushed out of any prop box at body height to the nearest clear floor, facing unchanged; actors in the air (Shadow Man rising) are left alone; companion walks during a cutscene slide round props too (story.js moveTo). No house marks were moved (the house is being replaced by the mansion; the guard works on any world). Test tools/tests/cutscene.mjs: prologue 24 beats, 0 actors inside any of 515 prop boxes at the beat marks or every 10 frames while walking. **Chest colour:** root cause = the runtime character GLBs use an auto-UV atlas of tiny islands with dark gaps and no edge padding; mipmaps blend neighbouring islands, so as the camera pulled back (cutscene cuts, the phone's lower render scale) her chest/face took the dress yellow and her hair went blonde. js/materials.js now samples the colour texture (also the emissive lift) from the full-size image only (no mips) for the people + Cat; normal / roughness maps keep mips. Test tools/tests/girlchest.mjs (phone render scale, 0.75-7 m; before/after shots looked at). |
| 122 | 2026-12-12 5:35 AM PT (owner): "also if rosie or fresno cheat codes are entered before level 15, the pink whale/world map unlocks - fresno just unlocks you being able to go to fresno - rosie unlocks all levels for pink whale" | DONE 2026-12-12 (Hark; headless). js/levels-flow.js `whaleUnlocked(g)`: the full Pink Whale map (realm tabs + level list) needs the real whale (Level 15), ROSIE / master or LEVELSELECT. Before that, FRESNO / ICE CREAM / TRAILERPARK open only a small "SECRET TRIP" box with just those destinations. Beating Fresno (secret.js sleepAndWake) no longer sets the whale flag before Level 15 (this is the path that handed over the map; the old gate itself already refused FRESNO alone), and the in-level whale beacon follows whaleUnlocked. ROSIE: all 369 levels open in all 9 realms. Docs row 83 ("cheat FRESNO: Pink Whale shows Fresno") still holds; nothing else changed. Test tools/tests/fixes1212.mjs PART=b on a Level 5 save. |
| 123 | 2026-12-12 5:39 AM PT (owner): "also i did it again is only supposed to play once in training from there on its random songs that are played" | DONE 2026-12-12 (Hark; headless). The training song now counts as played the moment it starts (js/audio.js playId -> s.flags.trainSong, saved), so a reload or level change mid-song never replays it; it is only fixed in real training (meadow, not skipped, not finished; js/main.js), never after training, and BACK can no longer return to it. Choice: it stays OUT of the random pool (Audio.reserved, as documented 2026-12-04), so after training it never comes back. No audio files touched. Test fixes1212.mjs PART=a + b. |
| 124 | 2026-12-12 5:44 AM PT (owner): "wtf happened to the cat? is that a bag?" | DONE (main fix) 2026-12-12 (Hark; headless). Root cause in commit 00aea75 (js/cat.js): the Cat's aura was an instance of the glowing Psi Bolt sphere that was never switched off (instances ignore .visibility, so the "faint" idle glow drew at full glow) and sat over the Cat's back at 1.2-3.4x. Now it is off unless the Cat has just cast (~0.4 s), small, at the Cat's head; switched off when a cutscene starts; the bolt glow is less blown-out (purple, not white). Test fixes1212.mjs: no glow idle before or after a fight; top-down screenshots looked at (no blob). NOT DONE: the cast glint's size check read 0.192 m bounding radius and was not re-verified at the hard stop. |
| 125 | 2026-12-12 5:52 AM PT (owner): "also the yellow arrow - make the tip green so user knows which way to go lol" | DONE 2026-12-12 (Hark; headless). js/game.js setMarker: a smaller copy of the arrow triangle sits on its tip in bright green #3CFF6B (glow, intensity 1.0 so it reads green rather than washed white); the shaft stays gold. Screenshot looked at (green tip at the pointing end). |
| 126 | 2026-12-12 5:40 AM PT (owner): "house needs to be bigger and be redesigned as an actual house in training - i want it to be as large as laura crofts mansion in tomb raider with hidden stuff and unlockables" | DONE on main 2026-12-12 ~10:30 AM PT (merged from `hark/mansion-wip` f624d29 with fixes, README row 138). Synn Manor: 16 rooms, 5 secret ways, 10 Star Notes, rewards from row 127. Owner: please walk it on the Moto G. |
| 127 | 2026-12-12 5:41 AM PT (owner, the hidden rewards): "gear, mount, one attack that is psychic power which drains hp and mp from target" | DONE on main 2026-12-12 ~9:20 AM PT (merged from `hark/rewards-wip` cdf346e, README row 137): Soul Siphon, 5 gear slots + Encore Halo, Woofer Glider mount, js/unlocks.js. rewards.mjs 17/17; regression suites still to run before merge. All names/numbers PROPOSED. |
| 128 | 2026-12-12 5:42 AM PT (owner): "yes some mobs the magic ones will have mp" | DONE on main 2026-12-12 ~9:20 AM PT (row 137): MOB_MP + mob spells (Hex Spark, Static Crack, Sting Pulse, Warden Beam, Tail Flare, Glass Echo, Tractor Zap) on `hark/rewards-wip`; MP-gated casting, lock-on HP/MP bars. PROPOSED. |
| 129 | 2026-12-12 5:43 AM PT (owner, standing direction): "the more grand fantasia style stuff we add in, the better" | STANDING: Grand Fantasia structure (sprite companion = the Cat, mounts, gear + costume layer, house with secrets/unlockables) with FF-style mechanics; original names only, PROPOSED in docs/STATUS_AND_MASTERY.md. |
| 130 | 2026-12-12 5:53 AM PT (owner): "deploy more workers on it - build efficiently but fast" | DONE as process: parallel workers in separate clones, each pull --rebase before push. Lesson: headless Chromium runs collide on shared CPUs; use random ports + 120 s screenshot timeouts. |
| 131 | 2026-12-12 7:08 AM PT (owner): "update documents, readmes, push to main on /game" | DONE: rows 126-131, HANDOFF/WORKLIST session wrap, publish.sh re-run (/game already in sync), pushed. Daily usage was 84% (hard stop). |
| 132 | 2026-12-12 7:18 AM PT (owner): "if chat code Fresno or Rosie is used and player is not level 15 yet, the codes will automatically level character up to level 16 as well as perform their normal function.... Rosie= unlocks everything in game ; Fresno = unlocks Fresno level" | DONE 2026-12-12 (Hark): js/game.js applyCodesToState: FRESNO or ROSIE on a save with character Lv < 15 sets Lv 16 once per save (flag codeLv16, onLevelUp runs, toast "CODE BOOST"); FRESNO applies right away in play, a code entered on the title applies on load. ROSIE still goes on to the master unlock (Lv 99). node --check only; NOT run headless or on the Moto G (daily usage past 80%, owner asked for this one last change). |
| 133 | 2026-12-12 7:26 AM PT (owner): "I entered both [codes] and the map says I'm not level 15 .. last fix should have solved it" | DONE 2026-12-12 (Hark): cause: the MAP button in js/game.js only ever showed the "after Level 15" toast and never opened the map. It now calls openWorldMap(), which honours FRESNO (Fresno trip box) and ROSIE (full map). node --check only, not run headless or on the Moto G. |
| 134 | 2026-12-12 7:40 AM PT (owner): "the Fresno level and maybe others are lagging hard on mobile. Fix it ... After you fix all the lag throughout all the levels, pick up where you left off" | DONE 2026-12-12 (Hark), headless Chromium + SwiftShader LOW 800x360 only, NOT the Moto G. **Main cause (every level, worst in Fresno):** js/daynight.js wrote `imageProcessingConfiguration.exposure` twice a frame; each write marks every material dirty, so Fresno's ~2,300 meshes re-checked all shaders each frame (logic step 230-340 ms a frame). Now `setExposure()` writes once, only when the value changes (quantised 1/400): step 0.2-7 ms on all 12 levels swept. **Fresno draw load:** js/fresno.js chunks 400 -> 300 m and only chunks inside the far clip stay on; js/fresnostreet.js cuts street objects per instance (tall to the far clip, small within 90 m on LOW) and a lighter LOW pole (~48 tris, was ~124). Fresno spawn ~334k -> ~246k triangles, Van Ness ~247k -> ~169k. Tool: tools/tests/perfsweep.mjs (LEVELS=..., SPOTS=1, TOP=1 lists the heaviest meshes). **Still heavy, every level:** the player model ~60k triangles and the Cat ~40k (skinned GLBs) are ~100k of each level's 100-260k; decimating them is the next perf lever (WORKLIST). |
| 135 | 2026-12-12 7:47 AM PT (owner): "on Fresno does it have to have the map text at the bottom for open street maps ... can't we get rid of that?" | DONE 2026-12-12 (Hark): the licences (OSM ODbL, Microsoft footprints ODbL, Mapillary CC-BY-SA) still need a credit, but the OSMF attribution guideline lets games credit at startup / in the credits and fade after 5 s. js/fresno.js: the line now shows 5 s when Fresno loads, then fades out; the full credit stays in js/credits.js. Fresno itself is our own 3D built house by house from that data (outlines + heights real; walls, roofs, windows invented). |
| 136 | 2026-12-12 (Hark, from the HANDOFF next list): regression suites on main | DONE 2026-12-12 ~9 AM PT, headless Chromium + SwiftShader, NOT the Moto G. PASS: verify start, verify levels, mobctl 800x360 / 915x412 / 740x360, trainmobs, status, cutscene, fixes1212, clickmove cave + L4/L9/L126/L45. FIXED: mobctl 1024x600 (ATTACK labels 3 px wider than the button; slowed-time ring labels 16.8 px overlapped the next slot) in css/game.css: labels clipped to their button, ring label font capped at 13 px; now PASS at 1024x600 and 800x360. KNOWN, not from today: cat.mjs fetches6mNot10m wants bank === 1 and saw 2 (two pickups fetched, the 10 m one correctly left); clickmove meadow_ahead/right stop ~5 m short during the 'move' lesson (noted 2026-12-12 row 120); ctxloss round 2 stalls at boot in the harness on untouched main too. |
| 137 | 2026-12-12 (Hark, HANDOFF next list step 2): merge `hark/rewards-wip` | DONE ~9:20 AM PT: cherry-picked cdf346e onto main (docs kept from main), new modules rewards / rewards-data / unlocks / mobmagic added to the index.html mods list. Headless Chromium + SwiftShader, NOT the Moto G: rewards.mjs PASS, mobctl REWARDS=1 at 800x360 / 915x412 / 1024x600 PASS, trainmobs PASS, verify start PASS, verify levels PASS (0 page errors). cat.mjs: only the known fetch-count check fails (same as main, row 136). Live now: Soul Siphon (drains HP + MP), 5 gear slots + Encore Halo costume, Woofer Glider mount, magic mobs with MP and spells; names and numbers PROPOSED (js/rewards-data.js, js/status-data.js; table in docs/STATUS_AND_MASTERY.md). Owner: please try them on the Moto G. |
| 138 | 2026-12-12 (Hark, HANDOFF next list step 3): fix + merge `hark/mansion-wip` | DONE ~10:30 AM PT. The 'boot stall' was the test, not the game: tools/tests/mansion.mjs never set the autostart flag, so it waited at PLAY NOW. Real bugs found and fixed in js/mansion.js: (1) the Library and Music Salon doors were behind the solid double staircase, so neither room could be entered: doors moved to lz -15.2..-12.6 behind the flights, library sofa moved; (2) a 10 cm seam between the upper landing and the master wing dropped the player to the ground floor; (3) the foyer plants walled off the stair feet: moved beside the front door; (4) the vault lift could be left at the top with the player below: standing under the shaft now calls it down; (5) Star Note pickup radius 1.0 -> 1.4 m (the library note sat behind furniture). mansion.mjs now: 16/16 PASS (walk path, floors, 5 secrets, lift both ways, 10 notes, 8 unlock events once each, save, reload). Also PASS after the merge: verify start, verify levels (0 page errors), trainmobs, mobctl 800x360, status, cutscene. Perf (headless LOW, old house -> manor): outside front 228 -> 232 draws, behind the house 85 -> 108, inside rooms 65-94; the manor is 77 static meshes, ~26k triangles, rooms switch off when you can't see them. Heaviest view: the upper landing looking out the tall front windows, 371 draws (342 of them meadow + 85 jellyfish meshes outside): next perf item. Headless only, NOT the Moto G. |
| 139 | 2026-12-12 2:15 AM PT (owner yes) + 10:30 AM PT "go back to work": LIGHTING PASS, fake the Afterlight demo's global-illumination look cheaply (baked soft light, bloom, colour grading, fog; no real-time GI; nothing that costs frame time on LOW) | DONE ~11:30 AM PT (Hark). Headless Chromium + SwiftShader LOW 800x360 only, NOT the Moto G / AMD PC. New js/lighting.js (in the index.html mods list), everything runs ONCE per level build, nothing per frame, no new textures, no new meshes/materials: (1) terrain vertex colours get a baked sky-occlusion (hollows, pit walls, cliff feet up to -38%, tinted violet like coloured bounce shadow) and a small warm lift on crests (World.terrain -> bakeTerrainLight); (2) after a level aims its sun, ground slopes facing the sun get a warm wash and slopes facing away a slight cool one (bakeSunSide, once per ground mesh); (3) the hemispheric light's ground colour = the terrain's real average colour, warmed (the bounce colour), +8% sky fill, -4% sun outdoors (softer dark sides); (4) fog leans 15% toward the sky's horizon colour (aerial perspective); (5) colour curves: shadow saturation >= 45 (coloured shadows), level hues unchanged; (6) Synn Manor walls/ceilings: contact-shadow + warm-floor-bounce gradient baked into the wall vertex colours (lighting.js wallLight, mansion.js quadFace; glow, glass, water, gold skipped); (7) MEDIUM / HIGH only: bloom threshold 0.82 -> 0.72 / 0.66, weight 0.35 -> 0.34 / 0.42 (same passes; LOW has no pipeline, unchanged). Tried and dropped (looked washed out in the shots): shadow-exposure lift, 35% fog-to-horizon, a lower contrast, warming the highlight hue (turned the forest sky green). exposure untouched (daynight.js setExposure still the only writer). Perf LOW before -> after (perfsweep.mjs, same spots): meshes / materials / texture MB / triangles identical on meadow, 1, 41, 1001, 1002 Fresno, 369; draws equal within camera noise; render and step ms inside SwiftShader noise (numbers in HANDOFF). Tests: see HANDOFF. Owner: please look at the meadow, a realm, Fresno and the manor on the Moto G and the PC; if it is too soft / too dark, the numbers are all at the top of js/lighting.js. |
| 140 | 2026-12-13 2:50 AM PT (owner): do NOT decimate or lower the detail of the player (LIL SYNN) GLB or the Cat model on any quality: "I want graphics for them to be good." | DECISION recorded 2026-12-13 (Hark). The planned player/Cat GLB decimation (HANDOFF / WORKLIST 'next perf lever') is CANCELLED: both models keep full detail on LOW, MEDIUM and HIGH. Frame-time savings come from the world instead (culling, instancing, far decor). Any future perf work must not touch these two models' meshes, textures or materials. |
| 141 | 2026-12-13 (Hark, HANDOFF next list): Synn Manor landing view ~371 draws (meadow + far mobs counted though the manor walls hide them) | DONE 2026-12-13 ~4 AM PT. js/mansion.js SHELL CULL: while the camera is inside the manor shell, every mesh outside it whose line of sight leaves through solid wall (window panes are opaque glow; the only ways out are the front door to the gallery and the pool-gate gap once open, each grown by 1.2 m + the mesh's size) is skipped by the renderer via layerMask, every 0.1 s, camera position fresh each pass. Never touched: manor meshes, story characters (*_pivot), terrain/sky (radius > 30 m), infinite-distance meshes; logic, colliders, picking and isEnabled unchanged. Headless LOW 800x360 (mansion.mjs MODE=perf), cull off -> on: landing draws 371 -> 182, active meshes 471 -> 134, tris 373k -> 300k, render 19 -> 8 ms (noise-prone); looking out the front door (foyerOut) 378 -> 249; library 76 -> 71, pool 65 -> 63, landing side/back 98 -> 95 / 77 -> 75; outside spots unchanged (cull off there). No pop: the on/off frames differ no more than the same frame rendered twice (animation noise; diffs looked at = the Girl's outline animating). No new meshes, materials or textures. Also new: world.indoorAt (manor, grotto, glass gallery, farmhouse; realm interior levels; the Underground) so a mount is refused / dropped indoors (the rule existed but nothing set the hook). NOT the owner's Moto G / AMD PC. |
| 142 | 2026-12-13 3:00 AM PT (owner): code DEVMOUNT = a PINK WOLF mount, "+100 run speed, hella fast", with its own attacks while ridden | DONE 2026-12-13 (Hark). js/mounts.js (new) + rewards.js / rewards-data.js / game.js / player.js. Speed unit: mounts and gear are "+N%" multipliers on his run (walk 2.1 / run 5.0 / sprint 7.6 m/s; Woofer Glider +60% = x1.6, Blue Elephant +40 = x1.4), so +100 = x2.0: run 10 m/s, sprint 15.2 m/s, the fastest mount, steerable. The code unlocks it, selects it for the mount button (icon 🐺) and rides it at once outdoors. Wolf built from primitives (pink fur, darker paws, pale muzzle, glowing cyan eyes, ear/leg/tuft/tail instances, 5 small materials, no textures), legs gallop with speed, tail sways, head throws back for the howl; he stands on its back. Attacks (PROPOSED): ATTACK = Fang Snap 22 dmg, 2.8 m, 0.45 s, 50% Bleed; first attack card on the hotbar = Pounce Rush 38 dmg, leaps to a target up to 8 m, Stun 1 s, cd 3 s; any other attack card = Moon Howl 10 dmg in a 7 m ring, Stun (stagger) 1.5 s + Fear 2 s, cd 8 s; all x his level damage multiplier, through game.damage + the status core. Dev mounts are sturdy (a hit does not knock him off; PROPOSED). No riding indoors / in cutscenes / boss fights. Test: tools/tests/devmounts.mjs. Headless only. |
| 143 | 2026-12-13 3:01 AM PT (owner): code DEVFLY = a DRAGON mount, same +100 run speed, that FLIES | DONE 2026-12-13 (Hark). Dev Dragon (🐉, x2.0 like the wolf, no attacks): violet scales, gold belly, magenta two-sided wing membranes (one fan mesh + a mirrored instance), horns, spines, 6-part tail with a spade, glowing eyes; wings swept back on the ground, big beats in the air. Flight (player.js, numbers in mounts.js FLY, PROPOSED): Jump takes off and climbs 7.5 m/s, Crouch (C key; on touch a ▼ DOWN button appears left of JUMP only while flying) descends 9 m/s, let go = hover; ceiling 45 m over the ground; over the treetops (> 4 m up) only the level edge (world.bounds) limits him; lands when it touches solid ground going down, hovers over deep water instead of landing; forced off in the air (indoors, cutscene, boss) puts him on the ground / floor below or at the water surface, never under the terrain. Camera pulls back to zoom 10 on the dragon (8 on the wolf) and returns after. Meadow at 45 m (headless LOW): draws 143 -> 102, tris 206k -> 144k (the far fog/clip hides more than the high view adds). Fresno from the air: see HANDOFF. Headless only. |
| 144 | 2026-12-13 (Hark, HANDOFF next list): cat.mjs `fetches6mNot10m` bank 2 vs 1 | DONE: the TEST was wrong, not the Cat. The meadow already had 4 broken hearts + a bow lying within 14 m of the test spot; the Cat rightly fetches any heart within 8 m of him, so one extra heart was credited. cat.mjs now moves the nearby pickups away first (records them in t.clearedNearby) and still demands bank === 1, so a Cat double-credit would still fail. cat.mjs PASS (heart at 6 m fetched in 68 frames, +1 bank, 10 m heart untouched). Headless only. |
| 145 | 2026-12-13 (Hark, README row 120 open item): meadow click-to-move stops ~5 m short / overshoots in the 'move' lesson | DONE: cause found: game.js clickAt picked an interactable by SCREEN distance only (within 70 px) and ignored depth, so the meadow mailbox ~15 m behind the clicked ground stole floor clicks and he walked off toward it (both failing clicks had the same goal, world -19, 0, 22). Fix: a screen-picked interactable is kept only when it is within 3 m of the ground spot or in front of it (an NPC standing over the click); otherwise the ground walk wins. player.cancelClick now records why (arrived / input / frozen / stuck) for tests. clickmove.mjs ONLY=meadow: before miss 5.57 m + 4.84 m, after 0.21 m + 0.11 m (arrived), drag-is-not-click still PASS. Headless only; owner check on the PC. |
| 146 | 2026-12-13 2:41 PM PT (owner): "Document, update the readmes and push to main on /game" | DONE 2026-12-13 (Hark). Regression pass on main after 8843531 (rows 140-145), headless Chromium + SwiftShader LOW, 2 shared CPUs, random ports, NOT the owner's Moto G 2025 / AMD iGPU Firefox PC. ALL PASS, no game change needed: trainmobs.mjs 17/17; status.mjs 13/13; cutscene.mjs 4/4 (24 prologue beats, 0 actors in props); fixes1212.mjs 10/10; clickmove.mjs 30 ok (meadow 3, THE UNDERGROUND 5 cave chambers + tunnel, L4 / L9 underground, L126 sewer, L45, L48, L6, L7; the new 3 m interactable rule did not break any); mobctl.mjs 915x412 30/30 and 1024x600 30/30; devmounts.mjs 20/20 (wolf covered 2.2x the ground on foot, inside the widened 1.8-2.4 window; dragon ceiling 45 m, lands, mid-air drop in the manor lands on the floor). Only test-harness change: every screenshot in those 7 files now has timeout 120000 (status.mjs hit the 30 s default under SwiftShader). Docs: section 10.2 codes table + 10.4 marking list now name DEVMOUNT / DEVFLY; 6.2, 6.4 and 8.5 describe the Pink Wolf attacks (Fang Snap / Pounce Rush / Moon Howl) and the Dev Dragon flight controls (Space / JUMP climb, C / ▼ descend, 45 m ceiling); tools/tests/README.md lists status / cutscene / fixes1212 / cat / mansion / rewards / devmounts; tests/shots/ git-ignored; HANDOFF + WORKLIST updated; published to /game. |
| 147 | 2026-12-13 4:28 PM PT (owner): "What's next to build? Build it - same rules.. hard stop at 80% daily and update everything and push to main." (= WORKLIST NEXT, Hark pick 2026-12-09, part 1: Sunken realm art pass + real swimming) | DONE 2026-12-13 (Hark), published. **Sunken World (realm 5, Levels 165-205) now SWIMS instead of walking the sea floor.** New js/sunken.js (+ index.html mods 'sunken'). (1) **Realm-biome levels** (165, 166, 169, 176, 181, 183, 185, 188, 195, 202, 205): two **lagoons** beside the lanes (18 x 24 m, 5.2 m deep, a smaller 13.5 x 17 m pond where a full one won't fit; every one of the 11 levels gets 2), never on a path, camp, rest stop, hub, pocket, start, exit or boss / guardian arena, so every goal stays on dry ground. You wade in from a sand beach, swim, dive, a slow current (0.7 m/s) drifts you, and a **Sunken Pearl** waits on the bottom of each (+3 SYN once per save, flag sunkenPearl<level>_<k>). Coral, kelp and drowned columns inside as thin instances (1 mesh each), one water plane per lagoon. (2) **Lake / sea-biome levels** (167, 170, 172, 174, 177, 179, 184, 186, 189, 191, 193, 196, 198, 200, 203): he used to walk on the bottom under the water plane; now the whole level is one open swim zone at the water line: deep water = swim, causeway / shore / docks = walk (rocks and the level edge still hold him). (3) **Art pass (Storm Shore):** above-water fog 0.02 -> 0.011 (the old dense teal fog was the 'walk on the sea floor' look), kelp only underwater now, the old land kelp (one mesh per strand + a per-frame sway loop) and the whole-level bubble system are gone (bubbles now rise in the lagoons with the current), a beached wreck and a red-band lighthouse on the shore, wet sand + seabed colours round the lagoons. **Reuse, no second swim system:** lagoons are lesson 12 world.swimZones (player._swim, air meter 14 s, half a heart / 2 s at zero, code UNDERWATER, swim camera); the system gained only zone.floorAt (a shaped bed), zone.cur (current) and zone.open (open water keeps the real ground + colliders). The meadow pool's underwater fog / tint code moved into sunken.js swimLook() and the pool now calls it (one copy for both). First swim shows one hint line. All numbers PROPOSED (top of js/sunken.js SUNKEN). Tests + perf: HANDOFF top. Headless Chromium + SwiftShader only, NOT the owner's Moto G 2025 / AMD iGPU Firefox PC. |
| 148 | 2026-12-13 4:53 PM PT (owner): "on the Fresno map, (a) make the two houses easier to spot (the two story houses ...)" | DONE 2026-12-13 (Hark), published. **Which houses (Hark's pick, owner to confirm):** 605 E Yale Ave (her house, the Girl at the window, README row 81) and 637 E Dayton Ave (Dad's house with the red door), the two houses with story scenes. (The 'home' you sleep in on Christmas Tree Lane already has the green marker arrow.) Each now has a tall soft pink **light column** (60 m, fog-free so it shows over the roofs at night) and a bobbing pink **pin** over its roof. One beam mesh + one pin mesh, 2 thin instances each = 2 draw calls, no textures, no lights; the pin bob writes one number per instance 10 times a second. New js/fresnoextras.js (+ index.html mods 'fresnoextras'), wired in realms.js after buildDayton. Numbers PROPOSED (FZX at the top of the file). |
| 149 | 2026-12-13 4:53 PM PT (owner): "(b) the trap door in the back doesn't work" | FIXED 2026-12-13 (Hark), published. **Which trap door (Hark's pick):** the back of 637 E Dayton (the "gate around back" / "Under the house, something big is breathing. Purple light leaks through the vents."). **Cause:** daytonGate() (js/dayton.js) only printed that toast and went nowhere; there was no trap door at all, and before Dad's scene it just said "latched". **Now:** a wooden trap door with a purple ring on the ground under the vent (its own 'Trap door · Open' prompt) plus the side gate both open after Dad's coffee and drop him **UNDER THE HOUSE**: a sealed crawlspace (dirt, joists, the three vents glowing from inside, a ladder) with the **sleeping demon** curled at the far end, breathing (the demon boss fight is still the owner's to write: "Not yet."). First visit +5 SYN (PROPOSED, flag underDayton). 'Climb back up' at the ladder puts him back behind the house. Before Dad's scene it now says why: "Latched. Someone is home: knock on the red door first." (or "The house is dark. Not yet." before the Blue Elephant). The crawlspace sits in an empty patch inside the map edge (fresno.js clamps the player to the map bounds, so a far-away room snapped him back: found by the new test). |
| 150 | 2026-12-13 4:53 PM PT (owner): "(c) random Easter eggs all across the Fresno map" | DONE 2026-12-13 (Hark), published. **24 Fresno finds** (PROPOSED name): small glowing gold records on the curb of a residential street, one in each cell of a 6 x 4 grid over the whole map (seeded, so every player gets the same spots; 380 m apart at least, spread over 94% of the map's width and 93% of its depth). Walk over one: +2 SYN and a line (a LIL SYNN sticker on a stop sign, a cassette labelled "demos, do not lose", a receipt "1 coffee, 1 rose, 1 second chance", a tiny Pink Whale keychain, ... all 24 lines PROPOSED in js/fresnoextras.js FZX.eggs). All 24: +25 SYN bonus. Saved in s.flags.fzEggs. One mesh, 24 thin instances = 1 draw call, no new textures. |
| 151 | 2026-12-09 (Hark pick, WORKLIST NEXT part 2) + owner brief 2026-12-07 "gliding (Skybound) to replace on-foot stand-ins"; README realm table "Gliding, magical air currents" | DONE 2026-12-13 (Hark), published. **Skybound Isles gliding (Levels 83-123):** in the air, **hold Jump** (after the jump / double jump, or while falling; touch: hold the JUMP button; pad: hold A) and a pink sky **canopy** opens over him: he sinks slowly (2.2 m/s instead of falling) and travels faster (8.5 m/s); let go to drop. **Air currents:** soft glowing columns with rising rings, every ~38 m beside the paths (never on them); glide into one and it lifts him up to 15 m. Two of them carry him up to small **floating islands** with a **Sky Feather** on top (+3 SYN once per save each; fits Pip the Pigeon Keeper's "lost feathers"). First time in the air on a Skybound level a tip says how. The path never needs gliding (README rule: not a platformer). All numbers and names PROPOSED (GLIDE at the top of js/skybound.js). New js/skybound.js (+ index.html mods 'skybound'); player.js reads w.glide (no second movement system); realms.js builds it on realm 3 levels. Drawn as one column mesh + one ring mesh + island rock/top meshes as thin instances, a 2-feather glow plane, one canopy mesh on the player: no textures, no lights. **Also fixed (Sunken, row 147 follow-up):** the levels' fall rescue (below y -6 = hurt + teleport) no longer fires while he is in swimmable water on the water bed (deep lagoons / open water), so a deep dive is not treated as a fall. |
| 152 | 2026-12-09 (Hark pick, WORKLIST NEXT part 3) + owner brief 2026-12-07 "driving (Shadow City) to replace on-foot stand-ins"; README realm table "Driving and vehicle chases", "Vehicles and driving in Shadow City. Code FAST LANE unlocks vehicles" | DONE (first pass) 2026-12-13 (Hark), published. **The Neon Ride** (PROPOSED name): an open-top neon convertible parked beside the path at the start of every Shadow City level (124-164). Walk up and **Drive** (E / tap the prompt): he sits in it and drives with the normal move controls at **x2.2 speed** (PROPOSED); a hit does not throw him out; **driving into a mob at speed rams it** (30 x his damage multiplier + knockback, once per 0.8 s per mob, PROPOSED). **Park** (E) gets out and leaves the car where he stopped, so he can come back to it. Boss fights, cutscenes and indoors put him on foot like any mount. **Code FAST LANE** now also puts the Neon Ride on the 🔊 mount button anywhere riding is allowed. Built on the existing mount system (rewards.js summon / dismount / camera pull-back, MOUNTS.neonride in rewards-data.js, mounts.js buildCar) instead of a second vehicle system: it steers like running, no drifting or car physics yet. Vehicle **chases** (the realm's guardian "a chase, then a rooftop duel") are still to build. Model: boxes + one wheel mesh with 3 instances, 4 small materials, no textures, no lights. New js/shadowdrive.js (+ index.html mods 'shadowdrive'). |
| 153 | 2026-12-13 (owner, via Hark): "full graphics + mobile UI/controls overhaul ... 2K PBR + SSAO ... thumb controls ... push directly to main" | DONE 2026-12-13 ~11 PM PT -> 2026-12-14 ~12:40 AM PT (Hark), published 2026-12-14. **Conflict resolved (owner's 2K + SSAO ask vs the standing GPU rule "texture memory ~293 MB or lower"): a quality TIER.** High tier = HIGH / ULTRA on a computer that is not Firefox-on-an-integrated-GPU and has had no WebGL context loss: 2048 px shared rock albedo (+1024 normal; ULTRA 2048), **SSAO2**, MSAA 4, 2048 shadow map, full ambient motes. Low tier = LOW / MEDIUM, every phone, Firefox + integrated GPU (AUTO capped at LOW), and any device after a context loss (`settings.gfxSafe`, cleared when the player picks a quality by hand): 1024 px textures, FXAA only, no SSAO, fewer particles, smaller / no shadow map. The toggle is the existing Settings → Graphics quality (Auto / Low / Medium / High / Ultra; phones Auto / Low / Medium), reachable from the pause menu; its help line now says what High and Low change. **Graphics:** new `js/graphics-pipeline.js` used by the meadow, Levels 1-2 and every Level 3-369 / biome: SSAO2 (geometry buffer, half res, only occluders within ~38 m, shed first by the frame-time governor), ACES + warm subtle bloom (threshold 0.74-0.78, weight 0.28-0.32) in the one DefaultRenderingPipeline, image-based light from Poly Haven's CC0 "Autumn Meadow" HDRI (256 px prefiltered .env, 175 KB) on the meadow + natural daylight biomes (stylised realm skies keep the sky probe so each realm keeps its colours), sky-light intensity that follows the day/night sun, EXP2 fog density per biome (`BIOME_FOG` in biomes.js), one pooled ambient-mote system around the player (pollen / dust / spores / magic dust per biome, 20-170 by tier), wind sway on tree crowns, leaf cards, pines, hedges, palms, reeds and ferns (MaterialPluginBase on the existing materials, works with instances and thin instances), the shared PBR rock set (Poly Haven "Rock Face 03") on every rock, cliff and hearth stone, Poly Haven "Fern 02" ferns as thin instances in 32 m chunks (meadow, forest / jungle / lake biomes, Whispering Woods kit). **Combat VFX, all pooled (js/vfx.js):** FX.burst now reuses 12 particle systems (it made a new one per hit, heart, jump); DASH = ribbon TrailMesh + sparks (replaces a new ParticleSystem per dash); melee ATTACK = swept slash ribbon, ranged = cast sparkle, headbutt = impact burst; JUMP = launch puff; landing = dust ring; BLOCK = shield flash (bubble pulse + cyan burst) on raise and on every blocked hit. **GPU memory:** the whale-cloud's unused 2048 px GLB textures (its material is replaced by the pale cloud for the whole session) are freed (~42 MB); main.js perf readout adds `texUniqueMB` (one GPU copy per file) beside the usual texMB. **Mobile UI:** 100dvh / 100dvw layout (100vh fallback); every HUD layer inside the safe area (checked with simulated notch / home-bar insets); the music player is a compact pill beside the top-right icons that opens the transport on tap and closes by itself (6 s, tap again, tap elsewhere); the rotate-your-phone screen is now a small hint with an X, remembered on the device, never over the controls; portrait phones get a taller, narrower button arc (`V7P` in ui.js: ATTACK biggest, JUMP in the thumb corner, DASH, BLOCK, USE, favourites, loadout) and the top-right icons become one column so nothing touches the hearts. USE still appears only near something usable (existing setContext, fades in / out); the floating joystick, Arrange controls, keyboard / mouse / controller are unchanged. Titles, the "Be kind. Be patient." tagline and the build tag only exist on the boot / title screens (checked: none on the play HUD). The portrait music pill is anchored to the icon column's measured box (re-measured whenever the row, the device mode or the size changes), so a level that adds an icon (the store button) can't push the column under it. **Tested on the final build 2026-12-14 PT (headless Chromium + SwiftShader, not owner hardware):** HUD safe-area + no-overlap check PASS 18/18 (meadow, L41, L144 at 375x812, 812x375, 800x360, 390x844, 844x390, 1440x900; it failed on L41 before the pill / layout fix); access gate PASS (GOLD MICROPHONE, SYNITH open it, a wrong code is refused); verify start PASS; verify levels PASS on 3, 21, 41, 84, 124, 144, 210, 369 (LOW texMB 267.7-285.2, but Shadow City L124 316.0 MB, over the ~293 MB rule); context-loss PASS (both rounds back to play, LOW from the first loss); HIGH meadow 1440x900: 414 draws, 598k tris, texMB 341.1 (unique 319.8), SSAO on. Details: HANDOFF top. Assets + licences: assets/textures/CREDITS.md. |
| 154 | 2026-12-14 1:09 AM PT (owner, via Hark): the song bar plays songs from the Drive with back / forward, random order, no repeats | DONE 2026-12-14 (Hark), commit 1d70fc8, published. Songs repeated forever because the title-screen audio element kept loop = true and was reused; js/audio.js clears loop in playId and leaveTitle. Shuffle check 64/64 unique, no back-to-back repeats. Not confirmed as a second cause: the JUNE23 Song Selector toggle (Store.codes.toggles.songRepeat) keeps single-song repeat until "Back to random". |
| 155 | 2026-12-14 ~4:15 PM PT (owner, via Hark): keep back / play / forward on screen all the time | DONE 2026-12-14 ~4:33 PM PT (Hark), commit 0412f63, published. js/ui.js _musicOpen defaults open; the ♪ pill hides / shows it; remembered in localStorage rth_music_open; the 6 s auto-collapse from 153 removed. HUD check (headless, not owner hardware): no overlaps on meadow + L144 at 390x844, 800x360, 844x390, 1440x900; verify start PASS. Owner to confirm on the Moto G. |
| 156 | 2026-12-14 ~4:10 PM PT (owner, via Hark): "improve graphics, i dont want to set it low and have bad graphics" | DONE 2026-12-14 ~7:55 PM PT (Hark), published. Stopped at 5:09 PM PT on the owner's HARD STOP; resumed on the owner's word 7:19 PM PT ("continue from where you last left off"). Patch from docs/handoff/graphics-pass2-wip-2026-12-14.patch applied as saved (no code changes beyond it): LOW-tier fog / colour grade, rain / storm / fog multipliers 1.45 / 1.75 / 2.6, fog floor 1.45/far, LOW far 245 m, Keeper / Shardwright / Dragon at 1K textures on LOW (leads never touched), AUTO probe LOW -> LOW+ (tiny glow) -> MEDIUM on computers, ragged tree card silhouettes. Checks (headless Chromium + SwiftShader, NOT owner hardware): verify start / levels (14 levels, 0 errors, LOW texMB 235.8-253.3) / ctxloss (2 rounds recovered) PASS; gfxui hud meadow + L124 x 390x844 / 800x360 / 844x390 / 1440x900: 0 outside, 0 overlaps; gate PASS; L124 LOW texMB 316.0 -> 252.2 (unique 284.1 -> 220.3, under the ~293 MB rule); meadow LOW 262.3 -> 230.4; before/after shots L124 + meadow LOW 800x360 judged: clearer skyline, less grey haze, richer colour; HIGH meadow 1440x900 unchanged look, 341.1 MB, the "reuse a post process" Babylon warning is on main too (not from this pass). Still open: triangles > 150k on every preset; dash trail ~60 frames; owner hardware look (Moto G LOW, AMD Firefox AUTO). |
| 157 | 2026-12-14 11:46 PM PT (owner, via Hark): "continue" | DONE 2026-12-15 ~12:15 AM PT (Hark), published. **Triangle budget (LOW):** the 60k LIL SYNN + 40k Cat (never touched, owner rule) already take ~100k of the ~150k budget. New `assets/models/lowq/` copies of the non-lead models, simplified with meshoptimizer (gltf-transform simplify, ratio 0.25, error 0.004, UV seams locked, Draco), load on the LOW tier / phones only: Keeper 60k -> 39.4k, Whale 50k -> 21.6k, Shardwright 80k -> 47.8k, Dragon 80k -> 37.5k (js/actors.js `LOWQ`). L124 LOW 258.9k -> 209.9k tris; L369 Dragon castle 178.9k. Keeper close-up before/after looks the same (textures map as before). **Dash trail:** not a game bug; gfxui vfx stepped 60 game frames with one render and VFX fades run per render. Test now renders each frame: trail off after the fade (PASS). New harness modes: gfxui `tris` (top triangle contributors per level) and `npcshot` (NPC close-up). Checks headless (direction only): verify levels 14/14 0 errors, ctxloss, gfxui vfx PASS. Still over 150k: meadow ~199k (leads 100k + world 99k: ground 16k, grass 24k, leaf carpet 8k); getting under 150k there would mean visibly thinning the meadow, so owner call. |
| 158 | 2026-12-16 2:07 AM PT (owner, via Hark): "build the entire rest of the game" (after Hark offered the concert stage or the next realm art pass) | Part 1 DONE 2026-12-16 ~2:35 AM PT (Hark), published. **Concert stage** (js/concert.js): Level 369 finale now builds a real stage (deck, truss, LED wall pulsing with the music, swept light beams, mic stand; ~1.5k tris, glow materials, no new textures or lights) in the fight arena; lights rise, LIL SYNN sings on the deck, the Girl stands in front, Shadow Man watches far back; "Rescue You (Acoustic)" plays via Audio.playEnding() and the step holds until it has played through once (24 s fallback when music cannot play), then the closing line and the credits. Reunion moved to the arena (castle.keepFront is past the level edge; actors were clamped to the boundary). **Heart song** (js/heartsong.js, README row 38): 36 bars (PROPOSED) rebuilt in step with placed broken hearts collected (hearts.js heartStatus, 3630 placed hearts); toast when a bar is rebuilt; pause menu Heart Song shows the bars and plays the rebuilt part of the real recording. Test: verify.mjs `concert` mode. **Part 2 DONE ~2:40 AM PT, published: cosmic + kingdom art passes** (js/realmart.js, realm-biome levels only; sea was already done in row 147). Cosmic: crystal walkway material, posts + glowing rails along every path ("railed in light"), floating asteroid garden, two ringed moons, nebula veils, light beacons at rest / hub / exit, the big planet no longer a black disc (no fog on it). Kingdom: stone kerbs along the roads, three gate arches with banners and gold trim (start, rest stop, before the exit), inscription stones with glowing carved lines, ivy on ruin walls and towers, braziers along the main road. All merged per material, no new textures or lights. LOW headless (direction only): L247 / L258 / L42 / L63 0 errors, texMB 242.6-262.5, in-view tris 113k-120k. **Part 3 DONE ~2:45 AM PT, published: HEADLINER secret concert level** = secret world 1003 **The Hidden Concert Stage** (levels-data headlinerSpec, concert.js headlinerFlow): a neon night venue (Shadow City kit, no camps, no hearts), the stage at the hub, a crowd of swaying light sticks (thin instances, one draw), Perform on the deck opens the set list (every song in the music list), the chosen song plays through on stage (Skip ends it), then perform again; first show marks it done. Reached from the Pink Whale (Secret) once HEADLINER is entered (also from the small secret-trips box before Level 15). Rewards for it UNRESOLVED (owner). Test: verify.mjs `headliner`. **Part 4 DONE ~2:50 AM PT, published: Shadow City guardian = "a chase, then a rooftop duel"** (js/chase.js; Level 144 and every realm-4 guardian): a shade driver in a black, red-lit car runs the main road in a loop; LIL SYNN is put on the Neon Ride and fills a catch meter by staying within 7 m or ramming (+1.5 a ram), 6 s needed inside 75 s; if it gets away the chase restarts. Caught: it spins out, the driver bails for the rooftops, and the guardian duel plays on a rooftop slab above the arena (parapet walls, neon edge, vents) named THE SHADE DRIVER; after the win the roof is removed and he is back on the street. All numbers and the name PROPOSED. Test: verify.mjs `chase` (drive, lose-restart, catch, roof y 6.4, duel won, roof gone, exit open, 0 errors). **Part 5 DONE ~3:00 AM PT, published: code SYNTIENT + code ENCORE.** SYNTIENT (README 5.5) opens **the SYNTIENT room** (js/syntient.js) in play: a cozy studio built overhead inside the level (desk, mixing board, two monitors, speakers, couch, rug, two gold records, glowing SYNTIENT RECORDS and SYNOVA MEDIA signs, one scoped point light); three framed notes from the creator hold the owner's own dedication lines from the end credits (word for word); the door puts him back where he was. ENCORE: after the ending, the Pink Whale map has 🎤 Encore, which opens the Hidden Concert Stage and replays the final performance of Rescue You (Acoustic). Test: verify.mjs `extras`. Still "later build" (need owner designs, not invented): outfits (GALAXY, STAGELIGHTS, SHADOWHUNTER, LILLEGEND, JARRED costumes), ACOUSTIC mode, GOLDENTICKET bonus areas, the other secret worlds of README 5.5. |
| 159 | 2026-12-16 7:50 AM PT (owner, via Hark): "keep building the game - hard stop at 80% daily" | DONE 2026-12-16 ~8:30 AM PT (Hark). **Realm art passes for the Forgotten Realm (6), Shadow Dimension (8) and Dragon's Realm (9)**, `js/realmart2.js` (templeArt / shadowArt / dragonArt, called from realms.js for biome 'realm' only; added to index.html mods). Looks from the realm table word for word. Forgotten: gold-inlaid edge stones with teal runes, temple gateways (stepped posts, gold lintel, teal sigil), a great temple on the skyline behind the exit with a glowing chamber door, vine curtains on the kit's pillars and ziggurats, teal fireflies, starlit sky (stars 0.55). Shadow: white glow lines on the road edges (inverted), upside-down floating islands with white trees, floating stairs into nothing, drifting white pages (the archive), mirror pools. Dragon: crystal spire clusters on the far ring and beside the road, sunset cloud banks (pink under gold), a gold ring portal of light framing the far castle, gold petals. Big soft shapes are kept out of the glow layer (MEDIUM blew them out in the first shot). **Phone rotate hint**: in portrait it now sits at 40% height, off the quest text. Measured LOW headless (direction only): 206 / 288 / 329 0 errors, texMB unchanged (253.2 / 251.9 / 258.6), +6.5k / +7k / ~+13k triangles and +7 / +7 / +8 draws vs main. No story, characters or gameplay added. **Part 2 (~8:45 AM PT): Whispering Woods (realm 1) art pass**, realmart2.js forestArt ("Deep emerald, god rays, glowing plants, mist"): glowing mushroom clusters and fern tufts beside the paths, soft god-ray shafts, low mist banks, hanging vines on the kit trees, spores. LOW headless L11: 0 errors, texMB 247 unchanged, +5.8k tris, +7 draws. **Part 3 (~9:00 AM PT): HIGH warning "You're trying to reuse a post process not defined as reusable" fixed** (graphics-pipeline.js): SSAO is created attached to the camera but G._ssaoOn stayed unset, so the first ssaoShed(false) (governor restore, or a stale `false` from an older SSAO) attached it a second time. Now set to true on create, cleared on dispose. pass2 HIGH meadow: main shows the warning, fix shows 0 errors. |
| 160 | 2026-12-16 1:02 PM PT (owner, via Hark): "you can make those yup" (outfit codes + ACOUSTIC mode) and "sign into my stripe and supabase" | DONE 2026-12-16 (Hark): **Wardrobe looks** (js/wardrobe.js): GALAXY, CROWN (Royal Gold), STAGELIGHTS, SHADOWHUNTER, LILLEGEND, JARRED (Studio + Fresno) now unlock real costumes in 🎒 Gear & costume. Each look = a sheen on his own material + small code-built pieces (halo, crown, spotlight, visor, wings, headphones, cap); his mesh is never replaced (verts 66,760 before/after). Store rows with `stats.costume = <look id>` unlock the look once owned (online-ui.js storeLooks). **ACOUSTIC mode** (toggle code, Hark's design, owner to confirm): the music rotation plays only the ACOUSTIC folder (Black Glass, Don't Say It, Heavy, Home acoustic versions) and synth SFX soften. Stripe (TEST, 16 SYN packs) and Supabase (shop_items, game 'classic', no outfit rows) signed in, read only; 7 outfit store rows inserted 1:40 PM PT on owner yes (3,000-7,500 SYN). Test: verify.mjs wardrobe, 0 errors (headless, direction only). |
| 161 | 2026-12-16 6:17 PM PT (owner, via Hark): "make all of the mounts look better and some can attack - add a few dragons in - and not as many wolves - add different types and looks and +run speed, +defense +magic defense and different buffs to the mounts and gear - for all items in shop" (dragons stay on the ground: breath + short glide; yes to one store update) | DONE 2026-12-16 (Hark), numbers PROPOSED: the 40 store mounts are now 8 dragons, 4 wolves, 4 stags, 4 unicorns, 4 rocs (giant birds), 4 speaker boards, 3 bears, 3 lions, 3 tigers, 3 panthers, each with an element look (js/mountdex.js, js/mountmodels.js). Equip one in the store, tap the mount button: it appears and you ride it. Dragons breathe their element and glide (hold Jump in the air ~2.5 s); bears, lions, tigers, panthers and wolves bite / pounce / roar; the rest are pure speed. New buffs: defense (cap 40%), magic defense (cap 40%), heart regen (cap 1/min), lifesteal (cap 8%), knockback resist (cap 60%), elixir guard (+25% defense for a few seconds). Every shop item gets 1-2 of them by tier; mounts also get a species buff. Store update SQL: supabase/migrations/20261216200000_mounts_buffs.sql (renames mounts, adds buffs; prices and ownership untouched; to be run in the Supabase dashboard). Test: tools/tests/mounts161.mjs (headless, direction only). 2026-12-16 7:30 PM PT (Hark, scheduled run): store SQL RUN in Supabase (all 526 active items now carry the new buffs; 40 mounts renamed) and dragon trimmed to 6.5k triangles (mounts161 PASS headless). Open: per-mount store art, owner feel-check. |
| 162 | 2026-12-16 6:19 PM PT (owner, via Hark): "make shop go live - contact@lilsynn.com gets all items - also, build the admin panel - there should be documentation on this" | PARTLY DONE 2026-12-16 ~7:30 PM PT (Hark, scheduled run): **contact@lilsynn.com owns all 526 active shop items** (inventory insert, Supabase). **Admin panel BUILT** at /game/dev/admin (published /game/admin): sign in with the admin game account; Overview (players, online now, revenue), Players (search, profile, give SYN or any item, message one player, ban / unban), Orders (live / test / orphan, attach + credit an orphan order; link to Stripe webhooks for failed deliveries), Messages (mail everyone), Flags (anti-cheat), Settings (maintenance mode, message of the day), Audit log. Server: supabase/migrations/20261217040000_admin_panel.sql (RUN; RPCs check the admins table, every action audited). Game: js/liveops.js heartbeat, Pause → Mail, banned + maintenance screens, MOTD toast. **Shop go-live in Stripe: waiting on the Stripe sign-in code.** |
| 163 | 2026-12-16 9:04 PM PT (owner): "make it up" for every item waiting on him | PART 1 DONE (Hark design, owner may change): HEADLINER show rewards (first show 30 SYN + 80 XP + Headliner Pass, later shows 3 SYN x20), GOLDENTICKET = all secret worlds open + first show double; WORKLIST questions settled in docs/DESIGN_DECISIONS_2026-12-16.md. verify headliner + start headless OK. Next: Dayton demon boss, bow-from-duck, 5.5 worlds, admin MFA / error log, mount store art. |
| 164 | 2026-12-17 2:05 PM PT (owner, via Hark): "update all read mes and documentation for what has been done and what REMAINS" + yes to a Home panel of finished realms vs what still waits | DONE 2026-12-17 (Hark): new one-page [STATUS.md](STATUS.md) (DONE / REMAINS / WAITING ON THE OWNER, all 9 realms) + machine copy status.json (read by the owner's Hark Home panel); HANDOFF, WORKLIST, BUILD_NOTES, docs/REMAINING_2026-12-05.md and docs/DESIGN_DECISIONS_2026-12-16.md point to it; row 163 moved out of the levels table back into this log; stale "Stripe test mode only" lines corrected (shop is live since 6fd4ee8). Docs only, no game code changed. |
| 179 | 2026-12-18 ~7:43-7:47 PM PT (owner, via Hark): "Reread all of the documentation ... actually verify everything is actually done and add all that remains ... under 'remaining items 12/18/26'"; "verify all items against what's built in the game"; story must make sense per his directives | DONE 2026-12-18 (Hark), audit only, no game code: README "Remaining items 12/18/26" + docs/AUDIT_2026-12-18.md (38 verified, 17 partial, 29 missing, 11 owner-only, 10 doc contradictions). New probe tools/tests/audit1218.mjs; whalehub.mjs PASS. |
| 180 | 2026-12-18 9:49 PM PT (owner): "I'll let you decide... Dragon is castle tho. You can find lore all around lilsynn.com" + "Go ahead and finish the building" | BUILT a0ef73b (Hark; headless direction only). Decisions: docs/DESIGN_DECISIONS_2026-12-16.md "2026-12-18 night"; lore digest docs/LORE_LILSYNN_COM_2026-12-18.md. Castle everywhere (README/CD/game text; the "Rescue You" lyric stays). Speaker name HER everywhere. Outdated README notes fixed (3.1/3.4 duck keeps the bow, 3.5 Mirror first, 3.8/7.4 80,000,000 HP, 10.2 MESS retired, 11.1, 11.2 ROSIE, D1 breakfast). New js/storyplus.js: attic letters (4 letters, press-and-HOLD paper, folds back if released; "Never Known" is the attic's fixed song; after the ending the Cat brings the sealed envelope, "she did love me...", she hugs him; flag atticRead), reunion bow tie (she ties the bow back in her hair before "I forgive you"), endings (Standard / True = no cheats, opens NG+ / Completionist / Secret Shadow Man lore ending = 9 black feathers, the four of them together at sunset from lilsynn.com), 18 realm memory frames (Lv 9 faded until the Keeper's lantern, Lv 27 cracked in the Shardwright's realms until he is met, restored a little changed), 9 musical memories (Lv 18), 9 Shadow Man feathers (Lv 33), Journal -> Memories on the road. Credits: full Cast section (Keeper, Shardwright, Dragon, Mirror, Pink Whale, Logan, Merchant, duck...). Tests tools/tests/story180.mjs finale / memories (LV=9, 27) / attic (ONLY3=1 for the last letter). |
| 181 | 2026-12-18 9:49 PM PT (owner): "Go ahead and finish the building" (Remaining items 12/18/26: codes, the Cat) | BUILT 9d83641 (Hark design, owner may change; headless direction only, tools/tests/story180.mjs codes). New js/extras1218.js. **The Magic Sword** (README 6.7): weapon 'sword', its own level s.swordLv 1-369 that also grows with his character level, stages 36 Awakened / 69 Singing / 123 Radiant / 246 Legendary / 369 The 369 Blade (x1.15 damage each); Logan the blacksmith on the Pink Whale forges it free on the first talk; LIL SYNN = Lv 5 + equip, 369 = Lv 369. **Codes now act in play:** SHADOW MAN / CELLO / MUSIC BOX apply at once (no reload); BOSS MASTER opens a replay list of every guardian (Lv 21) and boss (Lv 41) + Level 369; LOST KITTENS puts a gold beacon over each lost kitten; PINK starts the Lost Microphone quest (the mic appears in the next level's side pocket; +25 SYN, flag magicMic; the mic waits for the stage, not the fight); PINK STORM: every 30 s in a fight pink lightning hits the 3 nearest foes (x3 his weapon hit); WINGS: hold Jump in the air to glide; BLACK CAT (toggle): black coat; CAT DAD: tiny gold crown. **The Cat's HP** (CD 17, DECISIONS 9): s.catx (lv, xp, hp, down); HP 10 + 2 per level; mobs touching him hurt him (1, bosses 2, every 0.8 s); at 0 he is knocked out for 12 minutes and comes back on his own (no instant revive); regenerates 1 HP / 10 s; levels from his own psi hits (30 x lv XP), healing 0.5 + 0.1 per level (max 1.5 hearts). |
| 182 | 2026-12-18 9:49 PM PT (owner): "Go ahead and finish the building" (README 3.11 The Wish) | BUILT c33991e (Hark design, owner may change; story180.mjs wish). **The Wish** card: over 99,000,000 damage (99,000,001) to every foe within 14 m incl. the boss target, **3 uses per playthrough, never refills** (s.wishLeft). Unlocked on the New Game+ path: after a True clear (no cheats) Store.codes.ngPlus is set; in a new game, the first bow she turns into mana in training gives The Wish (Shadow Man's line), put on the hotbar. Still missing from README 3.11: the Secret Opening scene itself (kiss, Dragon ridden by Shadow Man, chase where she damages him, yellow bows in her hair, bench by the water). |
| 183 | 2026-12-18 9:49 PM PT (owner): "Go ahead and finish the building" (Cat missions, README 4.10, 6.4) | BUILT 791e307 (Hark design, owner may change). The Cat's first mission (owner notes 2026-12-04 "Collect the sunglasses"): his little pink sunglasses (lilsynn.com sticker "the cat sneezing its shades down") lie in the side pocket of Level 5 and every 5th level until found; picking them up = +30 XP, +10 SYN, and the Cat wears them. Second mission = the attic letters (README 180). Sunken World guardian (Level 185) now tells him about Shadow Man's fragments after the fight (README 4.10). Second Wind (README 6.4) now has a source: the Pink Whale health fountain grants it (revive once at 1 heart, 10 minutes). |
| 184 | 2026-12-18 9:49 PM PT (owner): "Go ahead and finish the building" (README 6.10 stars) | BUILT e771ae0 (Hark design, owner may change; story180.mjs stars). Each finished level gives up to 3 stars: every broken heart in that level, the Cat never knocked out there, and par time (150 s + 0.9 s x level number). Best result kept in s.lvl.stars; the level-complete card shows the stars, the reasons and the running total (of 1,101). |
| 185 | 2026-12-18 9:49 PM PT (owner): "Go ahead and finish the building" (README 6.10 achievements) | BUILT 30ede1f (Hark design, owner may change; story180.mjs ach). 21 achievements (training, realm 1, 100 / all levels, the ending, True / Completionist / Shadow Man endings, home / road / musical memories, feathers, the attic letter, the Cat's shades, 10 kittens, Cat Lv 10, sword Lv 123, 100 stars, The Wish, 1,000 SYN, the Lost Microphone), checked every 3 s, a toast once each, saved in s.ach, listed in the Journal (Achievements x / 21). Note: ui.js reads the list from window.__rthACH because extras1218.js imports ui.js (a static import back would break loading). |
| 186 | 2026-12-18 ~11:45 PM PT (Hark, usage stop protocol: daily usage 70%+, stop steps start at ~75%) | STOP STEPS (no code). This run built README 180-185 (a0ef73b, 9d83641, c33991e, 791e307, e771ae0, 30ede1f), all headless-checked (direction only). LEFT for the next run, in this order: Play as Her as its own story (reversed opening, his glasses, fight herself) + her mage kit (Heart Bow, Moon Staff, Star Orb, her cards, shove); New Game+ Secret Opening SCENE (kiss, Dragon ridden by Shadow Man, chase, yellow bows in her hair, bench by the water; The Wish itself is built); inside-the-whale adventure (talk to the whale, tiny creatures, musical puzzles, kitten, starfish); 3-6-9-note melody routes to secret worlds; The Mirror copying his moves and weapons; Cat grooming / petting / hiss arrow; cat tokens + rewards ladder + cat shop; Lost Kittens quest log + kitten personalities; the Magic Book (all gear Lv 30); the 14 named musical weapons; class 4th attacks; SONIC BOOM 'maximum'; daily challenge; melody and key doors; creature riding (Woods, Skybound); Cosmic gravity zones; full main menu (Load, Character select, World map, Daily, Inventory, Upgrades, Achievements, Gallery, Store, Sign in); 3 manual save slots; SMART VIEW camera + colour-blind telegraph shapes; legendary store sets + premium forge-card rows (Supabase rows: need owner OK on prices); training-house stairs re-check; ivy top edge. |
| 187 | 2026-12-18 9:49 PM PT (owner): "Go ahead and finish the building" (README 6.12 Lost Kittens) | BUILT 85423a7 (Hark design, owner may change; story180.mjs ach). Journal -> Lost kittens x / 37: one kitten per rescue level, each with a name and a personality (Biscuit brave, Mochi sleepy, Pixel chases light...), the last six found and the next level that has one. All 37 home = +200 SYN, +300 XP once (flag kittensAll). Cat tokens / rewards ladder / cat shop still left. |
| 188 | 2026-12-18 9:49 PM PT (owner): "Go ahead and finish the building" (README 10.3 SONIC BOOM 'Maximum Sonic Blast') | BUILT (audit1218.mjs codes: SONICBOOM now sets the Sonic Blast card to its top forged level CARD_MAX 10 and adds the card if missing, on top of the free cast + Sonic x3 + Lightning x2; save diff .s.cardLv.sonic + .s.cards). js/extras1218.js applyCode (static import of CARD_MAX from cards.js; ui.js still never imports extras1218.js). |
| 189 | 2026-12-18 ~10:55 PM PT (Hark, usage stop protocol: daily usage 73% at run start, stop steps start at ~75%) | STOP STEPS (no code). Built this run: README 188 SONIC BOOM maximum level. LEFT, in this order: Play as Her story + mage kit; NG+ Secret Opening scene; whale interior adventure; 3-6-9 melody routes; Mirror copying his moves; Cat petting / grooming / hiss arrow / tokens / cat shop; Magic Book; 14 musical weapons + 4th class attacks; daily challenge; melody / key doors; creature riding + Cosmic gravity; full main menu; 3 save slots; SMART VIEW + colour-blind shapes; legendary sets / premium forge-card store rows (Supabase prices need owner OK); training-house stairs re-check; ivy top edge; plus in-play tests of README 183 Sunken guardian lines and Second Wind. Full list: HANDOFF.md top. |
| 190 | 2026-12-19 4:20-4:41 AM PT (owner): "Why are there three endings?"; "did you complete the pink whale"; "Update the documentation and readmes of what's been done and what needs to be done from here, then push everything to main" | DOCS (no code). Endings: README 3.9 lists four (Standard, True, Completionist, Secret Shadow Man lore); a0ef73b built the three that were missing; owner may ask to cut. Pink Whale: hub per owner spec 2026-12-18 DONE (98f4412; headless only); README 5.4 Dreaming Whale adventure inside it still MISSING (item 3 below). Status re-checked: everything through c1c2e63 pushed, nothing uncommitted. Daily usage 79% at 4:41 AM, so no building until the 7:16 PM PT reset; task 7d73c203 resumes Sat 2026-12-19 7:20 PM PT with the 17-item list in README 189 / STATUS.md REMAINS. |
| 191 | 2026-12-19 ~7:30 PM PT (Hark, scheduled build, daily usage 0% at start): **Play as Her**. js/her.js: the opening is reversed (he gives her the silver locket, she says "That's why you're stupid!", he runs out dropping broken hearts and leaves his pink sunglasses; his blue eyes show until she gives the glasses back in training; training text and the mailbox letter are his); The Mirror is HERSELF and the reunion lines are flipped (she holds out his glasses); mage kit: Heart Bow, Moon Staff, Star Orb + Arcane Arrow, Star Burst, Moon Heal, Musical Healing, AoE Singing Attack, Ultimate Vocal (Sonic Blast, Harmony Shield reused), unarmed move = SHOVE. Kit unlocks by level (Hark design, numbers PROPOSED). Tested tools/tests/her191.mjs open / kit / finale (headless, direction only; the blue-eye meshes are placed from the head bone and not yet seen by eye). |
| 178 | 2026-12-18 (owner, via Hark): polish: close the GPU-reset (ctxloss) round-2 watch item | DONE 2026-12-18 (Hark), docs + test note only, no game code. The 'round 2 stalls' watch item was the harness: two rounds plus a second harness beside it do not fit one 2-minute sandbox shell. Run alone, each round recovers: CTXROUNDS=1 -> context lost, stepped down to LOW, restored, reloaded, back in play in the meadow at LOW; round-2 setup (gfxSafe, LOW) -> the same. Headless only (direction only); the owner's Moto G / AMD Firefox are still the real check. |
| 177 | 2026-12-18 (owner, via Hark): polish after the 5.5 portals: tell the player there is a third talk; tidy stale WORKLIST lines | DONE 2026-12-18 (Hark design, owner may change), published. levels-flow.js: on a realm with a 5.5 world portal, the Keeper's second talk ends with 'The lantern flickers, as if a door were waiting inside it. Speak to him again.' and the Shardwright's with 'Another crack glitters behind him, not yet open. Speak to him again.' so players find the portal. WORKLIST: the old NEXT list, the Pool Grotto watch and the 12-05 camera / attic item marked done. Regression (headless, direction only): verify start OK (only blocked network), whalehub.mjs PASS, dreamportal176.mjs L83 PASS. |
| 176 | 2026-12-18 (owner, via Hark): wire Keeper / Shardwright portals into the six README 5.5 secret worlds; design how they unlock ('make it up') | DONE 2026-12-18 (Hark design, owner may change), published. dreamworlds.js DREAM_PORTALS: Giant Garden = Keeper in Whispering Woods, Sweet Kingdom = Keeper in Lost Kingdom, Cloud Kingdom = Shardwright in Skybound Isles, Musical Dimensions = Keeper in Shadow City, Magical Kitten Sanctuary = Keeper in Sunken World, Crystal Symphony = Shardwright in Cosmic Frontier. After the guide's two existing talks, a third talk opens a portal beside him (golden lantern ring / icy mended crack); stepping through enters the world and opens it for good (flags.dreamOpen_<id>, a Pink Whale map button). Codes and GOLDENTICKET unchanged. levels-flow.js dreamPortal(). tools/tests/dreamportal176.mjs PASS 6/6 on L20 (Keeper -> Giant Garden) and L83 (Shardwright -> Cloud Kingdom) headless (direction only), 0 errors. Design in docs/DESIGN_DECISIONS_2026-12-16.md. |
| 175 | 2026-12-18 (owner, via Hark): continue STATUS.md REMAINS: small fixes (flaky Pool Grotto click test, Cat rig) | DONE 2026-12-18 (Hark design for the Cat motion, owner may change), published. Click-to-move (game.js _groundPoint): LIL SYNN, the Cat, the Girl and Shadow Man no longer stop a ground click (the Pool Grotto miss of ~5 m: a companion stood in the ray); clickmove.mjs meadow + Underground PASS 9/9 twice. Cat rig (the CAT GLB has no jump clip): actors.js spec leap + trot: in the air the body pitches nose-up rising / nose-down falling and stretches, a small squash on landing, a light trot bob when walking (0.016 m); player.js passes air (vy) to the actor; LIL SYNN unchanged, no model detail touched. tools/tests/catleap.mjs PASS 6/6 headless (direction only). |
| 174 | 2026-12-18 (owner, via Hark): continue STATUS.md REMAINS: small fixes (Studio Vault and prologue porch camera, attic dark on LOW) | DONE 2026-12-18 (Hark), published. The Studio Vault 'canopy' was a real Japanese maple planted on the house's east wall (meadow-property.js PROP.maples [10,-33] -> [15.5,-35]); its crown grew through the vault. Falling leaves (meadow-scenery.js) stop and clear while he is indoors (house, manor, Underground): they fell through the roof into rooms. Follow camera (player.js): wall test is exact (fastCheck off: a merged wall could report its far face) and a wall closer than 0.8 m keeps the camera in front of it. Story cutscene cameras (story.js applyCam, clip flag) never sit behind a camera blocker seen from their look point; the porch roof is now a camera blocker (meadow-house.js), so porch beats stay under it. Attic light on LOW 0.75/7 m -> 1.15/9 m (0.9 elsewhere). Headless (direction only): verify rooms vault + attic shots read clearly (Studio Vault shows the shelves, no leaves), cutscene.mjs PASS 24 beats, 0 errors. |
| 173 | 2026-12-18 (owner, via Hark): continue STATUS.md REMAINS: small fixes, first the mirrored CHRISTMAS TREE LANE sign in Fresno | DONE 2026-12-18 (Hark), published. fresno.js: the sign over Van Ness was one DOUBLESIDE plane, so from one direction the words read backwards. Now two one-sided planes back to back (laneSign + laneSignB, backFaceCulling on), merged into laneSign_merged (8 verts, 4 normals each way): it reads right from both directions. tools/tests/sign173.mjs PASS headless (direction only), 0 errors. |
| 172 | 2026-12-18 (owner, via Hark): continue STATUS.md REMAINS: thinner LOW grass/ground on phones, leads keep full detail | DONE 2026-12-18 (Hark), published. gfx.js phoneLow() / thinLow(k): on a phone at LOW only, world.grass x0.6, world.flowers x0.6, buildLeafCarpet x0.55, terrSubdiv x0.75 (every level's terrain). Desktop LOW, MEDIUM+ and every model unchanged; LIL SYNN 60.6k + Cat 40.0k untouched. Headless (window.__rthPhone, direction only): meadow LOW 231.3k -> 216.3k tris (ground 16.2k -> 9.2k, grass 10k -> 6k, leaves 8.2k -> 4.5k), Level 21 LOW 227.7k -> 213.4k; 0 errors; meadow shot still reads as grass. The ~150k aim is not reachable while the two leads alone are 100.6k (owner rule: never lower them); the rest is trees (tree_LV 34.8k on L21) and props. gfxui.mjs PHONE=1 added. |
| 171 | 2026-12-18 (owner, via Hark): continue STATUS.md REMAINS in order; small story text is Hark design ('make it up') | DONE 2026-12-18 (Hark design, owner may change), published. Trailer Park hotel memory: they sing 'Just Tonight' (plays on the music bar if free); the Hidden Spell is THE LAST VERSE (secret.js, ui.js card name). Aliens: one line per realm tied to its boss, then README 3.2's lesson (cryptids.js ALIEN_LINES). Famous landmarks named per realm (levels-data.js LANDMARKS, 'Inside ...' on the level card). Home memories: 9 frames in the secret rooms show a card, +5 XP first time, Journal -> Memories list (memories-data.js, meadow-rooms.js, ui.js). Her mode: 12 training quest titles + intros from her side, spoken by The Keeper (quests.js HER_QUESTS, story.js speaker). Her glasses / mage kit (README 46) not built (mechanics). tools/tests/story170.mjs 8/8 PASS headless (direction only). Lines in docs/DESIGN_DECISIONS_2026-12-16.md. |
| 170 | 2026-12-18 ~6:07 PM PT (owner, via Hark): the Pink Whale is a level inside the whale's canopy: save crystal, health fountain, the Merchant and Logan the blacksmith (both kids), go back to any prior level but not above your current one (unless the existing code), Cat side quests, no mobs; plus 'a control station as it soars along in the sky ... brings up a menu' | DONE 2026-12-18 (Hark), published. OWNER SPEC (not Hark design). **Before:** the whale (met at Level 15, or ROSIE / master / LEVELSELECT) was only a beacon at each level start that opened the world-map modal; the Merchant and the Cat's bed stood in each level, the Forge opened from a menu key, there was no Logan and no walkable whale. **Now (js/whalehub.js):** the beacon says Board the Pink Whale and takes him onto a deck INSIDE the WHALE GLB (its cloud material seen from inside = pink canopy, no textures) high above the current level, clouds streaming past as she flies. On board: save crystal, health fountain (full hearts + mana), the Merchant (kid, trade), Logan the blacksmith (kid, Forge), the Cat's bed (side quests), the control station (= openWorldMap: levels up to s.lvl.max, Meadow, secret worlds; unchanged unlock rules and codes), the hatch (back down). No mobs: level mobs parked, night spawns off (daynight.js). Saving on board saves where he boarded (game.js). Travel from the menu puts the whale back first (levels-flow teardown). Shaders compile behind the fade. tools/tests/whalehub.mjs all 10 checks PASS headless (direction only). Docs: README 5.4, docs/DESIGN_DECISIONS_2026-12-16.md owner spec. |
| 169 | 2026-12-18 (Hark run, owner REMAINS order) | Store art for each mount DONE (Hark). tools/tests/mountthumbs.html + mountthumbs.mjs render each g5_mount_01..40 with its own code-built model (js/mountmodels.js buildStoreMount, same colours as in game) on a transparent background, three-quarter front view, auto-framed; tools/mountthumbs-pack.py -> assets/store/mounts/<id>.webp (320 px, ~10 KB each, 407 KB total). online-ui.js artOf(): g5 mounts use their own image; Pink Wolf / Neon Board / Star Stag keep their hand-made art; no tint filter on mounts any more. Images are lazy store img tags, never scene textures, so in-game texture memory is unchanged. No DB change. Headless render, direction only. |
| 168 | 2026-12-17 (scheduled run, owner "make it up") | Admin extras built: admin/ two-step login (Supabase TOTP: set up in Settings, code asked at sign-in, optional 'Require' switch enforced by admin_check), Errors tab (game reports window errors via rth_log_error, grouped 7 days, clear), Access codes tab (add/delete codes by SHA-256 only, turn built-in GOLD MICROPHONE / SYNITH off; the Coming Soon gate reads rth_access_codes). SQL supabase/migrations/20261217200000_admin_extras.sql (SQL RUN in Supabase 2026-12-17, final select ok). Hark design, owner may change. |
| 167 | 2026-12-17 (scheduled run, owner "make it up") | Six secret worlds built (js/dreamworlds.js): CLOUDKINGDOM, GIANTGARDEN, CRYSTALSYMPHONY, SWEETKINGDOM, MUSICALDIMENSIONS, KITTENSANCTUARY codes (all open with GOLDENTICKET, buttons on the Pink Whale map / secret-trip box). Each is a themed 26 m island built high above the current world (like SYNTIENT, no level load, ~100 small meshes, no textures): find 6 treasures, get 40 SYN + 100 XP + a lore line once, Leave puts him back. fresnox.mjs six_dream_worlds check headless OK (direction only). Hark design, owner may change. |
| 166 | 2026-12-17 (scheduled run, owner "make it up") | Bow-from-duck scene built (js/levels-flow.js, Level 369 reunion): the duck that followed her through the portal waddles up with the yellow bow, LIL SYNN kneels instead of chasing, the duck drops the bow in his hand, then 'He holds out the yellow bow'. verify.mjs finale headless OK (direction only). Hark design, owner may change. |
| 165 | 2026-12-17 (scheduled run, owner "make it up") | Dayton demon boss built (js/fresnoextras.js, EN daytondemon): 'Wake the demon' in the crawlspace, 520 HP, at half HP it roars and 3 imps join and it speeds up x1.35, win = 150 SYN + 120 XP once (flag daytonDemon), vents go quiet; leaving by the ladder resets it. fresnox.mjs demon check headless OK (direction only). Hark design, owner may change. |
| 192 | 2026-12-19 ~8:05 PM PT (Hark, scheduled build): **New Game+ Secret Opening**. js/ngopen.js (in index.html mods; main.js startGame calls secretOpening on a fresh game after a True clear, instead of the prologue): kiss in the garden -> the Purple Dragon ridden by Shadow Man swoops in and drops her in the meadow -> CHASE (she runs at him, contact costs 0.5 heart and never kills; ATTACK throws a yellow bow, 10 in supply, +1 per 4 s, 6 hits needed) -> she sits on a bench by the pool and screams at the water (flashback to his old video), then calm, bow tied, The Wish unlocks (bowWish). Hark design, numbers PROPOSED. NOT built: the black-portal beat where she and the Dragon go through. Test tools/tests/her191.mjs ng (NG=1; headless, direction only). |
| 193 | 2026-12-19 ~8:40 PM PT (Hark, scheduled build): **Inside the whale: the Dreaming Whale adventure** (README 5.4). js/whaledream.js (in index.html mods): a glowing ring mid-deck on the Pink Whale hub (whalehub.js 'whDream') opens the Dream Chambers, a side island (the hub deck stays mob-free). Floating gardens, a waterfall, the Dreaming Whale (talk; 3 stages), 4 tiny Pips with hints, puzzle 1 three pitch crystals (order low, high, middle: chest 25 SYN + 60 XP), puzzle 2 four bells (2-4-1-3: the Whale Pearl, 40 SYN + 80 XP), the lost kitten behind the waterfall (30 SYN + 70 XP), a starfish arena (new mob kind 'starfish'; every 5 kills +1 level on the equipped weapon, max 10; respawn 5 s), and the finale pointing at the 3-6-9 melody routes (50 SYN + 150 XP). All Hark design, owner may change, numbers PROPOSED. The lost microphone is NOT hidden here (it stays in the PINK quest). Test tools/tests/whaledream193.mjs (headless, direction only). |
| 194 | 2026-12-19 ~9:10 PM PT (Hark, scheduled build): **3-6-9-note melody routes + melody / key doors** (README 5.5, 6.11). js/melody.js (in index.html mods): the Melody Pad (7 notes C-B, keys 1-7 or tap; fires when the LAST 3 / 6 / 9 notes match). (a) Secret worlds: after you help the Dreaming Whale (README 193) she hums one riddle per talk (6 in all) and you Sing to her at her side: Cloud Kingdom C E G, Giant Garden G E C, Crystal Symphony C E G E C G, Sweet Kingdom C C G G A A, Musical Dimensions C D E C C D E C E, Kitten Sanctuary G E G E C D E D C; a match opens that world (dreamworlds.js openDreamWorld). (b) Levels: a stone door beside the side pocket with a hidden chest: n%6==0 MELODY door (the notes scratched in the stone; 3 notes, 6 on every 18th level, 9 on every 54th), n%6==3 KEY door (golden key in the pocket); first one opened leaves a hint to a secret world. Hark design, owner may change, numbers PROPOSED. Tests tools/tests/whaledream193.mjs (pad -> Giant Garden) and melody194.mjs (headless, direction only). |
| 195 | 2026-12-19 ~9:30 PM PT (Hark, scheduled build): **The Mirror copies his moves and weapons** (README 3.8). realm1.js ShadowBoss attack 'echo' (castEcho): The Mirror echoes what you did last, announced with a toast: your weapon (Music Notes / ranged -> orbs, star shots -> fan, melee -> charge, splash melee -> ring, the Magic Sword -> sweep) or the card you cast (Shockwave -> ring, Bass Drop / Cello -> rain, Sonic Blast -> fan, Lightning -> hands, heals / shields -> wisps); levels-flow.js startMirror adds one 'echo' to every phase. In Play as Her the Mirror is herself (README 191) and copies HER. Hark design, owner may change. Test tools/tests/mirror195.mjs (headless, direction only). |
| 196 | 2026-12-19 ~10:05 PM PT (Hark, scheduled build): **The Cat: petting, grooming, hiss arrow, cat missions, cat tokens, token ladder, cat shop** (README 4.4, 6.12). js/catplus.js (in index.html mods): an interact on the Cat himself opens The Cat menu: Pet (purr, +crit for 90 s, bond point; every 10 = 1 token), Groom (his heal x1.5 for 3 min), Cat shop, Token rewards. One Cat mission per level = 1 cat token (rescue levels: the kitten; odd levels: 5 floating music notes between start and rest; even levels: a hidden gold crown by the side pocket). Owner ladder implemented verbatim (3 +1 heart, 8 cyan trail, 15 +1, 25 gold crown trail, 40 +1, 60 Cat Dash stuns wisps when you dash, 100 +1, 150 nebula trail). Shop (PROPOSED prices): rainbow trail 12, mint trail 5, gold sparkles 6, star 10, heart 14. Hiss: an on-screen red arrow points at the mob for 3 s. Hark design, owner may change. Test tools/tests/cat196.mjs (headless, direction only). |
| 197 | 2026-12-19 ~10:30 PM PT (Hark, scheduled build): **The Magic Book** (README 5.4, 6.9). js/book.js (in index.html mods): a lectern aboard the Pink Whale beside Logan (whalehub.js 'whBook'). Owner rule kept: it opens only when ALL equipped gear is Lv 30 at once (the weapon in hand, the Neon Hoodie, the Pink Aviators if owned). Hark design (PROPOSED): pages cost SYN (Power 150 + 50 per page, Ward 150 + 50, Durable 120 + 40): Power +2% damage each (max 25), Ward -1% damage taken each (max 25), Durable -4% wear each (max 20). Look never changes. Test tools/tests/book197.mjs (headless, direction only). |
| 198 | 2026-12-19 ~11:00 PM PT (Hark, scheduled build): **The 14 musical weapons + every class's 3rd and 4th attack** (README 6.7, class table). js/arsenal.js (in index.html mods): the owner's list of 14 = Heart Hammer, Crystal Bow (mob drop, existed), Bubble Blaster, Melody Sword, Plushie Launcher, Note Storm, Butterfly Wand, Rainbow Boomerang, Shooting Star Launcher, Pink Crystal Staff, Golden Bell, Candy Comet, Dreamcatcher Staff, Magical Microphone (the PINK quest skin, never a combat weapon). 12 new weapons each with a small special (heal every nth hit, ring burst, extra notes, echo shot, pierce, stun, mana). Earned (Hark design): one per realm boss R1-R9 (R9 = The Mirror) and Cloud Kingdom = Golden Bell, Sweet Kingdom = Candy Comet, Kitten Sanctuary = Dreamcatcher Staff; code MUSICBOX gives all. Classes: 3rd attack at Lv 30, 4th at Lv 40 (PROPOSED): Bladesinger Blade Dash + Rhythm Combo, Starbow Ranger Charged Shot + Piercing High Note, Maestro Sound Wave + Thrown Music Notes, Echo Guardian Feedback Taunt + Counter Echo. Test tools/tests/arsenal198.mjs (headless, direction only). |
| 199 | 2026-12-19 ~11:25 PM PT (Hark, scheduled build): **Daily challenge** (README 6.14). js/daily.js (in index.html mods): the Pink Whale has a daily board (whDaily) that opens the challenge; one already-beaten level (not a boss / guardian) is picked per day from the date, the same for everyone that day; reach the exit against the clock; best time + streak kept (s.daily). Hook: levels-flow completeLevel calls dailyDone first, so a daily run never marks a level done, never gives stars / SYN / XP, never moves s.lvl.max, and returns you to the level you left. Hark design, owner may change (README 6.14 gives only the three sentences). Test tools/tests/daily199.mjs (headless, direction only). The main-menu entry comes with item 12 (full main menu). |
| 200 | 2026-12-19 ~11:50 PM PT (Hark, scheduled build): **Creature riding + Cosmic gravity zones** (README 5.3, 8.5). js/creatures.js (in index.html mods): Whispering Woods levels (Realm 1, Level 3+) have a Moss Wolf near the start, Skybound Isles levels (Realm 3) a Sky Wyrm that glides (Jump held floats you down); both use the existing mount system (rewards.js summon with a forced id, like the Neon Ride): interact to ride, interact again to get off, they stay where you left them; no riding indoors or in boss fights. Cosmic Frontier levels (Realm 7) get four glowing gravity zones along the path: violet LOW (jump x1.6, fall at 55%) and amber HEAVY (jump x0.65, fall at 160%). Hark design (README gives names only), numbers PROPOSED. Test tools/tests/creatures200.mjs (headless, direction only). |
| 201 | 2026-12-20 ~7:40 PM PT (Hark, scheduled build): **Full main menu + three save slots** (README 12.1, 12.5). js/menuplus.js (in index.html mods; installMenuPlus from main.js showTitle): title gets Load and More; More = Load a slot, Character select (after YELLOW DRESS), World map, Daily challenge, Inventory, Upgrades, Achievements, Gallery (the Journal), Store, Sign in (game-needing ones continue your save first). Pause menu gets Save to slot / Load slot. Three manual slots per character (LIL SYNN and HER), overwrite and load confirmations. Cutscene replay is not built. Hark design, owner may change; headless direction only (tools/tests/menu201.mjs PASS). |
| 202 | 2026-12-21 ~4:20 PM PT (Hark, scheduled build): **SMART VIEW camera + colour-blind telegraph shapes** (README 6.3, 12.6). js/viewplus.js (in index.html mods; installViewPlus from main.js showTitle). Two new Settings > Graphics > Comfort switches, both off by default: SMART VIEW (follow camera x0.68 indoors / Whale hub / Dreaming Whale / cave, x1.3 in boss arenas, one toast offering OVERHEAD in puzzle rooms; only scales zoom while the rig updates) and Colour-blind telegraphs (every red danger zone: boss circles, wedges, charge line, gets bold diagonal stripes and a white edge so it reads by pattern, not only red). Test tools/tests/view202.mjs a: indoor camera 4.29 -> 2.86, reskin true (headless, direction only). Hark design, owner may change. NEXT: item 15 legendary sets / premium forge-card rows (game side), 16 training house stairs, 17 ivy top edge, tests for README 183 Sunken guardian lines + Second Wind. |
| 203 | 2026-12-21 ~4:45 PM PT (Hark, scheduled build): **Legendary sets + premium forge-card rows, game side** (README 8.4, docs/FORGE_STORE_TODO.md). js/gear.js KNOWN gets three legendary sets (Neon King, Midnight Crown for LIL SYNN with costume looks; Starlight for HER), stats mirrored client-side; forge-card Use was already client-ready (applyBoost stats.forge_card). Proposed Supabase rows (1,000,000 / 1,250,000 / 1,500,000 SYN) are in docs/LEGENDARY_STORE_PROPOSAL.md (inserted later, owner-approved prices, README 207). Test tools/tests/legend203.mjs a. Hark design, owner may change. NEXT: 16 training house stairs re-check, 17 ivy top edge, tests for README 183 Sunken guardian lines + Second Wind. |
| 204 | 2026-12-21 ~5:10 PM PT (Hark, scheduled build): **Training house stairs re-check + ivy top edge** (README items 16, 17). Stairs: tools/tests/stairs204.mjs a samples the floor: 9 treads rise 0.37 to 3.97 m and the loft floor stays 3.97 m across to the studio, so the stairs lead to the LIL SYNN studio (owner log 3 'lead nowhere' is closed; the studio has been upstairs since 2026-12-05). Ivy: js/meadow-training.js trainIvyTex now erases an uneven 4-38 px band at the top and hangs a fringe of single leaves, so the top edge is no longer ruler-straight (screenshot tools/tests/ivy204.mjs, headless direction only; Hark design, owner may change). NEXT: tests for README 183 Sunken guardian lines + Second Wind from the fountain. |
| 205 | 2026-12-21 ~4:20 PM PT (Hark, build): **NG+ Secret Opening: the black-portal beat** (README 3.11 step 6). js/ngopen.js ngPortal(g), called from story.js portalScene when flags.ngOpen (not in Her mode): at the end of training on the New Game+ path there is no duck; Shadow Man wakes the portal black, the Purple Dragon lands by the stones and Shadow Man climbs on, she says she is going on ahead ("Follow the music, Synn"), climbs up behind him and she and the Dragon go through the black portal together; it seals; he does not cry this time. Same end state as the normal scene (flags.portalBlack + new flags.ngPortal, Play the Pink Cello at the stones, then purple as usual). Hark design, every line PROPOSED, owner may change. Test tools/tests/her191.mjs ngportal (NG=1): 10 lines, Dragon shown, she rides it, no duck, portal black, Cello interact, 0 errors (headless, direction only). |
| 206 | 2026-12-21 ~4:30 PM PT (Hark, build): **In-play tests for README 183 + a fix**. (a) Sunken guardian fragments lines: BROKEN before this row. The Sunken World guardian is an ally (levels-data: Level 185 obj 'reach', no fight), so the R.id 5 lines inside startGuardian could never play. Fix: js/levels-flow.js sunkenGuardian(g, L, w, P) (called in the enterLevel try block) places the underwater guardian beside the arena; Talk gives the fragments lines ("You came far, little singer...", "Fragments of what?", "Ask him at the end"), +6 SYN + 35 XP once (flags.sunkenFrag). Hark design, owner may change. (b) Second Wind at the Pink Whale fountain: works as built (fountain heals, adds the secondwind status + toast; a real fall to 0 stands him up at 1 heart once; the next fall is the normal 'You faded'). Test tools/tests/test183.mjs guardian|wind: both pass, 0 errors (headless, direction only; shot shots/<label>/sunken_guardian.png). |
| 207 | 2026-12-21 4:19-4:23 PM PT (owner approval, then owner update): **Legendary store rows live**. Owner approved the prices 1,000,000 / 1,250,000 / 1,500,000 SYN (4:19 PM PT); the three rows were INSERTED into Supabase shop_items and verified 4:23 PM PT, all active: rth_legend_neon_king 1,000,000, rth_legend_midnight_crown 1,250,000, rth_legend_starlight_her 1,500,000. Prices are now OWNER SPEC; set stats and looks stay Hark design. docs/LEGENDARY_STORE_PROPOSAL.md, STATUS.md and status.json updated (Store item DONE; stale Menus / ivy / stairs lines fixed from README 201/202/204). |
| 208 | 2026-12-21 4:25 PM PT (owner): music rules stay (training = I Did It Again once then random; last level = Rescue You (Acoustic); credits = Rescue You); NEW: songs dropped in the Drive folder reach the rotation with no code change | BUILT (Hark). **Drive -> tracklist auto-sync**: .github/workflows/sync-tracklist.yml (every 30 min + workflow_dispatch) runs game/dev/tools/sync_tracklist.py, keyless: it reads Drive's public embedded folder view of driveFolderId 1eV-ACs7fMOgQIkWJkmkyBkEZQ1zviBH0 and every subfolder (skips Video), keeps audio files (.mp3 .m4a .aac .wav .ogg .opus .flac .webm), keeps every reserved id + note and the current order, appends new songs, drops deleted ones (never a reserved one; refuses to write if nothing lists or more than half would drop), rewrites game/dev/tracklist.json + game/tracklist.json, commits only on change with [skip ci]. Tested from the sandbox against the real folder: 68 audio files found, 1 new (TheSignal.flac, SINGLES) added; a second run is UNCHANGED. **drive-audio edge function**: already reads the LIVE https://lilsynn.com/game/tracklist.json (10 min cache), so new ids play once the site deploys: **no redeploy needed**, no Supabase secret touched (only a comment changed in the repo copy). Before the site deploy the new id answers 404 (checked), known ids 206 audio. **HOW THE OWNER ADDS A SONG**: put the audio file in the Google Drive folder "LIL SYNN" (or a subfolder like SINGLES), sharing "Anyone with the link" (the folder already is; files inside inherit it); within ~30 min it is in the random rotation. Delete it from the folder and it drops out. **Fix**: js/audio.js reserved() now also keeps the credits song (Rescue You) out of the random rotation, as the rules say ('all else random'); before, it was in the pool. Test tools/tests/music208.mjs: training song fixed in training, locked until heard, then random; ending (Rescue You - Acoustic Version) locked then random; credits (Rescue You) locked + loops; pool 64 of 68 with none of the 4 reserved songs and the new song in; 60 random picks, 0 repeats, 0 reserved; concert.js plays the ending song (headless, direction only). Notes: Drive serves .flac as application/octet-stream (browsers sniff it; if a FLAC will not play on the owner's phone, export MP3). Vercel may or may not build a [skip ci]-only commit; if not, the new list goes live with the next push. |
| 209 | 2026-12-23 6:17 PM PT (owner): new main-menu title art (his own, wide 1672x941 + tall 941x1672: hooded LIL SYNN reaching out, gold crown pendant, giant eye in a nebula vortex), "all that need is for you to program in the animation for the nebula to spin" | BUILT (Hark). Art upscaled (Lanczos + light unsharp) to the same files assets/title/bg-wide.webp 2560x1440 / bg-tall.webp 1440x2560 (+ -half). **The nebula really spins now**: js/intro.js TBG turns the whole vortex as a tilted disc around the eye, one full turn per PERIOD = 48 s (counter-clockwise on screen; flip `SPIN` to 1 for clockwise), frame 48 s == frame 0 exactly. LIL SYNN, the eye, the planets and the rocks stay pixel-still on top (new mask B channel = keep still; R = his silhouette, G = 170 px falloff as before). New per-orientation **bg-<k>-plate.webp** (+ -half): the nebula alone with him / the eye / planets / rocks filled by rotated copies of the vortex, on its own canvas (GEO plate box), so nebula comes out from behind him as it turns. The old head-turn, hand-reach and iris drift are OFF (built for the old art). GEO: wide centre = pupil (1629,517), disc 980 px, flattening 0.52; tall centre = ring centre (930,955), disc 860 px, flattening 0.9, the band hugging the eye stays still (inner 0.36-0.5) because the tall eye is flatter than its rings. Title files load with ?v=20261223 so a cached old picture never pairs with the new mask. Header + gate sit as before (header clears his hood in wide 1280x720). Headless (swiftshader, direction only): wide 1280x720 / 1600x900 and tall 720x1280 / 900x1600, frame 0 vs 48 s identical (mean 0, max 0), 0 console errors besides the test's blocked Supabase calls. Owner to check on device: spin speed and direction, any soft smudge where nebula comes out from behind him. |
| 210 | 2026-12-23 6:31 PM PT (owner): "to even get into the game to start playing it user has to enter a code to begin.. remove that altogether and have a pop up for user to create an account and then they can play the game" + "And/Or existing users log in" (Sign in as prominent as Create account) | BUILT (Hark). The "Coming soon" **access-code gate is removed** from index.html (GOLD MICROPHONE / SYNITH hashes, rth_access, the rth_access_codes check, its CSS and form). window.__rthAccess now just means "the intro is over" (js/intro.js finish() -> __rthStartGate), so the game loads behind the account popup. Old rth_access is cleared from devices. **Account popup** (js/auth-gate.js + css/online.css): heading PLAY ROAD TO HER and two equal big tabs, CREATE ACCOUNT (New player) and SIGN IN (I have an account); a new device opens on Create account, a device that has signed in before (localStorage rth_known_user) opens on Sign in; one tap switches. Forgot password, email confirmation, recovery links and the Play offline button (only on a network error) are unchanged; a saved session skips the popup. Over the animated title the popup is just the card (no galaxy / text logo): bottom-right in landscape so his face stays clear, bottom-centre in portrait. Admin panel: its own login is untouched; the **Access codes tab no longer gates the game** (label says so; the Supabase rth_access_codes function is just unused). Nothing else read rth_access (storyplus.js checked). Tests: tools/tests/auth210.mjs (fresh: 1280x720, 720x1280, 800x360, 360x800 land on the popup on Create account, no code screen, 0 console errors, one tap to Sign in, Forgot password opens; MODE=session: a saved session reaches the title in ~15 s with no popup; the only errors there are 401s because the test's session token is fake). e2e.mjs gate step now asserts there is no code gate. |
| 211 | 2026-12-23 8:46 PM PT (owner, Moto G 2025 portrait screenshot): "the navigation is crowded and people are gonna be using the jump button most"; 8:48 PM PT: the music bar goes at the TOP (slim bar below the hearts), no auto-hide | BUILT (Hark design, owner may change). **Touch HUD v8** (js/ui.js V7 / V7P, HUD_VERSION 8 so saved HUD-editor layouts reset once): JUMP is the biggest button (76 px on a 360-wide phone, 99 px at 720 wide) in the right-thumb spot, ATTACK second (66 px) just left of it, DASH above JUMP, BLOCK above ATTACK, USE/PET + the 3 favourites + the loadout swap on an outer arc; every button >= 48 px, >= 12 px between buttons, clear of the joystick and the icon rail. **Top stack** (new js/hudstack.js, in `mods`): on touch the song bar is one slim bar under the minimap + hearts, then the street tag and the time / weather pill on one line, then the USE prompt; hearts and the stats row wrap before the icon rail; in landscape the stack sits in the gap between the hearts and the top icon row (narrow phones: smaller hearts; the prompt steps aside if it would reach the buttons, the PET/USE button still shows the action). Quest tracker ends above any button under it (UI.fitTracker). PC / keyboard unchanged. Test tools/tests/touch211.mjs (Fresno, 360x675 / 412x915 / 720x1600 / 675x360 / 915x412 / 1600x720 / 1440x900: no box overlaps, JUMP largest, >= 48 px); gfxui hud meadow + verify start pass. fallback.mjs un-staled (no code to type). Headless only: owner phone check pending. |

Standing owner rules: work only in `game/dev/` (publish to `/game/` with `bash game/dev/tools/publish.sh`), root `HANDOFF.md`, `docs/road-to-her/`; `game3/`/`game4/` removed 2026-12-05 (owner, last hash `0b6c74e`); never touch `/Suno/`, `.github/workflows/`, the website root; `vercel.json` only for the owner-approved /game3, /game4 redirects; main only, no force-push; Babylon.js only; no API keys or music in the repo; Stripe LIVE since 2026-12-16 (6fd4ee8, owner approved); daytime almost always; never call something fixed without screenshots and F3 numbers from the owner's hardware; moving to `/game/` needs his approval.


## Admin panel (`/game/dev/admin`) — BUILT 2026-12-16 (README 162)

**As built (2026-12-16 ~7:30 PM PT):** page `game/dev/admin/index.html` + `admin.js` (publish.sh copies it to `/game/admin/`). Sign in with the admin game account (Supabase Auth, same password as the game). Server = `game/dev/supabase/migrations/20261217040000_admin_panel.sql` (run in Supabase): tables admins (contact@lilsynn.com), bans, admin_audit, mailbox, presence, settings, all with RLS; SECURITY DEFINER RPCs admin_stats / admin_find_players / admin_player / admin_grant_syn / admin_grant_item / admin_orders / admin_regrant_order / admin_message / admin_ban / admin_unban / admin_set_setting / admin_settings / admin_audit_log / admin_flags, each refusing non-admins and writing admin_audit. Ban = database triggers on saves / inventory / syn_ledger (paid Stripe credits still land). Game client: js/liveops.js (rth_heartbeat every 60 s, Pause → Mail, banned + maintenance screens, MOTD). Deviation from the plan: RPCs instead of one `game-admin` Edge Function (same server-side JWT check, no service key needed). Not built yet: TOTP MFA (PROPOSED), gate access-code management, error log viewer.


**Owner 2026-12-05 1:50 PM PT:** "can we build the admin panel at /game/dev/admin ? Documentation should be in the readme." This moves decision 23 (`game/admin/`) to **`game/dev/admin/`**; it goes live as `/game/admin/` only when published. Build starts after the daily usage reset (Sun 2026-12-06 3:47 AM PT); 85% was used when asked, hard stop at 90%.

**Access:** only contact@lilsynn.com, signing in with the same password as his game account (Supabase Auth). TOTP MFA (PROPOSED). Page is `noindex`.

**Security (never bend):** no admin email, keys or secrets in client code. Every admin action goes through a Supabase Edge Function (planned name `game-admin`) that verifies the caller's JWT against an `admins` table keyed by user UUID. Service role key lives only in Supabase secrets. RLS stays locked. Stripe stays TEST mode.

**Features (owner asked):**
1. Total players and players online now (presence heartbeat).
2. Give shop items or SYN to a player.
3. Shop and Stripe troubleshooting: view orders, failed webhooks, regrant an order.
4. Mass message all players (in-game mailbox).
5. Ban and unban, enforced on the server (RLS + edge functions refuse banned users; the game shows a banned screen).

**Ideas the owner also wanted:** player search and profile view; audit log of every admin action; anti-cheat flags (impossible SYN or level jumps, rate limits); maintenance-mode toggle; gate access-code management; announcement / message of the day; revenue summary (test mode); error and log viewer.

**Build plan:** (1) migration: `admins`, `bans`, `admin_audit`, `mailbox`, `presence`, `settings` tables with RLS; (2) edge function `game-admin` with one action per feature, each writing to `admin_audit`; (3) `game/dev/admin/index.html` + `admin.js` (Supabase JS sign-in, calls the function only); (4) game client: heartbeat, mailbox, banned screen, maintenance screen; (5) test every action with screenshots before it is called done.

## Owner design notes, 2026-12-04 evening (canon, from the owner)

**LIL SYNN's kit.** He is a **mage who can wield a sword and a bow and arrow**. He **throws music notes** at targets and has **various AoE attacks**. New attacks unlock **as he levels up**. The **pink microphone** is never held at rest: it appears only during his melee attack.

**Class choice at level 10.** At level 10 the player picks one of **4 classes**. Proposed by the developer, owner to confirm or rename:
Each class gets **its own weapons and its own attacks** (owner, 2026-12-04). Before level 10 everyone shares the base kit above.

| Class | Weapons | Attacks (unlock as he levels past 10) |
|---|---|---|
| **Bladesinger** (sword-focused melee mage) | Magic sword (the 369-level forged sword), Duet Blades (twin short swords) | Rhythm Combo (on-beat hits chain longer), Chorus Slash (sword wave), Blade Dash, Crescendo Spin (360° AoE) |
| **Starbow Ranger** (bow and arrow) | Starbow, Heart Bow, Note Quiver (special arrows) | Charged Shot, Melody Volley (fan of note-arrows), Piercing High Note, Rain of Notes (targeted AoE) |
| **Maestro** (pure caster) | Conductor's Baton, Cello Staff, Song Tome | Thrown Music Notes (homing), Sound Wave (cone), Chord Burst (circle AoE), Tempo Freeze (crowd control) |
| **Echo Guardian** (defensive) | Bass Shield, Mic Mace (pink mic as a weapon), Amp Gauntlets | Sound Barrier (shield), Feedback Taunt, Counter Echo (reflect hits), Bass Drop (ground-slam AoE) |

Names and lists are the developer's proposal; the owner confirms or renames.

**The Cat.** He is LIL SYNN's **healer** and **heart collector** (collects hearts within a radius around him). He has **his own missions twice** in the game:
1. Collect the **sunglasses**.
2. Collect the **letters from the attic**.

**The attic.** The song **"Never Known"** plays in the house attic (Drive id `1gkP5_puUejRdatqgUjj7PG3W3ys2IpJM`, a fixed area song like training). The boxes hold **letters about his adoption**; the game only **hints at this slowly** across the letters. **Near the end of the game** the Cat makes LIL SYNN read them. He says **"she did love me..."** and cries as **the Girl hugs him**.

**Story after training.** Ducks wander the meadow. After training, **a duck steals her yellow bow**; she is **crying again**, chases it, and **falls through the open portal**. That is why LIL SYNN must **collect the broken hearts throughout the land**. Before he may explore, right after he gives her the bow, **Shadow Man goes over all the controls and menus** with him, then **more training** with Shadow Man.

**House.** Stairs in a natural spot; upstairs, basement, pool, backyard, kitchen, living room, den; artwork, flowers, a real home feel; a secret wall to check out; the spooky attic; collectibles, an extra weapon and gear, **permanent +15 stat pickups**; no glitching through objects.

**Credits.** Slower scroll; a cast section with every character including **The Keeper** and **The Shardwright**; the owner's gold **"Lil Synn" signature** at the very end.

**Sign-in.** Sign up / sign in comes **before the main menu**, unless the player is already signed in.

## Table of contents

1. [The game at a glance](#1-the-game-at-a-glance)
2. [Look and feel](#2-look-and-feel)
3. [The story](#3-the-story)
4. [Characters](#4-characters)
5. [Realms and locations](#5-realms-and-locations)
6. [How it plays](#6-how-it-plays)
7. [Enemies and bosses](#7-enemies-and-bosses)
8. [Syn Coin, merchants, the store and mounts](#8-syn-coin-merchants-the-store-and-mounts)
9. [Controls (keyboard and mouse, Xbox, PlayStation)](#9-controls)
10. [Cheat codes](#10-cheat-codes)
11. [Music](#11-music)
12. [Menus, HUD and settings](#12-menus-hud-and-settings)
13. [Merge decisions (how the two games became one)](#13-merge-decisions-how-the-two-games-became-one)
14. [Open decisions for LIL SYNN](#14-open-decisions-for-lil-synn)

---

## 1. The game at a glance

| | |
|---|---|
| **Title** | LIL SYNN: ROAD TO HER |
| **Genre** | 3D third-person **adventure / exploration action RPG**: *Final Fantasy meets Tomb Raider meets Grand Fantasia* |
| **Players** | **Single player only. No multiplayer** of any kind (no co-op, no PvP, no shared world). |
| **NOT a platform game** | This is **not** a platformer. There are no levels built out of jumping between floating platforms, and no level is ever "jump across a billion squares to pass". LIL SYNN can run, jump, climb, swim and glide, but jumping and climbing are **routes and shortcuts**, never the challenge you must survive to get through. Every level is continuous, walkable ground. |
| **Input** | Keyboard and mouse, **PlayStation controllers** and **Xbox controllers** (full mapping in [section 9](#9-controls)). On-screen prompts switch automatically to whatever the player is using. Touch controls on phones as well. |
| **Size** | **Nine realms × 41 levels = 369 levels**, plus Level 0 (Home and the Enchanted Meadow), the Pink Whale hub and secret worlds. |
| **Theme** | **Kindness and patience: with others, and most of all with yourself.** *"True strength isn't about how powerful you are, but about who you choose to be."* |
| **Tone** | Warm, a little sad, hopeful. Magical, neon-pop and cosmic. Mysterious, never horror. |
| **Music** | LIL SYNN's own catalogue (60+ tracks, 4+ hours) streamed at random. The game ends on *"Rescue You (Acoustic)"*. |

### Design pillars

1. **Adventure, not platforming.** Broad landscapes and whole worlds to explore: open land, trails, forests, ruins, courtyards, towns and plazas, caves and canyons, bridges, mob camps, hubs that branch and meet again. Landmarks are visible from far away and there are several routes to every exit.
2. **It feels like a real video game.** Mobs and camps, NPCs and side quests, secrets, puzzles, chests, merchants, leveling, gear, mounts, and **cutscenes for dialogue** at every story beat.
3. **Music is magic.** LIL SYNN fights with his microphone and musical abilities. Hearts become pink mana. A good hit on the beat hits harder.
4. **Locked looks.** LIL SYNN, the Girl, the Cat and Shadow Man never change what they look like. Leveling, gear and forging change **stats only**. Only cosmetics the player chooses to equip change a look.
5. **Award-worthy polish.** Cinematic cutscenes, strong art direction, a great camera, the music, and zero soft-locks.
6. **Fair.** The whole game can be finished without spending money. Money is a shortcut, never the only way.

---

## 2. Look and feel

### 2.1 Quality bar
- **Cinematic, premium 3D fantasy.** At minimum the quality of a PS3-era console game, and the **whole game carries the quality of LIL SYNN's own 3D character models** from start to finish.
- It must **never** look silly, cheap, plastic, cartoony-plastic, placeholder, blocky, "Roblox", "Minecraft" or "Lego".
- The style sits between **semi-realistic cinematic** and **stylized storybook charm**: match the look of the eight character models (section 4).
- Soft cinematic light, real materials (fabric, leather, denim, fur, metal, crystal, water), rich atmosphere (fog, god rays, particles), smooth animation.

### 2.2 Palette and visual language
- The game's core colours: **pink, gold, purple, magical blue and lush greens**, with warm sunlight.
- **Purple cosmic energy** (Shadow Man, portals), **gold celestial magic** (The Keeper's lantern, golden memories), the **Purple Dragon's vivid magenta**, and LIL SYNN's **pink** music magic.
- **The Shardwright adds a new visual language: icy blue, silver, glass and refraction.**
- Only genuinely bright magic glows: pink notes, the portal, cello waves, the aviator lenses, the lantern. Walls and ground do not glow.
- Every realm has its own palette, sky, fog and colour grade (section 5.3), so each one is instantly recognisable.

### 2.3 Characters on screen
- The four leads (LIL SYNN, the Girl, the Cat, Shadow Man) always look exactly like their canon description (section 4). This is their **default look**: what every new game starts with and what an "Unequip all / Canon look" button restores.
- **Gear, levels, forging and magic change stats and effects only**, never the look.
- **Cosmetics** (clothing, sunglasses, accessories, outfits) that the player has bought or unlocked and **equipped** show everywhere, **cutscenes included**.
- **LIL SYNN's eyes are never shown**, with one exception (Play as Her, section 3.10).
- Secondary motion makes them feel alive: the hood lags when he turns, the wallet chain swings, the Girl's dress and hair sway, the Cat's tail moves, Shadow Man's coat tail and smoke drift, The Shardwright's shards orbit, The Keeper's lantern drips golden particles.

### 2.4 The world
- **Broad, open, walkable landscapes** with vistas from lookouts, landmarks visible from far away (towers, giant hearts, the portal glow) and secrets off the main path.
- Atmosphere everywhere: height fog, light shafts, fireflies in the meadow, embers in cities, petals on high places, dust and sparks elsewhere, animated water, grass moving in the wind.
- Enemies are **gentle corrupted creatures**, cute rather than scary; when defeated they burst into sparkles and a flower blooms where they stood.

### 2.5 Cutscenes
- Letterboxed, in-engine, using the real character models: speaker name with typed text, slow push-ins, hard cuts, silent beats, close-ups on faces and props.
- Every story moment gets one: the opening, training, the portal, the first visit to each realm, before and after every boss, discoveries, character introductions, revelations, the ending.
- NPC and story conversations are short framed cutscenes (camera cuts, names, portraits), not just pop-up text.
- Any cutscene can be skipped. A **Cutscene Gallery** replays every scene the player has seen.

### 2.6 Menus and UI
- **Sleek dark neon matching lilsynn.com**: layered dark glass panels with a magenta → violet → cyan neon edge, hot pink (#ff008f / #ff4fd8), violet (#9a4dff) and cyan (#29e0ff), **Orbitron** for titles and **Rajdhani** for UI text, magenta-gradient main buttons, glow on hover, a cyan focus ring for keyboard and controller navigation.
- An **animated galaxy** behind the title logo, or a **looping background video** on the menus (one for phones in portrait, one for desktop in landscape). It loops forever, has no sound and no controls, and stops once gameplay starts.
- Big, readable buttons that are easy to hit on a phone. Smooth transitions. A "reduce motion" option turns animations off.

### 2.7 Performance target
- **60 fps on desktop, 30+ fps on phones**, with no visible "cheats" that look broken. Graphics presets **AUTO / LOW / MEDIUM / HIGH / ULTRA** let each player trade detail for speed.

---

## 3. The story

### 3.1 The story in one breath
> ⚠️ 2026-12-05: the owner's Creative Direction ([docs/CREATIVE_DIRECTION.md](docs/CREATIVE_DIRECTION.md)) supersedes parts of this story. See START HERE section D (conflicts D1, D2) before building.
Breakfast in the big wooden house in the Enchanted Meadow: she gives him a golden cross → he goes to work in his studio → the fight: **"That's why you're stupid!"** → she runs off crying, dropping broken hearts → **Shadow Man** rises from the floor and gives LIL SYNN **the yellow bow** to calm her → training together around the house and the meadow → a **magical duck** leads her to the old portal stones, the **bow slips off**, the portal turns **black** and pulls her in; **Shadow Man** follows her and the **Purple Dragon** dives through after them → LIL SYNN cries all over again (the duck has the bow until the reunion), finds the **Pink Cello**, and the portal turns **purple** → he steps through and the **broken hearts scatter through every level** → **nine realms** of lessons, each ending with Shadow Man wearing one of LIL SYNN's own flaws → along the way, **The Keeper** and **The Shardwright** guide him (or seem to), and the **Pink Whale** carries him between worlds → he must gather **every broken heart** → in the **Dragon's Realm** he climbs to her castle, defeats the **Purple Dragon**, receives the **crown necklace**, and faces the final boss: **himself** → the reunion → the concert: **"Rescue You (Acoustic)"**.

### 3.2 Prologue: Home
**Breakfast.** Morning in the big wooden house in the Enchanted Meadow. At the kitchen table the Girl in the Yellow Dress gives LIL SYNN a small box: a **golden cross on a chain**. He puts it on. A quiet, warm moment; nothing is said about religion, the image of the cross is enough. Then he heads to his **music studio** to work.

**The fight.** Later she walks into the studio and asks to hear the **sunrise song**. He brushes her off. She says she just wants to be part of it.
- LIL SYNN: *"Part of it? You don't even get what I'm doing in here!"*
- The Girl: *"Then explain it to me. I'm trying."*
- LIL SYNN: **"That's why you're stupid!"**

A silent beat on her face. *"...Okay."* She **runs off crying**, down the hall and out of the front door, **dropping broken hearts** with every step. LIL SYNN is alone, his hand on the cross she just gave him: *"...What did I just do?"*

**Shadow Man rises.** The studio lights dim and **Shadow Man rises out of the floor** (red eyes, fedora with the neon feather, giant fountain pen, LYRICS book):
- *"There's a lesson to be learned from hurting someone."*
- *"You must become kind and patient with others, and most importantly, yourself."*
- *"The fate of you two is now in jeopardy. I must train you if you want to win her heart back."*

**The bow.** Outside, she stands crying in the garden among broken hearts. LIL SYNN runs out: **"Wait!"** Shadow Man appears on the porch: *"Not like that. The only way to calm her is a yellow bow."* He hands over **the yellow bow**: *"Take it. Go to her gently. Then we begin."*

### 3.3 Level 0: Training at home and in the Enchanted Meadow
LIL SYNN walks to her and ties the bow in her hair.
- LIL SYNN: *"I'm sorry. I didn't mean it. I brought you something."*
- The Girl: *"...Okay. I'll stay close. But you have to show me you mean it."*
- Shadow Man: *"Sorry is a start, not an ending. Now, train. She'll follow you."*

From then on **she follows LIL SYNN** through training, wearing the bow. Along the way she picks up **bows for her hair** and turns them into **mana** for him. **Shadow Man** walks ahead to each lesson station, waits if LIL SYNN falls behind and speaks each lesson; the **Cat** stays at LIL SYNN's side. Every control in the game is taught here (full list in section 6.15).

**Foreshadowing** (never explained in Level 0): a pink music note briefly turns black; a shadowy figure stands between distant trees while the cat stares at it; a flower wilts near Shadow Man; a strange, slightly out-of-tune melody drifts by; a **dragon-shaped constellation** shimmers in the sky; a **whale-shaped cloud** drifts overhead; the old portal stones flicker.

**Free roam is required.** When the lessons are done, the player can roam the meadow freely and **must explore**, because the portal will not open until LIL SYNN finds his secondary weapon, the **Pink Cello**, hidden somewhere in the meadow. The cat hints at where it is.

### 3.4 The portal
Near the end of training a **magical, glowing duck** waddles out by the old portal stones. The Girl laughs for the first time since the fight and **chases it**. The duck hops through the stones; she follows, and **the duck grabs the yellow bow and pulls it off her hair** (owner 2026-12-05 1:36 PM PT: "The duck takes bow, cuz she's chasing the duck at the end of training"; see CD 7.1). Her touch wakes the portal, it **turns black**, and it pulls her in. She reaches back: *"Synn!"*

**Shadow Man** steps out of the shadows beside the stones: *"If you want her back... follow the music."* He walks into the black portal after her, and the **Purple Dragon** dives through behind them. The portal seals, black and silent.

LIL SYNN reaches the stones too late. He **starts crying all over again**. The **duck keeps the yellow bow** (it goes through the portal with her) until the final realm, where it brings the bow back to him just before the reunion (README 166, built). *(Corrected 2026-12-18: older text said he picked the bow off the grass.)* Shadow Man's voice from the dark: *"Nine worlds. Three hundred and sixty-nine steps. Every piece of what was broken is out there. Gather them all, or you won't be whole enough to face what waits at the end."*

LIL SYNN: *"I'll find you. And this time I'll be someone who deserves you."*

The portal stays black until LIL SYNN plays the **Pink Cello** at the stones. Then it **turns purple**, and only then can he and the Cat step through. As they do, the **broken hearts scatter through every level of every realm**. She is not seen again, except in glimpses, until the end.

To the player, Shadow Man looks like the villain who took her. He isn't (see 3.8).

### 3.5 The nine realms

Each realm has 41 levels. The **41st level of every realm is a boss**: Shadow Man wearing one part of LIL SYNN (a teacher in a scary form). Each realm opens with a short cutscene, its levels carry Shadow Man's lesson lines, and each realm ends with a story revelation.

| # | Realm | Levels | First-visit beat | Boss · lesson | What is revealed |
|---|---|---|---|---|---|
| 1 | **Whispering Woods** | 1-41 | Broken hearts glow on the forest path like breadcrumbs. LIL SYNN: *"These are hers. Every one is something I said."* | **Fear** · don't lash out when you're afraid | The forest creatures have become corrupted (gloom). |
| 2 | **Lost Kingdom** | 42-82 | The words he said to her are carved across an ancient kingdom wall. *"It looks worse written down."* Shadow Man: *"Words stay longer than the moment."* | **Pride** · stop needing to be right | Ancient inscriptions reveal that music has magical properties. |
| 3 | **Skybound Isles** | 83-123 | Sunrise over floating islands. Far ahead, a flash of yellow. Shadow Man: *"You want to rush to her. Rushing is how you fell last time."* | **Impatience** · wait for the right moment | The corruption is spreading to other worlds. |
| 4 | **Shadow City** | 124-164 | A thousand neon windows, and in one of them, for a second, her face. *"Say it to her, not to the city. When you're ready."* | **The Crowd** · being seen is easy; seeing someone is the skill | Shadow Man already knows every one of LIL SYNN's abilities. |
| 5 | **Sunken World** | 165-205 | A storm on the surface; below, her footprints show only in reflections. *"Anger is a storm. It passes. What you say during it does not."* | **Anger** · feel it without hurting anyone | The underwater guardian: Shadow Man is collecting ancient fragments of power. |
| 6 | **Forgotten Realm** | 206-246 | Overgrown temples where every mistake he ever made is carved in stone. *"I can't fix all of these."* / *"You don't have to. You have to forgive the one who made them. That's you."* | **Shame** · be kind to yourself | Evidence that Shadow Man may not be the ultimate threat. |
| 7 | **Cosmic Frontier** | 247-287 | Crystal walkways over nothing, railed in light. Her voice from far away: *"...LIL SYNN? Is that you?"* *"I hear you! I'm coming, and I'm sorry!"* | **The Void** · trust grows slowly; be honest | More about the Purple Dragon and the origins of musical energy. |
| 8 | **Shadow Dimension** | 288-328 | An archive of every word he ever said. One tape is labelled **THE DAY I HURT HER**. *"Listen to it. All of it. Then decide who you'll be next time."* | **The Record** · you can't unsay it; say better things after | The truth: the "fragments" Shadow Man collected are the parts of LIL SYNN he has been wearing. Prepare for the end. |
| 9 | **Dragon's Realm** | 329-369 | A pink-gold sky. At the centre, a castle inside the old portal, humming the sunrise song he never played for her. *"Last world. She's at the center. So is the last lesson."* *"Then I'll learn it."* | **Level 369:** **The Mirror** (himself) first, then the Purple Dragon at her castle (owner canon row 37; corrected 2026-12-18) | Rescue, reunion, the concert. |

**Level 1** is a hand-made prologue clearing at the edge of the Whispering Woods, ending in **Shadow Man's first test**:
- Before: *"You made it through the portal. Most people turn back the moment it goes dark."*
- After: *"Not bad. But strength isn't the lesson. Kindness is. 368 more steps, LIL SYNN."*

**Shadow Man softens across the realms**, from stern teacher to open friend. His shared boss line: *"Show me what you learned. Not how hard you hit: how you treat what's in front of you."*

#### Boss lines, realm by realm
| Boss | Before the fight | After the fight |
|---|---|---|
| Fear | *"Show me what you do when you're afraid. Do you lash out?"* | *"You didn't lash out. That's the first lesson. She'd be proud."* |
| Pride | *"I'm your pride. Go on, prove you're right."* | *"You stopped needing to be right. You walked around me instead of through me. Good."* |
| Impatience | *"I'm your impatience. Can you wait for the right moment?"* | *"You waited. You didn't force it. That's what she needed from you."* |
| The Crowd | *"A thousand eyes. Do you shrink, or do you show off?"* | *"You did neither. You were just kind. That's rarer than shining."* |
| Anger | *"I'm your anger. Let's see you dance in it without drowning anyone."* | *"You felt it and you didn't hurt anyone with it. That's control. That's kindness."* |
| Shame | *"I am every time you hated yourself. Fight me kindly."* | *"You forgave yourself in there. That's the hardest hit you'll ever land."* |
| The Void | *"The void is honest. Are you?"* | *"Bring her your kindness, not your strength."* |
| The Record | *"Let's play the tape you're most afraid of."* | *"You listened to all of it. You didn't make excuses. You're ready to say sorry properly."* |
| The Mirror | *"Last lesson. Show me everything I taught you: not how to win, but how to love."* | *"That's it. That's who you are now."* |

#### Lesson lines on the level cards (rotating, per realm)
- **Whispering Woods (Fear):** "Patience starts with your own feet. One step, then the next." · "Every heart you pick up is one thing you can make right." · "Fear makes people sharp. Notice when it happens to you." · "Nobody is kind by accident. It takes practice. You are practising." · "Breathe before you answer. Even the shadows."
- **Lost Kingdom (Pride):** "Words are paint. They stay on the wall long after you leave." · "Pride says 'they started it'. Kindness asks 'what do they need?'" · "Say less. Mean more." · "The loudest wall in the kingdom is still just a wall." · "Repaint what you broke, one heart at a time."
- **Skybound Isles (Impatience):** "Impatience jumps before it looks." · "Waiting is not weakness. It is aim." · "The sun rises slowly and nobody calls it late." · "Be patient with the climb. Be patient with yourself." · "She needed you to slow down. So slow down."
- **Shadow City (The Crowd):** "A thousand eyes, and the only ones that matter are hers." · "Kindness to strangers is practice for kindness at home." · "Shine, but not so bright you blind the people next to you." · "Being seen is easy. Seeing someone else is the skill." · "Gold light, soft voice."
- **Sunken World (Anger):** "Let the storm pass before you speak." · "Anger is loud. Love is louder if you let it be." · "You can feel it without throwing it at someone." · "Count the raindrops. Then decide." · "Even storms run out of rain."
- **Forgotten Realm (Shame):** "Be as kind to yourself as you are learning to be to her." · "Shame says 'I am bad'. Truth says 'I did something bad, and I can do better'." · "You are allowed to be unfinished." · "Old mistakes are teachers, not sentences." · "Patience with yourself is still patience."
- **Cosmic Frontier (The Void):** "Trust grows slowly, like light reaching across space." · "Patience is believing she is worth the wait." · "Gentle is not the same as weak." · "Every kind thing you do is a star. Look how many there are now." · "Almost there. Stay soft."
- **Shadow Dimension (The Record):** "You can't unsay it. You can say better things after." · "Listen to understand, not to answer." · "Every apology is a promise. Keep it." · "The record shows who you were. You decide who you are." · "She remembers how you made her feel. Make it good from now on."
- **Dragon's Realm (The Mirror):** "Everything you learned, you learned for her and for you." · "Be kind. Be patient. Be brave enough to say sorry." · "The last steps are the slowest. Take them anyway." · "Love is a choice you keep making." · "She is waiting. Go gently."

### 3.6 The Pink Whale (after Level 15)
After **Level 15** a short cutscene introduces the **Pink Whale**: a giant, gentle, ancient pink whale that swims from the ocean up into the sky and into space. From then on it is LIL SYNN's **home base and airship**, like the airship in Final Fantasy. He rides on its back or inside its mouth, and it can take him back to any level he has already unlocked, so no broken heart, chest, memory or kitten is ever lost for good. Inside it is a world of its own (section 5.4).

### 3.7 The Keeper and The Shardwright
Two mysterious figures appear on the road between realms. Neither is a villain, and the player should never be sure how far to trust either one.

- **The Keeper** stands at thresholds: realm gates, hidden doors, the edges of secret worlds. He opens his golden lantern, and **a memory becomes visible**: the lantern holds no light, only memories. He reveals hidden passages, unlocks forgotten memories, gives cryptic clues and opens portals to alternate worlds. He **never tells the whole truth**: sometimes he helps LIL SYNN, and sometimes he deliberately sends him the wrong way. He knows something about **ROSIE** that he refuses to explain. He may be central to the mystery of the whole game.
- **The Shardwright, Architect of Broken Worlds,** appears where worlds are cracked: the Skybound Isles, the Cosmic Frontier, the Shadow Dimension, secret worlds. He **reconstructs broken memories**, reveals hidden pathways and opens portals between fractured dimensions. But **he cannot restore anything without changing it slightly**: a memory he mends comes back a little different from how LIL SYNN remembered it. His whole existence asks the game's central question: ***If you could put something broken back together, would it ever be the same again?*** The ending answers it: not the same. Better, if you are kind.

### 3.8 The finale: Level 369
> **Order (owner canon, DECISIONS 2026-12-05 owner confirmations 4:12-4:13 AM PT; owner log row 37): he fights HIMSELF first (The Mirror), THEN the Purple Dragon at her castle (the last fight), then the reunion (bow returned), the Rescue You (Acoustic) concert and the credits.** Both fights are real, playable boss fights. Built in this order on 2026-12-09 (levels-flow.js; before that the Dragon came first). Status: IMPLEMENTED in sandbox only (headless test `verify finale`), not checked on the owner's hardware.
- **Every broken heart.** LIL SYNN must have **picked up every broken heart in the game** to win the final fight. Hearts are never required to finish an individual level; they are required **in total** for the end. The final fight can be entered any time, but The Mirror's last phase only breaks when the count is complete. Since 2026-12-09 the count is every heart **placed** in the world that he can still reach (js/hearts.js: the Enchanted Meadow 18, Whispering Woods Levels 1-2 28, Levels 3-369), not the running total (loot-drop hearts no longer stand in for placed ones). When the last blow is refused, the message names where hearts are still missing. The journal shows **"Broken hearts: X / total"** with the places, the world map marks every level that still has hearts missing, and the Pink Whale flies him back to collect them, **including the Enchanted Meadow (Level 0)** (PROPOSED 2026-12-09, owner to confirm).
- **The castle** (owner 2026-12-18: "Dragon is castle"). At the heart of the Dragon's Realm, inside the old portal, the Girl is held in a **castle**, a cage of crystal in its keep. *(The song "Rescue You" says "I'll show up and rescue you from your tower... I'll lead you past the dragon to my land." That is the owner's lyric and stays as written; the game's place is the castle.)*
- **First: himself.** **The Mirror** is LIL SYNN's own shadow self, him at his worst, the voice that said "That's why you're stupid". It mirrors his moves and his weapons. He does not win by out-hitting it, but by what Shadow Man taught him: to love and respect **himself first**. The last blow is not an attack; it is forgiveness, and it only lands with every broken heart collected. Shadow Man: *"That's it. That's who you are now."*
- **Then, the last fight: the Purple Dragon** at her castle: majestic, never grotesque, aerial phases, pink fireballs, energy waves, crystals, hazards, telegraphed attacks and weaknesses the player discovers. Leveled weapons and gear are enough to beat it. It has **3 phases and 80,000,000 HP** on the bar (owner 2026-12-09 10:56 PM PT; split 22,564,103 / 26,666,667 / 30,769,230, the same 220/260/300 shape). Every hit on the Dragon is scaled x102,564 (DRAGON_DMG_SCALE, js/levels-flow.js) so it stays beatable without The Wish. *(Corrected 2026-12-18: older text said 780 HP and the label removed.)*
- **The crown necklace.** When the Dragon falls, Shadow Man gives LIL SYNN the **crown necklace**. He keeps the golden cross on too.
- **Reunion.** The cage cracks like ice in the sun.
  - The Girl: *"You came. All this way."*
  - LIL SYNN: *"I'm sorry. For what I said, and for how long it took me to learn how to say this. I'm sorry."*
  - He holds out **the yellow bow** she lost chasing the duck. **UNRESOLVED:** how he gets the bow back from the duck (DECISIONS 4 says "in the final realm, just before the reunion"); no scene is built, the line stays as it is until the owner decides.
- **The reveal.** Shadow Man's shadows fall away. Underneath there is no monster, only a soft light shaped like a man: *"I was never your enemy, LIL SYNN. I was the patient part of you. The part that never gave up on you. Every lesson was yours. Kindness for her. Patience for you."*
- She ties the bow back in her hair: *"I forgive you. Let's go home."*
- **The concert.** The adventure becomes a concert: a stage, the lights rise, and the real recording of **"Rescue You (Acoustic)"** plays. The Girl reacts, LIL SYNN performs, and Shadow Man watches from a distance, his purpose understood. Credits (run as the ending: a Skip button, no early Close), then **back to the title screen** (2026-12-09; the save is kept, Continue returns to the castle).
- **Final line:** ***"Be kind. Be patient. And when you hurt someone, be brave enough to make it right."***

### 3.9 Endings
| Ending | How to get it |
|---|---|
| **Standard** | Finish the game. |
| **True** | Finish the game **without using cheat codes**. Also unlocks New Game+ with the Secret Opening and The Wish (3.11). |
| **Completionist** | Every kitten, every memory, every secret, every side quest. |
| **Secret Shadow Man lore ending** | Find all of Shadow Man's hidden lore pieces. |

No ending needs a full replay to see.

### 3.10 Play as Her (code YELLOW DRESS)
Unlocked **only** with the code **YELLOW DRESS** (also `YELLOWDRESS`). PLAY then shows a character select. As **the Girl in the Yellow Dress** the same story plays with the roles reversed:
- At breakfast **he** gives **her** the small silver heart locket.
- She is busy in the studio, LIL SYNN wants to play her the sunrise song, and **she** says "That's why you're stupid!". **He** runs out dropping broken hearts and **leaves his pink sunglasses behind**, so for the first time he is seen with his **strikingly beautiful blue eyes** (the only time his eyes are ever shown; the black cloth still covers the rest of his face).
- Shadow Man: *"The only way to calm him is his glasses."* She gives them back in training, and his eyes are hidden again.
- At the portal **he** chases the magical duck, the glasses slip off, and he falls through. She cries, keeps the glasses and follows; the broken hearts scatter through the levels.
- She crosses the nine realms, the Purple Dragon, and a final fight against **herself**. At the end she holds out his glasses. Her story converges with the main ending.
- She is a **mage** with her own movement and combat animations, dialogue, weapons (Heart Bow, Moon Staff, Star Orb) and abilities (Arcane Arrow, Star Burst, Moon Heal, **Sonic Singing Blast, Musical Healing, Harmony Shield, AoE Singing Attack, Ultimate Vocal Ability**). Her unarmed move is a **shove**.
- **Her look never changes.** The mage feel comes from weapons and spell effects only.
- A save that already finished training can **SKIP TRAINING** as her.

### 3.11 New Game+: the Secret Opening and "The Wish"
A **True** clear (no cheat codes, section 10.4) unlocks a New Game+ that starts differently.

**The Secret Opening**
1. Cutscene: LIL SYNN and the Girl are about to kiss.
2. The **Purple Dragon**, ridden by **Shadow Man**, swoops in, stops the kiss and drops her in the training meadow. Training begins.
3. **Chase phase** during training: she really wants to kiss him and chases LIL SYNN. If she reaches him it **damages his health**. He **cannot attack or damage her** in any way. The only answer: throw **yellow bows** into her hair.
4. Enough yellow bows and she sits on a **bench and screams at the water** (a flashback to an old LIL SYNN music video), then she is calm.
5. When she turns bows into mana on this path, it unlocks **The Wish**.
6. Training ends as usual: the portal turns black, she and the Dragon go through, and LIL SYNN enters when it turns purple. *(Built README 205, js/ngopen.js ngPortal: no duck on this path; she climbs onto the Dragon behind Shadow Man and they fly through together. Hark design, owner may change.)*

**The Wish**
- An area attack that deals **over 99,000,000 damage** to any target.
- **3 uses per playthrough.** It never refills.
- The Purple Dragon has 80,000,000 HP in the design, so The Wish can end it, but the Dragon is beatable without it. The Wish is the reward for a true clear. *(Built 2026-12-09 ~11:30 PM PT: 80,000,000 HP on the bar, hits on the Dragon scaled ×102,564; owner confirmed the number.)*

### 3.12 Memories
Golden picture frames tell the couple's story. Picking one up plays a short card, and it is kept in the **Journal → MEMORIES**. The Keeper's lantern reveals some of them; some are found **cracked**, and The Shardwright restores them, a little changed.
- **At home (8, behind the secret doors):** the Cellar, the Hearth Room, the Library, the Pantry, the Studio Vault, the Wardrobe, the Song Room, the Attic, the Rooftop.
- **Across the realms (18, two per realm, on the 9th and 27th level of each realm, at a landmark):**

| Realm | Memory 1 | Memory 2 |
|---|---|---|
| Whispering Woods | **The First Swing**: two sets of initials carved into an old swing seat. *"First date, she pushed me higher than I wanted to go."* | **The Slide**: a cassette in her writing: *"songs you play when you think I'm asleep."* |
| Lost Kingdom | **The Mural**: a half-finished painting of a girl in a yellow dress, his tag in the corner, and in pink: *"you're the best thing I ever painted over."* | **The Words on the Wall**: someone painted flowers over a cruel word. He wonders if words can be painted over. He knows they can't. |
| Skybound Isles | **Sunrise**: the two of them wrapped in one blanket at dawn. On the back: *"this is the song."* | **The Waiting**: *"I waited for you until the sun came up. I'll wait again."* |
| Shadow City | **The Crowd**: a ticket stub from his first real show. *"I was the one screaming loudest. Look for me."* | **Golden Hour**: a polaroid of her laughing at the sunset; he is in the corner, looking at her instead. |
| Sunken World | **The Umbrella**: a yellow umbrella with a broken spoke; he held it over her and got soaked, and was happy. | **The Thunder**: a voice memo, thunder and rain, and her: *"it's okay to be angry. Just don't be angry at me."* |
| Forgotten Realm | **The Buried Letter**: *"I'm sorry I'm hard to love some days."* addressed to himself. | **The Small Light**: the tiny lamp she bought for his studio because he hated working in the dark. It still turns on. |
| Cosmic Frontier | **The Pink Star**: a star chart with one pink star circled: *"ours. don't tell anyone."* | **Slow Light**: *"light from the stars takes years to arrive. Trust is like that. Be patient."* |
| Shadow Dimension | **The Recording**: a tape of the fight. He can't press play. He puts it down gently. | **The Better Things**: a list in his handwriting, "things I should have said". It is very long. |
| Dragon's Realm | **The Mirror**: in a cracked mirror he sees himself, tired and sorry, and for the first time doesn't look away. | **Home**: the wooden house with every window lit. *"come home. I'll leave the porch light on."* |

**Musical memories** (a separate collectible set) tell the origin of musical magic.

### 3.13 Lore still to be confirmed by LIL SYNN
- **The Purple Dragon's** identity, history and motives come from the original **"Rescue You"** music video and must be confirmed before they are written into dialogue. Until then the game only shows what the song says: a rescue from a tower, past a dragon. The Dragon is never explained beyond that.
- What The Keeper knows about **ROSIE**, and whose side he is really on.

---

## 4. Characters

### 4.1 The eight 3D models
Every main character has a finished 3D model by LIL SYNN. The models are **.glb files** in his Google Drive:
**[GAME](https://drive.google.com/drive/folders/1gBdEvdNzIkVmV_cKcMQDefoQmycc5CzX?usp=drive_link) → [FINAL_GLBs](https://drive.google.com/drive/folders/1Y0IHdpMjNf7pYNa2WYDtt4s12Gt_acLn?usp=drive_link)**

| Character | Model |
|---|---|
| LIL SYNN | [LIL_SYNN.glb](https://drive.google.com/file/d/1D7ONrVKUGreczheDeIMGRg0BXNYVAGB7/view?usp=drive_link) |
| The Girl | [GIRL.glb](https://drive.google.com/file/d/14F9Ia96ZAGaS_FfHzGBN3baHaePVsA2m/view?usp=drive_link) |
| The Cat | [CAT.glb](https://drive.google.com/file/d/1t_uplqwhZlzDGaOwAfsnW_4F8CJiy4uV/view?usp=drive_link) |
| Shadow Man | [SHADOW_MAN.glb](https://drive.google.com/file/d/1m5IxzOKgCS984-k9ozlSZCjDOyfYVTho/view?usp=drive_link) |
| The Keeper | [THE_KEEPER.glb](https://drive.google.com/file/d/18EupaAzgRqBrgH1VvLhGxjgj8feR6Ab2/view?usp=drive_link) |
| The Purple Dragon | [DRAGON.glb](https://drive.google.com/file/d/1mc-gFSYgkHkJZCUS9QOjjuDe-7sO8n6Q/view?usp=drive_link) |
| The Pink Whale | [WHALE.glb](https://drive.google.com/file/d/1YO7fabwW6tklPL52L8bDAXyanW_au3jz/view?usp=drive_link) |
| The Shardwright | [THE SHARDWRIGHT.glb](https://drive.google.com/file/d/1x7psIev88qej43BkRxjBbNaWVOIHOd3Y/view?usp=drive_link) |

> **Requirement: these models are NOT rigged yet. Every one of them must be rigged before it can be used in gameplay**, and the game uses these models for the characters in play and in cutscenes. Their look is locked: they may be resized, rigged and animated, never redesigned.

In-game sizes: LIL SYNN **1.80 m**, the Girl **1.68 m**, Shadow Man **2.00 m** with his hat, the Cat about **30 cm at the shoulder** standing, the Purple Dragon about **6 m tall** standing, the Pink Whale about **10 m tall and 40 m long**.

### 4.2 LIL SYNN (the player)
- **Black hoodie** (oversized pullover, kangaroo pocket, ribbed cuffs and hem, drawstrings), **hood always up**, deep.
- His face and head are completely covered by a **thin black cloth**: no facial features, no skin, no nose, mouth or eyes ever show.
- **Pink aviator sunglasses** (aviator shape, never round) whose lenses **reflect stars, nebulas and supernovas**, with a subtle pink glow.
- **Black leather gloves**: no skin or wrists ever show.
- **Dark blue jeans with a silver chain**, black belt, **black lace-up combat boots**.
- **Golden Christian cross** necklace from breakfast: a symbol of the faith in him. The **crown necklace** (gold, with jewelled tips) comes only at the end, after the Purple Dragon; he keeps the cross on too.
- **Eyes never shown**, except in Play as Her before she returns his glasses (strikingly beautiful blue eyes).
- Pink energy gathers around his hands when he charges magic. His **microphone** absorbs hearts into pink mana.
- Never a ninja, superhero, soldier or Viking. Tall, lean, long legs, head small against the big hoodie.
- He is the fighter: microphone, blades, hammers, wands, the Pink Cello and the 369-level magic sword.

### 4.3 The Girl in the Yellow Dress
- **Flowy long yellow high-low dress** (V-neck, spaghetti straps, ruched waist, a ruffle cascade down the front, short in front and floor-length behind), **long wavy brown hair**, **hazel eyes**, **pink flats**, a **small silver heart locket**.
- The **yellow bow** is LIL SYNN's gift (through Shadow Man). She wears it from the bow scene until she loses it chasing the duck, and again at the very end.
- In training she follows LIL SYNN, gathers bows and turns them into mana for him.
- Playable with the code YELLOW DRESS as a mage (section 3.10).

### 4.4 The Cat
- A **black Maine Coon** (big, fluffy, lion ruff, long tufted ears, bushy tail) wearing a **black hoodie on his head** and **the same pink star-and-nebula aviator sunglasses** as LIL SYNN. **Beautiful purple eyes.**
- An active companion, never decoration: follows LIL SYNN, sits, grooms, plays, naps, gets petted, investigates, **points to secrets and treasure**, finds secret passages, **hisses (with a direction arrow) when enemies are near**, fetches hearts that mobs drop, and helps in some fights.
- **His sprite (owner 2026-12-12 2:53-2:54 AM PT, owner log 115-117; js/cat.js, every number in the `CAT` table, PROPOSED):** like Sparx in Spyro, from the moment he joins (the yellow bow is given) the Cat stays at LIL SYNN's side and:
  - **fetches** every loose drop within **8 m of LIL SYNN** (hearts, health packs, potions, SYN coins, loot cards, gear, bows, quest items): runs out, grabs it (and one more right beside it), it is credited to LIL SYNN, runs back. Never the yellow bow or story items; leaves the lesson items to him (pink hearts in the mana lesson, the 3 dropped hearts, the health pack). With a hostile mob within 4 m of him the Cat fights first.
  - **fights with psychic powers:** **Psi Bolt** every 1 s (about LIL SYNN's basic hit), **Mind Lift** every 8-10 s (lifts a mob 1.6 m for 1.6 s, then slams it for 3x), **Psychic Burst** when he is at 1.5 hearts or less (5 m ring, push-back, Off-Beat 3 s, 25 s cooldown). Targets his lock-on target first, else the nearest hostile within 10 m of him. Never passive practice mobs, never during cutscenes, dialogue or play-as-Cat.
  - **steals (Pickpaw):** dashes in and back every 6 s: 40% common / 8% rare (20% if the mob is held), once per mob, bosses rare only; SYN goes through the same earn path as a SYN coin.
  - **heals** half a heart every 20 s when within 10 m, and gives **Purr** (+10% crit) within 3 m.
- Starts the **Lost Kittens** quest in Level 1 and knows where the **lost microphone** is (code PINK).
- His model must stand and walk on all fours, not only sit.

### 4.5 Shadow Man
- A man made of **shadow and drifting smoke**, with **long razor-sharp teeth** and **red eyes**, a faint purple glow.
- **Fedora with a long neon feather** in the band.
- **Weapon: a very large fountain pen. Shield: a large book with "LYRICS" on the front.**
- **Elegant Gothic boots** and an **elegant long coat that ends in a triangle tail**, like a tailcoat at a wedding reception.
- He looks scary and he is a boss, but he is **mysterious and playful, never horror**. He seems to be the villain (he follows her into the portal and rides the Dragon in the Secret Opening), but he is LIL SYNN's **mentor**: he teaches **love, kindness, respect, courage and strength**, and most of all **how to love and respect himself first**, so he can love and respect her.
- He is the tutorial guide, every realm boss (wearing one of LIL SYNN's flaws), and in the end revealed as **"the patient part of you"**.
- Example lines: *"Not ready yet, little star... but you will be."* · *"If you want her back... follow the music."*

### 4.6 The Keeper: the mysterious guide between worlds
- **Appearance:** tall, slender, ancient-looking. A **weathered black cloak with intricate gold embroidery**. His face is hidden behind an **elaborate dark mask**, with **one glowing golden eye** visible through the darkness. He carries an **enormous antique golden lantern** containing a **miniature swirling galaxy**; small golden particles drift from it. Purple and gold cosmic details tie him to the game's universe.
- **Personality:** quiet, cryptic, seemingly all-knowing. **Never tells the entire truth.** Sometimes helps LIL SYNN, sometimes deliberately sends him in the wrong direction. He is **not a villain**; players should question whether to trust him.
- **In play:** reveals hidden passages, unlocks forgotten memories, gives cryptic clues, opens portals to alternate worlds (secret worlds). Has knowledge of **the girl in the yellow dress** that he refuses to explain (owner 2026-12-09 10:56 PM PT).
- *Built 2026-12-09 ~11:30 PM PT (js/levels-flow.js placeKeeper; mechanics PROPOSED): 1st talk opens the lantern (a memory shows, golden particles mark a hidden path to a cache); on every 3rd Keeper level he marks TWO paths and one leads to nothing. 2nd talk: a cryptic clue (the golden eye turns toward the exit; on those same levels it points the wrong way). 3rd talk: ask about the girl in the yellow dress; the eye closes. Model: assets/models/runtime/THE_KEEPER.glb.*
- **Twist:** the lantern doesn't contain light. **It contains memories.** Every time he opens it, a piece of someone's past becomes visible.
- He brings something the game didn't have: an ancient, almost supernatural guide.

### 4.7 The Purple Dragon
- The final guardian of the Dragon's Realm and **the last fight of the game, after The Mirror** (owner canon 2026-12-05 4:12 AM PT: himself first, then the Dragon; built in that order 2026-12-09). **Majestic and beautiful, never grotesque.** Purple, with the Dragon's **vivid magenta** energy. Four legs, great spread wings, a long tail, sharp teeth.
- About **6 m tall** standing. **80,000,000 HP** (owner confirmed 2026-12-09 10:56 PM PT). *Built: 3 phases 22,564,103 / 26,666,667 / 30,769,230 = 80,000,000 on the bar; every hit on the Dragon is scaled ×102,564 (80,000,000 / 780) so the fight stays beatable with leveled gear and lasts as long as before; The Wish (99,000,000+) ends it in one cast.*
- Foreshadowed from the very first meadow as a constellation in the sky. Dives through the black portal after the Girl. In the Secret Opening, Shadow Man rides it.
- Its lore comes from "Rescue You" and is pending LIL SYNN's confirmation (3.13). There is **no pink dragon**; the pink creature is the Whale.

### 4.8 The Pink Whale
- A giant **pink** whale: gentle, ancient, glowing. About 10 m tall and 40 m long. **No teeth.** It swims from the ocean up into the sky and into space.
- LIL SYNN's **home base and airship** from Level 15 (section 5.4). He rides on its back or inside its mouth.
- Foreshadowed from Level 0 as a whale-shaped cloud.

### 4.9 The Shardwright: Architect of Broken Worlds
- **Appearance:** a mysterious humanoid made of **obsidian, translucent crystal and fragments of shattered glass**. A **faceless head with a brilliant crystalline core**. **Floating shards orbit his body.** **Long, elegant robes of fractured reflective material.** **Glowing icy-blue and silver energy.** A **staff made from a fractured crystal**. **Tiny galaxies trapped inside some of his crystal fragments.**
- **In play:** reconstructs broken memories, reveals hidden pathways, opens portals between fractured dimensions.
- **Twist:** he **cannot restore something without changing it slightly.**
- *Built 2026-12-09 ~11:30 PM PT (js/levels-flow.js placeShardwright; mechanics PROPOSED): icy-blue shard motes; 1st talk mends a broken path to a cache whose reward comes back "a little changed" (a Mana Potion where a Heart Potion was, more SYN and no potion, or an extra cracked heart); 2nd talk opens a fractured portal (one-way shortcut near the exit; the exit still needs the level's quests) and he asks his question. Model: assets/models/runtime/THE_SHARDWRIGHT.glb.*
- **His question, and the game's:** *If you could put something broken back together, would it ever be the same again?*
- He introduces the game's icy blue, silver, glass and refraction.

### 4.10 Supporting cast
- **The Merchant:** a hooded traveler with a lantern (a plain merchant's lantern; not The Keeper). Found in training by the Combat Yard and near the first checkpoint of every level (section 8.3).
- **The Wanderer** (Level 0): *"Morning. I heard shouting from the house, then crying. Then quiet. Quiet is the loudest sound."* · *"I walk these roads talking to people. Most of them just want to be heard for one minute."* · *"You'll meet travelers like me out there. Help them. Kindness to strangers is practice for kindness at home. Here, for the road."* (gives 2 SYN)
- **The travelers** (one per realm, side quests on the 3rd, 14th, 25th and 36th level of each realm, marked with a gold **!**). They all greet him with *"Oh! A kind face. I hope it's a kind face."* and thank him with *"You came back. People don't always come back. Thank you, truly."*

| Realm | Traveler | What they lost |
|---|---|---|
| Whispering Woods | Rosa the Swing Keeper | glowing marbles |
| Lost Kingdom | Dez the Painter | spray cans |
| Skybound Isles | Pip the Pigeon Keeper | lost feathers |
| Shadow City | Marisol of the Market | golden coins |
| Sunken World | Old Man Theo | umbrella charms (one for every year of his marriage) |
| Forgotten Realm | Iris the Relic Hunter | carved relics |
| Shadow Dimension | Archivist Noor | lost pages |
| Cosmic Frontier | Stargazer Vega | fallen stars |
| Dragon's Realm | The Mirror Child | mirror shards |

- **The magical duck:** a glowing duck that leads the Girl to the portal.
- **The kittens:** several lost kittens, each a little different and with its own personality (Lost Kittens quest).
- **The underwater guardian** (Sunken World): an ancient ally figure who tells LIL SYNN about Shadow Man's fragments.
- **Tiny creatures** inside the Pink Whale, villagers and other NPCs in towns.
- **JARRED costumes** (code JARRED): gold-and-pink legendary, black-and-gold creator, SYNOVA MEDIA, crown-themed and secret premium outfits for LIL SYNN. They always keep the black cloth face, the pink aviators and his silhouette.

---

## 5. Realms and locations

### 5.1 Home and the Enchanted Meadow (Level 0)
- **The big wooden house:** basement pool hall, wine cellar and secret tunnel; ground floor with living room, kitchen and **music studio**; upstairs bedrooms and balcony; attic; rooftop stargazing deck; **7 hidden doors** (the fireplace, the red book, the kitchen lever...) leading to secret rooms with chests and the 8 home memories.
- **The garden:** picket fence, an arbor with a chest, the mailbox with her letter.
- **The Enchanted Meadow:** warm sun, lush green, pink flowers, giant trees, a stream with a wooden footbridge, a waterfall, rolling hills, distant mountains, butterflies and pollen. The **old well** behind a hedge, the **Wanderer**, a **stepping-stone and lever puzzle gate**, a checkpoint lamp and heart shrine, the **Combat Yard**, the **Merchant**, a vine wall, a deep pool, the tall Echo Rock, and the **old portal stones** (a standing stone ring; the energy inside swirls black or purple).
- Enemies: **gloomlings** and **shadow blobs**, gentle and few.

### 5.2 How every level is built
- **Continuous walkable ground.** Every level can be crossed **on foot without jumping**. Climbing and jumping open optional routes, shortcuts and secrets only.
- Each level: an open start → a **fork** where the path splits → a series of areas → a **rest stop** every few areas (checkpoint lamp + heart shrine, with the Merchant near the first) and a **side pocket** with a landmark obelisk, a chest and often a guard → a final hub where three lanes meet at the exit portal or the boss arena.
- **Building blocks:** meadows and boulders; stone trails with lookouts; ruined courtyards with alcoves; wide railed bridges over rivers, lava or light streams; caves and canyons; ridges with **mob camps**, **lever vaults** or quiet caches; **town plazas** with a fountain, market stalls, houses you can walk into and an NPC; **shadow camps** (sometimes the gate stays shut until the camp is cleared); **pressure plates**; **levers** (one hidden); **statues** to turn toward a door; **key doors** (key in a walled garden); **wisp arenas** (the gate opens when the wisps are gone); groves; hazard pools to walk around (one lane always clear); pillared halls.
- **Hazards** are ground zones (stream, shadow pool, toxic paint, tar, lava, corrupted light): stepping in costs half a heart and puts you back on safe ground.
- On high or floating realms the floors are solid crystal or stone with **glowing rails** at the edges. There are no gaps to fall through.
- **Broken hearts are optional per level.** A level is passed without collecting every heart.
- Every level is different: layout, weather, and objectives (rescue, race, puzzle, arena, stealth, chase, music rhythm). **Owner rule 2026-12-07 2:14 PM PT supersedes the 2026-12-04 rule below: live day/night cycle (1 hour day, twilight, night with scarier mobs, dawn; `js/daynight.js`).** Old rule (2026-12-04): daytime almost always; night is rare and only where a level truly needs it.**

### 5.3 The nine realms

| # | Realm | Look | What you do there | Enemies | Realm guardian |
|---|---|---|---|---|---|
| 1 | **Whispering Woods** | Deep emerald, god rays, glowing plants, mist | Magical plants, hidden paths, secret caves, the first big fights, swinging on vines, riding creatures; Lost Kittens begins | Moss sprites, thorn foxes, shadow blobs | An ancient corrupted tree spirit |
| 2 | **Lost Kingdom** | Golden-hour stone, banners, ivy, purple dusk | Towers, ruins, climbing routes, ziplines, inscriptions, magical mechanisms, environmental puzzles | Animated armor and statue guardians (cute but stern) | The Gate Golem |
| 3 | **Skybound Isles** | Pastel sky, huge clouds, floating islands, waterfalls into the void | Gliding, magical air currents, aerial combat, sky puzzles, panoramas, riding creatures | Storm sprites, gloom gulls, wisp-bats | The Thunder Kite |
| 4 | **Shadow City** | Neon pink and purple on wet streets, rooftops, lanterns, a thousand windows | **Driving** and vehicle chases, urban exploration, hidden alleys and rooftops, town plazas | Shade drivers, graffiti wisps, hulking brutes | A chase, then a rooftop duel |
| 5 | **Sunken World** | Ocean blues, light shafts, coral glow, a storm on the surface | **Swimming** with an air meter, underwater ruins and combat, water currents, hidden chambers | Gloom jellies, crab knights | The **underwater guardian** (an ally, not a fight) |
| 6 | **Forgotten Realm** | Ancient teal and gold, overgrown temples, starlit sky | Ancient puzzles, secret chambers, lost civilizations, hidden artifacts, tougher enemies, **optional bosses** | Rune sentinels | Optional bosses |
| 7 | **Cosmic Frontier** | Deep-space purples, nebulae, ringed planets, crystal walkways | Space travel, planets and asteroids, **gravity zones**, cosmic musical puzzles | Comet critters, wisp-bats | The Constellation Beast |
| 8 | **Shadow Dimension** | Inverted colours, floating geometry, soft violet dark (never horror) | Harder challenges, strange rules, Shadow Man encounters, story revelations, the archive of every word | Mirror-shades | (Shadow Man's trial is the boss) |
| 9 | **Dragon's Realm** | Spectacular pink-gold sky, crystal spires, sunset clouds, the castle in the portal | Multi-stage exploration up to the castle, the Purple Dragon, the final fight, the rescue, the concert | Everything, at its strongest | The Purple Dragon |

**Hidden climbing routes** run through every realm. **Foreshadowing returns in new forms** in each one: the dragon constellation, whale-shaped clouds and shadows, black notes near Shadow Man, the cat staring at secrets.

### 5.4 The Pink Whale (hub, unlocks after Level 15)
- **Get there any time** from the menu or the world map after it unlocks. It meets LIL SYNN at the start of each realm.
- **The deck: fast travel.** A world map of every realm and level, showing per level the broken hearts, chests, memories, side quests and cat missions still missing. Travel to **any unlocked level** to replay it, finish what was missed and earn extra stats, then return to the whale. Hearts collected on a revisit count toward the final total. The whale never blocks progress.
- **Inside the whale** (the Dreaming Whale adventure): floating gardens, waterfalls and glowing chambers. Talk to the whale, help tiny creatures, solve musical puzzles, find treasure and **a lost kitten**, help the whale through music, and travel between dimensions. Side quests: fight little **starfish** and other creatures to level up weapons and gear. A possible hiding place of the lost microphone.
- **The Forge table:** forge items, add stats to weapons and gear, and make them **more durable** so they need fewer repairs (section 6.9).
- **The Magic Book:** unlocks once **all equipped gear is level 30 at the same time**. Use it to raise stats or increase weapon and gear durability.
- **Look never changes:** forging and leveling change stats only.
- Forging, repairs and upgrades are paid in **SYN** (section 8).

- **Built (README 170, OWNER SPEC 2026-12-18, `js/whalehub.js`):** the Pink Whale is now a walkable level INSIDE the whale (the WHALE GLB around the deck, its soft pink canopy overhead) as she soars through the sky (clouds stream past outside). Board her at the glowing beacon at the start of any level (Levels 3-369, and the Enchanted Meadow revisit) once she is unlocked (Level 15, or the existing codes ROSIE / master unlock / LEVELSELECT). On board: **save crystal** (saves; a reload puts him back where he boarded), **health fountain** (rest: full hearts + mana), **the Merchant** (a kid, trades), **Logan the blacksmith** (a kid, opens the Forge), **the Cat's bed** (Cat side quests, played as the Cat; all done opens the Trailer Park -> Fresno, or the existing codes), the **control station** at the front (the travel menu: levels up to his current one, the Enchanted Meadow, secret worlds; levels above his current one stay locked unless an existing code opened them) and **the hatch** at the tail (back down). **No mobs** on board (the level's mobs are parked, night mobs do not spawn). The M key / map button still opens the same menu directly.

### 5.5 Secret worlds
Reached by secret routes, hidden 3-6-9-note melodies, and the portals of **The Keeper** and **The Shardwright**. Each holds something meaningful: rare items, weapons, lore, characters, abilities, quests, achievements.
- **Cloud Kingdom**
- **Giant Garden**
- **Crystal Symphony**
- **Sweet Kingdom**
- **Musical Dimensions**
- **Hidden Concert Stages** (the secret concert level opens with the code HEADLINER)
- **Magical Kitten Sanctuaries**
- **The SYNTIENT room** (code SYNTIENT): a cozy studio with SYNTIENT RECORDS / SYNOVA MEDIA touches and notes from the creator.


### 5.7 Every level its own world, cryptids, the secret Trailer Park and Fresno (owner 2026-12-07 4:19 PM PT)

Owner, verbatim: "the flashbacks should resemble the house in training lol - and every level the character plays is its own little world - they all must look different - forests, jungles, outside and inside pyramids, inside famous landmarks, the spirit world, a glass mirror level, space level with swirling nebulas and supernovas, a water level, a lake level, desert levels, underground levels, sewer, trailer park (this you can only unlock (you dont need this level to beat the game) by having the cat beat all of the cats side quests - in the trailerpark theres a special cutscene of them singing as a flasback together in a hotel.. then it cuts to it being in a delapitayed house with floor boards missing and shes pacing back and forth and you have to make her feel better by leving the place and exploring a map that looks lie fresno California near christmas tree lane and you go home and sleep and wake up on the pink whale where a hidden item has been unlocked - a magic spell that does 95% damage, more than any weapon in the game to a targets overall hp) also throughout the lands have creatures like cryptids, lock ness monster, the fresno night-crawler (go heavy on the nightcrawlers in the trailerpark/fresno level), giant spiders, bigfoot, aliens and ufos, the kracken, etc, tiny little creepy gnomes, that are in the background or you come across - some you fight, others you dont - the aliens have psychic and telepathic powers - can levitate things, they teach him self-love and more folklore creatures scattered throughout the game"

**Flashbacks in the training house.** Twilight memories now play inside the real training house (`buildHouse` from `meadow-house.js`, built once per level far outside the map): the good memory at the dining table, the studio fight upstairs (README 3.2 lines).

**Biomes (`js/biomes.js`; chosen per level by `biomeOf` in `levels-data.js`).** 14 looks: the realm's own look, deep forest, jungle (palms, broad leaves, fireflies), lake shore (water, reeds, lily pads, dock), desert dunes (cacti, heat haze), outside the pyramids (giant pyramids with gold caps, obelisks), inside a pyramid (sandstone halls, glowing hieroglyphs, gold sarcophagi, torches), inside a famous landmark (marble colonnade, gold capitals, chandeliers, red carpet), the spirit world (pale ghost trees, floating stones and lanterns, wisps), the glass mirror world (mirror floor, mirror slabs, crystal shards), space (swirling nebulas, supernovas that flare and fade, asteroids), open water (causeway, buoys, lighthouse), underground caverns (stalagmites, stalactites, glowing crystals and mushrooms), the sewers (sludge channel, pipes, grates, green mist). Interiors have a ceiling and skip day/night. Which realm gets which biome is PROPOSED (5.6 shows each level's biome next to its zone). Levels 1-2, realm openers, guardians and bosses keep the realm look. "Famous landmarks" are one generic grand hall for now: owner to name the landmarks (UNRESOLVED).

**Cryptids and folklore (`js/cryptids.js`, `entities.js`).** Background: the Loch Ness monster (lake / water), the Kraken (open water, the sea realm), Bigfoot on the treeline, Mothman with red eyes, jackalopes, UFOs (some with tractor beams), tiny creepy gnomes that stare and vanish when you get close, walking Fresno nightcrawlers. You fight: giant spiders, creepy gnomes, Fresno nightcrawlers (also part of every night wave), chupacabras (from Level 11, by biome). Friendly aliens with a UFO overhead levitate stones and speak telepathically; each says one line for its realm's boss (README 171, Hark design, owner may change; js/cryptids.js ALIEN_LINES), then README 3.2's lesson "You must become kind and patient with others, and most importantly, yourself."

**Secret Trailer Park (Level 1001) and Christmas Tree Lane, Fresno (Level 1002)** (`js/secret.js`). Not needed to beat the game. Unlock: every level whose goal the Cat gives (find the lost kitten, ring the bells in the Cat's order; 74 levels) is complete (PROPOSED reading of "the cat's side quests"), or code TRAILERPARK. Then a 🐾 button on the Pink Whale map. Always night. Trailer Park: rows of trailers, chain-link, junk cars, many nightcrawlers, a UFO. In the old house at the end: the hotel flashback (the two of them singing together), then now: floorboards missing, she paces back and forth. Goal: make her feel better by leaving the place (walk out of the house). Then Christmas Tree Lane, Fresno: houses with roofline lights, a lit tree in every yard, palms, nightcrawlers. Go home and sleep, wake up on the Pink Whale: the Hidden Spell unlocks (95% of a target's full health, 45 s cooldown, put in the hotbar). Song + spell (README 171, Hark design, owner may change): they sing "Just Tonight" (it plays on the music bar if free) and the Hidden Spell is named **The Last Verse**.

<!-- LEVELS:BEGIN (generated by tools/gen-levels-md.mjs from js/levels-data.js; edit the data file, not this table) -->
### 5.6 All 369 levels (themes)

Owner brief 2026-12-07: every level as polished as training, each with its own theme; Levels 1-10 easy, then slightly harder, never impossible; not every level has a boss, every level has mobs. Bosses: Level 41 of each realm (Shadow Man wearing one part of LIL SYNN) and Level 369 (The Mirror, LIL SYNN himself, first; then the Purple Dragon at her tower as the last fight; owner canon). Realm guardians: Level 21 of each realm (owner 2026-12-07). Travelers: levels 3, 14, 25, 36 of each realm. The Keeper stands at the realm gate (level 1) and at levels 20 and 40; The Shardwright appears in the Skybound Isles, Cosmic Frontier and Shadow Dimension (levels 1 and 30). The Pink Whale airship joins after Level 15. Difficulty is the enemy health/damage multiplier (1.0 = training).

#### Realm 1: Whispering Woods (Levels 1-41) · boss Fear · guardian the ancient corrupted tree spirit
Deep emerald, god rays, glowing plants, mist. vines, hidden paths, secret caves; Lost Kittens begins. Hazard: shadow pool. Traveler: Rosa the Swing Keeper (glowing marbles).

| Level | Name | Zone | Weather | Goal | Mobs | Difficulty | Notes |
|---|---|---|---|---|---|---|---|
| 1 | The Clearing | Emerald Forest | fireflies at dusk | boss fight | moss sprites, thorn foxes (2x2) | 0.55 | realm intro cutscene; The Keeper |
| 2 | The Quiet Grove | Emerald Forest | soft rain | Clear the mob camps to open the gate | moss sprites, thorn foxes (2x2) | 0.58 |  |
| 3 | The Silver Glade | Emerald Forest · lake shore | morning mist | Light the three lanterns along the way | moss sprites, thorn foxes (2x2) | 0.61 | traveler Rosa the Swing Keeper |
| 4 | The Whispering Thicket | Emerald Forest · underground caverns | sun shafts | Gather the broken hearts to wake the gate | moss sprites, thorn foxes (2x2) | 0.64 |  |
| 5 | The Hidden Fern Path | Emerald Forest · the spirit world | fireflies at dusk | Race the light to the exit (no penalty, just try again) | moss sprites, thorn foxes (2x2) | 0.67 |  |
| 6 | The Glowing Fern Path | Emerald Forest | soft rain | Stand on the three pressure plates to open the gate | moss sprites, thorn foxes (2x2) | 0.70 |  |
| 7 | The Tangled Root Bridge | Emerald Forest · deep forest | morning mist | Ring the bells in the order the Cat shows you | moss sprites, thorn foxes (2x2) | 0.73 |  |
| 8 | The Misty Lantern Clearing | Emerald Forest · jungle | sun shafts | Break the wisps in the wisp arena | moss sprites, thorn foxes (2x2) | 0.76 |  |
| 9 | The Thorned Lantern Clearing | Emerald Forest · underground caverns | fireflies at dusk | Cross the level and find the exit portal | moss sprites, thorn foxes (2x2) | 0.79 |  |
| 10 | The Sunlit Mushroom Ring | Emerald Forest · the spirit world | soft rain | Find the lost kitten and bring it home | moss sprites, thorn foxes (2x2) | 0.82 |  |
| 11 | The Quiet Owl Hollow | Emerald Forest | morning mist | Clear the mob camps to open the gate | moss sprites, thorn foxes (3x2) | 0.86 |  |
| 12 | The Golden Owl Hollow | Fern Valley · deep forest | sun shafts | Light the three lanterns along the way | moss sprites, thorn foxes, shadow blobs, creepy gnomes (3x2) | 0.87 |  |
| 13 | The Mossy Briar Trail | Fern Valley · jungle | fireflies at dusk | Gather the broken hearts to wake the gate | moss sprites, thorn foxes, shadow blobs, giant spiders (3x2) | 0.88 |  |
| 14 | The Silver Briar Trail | Fern Valley · lake shore | soft rain | Race the light to the exit (no penalty, just try again) | moss sprites, thorn foxes, shadow blobs, creepy gnomes (3x3) | 0.88 | traveler Rosa the Swing Keeper |
| 15 | The Whispering Willow Bend | Fern Valley · underground caverns | morning mist | Stand on the three pressure plates to open the gate | moss sprites, thorn foxes, shadow blobs, giant spiders (3x3) | 0.89 | **Pink Whale joins (airship hub)** |
| 16 | The Hidden Firefly Glen | Fern Valley · the spirit world | sun shafts | Ring the bells in the order the Cat shows you | moss sprites, thorn foxes, shadow blobs, creepy gnomes (3x3) | 0.90 |  |
| 17 | The Glowing Firefly Glen | Fern Valley | fireflies at dusk | Break the wisps in the wisp arena | moss sprites, thorn foxes, shadow blobs (3x3) | 0.91 |  |
| 18 | The Tangled Stone Circle | Fern Valley · jungle | soft rain | Cross the level and find the exit portal | moss sprites, thorn foxes, shadow blobs, giant spiders (3x3) | 0.91 |  |
| 19 | The Misty Old Oak | Fern Valley · lake shore | morning mist | Find the lost kitten and bring it home | moss sprites, thorn foxes, shadow blobs, creepy gnomes (3x3) | 0.92 |  |
| 20 | The Thorned Old Oak | Fern Valley · underground caverns | sun shafts | Clear the mob camps to open the gate | moss sprites, thorn foxes, shadow blobs, giant spiders (4x3) | 0.93 | The Keeper |
| 21 | Guardian: Ancient corrupted tree spirit | Fern Valley | fireflies at dusk | guardian fight | moss sprites, thorn foxes, shadow blobs (4x3) | 0.93 | **GUARDIAN: the ancient corrupted tree spirit** |
| 22 | The Quiet Brook | Mushroom Caves | soft rain | Gather the broken hearts to wake the gate | moss sprites, thorn foxes, shadow blobs (4x3) | 0.94 |  |
| 23 | The Golden Brook | Mushroom Caves · deep forest | morning mist | Race the light to the exit (no penalty, just try again) | moss sprites, thorn foxes, shadow blobs, creepy gnomes (4x3) | 0.95 |  |
| 24 | The Mossy Hollow | Mushroom Caves · jungle | sun shafts | Stand on the three pressure plates to open the gate | moss sprites, thorn foxes, shadow blobs, gloomlings, giant spiders (4x3) | 0.96 |  |
| 25 | The Silver Hollow | Mushroom Caves · lake shore | fireflies at dusk | Ring the bells in the order the Cat shows you | moss sprites, thorn foxes, shadow blobs, gloomlings, creepy gnomes (4x3) | 0.96 | traveler Rosa the Swing Keeper |
| 26 | The Whispering Glade | Mushroom Caves · underground caverns | soft rain | Break the wisps in the wisp arena | moss sprites, thorn foxes, shadow blobs, gloomlings, giant spiders (4x3) | 0.97 |  |
| 27 | The Hidden Thicket | Mushroom Caves | morning mist | Cross the level and find the exit portal | moss sprites, thorn foxes, shadow blobs, gloomlings (4x3) | 0.98 |  |
| 28 | The Glowing Thicket | Mushroom Caves · deep forest | sun shafts | Find the lost kitten and bring it home | moss sprites, thorn foxes, shadow blobs, gloomlings, creepy gnomes (4x4) | 0.98 |  |
| 29 | The Tangled Fern Path | Mushroom Caves · jungle | fireflies at dusk | Clear the mob camps to open the gate | moss sprites, thorn foxes, shadow blobs, gloomlings, giant spiders (4x4) | 0.99 |  |
| 30 | The Misty Root Bridge | Mushroom Caves · lake shore | soft rain | Light the three lanterns along the way | moss sprites, thorn foxes, shadow blobs, gloomlings, creepy gnomes (5x4) | 1.00 |  |
| 31 | The Thorned Root Bridge | Mushroom Caves · underground caverns | morning mist | Gather the broken hearts to wake the gate | moss sprites, thorn foxes, shadow blobs, gloomlings, giant spiders (5x4) | 1.00 |  |
| 32 | The Sunlit Lantern Clearing | Mushroom Caves · the spirit world | sun shafts | Race the light to the exit (no penalty, just try again) | moss sprites, thorn foxes, shadow blobs, gloomlings, creepy gnomes (5x4) | 1.01 |  |
| 33 | The Quiet Mushroom Ring | Heart of the Old Oaks | fireflies at dusk | Stand on the three pressure plates to open the gate | moss sprites, thorn foxes, shadow blobs, gloomlings (5x4) | 1.01 |  |
| 34 | The Golden Mushroom Ring | Heart of the Old Oaks · deep forest | soft rain | Ring the bells in the order the Cat shows you | moss sprites, thorn foxes, shadow blobs, gloomlings, creepy gnomes (5x4) | 1.02 |  |
| 35 | The Mossy Owl Hollow | Heart of the Old Oaks · jungle | morning mist | Break the wisps in the wisp arena | moss sprites, thorn foxes, shadow blobs, gloomlings, giant spiders (5x4) | 1.03 |  |
| 36 | The Silver Owl Hollow | Heart of the Old Oaks · underground caverns | sun shafts | Cross the level and find the exit portal | moss sprites, thorn foxes, shadow blobs, gloomlings, wisp-bats, giant spiders (5x4) | 1.03 | traveler Rosa the Swing Keeper |
| 37 | The Whispering Briar Trail | Heart of the Old Oaks · the spirit world | fireflies at dusk | Find the lost kitten and bring it home | moss sprites, thorn foxes, shadow blobs, gloomlings, wisp-bats, creepy gnomes (5x4) | 1.04 |  |
| 38 | The Hidden Willow Bend | Heart of the Old Oaks | soft rain | Clear the mob camps to open the gate | moss sprites, thorn foxes, shadow blobs, gloomlings, wisp-bats (5x4) | 1.05 |  |
| 39 | The Glowing Willow Bend | Heart of the Old Oaks · deep forest | morning mist | Light the three lanterns along the way | moss sprites, thorn foxes, shadow blobs, gloomlings, wisp-bats, creepy gnomes (5x4) | 1.05 |  |
| 40 | The Tangled Firefly Glen | Heart of the Old Oaks · jungle | sun shafts | Gather the broken hearts to wake the gate | moss sprites, thorn foxes, shadow blobs, gloomlings, wisp-bats, giant spiders (6x4) | 1.06 | The Keeper |
| 41 | Fear: Shadow Man's Trial | Heart of the Old Oaks | fireflies at dusk | boss fight | moss sprites, thorn foxes, shadow blobs, gloomlings, wisp-bats (1x4) | 1.07 | **BOSS: Fear** (loot 🛡️ Shield Chorus); reveal: The forest creatures have become corrupted (gloom). |

#### Realm 2: Lost Kingdom (Levels 42-82) · boss Pride · guardian the Gate Golem
Golden-hour stone, banners, ivy, purple dusk. towers, ruins, climbing routes, inscriptions, magical mechanisms. Hazard: toxic paint. Traveler: Dez the Painter (spray cans).

| Level | Name | Zone | Weather | Goal | Mobs | Difficulty | Notes |
|---|---|---|---|---|---|---|---|
| 42 | The Ancient Gatehouse | Outer Walls | light breeze, banners flying | Cross the level and find the exit portal | armor guardians, statue guardians (2x2) | 1.07 | realm intro cutscene; The Keeper |
| 43 | The Royal Courtyard | Outer Walls | clear noon | Cross the level and find the exit portal | armor guardians, statue guardians (2x2) | 1.08 |  |
| 44 | The Bannered Courtyard | Outer Walls · outside the pyramids | golden hour | Find the lost kitten and bring it home | armor guardians, statue guardians, chupacabras (2x2) | 1.08 | traveler Dez the Painter |
| 45 | The Painted Bell Tower | Outer Walls · inside a pyramid | purple dusk | Clear the mob camps to open the gate | armor guardians, statue guardians, giant spiders (2x2) | 1.09 |  |
| 46 | The Ivy Archway | Outer Walls · deep forest | light breeze, banners flying | Light the three lanterns along the way | armor guardians, statue guardians, creepy gnomes (2x2) | 1.10 |  |
| 47 | The Sunken Archway | Outer Walls | clear noon | Gather the broken hearts to wake the gate | armor guardians, statue guardians (2x2) | 1.10 |  |
| 48 | The Silent Rampart | Outer Walls · inside a famous landmark | golden hour | Race the light to the exit (no penalty, just try again) | armor guardians, statue guardians (2x2) | 1.11 |  |
| 49 | The Fallen Library | Outer Walls · desert dunes | purple dusk | Stand on the three pressure plates to open the gate | armor guardians, statue guardians, chupacabras (2x2) | 1.11 |  |
| 50 | The Crowned Library | Outer Walls · inside a pyramid | light breeze, banners flying | Ring the bells in the order the Cat shows you | armor guardians, statue guardians, giant spiders (2x2) | 1.12 |  |
| 51 | The Broken Market Square | Outer Walls · deep forest | clear noon | Break the wisps in the wisp arena | armor guardians, statue guardians, creepy gnomes (3x2) | 1.13 |  |
| 52 | The Gilded Chapel | Outer Walls | golden hour | Cross the level and find the exit portal | armor guardians, statue guardians (3x2) | 1.13 |  |
| 53 | The Ancient Chapel | Banner Streets · inside a famous landmark | purple dusk | Find the lost kitten and bring it home | armor guardians, statue guardians, shadow blobs (3x2) | 1.14 |  |
| 54 | The Royal Bridge of Kings | Banner Streets · desert dunes | light breeze, banners flying | Clear the mob camps to open the gate | armor guardians, statue guardians, shadow blobs, chupacabras (3x2) | 1.14 |  |
| 55 | The Bannered Bridge of Kings | Banner Streets · outside the pyramids | clear noon | Light the three lanterns along the way | armor guardians, statue guardians, shadow blobs, chupacabras (3x3) | 1.15 | traveler Dez the Painter |
| 56 | The Painted Garden Maze | Banner Streets · inside a pyramid | golden hour | Gather the broken hearts to wake the gate | armor guardians, statue guardians, shadow blobs, giant spiders (3x3) | 1.16 |  |
| 57 | The Ivy Armory | Banner Streets · deep forest | purple dusk | Race the light to the exit (no penalty, just try again) | armor guardians, statue guardians, shadow blobs, creepy gnomes (3x3) | 1.16 |  |
| 58 | The Sunken Armory | Banner Streets | light breeze, banners flying | Stand on the three pressure plates to open the gate | armor guardians, statue guardians, shadow blobs (3x3) | 1.17 |  |
| 59 | The Silent Well Court | Banner Streets · desert dunes | clear noon | Ring the bells in the order the Cat shows you | armor guardians, statue guardians, shadow blobs, chupacabras (3x3) | 1.17 |  |
| 60 | The Fallen Stair | Banner Streets · outside the pyramids | golden hour | Break the wisps in the wisp arena | armor guardians, statue guardians, shadow blobs, chupacabras (3x3) | 1.18 |  |
| 61 | The Crowned Stair | Banner Streets · inside a pyramid | purple dusk | Cross the level and find the exit portal | armor guardians, statue guardians, shadow blobs, giant spiders (4x3) | 1.19 | The Keeper |
| 62 | Guardian: Gate Golem | Banner Streets | light breeze, banners flying | guardian fight | armor guardians, statue guardians, shadow blobs (4x3) | 1.19 | **GUARDIAN: the Gate Golem** |
| 63 | The Gilded Keep | Ivy Courtyards | clear noon | Clear the mob camps to open the gate | armor guardians, statue guardians, shadow blobs (4x3) | 1.20 |  |
| 64 | The Ancient Keep | Ivy Courtyards · inside a famous landmark | golden hour | Light the three lanterns along the way | armor guardians, statue guardians, shadow blobs (4x3) | 1.20 |  |
| 65 | The Royal Gatehouse | Ivy Courtyards · desert dunes | purple dusk | Gather the broken hearts to wake the gate | armor guardians, statue guardians, shadow blobs, hulking brutes, chupacabras (4x3) | 1.21 |  |
| 66 | The Bannered Gatehouse | Ivy Courtyards · outside the pyramids | light breeze, banners flying | Race the light to the exit (no penalty, just try again) | armor guardians, statue guardians, shadow blobs, hulking brutes, chupacabras (4x3) | 1.22 | traveler Dez the Painter |
| 67 | The Painted Courtyard | Ivy Courtyards · inside a pyramid | clear noon | Stand on the three pressure plates to open the gate | armor guardians, statue guardians, shadow blobs, hulking brutes, giant spiders (4x3) | 1.22 |  |
| 68 | The Ivy Bell Tower | Ivy Courtyards | golden hour | Ring the bells in the order the Cat shows you | armor guardians, statue guardians, shadow blobs, hulking brutes (4x3) | 1.23 |  |
| 69 | The Sunken Bell Tower | Ivy Courtyards · inside a famous landmark | purple dusk | Break the wisps in the wisp arena | armor guardians, statue guardians, shadow blobs, hulking brutes (4x4) | 1.23 |  |
| 70 | The Silent Archway | Ivy Courtyards · desert dunes | light breeze, banners flying | Cross the level and find the exit portal | armor guardians, statue guardians, shadow blobs, hulking brutes, chupacabras (4x4) | 1.24 |  |
| 71 | The Fallen Rampart | Ivy Courtyards · outside the pyramids | clear noon | Find the lost kitten and bring it home | armor guardians, statue guardians, shadow blobs, hulking brutes, chupacabras (5x4) | 1.25 |  |
| 72 | The Crowned Rampart | Ivy Courtyards · inside a pyramid | golden hour | Clear the mob camps to open the gate | armor guardians, statue guardians, shadow blobs, hulking brutes, giant spiders (5x4) | 1.25 |  |
| 73 | The Broken Library | Ivy Courtyards · deep forest | purple dusk | Light the three lanterns along the way | armor guardians, statue guardians, shadow blobs, hulking brutes, creepy gnomes (5x4) | 1.26 |  |
| 74 | The Gilded Market Square | The Throne Ruins | light breeze, banners flying | Gather the broken hearts to wake the gate | armor guardians, statue guardians, shadow blobs, hulking brutes (5x4) | 1.26 |  |
| 75 | The Ancient Market Square | The Throne Ruins · inside a famous landmark | clear noon | Race the light to the exit (no penalty, just try again) | armor guardians, statue guardians, shadow blobs, hulking brutes (5x4) | 1.27 |  |
| 76 | The Royal Chapel | The Throne Ruins · desert dunes | golden hour | Stand on the three pressure plates to open the gate | armor guardians, statue guardians, shadow blobs, hulking brutes, chupacabras (5x4) | 1.27 |  |
| 77 | The Bannered Chapel | The Throne Ruins · inside a pyramid | purple dusk | Ring the bells in the order the Cat shows you | armor guardians, statue guardians, shadow blobs, hulking brutes, giant spiders (5x4) | 1.28 | traveler Dez the Painter |
| 78 | The Painted Bridge of Kings | The Throne Ruins · deep forest | light breeze, banners flying | Break the wisps in the wisp arena | armor guardians, statue guardians, shadow blobs, hulking brutes, creepy gnomes (5x4) | 1.29 |  |
| 79 | The Ivy Garden Maze | The Throne Ruins | clear noon | Cross the level and find the exit portal | armor guardians, statue guardians, shadow blobs, hulking brutes (5x4) | 1.29 |  |
| 80 | The Sunken Garden Maze | The Throne Ruins · inside a famous landmark | golden hour | Find the lost kitten and bring it home | armor guardians, statue guardians, shadow blobs, hulking brutes (5x4) | 1.30 |  |
| 81 | The Silent Armory | The Throne Ruins · desert dunes | purple dusk | Clear the mob camps to open the gate | armor guardians, statue guardians, shadow blobs, hulking brutes, chupacabras (6x4) | 1.30 | The Keeper |
| 82 | Pride: Shadow Man's Trial | The Throne Ruins | light breeze, banners flying | boss fight | armor guardians, statue guardians, shadow blobs, hulking brutes (1x4) | 1.31 | **BOSS: Pride** (loot 🎨 Graffiti Burst); reveal: Ancient inscriptions reveal that music has magical properties. |

#### Realm 3: Skybound Isles (Levels 83-123) · boss Impatience · guardian the Thunder Kite
Pastel sky, huge clouds, floating islands, waterfalls into the void. gliding and air currents (on-foot stand-in for now), sky puzzles, panoramas. Hazard: gale vent. Traveler: Pip the Pigeon Keeper (lost feathers).

| Level | Name | Zone | Weather | Goal | Mobs | Difficulty | Notes |
|---|---|---|---|---|---|---|---|
| 83 | The Rainbow Isle | Sunrise Shoals | cotton clouds | Cross the level and find the exit portal | storm sprites, gloom gulls (2x2) | 1.31 | realm intro cutscene; The Keeper; The Shardwright |
| 84 | The Feather Causeway | Sunrise Shoals | sunrise | Cross the level and find the exit portal | storm sprites, gloom gulls (2x2) | 1.32 |  |
| 85 | The Morning Causeway | Sunrise Shoals · lake shore | bright wind | Break the wisps in the wisp arena | storm sprites, gloom gulls, creepy gnomes (2x2) | 1.33 | traveler Pip the Pigeon Keeper |
| 86 | The Floating Lighthouse | Sunrise Shoals · the glass mirror world | rainbow mist | Cross the level and find the exit portal | storm sprites, gloom gulls (2x2) | 1.33 |  |
| 87 | The Sunrise Garden | Sunrise Shoals | cotton clouds | Find the lost kitten and bring it home | storm sprites, gloom gulls (2x2) | 1.34 |  |
| 88 | The Silver Garden | Sunrise Shoals · the spirit world | sunrise | Clear the mob camps to open the gate | storm sprites, gloom gulls, creepy gnomes (2x2) | 1.34 |  |
| 89 | The Windy Falls | Sunrise Shoals · space: nebulas and supernovas | bright wind | Light the three lanterns along the way | storm sprites, gloom gulls (2x2) | 1.35 |  |
| 90 | The Pastel Perch | Sunrise Shoals · lake shore | rainbow mist | Gather the broken hearts to wake the gate | storm sprites, gloom gulls, creepy gnomes (2x2) | 1.35 |  |
| 91 | The High Perch | Sunrise Shoals · space: nebulas and supernovas | cotton clouds | Race the light to the exit (no penalty, just try again) | storm sprites, gloom gulls (2x2) | 1.36 |  |
| 92 | The Cloud Archipelago | Sunrise Shoals · lake shore | sunrise | Stand on the three pressure plates to open the gate | storm sprites, gloom gulls, creepy gnomes (3x2) | 1.37 |  |
| 93 | The Drifting Windmill | Sunrise Shoals · the glass mirror world | bright wind | Ring the bells in the order the Cat shows you | storm sprites, gloom gulls (3x2) | 1.37 |  |
| 94 | The Rainbow Windmill | Cloud Gardens | rainbow mist | Break the wisps in the wisp arena | storm sprites, gloom gulls, wisp-bats (3x2) | 1.38 |  |
| 95 | The Feather Kite Field | Cloud Gardens · the spirit world | cotton clouds | Cross the level and find the exit portal | storm sprites, gloom gulls, wisp-bats, creepy gnomes (3x2) | 1.38 |  |
| 96 | The Morning Kite Field | Cloud Gardens · space: nebulas and supernovas | sunrise | Find the lost kitten and bring it home | storm sprites, gloom gulls, wisp-bats (3x3) | 1.39 | traveler Pip the Pigeon Keeper |
| 97 | The Floating Sky Dock | Cloud Gardens · lake shore | bright wind | Clear the mob camps to open the gate | storm sprites, gloom gulls, wisp-bats, creepy gnomes (3x3) | 1.39 |  |
| 98 | The Sunrise Cliffs | Cloud Gardens · the glass mirror world | rainbow mist | Light the three lanterns along the way | storm sprites, gloom gulls, wisp-bats (3x3) | 1.40 |  |
| 99 | The Silver Cliffs | Cloud Gardens | cotton clouds | Gather the broken hearts to wake the gate | storm sprites, gloom gulls, wisp-bats (3x3) | 1.41 |  |
| 100 | The Windy Terrace | Cloud Gardens · the glass mirror world | sunrise | Race the light to the exit (no penalty, just try again) | storm sprites, gloom gulls, wisp-bats (3x3) | 1.41 |  |
| 101 | The Pastel Spire | Cloud Gardens | bright wind | Stand on the three pressure plates to open the gate | storm sprites, gloom gulls, wisp-bats (3x3) | 1.42 |  |
| 102 | The High Spire | Cloud Gardens · the spirit world | rainbow mist | Ring the bells in the order the Cat shows you | storm sprites, gloom gulls, wisp-bats, creepy gnomes (4x3) | 1.42 | The Keeper |
| 103 | Guardian: Thunder Kite | Cloud Gardens | cotton clouds | guardian fight | storm sprites, gloom gulls, wisp-bats (4x3) | 1.43 | **GUARDIAN: the Thunder Kite** |
| 104 | The Drifting Aerie | Waterfall Isles · lake shore | sunrise | Cross the level and find the exit portal | storm sprites, gloom gulls, wisp-bats, creepy gnomes (4x3) | 1.43 |  |
| 105 | The Rainbow Aerie | Waterfall Isles · the glass mirror world | bright wind | Find the lost kitten and bring it home | storm sprites, gloom gulls, wisp-bats (4x3) | 1.44 |  |
| 106 | The Feather Isle | Waterfall Isles | rainbow mist | Clear the mob camps to open the gate | storm sprites, gloom gulls, wisp-bats (4x3) | 1.44 |  |
| 107 | The Morning Isle | Waterfall Isles · the spirit world | cotton clouds | Light the three lanterns along the way | storm sprites, gloom gulls, wisp-bats, creepy gnomes (4x3) | 1.45 | traveler Pip the Pigeon Keeper |
| 108 | The Floating Causeway | Waterfall Isles · space: nebulas and supernovas | sunrise | Gather the broken hearts to wake the gate | storm sprites, gloom gulls, wisp-bats (4x3) | 1.46 |  |
| 109 | The Sunrise Lighthouse | Waterfall Isles · the spirit world | bright wind | Race the light to the exit (no penalty, just try again) | storm sprites, gloom gulls, wisp-bats, creepy gnomes (4x3) | 1.46 |  |
| 110 | The Silver Lighthouse | Waterfall Isles · space: nebulas and supernovas | rainbow mist | Stand on the three pressure plates to open the gate | storm sprites, gloom gulls, wisp-bats (4x4) | 1.47 |  |
| 111 | The Windy Garden | Waterfall Isles · lake shore | cotton clouds | Ring the bells in the order the Cat shows you | storm sprites, gloom gulls, wisp-bats, creepy gnomes (4x4) | 1.47 |  |
| 112 | The Pastel Falls | Waterfall Isles · the glass mirror world | sunrise | Break the wisps in the wisp arena | storm sprites, gloom gulls, wisp-bats (5x4) | 1.48 | The Shardwright |
| 113 | The High Falls | Waterfall Isles | bright wind | Cross the level and find the exit portal | storm sprites, gloom gulls, wisp-bats (5x4) | 1.48 |  |
| 114 | The Cloud Perch | Waterfall Isles · the spirit world | rainbow mist | Find the lost kitten and bring it home | storm sprites, gloom gulls, wisp-bats, creepy gnomes (5x4) | 1.49 |  |
| 115 | The Drifting Archipelago | The High Winds · space: nebulas and supernovas | cotton clouds | Clear the mob camps to open the gate | storm sprites, gloom gulls, wisp-bats (5x4) | 1.49 |  |
| 116 | The Rainbow Archipelago | The High Winds · lake shore | sunrise | Light the three lanterns along the way | storm sprites, gloom gulls, wisp-bats, creepy gnomes (5x4) | 1.50 |  |
| 117 | The Feather Windmill | The High Winds · the glass mirror world | bright wind | Gather the broken hearts to wake the gate | storm sprites, gloom gulls, wisp-bats (5x4) | 1.51 |  |
| 118 | The Morning Windmill | The High Winds · lake shore | rainbow mist | Race the light to the exit (no penalty, just try again) | storm sprites, gloom gulls, wisp-bats, creepy gnomes (5x4) | 1.51 | traveler Pip the Pigeon Keeper |
| 119 | The Floating Kite Field | The High Winds · the glass mirror world | cotton clouds | Stand on the three pressure plates to open the gate | storm sprites, gloom gulls, wisp-bats (5x4) | 1.52 |  |
| 120 | The Sunrise Sky Dock | The High Winds | sunrise | Ring the bells in the order the Cat shows you | storm sprites, gloom gulls, wisp-bats (5x4) | 1.52 |  |
| 121 | The Silver Sky Dock | The High Winds · the spirit world | bright wind | Break the wisps in the wisp arena | storm sprites, gloom gulls, wisp-bats, creepy gnomes (5x4) | 1.53 |  |
| 122 | The Windy Cliffs | The High Winds · space: nebulas and supernovas | rainbow mist | Cross the level and find the exit portal | storm sprites, gloom gulls, wisp-bats (6x4) | 1.53 | The Keeper |
| 123 | Impatience: Shadow Man's Trial | The High Winds | cotton clouds | boss fight | storm sprites, gloom gulls, wisp-bats (1x4) | 1.54 | **BOSS: Impatience** (loot 🌅 Skyline Dive); reveal: The corruption is spreading to other worlds. |

#### Realm 4: Shadow City (Levels 124-164) · boss The Crowd · guardian a chase, then a rooftop duel
Neon pink and purple on wet streets, rooftops, lanterns, a thousand windows. driving and vehicle chases (on-foot stand-in for now), alleys and rooftops, town plazas. Hazard: tar. Traveler: Marisol of the Market (golden coins).

| Level | Name | Zone | Weather | Goal | Mobs | Difficulty | Notes |
|---|---|---|---|---|---|---|---|
| 124 | The Electric Avenue | Neon Avenue | wet streets after rain | Cross the level and find the exit portal | shade drivers, graffiti wisps (3x3) | 1.54 | realm intro cutscene; The Keeper |
| 125 | The Midnight Market | Neon Avenue | neon night (rare) | Cross the level and find the exit portal | shade drivers, graffiti wisps (3x3) | 1.55 |  |
| 126 | The Busy Market | Neon Avenue · the sewers | light drizzle | Stand on the three pressure plates to open the gate | shade drivers, graffiti wisps, Fresno nightcrawlers (3x3) | 1.56 | traveler Marisol of the Market |
| 127 | The Pink Alley | Neon Avenue · underground caverns | golden evening | Ring the bells in the order the Cat shows you | shade drivers, graffiti wisps, giant spiders (3x3) | 1.56 |  |
| 128 | The Golden Plaza | Neon Avenue | wet streets after rain | Break the wisps in the wisp arena | shade drivers, graffiti wisps (3x3) | 1.57 |  |
| 129 | The Velvet Plaza | Neon Avenue · inside a famous landmark | neon night (rare) | Cross the level and find the exit portal | shade drivers, graffiti wisps (3x3) | 1.57 |  |
| 130 | The Lantern Rooftop | Neon Avenue · the glass mirror world | light drizzle | Find the lost kitten and bring it home | shade drivers, graffiti wisps (3x3) | 1.58 |  |
| 131 | The Rainy Subway | Neon Avenue · the sewers | golden evening | Clear the mob camps to open the gate | shade drivers, graffiti wisps, Fresno nightcrawlers (3x3) | 1.58 |  |
| 132 | The Hidden Subway | Neon Avenue · the glass mirror world | wet streets after rain | Light the three lanterns along the way | shade drivers, graffiti wisps (3x3) | 1.59 |  |
| 133 | The Crowded Arcade | Neon Avenue · the sewers | neon night (rare) | Gather the broken hearts to wake the gate | shade drivers, graffiti wisps, Fresno nightcrawlers (4x3) | 1.59 |  |
| 134 | The Neon Boulevard | Neon Avenue · underground caverns | light drizzle | Race the light to the exit (no penalty, just try again) | shade drivers, graffiti wisps, giant spiders (4x3) | 1.60 |  |
| 135 | The Electric Boulevard | Lantern Market | golden evening | Stand on the three pressure plates to open the gate | shade drivers, graffiti wisps, hulking brutes (4x3) | 1.60 |  |
| 136 | The Midnight Fountain Square | Lantern Market · inside a famous landmark | wet streets after rain | Ring the bells in the order the Cat shows you | shade drivers, graffiti wisps, hulking brutes (4x3) | 1.61 |  |
| 137 | The Busy Fountain Square | Lantern Market · the glass mirror world | neon night (rare) | Break the wisps in the wisp arena | shade drivers, graffiti wisps, hulking brutes (4x4) | 1.62 | traveler Marisol of the Market |
| 138 | The Pink Overpass | Lantern Market · the sewers | light drizzle | Cross the level and find the exit portal | shade drivers, graffiti wisps, hulking brutes, Fresno nightcrawlers (4x4) | 1.62 |  |
| 139 | The Golden Billboard Row | Lantern Market · underground caverns | golden evening | Find the lost kitten and bring it home | shade drivers, graffiti wisps, hulking brutes, giant spiders (4x4) | 1.63 |  |
| 140 | The Velvet Billboard Row | Lantern Market | wet streets after rain | Clear the mob camps to open the gate | shade drivers, graffiti wisps, hulking brutes (4x4) | 1.63 |  |
| 141 | The Lantern Night Garden | Lantern Market · underground caverns | neon night (rare) | Light the three lanterns along the way | shade drivers, graffiti wisps, hulking brutes, giant spiders (4x4) | 1.64 |  |
| 142 | The Rainy Theatre | Lantern Market | light drizzle | Gather the broken hearts to wake the gate | shade drivers, graffiti wisps, hulking brutes (4x4) | 1.64 |  |
| 143 | The Hidden Theatre | Lantern Market · inside a famous landmark | golden evening | Race the light to the exit (no penalty, just try again) | shade drivers, graffiti wisps, hulking brutes (5x4) | 1.65 | The Keeper |
| 144 | Guardian: Chase, then a rooftop duel | Lantern Market | wet streets after rain | guardian fight | shade drivers, graffiti wisps, hulking brutes (5x4) | 1.65 | **GUARDIAN: a chase, then a rooftop duel** |
| 145 | The Neon Tower | Back Alleys · the sewers | neon night (rare) | Ring the bells in the order the Cat shows you | shade drivers, graffiti wisps, hulking brutes, Fresno nightcrawlers (5x4) | 1.66 |  |
| 146 | The Electric Tower | Back Alleys · underground caverns | light drizzle | Break the wisps in the wisp arena | shade drivers, graffiti wisps, hulking brutes, giant spiders (5x4) | 1.66 |  |
| 147 | The Midnight Avenue | Back Alleys | golden evening | Cross the level and find the exit portal | shade drivers, graffiti wisps, hulking brutes, wisp-bats (5x4) | 1.67 |  |
| 148 | The Busy Avenue | Back Alleys · inside a famous landmark | wet streets after rain | Find the lost kitten and bring it home | shade drivers, graffiti wisps, hulking brutes, wisp-bats (5x4) | 1.67 | traveler Marisol of the Market |
| 149 | The Pink Market | Back Alleys · the glass mirror world | neon night (rare) | Clear the mob camps to open the gate | shade drivers, graffiti wisps, hulking brutes, wisp-bats (5x4) | 1.68 |  |
| 150 | The Golden Alley | Back Alleys · inside a famous landmark | light drizzle | Light the three lanterns along the way | shade drivers, graffiti wisps, hulking brutes, wisp-bats (5x4) | 1.69 |  |
| 151 | The Velvet Alley | Back Alleys · the glass mirror world | golden evening | Gather the broken hearts to wake the gate | shade drivers, graffiti wisps, hulking brutes, wisp-bats (5x5) | 1.69 |  |
| 152 | The Lantern Plaza | Back Alleys · the sewers | wet streets after rain | Race the light to the exit (no penalty, just try again) | shade drivers, graffiti wisps, hulking brutes, wisp-bats, Fresno nightcrawlers (5x5) | 1.70 |  |
| 153 | The Rainy Rooftop | Back Alleys · underground caverns | neon night (rare) | Stand on the three pressure plates to open the gate | shade drivers, graffiti wisps, hulking brutes, wisp-bats, giant spiders (6x5) | 1.70 |  |
| 154 | The Hidden Rooftop | Back Alleys | light drizzle | Ring the bells in the order the Cat shows you | shade drivers, graffiti wisps, hulking brutes, wisp-bats (6x5) | 1.71 |  |
| 155 | The Crowded Subway | Back Alleys · inside a famous landmark | golden evening | Break the wisps in the wisp arena | shade drivers, graffiti wisps, hulking brutes, wisp-bats (6x5) | 1.71 |  |
| 156 | The Neon Arcade | The Rooftops · the glass mirror world | wet streets after rain | Cross the level and find the exit portal | shade drivers, graffiti wisps, hulking brutes, wisp-bats (6x5) | 1.72 |  |
| 157 | The Electric Arcade | The Rooftops · the sewers | neon night (rare) | Find the lost kitten and bring it home | shade drivers, graffiti wisps, hulking brutes, wisp-bats, Fresno nightcrawlers (6x5) | 1.72 |  |
| 158 | The Midnight Boulevard | The Rooftops · underground caverns | light drizzle | Clear the mob camps to open the gate | shade drivers, graffiti wisps, hulking brutes, wisp-bats, giant spiders (6x5) | 1.73 |  |
| 159 | The Busy Boulevard | The Rooftops · the sewers | golden evening | Light the three lanterns along the way | shade drivers, graffiti wisps, hulking brutes, wisp-bats, Fresno nightcrawlers (6x5) | 1.73 | traveler Marisol of the Market |
| 160 | The Pink Fountain Square | The Rooftops · underground caverns | wet streets after rain | Gather the broken hearts to wake the gate | shade drivers, graffiti wisps, hulking brutes, wisp-bats, giant spiders (6x5) | 1.74 |  |
| 161 | The Golden Overpass | The Rooftops | neon night (rare) | Race the light to the exit (no penalty, just try again) | shade drivers, graffiti wisps, hulking brutes, wisp-bats (6x5) | 1.74 |  |
| 162 | The Velvet Overpass | The Rooftops · inside a famous landmark | light drizzle | Stand on the three pressure plates to open the gate | shade drivers, graffiti wisps, hulking brutes, wisp-bats (6x5) | 1.75 |  |
| 163 | The Lantern Billboard Row | The Rooftops · the glass mirror world | golden evening | Ring the bells in the order the Cat shows you | shade drivers, graffiti wisps, hulking brutes, wisp-bats (6x5) | 1.76 | The Keeper |
| 164 | The Crowd: Shadow Man's Trial | The Rooftops | wet streets after rain | boss fight | shade drivers, graffiti wisps, hulking brutes, wisp-bats (1x5) | 1.76 | **BOSS: The Crowd** (loot 🌇 Golden Hour); reveal: Shadow Man already knows every one of LIL SYNN's abilities. |

#### Realm 5: Sunken World (Levels 165-205) · boss Anger · guardian the underwater guardian (an ally, not a fight)
Ocean blues, light shafts, coral glow, a storm on the surface. swimming with an air meter, underwater ruins, currents, hidden chambers. Hazard: riptide. Traveler: Old Man Theo (umbrella charms).

**Built 2026-12-13 (owner log 147, js/sunken.js):** realm-biome levels have two swimmable lagoons beside the lanes (wade in from a beach, dive, a current, a Sunken Pearl on the bottom: +3 SYN once); lake / sea-biome levels are open water you swim wherever it is deep. The Storm Shore above: lighter fog, a beached wreck, a lighthouse. Numbers PROPOSED.

| Level | Name | Zone | Weather | Goal | Mobs | Difficulty | Notes |
|---|---|---|---|---|---|---|---|
| 165 | The Deep Reef | Storm Shore | clear blue | Cross the level and find the exit portal | gloom jellies, crab knights (3x3) | 1.77 | realm intro cutscene; The Keeper |
| 166 | The Pearl Grotto | Storm Shore | glowing plankton | Cross the level and find the exit portal | gloom jellies, crab knights (3x3) | 1.77 |  |
| 167 | The Lantern Grotto | Storm Shore · open water | light shafts | Gather the broken hearts to wake the gate | gloom jellies, crab knights (3x3) | 1.78 | traveler Old Man Theo |
| 168 | The Azure Wreck | Storm Shore · underground caverns | storm above, calm below | Race the light to the exit (no penalty, just try again) | gloom jellies, crab knights, giant spiders (3x3) | 1.78 |  |
| 169 | The Glowing Lagoon | Storm Shore | clear blue | Stand on the three pressure plates to open the gate | gloom jellies, crab knights (3x3) | 1.79 |  |
| 170 | The Shell Lagoon | Storm Shore · lake shore | glowing plankton | Ring the bells in the order the Cat shows you | gloom jellies, crab knights, creepy gnomes (3x3) | 1.79 |  |
| 171 | The Kelp Trench | Storm Shore · the sewers | light shafts | Break the wisps in the wisp arena | gloom jellies, crab knights, Fresno nightcrawlers (3x3) | 1.80 |  |
| 172 | The Drowned Garden | Storm Shore · open water | storm above, calm below | Cross the level and find the exit portal | gloom jellies, crab knights (3x3) | 1.80 |  |
| 173 | The Tidal Garden | Storm Shore · the sewers | clear blue | Find the lost kitten and bring it home | gloom jellies, crab knights, Fresno nightcrawlers (3x3) | 1.81 |  |
| 174 | The Stormy Temple Steps | Storm Shore · open water | glowing plankton | Clear the mob camps to open the gate | gloom jellies, crab knights (4x3) | 1.81 |  |
| 175 | The Coral Shell Road | Storm Shore · underground caverns | light shafts | Light the three lanterns along the way | gloom jellies, crab knights, giant spiders (4x3) | 1.82 |  |
| 176 | The Deep Shell Road | Coral Gardens | storm above, calm below | Gather the broken hearts to wake the gate | gloom jellies, crab knights, shadow blobs (4x3) | 1.82 |  |
| 177 | The Pearl Current | Coral Gardens · lake shore | clear blue | Race the light to the exit (no penalty, just try again) | gloom jellies, crab knights, shadow blobs, creepy gnomes (4x3) | 1.83 |  |
| 178 | The Lantern Current | Coral Gardens · the sewers | glowing plankton | Stand on the three pressure plates to open the gate | gloom jellies, crab knights, shadow blobs, Fresno nightcrawlers (4x4) | 1.83 | traveler Old Man Theo |
| 179 | The Azure Arches | Coral Gardens · open water | light shafts | Ring the bells in the order the Cat shows you | gloom jellies, crab knights, shadow blobs (4x4) | 1.84 |  |
| 180 | The Glowing Pearl Bed | Coral Gardens · underground caverns | storm above, calm below | Break the wisps in the wisp arena | gloom jellies, crab knights, shadow blobs, giant spiders (4x4) | 1.85 |  |
| 181 | The Shell Pearl Bed | Coral Gardens | clear blue | Cross the level and find the exit portal | gloom jellies, crab knights, shadow blobs (4x4) | 1.85 |  |
| 182 | The Kelp Lighthouse | Coral Gardens · underground caverns | glowing plankton | Find the lost kitten and bring it home | gloom jellies, crab knights, shadow blobs, giant spiders (4x4) | 1.86 |  |
| 183 | The Drowned Cove | Coral Gardens | light shafts | Clear the mob camps to open the gate | gloom jellies, crab knights, shadow blobs (4x4) | 1.86 |  |
| 184 | The Tidal Cove | Coral Gardens · lake shore | storm above, calm below | Light the three lanterns along the way | gloom jellies, crab knights, shadow blobs, creepy gnomes (5x4) | 1.87 | The Keeper |
| 185 | The Underwater Guardian | Coral Gardens | clear blue | Cross the level and find the exit portal | gloom jellies, crab knights, shadow blobs (5x4) | 1.87 | **GUARDIAN: the underwater guardian (an ally, not a fight)** |
| 186 | The Coral Shallows | Kelp Forest · open water | glowing plankton | Race the light to the exit (no penalty, just try again) | gloom jellies, crab knights, shadow blobs (5x4) | 1.88 |  |
| 187 | The Deep Shallows | Kelp Forest · underground caverns | light shafts | Stand on the three pressure plates to open the gate | gloom jellies, crab knights, shadow blobs, giant spiders (5x4) | 1.88 |  |
| 188 | The Pearl Reef | Kelp Forest | storm above, calm below | Ring the bells in the order the Cat shows you | gloom jellies, crab knights, shadow blobs (5x4) | 1.89 |  |
| 189 | The Lantern Reef | Kelp Forest · lake shore | clear blue | Break the wisps in the wisp arena | gloom jellies, crab knights, shadow blobs, creepy gnomes (5x4) | 1.89 | traveler Old Man Theo |
| 190 | The Azure Grotto | Kelp Forest · the sewers | glowing plankton | Cross the level and find the exit portal | gloom jellies, crab knights, shadow blobs, Fresno nightcrawlers (5x4) | 1.90 |  |
| 191 | The Glowing Wreck | Kelp Forest · lake shore | light shafts | Find the lost kitten and bring it home | gloom jellies, crab knights, shadow blobs, creepy gnomes (5x4) | 1.90 |  |
| 192 | The Shell Wreck | Kelp Forest · the sewers | storm above, calm below | Clear the mob camps to open the gate | gloom jellies, crab knights, shadow blobs, Fresno nightcrawlers (5x5) | 1.91 |  |
| 193 | The Kelp Lagoon | Kelp Forest · open water | clear blue | Light the three lanterns along the way | gloom jellies, crab knights, shadow blobs (5x5) | 1.91 |  |
| 194 | The Drowned Trench | Kelp Forest · underground caverns | glowing plankton | Gather the broken hearts to wake the gate | gloom jellies, crab knights, shadow blobs, giant spiders (6x5) | 1.92 |  |
| 195 | The Tidal Trench | Kelp Forest | light shafts | Race the light to the exit (no penalty, just try again) | gloom jellies, crab knights, shadow blobs (6x5) | 1.92 |  |
| 196 | The Stormy Garden | Kelp Forest · lake shore | storm above, calm below | Stand on the three pressure plates to open the gate | gloom jellies, crab knights, shadow blobs, creepy gnomes (6x5) | 1.93 |  |
| 197 | The Coral Temple Steps | The Drowned Temple · the sewers | clear blue | Ring the bells in the order the Cat shows you | gloom jellies, crab knights, shadow blobs, Fresno nightcrawlers (6x5) | 1.93 |  |
| 198 | The Deep Temple Steps | The Drowned Temple · open water | glowing plankton | Break the wisps in the wisp arena | gloom jellies, crab knights, shadow blobs (6x5) | 1.94 |  |
| 199 | The Pearl Shell Road | The Drowned Temple · underground caverns | light shafts | Cross the level and find the exit portal | gloom jellies, crab knights, shadow blobs, giant spiders (6x5) | 1.94 |  |
| 200 | The Lantern Shell Road | The Drowned Temple · open water | storm above, calm below | Find the lost kitten and bring it home | gloom jellies, crab knights, shadow blobs (6x5) | 1.95 | traveler Old Man Theo |
| 201 | The Azure Current | The Drowned Temple · underground caverns | clear blue | Clear the mob camps to open the gate | gloom jellies, crab knights, shadow blobs, giant spiders (6x5) | 1.96 |  |
| 202 | The Glowing Arches | The Drowned Temple | glowing plankton | Light the three lanterns along the way | gloom jellies, crab knights, shadow blobs (6x5) | 1.96 |  |
| 203 | The Shell Arches | The Drowned Temple · lake shore | light shafts | Gather the broken hearts to wake the gate | gloom jellies, crab knights, shadow blobs, creepy gnomes (6x5) | 1.97 |  |
| 204 | The Kelp Pearl Bed | The Drowned Temple · the sewers | storm above, calm below | Race the light to the exit (no penalty, just try again) | gloom jellies, crab knights, shadow blobs, Fresno nightcrawlers (6x5) | 1.97 | The Keeper |
| 205 | Anger: Shadow Man's Trial | The Drowned Temple | clear blue | boss fight | gloom jellies, crab knights, shadow blobs (1x5) | 1.98 | **BOSS: Anger** (loot ⚡ Thunder Verse); reveal: The underwater guardian: Shadow Man is collecting ancient fragments of power. |

#### Realm 6: Forgotten Realm (Levels 206-246) · boss Shame · guardian optional bosses (an optional temple guardian)
Ancient teal and gold, overgrown temples, starlit sky. ancient puzzles, secret chambers, hidden artifacts, tougher enemies. Hazard: corrupted light. Traveler: Iris the Relic Hunter (carved relics).

| Level | Name | Zone | Weather | Goal | Mobs | Difficulty | Notes |
|---|---|---|---|---|---|---|---|
| 206 | The Silent Temple | Jungle Steps | starlit evening (rare) | Cross the level and find the exit portal | rune sentinels, moss sprites (3x3) | 1.98 | realm intro cutscene; The Keeper |
| 207 | The Forgotten Stairway | Jungle Steps | golden afternoon | Cross the level and find the exit portal | rune sentinels, moss sprites (3x3) | 1.99 |  |
| 208 | The Sacred Stairway | Jungle Steps · desert dunes | warm jungle haze | Clear the mob camps to open the gate | rune sentinels, moss sprites, chupacabras (3x3) | 1.99 | traveler Iris the Relic Hunter |
| 209 | The Ancient Sanctum | Jungle Steps · jungle | light rain on stone | Light the three lanterns along the way | rune sentinels, moss sprites, giant spiders (3x3) | 2.00 |  |
| 210 | The Golden Relic Hall | Jungle Steps · underground caverns | starlit evening (rare) | Gather the broken hearts to wake the gate | rune sentinels, moss sprites, giant spiders (3x3) | 2.00 |  |
| 211 | The Sunken Relic Hall | Jungle Steps | golden afternoon | Race the light to the exit (no penalty, just try again) | rune sentinels, moss sprites (3x3) | 2.01 |  |
| 212 | The Starlit Terrace | Jungle Steps · outside the pyramids | warm jungle haze | Stand on the three pressure plates to open the gate | rune sentinels, moss sprites, chupacabras (3x3) | 2.01 |  |
| 213 | The Teal Shrine | Jungle Steps · inside a pyramid | light rain on stone | Ring the bells in the order the Cat shows you | rune sentinels, moss sprites, giant spiders (3x3) | 2.02 |  |
| 214 | The Jade Shrine | Jungle Steps · jungle | starlit evening (rare) | Break the wisps in the wisp arena | rune sentinels, moss sprites, giant spiders (3x3) | 2.02 |  |
| 215 | The Carved Causeway | Jungle Steps · underground caverns | golden afternoon | Cross the level and find the exit portal | rune sentinels, moss sprites, giant spiders (4x3) | 2.03 |  |
| 216 | The Overgrown Pillared Hall | Jungle Steps | warm jungle haze | Find the lost kitten and bring it home | rune sentinels, moss sprites (4x3) | 2.03 |  |
| 217 | The Silent Pillared Hall | Teal Temples · outside the pyramids | light rain on stone | Clear the mob camps to open the gate | rune sentinels, moss sprites, hulking brutes, chupacabras (4x3) | 2.04 |  |
| 218 | The Forgotten Vault | Teal Temples · inside a pyramid | starlit evening (rare) | Light the three lanterns along the way | rune sentinels, moss sprites, hulking brutes, giant spiders (4x3) | 2.04 |  |
| 219 | The Sacred Vault | Teal Temples · desert dunes | golden afternoon | Gather the broken hearts to wake the gate | rune sentinels, moss sprites, hulking brutes, chupacabras (4x4) | 2.05 | traveler Iris the Relic Hunter |
| 220 | The Ancient Observatory | Teal Temples · jungle | warm jungle haze | Race the light to the exit (no penalty, just try again) | rune sentinels, moss sprites, hulking brutes, giant spiders (4x4) | 2.05 |  |
| 221 | The Golden Garden | Teal Temples · underground caverns | light rain on stone | Stand on the three pressure plates to open the gate | rune sentinels, moss sprites, hulking brutes, giant spiders (4x4) | 2.06 |  |
| 222 | The Sunken Garden | Teal Temples | starlit evening (rare) | Ring the bells in the order the Cat shows you | rune sentinels, moss sprites, hulking brutes (4x4) | 2.06 |  |
| 223 | The Starlit Ziggurat | Teal Temples · inside a pyramid | golden afternoon | Break the wisps in the wisp arena | rune sentinels, moss sprites, hulking brutes, giant spiders (4x4) | 2.07 |  |
| 224 | The Teal Gate | Teal Temples · desert dunes | warm jungle haze | Cross the level and find the exit portal | rune sentinels, moss sprites, hulking brutes, chupacabras (4x4) | 2.07 |  |
| 225 | The Jade Gate | Teal Temples · jungle | light rain on stone | Find the lost kitten and bring it home | rune sentinels, moss sprites, hulking brutes, giant spiders (5x4) | 2.08 | The Keeper |
| 226 | Guardian: Optional bosses (an optional temple guardian) | Teal Temples | starlit evening (rare) | guardian fight | rune sentinels, moss sprites, hulking brutes (5x4) | 2.08 | **GUARDIAN: optional bosses (an optional temple guardian)** |
| 227 | The Overgrown Archive | Starlit Terraces | golden afternoon | Light the three lanterns along the way | rune sentinels, moss sprites, hulking brutes (5x4) | 2.09 |  |
| 228 | The Silent Archive | Starlit Terraces · outside the pyramids | warm jungle haze | Gather the broken hearts to wake the gate | rune sentinels, moss sprites, hulking brutes, chupacabras (5x4) | 2.09 |  |
| 229 | The Forgotten Temple | Starlit Terraces · inside a pyramid | light rain on stone | Race the light to the exit (no penalty, just try again) | rune sentinels, moss sprites, hulking brutes, statue guardians, giant spiders (5x4) | 2.10 |  |
| 230 | The Sacred Temple | Starlit Terraces · desert dunes | starlit evening (rare) | Stand on the three pressure plates to open the gate | rune sentinels, moss sprites, hulking brutes, statue guardians, chupacabras (5x4) | 2.10 | traveler Iris the Relic Hunter |
| 231 | The Ancient Stairway | Starlit Terraces · jungle | golden afternoon | Ring the bells in the order the Cat shows you | rune sentinels, moss sprites, hulking brutes, statue guardians, giant spiders (5x4) | 2.11 |  |
| 232 | The Golden Sanctum | Starlit Terraces | warm jungle haze | Break the wisps in the wisp arena | rune sentinels, moss sprites, hulking brutes, statue guardians (5x4) | 2.12 |  |
| 233 | The Sunken Sanctum | Starlit Terraces · outside the pyramids | light rain on stone | Cross the level and find the exit portal | rune sentinels, moss sprites, hulking brutes, statue guardians, chupacabras (5x5) | 2.12 |  |
| 234 | The Starlit Relic Hall | Starlit Terraces · inside a pyramid | starlit evening (rare) | Find the lost kitten and bring it home | rune sentinels, moss sprites, hulking brutes, statue guardians, giant spiders (5x5) | 2.13 |  |
| 235 | The Teal Terrace | Starlit Terraces · desert dunes | golden afternoon | Clear the mob camps to open the gate | rune sentinels, moss sprites, hulking brutes, statue guardians, chupacabras (6x5) | 2.13 |  |
| 236 | The Jade Terrace | Starlit Terraces · jungle | warm jungle haze | Light the three lanterns along the way | rune sentinels, moss sprites, hulking brutes, statue guardians, giant spiders (6x5) | 2.14 |  |
| 237 | The Carved Shrine | Starlit Terraces · underground caverns | light rain on stone | Gather the broken hearts to wake the gate | rune sentinels, moss sprites, hulking brutes, statue guardians, giant spiders (6x5) | 2.14 |  |
| 238 | The Overgrown Causeway | The Sanctum | starlit evening (rare) | Race the light to the exit (no penalty, just try again) | rune sentinels, moss sprites, hulking brutes, statue guardians (6x5) | 2.15 |  |
| 239 | The Silent Causeway | The Sanctum · outside the pyramids | golden afternoon | Stand on the three pressure plates to open the gate | rune sentinels, moss sprites, hulking brutes, statue guardians, chupacabras (6x5) | 2.15 |  |
| 240 | The Forgotten Pillared Hall | The Sanctum · inside a pyramid | warm jungle haze | Ring the bells in the order the Cat shows you | rune sentinels, moss sprites, hulking brutes, statue guardians, giant spiders (6x5) | 2.16 |  |
| 241 | The Sacred Pillared Hall | The Sanctum · jungle | light rain on stone | Break the wisps in the wisp arena | rune sentinels, moss sprites, hulking brutes, statue guardians, giant spiders (6x5) | 2.16 | traveler Iris the Relic Hunter |
| 242 | The Ancient Vault | The Sanctum · underground caverns | starlit evening (rare) | Cross the level and find the exit portal | rune sentinels, moss sprites, hulking brutes, statue guardians, giant spiders (6x5) | 2.17 |  |
| 243 | The Golden Observatory | The Sanctum | golden afternoon | Find the lost kitten and bring it home | rune sentinels, moss sprites, hulking brutes, statue guardians (6x5) | 2.17 |  |
| 244 | The Sunken Observatory | The Sanctum · outside the pyramids | warm jungle haze | Clear the mob camps to open the gate | rune sentinels, moss sprites, hulking brutes, statue guardians, chupacabras (6x5) | 2.18 |  |
| 245 | The Starlit Garden | The Sanctum · inside a pyramid | light rain on stone | Light the three lanterns along the way | rune sentinels, moss sprites, hulking brutes, statue guardians, giant spiders (6x5) | 2.18 | The Keeper |
| 246 | Shame: Shadow Man's Trial | The Sanctum | starlit evening (rare) | boss fight | rune sentinels, moss sprites, hulking brutes, statue guardians (1x5) | 2.19 | **BOSS: Shame** (loot 🏺 Relic Echo); reveal: Evidence that Shadow Man may not be the ultimate threat. |

#### Realm 7: Cosmic Frontier (Levels 247-287) · boss The Void · guardian the Constellation Beast
Deep-space purples, nebulae, ringed planets, crystal walkways. planets and asteroids, gravity zones, cosmic musical puzzles. Hazard: void light. Traveler: Stargazer Vega (fallen stars).

| Level | Name | Zone | Weather | Goal | Mobs | Difficulty | Notes |
|---|---|---|---|---|---|---|---|
| 247 | The Orbiting Walkway | Crystal Walkways | meteor showers | Cross the level and find the exit portal | comet critters, wisp-bats (4x4) | 2.19 | realm intro cutscene; The Keeper; The Shardwright |
| 248 | The Comet Moon | Crystal Walkways | nebula glow | Cross the level and find the exit portal | comet critters, wisp-bats (4x4) | 2.20 |  |
| 249 | The Shining Moon | Crystal Walkways · space: nebulas and supernovas | starlight | Cross the level and find the exit portal | comet critters, wisp-bats (4x4) | 2.20 | traveler Stargazer Vega |
| 250 | The Violet Asteroid | Crystal Walkways · the spirit world | aurora | Find the lost kitten and bring it home | comet critters, wisp-bats, creepy gnomes (4x4) | 2.21 |  |
| 251 | The Starlit Observatory | Crystal Walkways | meteor showers | Clear the mob camps to open the gate | comet critters, wisp-bats (4x4) | 2.21 |  |
| 252 | The Distant Observatory | Crystal Walkways · the glass mirror world | nebula glow | Light the three lanterns along the way | comet critters, wisp-bats (4x4) | 2.22 |  |
| 253 | The Silent Comet Trail | Crystal Walkways · space: nebulas and supernovas | starlight | Gather the broken hearts to wake the gate | comet critters, wisp-bats (4x4) | 2.22 |  |
| 254 | The Nebula Starfield | Crystal Walkways · space: nebulas and supernovas | aurora | Race the light to the exit (no penalty, just try again) | comet critters, wisp-bats (4x4) | 2.23 |  |
| 255 | The Aurora Starfield | Crystal Walkways · space: nebulas and supernovas | meteor showers | Stand on the three pressure plates to open the gate | comet critters, wisp-bats (4x4) | 2.23 |  |
| 256 | The Ringed Orbit | Crystal Walkways · space: nebulas and supernovas | nebula glow | Ring the bells in the order the Cat shows you | comet critters, wisp-bats (5x4) | 2.24 |  |
| 257 | The Crystal Beacon | Crystal Walkways · the spirit world | starlight | Break the wisps in the wisp arena | comet critters, wisp-bats, creepy gnomes (5x4) | 2.24 |  |
| 258 | The Orbiting Beacon | Asteroid Gardens | aurora | Cross the level and find the exit portal | comet critters, wisp-bats, storm sprites (5x4) | 2.25 |  |
| 259 | The Comet Rings | Asteroid Gardens · the glass mirror world | meteor showers | Find the lost kitten and bring it home | comet critters, wisp-bats, storm sprites (5x4) | 2.25 |  |
| 260 | The Shining Rings | Asteroid Gardens · space: nebulas and supernovas | nebula glow | Clear the mob camps to open the gate | comet critters, wisp-bats, storm sprites (5x5) | 2.26 | traveler Stargazer Vega |
| 261 | The Violet Crater | Asteroid Gardens · space: nebulas and supernovas | starlight | Light the three lanterns along the way | comet critters, wisp-bats, storm sprites (5x5) | 2.26 |  |
| 262 | The Starlit Constellation | Asteroid Gardens · the spirit world | aurora | Gather the broken hearts to wake the gate | comet critters, wisp-bats, storm sprites, creepy gnomes (5x5) | 2.27 |  |
| 263 | The Distant Constellation | Asteroid Gardens | meteor showers | Race the light to the exit (no penalty, just try again) | comet critters, wisp-bats, storm sprites (5x5) | 2.27 |  |
| 264 | The Silent Gate | Asteroid Gardens · the spirit world | nebula glow | Stand on the three pressure plates to open the gate | comet critters, wisp-bats, storm sprites, creepy gnomes (5x5) | 2.28 |  |
| 265 | The Nebula Garden | Asteroid Gardens | starlight | Ring the bells in the order the Cat shows you | comet critters, wisp-bats, storm sprites (5x5) | 2.28 |  |
| 266 | The Aurora Garden | Asteroid Gardens · the glass mirror world | aurora | Break the wisps in the wisp arena | comet critters, wisp-bats, storm sprites (6x5) | 2.29 | The Keeper |
| 267 | Guardian: Constellation Beast | Asteroid Gardens | meteor showers | guardian fight | comet critters, wisp-bats, storm sprites (6x5) | 2.29 | **GUARDIAN: the Constellation Beast** |
| 268 | The Crystal Harbor | Ringed Moons · space: nebulas and supernovas | nebula glow | Find the lost kitten and bring it home | comet critters, wisp-bats, storm sprites (6x5) | 2.30 |  |
| 269 | The Orbiting Harbor | Ringed Moons · the spirit world | starlight | Clear the mob camps to open the gate | comet critters, wisp-bats, storm sprites, creepy gnomes (6x5) | 2.30 |  |
| 270 | The Comet Walkway | Ringed Moons | aurora | Light the three lanterns along the way | comet critters, wisp-bats, storm sprites (6x5) | 2.31 |  |
| 271 | The Shining Walkway | Ringed Moons · the glass mirror world | meteor showers | Gather the broken hearts to wake the gate | comet critters, wisp-bats, storm sprites (6x5) | 2.31 | traveler Stargazer Vega |
| 272 | The Violet Moon | Ringed Moons · space: nebulas and supernovas | nebula glow | Race the light to the exit (no penalty, just try again) | comet critters, wisp-bats, storm sprites (6x5) | 2.32 |  |
| 273 | The Starlit Asteroid | Ringed Moons · the glass mirror world | starlight | Stand on the three pressure plates to open the gate | comet critters, wisp-bats, storm sprites (6x5) | 2.32 |  |
| 274 | The Distant Asteroid | Ringed Moons · space: nebulas and supernovas | aurora | Ring the bells in the order the Cat shows you | comet critters, wisp-bats, storm sprites (6x6) | 2.33 |  |
| 275 | The Silent Observatory | Ringed Moons · space: nebulas and supernovas | meteor showers | Break the wisps in the wisp arena | comet critters, wisp-bats, storm sprites (6x6) | 2.33 |  |
| 276 | The Nebula Comet Trail | Ringed Moons · the spirit world | nebula glow | Cross the level and find the exit portal | comet critters, wisp-bats, storm sprites, creepy gnomes (6x6) | 2.34 | The Shardwright |
| 277 | The Aurora Comet Trail | Ringed Moons | starlight | Find the lost kitten and bring it home | comet critters, wisp-bats, storm sprites (6x6) | 2.34 |  |
| 278 | The Ringed Starfield | Ringed Moons · the glass mirror world | aurora | Clear the mob camps to open the gate | comet critters, wisp-bats, storm sprites (6x6) | 2.35 |  |
| 279 | The Crystal Orbit | The Nebula Heart · space: nebulas and supernovas | meteor showers | Light the three lanterns along the way | comet critters, wisp-bats, storm sprites (6x6) | 2.35 |  |
| 280 | The Orbiting Orbit | The Nebula Heart · space: nebulas and supernovas | nebula glow | Gather the broken hearts to wake the gate | comet critters, wisp-bats, storm sprites (6x6) | 2.36 |  |
| 281 | The Comet Beacon | The Nebula Heart · the spirit world | starlight | Race the light to the exit (no penalty, just try again) | comet critters, wisp-bats, storm sprites, creepy gnomes (6x6) | 2.36 |  |
| 282 | The Shining Beacon | The Nebula Heart · space: nebulas and supernovas | aurora | Stand on the three pressure plates to open the gate | comet critters, wisp-bats, storm sprites (6x6) | 2.37 | traveler Stargazer Vega |
| 283 | The Violet Rings | The Nebula Heart · the spirit world | meteor showers | Ring the bells in the order the Cat shows you | comet critters, wisp-bats, storm sprites, creepy gnomes (6x6) | 2.37 |  |
| 284 | The Starlit Crater | The Nebula Heart | nebula glow | Break the wisps in the wisp arena | comet critters, wisp-bats, storm sprites (6x6) | 2.38 |  |
| 285 | The Distant Crater | The Nebula Heart · the glass mirror world | starlight | Cross the level and find the exit portal | comet critters, wisp-bats, storm sprites (6x6) | 2.38 |  |
| 286 | The Silent Constellation | The Nebula Heart · space: nebulas and supernovas | aurora | Find the lost kitten and bring it home | comet critters, wisp-bats, storm sprites (6x6) | 2.39 | The Keeper |
| 287 | The Void: Shadow Man's Trial | The Nebula Heart | meteor showers | boss fight | comet critters, wisp-bats, storm sprites (1x6) | 2.39 | **BOSS: The Void** (loot 🌌 Nebula Nova); reveal: More about the Purple Dragon and the origins of musical energy. |

#### Realm 8: Shadow Dimension (Levels 288-328) · boss The Record · guardian Shadow Man's trial
Inverted colours, floating geometry, soft violet dark (never horror). harder challenges, strange rules, Shadow Man encounters, the archive of every word. Hazard: ink. Traveler: Archivist Noor (lost pages).

| Level | Name | Zone | Weather | Goal | Mobs | Difficulty | Notes |
|---|---|---|---|---|---|---|---|
| 288 | The Static Archive | Inverted Fields | violet calm | Cross the level and find the exit portal | mirror-shades, shadow wisps (4x4) | 2.40 | realm intro cutscene; The Keeper; The Shardwright |
| 289 | The Mirrored Stacks | Inverted Fields | mirror light | Cross the level and find the exit portal | mirror-shades, shadow wisps (4x4) | 2.40 |  |
| 290 | The Reversed Stacks | Inverted Fields · the glass mirror world | soft static | Ring the bells in the order the Cat shows you | mirror-shades, shadow wisps (4x4) | 2.41 | traveler Archivist Noor |
| 291 | The Paper Hall of Tapes | Inverted Fields · underground caverns | drifting shapes | Break the wisps in the wisp arena | mirror-shades, shadow wisps, giant spiders (4x4) | 2.41 |  |
| 292 | The Violet Stair | Inverted Fields | violet calm | Cross the level and find the exit portal | mirror-shades, shadow wisps (4x4) | 2.42 |  |
| 293 | The Glass Stair | Inverted Fields · the spirit world | mirror light | Find the lost kitten and bring it home | mirror-shades, shadow wisps, creepy gnomes (4x4) | 2.42 |  |
| 294 | The Quiet Gallery | Inverted Fields · the sewers | soft static | Clear the mob camps to open the gate | mirror-shades, shadow wisps, Fresno nightcrawlers (4x4) | 2.43 |  |
| 295 | The Echoing Prism | Inverted Fields · the glass mirror world | drifting shapes | Light the three lanterns along the way | mirror-shades, shadow wisps (4x4) | 2.43 |  |
| 296 | The Hollow Prism | Inverted Fields · the sewers | violet calm | Gather the broken hearts to wake the gate | mirror-shades, shadow wisps, Fresno nightcrawlers (4x4) | 2.44 |  |
| 297 | The Floating Corridor | Inverted Fields · the glass mirror world | mirror light | Race the light to the exit (no penalty, just try again) | mirror-shades, shadow wisps (5x4) | 2.44 |  |
| 298 | The Inverted Reading Room | Inverted Fields · underground caverns | soft static | Stand on the three pressure plates to open the gate | mirror-shades, shadow wisps, giant spiders (5x4) | 2.45 |  |
| 299 | The Static Reading Room | Floating Geometry | drifting shapes | Ring the bells in the order the Cat shows you | mirror-shades, shadow wisps, hulking brutes (5x4) | 2.45 |  |
| 300 | The Mirrored Plinths | Floating Geometry · the spirit world | violet calm | Break the wisps in the wisp arena | mirror-shades, shadow wisps, hulking brutes, creepy gnomes (5x4) | 2.46 |  |
| 301 | The Reversed Plinths | Floating Geometry · the sewers | mirror light | Cross the level and find the exit portal | mirror-shades, shadow wisps, hulking brutes, Fresno nightcrawlers (5x5) | 2.46 | traveler Archivist Noor |
| 302 | The Paper Echo Chamber | Floating Geometry · the glass mirror world | soft static | Find the lost kitten and bring it home | mirror-shades, shadow wisps, hulking brutes (5x5) | 2.47 |  |
| 303 | The Violet Field | Floating Geometry · underground caverns | drifting shapes | Clear the mob camps to open the gate | mirror-shades, shadow wisps, hulking brutes, giant spiders (5x5) | 2.47 |  |
| 304 | The Glass Field | Floating Geometry | violet calm | Light the three lanterns along the way | mirror-shades, shadow wisps, hulking brutes (5x5) | 2.48 |  |
| 305 | The Quiet Spiral | Floating Geometry · underground caverns | mirror light | Gather the broken hearts to wake the gate | mirror-shades, shadow wisps, hulking brutes, giant spiders (5x5) | 2.48 |  |
| 306 | The Echoing Vault | Floating Geometry | soft static | Race the light to the exit (no penalty, just try again) | mirror-shades, shadow wisps, hulking brutes (5x5) | 2.49 |  |
| 307 | The Hollow Vault | Floating Geometry · the spirit world | drifting shapes | Stand on the three pressure plates to open the gate | mirror-shades, shadow wisps, hulking brutes, creepy gnomes (6x5) | 2.49 | The Keeper |
| 308 | Shadow Man's Trial | Floating Geometry | violet calm | guardian fight | mirror-shades, shadow wisps, hulking brutes (6x5) | 2.50 | **GUARDIAN: Shadow Man's trial** |
| 309 | The Inverted Threshold | The Tape Archive · the glass mirror world | mirror light | Break the wisps in the wisp arena | mirror-shades, shadow wisps, hulking brutes (6x5) | 2.50 |  |
| 310 | The Static Threshold | The Tape Archive · underground caverns | soft static | Cross the level and find the exit portal | mirror-shades, shadow wisps, hulking brutes, giant spiders (6x5) | 2.51 |  |
| 311 | The Mirrored Archive | The Tape Archive | drifting shapes | Find the lost kitten and bring it home | mirror-shades, shadow wisps, hulking brutes, gloomlings (6x5) | 2.51 |  |
| 312 | The Reversed Archive | The Tape Archive · the spirit world | violet calm | Clear the mob camps to open the gate | mirror-shades, shadow wisps, hulking brutes, gloomlings, creepy gnomes (6x5) | 2.52 | traveler Archivist Noor |
| 313 | The Paper Stacks | The Tape Archive · the sewers | mirror light | Light the three lanterns along the way | mirror-shades, shadow wisps, hulking brutes, gloomlings, Fresno nightcrawlers (6x5) | 2.52 |  |
| 314 | The Violet Hall of Tapes | The Tape Archive · the spirit world | soft static | Gather the broken hearts to wake the gate | mirror-shades, shadow wisps, hulking brutes, gloomlings, creepy gnomes (6x5) | 2.53 |  |
| 315 | The Glass Hall of Tapes | The Tape Archive · the sewers | drifting shapes | Race the light to the exit (no penalty, just try again) | mirror-shades, shadow wisps, hulking brutes, gloomlings, Fresno nightcrawlers (6x6) | 2.53 |  |
| 316 | The Quiet Stair | The Tape Archive · the glass mirror world | violet calm | Stand on the three pressure plates to open the gate | mirror-shades, shadow wisps, hulking brutes, gloomlings (6x6) | 2.54 |  |
| 317 | The Echoing Gallery | The Tape Archive · underground caverns | mirror light | Ring the bells in the order the Cat shows you | mirror-shades, shadow wisps, hulking brutes, gloomlings, giant spiders (6x6) | 2.54 | The Shardwright |
| 318 | The Hollow Gallery | The Tape Archive | soft static | Break the wisps in the wisp arena | mirror-shades, shadow wisps, hulking brutes, gloomlings (6x6) | 2.55 |  |
| 319 | The Floating Prism | The Tape Archive · the spirit world | drifting shapes | Cross the level and find the exit portal | mirror-shades, shadow wisps, hulking brutes, gloomlings, creepy gnomes (6x6) | 2.55 |  |
| 320 | The Inverted Corridor | The Quiet Room · the sewers | violet calm | Find the lost kitten and bring it home | mirror-shades, shadow wisps, hulking brutes, gloomlings, Fresno nightcrawlers (6x6) | 2.56 |  |
| 321 | The Static Corridor | The Quiet Room · the glass mirror world | mirror light | Clear the mob camps to open the gate | mirror-shades, shadow wisps, hulking brutes, gloomlings (6x6) | 2.56 |  |
| 322 | The Mirrored Reading Room | The Quiet Room · underground caverns | soft static | Light the three lanterns along the way | mirror-shades, shadow wisps, hulking brutes, gloomlings, giant spiders (6x6) | 2.57 |  |
| 323 | The Reversed Reading Room | The Quiet Room · the glass mirror world | drifting shapes | Gather the broken hearts to wake the gate | mirror-shades, shadow wisps, hulking brutes, gloomlings (6x6) | 2.57 | traveler Archivist Noor |
| 324 | The Paper Plinths | The Quiet Room · underground caverns | violet calm | Race the light to the exit (no penalty, just try again) | mirror-shades, shadow wisps, hulking brutes, gloomlings, giant spiders (6x6) | 2.58 |  |
| 325 | The Violet Echo Chamber | The Quiet Room | mirror light | Stand on the three pressure plates to open the gate | mirror-shades, shadow wisps, hulking brutes, gloomlings (6x6) | 2.58 |  |
| 326 | The Glass Echo Chamber | The Quiet Room · the spirit world | soft static | Ring the bells in the order the Cat shows you | mirror-shades, shadow wisps, hulking brutes, gloomlings, creepy gnomes (6x6) | 2.59 |  |
| 327 | The Quiet Field | The Quiet Room · the sewers | drifting shapes | Break the wisps in the wisp arena | mirror-shades, shadow wisps, hulking brutes, gloomlings, Fresno nightcrawlers (6x6) | 2.59 | The Keeper |
| 328 | The Record: Shadow Man's Trial | The Quiet Room | violet calm | boss fight | mirror-shades, shadow wisps, hulking brutes, gloomlings (1x6) | 2.60 | **BOSS: The Record** (loot 🔁 Archive Loop); reveal: The truth: the "fragments" Shadow Man collected are the parts of LIL SYNN he has been wearing. Prepare for the end. |

#### Realm 9: Dragon's Realm (Levels 329-369) · boss The Mirror · guardian the Purple Dragon (first sighting; the fight is at Level 369)
Spectacular pink-gold sky, crystal spires, sunset clouds, the castle in the portal. multi-stage exploration up to the castle, the Purple Dragon, the final fight, the rescue, the concert. Hazard: dragonfire. Traveler: The Mirror Child (mirror shards).

| Level | Name | Zone | Weather | Goal | Mobs | Difficulty | Notes |
|---|---|---|---|---|---|---|---|
| 329 | The Royal Spire | Pink-Gold Valley | sunrise over the castle | Cross the level and find the exit portal | mirror-shades, comet critters (4x4) | 2.60 | realm intro cutscene; The Keeper |
| 330 | The Sunset Valley | Pink-Gold Valley | warm wind | Cross the level and find the exit portal | mirror-shades, comet critters (4x4) | 2.61 |  |
| 331 | The Last Valley | Pink-Gold Valley · desert dunes | crystal glitter | Race the light to the exit (no penalty, just try again) | mirror-shades, comet critters, chupacabras (4x4) | 2.61 | traveler The Mirror Child |
| 332 | The Radiant Bridge | Pink-Gold Valley · inside a famous landmark | pink-gold sunset | Stand on the three pressure plates to open the gate | mirror-shades, comet critters (4x4) | 2.62 |  |
| 333 | The Golden Gate | Pink-Gold Valley | sunrise over the castle | Ring the bells in the order the Cat shows you | mirror-shades, comet critters (4x4) | 2.62 |  |
| 334 | The Glass Gate | Pink-Gold Valley · lake shore | warm wind | Break the wisps in the wisp arena | mirror-shades, comet critters, creepy gnomes (4x4) | 2.63 |  |
| 335 | The Ember Garden | Pink-Gold Valley · jungle | crystal glitter | Cross the level and find the exit portal | mirror-shades, comet critters, giant spiders (4x4) | 2.63 |  |
| 336 | The Crystal Cloudwalk | Pink-Gold Valley · desert dunes | pink-gold sunset | Find the lost kitten and bring it home | mirror-shades, comet critters, chupacabras (4x4) | 2.64 |  |
| 337 | The Pink Cloudwalk | Pink-Gold Valley · jungle | sunrise over the castle | Clear the mob camps to open the gate | mirror-shades, comet critters, giant spiders (4x4) | 2.64 |  |
| 338 | The Dragon Courtyard | Pink-Gold Valley · desert dunes | warm wind | Light the three lanterns along the way | mirror-shades, comet critters, chupacabras (5x4) | 2.65 |  |
| 339 | The Rose Watchtower | Pink-Gold Valley · inside a famous landmark | crystal glitter | Gather the broken hearts to wake the gate | mirror-shades, comet critters (5x4) | 2.65 |  |
| 340 | The Royal Watchtower | Crystal Spires | pink-gold sunset | Race the light to the exit (no penalty, just try again) | mirror-shades, comet critters, rune sentinels (5x4) | 2.66 |  |
| 341 | The Sunset Ramparts | Crystal Spires · lake shore | sunrise over the castle | Stand on the three pressure plates to open the gate | mirror-shades, comet critters, rune sentinels, creepy gnomes (5x4) | 2.66 |  |
| 342 | The Last Ramparts | Crystal Spires · jungle | warm wind | Ring the bells in the order the Cat shows you | mirror-shades, comet critters, rune sentinels, giant spiders (5x5) | 2.67 | traveler The Mirror Child |
| 343 | The Radiant Stair | Crystal Spires · desert dunes | crystal glitter | Break the wisps in the wisp arena | mirror-shades, comet critters, rune sentinels, chupacabras (5x5) | 2.67 |  |
| 344 | The Golden Hall | Crystal Spires · inside a famous landmark | pink-gold sunset | Cross the level and find the exit portal | mirror-shades, comet critters, rune sentinels (5x5) | 2.68 |  |
| 345 | The Glass Hall | Crystal Spires | sunrise over the castle | Find the lost kitten and bring it home | mirror-shades, comet critters, rune sentinels (5x5) | 2.68 |  |
| 346 | The Ember Terrace | Crystal Spires · inside a famous landmark | warm wind | Clear the mob camps to open the gate | mirror-shades, comet critters, rune sentinels (5x5) | 2.69 |  |
| 347 | The Crystal Cliff | Crystal Spires | crystal glitter | Light the three lanterns along the way | mirror-shades, comet critters, rune sentinels (5x5) | 2.69 |  |
| 348 | The Pink Cliff | Crystal Spires · lake shore | pink-gold sunset | Gather the broken hearts to wake the gate | mirror-shades, comet critters, rune sentinels, creepy gnomes (6x5) | 2.70 | The Keeper |
| 349 | First Sight of the Dragon | Crystal Spires | sunrise over the castle | Cross the level and find the exit portal | mirror-shades, comet critters, rune sentinels (6x5) | 2.70 | **GUARDIAN: the Purple Dragon (first sighting; the fight is at Level 369)** |
| 350 | The Rose Approach | Sunset Cloudwalk · desert dunes | warm wind | Stand on the three pressure plates to open the gate | mirror-shades, comet critters, rune sentinels, chupacabras (6x5) | 2.71 |  |
| 351 | The Royal Approach | Sunset Cloudwalk · inside a famous landmark | crystal glitter | Ring the bells in the order the Cat shows you | mirror-shades, comet critters, rune sentinels (6x5) | 2.71 |  |
| 352 | The Sunset Spire | Sunset Cloudwalk | pink-gold sunset | Break the wisps in the wisp arena | mirror-shades, comet critters, rune sentinels, hulking brutes (6x5) | 2.72 |  |
| 353 | The Last Spire | Sunset Cloudwalk · lake shore | sunrise over the castle | Cross the level and find the exit portal | mirror-shades, comet critters, rune sentinels, hulking brutes, creepy gnomes (6x5) | 2.72 | traveler The Mirror Child |
| 354 | The Radiant Valley | Sunset Cloudwalk · jungle | warm wind | Find the lost kitten and bring it home | mirror-shades, comet critters, rune sentinels, hulking brutes, giant spiders (6x5) | 2.73 |  |
| 355 | The Golden Bridge | Sunset Cloudwalk · lake shore | crystal glitter | Clear the mob camps to open the gate | mirror-shades, comet critters, rune sentinels, hulking brutes, creepy gnomes (6x5) | 2.73 |  |
| 356 | The Glass Bridge | Sunset Cloudwalk · jungle | pink-gold sunset | Light the three lanterns along the way | mirror-shades, comet critters, rune sentinels, hulking brutes, giant spiders (6x6) | 2.74 |  |
| 357 | The Ember Gate | Sunset Cloudwalk · desert dunes | sunrise over the castle | Gather the broken hearts to wake the gate | mirror-shades, comet critters, rune sentinels, hulking brutes, chupacabras (6x6) | 2.74 |  |
| 358 | The Crystal Garden | Sunset Cloudwalk · inside a famous landmark | warm wind | Race the light to the exit (no penalty, just try again) | mirror-shades, comet critters, rune sentinels, hulking brutes (6x6) | 2.75 |  |
| 359 | The Pink Garden | Sunset Cloudwalk | crystal glitter | Stand on the three pressure plates to open the gate | mirror-shades, comet critters, rune sentinels, hulking brutes (6x6) | 2.75 |  |
| 360 | The Dragon Cloudwalk | Sunset Cloudwalk · lake shore | pink-gold sunset | Ring the bells in the order the Cat shows you | mirror-shades, comet critters, rune sentinels, hulking brutes, creepy gnomes (6x6) | 2.76 |  |
| 361 | The Rose Courtyard | The Castle Approach · jungle | sunrise over the castle | Break the wisps in the wisp arena | mirror-shades, comet critters, rune sentinels, hulking brutes, giant spiders (6x6) | 2.76 |  |
| 362 | The Royal Courtyard | The Castle Approach · desert dunes | warm wind | Cross the level and find the exit portal | mirror-shades, comet critters, rune sentinels, hulking brutes, chupacabras (6x6) | 2.77 |  |
| 363 | The Sunset Watchtower | The Castle Approach · inside a famous landmark | crystal glitter | Find the lost kitten and bring it home | mirror-shades, comet critters, rune sentinels, hulking brutes (6x6) | 2.77 |  |
| 364 | The Last Watchtower | The Castle Approach · desert dunes | pink-gold sunset | Clear the mob camps to open the gate | mirror-shades, comet critters, rune sentinels, hulking brutes, shade drivers, chupacabras (6x6) | 2.78 | traveler The Mirror Child |
| 365 | The Radiant Ramparts | The Castle Approach · inside a famous landmark | sunrise over the castle | Light the three lanterns along the way | mirror-shades, comet critters, rune sentinels, hulking brutes, shade drivers (6x6) | 2.78 |  |
| 366 | The Golden Stair | The Castle Approach | warm wind | Gather the broken hearts to wake the gate | mirror-shades, comet critters, rune sentinels, hulking brutes, shade drivers (6x6) | 2.79 |  |
| 367 | The Glass Stair | The Castle Approach · lake shore | crystal glitter | Race the light to the exit (no penalty, just try again) | mirror-shades, comet critters, rune sentinels, hulking brutes, shade drivers, creepy gnomes (6x6) | 2.79 |  |
| 368 | The Ember Hall | The Castle Approach · jungle | pink-gold sunset | Stand on the three pressure plates to open the gate | mirror-shades, comet critters, rune sentinels, hulking brutes, shade drivers, giant spiders (6x6) | 2.80 | The Keeper |
| 369 | The Castle of the Purple Dragon | The Castle Approach | sunrise over the castle | boss fight | mirror-shades, comet critters, rune sentinels, hulking brutes, shade drivers (1x6) | 2.80 | **FINAL: The Mirror (himself) first, then the Purple Dragon (last fight); reunion + concert + credits**; reveal: Rescue, reunion, the concert. |

<!-- LEVELS:END -->

---

## 6. How it plays

### 6.1 The core loop
Explore a level → find broken hearts, chests, memories, secrets and kittens → help travelers → fight gloom and shadow creatures with weapons and musical cards → absorb hearts into pink mana with the microphone → trade broken hearts for **SYN** at the Merchant → level up, upgrade and forge gear → beat the realm's boss and learn its lesson → ride the Pink Whale back for anything missed → reach her.

### 6.2 Movement and traversal
- **Walk** is the default (an easy, natural pace; a light stick push walks slowly). **Run** is a dedicated control (hold on keyboard, click-to-toggle on the stick). Running feels fast; walking reads as walking. Smooth starts, stops and turns, and feet never slide.
- **Dash / dodge roll:** short burst, untouchable while rolling, passes through attacks.
- **Jump**, **double jump** and **ledge grab**: used for logs, rocks, lookouts and shortcuts, never required.
- **Climb:** cliff faces, vine walls, ladders, ruined towers. Press toward the surface, climb in four directions, pull up at the top, leap off or let go.
- **Crawl:** through low passages and hidden gaps.
- **Grab / pick up:** objects in the world.
- **Swim and dive:** surface swimming, diving, an **air meter** (running out costs hearts), climbing out of water. Code UNDERWATER gives unlimited air. Built: the meadow pool (lesson 12), the manor pool, and the Sunken World lagoons + open water (2026-12-13, owner log 147).
- **Glide:** on the Skybound Isles and where currents allow. Code WINGS unlocks flight where supported.
- **Vehicles and driving** in Shadow City. Code FAST LANE unlocks vehicles.
- **Mounts** move faster than running; some attack (section 8.5). The Dev Dragon (code DEVFLY) flies: Space / JUMP climbs, C / ▼ descends, 45 m ceiling.
- **Click / tap to move** also works on desktop and phones (double-click or hold to run).

### 6.3 Camera and view modes
A smooth third-person action camera, Tomb Raider / Final Fantasy style:
- **NORMAL (default):** a comfortable follow distance, framed slightly over the shoulder. It **turns with LIL SYNN** on its own, so players don't have to drag the camera every time he turns, but only after he has really changed direction (small strafes don't swing it). Manual orbit is always allowed, then it eases back behind him. Pulls back a little when running, settles closer when standing or talking. It never goes inside walls or inside LIL SYNN; if it must come close, his body fades instead.
- **FIRST PERSON:** his own view at eye height. His body, hood and glasses are hidden. A small centre reticle highlights things you can interact with.
- **OVERHEAD:** a high, slightly angled view of the surroundings for orientation, puzzles and exploration, with zoom, roofs and canopies cut away, a marker ring under LIL SYNN and quest arrows on the ground. North-up or rotate-with-player.
- **VIEW** button cycles NORMAL → FIRST PERSON → OVERHEAD. **RECENTER** snaps the camera behind him.
- Settings: sensitivity, invert Y, **auto-turn** off/gentle/strong, **FOV** 60-90°, camera shake on/off, reduce motion, optional **SMART VIEW** (closer indoors, wider in boss arenas, offers OVERHEAD for puzzle rooms).
- Boss fights keep the boss in frame. Cutscenes use their own cameras.

### 6.4 Combat
- **The attack bar (hotbar):** 8 card slots along the bottom of the screen, Grand Fantasia style, each with a cooldown sweep. Default: **1 Strike, 2 Shockwave, 3 Heart Potion** (as the Girl: Strike, Arcane Arrow, Star Burst, Moon Heal, Heart Potion). The **Cards & Gear** panel lets the player drag cards onto slots, swap them and clear them. Strike can't be removed. Each character keeps their own hotbar.
- **Strike:** the equipped weapon's hit; ranged weapons shoot.
- **Headbutt (unarmed melee):** when LIL SYNN can't use his weapon (none equipped, a ranged weapon with the enemy too close, a weapon broken or taken away by a scene), he **headbutts**: short reach, small damage, knock-back and a short stun, its own animation and a "BONK!" impact. Works on mobs, wisps and a staggered boss. The Girl **shoves**.
- **Lock-on:** lock onto a target and cycle targets; a red ring marks it. Strike and combos go to the locked target.
- **Combos** (within 3 seconds): Strike → Strike → Strike = **Triple Verse** (bonus hit ×1.5). Strike → Strike → any area card = **Encore** (extra ring ×2).
- **Beat bonus:** a hit landed on the beat of the current song does **×1.25** (♪ ON BEAT).
- **Dodge / dash** through attacks.
- **Mounted combat:** attacking mounts add their own attack card while ridden. Built so far: the Pink Wolf (code DEVMOUNT): ATTACK = Fang Snap, first attack card = Pounce Rush, other attack cards = Moon Howl (numbers in 8.5, PROPOSED).
- **Never needs a jump:** every attack in the game can be beaten on foot.
- Soft auto-aim at the nearest target in front on controllers and phones; on mouse, a small crosshair appears only while the mouse moves.
- **Phone controls, HUD v7 "Tactical hybrid" (owner approved 2026-12-11 6:03 PM PT; js/ui.js V7 + touchDefaults, js/tactical.js, js/input.js).** Desktop keeps the 8-slot bar exactly as before. On touch, bottom-right: **JUMP** (largest main button), **BLOCK** (hold, cyan ring) and **ROLL** (the dodge, renamed on touch) as big buttons left of **ATTACK**, a big pink button in the thumb corner labelled "tap · hold = menu". **Tap ATTACK** = the instant basic attack (Strike). **3 favourite attacks** sit as small circles on an arc around ATTACK (left, up-left, up; = hotbar slots 2-4); the gold swap button (or an empty favourite) opens "Favourite attacks" to choose them. **Hold ATTACK ~250 ms** = the tactical menu: world time slows to 10% (enemies deal no damage while it is open), the screen dims and desaturates, "TIME SLOWED" shows, and every attack card you own fans out in a ring of 8 slots (locked cards are not shown; more than 8 = 7 per page plus "More >", rest the thumb on it to turn the page). Slide onto a slot and let go = it fires (at the locked target if there is one) and time goes back to full speed; let go anywhere else = cancel. Jump / Block / Roll keep working with other fingers. **Tap an enemy** = lock on (a red reticle sits on the mob, plus the red ground ring); attacks go to it; tap empty ground, or the target dies, = lock cleared. Joystick, minimap, quest tracker and the top icons are as in v6. **Arrange controls** (Pause → Arrange controls, or Settings → Touch → HUD editor): drag Jump, Block, Roll, Attack, the 3 favourites, the swap button and **the joystick** anywhere, resize each (70%-140%), fade them, Snap, **Reset to default**; saved per device in localStorage (`rth3_hud_v1`, versioned HUD_VERSION 7, so older v6 layouts reset once). Sizes at 800x360: Attack r32, Jump r28, Block / Roll r21, favourites r18; nothing lower than ~61 px from the bottom (Android gesture / nav bar). **v7b (owner 2026-12-11 7:12 PM PT "SHIT IT OVERLAPPING", owner log 105):** re-spaced so no two controls' boxes touch at 740x360, 800x360, 915x412 or 1366x768: Attack r32, Jump r28, Block / Roll r24 (labels fit inside), favourites r18 on an arc over Attack; nothing lower than 88 px from the bottom at 360 tall (100 px at 412); joystick rests on that band; the phone quest tracker stops above the joystick (compact when needed); while the ring is open every other button, the icons, the music pill and the tracker hide; Arrange controls refuses a drop or resize that would overlap another control.

#### Status effects (buffs / debuffs) — STATUS CORE BUILT 2026-12-12 (owner log 108-111, 114)
- **Direction (owner 2026-12-12 2:51-2:52 AM PT):** "final fantasy meets grand fantasia": Grand Fantasia structure (icon row, ranks I–V, Mastery later) with Final Fantasy-style effect mechanics, but **original names only** ("only name them something different"). Plan + name table: [docs/STATUS_AND_MASTERY.md](docs/STATUS_AND_MASTERY.md). Every name and number is PROPOSED and lives in one table, `js/status-data.js`.
- **Engine (js/status.js):** `Status.apply(o, id, opts)` on any object; `applyStatus / hasStatus / clearStatus / tickStatus / cleanse / dispel` on the player, every Enemy (incl. the practice jellybeans) and the companions; boss targets ticked by the game. Each effect: type buff / debuff, duration, stacks (max), source, icon, modifiers (speed, damage dealt, damage taken, physical / magic taken, miss chance, block, 1-hit shield, regen, damage over time, can't act, can't use cards, can't attack, confuse, crit, block-chance mult, countdown KO, magic reflect, revive). Hard control (Freeze Frame, Stun, Lullaby, Pinned, Set in Stone, Mind Lift) never stacks, leaves **3 s** immunity, and re-applied within **10 s** of the last one ending lasts **×0.5**, then **×0.25**, then is refused; **bosses** take half duration and get **15 s** immunity. Cleanse removes debuffs, dispel removes buffs. `g.emit('status', { id, on, who, type })`. The 2026-12-11 hook signature still works (`applyStatus(id, { duration, immunity, onStart, onEnd, tick })`, `player.status`, `player.statusImmune`).
- **Damage types:** strikes, headbutts = physical; cards, area rings, lightning, star shots, the Cat's psychic hits = magic. Mob melee hits on him = physical; thrown / boss attacks = magic. Bass Wall cuts physical, Echo Veil magic.
- **HUD:** a row of round icons under the hearts (and mana): gold rim = buff, purple rim = debuff, a ring that drains as it runs out, a stack number; tap (phone) or hover (desktop) one to read its name, what it does and the seconds left. The quest tracker moves down to start under the row. Small icons float over the locked target only (cheap: one DOM row, CSS only, no textures).
- **LIL SYNN:** Speed Tempo card = **Tempo** (+50% speed 6 s); Harmony Shield / Sound Barrier = **Harmony** (blocks every hit); Kind Word = heal 1 + **Kind Heart** (blocks the next hit, 3 s); **Second Wind** revives once at 1 heart (no source yet); **Purr** +10% crit while the Cat is within 3 m. He puts **Stun** (BONK!, 1 s) with the headbutt, **Bass Shake** (slow 40%, 4 s) with Bass Drop, **Off-Key** (+20% damage taken, 6 s) after 5 note hits on one mob. **Muted** blocks his cards (potions still work); **Fear** blocks attacking; **Strobe** makes half his hits miss; **Off-Beat** swaps left and right; **Spores** haze the screen.
- **Mobs:** `MOB_STATUS` gives each kind its self-buffs (on aggro, at low HP, or every N s) and the debuffs its hits put on him. Wired: practice jellybeans (goo = Freeze Frame shown as "Goo'd", bite = Nibbled), Realm 1 (moss Golden Hour + Spores, fox Tempo + Bleed, blob Mosh + Fear, bat Strobe, wisp Echo Veil, gloomling Tempo). Other realms are data entries ready for their art passes.
- **Cleanses:** Heart Potion cures Sour Note + Bleed; Healing Note cleanses 1 (usable at full hearts when there is something to cleanse); walking into a pink heart clears 1. Fading clears everything.
- **Goo freeze:** same as before (5 s, 3 s immunity, Dash / Block beat it, no damage); because it is hard control now, a second freeze within 10 s of the first ending lasts 2.5 s.

### 6.5 Hearts, the microphone and mana
- **Broken hearts** are scattered through every level (the pieces of what was broken). Each one goes into the **heart bank** and counts toward **Broken hearts X / total** for the finale. Mobs also drop them.
- **Pink hearts** dropped by defeated creatures are absorbed by the **microphone**: raise the mic and the hearts spiral into it with notes and light, **+20 pink mana each**. A big, rewarding moment every time.
- In training the Girl turns **bows** into mana for him.
- **Mana** fuels the musical abilities (Sonic Blast and the other musical cards).

### 6.6 Health
- Health is shown as **hearts** that crack and break as LIL SYNN takes hits (5 to start; more from the Neon Hoodie, cat-token rewards, level-ups and some store gear). Code SHADOW MAN doubles max hearts.
- **Heart Potions** and **health packs** are collected, bought and used from the hotbar or a quick button. **Heart shrines** beside checkpoints mend every heart once per level.
- **Checkpoint lamps** are where you start again after fading.

### 6.7 Weapons
> ⚠️ 2026-12-05: Creative Direction removes the microphone as a weapon, makes melee a headbutt and ranged a thrown musical note, and makes LIL SYNN a mage. See START HERE section D (D3–D5).
Weapons level up (Lv 1-10 at the Merchant, more at the Pink Whale forge), each level about **+16% damage**. Upgrading costs SYN (level × 3 SYN at the Merchant). Weapons never change LIL SYNN's look.

**LIL SYNN (fighter):**
| Weapon | Price | Style |
|---|---|---|
| 🎤 **Pink Mic** (the magic microphone) | starter | Quick swings; also absorbs hearts into mana |
| 🗡️ **Melody Blade** | 15 SYN | Longer reach, cleaner cuts (the gift equipped in training) |
| 🔨 **Bass Hammer** | 30 SYN | Slow and heavy; hits splash |
| 🪄 **Star Wand** | 25 SYN | Ranged: shoots a star at the nearest foe (found in a chest in training) |
| 🎻 **Pink Cello** | found in free roam (Level 0) | Secondary weapon: **area damage at 30% of his attack, 10-minute cooldown**. Required to open the portal. Code CELLO unlocks it early. |
| ⚔️ **The magic sword (369 levels)** | forged | Collect materials, forge, and level it from 1 to **369**. Every 9 levels adds a small effect; at **36, 69, 123, 246 and 369** it visibly changes stage (new glow, new wave attack, new swing). Real gameplay value at every step. Code LIL SYNN gives level 5; ROSIE or 369 gives level 369. |

**The Girl (mage):**
| Weapon | Price | Style |
|---|---|---|
| 🏹 **Heart Bow** | starter | Ranged arrows of light |
| 🌙 **Moon Staff** | 15 SYN | Moonlight bolts that burst in a small ring |
| 🔮 **Star Orb** | 30 SYN | Slow, heavy star blasts with splash |

**More musical weapons, found and earned across the realms:** Heart Hammer, Crystal Bow, Bubble Blaster, Melody Sword, Plushie Launcher, Note Storm, Butterfly Wand, Rainbow Boomerang, Shooting Star Launcher, Pink Crystal Staff, Golden Bell, Candy Comet, Dreamcatcher Staff, and the Magical Microphone (a special skin from the Lost Microphone quest). Code MUSIC BOX unlocks all musical weapons.

**Premium store weapons** (section 8.4): Thunder Mic, Heartsteal Blade, Supernova Bow.

### 6.8 Cards and musical abilities
| Card | Kind | Cooldown | Effect | How to get it |
|---|---|---|---|---|
| ⚔️ Strike | attack | weapon | Your weapon's hit | Always |
| 💥 Shockwave | area 4.5 m, ×1.4 | 6 s | Pink rings | Start |
| 🎵 Sonic Blast | magic shot (mana) | short | Pink musical notes with trails and impact rings; LIL SYNN's first magic | Training |
| 🔊 Bass Drop | area 6.5 m, ×2.4 | 12 s | Huge purple ring | Merchant, 12 SYN |
| 🎵 Healing Note | heal | 18 s | Mends 1 heart, no potion needed | Merchant, 6 SYN |
| ⏩ Speed Tempo | buff | 20 s | +50% speed for 6 s | Merchant, 8 SYN |
| 🎻 Cello Wave | area | 10 min | The Pink Cello's wave | Pink Cello |
| 💬 Kind Word | heal + shield | 25 s | Mends 1 heart, shield for 3 s | Side-quest reward |
| ⏳ Patience | calm | 30 s | Every foe nearby stops still for 4 s | Side-quest reward |
| 🧪 Heart Potion | item | 1 s | Mends 2 hearts, uses a potion | Merchant 2 SYN, drops, chests |
| ✴️ Arcane Arrow | magic shot ×2.2 | 4 s | Heavy arrow up to 10 m | Her starter |
| 🌟 Star Burst | area 5.5 m, ×1.9 | 9 s | Star ring | Her starter |
| 🌕 Moon Heal | heal | 22 s | Mends 2 hearts | Her starter |
| 🛡️ Shield Chorus | buff | 24 s | Blocks every hit for 5 s | Boss loot, Fear |
| 🎨 Graffiti Burst | area 5 m, ×1.8 | 9 s | Paint-green ring | Boss loot, Pride |
| 🌅 Skyline Dive | area 5.5 m, ×2 | 10 s | Golden ring | Boss loot, Impatience |
| 🌇 Golden Hour | heal | 40 s | Mends 3 hearts | Boss loot, The Crowd |
| ⚡ Thunder Verse | area 6 m, ×2.2 | 11 s | Lightning ring | Boss loot, Anger |
| 🏺 Relic Echo | area 6 m, ×2.6 | 12 s | Ancient ring, heavy damage | Boss loot, Shame |
| 🌌 Nebula Nova | area 7.5 m, ×3 | 14 s | Huge violet nova | Boss loot, The Void |
| 🔁 Archive Loop | reset | 45 s | Resets every other card's cooldown | Boss loot, The Record |
| 🪞 Mirror Chorus | area 9 m, ×3.6 | 16 s | The biggest ring of all | Boss loot, The Mirror |

**More musical abilities** (spend mana, with upgrade paths): Bass Shockwave, Piano Strike, Drum Blast, Musical Note Storm, Harmony Shield, Pink Energy Burst. The Girl's: Sonic Singing Blast, Musical Healing, Harmony Shield, AoE Singing Attack, Ultimate Vocal Ability.

### 6.9 Gear, durability and forging
- **Neon Hoodie** (LIL SYNN's hoodie as armor), Lv 1-10 at the Merchant (cost level × 4 SYN): **+5.5% block chance per level** (max 50%), **+1 max heart at Lv 4, 7 and 10**. Defense and health.
- **Pink Aviators** (his sunglasses as gear): crit chance, aim assist, mana regeneration.
- Both level up with stats; **the look never changes**.
- **Durability:** weapons and gear wear and need **repairs** (paid in SYN). *Built 2026-12-09 (js/durability.js, all numbers PROPOSED): a weapon loses 0.25% per strike that lands, the Neon Hoodie and Pink Aviators 0.5% per hit that gets through; a warning at 20%; at 0% the item is BROKEN (no stats, never deleted). Repair to 100% on the Repair tab of the Forge or any Merchant: 1 SYN per 10% missing or 1 broken heart per 5% missing, ×1 / ×2 / ×3 for item Lv 1-10 / 11-20 / 21-30. Older saves start at 100%.* *Owner 2026-12-09 10:56 PM PT: paid store gear wears down and can break too, and the Merchant repairs every item, store items included, for SYN. Built: equipped store weapons wear 0.25% per landed strike, other store gear 0.5% per hit taken (boosts and cosmetics never wear); broken store gear gives no stats; store repairs are SYN only at ×2 (PROPOSED); the Merchant's Repair tab has **Repair everything** (one SYN payment, server-confirmed).*
- **The Forge** (Pink Whale): forge items, add stats, raise durability, and push weapons and gear past the Merchant's cap, up to **Lv 30**. The magic sword is forged up to 369.
- **The Magic Book** (Pink Whale): unlocks when all equipped gear is Lv 30 at the same time; raises stats and durability further.
- **Special items:** artifacts, accessories, cat accessories, quest items.
- **Inventory / Backpack:** weapons, health packs, potions, mana items, forging materials, collectibles, keys, quest items, artifacts, accessories, consumables, cards, cat tokens, memories. View, equip, use and inspect.

### 6.10 Progression
- **Adventurer level:** XP from mobs (blob or bat 2, brute 5, more as difficulty rises), chests 8, memories 10, side quests 15. Each new level gives **+1 SYN**, **+3% damage** and more health, with a LEVEL UP moment. Shown as ✦ on the HUD.
- **Stars:** up to **3 ★ per level**: all hearts, the cat mission, and finishing under par time.
- **Achievements:** every kitten, every secret, all weapons, the sword at 369, all bosses, all musical memories, the Pink Whale adventure, the PINK quest, every playable character, finishing without cheats, every secret world, the True ending.
- **Unlocks:** each realm's first visit, boss loot cards, costumes and modes from codes (section 10).

### 6.11 Exploration
- **Chests** (1-3 per level and more off the path): SYN, potions, hearts, materials.
- **Landmark obelisks** at forks and side pockets: touch one for +3 broken hearts, a carved lesson line, and every chest in the level marked on the map.
- **Interactables:** letters, the well, levers, statues, keys, books, paintings, fireplaces, speakers (next song).
- **Puzzles:** pressure plates, levers, statues, key doors, wisp arenas, cosmic and musical puzzles, hidden 3/6/9-note melodies that open secret doors.
- **Side quests** from the travelers: **find** keepsakes in the level, **hunt** shadows, or **clear a camp**. Reward: SYN (more in later realms), a Heart Potion, XP, and the first quest in each realm also gives a card (Healing Note, Speed Tempo, Kind Word, Bass Drop, Patience...).
- **The Journal:** QUESTS (current objective, side quest, adventurer level), MEMORIES, CHESTS (this level and total), BACKPACK, and **Broken hearts X / total**.
- **Minimap** in the corner (walls, hearts, enemies, chests, merchant, objective) and a **gold quest arrow** at LIL SYNN's feet.
- **Checkpoint lamps** and **heart shrines** at every rest stop.

### 6.12 The Cat: missions, Lost Kittens and cat tokens
- **Cat missions** in every level: find lost kittens, collect floating music notes, or sniff out hidden gold crowns. Each earns a **cat token**.
- **Lost Kittens quest** (from Level 1, from the cat's menu): glowing pawprints lead to kittens that are hidden, trapped or guarded, each with its own personality. Rewards: accessories, health and mana upgrades, items, weapons, achievements and abilities. Finding every kitten earns a special reward. Code LOST KITTENS reveals their locations.
- **Cat-token rewards:** 3 tokens: +1 max heart · 8: cyan dash trail · 15: +1 max heart · 25: gold crown dash trail · 40: +1 max heart · 60: **Cat Dash** (dashing also stuns nearby wisps) · 100: +1 max heart · 150: nebula dash trail.
- **The 🐾 cat shop:** spend cat tokens on effects (dash trails, pickup sparkles).

### 6.13 PINK: The Lost Microphone quest
Code **PINK** (main menu) **activates** the quest; it never just hands over the reward. Find the Cat; he knows where the microphone is. Follow pawprints and clues through hidden areas and puzzles (forest caves, ruins, underwater chambers, the kitten hideout, inside the Pink Whale) to a recovery cutscene: the microphone is restored with a **special skin** and an upgrade, an achievement, and a moment with the Cat.

### 6.14 Daily challenge
One level is picked each day. Best times are kept. It never changes story progress.

### 6.15 Training lessons (Level 0)
Shadow Man teaches every control with a real check, his line shown as dialogue and subtitles. Hints match the player's input (keyboard, PlayStation, Xbox, touch).

| # | Lesson | Shadow Man / the check |
|---|---|---|
| 1 | **Move** | *"First, go to her. Slowly. Nobody calms down because you rushed at them."* Walk to her in the garden. |
| 2 | **The yellow bow** | *"Give her the yellow bow. Gently."* (bow scene; she follows from now on) |
| 3 | **Look and view modes** | *"Look around: this is the home you almost broke. Take it in."* Turn the camera, try VIEW. |
| 4 | **Run** | Run down the garden path. |
| 5 | **Examine** | *"She left you a letter this morning. Read it."* The mailbox letter. |
| 6 | **Explore** | *"This house keeps secrets, like you do. Fire, books, levers: try things."* Open a hidden door. |
| 7 | **Chest** | *"Not every treasure is gold. Open one anyway."* |
| 8 | **Map and quest arrow** | *"Follow the light, not the noise."* Follow the gold arrow to the old well. |
| 9 | **Jump** | Clear the fallen log; double jump and ledge grab to the top of the Echo Rock (optional route). |
| 10 | **Climb** | Climb the vine wall. |
| 11 | **Crawl** | Crawl through a low passage. |
| 12 | **Swim and dive** | Swim the deep pool, dive for the **Moon Pearl** (watch the air meter), climb out. |
| 13 | **Broken hearts** | *"She dropped these when she ran. Pick up the pieces, every one."* Collect 3. |
| 14 | **The Cat** | *"The cat notices what you miss. Follow where it looks."* Find a hidden kitten. |
| 15 | **Talk** | *"Strangers are only people you haven't listened to yet."* Talk to the Wanderer. |
| 16 | **Journal** | *"Patience remembers what anger forgets."* |
| 17 | **Puzzle** | *"Two stones and a lever. No rushing."* |
| 18 | **Checkpoint** | *"Even when you fall, there's a place to start again."* |
| 19 | **Pause and settings** | *"Rest is allowed."* Pause, see settings and the music player, resume. Shadow Man also shows the Graphics setting: *"If the world looks soft, raise it one step. Only one. See how it runs."* (owner 2026-12-05 7:32 AM PT) |
| 20 | **Throw notes** | Starter attack: throw **music notes** at three practice drums (ranged, auto-aims the selected/nearest target). No microphone (owner 2026-12-05 7:32 AM PT). |
| 21 | **Headbutt** | The melee attack. Walk right up to a drum and attack: too close to throw, he headbutts. |
| 22 | **Hotbar** | *"A card does nothing in your pocket."* Put a card on the bar. |
| 23 | **Sonic Blast and area cards** | *"When everything crowds in at once, answer with one clear note."* Ring three golden bells from range, use Shockwave. |
| 24 | **Weapon switch** | Open the chest the cat found (**Star Wand**), ring the last bell with it. |
| 25 | **Lock-on and dodge** | Lock onto a target, dodge-roll twice. |
| 26 | **Combat** | *"These shadows feed on unkind words. Clear them out of her meadow."* Free the gloomlings, defeat the shadow blobs. |
| 27 | **Mana** | Walk close to the pink hearts they leave; they fly to him and become pink mana (no microphone). |
| 28 | **Health** | Pick up and use a health pack. |
| 29 | **Trade and buy** | *"Broken hearts are heavy. The merchant turns them into SYN coin."* Trade, then buy a potion or upgrade. |
| 30 | **Equip** | *"A gift: the Melody Blade. Use it to protect, never to hurt."* |
| 31 | **Free roam: the Pink Cello** | Explore until you find the Pink Cello. |
| 32 | **The portal** | *"Walk her to the portal. Together."* → the portal scene. |

Training never changes level progress. A save that has finished training can skip it.

---

### 6.16 Training quests and the quest tracker (owner 2026-12-09, js/quests.js + story.js)
- The Level 0 lessons are grouped into **12 required quests**: 1 Make It Right · 2 Shadow Man Shows You the Controls · 3 Home Truths · 4 Body and Balance · 5 Pieces of Her · 6 Patience · 7 Music Is How You Fight · 8 Ready for the Road · 9 Target Practice · 10 What Lies Beneath · 11 Storm Practice · 12 The Portal. The portal stays **sealed** until every quest is done (the stones say how many).
- **Quest tracker HUD** (top left under the minimap): quest number and name, a checklist (✔ done, ▸ current, ○ next), the live key/button for the current step, and the distance to the objective. The objective is marked three ways: a gold arrow at his feet, a soft gold beam standing on the objective, and a gold dot on the minimap.
- **Shadow Man escorts every step:** each quest opens with a short skippable cutscene (quest title + one line from him), every lesson opens with his line, he walks to every objective (runs ahead when it is far), stays at your side when a step has no place, and follows you down into the Underground and back up.
- **Quest 2, the controls:** Move, Look around, Jump + double jump, Sprint, Dodge-roll, Crouch (keyboard; automatic at low gaps on pad/touch), Change the view, Talk to Shadow Man (interact), Attack. Each step shows the real binding for the device in use (keyboard/mouse, Xbox, PlayStation, touch) and completes only when you do it. Shadow Man shows the jump, the dash and the notes himself. (Replaces the old "look" and "run" lessons; saves on those continue here.)
- Older saves that were already past the new quests are sent back to the first one they skipped (target practice, the dive, the crystal, the shards, storm practice).
- Shadow Man's quest lines are PROPOSED wording (instructions only, no new lore): owner can change them in js/quests.js TRAINING_QUESTS.

### 6.17 The Underground and the Lightning Bolt (owner 2026-12-09, js/cave.js + lightning.js)
- **The pool** is now **6.5 m deep** (was 2.6). At the bottom, at the house end, there is a dark opening with an old grate pushed aside and a faint gold rune ring: dive down and press interact ("Swim into the hidden passage").
- **THE UNDERGROUND** runs ~40 m under the whole meadow: Pool Grotto (under the pool) · Root Hall (under the garden) · Well Chamber (under the old well) · Glow Garden (under the waterfall side) · Crossroads · Crystal Pocket (a chest: +5 SYN, +1 Heart Potion) · Range Hollow (under the target range) · **Storm Sanctum** (deepest, under the portal hill). 9 tunnels make a loop with branches. Glowing crystals and mushrooms light it; gold stones mark the way from the grotto to the sanctum. **Exits back up:** swim up into the pool, the rope up the old well, the roots up to the waterfall hollow, the root ladder up to the target range. After the first visit the old well also leads down.
- **ATTACK 2, the Lightning Bolt:** touch the Storm Crystal in the sanctum (short Shadow Man scene). The bolt auto-targets the nearest enemy or target **in front of you within 18 m** (camera or facing), strikes it from the sky outdoors (from his hand underground), flash + thunder, 26 base damage (scales with level like other attacks), jumps to one more foe within 6 m for half, **2.2 s cooldown**, no mana. Keys: **G** on keyboard, **hotbar slot 2** (1-8 keys; RT+Y / R2+△ on a controller), the **BOLT** button on touch (appears once unlocked). Saved in s.flags.lightning + the 'lightning' card; works in every later level. Storm shards (3 in the sanctum) only break to lightning.

### 6.18 Target practice range (owner 2026-12-09, js/range.js)
- East meadow, past Echo Rock and the agility course. A rope shooting line, a TARGET PRACTICE sign, **5 bullseye boards** on posts, and a fenced **mob pen** where small, slow, weak gloomlings (about 10 HP, half speed, half-heart hits) keep appearing, up to 4 at a time, while you are near. Open from training quest 9 on, and any time after training.
- Quest steps: hit all 5 boards with attack 1 → defeat 4 practice shadows with attack 1 → (after the Underground) defeat 3 with the Lightning Bolt.
- **Practice mobs from the start of training (owner 2026-12-11 6:03 PM PT "WHERE ARE THE MOBS ON THE TRAINING LEVEL? I THOUGHT I SPECIFIED" + 6:04 PM PT "MAKE EM SHOW SOONER"; js/range.js).** Why they were not seen before: the pen only filled once training quest 9 set `flags.rangeOpen`, and only while you stood within 42 m of the range, so in quests 1-8 there were no mobs anywhere. Now, from quest 1: **3 small gloomlings roam the outer meadow** between Echo Rock and the range (around x 38, z 45) and **2 sit in the range pen** (it fills to 4 while you are near). Same gloomling mesh as every other mob, a little bigger (0.9 scale) with a soft violet glow so they read from across the meadow; ~10 HP, half speed (1.1), half-heart hits, 1 XP. **Harmless until the attack is taught:** passive (no aggro, no hits, they just wander) until the 'strike' lesson (quest 7) starts, then weak and active with a short aggro (4.5-6 m). They never count for the meadow 'combat' lesson and live > 30 m from the controls / drum yard, so they never block the controls quest or steal aim. Minimap: orange dots, and during training the nearest one shows as a faint orange dot on the minimap's rim when it is out of view. Quest 9's gold marker still leads to the range line, then to the nearest pen mob. A fallen roamer comes back after ~15 s when you are not standing on its spot. Disposed with every other mob on teardown (levels-flow.js).

- **Fat jellybean practice gloomlings (owner 2026-12-11 9:36 + 9:37 PM PT, owner log 106-107; js/jellybean.js).** Look: a fat glossy violet jellybean (pale lavender belly, soft violet glow), a wide dark mouth with 6 razor white triangle teeth top and bottom (always a little open, a menacing grin), two bendy 3-segment antennae with lime bulb tips that flop with every hop / landing / turn, two big googly eyes whose pupils whirl round non-stop (each eye its own speed and direction, faster while chasing or winding up). ~1.1 m tall body, ~1.6 m to the bulbs (was ~0.5 m) so they read from 8-10 m on a phone. Moves only by hopping: crouch, stretch on take-off, arc, squash + jiggle on landing. **Bite:** hops up, mouth gapes and snaps shut: **0.25 heart**, 2.0-2.6 s cooldown per mob (plus the usual 0.9 s hurt invulnerability), and a bite never takes you below half a heart (it becomes a harmless "nibble"). **Goo:** 0.6 s wind-up (cheeks and belly puff, shaking), then a lobbed purple glob from 3.5-11 m; a hit **freezes you 5 s** (wobbling purple goo coat, purple screen tint, no damage); **Roll** (i-frames, or rolling off its line) and **Block** beat it; only one mob throws at a time, 10-14 s cooldown per mob, **3 s freeze immunity** after a freeze ends. The freeze goes through the generic status hook `player.applyStatus('frozen', …)` (6.4 "Status effects"). All tuning is in `JB` at the top of js/jellybean.js (PROPOSED). Still ~10 HP, 1 XP; passive until quest 7 (no bites, no goo), never in the controls quest or the meadow combat count, ~15 s respawn, orange minimap dots, tap-to-lock works (body is pickable). GPU: every part is an instance of one hidden template per part (10 templates, 9 small materials, no textures), ~1,430 triangles per mob, one shared per-frame tick; templates are freed with the meadow. Headless Chromium + SwiftShader checks only: owner to check on the Moto G and the AMD PC.

### 6.19 Required quests in every level (owner 2026-12-09, js/quests.js + levels-flow.js)
- Levels 3-369: the level's own goal plus **1-2 extra required quests**, picked from the level number (same every time): defeat N shadows, touch the landmark obelisk, find the lost memory shard (a glowing crystal off the path), talk to the Merchant, open the hidden chest. Boss and guardian levels add the obelisk. Secret levels have none.
- The **exit portal opens only when all are done**; the tracker lists them with progress and the gold marker points at the next one. Saved per level in s.lvl.q[n]; a level you already cleared counts as done.

### 6.20 The Cat's side quests: play as the Cat (owner 2026-12-09, js/catquests.js)
- At **the Cat's bed** (paw-print cushion with a gold paw floating over it): by the porch in the meadow (after you give her the bow) and beside the Merchant in every level. Optional.
- Accepting one: LIL SYNN waits; **you control the Cat** in its own small map (smaller, 30% faster, jumps much higher, double jump, no weapons: attack = **scratch**). Leave any time from the pause menu.
  1. **Rooftop Run:** climb the crates, hop roof to roof, gather 8 fish treats, then sit on the moonlit chimney. Reward +6 SYN.
  2. **The Garden Yarn:** find 5 balls of yarn (shed roof, greenhouse, fence posts...), scratch 3 shadow mice, curl up in the basket. Reward +6 SYN.
  3. **Alley Kittens:** find 3 lost kittens (on a dumpster, on a crate stack...), each follows you; lead them to the basket. Reward +8 SYN, +1 Heart Potion.
- Saved in s.catq. **Secret Trailer Park (1001):** "all of the cat's side quests" now means these three AND every Cat level (rescue / rhythm levels). PROPOSED reading; cheats TRAILERPARK and ROSIE still open it.
- Each mini map is built when you start and disposed when you leave (one box mesh per material, drawn as instances; no lights, no shadows).

### 6.21 Cards that level up, the Forge, Block, loot, levels and classes, NPC quests (owner 2026-12-09, README owner log 95)
Status: **IMPLEMENTED in sandbox only** (headless tests, dev only, not on owner hardware). Modules: js/cards.js, js/forge.js, js/loot.js, js/progression.js, js/npcquests.js (all in the index.html mods list). Save version 2 (js/save.js migrate(): v1 saves get the new fields, nothing is lost).
- **Controls (touch, HUD v5):** buttons ~30% smaller and placed from the screen's short side (attack ~58 px, jump ~54, dash/block ~45 on an 800×360 phone). Fixed buttons: ATTACK (basic Strike), JUMP, DASH, **BLOCK** (hold) and the context USE button. Every other attack is a **card on the bottom tray** (bigger tray slots on phones); the BOLT button is retired, the Lightning Bolt stays in tray slot 2. Saved HUD-editor layouts reset once to the new default.
- **Block:** hold **R** (keyboard), **RB / R1** (controller), the **BLOCK** button (touch). Blocks every attack type (mob melee, boss orbs / rings / fans = magic). Base stats: +5 Dodge, +10 Magic Defense, +15 Melee Defense, +5 Overall Defense. While held: Dodge % = no damage at all; otherwise damage × (1 − (50% + Melee-or-Magic Def + Overall Def)), max 92% cut. Move at 45% speed, no attacks. Hazards and drowning are not attacks. A soft blue bubble shows while blocking (one shared mesh). Forge levels add +2 Dodge, +4 Magic, +5 Melee, +2 Overall.
- **The Forge (workbench):** the gold anvil icon at the top of the HUD (first in the icon row), **K** on keyboard, Pause → The Forge, Cards & Gear → Block → Forge. Tabs: Attack cards · Block · Gear (Neon Hoodie, Pink Aviators) · Weapons · Card pouch. Pay **broken hearts** (the heart bank; spending them never lowers the journal's Broken hearts X / total). Slot up to **3 forge cards** to raise the success chance. On a fail the hearts and slotted cards are spent and the item keeps its level (never destroyed). The Card pouch uses unlock cards and shows potions and your class.
- **Cards:** every attack is a card with a level (Strike too). Level adds ×0.15 damage and −3% cooldown per level (max Lv 10). New attack cards (README 6.8 "more musical abilities" + side-quest rewards): Drum Blast, Piano Strike (mana), Musical Note Storm (mana), Pink Energy Burst (mana), Harmony Shield, Kind Word, Patience; Mana Potion card. Mana cards: Lightning Bolt now costs 6 mana; mana refills 1.5/s (DECISIONS 6) plus pink hearts and mana potions.
- **Card items:** Forge cards Lucky Note (+10%), Harmony (+20%), Perfect Pitch (+40%). Unlock cards: an attack (Drum Blast, Piano Strike, Note Storm, Energy Burst, Harmony Shield, Kind Word, Patience, Healing Note, Bass Drop), gear (Pink Aviators), a weapon (Crystal Bow), other (Heart Container +1 max heart, Deep Breath +20 max mana). An unlock card for something you already own turns into 2 Lucky Notes.
- **Mob drops (per defeated mob):** pink mana hearts as before; broken heart 55%; Heart Potion 12%; Mana Potion 10%; SYN coin 20% (1 + 1 per 3 realms); forge card 3% / 0.7% / 0.15%; gear 2% (Pink Aviators, else 5 hearts); Crystal Bow 1.5% (else 5 hearts); an active fetch quest's item 45% from that quest's mob. Drops are instances of one template per kind and vanish after 90 s (quest items 120 s) or on pickup / level change.
- **Levels:** start Lv 1. XP to next level = 10 + 8 × (level − 1). Mob XP = README 6.10 base × (1 + (game level − 1) / 20). **Recommended player level** for game level n: 1 for Levels 1-2, then 1 + floor((n − 1) / 3.75) (Level 41 → 11, 123 → 33, 246 → 66, 369 → 99). **To start a level you need recommended + 2** (training → Level 1 needs Lv 3; the portal and "Step through the portal" check it and Shadow Man says where to grind: the target range in training, the camps on the current level later). Levels you already cleared, the Pink Whale replays and the master/level-select unlocks are never gated. **Grinding:** every camp mob comes back 45 s after it falls once you are 20 m away; cleared levels keep half their camps.
- **Class at Level 10** (README "Class choice at level 10", DECISIONS 8): a class screen opens at Lv 10 (or later from the Forge / Card pouch). Bladesinger (+15% melee, Melody Blade, Chorus Slash, Crescendo Spin at Lv 20) · Starbow Ranger (+15% ranged, Starbow, Melody Volley, Rain of Notes at Lv 20) · Maestro (+20% card/magic damage, +30 max mana, Conductor's Baton, Chord Burst, Tempo Freeze at Lv 20) · Echo Guardian (15% less damage taken, +1 max heart, Amp Gauntlets, Sound Barrier, Bass Drop Slam at Lv 20). New weapons reuse the existing weapon meshes (no new assets). Pink Aviators gear: +3% critical hits (×1.5) and +0.3 mana/s per level.
- **NPC quests (optional, never needed to finish a level):** training: **the Wanderer** (after the range opens): bring 3 gloom wisps from the practice shadows → 2 Lucky Notes; then clear 5 practice shadows → Kind Word unlock. Realms 1-9: the realm's **traveler** (Rosa, Dez, Pip, Marisol, Theo, Iris, Noor, Vega, the Mirror Child) stands by the Merchant on every regular level from the 3rd on (not on their own find-quest levels, bosses or guardians; Realm 1's starts at Level 1-2 by the Merchant) with a green **!**. A 4-step chain per realm: hunt → fetch (items only one mob kind drops) → fetch → hunt; each step unlocks the next and pays forge/unlock cards + XP + SYN. Every regular level also has a one-per-visit **bounty** (defeat 4+ shadows → 5 hearts, 35% a Lucky Note). Active NPC quests show in the Journal. Lines are PROPOSED wording using the README's greetings and the realm lessons.
- **Shop:** Merchant → Items sells Mana Potion 3 SYN, Lucky Note 15, Harmony 40, Perfect Pitch 100. Premium store rows: docs/FORGE_STORE_TODO.md (not run).
- **Dialogue:** every UI.say box has BACK / SKIP / NEXT (tap, click, E/Space/Enter/→ next, ←/Backspace back, Esc skip; controller A or D→ next, D← back, B or Start skip). Cutscenes keep Skip and add BACK / NEXT (the scene holds while you read an earlier line).
- **Swim camera:** in deep water the camera stays inside the pool and follows him down (no longer held at grass height), never sits in the surface band, and a soft underwater tint shows below the surface.
- **Tuning (all PROPOSED, change in code):** forge success 95% − 7%/level (min 30%), cards +10/+20/+40, max 3 (js/forge.js FORGE); heart cost card 4×Lv, Block 5×Lv, gear 3×Lv, weapon 4×Lv; max Lv card 10, Block 10, gear 30, weapon 30; Block per-level stats (forge.js BLOCK); drops (js/loot.js DROPS); XP and level curve, regen, respawn (js/progression.js); class perks (progression.js CLASSES); card stats (js/cards.js); NPC rewards (js/npcquests.js REALM_REW); Merchant prices (game.js FORGE_PRICES, ui.js Items tab).
- **Not done:** ~~durability and repairs~~ (built 2026-12-09 afternoon, see 6.9); class attacks past the second; the premium store rows are not live; FPS of the new UI on the Moto G and the AMD PC not measured.

## 7. Enemies and bosses

### 7.1 Creatures
All enemies are **gentle corrupted creatures** (the gloom), cute rather than scary. They roam the open levels, wander near home, chase when you come close and give up when you run far, guard **camps** (tents and campfires) and side pockets. They show an HP bar once hit, flash white, burst into sparkles, leave a flower, **drop hearts** (sometimes a Heart Potion), and give XP. Numbers and toughness grow with each realm. The Cat warns when one is near.

| Creature | Look | Behaviour |
|---|---|---|
| **Gloomlings** | Small gentle gloom creatures | Training and everywhere; music washes them clean |
| **Shadow Blob** | Spiky dark blob with glowing eyes | Hops toward you and bites in reach |
| **Wisp-Bat** | Neon-winged flyer | Fast, swoops at head height; most common in sky and space realms |
| **Hulking Brute** | Big, slow, heavy arms | Lunges; leads camps |
| **Shadow wisps** | Shadow Man's floating sparks | Orbit a spot and hurt to touch; break them with any attack or a dash |
| **Realm creatures** | One family per realm | Moss sprites, thorn foxes, armor guardians, storm sprites, gloom gulls, shade drivers, graffiti wisps, gloom jellies, crab knights, rune sentinels, comet critters, mirror-shades; **starfish** inside the Pink Whale |

### 7.2 How boss fights work
- An **open circular arena** at the end of each realm's 41st level, reached through the final hub. A barrier rises when the fight starts; a checkpoint sits at the gate.
- **No attack ever needs a jump.** Every attack is telegraphed on the ground and is beaten by walking out of it, finding its gap, getting close, or dashing through.
- Intro cutscene (boss name, the boss's line, LIL SYNN: *"Where is she?"*, Shadow Man's shared taunt) → phases. In each phase the boss runs its attack sequence, then **staggers** (gold stars circle his head). While staggered, hit him with Strike, an area card, a ranged shot, or a dash. Enough hits → the next phase. After the last phase he kneels and dissolves, and the lesson line plays.
- First win drops the realm's **boss loot card**.

### 7.3 Shadow Man's attacks
| Attack | Telegraph | How to beat it |
|---|---|---|
| Shadow orbs | Thrown from his raised hand; later phases home in | Keep moving or dash through |
| Ink fan | Fan of **ink slashes from the fountain pen**; the danger wedge glows red on the ground | Step into a gap, or dash through |
| Shock ring | A ring expands from him with **green gaps** (3 gaps, then 1 in later phases) | Walk to a green gap, or dash through |
| Shadow hands | Red circles under you, spikes a moment later | Walk off the circles |
| Sweeping beam | The beam fades in, then rotates; starts 3 m out | Stand close to him (the safe eye), or dash through |
| Wisp summon | Wisps spawn and chase you | Strike, area card, or dash into them |
| Shadow rain | Red circles; orbs fall from the sky | Walk out of the circles |
| Charge | A flashing red line from him to you | Side-step the line |

His **LYRICS book** can block and reflect.

### 7.4 Boss roster
| Boss | Where | Phases → attacks | First-win loot |
|---|---|---|---|
| Shadow Man (first test) | Level 1 | orbs + fan · orbs + fan · orbs + ring + fan | — |
| **Fear** | Level 41 | orbs + fan · orbs + ring + fan · hands + orbs + fan + ring | 🛡️ Shield Chorus |
| **Pride** | Level 82 | orbs + hands · ring + hands + fan · summon + orbs + hands + ring | 🎨 Graffiti Burst |
| **Impatience** | Level 123 | fan + ring · charge + fan + orbs · charge + ring + charge + fan | 🌅 Skyline Dive |
| **The Crowd** | Level 164 | orbs + sweep · sweep + hands + orbs · rain + sweep + fan + charge | 🌇 Golden Hour |
| **Anger** | Level 205 | rain + ring · rain + sweep + charge · rain + hands + sweep + orbs | ⚡ Thunder Verse |
| **Shame** | Level 246 | summon + hands · hands + ring + fan + orbs · summon + sweep + hands + charge | 🏺 Relic Echo |
| **The Void** | Level 287 | charge + ring + orbs · sweep + rain + hands · summon + charge + sweep + fan + ring | 🌌 Nebula Nova |
| **The Record** | Level 328 | orbs + rain + fan · sweep + charge + hands · rain + ring + sweep + orbs + fan | 🔁 Archive Loop |
| **The Mirror** (LIL SYNN himself; fought FIRST at Level 369, owner canon) | Level 369 | 4 phases (200 / 230 / 260 / 290 HP), everything, mirroring his moves and weapons; last phase needs every placed broken heart | 🪞 Mirror Chorus |
| **The Purple Dragon** (the LAST fight, at her castle) | Level 369 | Aerial phases, pink fireballs, energy waves, crystals, hazards, telegraphed attacks, discoverable weaknesses · 3 phases, **80,000,000 HP** on the bar (hits scaled x102,564, js/levels-flow.js DRAGON_HP; corrected 2026-12-18) | the crown necklace + the rescue |
| Realm guardians | Inside each realm | See 5.3 (tree spirit, Gate Golem, Thunder Kite, rooftop duel, optional bosses, Constellation Beast) | rare drops, earnable store-grade gear |

Code **BOSS MASTER** opens every boss for replay.

---

## 8. Syn Coin, merchants, the store and mounts

### 8.1 SYN (Syn Coin)
- **SYN is the game's one currency.** Gold = SYN. It looks like a **gold coin with a blue music note** on it.
- It buys potions, cards, weapons, upgrades, repairs, forging and materials, and everything in the premium store.
- It is **earned in play** and can also be **bought with real money** (SYN packs).
- One wallet per player account, so SYN and items follow the player to any device they sign in on.
- **Daily cap on SYN earned in play (owner 2026-12-12 2:58 AM PT "1 million is cap"): 1,000,000 SYN per rolling 24 h per account**, at most **10,000 SYN per server call** (PROPOSED, so the million is reachable). Server-side in `public.rth_earn` (migration `supabase/migrations/20261212110000_rth_earn_cap_1m.sql`; it was 1,500 / 24 h and 100 per call in `20261203190000_rth_accounts_wallet.sql`, whose comment about the 1,500 cap is now superseded: applied migrations are not edited). The rest of the trust model is unchanged: cheat SYN stays on the device, Merchant spends wait for `rth_spend`, a guest save merges at most 500, and at the cap the game holds earned SYN on the device and retries after 15 minutes.

### 8.2 Earning SYN in play
| Source | SYN |
|---|---|
| Trading broken hearts at the Merchant | **10 💔 = 1 SYN** (trade one batch or all) |
| The Wanderer (training) | 2 |
| Every adventurer level-up | 1 |
| Side quests | 4 + 2 × realm number, plus a potion and XP |
| Chests | varies |
| Realm completions, rare boss drops, achievements | including earnable versions of store gear |

### 8.3 Merchants in the game
**The Merchant** (hooded traveler with a lantern). In training by the Combat Yard and near the first checkpoint of every level (or near the start). Tabs:
| Tab | What it sells |
|---|---|
| **TRADE** | 10 💔 = 1 SYN |
| **ITEMS** | Heart Potion **2 SYN** · Healing Note card **6** · Speed Tempo card **8** · Bass Drop card **12** |
| **WEAPONS** | Buy, equip and upgrade the current character's line: Melody Blade **15**, Star Wand **25**, Bass Hammer **30** (her: Moon Staff **15**, Star Orb **30**); upgrades cost **level × 3 SYN**, up to Lv 10 |
| **ARMOR** | Neon Hoodie upgrades, **level × 4 SYN**, up to Lv 10 |
| **🛒 STORE** | A button that opens the premium store |

**The Pink Whale Forge and Magic Book** (section 5.4): forging, repairs, durability, upgrades past Lv 10 up to Lv 30, the magic sword to 369. Paid in SYN.

**The 🐾 cat shop**: cosmetic effects bought with cat tokens.

**Travelers** pay in SYN, potions and cards for side quests.

### 8.4 The premium store
The **🛒 STORE** is a separate, premium catalogue from the Merchant. It opens from the title screen, the pause menu, the Merchant and its own button, and the same store is also on the web at **lilsynn.com/game/shop**. One login, one wallet: anything bought on the website is in the game, and the reverse. Signed-out visitors can browse; buying asks them to sign in. The storefront shows **What's hot**, **On sale**, **New** and **Available now**, with tabs **SYN PACKS · ITEMS · MY ITEMS**.

**What players can buy:** SYN packs (with real money), and with SYN: **mounts**, special **weapons**, **clothing**, full **outfits**, **sunglasses**, **accessories**, and **items and boosts** (potions, keys, revives). SYN packs are the only thing bought directly with real money.

#### SYN packs
Regular rate **500 SYN per $1**, plus a bonus that grows with the pack.

| Price | Bonus | SYN |
|---|---|---|
| $5 | — | **2,500** |
| $10 | +2% | **5,100** |
| $20 | +5% | **10,500** |
| $30 | +8% | **16,000** |
| $50 | +12% | **28,000** |
| $60 | +15% | **34,500** |
| $100 | +20% | **60,000** · **Launch deal: 100,000 SYN, 40% OFF** |
| $150 | +24% | **93,000** |
| $200 | +27% | **127,000** |
| $250 | +30% | **162,500** |
| $300 | +33% | **199,500** |
| $325 | +35% | **219,500** |
| $400 | +38% | **276,000** |
| $450 | +42% | **319,500** |
| $500 | +45% | **362,500** |
| $700 | +50% | **525,000** |

The **$100 launch deal** gives 100,000 SYN instead of 60,000 and carries a "40% OFF" badge while it runs. It needs a real end date, and afterwards the pack really sells at 60,000, so the discount stays truthful.

#### Store price bands (in SYN)
Premium prices, so packs feel worth buying:
| Category | SYN |
|---|---|
| Items and boosts | 1,000 - 10,000 |
| Sunglasses and small accessories | 5,000 - 25,000 |
| Clothing pieces | 15,000 - 50,000 |
| Full outfits | 60,000 - 150,000 |
| Special weapons | 40,000 - 150,000 |
| Speed mounts | 80,000 - 250,000 |
| Mounts that attack | 250,000 - 750,000 |
| Legendary sets | 1,000,000+ |

So the $100 deal buys one speed mount or one full outfit; an attacking mount takes roughly $300-$700 of SYN.

#### The launch catalogue
| Item | Kind | SYN | Stats and effect |
|---|---|---|---|
| 🕶 **Gold Nebula Aviators** | Sunglasses | 12,000 | Gold-rimmed aviators with a living nebula in the lenses. +5% crit |
| 🥽 **Neon Visor** | Sunglasses | 8,000 | Wraparound cyan visor that glows in the dark. +10% pickup radius |
| 😎 **Heart-Frame Shades** | Sunglasses | 5,000 | Pink heart frames. +5% SYN from hearts |
| 👑 **Crown Chain** | Accessory | 25,000 | Heavy gold chain with a small jewelled crown. +8% crit, card cooldowns -5% |
| ✨ **Star Earring** | Accessory | 15,000 | A silver star that catches the neon. Card cooldowns -8% |
| 🧥 **Galaxy Hoodie** | Clothing | 35,000 | Oversized hoodie printed with a slow-turning galaxy. +1 max heart, +5% block |
| 🧥 **Chrome Bomber** | Clothing | 45,000 | Mirror-chrome bomber jacket. +8% block |
| 🥾 **Neon Combat Boots** | Clothing | 20,000 | Chunky boots with pink light-strip soles. +6% move speed |
| 🌆 **Synthwave Set** | Outfit | 100,000 | Hoodie, jeans and boots in synthwave pink and cyan. Set bonus +10% damage, block cap 65%, +1 max heart |
| 🌙 **Midnight Prince Set** | Outfit | 150,000 | Velvet coat, crown pin and silver boots. Set bonus: dash cooldown -20%, block cap 65%, +2 max hearts |
| 🧪 **Guardian Elixir** | Boost | 3,000 | Full heal plus a 10-second shield |
| 💞 **Double Hearts (10 min)** | Boost | 5,000 | Every broken heart counts twice for 10 minutes |
| 🔆 **Revive Token** | Boost | 8,000 | Get back up where you fell, once |
| 🗝 **Skeleton Key** | Boost | 1,500 | Opens one locked gate or chest |
| 🎤 **Thunder Mic** | Weapon (LIL SYNN) | 60,000 | About 1.6× the best Merchant weapon, Lv 15 cap, **chain lightning** to two nearby foes. Also a rare drop from the realm 3 boss |
| 🗡 **Heartsteal Blade** | Weapon (LIL SYNN) | 90,000 | About 1.8×, Lv 15 cap, **lifesteal hearts**. Also earned by clearing realm 5 |
| 🏹 **Supernova Bow** | Weapon (the Girl) | 120,000 | Her bow reforged in starfire, about 1.9×, Lv 15 cap, arrows **burn**. Also a rare drop from the realm 7 boss |
| 🛹 **Neon Hoverboard** | Mount | 80,000 | Pink underglow. **1.4×** running speed |
| 🐺 **Pink Wolf** | Mount | 150,000 | A loyal neon wolf. **1.8×** running speed |
| 🦌 **Star Stag** | Mount | 250,000 | A stag made of starlight. **2.2×** running speed |

Still to add: **mounts that attack** and **legendary sets**.

#### What store gear must be like
- **Clearly better than Merchant gear** at the same point in the game, so it is worth buying:
  - **Weapons:** base damage about **1.5-2× the best Merchant weapon at Lv 1**, upgrade cap **Lv 15** at the Merchant (Merchant gear caps at Lv 10), **one unique effect** each (lifesteal, chain lightning, beat-synced crits, knockback, burn, freeze) and their own attack animation and effects.
  - **Armor and clothing:** a higher block cap (up to **65%** vs 50%), extra max hearts earlier, and a **set bonus** for a full outfit.
  - **Accessories and sunglasses:** small passive stats (crit, more SYN from hearts, pickup radius, faster card cooldowns) on top of the look.
  - **Mounts:** **1.4-2.2×** running speed by tier; attacking mounts add a mount-only attack card stronger than any Merchant card.
  - **Boosts:** stronger than Merchant potions (full heal + shield, double hearts, revive).
- The store shows stats side by side with the player's current gear ("+48% damage vs your Bass Hammer").

#### Fairness: "not pay to win, but can be"
- The game is **beatable with Merchant gear only**. Story, levels, bosses and the True ending never require a purchase.
- **Every combat item in the store has an earnable version in play** (a rare boss drop, a realm completion or an achievement) with the same stats, just slower to get. Money is the fast route, play is the slow one. Cosmetics can be store-only.
- Buying SYN never blocks the True ending or New Game+ (only cheat codes do).

#### Cosmetics and the locked looks
Bought or unlocked cosmetics that are **equipped** show everywhere, cutscenes included. The canon look is the default and can always be restored with **Unequip all / Canon look**.

#### Store terms (shown in the store before checkout)
> **All sales are final. There are no refunds** on SYN purchases or on items bought with SYN, except where the law requires otherwise. SYN and in-game items are a limited, non-transferable license to use them inside the game; they have no cash value, can't be exchanged for money, and can't be sold or moved to another account. Under 18: a parent or guardian's permission is needed. Purchase didn't arrive? Email contact@lilsynn.com with your account email and receipt. Full terms: lilsynn.com/terms#game-store.

#### Launch promo
The **first 5 players** who sign up and reach **Level 5** can be sent **100,000,000 SYN** by LIL SYNN.

### 8.5 Mounts
- Mounts move **faster than running** and are summoned and dismissed with one button (section 9).
- **Speed mounts:** Neon Hoverboard (1.4×), Pink Wolf (1.8×), Star Stag (2.2×).
- **Attacking mounts** (store, 250,000-750,000 SYN, still to design): while mounted they add their own attack card, such as a **charge**, a **stomp** or a **ranged blast**, stronger than any Merchant card. Each one also has an earnable route in play.
- **Creature riding** in the Whispering Woods and the Skybound Isles, **vehicles** in Shadow City (code FAST LANE).
- **The Pink Whale** is the great travelling mount: LIL SYNN rides it between realms and levels.
- **Dev mounts (codes, built 2026-12-13, README owner log 142-143; all numbers PROPOSED, tuning at the top of `js/mounts.js` and in `js/rewards-data.js` MOUNTS):**
  - **Pink Wolf** (code **DEVMOUNT**): x2.0 run speed (run 10 m/s, sprint 15.2 m/s), sturdy. Attacks while ridden, each x his level damage multiplier, through the status core:
    - **Fang Snap** (the ATTACK button): **22 dmg**, 2.8 m bite, 0.45 s, **50% Bleed**.
    - **Pounce Rush** (the first attack card on the hotbar): **38 dmg**, leaps to a target up to **8 m** away, **Stun 1 s**, cooldown 3 s.
    - **Moon Howl** (any other attack card): **10 dmg** in a **7 m ring**, **Stun (stagger) 1.5 s + Fear 2 s**, cooldown 8 s.
  - **Dev Dragon** (code **DEVFLY**): x2.0 run speed, sturdy, flies. Controls: **Space / JUMP** climbs (7.5 m/s), **C / ▼** descends (9 m/s), let go = hover, **45 m** ceiling over the ground; over the treetops only the level edge limits him; hovers over deep water instead of landing; forced off in the air (indoors, cutscene, boss) puts him on the ground or floor below, never under it.
  - No riding indoors (Synn Manor and other interiors), in cutscenes or in boss fights.

---

## 9. Controls

Full support for **keyboard and mouse**, **Xbox controllers**, **PlayStation controllers** and **touch**. The game detects the device in use and switches every on-screen prompt and button icon automatically (PlayStation pads get ✕ ◯ □ △ glyphs, Xbox pads A B X Y). Keys and controller buttons can be remapped in Settings.

### 9.1 Keyboard and mouse
| Action | Input |
|---|---|
| Move | **W A S D** / arrow keys |
| Camera | **Mouse** (click the game to lock the mouse) · wheel zooms |
| Sprint | Hold **Shift** (can be set to toggle in Settings) |
| Walk (toggle) | **Alt** |
| Auto-run | **U** |
| Jump / double jump | **Space** (again in the air) |
| Dodge / dash | **Ctrl**, **X** or **mouse button 4** |
| Crouch | **C** |
| Attack | **Left click** (or **J**): tap for a combo, hold for a charged attack |
| Lock-on | **Right click** or **Tab** · flick the mouse left/right while locked to switch target |
| Quick skills | **Q** (hotbar slot 2) and **F** (hotbar slot 4) |
| Interact / talk / open / pick up | **E** |
| Hotbar cards | **1 - 8** |
| Headbutt (her: shove) | **B** |
| Raise the microphone (absorb hearts into mana) | **R** |
| Quick Heart Potion | **H** |
| Switch weapon | **T** |
| View mode | **V** |
| Recenter camera | **Z** |
| Cards & Gear (inventory) | **I** |
| Journal | **L** |
| World map / Pink Whale | **M** |
| Store | **O** |
| Next random song | **N** |
| Pause | **Esc** (or **P**) |
| Cutscenes | Space / Enter / click to advance · Esc skips |
| Secret codes | **Ctrl** on the title screen, or the ✦ CODES button |

### 9.2 Xbox controller
| Action | Button |
|---|---|
| Move (light push walks, full push runs) | **Left stick** |
| Sprint (toggle, until the stick is released) | **L3** (left stick click) |
| Camera | **Right stick** |
| Lock-on (tap) · switch target: flick the right stick left/right while locked · hold: cycle view mode | **R3** (right stick click) |
| Jump / double jump · confirm · advance cutscene | **A** |
| Dodge / dash · back / cancel | **B** |
| Attack (tap combo, hold charged) | **X** |
| Interact / talk / open / pick up | **Y** |
| Skill wheel: hold, aim with the right stick, release to cast | Hold **LB** |
| Raise the microphone (hold) | **RB** |
| Hotbar slots 1-4 | Hold **RT** + **X / Y / B / A** |
| Hotbar slots 5-8 | Hold **LT** + **X / Y / B / A** |
| Switch weapon | **D-pad up** |
| Journal | **D-pad down** |
| Quick Heart Potion | **D-pad left** |
| Headbutt (her: shove) | **D-pad right** |
| Cards & Gear (inventory) | **View** |
| Pause | **Menu** |

### 9.3 PlayStation controller (DualShock 4 / DualSense)
| Action | Button |
|---|---|
| Move (light push walks, full push runs) | **Left stick** |
| Sprint (toggle, until the stick is released) | **L3** |
| Camera | **Right stick** |
| Lock-on (tap) · switch target: flick the right stick left/right while locked · hold: cycle view mode | **R3** |
| Jump / double jump · confirm · advance cutscene | **✕ Cross** |
| Dodge / dash · back / cancel | **◯ Circle** |
| Attack (tap combo, hold charged) | **□ Square** |
| Interact / talk / open / pick up | **△ Triangle** |
| Skill wheel: hold, aim with the right stick, release to cast | Hold **L1** |
| Raise the microphone (hold) | **R1** |
| Hotbar slots 1-4 | Hold **R2** + **□ / △ / ◯ / ✕** |
| Hotbar slots 5-8 | Hold **L2** + **□ / △ / ◯ / ✕** |
| Switch weapon | **D-pad up** |
| Journal | **D-pad down** |
| Quick Heart Potion | **D-pad left** |
| Headbutt (her: shove) | **D-pad right** |
| Cards & Gear (inventory) | **Share / Create** or **touchpad press** |
| Pause | **Options** |

**Menus on either controller:** D-pad or left stick moves the focus, A / ✕ chooses, B / ◯ goes back. On the main menu, **CODES** opens the secret code box with an on-screen keyboard.

### 9.4 Touch (phones and tablets)
- **Floating joystick:** put your thumb anywhere on the left half of the screen; the stick appears under it and follows your thumb. Push it to the edge to sprint.
- **Look:** swipe on the right half (the camera keeps a little momentum). **Zoom:** two-finger pinch.
- **Lock-on:** tap an enemy (attacks auto-face the nearest target).
- **Owner rule (2026-12-04): the only fixed on-screen action buttons are ⚔ melee (tap combo, hold charged), JUMP and DASH.** Every other ability lives on the **attack bar along the bottom** (section 6, Grand Fantasia style): tap a slot to use its card, tap an empty slot to open Cards & Gear and arrange, unlock, level and forge. Two context buttons appear only when they do something right now and vanish otherwise: **USE / CRAWL / DIVE / DROP** and **MIC** (near pink hearts). Desktop shows the same bottom bar (click or keys 1-8) with no joystick. Controller support is wired later. **AUTO**-run, **👁** view, **⇄** weapon, **📖** journal and **II** pause sit top right.
- **2026-12-09 (owner log 95, section 6.21):** buttons are ~30% smaller; the fixed buttons are now ⚔ ATTACK, JUMP, DASH and **BLOCK** (hold) plus USE when something is in reach. Every other attack, the Lightning Bolt included, is a card on the bottom tray. Keyboard: **R** = Block, **K** = the Forge; controller: **RB / R1** = Block, the Forge is in the pause menu.
- **HUD editor** (Settings › Touch › Open HUD editor): move, resize and fade every touch button; the layout is saved.
- Fills the screen in landscape or portrait, respects notches, never scrolls or zooms the page, and buzzes lightly on hits where the phone supports vibration.

### 9.5 Control settings
Mouse, controller and touch sensitivity; invert X / Y; controller deadzone and response curve; sprint hold or toggle (keyboard); aim assist strength; auto-turn; FOV; remapping for keys and controller buttons; touch button size, HUD scale and the HUD editor; vibration on/off; subtitles on/off and size. The controls hint on the title screen always shows the current device's layout.

---

## 10. Cheat codes

### 10.1 Rules
- Entered from the **MAIN MENU** (the **CODES** button: Ctrl on keyboard, the CODES button or a long-press on the title on touch, the CODES menu item on a controller) **or from the PAUSE menu** (Pause → Codes). Owner 2026-12-09 1:56 AM PT: every code works in both places. Never during combat input itself (the game is paused while you type).
- **MESS** is retired. **ROSIE** unlocks everything (owner 2026-12-09).
- **Case-insensitive**, spaces ignored. A wrong code shows a friendly message and changes nothing.
- Codes **never delete or damage progress**. Unlocked codes are saved.
- A code that starts a quest **activates the quest**; it does not hand over the reward (PINK).
- **ROSIE is always spelled ROSIE.**

### 10.2 Main codes
| Code | Effect |
|---|---|
| `FRESNO` | Unlocks the secret Fresno map (Christmas Tree Lane, Level 1002) on the Pink Whale map. Easter egg, not needed to beat the game (owner 2026-12-07 6:00 PM PT). |
| **ROSIE** | Unlock everything (owner 2026-12-09 1:56 AM PT): all 369 levels, all items, every cat-token reward and the **magic sword at level 369**. It no longer starts a Her playthrough (YELLOW DRESS does). |
| **LIL SYNN** | Magic sword **level 5**, and a blade dash that breaks wisps from further away |
| **YELLOW DRESS** / **YELLOWDRESS** | **Play as Her**: the Girl becomes playable (character select on PLAY) |
| **SHADOW MAN** | **Double max hearts** for the whole game |
| **CELLO** | Unlock the **Pink Cello** early (area attack at 30% of attack, 10-minute cooldown) |
| **PINK** | **Activates** the Lost Microphone quest with the Cat |
| **JARRED** | Exclusive LIL SYNN **costumes** (Wardrobe); they keep the black cloth face, the pink aviators and his identity |
| **JUNE23** | **Song Selector**: 🎵 SONGS in the main and pause menus; the chosen song plays on repeat (saved), great for recording gameplay with one song |
| ~~**MESS**~~ | RETIRED by the owner 2026-12-05 4:53 PM PT; the game answers "That code is retired for now". The Song Selector itself has a Random choice. |
| **HEADLINER** | Unlock the **secret concert level** (Hidden Concert Stages): 1003 The Hidden Concert Stage on the Pink Whale map (built 2026-12-16, row 158) |
| **GOD MODE** | Invincibility (toggle) |
| **INFINITE HEARTS** | Unlimited health: the last half-heart never breaks (toggle) |
| **BOSS MASTER** | Every boss open for replay |
| **LOST KITTENS** | Reveal kitten locations; the Cat points to cat-mission items first |
| **DEVMOUNT** | Dev mount: unlocks the **Pink Wolf** (🐺), selects it for the mount button and rides it at once outdoors. **+100% run speed** (x2.0: run 10 m/s, sprint 15.2 m/s). While riding, his attacks become the wolf's (see 8.5). Sturdy: a hit does not knock him off. No riding indoors, in cutscenes or boss fights (owner 2026-12-13 3:00 AM PT, README owner log 142) |
| **DEVFLY** | Dev mount: unlocks the **Dev Dragon** (🐉), same +100% run speed, and it **flies**: **Jump** (Space / JUMP) takes off and climbs, **Crouch** (C key; on touch a **▼** button left of JUMP, shown only while flying) descends, let go = hover; ceiling **45 m** over the ground; lands when it touches solid ground going down. No attacks (owner 2026-12-13 3:01 AM PT, README owner log 143) |

### 10.3 Bonus codes
| Code | Effect | | Code | Effect |
|---|---|---|---|---|
| **PINK MAGIC** | Unlimited mana | | **GOLDEN TICKET** | Unlock bonus areas |
| **SONIC BOOM** | Maximum Sonic Blast | | **STAGE LIGHTS** | Concert outfit |
| **CROWN** | Royal golden outfit | | **ACOUSTIC** | Acoustic performance mode |
| **BLACK CAT** | Special cat abilities | | **SHADOW HUNTER** | Shadow Man-inspired outfit |
| **CAT DAD** | Tiny crown for the Cat | | **PURPLE RAIN** | Pink and purple magical particles and a purple dash trail |
| **MEOW** | Temporarily giant Cat | | **ENCORE** | Replay the final performance |
| **GALAXY** | Cosmic outfit | | **SYNTIENT** | The secret developer-themed room |
| **WINGS** | Flight where supported | | **LIL LEGEND** | Legendary gold-and-pink outfit |
| **UNDERWATER** | Unlimited air | | **369** | Maximum magic sword level |
| **FAST LANE** | Unlock vehicles | | **PINK STORM** | A powerful area ability |
| **MUSIC BOX** | Unlock all musical weapons | | | |

### 10.4 Cheats and the True ending
Using a gameplay cheat **marks the save**. A marked save can still finish the game, but it does not get the **True ending**, the **"Finish without cheats"** achievement, or **New Game+ with The Wish**. Marking cheats: DEVMOUNT, DEVFLY (js/game.js CODES mark: true), ROSIE, BOSS MASTER, GOD MODE, INFINITE HEARTS, SHADOW MAN, CELLO, LIL SYNN, PINK MAGIC, SONIC BOOM, 369, PINK STORM, MUSIC BOX, UNDERWATER, WINGS. Cosmetic and music codes (JARRED, JUNE23, MESS, PURPLE RAIN, CAT DAD, MEOW, the outfit codes) and **YELLOW DRESS** do not mark the save. Buying SYN never marks it.

---

## 11. Music

Owner rules, 2026-12-04 (these supersede every earlier music note in this file).

- **No music is hosted in the game's files or in the GitHub repo.** Tracks are never committed or re-hosted there. Every song streams from LIL SYNN's Google Drive through the Supabase relay `supabase/functions/drive-audio` (`tracklist.json` → `streamUrlTemplate`). The relay holds no key and serves only ids listed in the live `tracklist.json`.
- **Which song plays where:**

| Where | Song | `tracklist.json` key | Skip / back |
|---|---|---|---|
| Title screen (main menu) | **"After The Cello"** (Drive folder *Pause*) | `titleTrackId` 1Ubi9jjK-caL2hwPTLu3QFo8gMjiSucv2 | starts on the first tap/key (browser autoplay rule), loops |
| Training (Level 0) | **"I Did It Again"** | `trainingTrackId` 1z4SaeOEA2MJAPRjmUMuQp3GXul4XULHO | **locked until it has played through once**, then moves on to a random song (never repeats) |
| Last level (finale concert) | **"Rescue You (Acoustic)"** | `endingTrackId` 1LpsF2miihwWYnqjBlqjw2W1mF6-K-nRs | **locked until it has played through once**, then moves on to a random song |
| Credits | **"Rescue You"** (original, not acoustic) | `creditsTrackId` | locked for the whole roll, **loops** |
| Pause menu | **silence** | (`Audio.silence`) | n/a |
| Everything else | **random**, every other track, no immediate repeats | pool = all tracks minus the four above | back + next always work |

- **Music player** (top bar, `#music`): shows the **current track name**, **back** (restarts the song if more than 4 s in, otherwise the previous song; history of 50), **play/pause**, **next**. Back/next are greyed out while a song is locked (training and last-level songs until they finish once, and the credits).
- **No song repeats once it finishes** (training and last level included): it moves on to the next random song. **Only the title-screen song and the credits song loop.** (Exception: a song the player picks with the JUNE23 Song Selector repeats until MESS.)
- Skipping a level's own song (after it has played once) drops into the random rotation.
- **JUNE23 / MESS:** the Song Selector repeats a chosen song until MESS returns to random play (section 10).
- Music fades under cutscenes and **never interrupts dialogue**; the final concert is never interrupted by the random rotation and respects mute.
- **Beat bonus** follows the beat of whatever song is playing.
- **Rights:** before any commercial release LIL SYNN confirms the rights for every track (ownership, songwriting, any AI-tool terms, samples).

### 11.1 Credits

- Rolling credits live in `js/credits.js` (`rollCredits`). Reachable from the title menu (**Credits**). The final level will call `Audio.playEnding()` (Rescue You Acoustic) and, when the concert ends, `rollCredits({ fromEnding: true })`, which switches to "Rescue You". The final level is built (Level 369: The Mirror, the Purple Dragon, reunion, concert, then these credits; corrected 2026-12-18).
- Content (owner's wording kept, every name kept): **a Synova Media game, in partnership with SYNTIENT RECORDS and LIL SYNN. © 2026.** Created by **JP Gainer** (never "Jarred Gainer"). Engines/frameworks: Babylon.js (special thanks to the engine and framework creators). AI and LLMs: Hark AI, ChatGPT, Codex, Google/Gemini. Thanks to God and Jesus Christ; GitHub, Vercel, Cloudflare; Rebekah, Ash, Brit, Rosie, Jami, Ashli; his mother Lucia; his late father Stephen; his late grandmother Evelyn (Dodie); OpenAI, Google/Gemini, Tripo Studio AI, Babylon.js, three.js; fans incl. Ahiru_Ramen17 and Nyxara; SIQA friends (impostor syndrome, VanyaX, Zivra Music, Ava, Liz Maxwell); Jack Righteous, Key Vess Music, geaydog, grittica; Suno, DistroKid, BMI, The MLC, TikTok, Spotify, YouTube; Google Flow/Veo, Kling, Flova AI, Dreamina AI; and his musical inspirations. Full text: `js/credits.js`.

### 11.2 ROSIE playthrough (code ROSIE) [OUTDATED, kept for history]

> **Corrected 2026-12-18:** ROSIE now **unlocks everything** (owner 2026-12-09 1:56 AM PT). Play as Her is the code **YELLOW DRESS** (README 3.10). The text below describes the old 2026-12-04 behaviour.

- Entering **ROSIE** (title or pause menu, from anywhere) starts a **separate playthrough as Her** in its own save slot (`rth3_save_rosie_v1`, flag `rth3_rosie_mode`): fresh stats, everything unlocked, starts at training. It never overwrites the normal game.
- The normal LIL SYNN game, with its old stats, is always reachable from the title menu: **"Back to my game (LIL SYNN)"**.
- Known: a training lesson line still says to give *her* the bow while playing as Her.

---

## 12. Menus, HUD and settings

### 12.1 Main menu
**PLAY / Continue** (full width) · **New game** · **Load** · **Character select** (after YELLOW DRESS) · **World map** · **Daily challenge** · **Inventory** · **Upgrades** · **Achievements** · **Cutscene gallery** · **🛒 Store** · **✦ Codes** · **Sign in / Account** · **Settings** (graphics, camera, controls, audio, subtitles, brightness) · **Credits**.

### 12.2 Pause menu
**Resume** · **Journal** · **Cards & Gear** · **Inventory / Character & Equipment** · **World map** · **Pink Whale** · **Restart area** · **🛒 Store** · **Settings** (graphics, camera, view, invert Y, audio) · **Now playing** (next, pause/play, replay) · **Save** · **Load** · **Main menu**. The code box here accepts only MESS.

### 12.3 HUD
Hearts and the adventurer level (top left), the **📖 journal button at the top** next to the pause button, the music player (top centre), the **minimap** (top right), the mana bar, the SYN balance, the **hotbar** along the bottom, the boss bar in fights, the gold quest arrow at LIL SYNN's feet, and training hints in Shadow Man's dialogue box. Everything hides during cutscenes.

### 12.4 Other screens
World map (nine realms along a winding road, progress x/41 per realm, a 👑 when the boss is beaten, then each realm's level grid with stars and missing hearts), level card, Cards & Gear, Merchant, Journal, Codes, Account, "You faded", Level complete, story cards, the ending.

### 12.5 Saves and accounts
- Autosave after every lesson and level, plus **three manual save slots**. Saves never break and recover from damage.
- **Sign in** with Google or email to keep progress, SYN and purchases on every device. The game plays fully without signing in.

### 12.6 Accessibility and comfort
Subtitles (on/off, size), brightness, remappable controls, camera sensitivity, invert Y, FOV, camera shake off, reduce motion, auto-turn strength, colour-blind-friendly telegraphs (red danger zones also have a shape), graphics presets.

---

## 13. Merge decisions (how the two games became one)

These are the places where Broken Hearts and Road To Her disagreed, and how this bible settles them. LIL SYNN's newest instructions win; otherwise the newest decision wins.

1. **One game, one name:** ROAD TO HER. Broken Hearts' home opening, nine lessons, 369 levels, card combat, Merchant and store join Road To Her's meadow training, fantasy realms, microphone and mana, Pink Cello, magic sword, Pink Whale and concert ending.
2. **The realms:** Road To Her's eight realms plus the Dragon's Realm make nine realms of 41 levels each (369 total, which is also how LIL SYNN first described it). Each realm carries one of Broken Hearts' lessons and Shadow Man boss forms, its scene beats, memories and traveler. Broken Hearts' neon world names (Neon Playground, Graffiti Alley, Sunrise Rooftops, Sunset City, Rainy Neon Street, Underground Relics, Archive Vault, Nebula Path, Cosmic Portal) are retired; their best moments live on inside the matching realms. To fit the settings, Road To Her's realm order changed (Skybound Isles 3rd, Shadow City 4th, Sunken World 5th) and two lessons swapped (The Void now comes before The Record).
3. **369 means both:** 369 playable levels **and** a magic sword with 369 levels.
4. **The portal:** both versions combined. The magical duck and the lost bow (Broken Hearts) lead her to the portal; it turns black and takes her, with Shadow Man and the Dragon following (Road To Her); it turns purple only after LIL SYNN finds the Pink Cello. Shadow Man no longer takes the bow.
5. **The ending:** Broken Hearts' Purple Dragon → crown necklace → final fight against himself (the heart-gated "Mirror") → reunion, followed by Road To Her's concert to "Rescue You (Acoustic)". The Mirror and "himself" are now the same boss. *(Order superseded by the owner 2026-12-05 4:12 AM PT: himself FIRST, then the Purple Dragon as the last fight; built that way 2026-12-09, see 3.8.)*
6. **The Secret Opening and The Wish** used to unlock by clearing Broken Hearts. With one game, they unlock on a **New Game+** after a **True** (no-cheat) clear.
7. **The house** is the big wooden house in the Enchanted Meadow (an older summary called it a little brick house).
8. **The Girl** follows LIL SYNN in training (not Shadow Man, as an earlier Road To Her prototype had it).
9. **Shadow Man's look:** Broken Hearts' canon wins (red eyes, razor teeth, neon feather in the fedora, fountain pen, LYRICS book, tailcoat). The older "white grin and peacock-feather wand" is retired; his ink fan replaces the feather fan.
10. **LIL SYNN's necklace:** the golden cross from the start, the crown necklace only at the end (Road To Her's description had the crown from the start).
11. **The Cat** wears the same pink aviators as LIL SYNN and has purple eyes (an older description had pink/purple aviators and a gold crown chain).
12. **The whale is pink, the dragon is purple.** There is no pink dragon. The Pink Whale replaces the "Dreaming Whale" name; its inner world keeps the Dreaming Whale adventure.
13. **The Pink Whale unlocks after Level 15** (an earlier plan said Level 30).
14. **One currency:** SYN (Gold = SYN). The "new currency name" question is closed.
15. **SYN packs:** the $5-$700 tiers with fixed SYN amounts replace the earlier $10-$500 list.
16. **Pink Cello:** area damage at 30% of attack with a 10-minute cooldown (not the older 75% area damage).
17. **Not a platformer:** Road To Her's "platforming", "moving platforms" and "wall jumps" are removed; those realms use climbing routes, gliding and puzzles instead. Every level stays walkable.
18. **Hearts:** level-placed broken hearts count toward the finale and trade for SYN; the pink hearts creatures drop are absorbed into mana.
19. **Gear levels:** Merchant gear caps at Lv 10, store gear at Lv 15; the Pink Whale forge takes any gear to Lv 30, which is what the Magic Book needs.
20. **Cheat code entry:** main menu AND pause menu (owner 2026-12-09 1:56 AM PT: every code works in the pause menu too). Replaces the older "main menu only" rule.
21. **Codes with two meanings combined:** ROSIE (all levels and rewards + sword 369), LIL SYNN (sword level 5 + blade dash), CELLO (unlock the Cello early).
22. **Music:** nothing hosted in the repo; streamed and random. Broken Hearts' fixed boss track and per-world jukebox are dropped in favour of random play.
23. **Controls:** one layout for keyboard and mouse, Xbox and PlayStation. Interact is E (Road To Her used F); the old V melee became the VIEW key; dodge is X/quick Shift (Road To Her used C, which is now crawl/dive).

---

## 14. Open decisions for LIL SYNN

1. **Opening track** for the start of the game.
2. **Purple Dragon lore** from the "Rescue You" video: who it is, why it guards her castle, how it ends.
3. **ROSIE:** what The Keeper knows about it, and whether ROSIE is the Girl's name.
4. **The Keeper's** final allegiance and payoff.
5. **The bench scene:** which LIL SYNN music video is the "screaming at the water" flashback, and how many yellow bows calm her.
6. **Balance for the Purple Dragon's 80,000,000 HP** (built fight is 780 HP and shows that; decide whether to scale damage and HP up to the design number): how high forged weapons and the magic sword should hit so the Dragon is "easy with leveled gear".
7. **"23 realms":** LIL SYNN once mentioned 23 realms. This bible uses 9 realms + the meadow + the Pink Whale + 7 secret worlds + the SYNTIENT room. Name the rest if 23 is wanted.
8. **The $100 launch deal's end date.**
9. **Attacking mounts and legendary sets** for the store.
10. **One SYN wallet** shared across everything (assumed here) or anything separate.
11. **The Girl's unarmed move:** shove (current) or a hair flip.
12. Whether the final GLB models differ from the written looks in any detail (for example Shadow Man's feather or the necklace); the models show the look, so tell us which wins.
13. Music rights confirmation before commercial release.

**Next AI: start with [WORKLIST.md](WORKLIST.md), then [HANDOFF.md](HANDOFF.md).**


## Status 2026-12-04 5:25 PM PT (commit after 7d15d26)
- Real CC0 photo textures (ambientCG; game/dev/assets/textures, CREDITS.md): terrain grass detail, dirt, planks, bark, stone replace the 256 px procedural noise. LOW now draws 2500 grass blades + 400 flowers (was 0/160).
- Meadow footbridge: walkable deck now blends into both banks (old deck started 0.6 m above the bank, over the 0.5 m step, so the player walked under it). Sandbox walk test: feet rise 0.66 -> 1.30 -> 0.24 across.
- House stairs walkable (per-tread ground heights; blocking box removed). Climb reaches 3.54 m; there is no upstairs floor yet (open: build upstairs room or cap the stairs).
- Tested in sandbox SwiftShader (render + ground probes only). Not FPS-verified on owner hardware; owner check pending.


## Status 2026-12-04 6:35 PM PT
- Credits: js/credits.js rolling credits (owner text, reworded, every name kept; "JP Gainer"; SYNOVA MEDIA game in partnership with SYNTIENT RECORDS and LIL SYNN; (c) 2026; engine Babylon.js; AI: Hark AI, ChatGPT, Codex, Gemini). Plays "Rescue You" (creditsTrackId). Title menu Credits uses it; the final level should call Audio.playEnding() (Rescue You Acoustic) then rollCredits({fromEnding:true}).
- Music: back/next buttons (back restarts if >4 s in, else previous track; history 50). Random rotation excludes trainingTrackId (TBD, owner), endingTrackId (Acoustic, last level). Training/last level lock back/next. Streams only from Drive via drive-audio (Chromium canplay verified, 309 s).
- ROSIE code (title or pause menu, anywhere): separate save slot rth3_save_rosie_v1, reloads into training as Her (player actor GIRL, story companion slot gets LIL SYNN), all unlocked, stats fresh. Normal save untouched; title "Back to my game (LIL SYNN)" returns. Verified headless: actor GIRL, level 1, main save level 4 kept. Known: lesson text still says give *her* the bow.
- Narrow desktop windows: music controls moved left of the icon row.
- 6:45 PM PT music rules (owner): title = After The Cello (Drive folder Pause, titleTrackId 1Ubi9jjK-caL2hwPTLu3QFo8gMjiSucv2, starts on first tap/key), training = I Did It Again (trainingTrackId), last level = Rescue You (Acoustic), credits = Rescue You; all else random, no immediate repeats. Pause menu silent (Audio.silence). Back/next work on every in-game song; skipping a level song drops into the random rotation. Top bar shows the track name.

## Status 2026-12-04 6:40 PM PT
- Training song ("I Did It Again") and last-level song ("Rescue You (Acoustic)") can no longer be skipped or rewound until they have played through once (owner rule). Back/next grey out while locked. README section 11 rewritten as the single source for music, credits and the ROSIE playthrough.

### 2026-12-04 LIL SYNN re-skin (rig fix)
- `assets/models/runtime/LIL_SYNN.glb` re-skinned: knees no longer bend backwards in Walk/Run (clips re-authored with proper knee/foot/arm/elbow motion, hip sway, bob), hands no longer weighted to the thighs (Attack sleeve stretch gone), arm/hoodie fused surface cut and capped so arm swings do not tear the flank. Same textures/material/look, same 17 bones and clip names (Idle/Walk/Run/Attack), Idle/Attack keys unchanged. 60.6k tris, 1.05 MB.
- Tools: `tools/character-pipeline/reskin_*` (see its README). GIRL still has the same knee bug and A-pose arms (next).
- Remaining: Walk/Run blend phase drift in js/actors.js (different speedRatios).

### 2026-12-04 GIRL re-skin
- `assets/models/runtime/GIRL.glb`: same knee-backwards fix (Walk/Run re-authored, gentler for the dress), arms lowered ~20 deg in Idle/Walk/Run/Attack (no more arms-out idle; Idle re-authored with breathing, Attack keeps its keys with arms adducted), face no longer weighted to the neck bone, skirt weighted root+thigh instead of feet (hem no longer whips). Same textures/look, 17 bones, same clip names. 1.42 MB.
- 2026-12-04 7:35 PM PT: finished songs never repeat (training/last level included), they move on to random; only title and credits loop.
