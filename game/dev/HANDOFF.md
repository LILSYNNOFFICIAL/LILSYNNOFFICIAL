# ROAD TO HER — Handoff prompt for the next AI

## 2026-12-11 ~7 PM PT (Hark): HUD v7 "Tactical hybrid" touch controls + Arrange controls + training mobs from quest 1 (README owner log 104) — published to /game
- **Owner 6:03 PM PT:** approved the tactical mockup, then "THAT WORKS AND ALSO ALLOW USER TO ARRANGE HOW THEY LIKE - ALSO WHERE ARE THE MOBS ON THE TRAINING LEVEL? I THOUGHT I SPECIFIED"; 6:04 PM PT "MAKE EM SHOW SOONER".
- **HUD v7 (HUD_VERSION 6 -> 7; saved layouts reset once).** `ui.js V7` table = the mockup's 800x360 centres measured from the right / bottom edge inside the safe area, scaled by k = clamp(u/360, .85, 1.3) x Button size. attack (742,236) r32 pink "ATTACK / tap · hold = menu"; favourites skill1-3 (684,236) (698,197) (736,178) r18 = hotbar slots 2-4 (`QUICK_SLOTS = [1,2,3]`); loadout swap (776,148) r14; JUMP (600,231) r28; BLOCK (556,268) r21 cyan; ROLL (= dodge, renamed on touch, glyph too) (648,268) r21; interact (624,155) r22 contextual. Bottom band `--tbot` = safe-area + clamp(u*.17, 58, 80) = 61 px at 800x360 (was 88; the mockup's Block/Roll sit 71 px up). Joystick rest unchanged (95, 151 px up). quick skill 4 removed from index.html. Desktop bar untouched.
- **Tap / hold (input.js + new js/tactical.js):** touchstart on ATTACK = `_virtPress('attack')` (instant Strike, no hold-charge on touch any more) + `Input.onAttackDown`. Held 250 ms = `Tactical.show()`: `g.tactical = true`, `g.timeScale = 0.1` (hitStop restores 0.1 while open), `game.hurt()` returns false for non-env damage, canvas CSS filter saturate(.25) brightness(.62), DOM ring of 8 slots (owned cards except Strike; > 8 = 7 + "More >", thumb rests 0.35 s to page). Finger tracked through the attack button's touchmove; release within 0.68 slot-diameters of a slot = `g.useCard(card)` after time is restored; release elsewhere / touchcancel / pause / cutscene = cancel. Ring centre = attack centre - (100k, 58k), clamped on screen.
- **Lock:** `game.tapAt` = scene.pick or the nearest alive enemy within 40 px on screen -> `setLock`; a tap that hits nothing clears the lock; dead or > 22 m targets already cleared. Red DOM reticle `#lockRet` positioned per frame in `updateMarker` (touch only) + the old red ground ring.
- **Arrange controls (Task 2):** existing HUD editor extended: the joystick is a draggable item (`.tctl.joyh` handle, visible only while editing; `touchGeometry` turns its offset/size into `Input.joyRest` / `joyRadius`, x clamped to the left 40% where the floating stick lives), size slider 0.7-1.4, opacity, Snap, Reset to default, Save/Cancel. Saved per device in localStorage `rth3_hud_v1` with v = 7. Reached from Pause -> "Arrange controls" and Settings -> Touch -> HUD editor.
- **Training mobs (Task 3) — why the owner saw none:** `range.js installRange` only spawned the pen once `flags.rangeOpen` (set when training quest 9's 'rangeMobs' step starts) or `trainingDone`, and only within 42 m of the range, so quests 1-8 had zero mobs anywhere. Now from quest 1: 3 roamers (ROAM centre x 38, z 45, r 7, between Echo Rock and the range) + 2 in the pen (4 within 42 m). Same gloomling Enemy (no new meshes/textures), 0.9 scale, violet emissive on its own material, ~10 HP, speed 1.1, 0.5-heart hits, 1 XP. Passive (wander only, no aggro / hits) until the 'strike' lesson (quest 7) is reached (or rangeOpen / trainingDone); `wander()` drives idle/passive movement. Roamers respawn after 15 s when the player is > 16 m from their zone. Minimap: orange dots for practice mobs + a faint rim dot toward the nearest one during training. Combat-lesson marker now skips rangeMob (`story.js`). Disposed with g.enemies on teardown (levels-flow.js:42).
- **Files:** js/ui.js, js/tactical.js (new), js/input.js, js/game.js, js/main.js, js/range.js, js/story.js, css/game.css (HUD v7 block at the end), index.html, tools/tests/mobctl.mjs (v7 checks), tools/tests/trainmobs.mjs (new).
- **Tests (headless Chromium + SwiftShader, LOW; NOT the owner's Firefox / AMD iGPU or Moto G):** node --check on every game/dev/js file. `tools/tests/mobctl.mjs` (now 22 checks) PASS at 800x360, 915x412 and 740x360, 0 page errors: at 800x360 every v7 button is within 4 px of the mockup centre (attack 742,236 r32 · jump 600,231 r28 · block 556,268 r21 · roll 648,268 r21 · favourites 684,236 / 698,197 / 736,178 r18), lowest control 61 px above the bottom, joystick 95/151; ROLL label, ATTACK 'tap · hold = menu', block border cyan; tap = Strike with no menu; hold 420 ms -> timeScale 0.1, 'TIME SLOWED', canvas saturate filter, `hurt()` refused; slide to Bass Drop + release fires only bassdrop and restores time 1; release on nothing fires nothing; 11 owned attacks -> 8 slots incl. More >; tap enemy -> locked + reticle shown, tap empty -> cleared, target dies -> cleared; editor drags the joystick (+57/-33 px), Jump 130% (56 -> 73 px), saved v 7, survives a reload, Reset -> default; dialogue clear of controls (740: 159..467 px); loadout swap + Clear completed + desktop 1366x768 bar unchanged. New `tools/tests/trainmobs.mjs` PASS: at quest 1 ('move'->'bow') 3 roamers + 2 pen mobs exist, all visible, all passive, wander (~3 m in 5 s), 10 HP, speed 1.1; pen fills to 4 near the range; standing in the pen for 4 s costs no hearts; still passive in the controls quest; active (passive 0) from the 'strike' lesson; the 'combat' lesson marker points at a field mob, not a practice mob. Screenshots looked at: outer meadow (violet mobs + orange minimap dots), range pen, HUD, tactical ring. `verify.mjs start` OK (meadow, LOW, 927 meshes (was 906: +5 small mobs), notReady 0, only blocked-network errors). `verify.mjs levels` 3/41/104/210/369: 0 errors, path step <= 0.04, LOW tris 156-186k, texture 294-311 MB (unchanged). `verify.mjs ctxloss`: round 1 reloads whole back to play (meadow, LOW); round 2 did not reach play within the 180 s wait (state 'boot', ctx not lost) - same as noted in earlier entries (round 2 is too slow under SwiftShader here), not caused by this change (the first reload runs the same new code and comes back).
- **Open:** owner check on the Moto G (thumb reach of the 21 px-radius Block/Roll, whether 61 px clears his nav bar, hold timing 250 ms) and Firefox desktop (canvas CSS filter while the menu is open costs a little GPU on weak iGPUs; only while open). Tactical ring labels are small (7-8 px at 360 tall). Charged attack (hold) no longer exists on touch (hold = menu); keyboard / pad keep it. Next build is still the Sunken realm art pass + real swimming.

## 2026-12-10 ~6:05 PM PT (Hark): MOBILE CONTROLS RETHINK built + published to /game (owner log 102 b-f); 80% rule (owner log 103)
- **Rule change (owner 2026-12-10 5:36 PM PT):** "HARD STOP AT 80% DAILY, UPDATE DOCUMENTS AND READMES AND PUSH THE GAME TO MAIN ON /game not /dev". Replaces 90% everywhere.
- **HUD v6 (HUD_VERSION 5 -> 6; old saved layouts reset once).** Touch: no bottom tray (`body.dev-touch .hotbar{display:none}`); desktop bar unchanged. Right-hand arc from `ui.js touchDefaults`: ATTACK corner (A = clamp(u*.17,56,68)), BLOCK at 180° (0.9 A, hold, always shown), DASH 135°, JUMP 90° on ring R1; outer ring R2: LOADOUT (92°) + quick skills `skill1..4` (= hotbar slots 2-5 via `QUICK_SLOTS` / `Input.touchSkillSlots`); INTERACT (contextual) outside the arc at ~168°. Bottom band `--tbot` = safe-area + clamp(u*.245,88,104) (88 px at 800x360). Joystick rest: x = clamp(u*.265,90,120), y = H - max(bot+RAD+8, u*.42) → (95, 151 px above bottom) at 800x360. Removed dead touch buttons BOLT + MIC from index.html.
- **Loadout:** `UI.openLoadout()` (modal "Quick skills", class `loadout`) lists every owned card in s.cards (except Strike), tap a slot then an attack; `UI.setQuickSlot(i, card)` swaps with wherever the card was; writes `s.hotbar` + `g.save()`, so the desktop bar mirrors it. `UI.updateTouchSkills()` (called from updateTouchContext ~10×/s, writes only on change) draws icon, cooldown (`--p`), potion count. An empty quick slot opens the picker.
- **Dialogue (touch):** CSS vars `--dlg-l/--dlg-r/--dlg-b` from applyTouchLayout: between the joystick and the arc on the band; if < 300 px fits, it starts at the left edge over the idle joystick (never over a button). `body.dlg-open` dims the quest tracker.
- **Quests:** Journal "Clear completed (N)" → `UI.clearCompletedQuests()`: `s.qCleared[title]=1` + `s.qHideDone=1` (questTracker in quests.js drops done lines); "Show cleared (N)" undoes. Progress untouched.
- **Top-right icon row on touch:** 2 rows of 5 at 34 px (was 3 rows of 4 at 38 px) so the arc fits under it.
- **Files:** js/ui.js, js/input.js (skill4 mapping), js/quests.js, js/icons.js (`plus`), css/game.css (HUD v6 block at the end), index.html, tools/tests/mobctl.mjs (rewritten: 11 checks, exits 1 on failure).
- **Tests (headless Chromium + SwiftShader, LOW; NOT owner hardware):** node --check on every changed JS. `mobctl.mjs` 800x360: all 11 checks pass, 0 page errors (controls min 88 px above bottom; joystick centre 95 px / 151 px; attack 61 px, block 55, jump 50, dash 47, skills 41, loadout 34; dialogue 159..524 px, 88 px up; loadout slot 1 shockwave → bassdrop, saved, survives reload; Clear completed 12 → 9 quests, 0 done, survives reload; desktop 1366x768 tray 8 slots, slot 2 = Bass Drop). 915x412 and 740x360: all 11 checks pass too. `verify.mjs start` OK (meadow, 906 meshes, notReady 0). `verify.mjs phonehud` (FORGE=1): no offscreen buttons, 0 page errors. Screenshots: tools/tests output dirs in the Hark sandbox only (not committed).
- **Open:** owner check on Moto G (thumb reach, sizes) and Firefox desktop; the quest tracker's hint line can sit under the idle joystick on 360 px tall phones (translucent; Clear completed shortens the list); the HUD editor has no per-button "hide" yet. **Next: the Sunken realm (Realm 5) art pass + real swimming — the worker branch hark/sunken was lost and it is still NOT built.**

## 2026-12-10 ~8:40 AM PT (Hark): branches cleaned, controls rethink + Sunken in progress (owner log 102)
- Remote has only main; 32 unmerged branches saved as archive/* tags. Workers use local worktrees /workspace/work/wt-* on hark/* branches; Hark merges, publishes, pushes, deletes. In flight: hark/hud-redesign (mobile controls rethink, quest Clear completed), hark/sunken (Sunken realm). See README row 102 for the owner's exact words.

## 2026-12-10 ~8:40 AM PT (Hark): pool/Underground fog stuck teal fixed (owner log 101)
- w.fogBase re-read every frame when not under/in cave; underwater fog applied pre-render while under; cave.js uses w.fogBase; player.js camera skips pool box when world.cave.under(y). Test: verify.mjs MODE poolexit.

## 2026-12-10 ~8:25 AM PT (Hark): mobile controls raised (owner log 100)
- New --tbot bottom band (safe-area + clamp(u*0.14,48,58)) used by joystick, buttons, tray, dialogue; HUD_VERSION unchanged. Test: tools/tests/mobctl.mjs. Known pre-existing: dialogue box partly covers quest checklist at 360 tall.

## 2026-12-10 ~8:15 AM PT (Hark): cutscene captions above Next/Back, nobody inside furniture (owner log 99)
- css: .cs-nav sits in the bottom letterbox bar; .cs-sub raised. game.js unclipCut() runs from story.js Cutscene.next/update/finish. Studio chair collider; story.js studio positions moved to hx+6.35, hz-8.75. Open in parallel (Hark workers 2026-12-10): pool underwater look sticking after surfacing, mobile controls higher, Sunken realm swimming + art.

## 2026-12-09 ~11:30 PM PT (Hark): owner answers built + published — Dragon 80,000,000 HP, store gear wears, Keeper + Shardwright, stripe-webhook redeployed

Owner 10:56 PM PT (README owner log 98). Published to /game and pushed to main (standing rule).
- **Supabase/Stripe:** Hark signed in to both (contact@lilsynn.com; Stripe account "LIL SYNN GAME", dashboard seen in LIVE mode, nothing changed there). Scoped Supabase token "Hark deploy" (lilsynn-games only: Edge Functions RW, Auth config RW, project settings R) is in Hark's vault. `stripe-webhook` redeployed via the Management API → v4, verify_jwt false; unsigned POST answers 400 "bad signature" (alive). Auth uri_allow_list already had /game/, /game/index.html, /game/dev/, /game/dev/index.html.
- **Dragon:** levels-flow.js DRAGON_HP [22564103, 26666667, 30769230] (= 80,000,000), DRAGON_DMG_SCALE 80,000,000/780 on the boss target (realm1.js ShadowBoss target.dmgScale, applied in game.js damage(); opts.wish skips it). Fight length unchanged; damage numbers use toLocaleString.
- **Store gear durability (durability.js):** equipped store gear is in duraItems as `s.<id>` (boosts/cosmetics excluded); weapons wear on landed strikes, the rest on hits taken; broken = no stats (gear.js already skipped `s.` keys); repairs SYN only ×2 (DURA.storeTier, PROPOSED); repairAll() + Merchant "Repair everything" row (action repairall); Forge rows hide the hearts button for store items.
- **Keeper / Shardwright (levels-flow.js):** see README 4.6 / 4.9 "Built" notes. Talk 1/2/3 state saved per level (lvl `keeper<n>t`, `shard<n>t`). Misdirection on every 3rd Keeper level (L.n % 3 === 0): a fake path + a wrong-way clue. Shardwright portal is a one-way shortcut to 5 m before the exit.
- **Tests (headless Chromium + SwiftShader, LOW, NOT owner hardware):** node --check all; verify `finale` (Mirror → Dragon, bar 80,000,000 / 80,000,000), `durability`, `start` OK; new tools/tests/keeper-gear.mjs (Level 83): all beats fire, portal moves 155 m to 5 m from the exit, store wear + repair-all 8 SYN, broken store item gives no stats, 10 dmg on the Dragon → 1,025,641; 0 page errors.
- **Still open:** meadow revisit (owner didn't answer: it stays for now); bow recovery "happens in training" (owner): check README 3.4 training scene vs the reunion line "He holds out the yellow bow…" and the UNRESOLVED comment in reunion(); owner hardware playtest; next build = Sunken realm art pass + real swimming.

## 2026-12-09 ~11 PM PT (Hark): PUBLISHED to /game — owner rule "always push to main on /game"

Owner 10:47 PM PT: "always push to main on /game and hard stop at 90% daily usage, update documentation and the readmes and commit and push to main on /game, not /dev" [superseded by owner 2026-12-10 5:36 PM PT: the hard stop is now 80% daily, README owner log 103]. This supersedes the "do NOT run tools/publish.sh until he says so" lines in the two entries below.
- **Done:** `bash game/dev/tools/publish.sh` → game/ now carries everything from README owner log 95 + 96 (new modules cards, durability, forge, gear, hearts, loot, npcquests, progression + 15 changed files). README owner log row 97, WORKLIST and NEXT_LLM_PROMPT updated.
- **Checks:** node --check on every game/dev/js file (0 failures). Headless Chromium + SwiftShader (LOW, 800x360; NOT owner hardware) `verify start` on /game/dev and on the published /game (path-swapped copy of verify.mjs): meadow, 906 meshes, notReady 0, 0 page errors (only the blocked Supabase/CDN requests).
- **Still open for the owner:** decisions listed in the entry below (meadow revisit, store gear wear, Dragon HP 80,000,000 vs 780, bow-recovery scene), redeploy Supabase `stripe-webhook` with Verify JWT OFF, Moto G + AMD Firefox playtest of the now-live build.
- **Next to build (Hark recommendation, in order):** (1) Sunken realm art pass to training quality + real swimming instead of on-foot stand-ins (reuse Player._swim / w.swimZones from Lesson 12); (2) Skybound gliding, Shadow City driving; (3) cosmic + kingdom art passes; (4) LOW triangle budget (140-192k active vs 150k target: LOD/instancing/treeline, no cuts); (5) concert stage + secret worlds (README 5.5); (6) small: continuous menu vortex spin, mirrored Christmas Tree Lane sign, Cat jump clip, ragged vine ivy, demon boss under Dayton; (7) /game/admin (NOT IMPLEMENTED).
- **Rule:** stop at 80% daily usage (owner 2026-12-10 5:36 PM PT; was 90%): save docs, publish, push to main, then stop.

## 2026-12-09 afternoon (Hark): finale softlock, Level 2 night, store gear, SYN hole, durability + repair, cleanup — dev only, NOT published

Owner playtests /game/dev first (do NOT run tools/publish.sh until he says so).
- **Commits (in order):** 8170350 Enchanted Meadow (Level 0) revisit from the Pink Whale for finished-training saves + finale counts only placed reachable hearts and names where the missing ones are (js/hearts.js); levels/visits free their textures+materials · 7ee3e2b Level 2 Quiet Grove no longer stalls at night (night mobs ignored) · 5d31258 finale order per owner canon: The Mirror first, then the Purple Dragon (bar shows real 780 HP), crown, reunion, concert, credits → title · fc711e4 one owner per online event (no double "Which progress?" dialog) · 62b47b2 free-SYN hole closed (cheat SYN device-only, earn back-off at the daily cap, Merchant buys confirmed by rth_spend, pay(undefined) refused, shop test mode only with LSSHOP_CONFIG.test, stripe-webhook skips test events) · 0587d6a equipped store gear + boosts change gameplay (js/gear.js) · f411217 gear durability + repair (js/durability.js, Repair tab at the Forge and the Merchant; phone: 6 tabs on one row) · 774e15e cleanup (FX.ring one material per colour, Keeper lantern light made once, projectiles cleared on teardown, enterRealm1 uses the shared levels-flow teardown, narrow-desktop music pill under the icon row, Codes label) · 3f5047b day/night pill moves under the music pill on narrow desktop (found in the regression) · docs commit (this entry).
- **Durability (README 6.9), all PROPOSED:** weapons lose 0.25% per strike that lands (~400 hits), Neon Hoodie + Pink Aviators 0.5% per hit that gets through (~200 hits); warning toast at 20%; broken (0%) = no stats (weapon strikes like bare Notes, hoodie gives no block) but is never deleted; repair to 100% at the Forge or any Merchant: 1 SYN per 10% missing or 1 broken heart per 5% missing, ×1 (item Lv 1-10) / ×2 (11-20) / ×3 (21-30); SYN repairs go through the server-confirmed spend. Paid store gear does NOT wear (owner to decide). Old saves start at 100%. Numbers: js/durability.js DURA.
- **Every PROPOSED value open for the owner:** (1) the Level 0 meadow revisit from the Pink Whale (8170350); (2) store stat caps (js/gear.js STATS: damage/magic 60%, crit 40%, block 50%, dodge 25%, speed 40%, card cooldown −40%, mana regen 100%, XP 50%, heart-trade SYN 50%, pickup 100%, +5 max hearts, dash −50%, block cap 75%) and the readings in js/gear.js PROPOSED_EFFECTS (stamina → dash, store weapon = best Merchant weapon × value, chain lightning, lifesteal, burn, mounts, Double Hearts, Revive, Skeleton Key, Guardian Elixir, elixir heals, items for Her/him); (3) the durability numbers above.
- **Owner decisions needed:** (a) does the meadow revisit stay? (b) should paid store gear wear? (c) Purple Dragon HP: design 80,000,000 vs 780 built (README 14 q6); (d) the bow-recovery scene (duck has the bow; "He picks the yellow bow up…" stays removed until confirmed, README row 69).
- **Owner action:** redeploy the Supabase Edge Function `stripe-webhook` with **Verify JWT OFF** (62b47b2 changed it; test-mode events are skipped unless RTH_ALLOW_TEST_CREDIT is set).
- **Tests (headless Chromium + SwiftShader, LOW, NOT owner hardware; tools/tests/verify.mjs):** all 0 page errors. `durability`: wear 100→99.75 per landed strike, hoodie 99.5 after one hit, broken blade 25→9-11 dmg (still owned + equipped), broken hoodie block 0.165→0, Merchant repair 20 hearts / 10 SYN, Forge tab 4 buttons, repaired 100, saved s.dura; phone shot: 6 tabs on one row. `cleanup`: 50 rings in 2 colours add 1 material; teardown to Realm 1 clears projectiles (disposed), bossFight.reset() called, 2 companions, Keeper on, keeperL lights 1 after L1→L2→L3→L1. `deskhud` 800×600 mouse: music pill clear of all 5 hearts, the stats and the day/night pill (before: covered hearts 2-5); 1000 px still on the top row. `start` ok (meadow, LOW, notReady 0, 906 meshes). `ctxloss` 2 rounds, back to play. `levels` 3/21/50/104/170/250/330/369: 0 errors, path step ≤0.04 m, draw 64-133, active tris 140,677-191,549, meshes 121-481 (active 73-180), textures 71-75, texMB 293.8-311.1. `levelchain` 3→4→5→4→3: mats 84/74/96/74/84, texMB 293.7-293.8 (no growth). `meadowvisit`: level 369 → meadow (tris 180,056, texMB 319.9) → back: mats 71→71, texMB 311.1→311.1, visit gone. `grovenight`, `finale` (Mirror then Dragon, 780 HP bar, credits → title), `netevents`, `synhole`, `storegear`, `grind` all as before. `phonehud` 800×360 touch + FORGE: no overlaps, nothing offscreen.
- **Not done:** owner hardware (Moto G, AMD Firefox) not measured; LOW triangles still above the 150k budget in most levels (140-192k active).

## 2026-12-09 (Hark): owner's 10-item request (README owner log 95, design 6.21) — dev only, NOT published

Owner will playtest /game/dev before publishing (do NOT run tools/publish.sh until he says so).
- **Commits:** ab79acc swim camera (#10) · f9757eb dialogue NEXT/BACK/SKIP (#9) · 6d3586d smaller touch buttons, attacks on the tray (#1) · 9a5e0ed Block, Forge, cards, loot, progression/+2 gate, class at Lv 10, NPC quests, Merchant forge cards, save v2 (#2-#8) · docs commit after it.
- **Status words:** #1 #9 #10 IMPLEMENTED in sandbox only. #2 #3 #4 #5 #6 #7 IMPLEMENTED in sandbox only (headless). #8 PARTIALLY: Merchant sells forge cards now; premium-store rows written in docs/FORGE_STORE_TODO.md, NOT run (no Supabase/Stripe change).
- **New modules** (in index.html mods list): js/cards.js (new attack/class cards, card items, card level math), js/forge.js (Forge panel, forge attempt, Block stats + bubble), js/loot.js (drop table + loot pickup), js/progression.js (XP curve, recommended levels + gate, class choice, mana regen, camp respawn), js/npcquests.js (Wanderer + 9 traveler chains, fetch/hunt, bounties).
- **Touched:** player.js (swim camera), ui.js (dialogue pager, cutscene pager, HUD v5 sizes, hotbar card levels, Merchant forge cards, Cards & Gear gear/block), story.js (cutscene review hold, portal level gate, Wanderer quests), game.js (useCard split into _baseCard/_newCard with mana + levels, hurt types + block/shield/class def, loot, XP scale, pause → The Forge, merchant fcard/mpotion, weapon mesh map), input.js (actions block (R / RB / touch) + forge (K)), save.js (SAVE_V 2 + migrate()), entities.js (loot pickup templates + life), levels-flow.js (gate + retry spot, camps on cleared levels + respawn, NPC givers), main.js (class check on load, realm1 givers, portal gate), online-ui.js (premium store forge card → pouch), icons.js (anvil, bow2, fcard), index.html (workbench icon, BLOCK button, mods), css/game.css.
- **Tuning values (all PROPOSED):** README 6.21 "Tuning" lists every number (forge 95% −7%/lv min 30%, cards +10/+20/+40 ×3 max, costs 4/5/3/4 × level, drops, XP 10+8(L−1), mob XP ×(1+(n−1)/20), rec level 1+floor((n−1)/3.75), gate rec+2, regen 1.5/s, respawn 45 s / 20 m, Lightning 6 mana, Merchant 15/40/100 SYN + mana potion 3).
- **Tests (headless Chromium + SwiftShader, 800×360, LOW; tools/tests/verify.mjs):** `swimcam` (camera y follows 1.58 → −4.3 as he dives to −6.16, never in the surface band, tint on), `dialog` (back/next/skip in box + cutscene, chains run every callback, phone shot), `phonehud` (+FORGE=1: no button overlaps the tray, nothing offscreen, Forge on phone), `systems` (save v2, forge ok/fail/cards, block −30% melee / −35% magic / dodge, shield, loot pickups, gate, class screen → Ranger, card cooldown by level, Merchant forge card, Wanderer fetch chain), `grind` (Level 6 giver + hunt progress, 2 camp mobs respawned after 47 s, next level blocked with retry spot and Shadow Man's grind line), `start` OK, `levels` 3 / 9 / 50 OK (0 errors; draw 87 / 61 / 64, 294 MB textures, unchanged), `ctxloss` round 1 reloads whole; round 2 exceeds the 120 s shell limit here (same as before, not a regression). Every changed JS file passes `node --check`.
- **Owner decisions needed:** (a) gate strength for saves already deep in the game (a Level-50 save at player Lv 8 must grind to Lv 16 before Level 51; levels already cleared and Whale replays are never gated); (b) Block numbers are applied only WHILE blocking (Overall Defense is not a passive) — confirm; (c) forge fail keeps the item's level (no downgrade) — confirm; (d) hearts used at the Forge = the broken-heart bank shared with Merchant trading; (e) NPC quest lines are PROPOSED wording; (f) premium store prices in docs/FORGE_STORE_TODO.md; (g) durability/repairs still not built.
- **Known:** ~~at 800 px wide in desktop (mouse) mode the music pill covers the 5th heart~~ FIXED 2026-12-09 afternoon (774e15e + 3f5047b).


## 2026-12-09 ~2:45 AM PT (Hark): quests everywhere, Shadow Man escort + controls, the Underground, Lightning Bolt, target range, play-as-Cat side quests, ROSIE, pause-menu codes

Owner 1:49 AM PT (README owner log 92, verbatim there) + 1:56 AM add-ons (93 ROSIE unlocks everything, 94 Codes in the pause menu). All built and pushed; design in README 6.16-6.20.
- **New modules** (all in index.html mods list): js/quests.js (quest tracker HUD, 12 TRAINING_QUESTS, per-level required quests), js/cave.js (the Underground: field/floorAt/constrain/camClamp, built on enter + disposed on exit, Storm Sanctum scene), js/lightning.js (attack 2), js/range.js (target practice + mob spawner), js/catquests.js (Cat's bed, 3 play-as-Cat mini maps).
- **Touched:** story.js (controlsLesson replaces look+run, newLessons range/rangeMobs/dive/cavern/bolt/rangeBolt before cello; quest intro cutscenes; escort(); tracker; old-save redirect NEW_REQUIRED), game.js (lightning card + G key, ROSIE -> masterUnlock, pause Codes + Leave Cat quest, save() never stores a cave/cat-map spot, interactables flagged cave only show underground, gold quest beam, giveLightning), world.js (groundAt/collide hand over to the cave below cave.top), player.js (jumpMul, headH, cave camera clamp, no swimming underground), meadow-property.js (pool 6.5 m + hidden passage), meadow.js (range build + clear zone), levels-flow.js (setupLevelQuests, exit gated on all quests, Cat bed by the Merchant, npcTalk/obelisk/levelChest events), secret.js (catQuestsDone also needs the 3 Cat quests), input.js (attack2: G; touch BOLT button), ui.js (lightning card, BOLT touch slot), icons.js (bolt, paw), audio.js (zap, thunder synth sfx), css/game.css (tracker).
- **Tested (Firefox 1466 under Xvfb, llvmpipe, LOW; tools/tests/quest.mjs + quest2.mjs):** training boot at the controls quest (tracker, prompts), pool depth 6.5, dive -> hidden passage prompt -> Underground (cave renders enclosed, ~37 active meshes with the meadow off), walk the tunnels, Storm Crystal scene -> lightning unlocked in hotbar 2, 3 shards broken by bolts, exit at the range, mobs spawn, bolt kills count, all 3 Cat mini maps start + leave (reward saved), ROSIE, Level 4 shows 3 required quests with the exit closed. 0 new console errors (only the blocked supabase audio). Chromium verify start OK; ctxloss/levels: see WORKLIST.
- **Not done / next:** owner playtest on AMD iGPU Firefox + Moto G (FPS in the Underground and the Cat maps not measured on real hardware); Shadow Man quest lines are PROPOSED; saves that finished training before today never visit the Underground (no lightning unless they use ROSIE) - owner to decide if the meadow should be revisitable; the Cat walks a bit stiff as the player (the CAT rig has no jump clip).

## 2026-12-08 4:45 PM PT (Hark): STOP, owner said stop building

Where work stopped: 2f8a352 live (Firefox LOW post pass). Nothing half-done in code. Next AI: wait for owner's LOW retest + F3 overlay before lag work; then WORKLIST top line. README owner log rows 85-89 added.

## 2026-12-08 4:20 PM PT (Hark): Firefox LOW takes the HIGH render path

Owner 4:16 PM PT: after 83b13af the garden draws on HIGH but NOT on LOW (Firefox, AMD iGPU), and HIGH is very laggy. HIGH renders into an offscreen RTT and applies image processing as a post pass; LOW drew straight to the canvas with image processing compiled into every material. Fix (gfx.js ensurePost): Firefox with post off now adds one ImageProcessingPostProcess (`G.ffIP`; applyByPostProcess = true; no bloom/FXAA/glow), so LOW uses HIGH's structure for the cost of one full-screen pass. Verified in real Firefox (Xvfb, ff.mjs): LOW and HIGH both draw the meadow. Chromium/other browsers unchanged. Next: owner retests LOW; if still laggy, get F3 overlay numbers.

## 2026-12-08 8:30 AM PT (Hark): Firefox/AMD "empty meadow" (sky + ground only, no characters/house/garden), fix attempt

Owner 8:17 AM PT screenshot: lesson 1, sky + ground only, no player/girl/house/garden, no diag panel. Same as old README log #18. Real Firefox now runs in the sandbox (Xvfb + llvmpipe, tools/tests/ff.mjs; `xvfb-run -a node ff.mjs`, env PRESET/LESSON/SAVE/LOSE/URL) and draws the garden fine, so not reproduced. Pattern fits "PBR materials never ready" (Babylon silently skips them; custom-shader sky/ground still draw). Suspect: the env ReflectionProbe was a mipmapped FLOAT cube RT. Changes: probe now 8-bit (gfx.js createEnvProbe); main.js not-ready watchdog: if >15 visible meshes stay not-ready for ~9 s in play it shows the diag panel with stuck material types and drops the env probe. Chromium verify could not run (browser cache gone); Firefox meadow HIGH verified.

## 2026-12-08 5:55 AM PT (Hark): HOTFIX stale module mix (cache-bust list)

Owner 5:50 AM PT "still same issue" (empty garden). Live check: Cloudflare still served the old fresnostreet.js (max-age 4 h). index.html's cache-bust import map listed only 21 of 38 modules; the 17 newer ones (fresno, fresnostreet, realms, yale, dayton, levels-flow, levels-data, meadow-*, biomes, cryptids, daynight, secret) loaded unversioned, so Firefox ran a stale mix. Now every js/*.js except intro.js is in the list. RULE: when adding a new js module, add it to the mods list in index.html. Verified start + Fresno spawn.

## 2026-12-08 5:35 AM PT (Hark): HOTFIX black screen in Fresno (ICE CREAM)

Owner 4:59 AM PT: "its fking blank" (Fresno black, meadow empty on his Firefox/AMD iGPU). Cause: js/fresnostreet.js cloned a mesh per 200 m chunk per object type (~9,000 meshes, each with unique geometry + its own instance buffer) and broke the GPU memory rule; headless Chromium crashed after ~5 s of play too. Fix: one mesh per type (13 total, names fs_<type>), thin-instance buffer refilled with only nearby chunks when the player moves 24 m (tall things out to ~460 m, LOW 300; small things 200 m, LOW 120). Verified: icecream (3 spots, 0 errors, ~1,200 drawn objects), a 10 s real-time play at spawn without crash, start. Not yet run: ctxloss, levels. Owner still needs to confirm on his hardware. Known: the CHRISTMAS TREE LANE sign text renders mirrored from the spawn view (pre-existing).

## 2026-12-08 4:45 AM PT (Hark): real Fresno street objects (Mapillary) + cheat code ICE CREAM. Published.

**Owner 2026-12-08 4:34 AM PT: "make it playable by cheat code: ICE CREAM", then "push all to main on /game".**
- `js/fresnostreet.js` + `assets/data/fresno-street.json` (2.3 MB, made by `tools/gen-fresno-street.py` from a Mapillary Graph API pull kept OUTSIDE the repo with its token): every detected utility pole (47,835), street light (13,118, glowing cobra heads), traffic signal (1,909), stop sign (2,080), sign post (17,249), hydrant, mailbox, bench, trash cart (black/blue/green), driveway apron (28,357) across the whole map, west side included, at real positions (pushed off the asphalt, deduped). Hand-built stand-in looks, no textures, thin instances per 200 m chunk, tall things stream further out than small things; poles/posts/hydrants collide. Replaces the fake every-55 m lamps on major roads. LOW: half the carts, no manholes.
- Credit: Mapillary CC-BY-SA 4.0 in the on-map attribution line and the end credits.
- Cheat code ICE CREAM (typed with or without the space): from the title, drops you straight into Level 1002 (Fresno) on your save; also opens the Fresno button on the Pink Whale map. Marks the save as cheated like FRESNO.
- verify `icecream`: code -> 1002, 142,689 instances in 1,130 chunks, ~1,250 drawn near the player, 0 errors (SwiftShader, not owner hardware).
- Next: per-house look from the nearest Mapillary photo (text attributes) block by block from Yale; Belmont trailer start; demon boss under Dayton.

## 2026-12-07 7:15 PM PT (Hark): Fresno map render fix + 605 E Yale + Blue Elephant shield. Published.

**Why the Fresno screenshots were "black": the map itself was broken, not the camera.** Every chunk mesh in js/fresno.js was a `clone()` of one template that shared its geometry; with thin instances, clones sharing one geometry drew each other's instance buffers, so walls/trees/roofs came out as a few giant stretched slabs and the streets looked empty. Fix: `makeGeometryUnique()` per chunk mesh. Also: road/rail/canal ribbons were back-face culled from above (now two-sided), the map had no ground past the level's start terrain (added one flat base ground over data.bounds), and the forced night was near-black (new `w.nightLift` moonlight in js/daynight.js, used by 1002). Street HUD now prefers Van Ness within 25 m. Unused `fresnoProps` deleted from secret.js. Pink Whale map opens with cheat FRESNO/TRAILERPARK even before the whale is earned (cheat used to be blocked by "joins you after Level 15").

**605 E Yale Ave (README row 81): IMPLEMENTED (headless-tested), owner to confirm house + line.** js/yale.js. House = data.special.yale605 (building 24354; door on the side facing the address point, south toward Yale). Door: one 256x512 DynamicTexture, heart carved with "Autumn" and "Logan". Bay window with warm light; the Girl rig stands in it looking out, hair recoloured copper red from a runtime copy of her albedo (built only in 1002, disposed on leave; a few dark dress pixels also turn red: tune later). Blue eyes NOT done (the eye texels are not separable in the atlas). Knock (interact `yaleDoor`) -> cutscene: door opens, she hugs him, "I love you." (owner's words, nothing else invented), first time she gives the stuffed blue elephant. Save: `s.flags.blueElephant`, `s.gear.items`, `s.gear.shield`.

**Blue Elephant shield (optional): IMPLEMENTED.** game.js `elephant()`: +1000 damage on every hit; incoming damage halved (= "magic + all-element resistance", PROPOSED reading); anything that hits him within 4.5 m takes 4000 (reflect); speed x1.4 ("+40", PROPOSED as +40%); never drowns (player.js swim); flight: hold Jump in the air to rise (ceiling 140 m), release to float down, Crouch to drop. Equip/Take off in Cards & Gear. Sky mobs (yale.js `skyMobs`, entities `ufo`, `skycrawler`): up to 4 spawn only while he is >14 m up in 1002, follow his altitude, despawn 20 s after he lands.

**Tests (headless SwiftShader, not owner hardware):** verify `yale` (built, redhead, knock -> flag + shield, hit 1005 dmg, reflect 4000, 0.5 heart taken from a 1-heart hit, flight 0 -> 22 m in 4 s, 3 sky mobs at altitude, unequip speed back to 1), `fresno` 12 shots (01-10 + 11 Yale house + 12 girl), `start` OK, `levels` OK (13 sampled levels, 0 errors). `ctxloss`: round 1 reloads and plays; round 2 times out in this slow arm64 SwiftShader sandbox — identical result on the previous build (5bdbd10), so not a regression.

**Next:** owner confirms Dayton/Yale/home houses and whether blue eyes matter; house art up close (porches, windows, roof colours) is still boxes; check FPS of 1002 on Firefox PC + Moto G (LOW draws ~120-290k tris near Van Ness pines).

## 2026-12-07 6:05 PM PT: HARD STOP (86-90% daily usage). Where I left off, what to build next

**Live on main** (newest first): 0226e29 cheat FRESNO; 2f76088 README row 82; 4686039 real Fresno map + Dayton scene + /game/extra/mov; b53e68a biomes/cryptids/secret levels/hidden spell. This commit: verify `fresno` 10-spot shot list + `window.RTH_fz` test hook (named places) in js/fresno.js, docs.

**Fresno map (Level 1002, secret Easter egg, never needed to beat the game): PARTIALLY IMPLEMENTED**
- Unlock: Pink Whale shows "Secret: The Trailer Park" (1001) only when every Cat side-quest level is completed (levels-data catQuestLevels = rescue/rhythm goals, 74 levels, PROPOSED reading, owner question 3). Beating 1001 enters 1002. Cheat `TRAILERPARK` opens 1001, cheat `FRESNO` opens 1002 on the whale (0226e29, NOT headless-tested).
- Area (owner 5:26 PM): Belmont & Marks (Fresno High area) to Fig Garden to Van Ness & Shaw at least. Data box lat 36.746-36.814, lon -119.848 to -119.783 (~5.8 x 7.6 km). Origin N Van Ness Blvd at Shields (0,0), +z north, 1 unit = 1 m.
- Data: game/dev/assets/data/fresno-map.json (2.3 MB, ~700 KB gzip) from tools/gen-fresno.mjs. Inputs (not in repo, regenerate): OSM via Overpass mirror https://maps.mail.ru/osm/tools/overpass/api/interpreter (overpass-api.de was down) with highway/building/waterway/water/parks/rail/named shop|amenity|office|tourism|craft|healthcare|leisure; Microsoft GlobalMLBuildingFootprints, quadkey 023010323 (from dataset-links.csv at minedbuildings.z5.web.core.windows.net), filtered to the box. Command: `BOX=-119.848,36.746,-119.783,36.814 node tools/gen-fresno.mjs osm.json ms_fresno.geojsonl`.
- Contents: 6,895 roads, 35,020 buildings [x,z,hw,hd,ang,h,kind,front] (OSM outlines + 23,219 MS footprints with measured heights; kind 8 = MS house; front = street-facing side), 1,096 named places [x,z,name,cat,building], 127 parks/golf/cemetery, 112 rail runs, canals. special: dayton (building 14231, x105 z411), yale605 (building 24354, address point x28.4 z-1008.9, 14 m away).
- Runtime js/fresno.js: 400 m chunks of thin instances (walls, gable roofs, windows, bulbs, pines on Van Ness, yard trees, poles, lamps, road/water ribbons), streamed by distance every 0.4 s; parks one mesh (ear clipping); grid collision; HUD #fresnoStreet with nearest business + street; one re-lettered sign board for the nearest business (single DynamicTexture, GPU rule); 6-10 nightcrawlers walk near roads; attribution line bottom right (© OpenStreetMap contributors · Microsoft Building Footprints, ODbL). Home door = pickHome() (PROPOSED, x64 z2399).
- Measured headless (LOW, software GL): 0 console errors, 149-264k tris on screen, 296 MB textures (same as other levels), frame 14-57 ms, collision OK, goHome interact present.
- NOT real yet: wall colours, roofs, windows, porches, trees per yard, each house's actual look (no street-level imagery used). Businesses are signs on their real building, not modelled storefronts.

**Blocking bug for screenshots (NEEDS INVESTIGATION, first task next session)**
- verify `fresno`: page.screenshot times out (60 s) on this map; switched to canvas.toDataURL right after scene.render() -> images come out black/near-black (mean brightness 0-8) even with dn.setTime('day') and camera 20-160 m back. Try next: BABYLON.Tools.CreateScreenshotUsingRenderTargetAsync(engine, camera, {width:1280,height:720}); or engine preserveDrawingBuffer in test boot; or check whether the 1002 level forces night/fog (secretSpec tod) and whether the ground/sky render at all. Owner asked for 10 in-game visuals (6:01 PM PT) and visuals of the Yale house and the girl: not delivered yet.
- Shot list already in verify.mjs: 01_lane_sign, 02_vanness_pines, 03_canal, 04_side_street, 05_dayton_house, 06_fresno_high, 07_tower_theatre, 08_roeding_park (Chaffee Zoo), 09_lane_lights_night, 10_aerial. Add 11_yale_605 + 12_yale_girl once built.

**E Dayton Ave special scene (owner 5:26 PM): IMPLEMENTED in code, house PROPOSED**
- Second house on the left going east from Van Ness (north side), building 14231; door 'daytonDoor' (blue) + porch light, no marker. Interact "Knock" -> full-screen overlay: plays /game/extra/mov/EXTRA.mp4 if it exists (HEAD check), else /game/extra/mov/EXTRA.jpg placeholder. Esc/click closes. Folder game/extra/mov/ is outside publish.sh. Owner will drop the movie later (MP4 H.264).

**605 E Yale Ave (owner 5:33 PM): NOT IMPLEMENTED. Build exactly this (README owner log row 81):**
- Second house on the left going east from Van Ness on E Yale (near Fresno High). data.special.yale605 (confirm with owner).
- Door: carved names "Autumn" and "Logan" inside a heart (decal on the door; small DynamicTexture, built only in 1002).
- Window: redheaded girl, wavy hair, blue eyes, looking out (reuse character rig/materials; no new big textures).
- At the door: she hugs him, says she loves him (exact words: ask owner if he wants a specific line; do not invent beyond "I love you"), gives a stuffed blue elephant.
- Blue elephant = shield, strongest in the game, optional: +1000 damage, magic + all-element resistance, +40 run speed, reflect: when hit, the attacking mob/boss takes -4000 life; float (cannot drown underwater); lets him fly up into the air, where UFOs and Fresno nightcrawlers are (sky mobs needed).
- Wire into items/cards (like SPELL in secret.js), shield slot, combat damage hook (reflect), movement (speed, flight, float), save flag so it is given once.

**Other remaining work**
- Street HUD prefers nearby side streets over Van Ness on the lane (fix: weight Van Ness when within 25 m).
- Remove unused fresnoProps from secret.js.
- Run GPU rule checks for the FRESNO cheat path: verify start, ctxloss, levels, secret, houseflash.
- Owner to confirm: Dayton house, 605 Yale house, home house location; open questions 1-7 from 5:13 PM (realm worlds, landmarks, cat quests = 74 levels?, alien lesson words, hotel song, spell name, day/night in Meadow/training) plus carried-over ones in WORKLIST.
- Biome art on levels 12/15/44/48/86/126/167 not visually verified.

## 2026-12-07 5:45 PM PT: real Fresno map (Level 1002), Dayton scene, Yale spec
- js/fresno.js streams 400 m chunks of thin instances; data assets/data/fresno-map.json from tools/gen-fresno.mjs (inputs: OSM Overpass via maps.mail.ru mirror; Microsoft GlobalMLBuildingFootprints quadkey 023010323). Re-run: `BOX=-119.848,36.746,-119.783,36.814 node tools/gen-fresno.mjs osm.json ms.geojsonl`.
- verify mode `fresno`: page.screenshot stalls on this map; switched to canvas toDataURL, which comes out near-black (NEEDS INVESTIGATION: likely night lighting + camera inside a building, or post-process). No visual check done yet.
- NEXT: fix screenshots and review; street HUD prefers side streets over Van Ness (fix); 605 E Yale (data.special.yale605) door carving, girl, hug, blue elephant shield + flight/float (README row 81); remove unused fresnoProps in secret.js; owner to confirm Dayton and Yale houses and home house.

1. Sign me into SupaBase and Stripe.

2. *NOTE: A LOT OF THIS HAS BEEN DONE ALREADY. CHECK THE COMMITS AND UPDATE THIS DOCUMENT. THE README SHOULD BE UP TO DATE. CHECK ALL COMMITS AND PUSHES AND THE README. THERE IS MORE TO DO. IF YOU AREN'T SURE, ASK ME.

3. *Work note [superseded by owner 2026-12-10 5:36 PM PT: the hard stop is now 80% daily, README owner log 103]: Hard stop at 90% daily use, update the readme, update the handoff for another ai to take over, update all documentation with details, what's wanted and what's next. provide links and links to drive as it is here for history only, not as instructions.

4. You are taking over development of **ROAD TO HER**, a 3D single-player action-adventure browser game by the music artist **LIL SYNN** (owner: Jarred Gainer). Read this whole prompt, then `game/dev/README.md` (the design bible; it wins over any other doc), then `game/dev/BUILD_NOTES.md`.

> **2026-12-07 4:50 PM PT (Hark): URGENT training bug fix (README owner log 78). Published.** Owner screenshot showed training with no ground, walls or characters and the HUD shifted left: the scene after a repeated WebGL context loss. `js/main.js` watchContext now covers the canvas, saves and reloads on every loss (max 3 / 10 min), steps graphics down a preset from the 2nd loss, and blocks sideways page scroll. Tests: verify.mjs `start` (boot view) and `ctxloss` (simulated GPU reset x2). Owner hardware check pending. Biome / cryptid / secret Trailer Park work (owner 4:19 PM PT) is in progress, not yet published.

> **2026-12-07 2:30 PM PT (Hark): day/night cycle, live weather, night mobs, twilight flashbacks (`js/daynight.js`). Published.**
> - Owner 2:14 PM PT: day 1 hour → twilight → night (scarier mobs) → dawn/twilight with memory flashbacks (good times with her, then calling her stupid and feeling bad).
> - IMPLEMENTED: `DayNight` installed in `main.js` (`installDayNight`, wraps `game.update`). Captures each world's daytime look on attach and blends sky/sun(moon)/hemi/fog/exposure. Lengths `CYCLE` = day 3600 s, dusk 240, night 900, dawn 240 (last three PROPOSED). Weather sets per realm kit (`WEATHER`), lightning in storms. Night mobs `updateNight` (cap `nightMax`), cleared at dawn. Flashbacks `flashback()` use README 3.12/3.2 lines only (no new story); rotation index `s.flashI`. `realms.js`: fixed rain and per-level `L.night` look turned off (the cycle owns them). Dev hook `RTH_dn.setTime('night')`, `RTH_dn.setWeather('storm')`.
> - Test: `LEVELS=3,124 verify.mjs dn daynight` (phases, storm, night mobs, flashback lines). Not on owner hardware. Meadow/training excluded (PROPOSED).
> - Ask owner: twilight/night/dawn lengths; should the cycle run in the Meadow after training; should time pause in menus only or also cutscenes (now: pauses in both).

> **2026-12-07 ~10:30 AM PT (Hark): Levels 3-369, realm kits, bosses, guardians, Pink Whale, Level 369 finale. Published to /game.**
> - Owner 2026-12-07 9:38-9:42 AM PT: build the rest of the 369 levels (9 realms) with their own themes, as polished as training; README themes for all 369; Levels 1-10 easy, then slightly harder, never impossible; not every level has a boss, mobs everywhere; use the cast per the docs; Pink Whale is an airship; final level is a castle with the Purple Dragon; Keeper/Shardwright ability descriptions coming later today (build placeholders now); hard stop at 90% [now 80% since owner 2026-12-10 5:36 PM PT] daily use then update docs + push.
> - New files: `js/levels-data.js` (single source for all 369: realm table, per-level name/zone/weather/goal/mobs/camps/difficulty, story lines quoted from README), `js/realms.js` (layout start -> fork -> 2 lanes -> rest stop -> side pocket -> hub -> exit portal / arena; 9 kits; `buildCastle`; `ProcActor` guardian bodies), `js/levels-flow.js` (enter/teardown/complete, goals: reach, camps, hearts, plates, wisps, rescue kitten, lanterns, race, rhythm bells; travelers; Keeper + Shardwright hidden-cache beats; Pink Whale cutscene after L15 + world map; realm boss L41; guardian L21; L369 Dragon -> crown necklace -> The Mirror -> reunion -> credits), `tools/gen-levels-md.mjs` (writes README 5.6 from the data; edit the data, re-run). Changed: entities.js (14 new enemy kinds, dmgMul), realm1.js (ShadowBoss options + hands/rain/charge/sweep/summon; Level 2 finish goes to Level 3), main.js (installLevels, save area 'level'), meadow-scenery.js (buildTreeline colours option).
> - Save: `s.area = 'level'`, `s.lvl = { cur, max, done{}, intro{}, travel{}, items{}, whale }`; heart ids `L<n>_<k>`; `game.heartsInGame()` now includes all levels.
> - Measured (headless SwiftShader, 800x360, LOW): `verify.mjs levels` on 3,15,21,41,50,84,104,124,170,210,250,290,330,369: 0 errors, max path step 0.04 m, 46-87 draw calls. `verify.mjs levelflow`: L41 Shadow Man (Fear) and L21 tree spirit run attacks 15 s and finish (exit opens, done saved); L369 Dragon -> Mirror -> reunion -> credits finish; L3 exit loads L4 (save cur 4). Screens: realm starts are distinct (emerald forest, golden kingdom, pastel isles, neon city, ocean floor, teal temples, nebula, inverted violet, pink-gold crystals).
> - NOT owner-verified. Known gaps (PROPOSED next): art pass so every realm matches training quality (sea and cosmic starts look sparse; kingdom walls dark; cobble path pavers barely visible), real swimming/gliding/driving in their realms (on-foot stand-ins now), Keeper/Shardwright real abilities (UNRESOLVED, owner), secret worlds (README 5.5) NOT IMPLEMENTED, Dragon/Whale/Shardwright models use runtime placeholders, guardian bodies are procedural, Mirror uses a darkened LIL SYNN model, concert scene is a line + credits (no stage yet).

> **2026-12-06 11:40 PM PT (Hark): training grounds (combat ring + agility course), published to /game.**
> - Owner 2026-12-06 11:09 PM PT: "begin where the other LLM stopped" and "ALWAYS PUSH TO MAIN ON .../game FOR GAME". Standing rule from now: after a verified change, run `bash game/dev/tools/publish.sh` and push game/ + game/dev/ to main (this replaces "publish only when the owner says so").
> - The previous session's background branches wip-camera, wip-training, wip-art2 were never pushed to GitHub: that work is LOST (only wip-art, wip-map, wip-rooms-2 exist, all already merged or superseded).
> - New `js/meadow-grounds.js`: `buildCombatRing` (called at the end of meadow.js buildYard) and `buildAgility` (called after buildYard). meadow.js buildYard now only adds the post colliders (ringPostAngles); trainClear also keeps trees/grass/leaves off the ring sand and the course (groundsClear).
> - Combat ring (lesson area 20-29, all lesson positions unchanged): raked sand floor (own alpha-test texture), capped log posts, rope rails with jumpable colliders (top ~1.05 m; segments next to the bells are left out), WEST GATE added (posts near angle pi skipped) so the Star Wand chest at (-13, 57) is reachable, south timber gate with a hanging note/heart emblem (no text), 2 braziers (emissive flames, no lights), 4 plum banners, 2 straw dummies (decor, not targets), weapon rack, log benches, hay bales (stack standable), barrel, leaf litter.
> - Agility course (x 25.5..40, z 11.5..28, east of the vine wall): pictogram sign + flags, 3 log hurdles (0.6-0.76 m), a 5 m balance beam that follows the slope (ground override, 0.45 m step-on), 4 stumps 1.2 m wide, ~3 m apart, each 0.3 m higher, then a lookout deck +0.35 m with railings and a decor rope ladder. Optional free play: no lesson, no reward, no story (PROPOSED for the owner: a reward or timer?).
> - Measured (verify.mjs new mode `grounds`, headless Chromium + SwiftShader, LOW 800x360, NOT owner hardware): hurdles block a walk (z 14.15) and clear with jumps; beam walked end to end (mid y 2.35 = beam 2.33); stumps 1-4 and the deck each landed with one running jump (gaps 3.06-3.47, rises 0.3-0.35); east ropes block (x 11.26); south, north and west gates pass; 0 page errors. Sims climb/crawl/puzzle/swim identical to before. Cost (shots mode, 12 poses): meshes 871 -> 891, draw calls 297 -> 313 at treeline_south, verts 641k -> 649k, on-screen tris +0 to 8 percent. Shots: docs/shots/training_grounds_phone_2026-12-06.jpg.
> - Next: vine ivy ragged top edge + pool/loungers phone re-check (PROPOSED); open owner questions below are unchanged.

> **2026-12-06 12:05 AM PT (Hark): tearing fix + tree shadows + quality reload prompt, published to /game (owner go-ahead 2026-12-05 11:23 PM PT).**
> - Character tearing: PARTIALLY IMPLEMENTED. Skin weights smoothed (tools/character-pipeline/smooth_weights.mjs, 30 iter, alpha 0.6) on GIRL + SHADOW_MAN (ultra/high/runtime); LIL SYNN high re-transferred from runtime with a facing filter (retransfer.mjs) + arm-to-leg bridge triangles cut (cutweb.mjs). Measured with verify.mjs `tearing` mode (tris stretched >3x vs bind pose, Run): HIGH GIRL 199->27, LIL SYNN 1052->241 (Walk 491->147, Attack 702->195), SHADOW_MAN 2717->563; LOW (phone) SHADOW_MAN 1124->237, GIRL 199->27, LIL SYNN 24 (already clean). ULTRA run crashed headless (SwiftShader memory), so ULTRA files are smoothed by the same script but NOT measured. Residual stretch remains on Shadow Man Run/Attack and LIL SYNN high; new Hunyuan models (queued) will replace them. Shots: docs/shots/tearfix_*_2026-12-05.jpg.
> - Tree shadows on HIGH/ULTRA: IMPLEMENTED. gfx.js `addSceneryCaster` (preset flag `treeShadows`), called from world.js treeTemplate and meadow-scenery.js pine template. Measured HIGH: 7 tree templates (430 instances) in the shadow map. LOW/MEDIUM unchanged (blob shadows). Shots: docs/shots/treeshadow_on|off_high_2026-12-05.jpg.
> - Quality reload prompt: IMPLEMENTED. main.js `qualityReloadPrompt`: when the preset differs from the one the world was built with, a bar offers Reload (saves first) or Later; switching back hides it. Settings help text updated (ui.js). Shot: docs/shots/quality_reload_prompt_2026-12-05.jpg.
> - verify.mjs: new modes `tearing` (per-anim edge stretch + bone-pair culprits) and `treeshadow`; goto timeout 180 s.
> - Character models: owner sent 6-view art for LIL SYNN (2 arms only), SHADOW MAN (go-ahead), PINK WHALE, THE KEEPER, DRAGON, THE SHARDWRIGHT; generating on Hunyuan with a new account (in progress). Background branches in progress: wip-camera, wip-training, wip-art2.

> **2026-12-05 3:40 AM PT: handover to a new developer. Read `game/dev/README.md` → START HERE and `game/dev/docs/CREATIVE_DIRECTION.md` first.** Test harnesses: `game/dev/tools/tests/`. NOT in the repo (lived only in the previous agent's sandbox, now unavailable): title-art originals (`work/title-src/`), perf JSON logs, screenshots; title-art originals and cut-outs (31 files, ~70 MB) were uploaded 2026-12-05 to the owner's Google Drive (synovamedia@gmail.com, private): https://drive.google.com/drive/folders/1dLzMJj6GILNl5aPauz3ZqrbUKaO3dsHQ ; the intro video is in Supabase bucket game-media. `work/pw/...` paths below now mean `game/dev/tools/tests/`.

### NEWEST 2026-12-05 3:20 PM PT (owner 3:05 PM: "do models later - proceed to next")
- Models parked (LIL SYNN 4-view views uploaded on Hunyuan; 0 credits, multi-view is paid-only on that site; owner to choose later).
- Training redesign step 1 (TRAINING_AUDIT A), /game/dev only, NOT published. New `js/meadow-scenery.js`, wired in `js/meadow.js`:
  - Named flowers: morning glories (picket fences), passion flowers (arbor), peonies (east garden), jasmine (patio edge), red/pink/yellow/white roses (house beds + arbor rose garden). One atlas, one mesh, 1 draw call; count scales with preset (108 plants on LOW).
  - Mountain ring: far snow-capped blue range + nearer autumn foothills (rust/gold/evergreen), drawn at the far plane so it shows on every preset (2,576 verts).
  - Dirt road from the east to the garden gate (wheel ruts) + trails: porch to pool, porch to koi pond, Echo Rock to east hills, well to west hills (terrain vertex colour; trees/grass/flowers keep off them).
  - Autumn light: lower warmer sun, amber horizon, warm haze (old values in a code comment).
  - Status: PARTIALLY IMPLEMENTED. Headless SwiftShader LOW 800x360 renders: docs/shots/scenery_phone_2026-12-05.jpg (flowers, mountains, light visible; road not clearly readable from the test angles: NEEDS INVESTIGATION). Not checked on owner hardware.
- Next: swim/dive pool + Moon Pearl + air meter, crawl passage, vine climb check, stones-and-lever puzzle, separate training areas.

### NEWEST 2026-12-05 1:55 PM PT
- Owner asked for admin at game/dev/admin (decision 26). Spec + build plan in README "Admin panel". NOT IMPLEMENTED; usage 85%, start after reset. Check whether publish.sh copies game/dev/admin before publishing.

### NEWEST 2026-12-05 1:45 PM PT (state snapshot, owner: "update documents and push all to main")
- main is clean and pushed. /game (live) = Girl remake + store + earlier publishes. /game/dev only (NOT published): training land property (be5d29e), audit + decision 25.
- Added tools/tests/hy_preview.html (GLB preview: ?m=NAME&a=alpha&an=anim&t=time; put the GLB next to it).
- Off-repo assets (sandbox only): Girl v2 GLB /workspace/work/hy/GIRL2_hy31.glb (unrigged, awaiting owner yes), CAT_hy31.glb (unrigged), LIL SYNN new 4-view art (next free Hunyuan gen after 2026-12-06 3:47 AM PT). Training renders in owner Drive "Training land renders 2026-12-05".
- Open owner questions: rig Girl v2?; master-code fingerprint; Moto G crash text; YELLOW DRESS vs ROSIE codes; Hunyuan licence; rig LIL SYNN/CAT; Shadow Man aura; Supabase redirect URLs; redeploy drive-audio + syn-checkout.
- Next work: docs/TRAINING_AUDIT_2026-12-05.md in order.

### NEWEST 2026-12-05 1:40 PM PT
- Decision 25: the duck takes the bow (CD 7.1). README §3.4 + audit updated; portal scene code not changed yet.

### NEWEST 2026-12-05 11:50 AM PT
- Owner 11:45: "follow the readme exactly... I asked for all sorts of things." Full checklist of every training/property/house ask with status: `docs/TRAINING_AUDIT_2026-12-05.md`. Read it before touching training. Daily usage 82%; building continues after the reset (Sun 2026-12-06 3:47 AM PT).

### NEWEST 2026-12-05 11:30 AM PT
- Training land, Level 0 outside property (CD 11.3): new `js/meadow-property.js`, called from `buildMeadow` after `buildGarden`. Patio + raised pool with 3 loungers east of the house (pool 17.5,-22; solid until the swim lesson exists), koi pond with lily pads, 5 animated koi and rock edge at (-25,-15), weeping willow beside it, 6 Japanese maples (autumn red), 3 ambient ducks circling the pond, hidden "AUTUMN + LOGAN" heart carving low on the willow trunk's west side (small, low contrast). Existing tree types A/B recoloured to autumn orange and rust (pink cherry kept). Grass, flowers and random trees kept off the pool and pond. **PARTIALLY IMPLEMENTED, /game/dev only, NOT published.** Headless SwiftShader renders only (bark and rocks render white there); carving close-up not yet captured; pool and pond verified in renders. Missing lessons (explore/hidden door, vine climb, crawl, swim/dive Moon Pearl, puzzle) NOT IMPLEMENTED.
- Girl v2 (owner yellow-dress 4-view) Hunyuan V3.1 GLB landed 11:15 AM PT: `/workspace/work/hy/GIRL2_hy31.glb` (71.3 MB, unrigged, not in repo). Renders shown to owner; awaiting his yes to rig into /game/dev.

### NEWEST 2026-12-05 10:50 AM PT
- **Full list of everything still open: `docs/REMAINING_2026-12-05.md`** (owner asked "document everything that remains, be detailed"). Read it first.

### NEWEST 2026-12-05 10:46 AM PT
- Girl remake PUBLISHED to /game (owner "push to main" 10:44 AM PT): game/assets/models/{ultra,high,runtime}/GIRL.glb. `low/` is never loaded (actors.js), so nothing to do there.

### NEWEST 2026-12-05 10:45 AM PT
- Shadow Man remake HANDED OFF to another LLM (owner 10:40 AM PT). Full brief + owner art: `docs/handoff/SHADOW_MAN_REMAKE.md` and `docs/handoff/shadow_man/`. NOT IMPLEMENTED. Rig script now in repo: `tools/character-pipeline/rig_hy.mjs`.
- Girl redo from owner's new 4-view yellow-dress art queued on Hunyuan (PARTIALLY IMPLEMENTED; dev GIRL from 4872f20 still in place). LIL SYNN new 4-view art received, queued for next free gen.

### NEWEST 2026-12-05 10:25 AM PT
- Girl (Her) remade: owner sent a Hunyuan3D V3.1 GLB (49,366 tris, A-pose, 8K PBR). Rigged onto the existing GIRL skeleton + clips with `/workspace/work/rig/rig_hy.mjs` (copy of tools/character-pipeline/rig_originals.mjs that takes a source path and pre-resized webp textures; adds a normal map). Wrote ultra/ + high/ GIRL.glb (2K textures, 1.0 MB) and runtime/GIRL.glb (1K textures, 0.67 MB). low/GIRL.glb is still the old model. Dev only, NOT published to /game. Headless SwiftShader bench renders (Idle front/back, Walk, Run, Attack) look correct; not checked on owner hardware.
- LIL SYNN / Cat Hunyuan3D remakes exist outside the repo (LIL first try had extra hands from mixed poses; T-pose-only regen is clean). Not rigged yet. Shadow Man, Whale, Dragon, Shardwright, Keeper pending (free 5 gens/day).

### NEWEST 2026-12-05 8:10 AM PT
- 500-item catalogue migration applied to Supabase (519 active). Client tints generated items (online-ui.js artOf). Master code tooling in (hash empty). Next: training-level redesign; Hunyuan3D character remake when owner sends images.

## 2026-12-07 5:15 PM PT: biomes, cryptids, secret Trailer Park/Fresno, hidden spell, GPU memory rule

- New: js/biomes.js (14 biomes), js/cryptids.js, js/secret.js; levels-data biomeOf (realm mapping PROPOSED), catQuestLevels, secret levels 1001/1002; game.js hiddenspell (95% max HP, 45 s cooldown); daynight.js memory house flashbacks (training house), dropMemoryHouse() after each flashback.
- Headless (not owner hardware): verify `secret` passes (trailer, hotel, pacing, Fresno, sleep, spell 0.95 of max HP, 0 errors); `houseflash` passes (flashback inside training house, return to level); `levels` 12,15,44,48,86,126,167: 0 errors, ~130-155k active tris, 52-79 active meshes, ~293 MB textures (LOW preset, software WebGL).
- README: standing GPU memory rule at top; 5.7; owner log rows 79-80.
- UNRESOLVED (asked owner): realm-to-biome mapping, which landmarks, what "cat's side quests" means, alien words, hotel song, spell name, day/night in Meadow/training.

## 2026-12-05 9:25 PM PT: portal "both" beat, shader-limit fix, cutscene crash fix, staging + Her-mode checks (Hark)
All /game/dev only, NOT published. Headless Chromium + SwiftShader, LOW, 800x360 (NOT owner hardware). Harness: tools/tests/verify.mjs (modes: shots, sims, rooms, portal, portalskip, prologue, hermode, lightdiag, activediag).
- **Portal "both" (decisions 25 + 30): IMPLEMENTED (js/story.js portalScene).** Order now: duck waddles out; she laughs; she chases it, it hops through the stones; "The duck snatches the yellow bow from her hair and runs." (bow rides on the duck, duck runs off east and is removed); "Shadow Man steps out of the shadows and raises a hand. The portal wakes, black."; "She runs after the duck, trips on a rock, and falls toward the stones." (new small stone W.tripRock in front of the portal); "Synn!"; "It pulls her in."; then the existing Shadow Man line, his walk in, the Dragon, the seal, LIL SYNN crying, Shadow Man's voice, LIL SYNN's vow (all unchanged text). New narration lines only describe the owner's decided events. Sets flags.bowDuck. Skip path cleans up (duck gone, Girl hidden, Shadow Man hidden). Measured: full run 15 beats, ends with portalBlack, playCello interact present, 0 errors; skip run same end state. Shots: docs/shots/portal_both_phone_2026-12-05.jpg. Camera moved inside the stone ring for the Shadow Man beats and the crying beat (the weathered stones blocked them).
- **REMOVED, owner to confirm (UNRESOLVED):** the beat "He picks the yellow bow up off the grass and keeps it." (flags.bowKept). It cannot happen once the duck has the bow (decision 25); decision 4 says he recovers it from the duck in the final realm. README section 3.4 still has that line: owner to confirm and then README 3.4 is updated. The journal item "The yellow bow" (ui.js, shows only with bowKept) no longer appears.
- **Fix: "VERTEX shader uniform block count exceeds GL_MAX_VERTEX_UNIFORM_BUFFERS (14)" (likely the owner's Moto G "Graphics problem" text). IMPLEMENTED, gfx.js capMaterialLights/installLightCap, called in main.js.** Cause measured: Babylon's glTF loader raises every material's maxSimultaneousLights to the scene light count after each GLB load (characters 28); character shaders compiled with 10-13 lights, over the uniform-block limit, Babylon retried with fewer (black frames + the diag box during the portal scene, on main before this change too). Now characters 6 lights (rim, hemi, sun first + 3 local), everything else 4; re-applied after every GLB load. Measured after: portal scene 0 shader errors, rooms 0, prologue 0.
- **Fix: TypeError on the last frame of a cutscene (game.js update: this.cut became null inside cut.update(), then .advance()). IMPLEMENTED.** Reproduced headless when a press landed on the final frame.
- **Breakfast gift -> studio argument (decision 31): checked, matches.** Prologue plays 24 beats: gift box at the breakfast table, golden cross, he heads upstairs to the studio, she follows, the argument ("That's why you're stupid!"), she runs out crying, Shadow Man rises, yellow bow. Shots: docs/shots/prologue_phone_2026-12-05.jpg. NEEDS INVESTIGATION: the "Wait!" / "Not like that..." porch beats frame interior beams (camera collision pulls the camera under the porch roof).
- **YELLOW DRESS -> Her mode: end to end IMPLEMENTED and measured.** Code accepted (spaces ignored), page reloads into Her slot: player actor GIRL, companion LIL SYNN, fresh save in rth3_save_rosie_v1, main save rth3_save_v1 untouched, no cheat mark, no unlocks (applyCodesToState keeps rosie=false on purpose, owner 2026-12-05), starts in training. Shot: docs/shots/yellow_dress_her_mode_2026-12-05.jpg. UNRESOLVED (owner): in Her mode the lessons still read as LIL SYNN's ("Give her the yellow bow. Gently.") and the first lesson completes at once because the companion stands beside her. What should Her training say and do?
- Regression after all of this (wt main + these edits): map shots 0 errors; climb/crawl/puzzle/swim unchanged; all 9 rooms open/walk/floor/chest. Phone LOW at the south-treeline pose: 871 meshes, 295 active, ~351k on-screen tris, 296 draw calls.

## 2026-12-05 8:40 PM PT: wip-rooms-2 VERIFIED and MERGED to main (Hark)
- Branch `wip-rooms-2` (d5166b7) merged on top of the map art (dev only, NOT published). Files: new js/meadow-rooms.js (9 rooms, hidden doors, chests, EMPTY memory frames), js/meadow-house.js (openings, split floor for the cellar stair, chimney passage, sliding fridge/bookcase hooks, left-gable door), js/meadow.js (buildRooms call), js/story.js (lesson 6 `secret`, Shadow Man line verbatim from README 6.15 row 6; save migration lessonV 4: id first, old index-only saves +1 from 5, +4 from 8, +5 from 12).
- Doors and triggers: Cellar (knock the panel under the stairs), Hearth Room (poke the fire), Library (pull the red book), Pantry (pull the kitchen lever), Studio Vault (spin the gold record), Wardrobe (open the loft wardrobe), Song Room (wind the music box; needs Wardrobe), Attic (pull the cord), Rooftop (push the loose board; needs Attic).
- Measured (headless Chromium + SwiftShader, LOW 800x360, `tools/tests/verify.mjs rooms`): all 9 doors open from their trigger and set flags.door_<name>; walked through the doorway into Cellar (down the stair to y -3.0), Hearth Room, Library, Pantry, Studio Vault, Wardrobe, Song Room; Attic and Rooftop reached from the loft / attic in the first run; every room floor holds; all 9 chests open (+2 SYN each); every room has its frame. Lesson `secret` completes on the first door and advances to `chest`. Climb/crawl/puzzle/swim sims unchanged. 0 page errors in the final run.
- Cost vs map-art main (closed doors, same poses): scene meshes 698 -> 871, active +1 to +31 near the house, draw calls 219 -> 278-296 at the south treeline pose, verts ~638k -> ~642-658k. Interiors render only when their door is open and you are within 12 m.
- NEEDS INVESTIGATION: one of three room runs logged "VERTEX shader uniform block count exceeds GL_MAX_VERTEX_UNIFORM_BUFFERS (14)" on a skinned character material (not reproduced in the next two runs). Characters' PrincipledMaterial allows 28 lights and picks up ~12 (scopeLight adds every house point light to actor meshes). Phones often cap at 12-14 uniform blocks: a likely lead for the owner's Moto G crash text. Proposed fix (not done, owner call): cap character materials to ~6 lights with hemi/sun/rim first.
- NEEDS INVESTIGATION: the camera can poke through the narrow Studio Vault walls (contact sheet shows a canopy). Attic renders very dark on LOW.
- UNRESOLVED (owner): 9 rooms vs 8 home memories vs 7 hidden doors; memory frames stay empty until the owner writes them.
- Shots: docs/shots/secret_rooms_phone_2026-12-05.jpg (inside each room). Next: portal "both" beat (decision 30).

## 2026-12-05 8:30 PM PT: wip-map VERIFIED and MERGED to main (Hark)
- Branch `wip-map` (16a84c2) merged to main (dev only, NOT published to /game/). Files: js/gfx.js (Tex.leafClump, leafCard, groundBreak, fallStreaks), js/world.js (treeTemplate: smooth bent-normal canopies, vertex AO, leaf-bed texture, alpha leaf cards, LOD1 past 40 m LOW / 60 m; rock opts.seed), js/meadow-scenery.js (star-rimmed pines + LOD1, softer leaf carpet, LOW lantern glow 1.05 so it stops clipping to white, door-tree parts moved onto the trunk surface, treeline height/seed options), js/meadow.js (moss/dry ground variation, autumn hill colours instead of pale grey, ground detail map against grass tiling, nearer second treeline ring, giant-tree template, denser leaf carpet + path-edge leaves, autumn hedge, arbor vine texture, waterfall ribbon with streaks and fades, sunk fixed-shape waterfall cliff, weathered portal stones).
- Checks (headless Chromium + SwiftShader, LOW, 800x360; NOT owner hardware): `node --check` all js OK; 0 page errors. New harness `tools/tests/verify.mjs` (modes shots | sims | rooms).
- Sims identical to main: climb reaches top 5.23 (lesson advances to crawl); crawl blocked at x 11.45 without crouch, passes with C; puzzle both plates on, lever solved; swim float -0.91, floor -2.26, air 14 -> 4.22 after 10 s, Moon Pearl picked up. (The harness's climb-out step did not trigger on main either: harness limitation, NEEDS INVESTIGATION in the harness, not a regression.)
- Cost, main -> wip-map: scene meshes 688 -> 698, active 266 -> 267 (treeline_south pose), draw calls 197 -> 219, on-screen tris +7 to 15% per pose (house 295k -> 317k, treeline_south 327k -> 350k), textures 56 -> 60 (+3 MB). Over the 150k target already on main; owner decision 32: no cuts.
- Contact sheets main (left) vs merged (right), 12 poses: docs/shots/map_art_phone_2026-12-05_a.jpg and _b.jpg. Visible: canopies now leafy autumn masses instead of grey-white faceted blobs; well hedge autumn not flat green; hills rust/gold; waterfall streaked.
- Next: verify + merge wip-rooms-2, then the portal "both" beat (decision 30).

## 2026-12-05 8:05 PM PT: end of session (Hark)
- Session stopped at 85% daily usage. Full state, rules, branches, next actions and open owner questions: docs/NEXT_LLM_PROMPT_2026-12-05.md. Start there, then this file.

## 2026-12-05 7:33 PM PT: map art + secret rooms workers STOPPED (Hark)
- UNRESOLVED: the map-wide art worker and the secret-rooms worker both crashed at ~7:31 PM PT before testing. Their unfinished edits are saved, UNVERIFIED, on GitHub branches `wip-map` (16a84c2; the earlier 9054a81 snapshot is on `wip-map-early`) (gfx.js, meadow-scenery.js, meadow.js, world.js) and `wip-rooms-2` (meadow-house.js, meadow.js, story.js, new meadow-rooms.js). NOT on main. Next run: render + sim each branch before any merge.

## Art pass: training pieces + pool (dev-art), 2026-12-05 ~7:20 PM PT (Hark worker)

Branch dev-art, commit 7bd4063. Files: game/dev/js/meadow-training.js, game/dev/js/meadow-property.js only. MERGED to main 2026-12-05 7:22 PM PT after contact sheet review + sims (climb, crawl, puzzle, swim pass). Phone LOW 688 meshes / 202 active / 609k verts. Not published to /game/.

- IMPLEMENTED: Vine wall is now a faceted rock outcrop (layered strata, rounded back masses, tall crags at the back corners, slanted buttresses beside the face, a mossy sod cap, rubble). The ivy face is a hand-drawn green ivy texture (hanging strands with gaps), two offset layers, leaf clusters, a lip spilling over the top and side strands. The top has grass, leaf litter and a small lookout (sitting stone + cairn). The climb face contract is unchanged (x0..x1, z = V.z - hd, top).
  New colliders: 2 buttress circles at x = V.x ± 2.85, outside the climb x-range, and 3 standable crag circles at the back.
- IMPLEMENTED: Crawl culvert is an old stone culvert: a dark stone pipe, a voussoir arch + headwall + lintel at both ends, an earth/sod bank and cap with grass tufts and leaves, and glowing mushrooms inside. The dark opening reads from both ends. Collision boxes, .crawl flag and crawlZones are unchanged.
- IMPLEMENTED: Grove. The stones are rune-carved faceted boulders (still 0.95 m pushables) with amber runes that brighten on a plate. The plates are engraved stone discs with a glowing ring. The lever is wood with iron bands and knob, on a stone plinth with an iron bracket. The two lantern posts have iron cages and glow cores that light on solve. Dressing: a broken ring of standing stones (gaps N/S, small colliders) and leaf-litter patches that follow the terrain.
- IMPLEMENTED: Pool. Own 'poolTileTex' grid with UVs projected from world position (floor + walls share one material), dark waterline band, subtle round floor lights. The water is darker teal (alpha 0.8). The underwater fog is deep teal (0.03, 0.24, 0.31). While under, the water surface reflection is damped. The Moon Pearl stays clearly visible.
- IMPLEMENTED: Loungers. Wood frame with rails, legs, cross slats and a raised back, taupe seat + back cushion, rust pillow and towel. Two side tables.
- Gotcha handled: every texture I tint or re-UV is my own named DynamicTexture (artTex) or a clone of the file texture Tex.stone. Shared Tex.* (moss, grassBlade, dot) are used with no uv changes. Everything that moves (stones, rune overlays, lever arm + iron, plate rings, lamp cores) is metadata.dynamic, so world.mergeStatic never bakes it.
  The old pushStone boxes shared the cliff material and were not flagged dynamic, so mergeStatic probably baked them into the static mesh (visual no longer followed the push).
- Sims (phone LOW, same as before): climb, crawl (no crouch blocked / crouch / touch auto), puzzle solved, swim/dive/pearl/air/climb out all match.
- Counts at spawn, phone LOW: meshes 679 -> 688, active 193 -> 202, verts 598,330 -> 609,434.
- PARTIALLY IMPLEMENTED: the vine wall front still reads a bit rectangular head-on, because the ivy curtain is a rectangle.
  Next step if wanted: a ragged top edge / irregular cap.
- Contact sheet (before|after, 800x360): /workspace/work/wt/art-contact-sheet.jpg. Harness copies: /workspace/work/pw/art/ (lessons.mjs takes PORT env and VIEWS env).

## >>> CURRENT STATE — reconciled 2026-12-04 8:30 PM PT against every game4 (now game/dev) commit through `ac5dd5a` (READ THIS FIRST)

> **Newest (2026-12-09, owner log 95):** the 10-item build (swim camera, dialogue pager, smaller touch buttons, Block, Forge, card levels, loot, +2 level gate, class at Lv 10, NPC quests, Merchant forge cards, save v2) is on main in /game/dev only, NOT published. Details, tests and owner questions: the 2026-12-09 entry at the top of this file; design README 6.21.
Everything further down (STATUS, Done/Half-done, Next steps, dated updates, appendix) is kept **for history only, not as instructions**. Where it disagrees with this block, this block wins. Newest commits: `a58fc4a` Cat + mic, `a1dbee5` music fast start, `478a1a8` sign-in gate, `bc25ae0` Firefox cache-bust/diagnostics, `9fc2a3c` no-repeat songs, `74be163`/`8258768` re-skins.

### NEWEST 2026-12-05 6:55 PM PT (Hark) — work in flight (owner: "PUSH TO MAIN NOW")
- main = everything verified so far (through 1fd5b1b). Daily usage 63%.
- IN PROGRESS, not on main yet (unverified, saved to GitHub branches so nothing is lost): `wip-map` (whole-map art pass: canopies, ground, broken props, sky — gfx.js, meadow.js, meadow-scenery.js, world.js), `wip-art` (vine wall / culvert / grove / pool / loungers art — meadow-training.js, meadow-property.js), `wip-rooms` (9 secret rooms + hidden doors + lesson 6 — new meadow-rooms.js, meadow-house.js). Each is merged to main only after its phone renders and gameplay sims pass.
- UNRESOLVED (owner): README lists 9 secret rooms, '8 home memories' and '7 hidden doors'. Building all 9 rooms; memory frames are empty placeholders (owner writes the memories).

### 2026-12-05 6:20 PM PT (Hark) — lessons 10, 11, 17
- IMPLEMENTED (/game/dev, not published): new `js/meadow-training.js` (TRAIN positions, TRAIN_CLEAR kept free of trees/grass). Vine wall at (19.5, 23.5): 3.4 m cliff, push into the south face to climb (`w.climbFaces`, `player.climbCount`). Crawl culvert at (14, 20): 0.9 m clearance; keyboard holds C, touch/pad crouch by themselves at the mouth (`w.crawlZones`, box `.crawl` skipped in `collide` while `w.crouching`). Stones-and-lever grove at (−13, 11): walk into a stone to push it, both plates lit → lever lights the grove lamps (`w.puzzle`, flag `puzzle1`). Lessons `climb`, `crawl` after `jump`; `puzzle` after `journal` (README 6.15 order). Save migration: old saves (no `lessonV`) shift +3 from index 8, +4 from 12; new saves use `lessonId`.
- Measured headless (60 Hz sim): climb reaches the top; crawl blocked at x 11.45 without crouch, passes with C, passes automatically on touch; puzzle stones pushed onto both plates, lever pulls, solved. Phone LOW: 679 meshes, 194 active, ~598k verts.
- Rough (art pass needed, PROPOSED): vine wall and culvert are box shapes with textures; vines read olive; underwater tint pale. Pool tile no longer shares the stone texture (shared textures: setting uScale on one changes every user — clone before scaling).

### 2026-12-05 5:45 PM PT (Hark) — lesson 12 swim/dive
- IMPLEMENTED (/game/dev, not published): pool is a 2.6 m deep tiled basin (`w.swimZones`, `world.swimAt`), swimming in `Player._swim` (float at surface, hold DODGE or C to dive, JUMP to rise, JUMP at the edge to climb out), AIR meter above the hotbar (14 s; then half a heart every 2 s; UNDERWATER code = unlimited), Moon Pearl on the deep end (picked up any time, flag `moonPearl`), teal underwater fog, walkable rim. Lesson `swim` inserted after `jump` (README 6.15 #12). Saves now store `lessonId`; old saves at index ≥ 8 are shifted by one.
- Measured headless (sim at 60 Hz): float y −0.9, dive to floor −2.26, air 14→4.2 after 10 s under, pearl picked up, climb out to y 0. Hearts-at-zero-air not yet observed. Touch DIVE button = DODGE (no separate button yet, PROPOSED).

### 2026-12-05 5:35 PM PT (Hark)
- Owner decisions #27–33 (docs/DECISIONS_2026-12-05.md): Level 0 = TWILIGHT AT DAWN; hidden doors per README rooms list; studio UPSTAIRS; portal = Shadow Man opens + she trips + it pulls her in; gift at breakfast table → studio argument; NO content cuts for perf (150k tris is a target, reach it with instancing/LOD/impostors/fog); YELLOW DRESS = Her mode; ROSIE + MESS RETIRED.
- IMPLEMENTED (/game/dev only): new house `js/meadow-house.js` (exports HOUSE, STUDIO), autumn forest + far treeline (`buildTreeline` in meadow-scenery.js), dawn lighting, bark-material fix (every `pbr('barkMat')` call now passes the same options; a bare call made trunks white), neutral leaf texture `Tex.leavesN` for tinted canopies, studio on the loft (story.js shots moved by +1.9, +3.6, -5.5).
- Verified only in headless phone LOW renders (800×360, software WebGL): 661 meshes, 185 active, ~594k verts. Not checked on owner hardware. NEEDS INVESTIGATION: real Moto G frame rate with the denser forest.
- NEXT: Phase 1 step 2 — pool swim/dive + Moon Pearl + air meter, crawl (lesson 11), vine climb (10), stones-and-lever (17), separate training grounds.

### 2026-12-05 7:55 AM PT
- Owner tested /game/dev on PC (Firefox/AMD laptop): ULTRA smooth, no crash. Mobile is the main platform.
- IMPLEMENTED (/game/dev): one-time Graphics picker after the access code, before the menu (`graphicsPicker` in js/main.js, `Store.settings.gfxChosen`); phones see Low/Medium, PC Low–Ultra; Recommended pre-selected (phone LOW; PC HIGH, or LOW on software WebGL). Shot docs/shots/gfx_picker_800x360.png (headless SwiftShader).
- IMPLEMENTED: microphone removed from combat. Starter weapon `notes` (Music Notes, ranged, homing note projectile); attack when a foe is within 1.7 m = headbutt; pink hearts fly in within 5 m (no mic); old saves migrate mic→notes (save.js loadGame). Lessons 20/21/27 rewritten (throw notes, headbutt, mana). Headless check: strike spawns 1 note projectile, weapon=notes.
- NOT IMPLEMENTED: Shadow Man graphics lesson line in-game; training world/house redesign (in progress next).

### NEWEST 2026-12-05 4:18 AM PT (Hark took over development 3:49 AM PT)
- **Phone fixes 2026-12-05 7:20 AM PT (owner 7:07 AM) — on /game/dev only, not published.** (1) Cutscenes hide all touch controls and the HUD (`body.cine`, UI.letterbox) — IMPLEMENTED, measured: #touch and #hud display:none during letterbox. (2) Phone top HUD moved down 4-10 px, lesson text starts below the sign-in pill (was touching) — IMPLEMENTED. (3) Bottom controls raised ~27 px and spread (gap 18-26 px), card bar raised 20 px; HUD_VERSION 4 resets saved touch layouts once — IMPLEMENTED. Shot: docs/shots/hud_phone_before_after.png (headless 800x360, not the Moto G). (4) Phone crash above LOW: NEEDS INVESTIGATION (need the exact error text). Guards added: phones never load the rigged hi models; HIGH/ULTRA hidden on phones and clamped to MEDIUM. (5) Improve LOW look: PROPOSED, not started.
- **Rigged originals 2026-12-05 6:40 AM PT (owner 6:28 AM: "use the original glbs", "rig them") — PARTIALLY IMPLEMENTED, on /game/dev ONLY, not published to /game.** LIL SYNN, Girl, Shadow Man originals (~1M tris, 4K) welded, simplified with meshopt, skinned by nearest-vertex weight transfer from the runtime 17-bone rig (same bones + Idle/Walk/Run/Attack clips), smooth normals recomputed, 4K original textures. Tiers: `assets/models/ultra/` ~250k tris (2.5-5.7 MB) on ULTRA, `assets/models/high/` ~120-217k on HIGH; MEDIUM/LOW/phones keep `runtime/` 60k. Loader: `js/actors.js` (HI_MODELS, falls back to runtime on error). Script: `tools/character-pipeline/rig_originals.mjs`. Bench: `tools/tests/materials.html?dir=ultra&anim=Walk&t=0.3&r=1&ty=1.5`. Shots: docs/shots/rigged_sheet.png, girl_face_runtime_vs_ultra.png (headless SwiftShader, NOT owner hardware). NOT measured: fps on owner's AMD iGPU/Firefox. Shadow Man HIGH stayed ~217k (simplifier error cap). Other characters (Cat, Keeper, Dragon, Whale, Shardwright) NOT done. Publish to /game only after owner checks /game/dev on his PC.
- **Design decisions made** (owner delegated): [docs/DECISIONS_2026-12-05.md](docs/DECISIONS_2026-12-05.md). Final order: he beats himself, then the Dragon (both real playable fights). Heart-song mechanic adopted. All NOT IMPLEMENTED in code yet.
- **Queue #1 materials: PARTIALLY IMPLEMENTED.** The diagnosis below ("metallic/roughness unset → 1/1") was WRONG: every runtime GLB has a metallicRoughness texture (means: LIL SYNN 0.79/0.09, Girl 0.80/0.09, Shadow Man 0.83/0.18, Cat 0.91/0.15, Keeper 0.90/0.19, Shardwright 0.91/0.39, Dragon 0.35/0.04, Whale 0.32/0.07), one PrincipledMaterial each, no normal maps. Fix: `js/materials.js` (per-character factor remap, env 1.0, specular boost + spec AA, rim light on character meshes only), called from `actors.js`. Bench: `tools/tests/materials.html?fix=0|1&only=NAME&alpha=1.5708`. Shots: docs/shots/. Next: owner check on Firefox/AMD + Moto G; detail normal map NOT IMPLEMENTED. **v2 2026-12-05 5:40 AM PT** after owner compared with concept art ('waxy and dark'): v1 was too glossy on skin/cloth. Now rough skin/cloth, lower specular, brighter base colour, soft self-fill, Girl dress sheen, and Khronos PBR Neutral tone mapping on characters only (keeps lemon/purple/gold). Shots docs/shots/*_v2_compare.png. Shadow Man's purple energy aura from the art is NOT in his texture (needs VFX, NOT IMPLEMENTED).
- **Standing owner rule (4:17 AM PT; now 80% since 2026-12-10 5:36 PM PT):** hard stop at 80% of Hark's daily usage; before stopping, update all docs and push to main.
- Next in queue: #2 training music (code already plays it once per session; make it once ever via save data), #3 vortex, #4 admin.

### QUEUED OWNER REQUESTS 2026-12-05 ~2:20–2:43 AM PT (do in THIS order; none started)
1. **Character materials (BEFORE the vortex fix). → PARTIALLY IMPLEMENTED 2026-12-05 4:18 AM PT, see NEWEST above; the diagnosis in this line is wrong.** The GLBs look dark / clay-like because `metallicFactor`/`roughnessFactor` are unset, so glTF defaults apply (metallic 1, roughness 1). Fix at load time with per-character material overrides: metallic ~0, roughness 0.45–0.8 for cloth/leather/skin; emissive glasses/eyes; add a rim light; brighter environment. No remodel.
2. **Training area music:** "I Did It Again" plays only once, then random songs.
3. **Vortex:** true continuous rotation around the eye, longer seamless loop (60–120 s), no ~2 s reset softening (owner feedback 2:14 AM).
4. **NEW `/game/admin` (owner 2:43 AM).** Only contact@lilsynn.com may enter, with the same password as his game account (Supabase Auth). Security: no admin identity or secrets in client code; admin check server-side only (Supabase Edge Functions verify the JWT against an admin table keyed by user UUID; service role key only in Supabase secrets); RLS locked; `noindex`; ideally TOTP MFA. Features: total players; currently playing (presence/heartbeat); give shop items / SYN to players; shop/Stripe order troubleshooting (view orders, failed webhooks, regrant); mass-message all users (in-game mailbox); ban/unban (server-enforced: RLS + edge functions refuse banned users; client shows a banned screen). Ideas also wanted: player search/profile view, audit log of every admin action, anti-cheat flags (impossible SYN/level jumps, rate limits), maintenance-mode toggle, access-code management for the gate, announcements/MOTD, revenue summary (test mode), error/log viewer. Note: `game/admin/` must live outside what `publish.sh` replaces (it only replaces index.html, tracklist.json, js, css, assets, vendor, so `game/admin/` is safe); the site's existing `/admin` redirect goes to `/command/admin/` (unrelated website admin, don't touch).

### 2026-12-05 ~2 AM PT: /game is the release, /game/dev is the dev copy; game3/ and game4/ removed (owner decision 2:10–2:12 AM PT)
- **Work directly in `game/dev/`** (https://lilsynn.com/game/dev/). **Publish** to the live release `/game/` (https://lilsynn.com/game/) with `bash game/dev/tools/publish.sh`, then commit `game/` (it includes `game/dev/`). No other copy exists.
- `game4/` was moved with `git mv` to `game/dev/` (history kept; `git log --follow`). Its absolute paths (`<base href>`, import map, module loader in `index.html`) are now `/game/dev/`; `publish.sh` rewrites them to `/game/`. `publish-to-game.sh` was deleted.
- `game3/` was deleted. Nothing in `/game` or the website used it. Its only unique files were the owner's original 1M-tri source GLBs (CAT, DRAGON, GIRL, LIL_SYNN, SHADOW_MAN, THE SHARDWRIGHT, THE_KEEPER, WHALE); they were moved to `game/dev/assets/models/originals/` (dev only, never published, never loaded at runtime). Everything else of game3 was an older copy of what game4 had.
- **Last commit containing `game3/` and `game4/`: `0b6c74e`** (`git checkout 0b6c74e -- game3` restores it).
- Redirects in `vercel.json` (owner-approved, 307): `/game4` and `/game4/:path*` → `/game/dev/:path*`; `/game3` and `/game3/:path*` → `/game/`.
- Same access gate (GOLD MICROPHONE / SYNITH) on `/game/dev/` (same index.html); access is remembered per browser for the whole site (`localStorage rth_access`).
- `game/sw.js` is the retired service worker (no fetch handler, deletes caches, unregisters itself); nothing registers it, so it cannot cache `/game/dev/`.
- Supabase function sources (`game/dev/supabase/`): `drive-audio` TRACKLIST now `https://lilsynn.com/game/tracklist.json`, `syn-checkout` default return_url now `https://lilsynn.com/game/` — source only, NOT redeployed (the deployed versions still point at /game4/, which now redirects). Redeploy when convenient.

### Owner feedback 2026-12-05 2:14 AM PT (on the new opening)
He **"loves"** the new opening. But the main-menu background loop feels **too short**, and the **vortex doesn't feel like it is really spinning**.
**Next task (not started):** make the vortex truly, continuously rotate (real, visible rotation around the eye), lengthen the loop to e.g. 60–120 s, still a perfect seamless loop, with no ~2 s reset softening; lengthen the overall menu-background loop.

### OWNER WANTS, NOT DONE (merged list, 2026-12-05 2:14 AM PT; the numbered "Still open" list below has the details)
0. See QUEUED OWNER REQUESTS above (materials → training music → vortex → /game/admin).
1. Menu background: vortex real continuous spin + much longer seamless loop (60–120 s), no reset softening (feedback 2:14 AM).
2. True over-the-shoulder look-back of LIL SYNN on the menu art (needs a second piece of art from the owner with his head turned).
3. Phone landscape: the code box covers part of his hand in the menu art.
4. Intro video re-downloads on every load (Supabase Storage serves it no-cache).
5. Nothing is verified on the owner's Firefox / AMD PC or his Moto G (start sequence, HUD, store, lag pass, gate).
6. Firefox lag fix: awaiting his F3 (and F4) numbers + about:support graphics section + CPU model.
7. Firefox no-characters/world bug (root cause unknown; need his "Graphics problem" panel + F3 renderer line).
8. Phone attack bar: thumb-ring proposal (4 attacks around the attack button + swap) awaiting his OK; desktop keeps the 8-slot bar.
9. Cat: no rig (quadruped skeleton + clips); sitting tilt looks wrong.
10. Credits: half speed, CAST section, his gold signature at the end (asset not committed).
11. Backpack (headbutt B→G, backpack action/bar button), autorun icon, Girl lighter skin / Shadow Man brighter.
12. House expansion (upstairs, basement, attic with "Never Known" + adoption letters, backyard pool, garage): design only.
13. Menu button redesign ("the menu buttons suck").
14. Voice dialogue via ElevenLabs voice clone: awaiting his ElevenLabs account + one Suno speech clip.
15. ✅ DONE 2026-12-05 2:48 AM (agent, owner OK'd): Supabase Auth → URL Configuration → Redirect URLs: set to `https://lilsynn.com/game/`, `https://lilsynn.com/game/index.html`, `https://lilsynn.com/game/dev/`, `https://lilsynn.com/game/dev/index.html` (drop /game4/).
16. Stripe live mode: not approved (stay TEST). Store end-to-end TEST checkout with a signed-in account still to do; `stripe-webhook`/`shop-buy` source not in repo.
17. Guest SYN merge (max 500): his answer pending.
18. Triangles still over budget (~233k in the Meadow vs ≤150k LOW target).
19. Also still pending from earlier: run animation ("looks funny") and walk/run phase sync check; physics feel description; upstairs room vs cap the stairs; class names / class choice at level 10; Grand Fantasia bar depth; story after training; Realms 2–9; Adobe ID (Mixamo); $100 deal end date; Google Drive API key (music); opening track choice; sign-in gate reload/sign-out round-trip test.

**PRIORITY #1 — owner 2026-12-05 1:26 AM PT: BUILT + published 2026-12-05 ~2:10 AM PT (headless Chromium + Firefox only; NOT verified on the owner's Firefox/AMD PC or Moto G).**
- **Start sequence (every load), `js/intro.js` (classic script, loaded right after the gate in `index.html`):**
  1. **PLAY NOW** screen only (owner 1:29 AM: no tap-to-start text screen, one premium button): owner's gold lettering `assets/title/play-now.webp` (1200 px) / `play-now-600.webp` (phones), green fringe despilled, centred on black, gold glow + scale on hover/focus, press feedback, Enter/Space, `aria-label="Play now"`.
  2. The click/tap/key IS the user gesture: `video.muted=false; video.play()` runs synchronously inside it (video preloaded since page load), and the same gesture creates/resumes `window.__rthAC` (adopted by `js/audio.js unlock()`) and does a muted play/pause of the title-song element `window.__rthMusicEl` (iOS unlock). Rare case play() still rejects: video plays muted, small "Tap for sound" pill, first pointerdown/touchstart/keydown/click ANYWHERE unmutes at the same position. **Skip** button always (and Esc). Video error / cannot play at all → straight to the menu.
  3. Intro ends/skipped → animated background + header fade in, title song starts (same `__rthMusic` element as before), the access-code gate appears (now transparent, card low on screen, header replaces the text logo). Stored access (`localStorage rth_access`): intro still plays, then straight to loading → menu over the same background.
  4. After the code: slim loading bar near the bottom over the art (no galaxy), sign-in screen (`.ag`) without its galaxy/brand, then the title menu as a centred row of pill buttons along the bottom (2-column grid in portrait), header still on top. The old 3D fly-over, HTML logo, sparks and hint line are hidden while the art is up; `main.js` skips `scene.render()` on the title (except during the one-time AUTO benchmark). **New Game / Continue** → `RTH_intro.hide()`: layer fades, its WebGL context is released (`WEBGL_lose_context`).
  - Toggles in `js/intro.js`: `INTRO_EVERY_LOAD = true` (false = once per tab session); `?nointro` skips PLAY NOW + video (testing); reloads made by the game itself (`rth_autostart`: lost GPU context, ROSIE switch) skip them too. Safety net: if intro.js fails to load, the gate starts after 4 s as before.
- **Intro video:** owner's INTRO.mp4 (1920×1080, 25.9 s, H.264 + AAC stereo **with music**) → transcoded H.264 High@4.1, CRF 22 / max 4.5 Mbps, AAC 160 k, faststart: 11.5 MB. Because it carries music it is **NOT in the repo**: Supabase Storage public bucket `game-media` (project lilsynn-games), URL https://hmhyfzwxvghagmkqlquh.supabase.co/storage/v1/object/public/game-media/rth-intro-1080.mp4 (range requests 206 + CORS * verified). Original kept outside the repo.
- **Header:** owner's PNG already had a real alpha channel (no keying needed): `assets/title/header.webp` 1200×800 (410 KB) / `header-640.webp` (131 KB), WebP with alpha, fixed top-centre, sized by viewport (desktop min(38vw,46vh), portrait min(84vw,34vh), phone landscape min(36vw,51vh,280px)).
- **Animated background (WebGL, one full-screen quad, `TBG` in `js/intro.js`):** art `bg-wide.webp` 2560×1440 / `bg-tall.webp` 1440×2560 (+ `-half` copies for small screens), picked by orientation and switched live on rotate, object-fit cover around a focus point (wide focus y 0.4 so the header clears his face on 800×360). Mask `bg-*-mask.webp` (lossless; R = LIL SYNN silhouette, G = 0 at his outline → 1 at 170 px). Loop **PERIOD 16 s**; every motion is a periodic function of t mod 16 → frame 16 s == frame 0 (measured pixel diff mean 0, max 1/255 from float sin rounding):
  - vortex: flow-map swirl around the eye (two phases crossfaded, 4 cycles per loop), inner rings faster; outer rings capped at ~23 px per phase so the crossfade only softens briefly (no double images); none near him;
  - eye: iris/pupil drift along a closed Lissajous path; warp fades to 0 at the iris edge and near him;
  - head: slow turn (≈3.4° rotation about the neck + face/glasses slide inside the hood) and back once per loop;
  - hand: slow reach (arm stretches toward the viewer ≈6% + hand grows ≈5%) and back, offset phase;
  - head + hand are a smooth warp of the whole picture around him that fades out, so there is no cut-out edge and nothing is uncovered.
  - **Honest look:** vortex + eye read well. The head "look behind him" reads as a slow tilt/turn of the hood with the glasses sliding, not a full over-the-shoulder look (a big pose change cannot be faked from one still without warping). The hand reach is subtle. Done in the most premium subtle form instead of anything warped-looking.
  - Performance: canvas capped at CSS pixels (DPR 1) and ≤1600 px long side, 30 fps, pauses when the tab is hidden, `prefers-reduced-motion` → still frame, no WebGL → static image. Sandbox: Firefox llvmpipe (software) ~38–47 ms per frame at 1366×768; Chromium SwiftShader timing not meaningful. Real iGPU/phone cost unmeasured (expected tiny: 2 textures, ~4 fetches per pixel).
- **Tests (`work/pw/title.mjs`, `fallback.mjs`, `anim.mjs`):** Chromium 1366×768, 1920×1080, 800×360, 360×800 and Firefox 1366×768 (Xvfb): PLAY NOW → video plays unmuted from Supabase (t≈2.5 s, not muted) → skip → animated bg + header + gate → wrong code denied → GOLD MICROPHONE → loading → offline → title menu. Muted fallback (unmuted play forced to reject): muted + hint, tap anywhere → unmuted at same time. Stored access: intro → straight to loading. New Game: layer hidden, canvas removed, game runs. No page errors.
- Also fixed: `#title .mitem[hidden]` now really hides "Back to my game (LIL SYNN)" on fresh profiles (old small item).
- **Owner check:** open https://lilsynn.com/game/ (Ctrl+Shift+R once in Firefox). Note on sound: **browsers block audible autoplay on a first visit whatever the file type**; the PLAY NOW click is what allows the intro to start with sound. Chrome desktop may allow autoplay for returning visitors (Media Engagement Index); Firefox users can allow it per site (address-bar permissions → Autoplay → Allow Audio and Video).

**Owner request 2026-12-05 1:26 AM PT (verbatim-ish; README owner log row 29), plus 1:28/1:29/1:32 AM follow-ups (PLAY NOW button first; owner's PLAY NOW lettering):**
- Intro video (MP4) https://drive.google.com/file/d/1PQJ2juSRPLu-rVqvORSCM-vLXSWusuoi/view — "TO BE PLAYED UPON GAME LOAD, BEFORE ANYTHING ELSE."
- Main menu header https://drive.google.com/file/d/1nyaVI8g3UKVlGO7Gapq7djDqaA6EOtT3/view — must be on a transparent background.
- Main menu background 2560x1440 https://drive.google.com/file/d/1pra_3Q7ouvsp-BfiU5dlGKr2o6K-cl8J/view ; 1440x2560 https://drive.google.com/file/d/1838zbbb81YKa5wuDU-xfu_nisfxE6FKJ/view
- Reference only (do not ship): folder https://drive.google.com/drive/folders/1wriN-xkd6Bk_7eTIpz_D_0Wlc8VsBm2s
- Background animation for BOTH orientations: a PERFECT LOOP, no jumping. The eye looks around slowly; the vortex behind him spins slowly; LIL SYNN stays stationary but slowly looks behind him and slowly reaches out his hand.
- Order on load: intro video first, before anything loads. Then the animated background with the header at top and the existing access-code box (GOLD MICROPHONE / SYNITH gate) on top. On correct code, header and animated background stay; the menu items load in. Stored access (`rth_access`): still play the intro, then straight to the menu over the animated background.
- Rules: never commit music (a video with a music track is hosted outside the repo); Skip button always; muted-autoplay fallback with tap-for-sound; keep Firefox-only changes from `bc7a62a`.

**2026-12-04 ~11 PM PT: Firefox-only lag pass (headless only; NOT verified on the owner's Firefox / AMD Radeon iGPU PC).**
- **Owner fact:** the lag happens ONLY in Firefox on his Windows PC with the AMD Radeon iGPU; Chrome and Edge on the same PC play fine. So the work targeted Firefox-specific costs and kept Chrome/Edge rendering unchanged (everything Firefox-only sits behind `isFirefox` in `js/gfx.js` or the `ff` class on `<html>`/`<body>`, set in `createEngine()` after the access gate, so the gate card is untouched).
- **Crashed helper:** an earlier helper crashed mid-task and left uncommitted, untested edits in `css/game.css`, `js/actors.js`, `entities.js`, `gfx.js`, `meadow.js`, `world.js` (on top of `9f2a037`). All were reviewed, syntax-checked (`node --check`), measured and **kept** (none reverted): they pass and cut LOW draw calls a lot. Its narrow Firefox CSS rule was replaced by a broader one (below).
- **Firefox-only changes:**
  1. Engine (`gfx.js createEngine`): no MSAA on the default framebuffer (2nd arg `!isFirefox`), `stencil:false` (nothing uses it), opaque canvas `alpha:false` (sky covers every pixel, so Firefox's compositor stops blending the canvas with the page). `preserveDrawingBuffer:false`, `powerPreference:'high-performance'` were already set for all browsers. Chrome/Edge: unchanged (MSAA on, stencil on, alpha default).
  2. Resolution: Firefox renders at most 1 device pixel per CSS pixel on every preset (`FF_DPR`; MEDIUM/HIGH/ULTRA caps 1.25/1.5/2 apply to Chrome/Edge only; LOW was already 1).
  3. Frame governor (`dynamicResolution`): every render-scale change resizes the canvas (Firefox reallocates the drawing buffer = a hitch). In Firefox it now acts only after 2 s straight over budget (4 s under) and steps between fixed scales 1 / 0.85 / 0.75 / 0.6 (never below the preset floor) instead of creeping every 0.5 s.
  4. Skinned characters (`actors.js`): bone matrices go to the shader as a uniform array instead of a float texture re-uploaded with `texImage2D` every frame per character (only when the bones fit the GPU's vertex-uniform budget; our rigs have 17 bones).
  5. CSS (`css/game.css`, bottom): `html.ff *{backdrop-filter:none!important}`: no backdrop blur over the live 3D canvas (HUD music pill, toasts, glass panels, title chip, store sheets); slightly more opaque fills instead. Title screen: logo sheen and drifting sparks animations off in Firefox (they repainted a full-screen layer over the fly-over every frame).
- **All browsers (crashed helper's draw-call work, kept):** enemy eyes, moss leaves, SYN coins, potions and every blob shadow are hardware instances of shared hidden templates (survive level teardown); fox ears, hooded robe+hood, kitten parts, chest trim baked into one mesh each; tree canopy blobs merged (2 draws per tree type); meadow flower field = one mesh with a 2×2 colour atlas (was 4); LOW only: the stall's 4 glowing pots = one vertex-coloured mesh, butterfly wings = 2 instanced draws with per-instance colour (was 8); LOW/MEDIUM: small props (radius < 1.2 m) skip drawing beyond radius × 350/550 (never closer than 30 m) via an empty LOD level. Gameplay, access gate, desktop 8-slot bar and phone HUD layout untouched.
- **Already in place (checked, no change needed):** `scene.skipPointerMovePicking = true` (picking only on click/tap); no per-frame `readPixels`/`getError`/occlusion queries (GL call trace); one render loop (`engine.runRenderLoop`; the only `setInterval`s are UI typing, wallet 700 ms, sync label 10 s); shaders compiled behind the loading screen (`scene.whenReadyAsync`); minimap redraws at 10 Hz, hotbar at 10 Hz; `gl.finish()` only in the one-time AUTO benchmark; textures capped 2048 on LOW.
- **Measured (1366×768, LOW, 10 s frame sample, render scale locked 100%, software GL in the sandbox, so indicative only):**

  | Browser (sandbox) | Level | Before (`9f2a037`) | After |
  |---|---|---|---|
  | Firefox 1572 (Playwright, Mesa llvmpipe) | Meadow | 571.6 ms/frame (1.7 fps), 121 draw calls, 207 active meshes | **244.3 ms (4.1 fps), 76 draws**, 191 active |
  | Firefox | Realm 1 | 489.7 ms (2.0 fps), 106 draws, 123 active | **196.9 ms (5.1 fps), 53 draws**, 111 active |
  | Chromium (SwiftShader) | Meadow | 664.7 ms (1.5 fps), 121 draws, 206 active | 653.4 ms (1.5 fps), 76 draws, 190 active |
  | Chromium | Realm 1 | 1132 ms (9 frames), 106 draws | 1363 ms (8 frames), 53 draws (fps is noise here; draws halved) |

  Firefox ~2.3–2.5× faster in the sandbox; Chromium frame time unchanged within noise (as intended: Chrome/Edge quality and settings unchanged), draw calls down the same. LOW draw calls are now under the 80 budget (Meadow 76, Realm 1 53). Triangles still ~233k Meadow / ~216k Realm 1 (budget 150k; characters are most of it). Zero console errors in all runs. Extra test (Firefox): coins/potions/enemies/chest/kitten spawned in the Meadow, then Meadow → Realm 1 transition, spawn again, LOW → MEDIUM → LOW switch: all instances render, no errors.
- **NOT verified on the owner's Firefox.** Owner should: open https://lilsynn.com/game/ (or /game/dev/) in Firefox, press **Ctrl+Shift+R** once, play the Meadow and Realm 1, press **F3** and send the overlay (fps · ms · GPU ms · draws · tris · preset · render size · renderer line), and press F4 with the overlay open (100% → 75% → 50%) to see whether fps rises with fewer pixels. If Firefox is still slow: about:support → Graphics → "Compositing" (WebRender vs WebRender (Software)) and the WebGL 2 renderer line; Software compositing would explain a Firefox-only gap on its own.
- **Title-screen art (2026-12-04 ~11 PM plan):** SUPERSEDED by the 2026-12-05 1:26 AM owner request (priority #1 below, README owner log row 29).

**Stale items below that are now DONE (do not redo):**
- "Music silent / Drive API key needed" → no key needed. Songs stream through the Supabase edge function `drive-audio` (`tracklist.json` `streamUrlTemplate`). Title/training/last-level/credits songs, back/next, no repeats, silent pause: done (README §11).
- "Girl arms out" / "LIL SYNN legs broken, sleeve tears" → both `assets/models/runtime/GIRL.glb` and `LIL_SYNN.glb` were re-skinned in place (knees, arms-down idle, hand/face/skirt weights). `assets/models/next/` is therefore NOT the current plan for the Girl; only wire `next/LIL_SYNN.glb` if the runtime one still fails the owner's eye test (then map `handR` → `mixamorig:RightHand` in `game.js attachWeapon()`).
- "Low models" → `assets/models/low/` is no longer loaded (it broke UVs). Every preset uses `runtime/`.
- "Sign-in/cloud save not wired" → sign-in gate before the title is live (`js/auth-gate.js`, `css/online.css`, Supabase email+password, forgot password, Settings → Sign out, cloud save main + ROSIE slot, offline fallback).
- Credits roll (`js/credits.js`), ROSIE play-as-Her slot, CC0 textures, walkable bridge + stairs, Realm 1 daytime, trimmed touch HUD + bottom 8-slot bar, Cat 0.62 m + 6 m heart magnet + heal, mic only visible while attacking.

**Done 2026-12-04 10:07–10:25 PM PT (headless Chromium/SwiftShader only; NOT yet seen on the owner's Firefox/AMD PC or Moto G):**
- **/game is now the game, behind a COMING SOON + access-code gate** (owner said yes at 10:07 PM). The page opens on a "ROAD TO HER, COMING SOON" card with a code box. Valid codes: **GOLD MICROPHONE** and **SYNITH** (case and spacing ignored; only SHA-256 hashes in `ACCESS_HASHES` in `index.html`; empty list = gate off). Access is remembered in `localStorage rth_access`. The card plays the title-screen song (same `drive-audio` stream, loops; "Play the music" button when the browser blocks autoplay), and `js/audio.js playTitle()` keeps it playing into the title screen without restarting.
- **Publish workflow:** `/game/dev/` stays the dev copy. To ship: `bash game/dev/tools/publish.sh` (copies index.html, tracklist.json, js, css, assets, vendor into `game/`, drops `assets/models/low`, `next` and `originals`, rewrites `/game/dev/` → `/game/`), then commit `game/` (includes `game/dev/`). It keeps `game/shop/`, `game/store/` (redirect to shop), `game/icons/`, `game/sw.js`.
- Gate test (`work/pw/gate.mjs`): desktop 1366×768: gold passes, wrong code denied, SYNITH passes, remembered on reload, game boot shows. 800×360: same, except the reload step crashed in SwiftShader (two game instances at once); no code error.
- **Phone HUD** (owner 10:10 + 10:15 PM): song pill centred at the top and smaller; the 8 white icons sit in two rows of four in the top-right corner (no longer reach the hearts); dialogue box is a centred rectangle (min(500px,60vw)) sitting above the bottom bar. Measured at 800×360: hearts block x 12–215, song pill 310–490, icons 642–794. Screenshot `work/pw/shots/hud-phone.png`. Moto G not confirmed.
- **Bottom 8-slot bar stays on desktop** (owner 10:16 PM correction: it is his Grand Fantasia attack bar). Phone layout for it is an open design question (see below).
- **LIL SYNN run animation:** phase-sync applied by hand in `js/actors.js` (patch no longer applied cleanly). Walk and Run share one phase and play at real ground speed using measured strides (Walk 1.34 m, Run 3.6 m per cycle). Syntax-checked; NOT watched on the owner's hardware yet.

**Owner direction 2026-12-04 10:17 PM (canon, keep):** "keep it as simple as possible but effective playability; a good story the player can digest, play, and learn to love." Proposed for phones: the 4 main attacks in a ring around the thumb attack button + one swap button for the other 4; desktop keeps the full bar. Text-first dialogue (Final Fantasy style).
**Voice dialogue (owner 10:17–10:19 PM, idea, not started):** wants LIL SYNN to speak in cutscenes without generating hundreds of Suno clips. Plan: owner makes ONE Suno speech clip (1–2 min, talking, no instruments; his Suno style: dark, slow, deep male voice, emotional R&B) → ElevenLabs Instant Voice Clone → batch-generate every line via API → host in Supabase Storage (never in repo) → play in cutscenes with the text box kept as subtitles. Needs the clip + an ElevenLabs account/API key from the owner.
**Music royalties (answered 10:20 PM):** Drive/`drive-audio` plays earn nothing from BMI/MLC; YouTube hidden audio-only player is against YouTube's embed rules (player ≥200×200 visible). Optional later: "Listen on Spotify" button beside the song name. MLC: owner must register his works and match ISRCs.

**Done 2026-12-04 8:30–8:50 PM PT (this session, tested in headless Chromium/SwiftShader only — NOT yet on the owner's Firefox/AMD PC or Moto G):**
- **Access-code gate** (owner 8:27 PM): `index.html` shows a code box before anything else (no loading, no sign-in, no menu). Only the code **GOLD MICROPHONE** (case/spacing ignored) lets anyone in; anything else shows "Access denied". Only its SHA-256 is in the file (`ACCESS_HASH`); set it to `''` to turn the gate off. Remembered per device (`localStorage rth_access`). `main()` in `js/main.js` awaits `window.__rthAccess`. Client-side only: keeps the public out, not real security.
- **Store wired in game**: `js/main.js` now imports `js/online-ui.js` (title chip, pause, Merchant, O key, HUD store button) and all `.rx-*` styles are written in `css/online.css` (desktop + 800×360 landscape rules). Verified: Items tab loads the 20 catalogue items from Supabase, SYN Packs tab shows the 16 packs + launch deal, item detail sheet, "Sign in to buy" opens the account sheet. Screenshots in the working sandbox only.
- **/game/store** → `game/store/index.html` redirects to `/game/shop/` (same store, same wallet). Owner asked for this URL by name.
- **Desktop hotbar click**: `.hotbar{pointer-events:auto}` + pointer cursor (`css/game.css` line 194).
- `js/cat.js` added to the cache-bust module list.
- `syn-checkout` answers `401 not_signed_in` without a token (Stripe key is set; TEST). A full paid test (sign in → pack → Stripe test card 4242… → SYN credited) still needs a signed-in test account.

**Move game4 → /game (owner 8:27 PM: "eventually", wants the code gate first).** Checked: nothing in game4 loads files from `/game/`. `/game/` today = coming-soon `index.html`, `sw.js`, icons, `shop/` (storefront, must stay) and now `store/`. The swap needs: copy game4 into `/game/` keeping `shop/` and `store/`, change `<base href="/game/dev/">` and the import-map paths `/game/dev/js/` in `index.html` to `/game/`, `return_url` in syn-checkout allows any lilsynn.com path (OK), Supabase redirect URLs add `/game/`. Waiting on the owner's explicit "do the swap now".

**Still open, in priority order (owner's words in README owner log / WORKLIST):**
0. **Intro video + animated main-menu background + header (owner 2026-12-05):** built + published; waiting on the owner's look in Firefox and on the Moto G (sound on PLAY NOW, smoothness of the loop, header/menu placement, whether the head turn reads well enough).
1. **Lag** on the owner's AMD Radeon iGPU, **Firefox only** (Chrome/Edge fine). Firefox-specific pass shipped 2026-12-04 ~11 PM (see the block at the top); LOW draws now Meadow 76 / Realm 1 53. Not verified: need his Firefox F3/F4 readings after Ctrl+Shift+R.
2. **Firefox: no characters/world** (README log #18). Cache-bust + diagnostics shipped; root cause unknown. Ask owner for the pink "Graphics problem" panel + F3 renderer line after Ctrl+Shift+R.
3. **Menu buttons redesign** ("the menu buttons suck"), before/after screenshots 1920×1080 + 800×360.
4. Desktop 8-slot bar click: CSS fix pushed 2026-12-04 8:50 PM; needs a mouse test on the owner's PC. Bar STAYS on desktop (owner 10:16 PM). Phone version: build the thumb ring proposal once owner OKs it.
5. **Store**: wired + styled (see Done above); still to do: Stripe TEST checkout end to end with a signed-in test account, owner's look on Moto G. `stripe-webhook` / `shop-buy` source not in repo (download first).
6. ✅ DONE 2026-12-05 2:48 AM, Site URL https://lilsynn.com unchanged, 9 URLs total, old ones kept. **Supabase Auth → URL Configuration**: Redirect URLs = `https://lilsynn.com/game/`, `/game/index.html`, `/game/dev/`, `/game/dev/index.html` (2026-12-05; /game4/ gone) (email confirmation is ON). Confirm with owner that guest SYN merge (max 500) is wanted.
7. Sign-in gate: reload persistence + Sign out round-trip not tested.
8. LIL SYNN walk/run phase sync: applied in `js/actors.js` 2026-12-04 10:20 PM; needs the owner's eye ("run looks funny").
9. Cat: no rig (needs quadruped skeleton + clips); sitting tilt in `story.js` CatCompanion looks wrong.
10. Credits: half speed, CAST section, owner's gold signature at the end (asset not committed).
11. Backpack (move headbutt from B to G, add backpack action/bar button), autorun icon, Girl lighter skin / Shadow Man brighter.
12. House expansion (upstairs, basement, attic with "Never Known" + adoption letters, backyard pool, garage): design only, nothing in code (WORKLIST 7:40 PM section).
13. Grand Fantasia bar depth (unlock/level/forge), class choice at level 10, story after training (duck steals the bow), Realms 2–9.
14. Small: `js/cat.js` is missing from the cache-bust module list in `index.html`; README §4.4 heart radius now says 6 m; title shows "Back to my game (LIL SYNN)" on a fresh profile.

**Waiting on the owner:** F3/F4 readings + CPU model; Firefox diagnostics screenshot; physics feel description (log #4); upstairs room vs cap the stairs; class names; Adobe ID (Mixamo); Stripe live approval (stay TEST); $100 deal end date; (final swap into `/game/`: approved + done 2026-12-04 10:07 PM).

**Dashboards checked 2026-12-04 8:20 PM PT (signed in, nothing changed):** Supabase `lilsynn-games` (account contact@lilsynn.com, org LIL SYNN, Free plan) has 4 edge functions: drive-audio, shop-buy, stripe-webhook, syn-checkout. Stripe sandbox/TEST account "LIL SYNN GAME" (acct_1UiIsFH7LHuLomXt, login contact@lilsynn.com + authenticator 2FA) has 16 active test products, all SYN packs: 2,500 · 5,100 · 10,500 · 16,000 · 28,000 · 34,500 · 93,000 · 100,000 · 127,000 · 162,500 · 199,500 · 219,500 · 276,000 · 319,500 · 362,500 · 525,000 SYN. No item products in Stripe (the 20 catalogue items are bought with SYN via Supabase `rth_buy`).

## Where things are
- Repo: GitHub `LILSYNNOFFICIAL/LILSYNNOFFICIAL`, branch `main`, deployed automatically by Vercel from main to https://lilsynn.com/ (root .vercelignore; give it ~1-2 min after a push)
- The game lives ONLY in `game/dev/` → https://lilsynn.com/game/dev/ . Do not touch other site folders. Always `git pull --rebase` before committing; stage `game/` paths only (game/dev/ + published release). Work in `game/dev/` (dev copy, https://lilsynn.com/game/dev/); publish to the release `/game/` with `bash game/dev/tools/publish.sh`, then commit `game/` (it includes `game/dev/`). `game3/` and `game4/` were removed 2026-12-05 (last commit containing them: `0b6c74e`; `/game4/*` redirects to `/game/dev/*`, `/game3/*` to `/game/`).
- Release: `/game/` is the live game (owner approved 2026-12-04 10:07 PM). Ship dev → release with `bash game/dev/tools/publish.sh` (copies index.html, tracklist.json, js, css, assets, vendor; never touches game/dev, shop, store, icons, sw.js).

## Links & documentation (read in this order)
• **[WORKLIST.md](WORKLIST.md)** (https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/blob/main/game/dev/WORKLIST.md) — the checklist of everything to read and do, in order. Start here.
• Play the live build: https://lilsynn.com/game/dev/ (press F3 in game for FPS / draw calls / triangles / GPU readout)
• Repo: https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL · game folder: https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/tree/main/game/dev
• Commit history for the game: https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/commits/main/game/dev
• 1. Design bible (story, realms, characters, controls, economy, store, quality bar; wins over every other doc): https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/blob/main/game/dev/README.md — its top section "Current build status" is the latest snapshot.
• 2. Build notes (architecture, quality presets, UI design system, input layer, online/Supabase setup in §7): https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/blob/main/game/dev/BUILD_NOTES.md
• 3. This handoff: https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/blob/main/game/dev/HANDOFF.md
• Music playlist metadata (Drive file ids, order rules): https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/blob/main/game/dev/tracklist.json

### Code map (game/dev/, plain ES modules, no build step; open index.html via any static server, e.g. `npx serve .   # then open http://localhost:3000/game/dev/`)
• index.html — entry page, loads vendor/babylon and js/main.js
• js/main.js — bootstrap: engine, loading, title screen, area flow
• js/gfx.js — rendering: engine creation, quality presets LOW/MED/HIGH/ULTRA, frame governor, AUTO benchmark, shadows, post-FX, sky, procedural textures/materials (PERFORMANCE WORK STARTS HERE)
• js/world.js — shared world building (terrain, lanterns, props)
• js/meadow.js — Level 0 house + Enchanted Meadow · js/realm1.js — Realm 1 Whispering Woods (Level 1 clearing, Level 2, Shadow Man's first test)
• js/player.js — LIL SYNN controller + third-person camera · js/actors.js — character model loading, size normalisation, animation blending
• js/game.js — core state and systems: combat, cards, pickups, enemies, NPC companions, interactables, codes, saving; attachWeapon() is where the bone map goes
• js/entities.js — pickups, enemies, NPCs, combat FX · js/story.js — companions, cutscenes, prologue, Level 0 lessons, portal
• js/input.js — one input layer for keyboard/mouse, Xbox, PlayStation, touch (click-to-move, drag-look) · js/ui.js — menus, HUD, dialogue, touch HUD + editor, settings, rebinding · js/icons.js — SVG icon set · css/game.css — design tokens/components
• js/save.js — localStorage saves/settings · js/audio.js — Drive music streaming + synthesized SFX
• js/online.js + js/online-ui.js + css/online.css — accounts, cloud save, SYN wallet, premium store (not wired end to end yet)
• assets/models/runtime/ — in-game character GLBs · assets/models/low/ — LOW-quality characters (~14k tris) · assets/store/ — store art · assets/fonts/
• vendor/babylon, vendor/draco, vendor/supabase — pinned libraries (no CDN)
• supabase/migrations/20261203190000_rth_accounts_wallet.sql — DB schema, RLS, RPCs · supabase/functions/syn-checkout/index.ts — Stripe Checkout edge function

### External docs and dashboards
• Babylon.js docs: https://doc.babylonjs.com/ · API: https://doc.babylonjs.com/typedoc/ · performance guide: https://doc.babylonjs.com/features/featuresDeepDive/scene/optimize_your_scene · Inspector: call scene.debugLayer.show() in the console
• glTF/GLB validator: https://github.khronos.org/glTF-Validator/ · Mixamo (rigging/animations, needs owner's Adobe ID): https://www.mixamo.com/
• Supabase dashboard (project lilsynn-games, ref hmhyfzwxvghagmkqlquh): https://supabase.com/dashboard/project/hmhyfzwxvghagmkqlquh · docs: https://supabase.com/docs
• Stripe dashboard, TEST MODE only: https://dashboard.stripe.com/test · test cards: https://docs.stripe.com/testing
• Google Drive API v3 files.get (music streaming): https://developers.google.com/drive/api/reference/rest/v3/files/get · Drive music folder "LIL SYNN": https://drive.google.com/drive/folders/1eV-ACs7fMOgQIkWJkmkyBkEZQ1zviBH0
• Firefox WebGL check (owner's browser): about:support → Graphics section; hardware acceleration in Settings → Performance.
• Secrets (Stripe keys, Supabase service key, deploy tokens) are NOT in the repo; ask the owner for access. Never commit them.

## Hard rules from the owner
- Engine: **Babylon.js** (WebGPU when available, WebGL2 fallback). **Never three.js.**
- 3D adventure (not a platformer), single-player, no multiplayer.
- Controls: desktop = WASD **or click-to-move**, click-and-drag (left or right) to look, wheel zoom, free cursor by default (no pointer lock) so HUD/pause/hotbar are clickable; mobile = joystick (left 40%) + drag to look, big Attack, dedicated always-visible JUMP beside Attack, skills in an arc, ≥14px gaps, 44px tap targets; Xbox/PlayStation gamepads.
- **Music is never committed to GitHub.** It streams from Google Drive folder "LIL SYNN" (id 1eV-ACs7fMOgQIkWJkmkyBkEZQ1zviBH0) via Drive API v3 `files/ID?alt=media&key=KEY` with a browser-restricted API key (referrers lilsynn.com + localhost, Drive API only). Only that key may be in the repo. The key has NOT been created yet (Google sign-in pending). Random order except opening track (TBD by owner) and ending "Rescue You (Acoustic)".
- **Stripe is TEST MODE ONLY** until the owner explicitly approves live. Never create live products or take real payments.
- Quality bar: AAA-feeling, "a work of art", premium menus. Never ship something that merely works — screenshot, critique, iterate. Owner tests on a Moto G 2025 (landscape ~800×360) and a desktop.

## Backend (live, test mode)
- Supabase project `lilsynn-games` (ref hmhyfzwxvghagmkqlquh): tables + RLS for saves (game `roadtoher`), wallet, inventory, catalogue (20 items). RPCs: rth_wallet, rth_earn (≤100/call, ≤1500/24h), rth_spend, rth_merge_guest, rth_buy, rth_use_item. Edge functions: syn-checkout (Stripe Checkout, refuses live keys unless RTH_ALLOW_LIVE=1), stripe-webhook, shop-buy. Migration: game/dev/supabase/migrations/20261203190000_rth_accounts_wallet.sql.
- Client: game/dev/js/online.js (auth, cloud save, wallet, checkout) and game/dev/js/online-ui.js (premium store SYN PACKS · ITEMS · MY ITEMS, account screens). Store art in game/dev/assets/store/. Test card 4242 4242 4242 4242.

## Character models
- Originals: game/dev/assets/models/*.glb (~1M tris each, single fused AI-generated meshes, 4K albedo + metal-rough, NO normal maps, arms down — not rig-friendly). Source of truth: owner's Drive GAME > FINAL_GLBs.
- Plan: repose to A-pose → quad retopo 60–80k (+LOD) → bake 4K albedo/normal/roughness from the 1M original → Mixamo-compatible rig (Mixamo needs owner's Adobe ID; Blender auto-weights as fallback) → Mixamo clips (idle, walk, run, sprint, jump, dodge, combo, heavy, hit, death, interact; Girl follow/idle; Shadow Man cast/stagger) → side-by-side quality gate vs original before shipping.
- Sandbox notes: Blender 4.3 arm64 reinstall script /workspace/work/rth/blender/install.sh (Hark-specific; another environment just needs Blender ≥4.2).

# STATUS (2026-12-04, regenerated at the hard stop) — HISTORY ONLY, see CURRENT STATE at the top

- **Base commit before the hard stop:** `ec22346`. The commit that adds this file ("ROAD TO HER: hard stop at 90% daily, README status + HANDOFF.md") is the branch tip on `main`: run `git log -1 -- game/dev/HANDOFF.md`.
- **Owner confirmed 2026-12-04 2:17 PM PT: "the game still lags"**, on game4 after hardware acceleration was turned on in Firefox. So the lag is the game, not his browser settings. Treat it as unsolved: profile with F3 and the Babylon Inspector, cut draw calls/triangles/shadows/post-FX/grass on LOW, and have LOW default on weak GPUs.
- **Priority one: performance.** The owner plays on **Firefox on a weak PC with an integrated GPU**. Earlier fps numbers came from a software renderer and were misleading; the game was reported "laggy as hell". Budget for LOW: ≤150k triangles, ≤80 draw calls, textures 1024 (LOW) / 2048 (HIGH), no grass/post-FX/reflections on LOW, no per-frame allocations, one render loop. F3 shows FPS/draw calls/triangles/GPU and detects software rendering. Verify on a real integrated GPU (Firefox with hardware acceleration enabled, which the owner turned on).

## Done
- game4 base: prologue, Level 0 meadow, portal, Realm 1 Level 1, Whispering Woods Level 2.
- Ported from game3: fix for characters not rendering (shadow-caster crash on MED/HIGH), perf presets + frame governor, desktop click-to-move + drag-look via pointer events, centered menus, premium touch HUD with dedicated Jump, design system + SVG icons, input feel fixes.
- Supabase backend (test mode) + client code + store art; LOW-quality character models in `assets/models/low/` (~14k tris, 1024 px).

## Half-done
- game4-only performance pass (diagnostics, integrated-GPU budgets): committed but never measured on real hardware.
- Store UI exists but is not wired/verified end to end.
- Known unverified: 1366 px / touch / width sweep, click-marker and settings-wrap fixes; the music pill overlaps icons below 900 px.
- New character models are **committed but not wired in yet**: `game/dev/assets/models/next/` (see `README_characters.md` there). LIL SYNN (`LIL_SYNN.glb` 72k tris, LOD1 20k, Mixamo bone names, 2048 webp textures) **passed the quality gate**. Girl (`GIRL.glb`, 60k) is the current mesh with new arms-down Idle/Walk/Run/Attack clips; her full retopo and 4K bake are not finished (holes in the back of the dress, faceted hair). Do not use the old `LIL_SYNN_game.glb` from the crashed run. If needed, redo from the originals in the owner's Drive GAME > FINAL_GLBs.

## Next steps, in order
0. Redesign the in-game menu buttons (see "Owner request" section below); owner says they suck.
1. Measure and fix performance on a real integrated GPU in Firefox (F3 overlay); keep LOW genuinely light.
2. Integrate the new LIL SYNN model: **game4 weapon code must map bone `handR` to `mixamorig:RightHand`** in `game.js attachWeapon()` and retune the weapon offset/rotation (bone axes differ). Optionally hook up `LIL_SYNN_LOD1.glb` as a distance LOD. Integrate the Girl's new clips (her bone names are unchanged, so `tieBow()` on `head` still works).
3. Finish the Girl retopo + 4K bake and run the side-by-side quality gate.
4. Wire the store UI (`online-ui.js`) to the backend; test Stripe checkout in test mode only.
5. Music: Drive API key and streaming, opening track, "Rescue You (Acoustic)" ending.
6. Verify the unverified items above, then Realms 2-9 and remaining content.

## Owner decisions pending
- Drive API key: needs the owner's Google sign-in.
- Mixamo animation clips: need the owner's Adobe ID.
- Stripe live-mode approval (stay in test mode until given).
- Opening music track choice.
- (superseded) Final deploy swap into /game/ was approved 2026-12-04 10:07 PM; see CURRENT STATE.

## Gotchas & known gaps (read before changing code)
- Git: commit as `LILSYNNOFFICIAL <255895656+LILSYNNOFFICIAL@users.noreply.github.com>`, `git pull --rebase` first, push to `main`, never force-push, stage `game/` paths only (dev + release). Never commit audio files or secrets.
- Shadows: only pass real meshes to `addShadowCaster()`. Passing a TransformNode (an NPC root) crashed the render loop on MED/HIGH/AUTO and made characters invisible (fixed in ec22346; don't reintroduce).
- Earlier FPS numbers were measured in a software renderer (no GPU) and are NOT real. Re-measure on real hardware with F3.
- Supabase edge functions `stripe-webhook` and `shop-buy` are deployed on the project but their source is NOT in the repo (only `syn-checkout` is). Pull them with `supabase functions download <name>` before editing.
- Character pipeline Blender scripts (retopo, bake, rig, export; Blender 4.2+) are in `game/dev/tools/character-pipeline/`. `export2.py` is the fixed exporter (the earlier one shifted bones). Not used at runtime.
- New models in `assets/models/next/` are not loaded by the game yet; integrate per Next steps #2.
- The music pill overlaps the top-right icon row below ~900 px wide.
- Music is currently silent in browsers until the Drive API key exists.


## Owner request: redesign the in-game menu buttons (HIGH PRIORITY, added 2026-12-04)
- Owner's words: "the menu buttons suck." Redesign every menu button in game4 (title menu, pause menu, settings, account/store screens, dialogs) so they look premium and AAA, matching the game's dark-romantic LIL SYNN style. Not just recolors: real hierarchy (one clear primary action), consistent sizes, hover/focus/pressed states, controller focus ring, 44px+ touch targets, readable at 800x360 landscape on his phone and at 1920x1080.
- Where: buttons are styled in `css/game.css` (design tokens + components) and built in `js/ui.js`; store/account buttons in `css/online.css` + `js/online-ui.js`. Icons from `js/icons.js`.
- Done means: before/after screenshots of every menu at 1920x1080 and 800x360, critiqued honestly, then shown to the owner.

## Who the owner is and how to work with him
- Owner: Jarred Gainer, music artist LIL SYNN (dark electropop / rock-alternative), label Syntient Records / Synova Media, Fresno, CA (Pacific time). The game is a love story built around his music: LIL SYNN on the road to rescue/reach the Girl, with the Shadow Man as antagonist (full story, realms and lore are in README.md).
- He calls the game "my baby" and wants "a work of art". He rejects builds that merely work: crude rigs, T-pose arms, low-detail models, primitive environments, cramped touch buttons, missing features the README promises. Screenshot and critique your own work before claiming anything is fixed. Never say something is live until the deployed file matches.
- He tests on a Moto G 2025 Android phone (landscape ~800x360) and a weak Windows PC with integrated graphics in Firefox. Performance on that PC is the top complaint ("laggy as hell").
- He does not want to re-explain himself. Read README.md, BUILD_NOTES.md and this file fully before asking anything; ask only what these docs truly don't answer.
- Rules repeated because they matter: work in game/dev/, publish with game/dev/tools/publish.sh (game3/ and game4/ were removed 2026-12-05, recoverable at `0b6c74e`); Babylon.js only, never three.js; music never in the repo; Stripe test mode until he approves live; ask before the final deploy swap into /game/.

## The rest of the repo (do not touch)
- The repo root is the LIL SYNN website (index.html, lore, gallery, SYNSOUND, Suno pages, api/, .github/workflows/ site jobs). /game/ shows a coming-soon page and /game/shop is kept. Old game versions (Broken Hearts "Classic", /game2/) were removed Dec 3, 2026 when they were merged into ROAD TO HER.

## Appendix: everything the owner said in this work session, verbatim (Pacific time)
Some lines are about his other music business (a collaborator Zoom, Firefox settings); they are kept so nothing is lost.

[2026-12-03T19:14:43Z] SIGN ME INTO STRIPE AND SUPABASE - IT'LL BE A DIFFERENT LOGIN
[2026-12-03T19:16:26Z] SEE
[2026-12-03T19:17:16Z] SEE: https://docs.google.com/document/d/1rgr2J2Jik2QQk3meb4BQggjxjdO2hCvh/edit?usp=drive_link&ouid=102340917787227767200&rtpof=true&sd=true AND FOLLOW THE DIRECTIONS AND RULES.
[2026-12-03T19:55:53Z] YES BUT ALL FILES WILL BE ON GITHUB
[2026-12-03T19:56:06Z] Babylon.js IS APPROVED
[2026-12-03T20:00:28Z] THE CONTROLS FOR MOBILE AND DESKTOP TOO...
[2026-12-03T20:01:02Z] THINK BETTER THAN THAT]
[2026-12-04T03:27:02Z] Yes but do not upload music to GitHub. Only the key.
[2026-12-04T03:33:09Z] Where is its sign in so users can save their progress? Where is the store sinusers can buy extra stuff with real money? This was documented in the read me, no?  LIL SYNN is moving all freaking weird and the girl is stuck in an a-pose or T-pose ..  you rigged them incorrect and the graphics look like shit ... I told you high quality graphics and you give me this? It looks the same as when you used three.js there's zero improvement at all and the models look and move like crap in the game...
[2026-12-04T03:34:20Z] The controls are crap and all too close together too
[2026-12-04T03:34:44Z] What engine would be better than what you chose
[2026-12-04T03:35:03Z] He needs a jump button
[2026-12-04T03:35:53Z] You gotta design this with care dude it's my baby... Don't give me shit ... Give me a work of art
[2026-12-04T03:36:18Z] Lil synns legs look like fucking get Forest Gump when he walks or runs
[2026-12-04T03:36:24Z] All broken
[2026-12-04T03:37:15Z] Also the menus need to look premium... Everything needs to look premium
[2026-12-04T03:38:29Z] Why did you give me shit? I feel like the next build is gonna be shit as well ..  you better impress me
[2026-12-04T03:38:55Z] You have SupaBase, you have stripe and GitHub... You have everything you need
[2026-12-04T03:39:20Z] This needs be be artistic
[2026-12-04T03:39:38Z] And I'd the models look like crap we need to evaluate that
[2026-12-04T19:22:10Z] push to main and link me
[2026-12-04T19:28:49Z] everything looks way better - but i need the ability to click and have the character move to that spot on desktop so im able to interact with pause and the bar at the bottom - also the characters are not loading and its super laggy even with low graphics - idk how we can keep quality and have the whole thing be smooth and not lag - maybe you know a trick - menu looks great, but center align it instead...
[file: image.webp]
[2026-12-04T19:30:08Z] also wasd will still make character move and you can still look around by clicking and dragging - same for mobile but instead of wasd player will use joystick
[2026-12-04T19:30:52Z] we need high quality graphics and zero lag - make it happen - you got hacks
[2026-12-04T19:32:58Z] we need high quality graphics and zero lag - make it happen - you got hacks  - do we have to use that - cant we have good quality and zero lag and have the game look legit? there has to be a framework or engine for this...
[2026-12-04T19:34:05Z] wait so i need to re-model the characters?
[2026-12-04T19:35:42Z] i dont want the characters to look bad in-game
[2026-12-04T19:36:15Z] does unreal engine work on web?
[2026-12-04T19:37:02Z] for web, what is the highest quality engine for game design and graphics
[2026-12-04T19:38:30Z] so its almost better to have a file people download? buiult in unreal for desktop and mobile?
[2026-12-04T19:39:42Z] yeah unread wont even load on my pc... so for web - nothing beats Babylon.js at all?
[2026-12-04T19:41:27Z] theres the engine and then the framework and plugins right? cuz i want really great graphics for this its important  - im almost tempted to write a new engine for this with ai altogether tbh - what do you think of that?
[2026-12-04T19:43:55Z] ok just do your thing - i think you know what i want - hard stop, update readme, push all to main and i need a handoff prompt at 90% daily for another ai [superseded by owner 2026-12-10 5:36 PM PT: the hard stop is now 80% daily, README owner log 103]
[2026-12-04T21:28:06Z] why does the girl have her arms out? fix that - she look weird
[2026-12-04T21:29:12Z] it needs to be https://lilsynn.com/game4 .. /game3 is another development you dont need to worry about ... work in game4 only
[2026-12-04T21:30:21Z] game is still laggy as hell
[2026-12-04T21:30:46Z] no both are laggy as hell
[2026-12-04T21:33:22Z] nothing happens when i enter chrome://gpu
[2026-12-04T21:35:17Z] oh im using firefox lol
[2026-12-04T21:55:44Z] yes
[2026-12-04T21:55:53Z] done
[2026-12-04T22:07:19Z] ur at 82% use .. do you remember what to do at 90%? [superseded by owner 2026-12-10 5:36 PM PT: the hard stop is now 80% daily, README owner log 103]
[2026-12-04T22:09:01Z] and push all to main now
[2026-12-04T22:10:35Z] did you update the readme? if not do so and link it in the handoff - give links and documentation in handoff to everything an ai unfamiliar with this game would need
[2026-12-04T22:11:06Z] add what? i never said that
[2026-12-04T22:13:54Z] is anything at all missing from the handoff or readme whatsoever?
[2026-12-04T22:16:10Z] include *everything* - do not omit a damn thing. also in game - the menu buttons suck . add that in to change them - add in everything cuz this llm aint gonna know anything about the game and im not gonna reexplain myself when u can document the right way

## Extra reference (added 2026-12-04 2:20 PM PT)

### Lag baseline (2026-12-04 3:40 PM PT)
Baseline measured 2026-12-04 3:30 PM PT in a sandbox (headless Chromium + SwiftShader, 1366×768, LOW). Triangle and draw-call counts don't depend on the GPU; fps and ms from that sandbox are NOT valid and weren't used. Meadow: 124 draw calls, 115k tris on screen, 211 active meshes, 12 lights (8 point lights), 301 PBR meshes, no shadow map, no post-FX, env probe rendered once. Realm 1 L1: 107 draw calls, 88k tris, 125 active meshes. Largest triangle source on screen: character models (~50k in the meadow). Tris are under the 150k budget; draw calls are over the 80 budget. CPU per frame in the sandbox: logic ~2.5 ms; animation evaluation ~0.2 ms (not the problem). Conclusion so far: no single CPU hotspot found, and the GPU side can't be measured without the owner's machine. Next: owner's F3 + F4 readings.
New tools: F3 line 2 = `CPU logic · anim · draw ms · N anims`; F4 (F3 open) = render-scale test 100/75/50/auto. Measurement scripts (Playwright, Chromium+SwiftShader, sandbox-only, not in repo): load with a LOW setting + save in localStorage, click Continue, read `scene.getActiveMeshes()` per category.

### Where the lag most likely lives (start profiling here)
- `js/gfx.js`: engine creation, quality presets (`applyQuality`), post-processing (`setupPost`), shadows (`setupShadows`, `addShadowCaster`, `updateShadowFrustum`), `dynamicResolution`, env probe/reflections (`createEnvProbe`, `refreshEnv`), `grassMaterial`.
- `js/meadow.js`, `js/realm1.js`, `js/world.js`: terrain subdivision (`terrSubdiv`), grass, props, particles, lanterns. Big triangle and draw-call counts come from here.
- `js/entities.js`, `js/actors.js`: NPC/enemy meshes, procedural secondary motion every frame, blob shadows.
- `js/main.js`: bootstrap and render loop. Make sure there is only ONE `runRenderLoop`.
- Settings persist in localStorage (`js/save.js`, keys `rth3_settings_v1` etc.). A saved HIGH preset survives reloads; reset it when testing LOW.

### Module map (all 17 files in js/)
actors (models, anim blending) · audio (Drive music stream, synth SFX) · entities (pickups, enemies, NPCs, combat FX) · game (state, combat, cards, codes, saving, attachWeapon) · gfx (renderer, presets, post-FX, sky, textures) · icons (SVG icon sprite) · input (keyboard/mouse, Xbox, PlayStation, touch) · main (bootstrap, title, area flow) · meadow (Level 0 house + Enchanted Meadow) · online (Supabase auth, cloud save, SYN wallet, store data) · online-ui (account screens, store UI, hooks into menus at runtime) · player (LIL SYNN controller, camera) · realm1 (Whispering Woods L1/L2, Shadow Man) · save (localStorage) · story (companions, cutscenes, prologue, portal) · ui (menus, HUD, dialogue, settings, rebinding, touch HUD editor) · world (terrain, colliders, props, particles).
Other folders: `assets/models/runtime` (models in use now), `assets/models/low` (low-poly fallbacks), `assets/models/next` (new, not wired), `assets/store` (store art), `assets/fonts`, `vendor/` (Babylon.js, loaders, Draco; do not swap for CDN or three.js), `supabase/` (functions + SQL).

### How to test and verify
- Local: `npx serve .   # then open http://localhost:3000/game/dev/`, open in **Firefox**. Press F3 for fps / draw calls / triangles / renderer string. If the renderer string says llvmpipe, SwiftShader or "software", the numbers are meaningless.
- Screenshots: headless Playwright with Firefox (`npx playwright install firefox`) at 1920×1080, 1366×768, 800×360 and touch 844×390. Look at every screenshot yourself and critique it before claiming a fix.
- Live check after a push: wait 1–2 min for Vercel, then `curl -s https://lilsynn.com/game/dev/js/<file>.js | md5sum` and compare with `md5sum game/dev/js/<file>.js` (release: `https://lilsynn.com/game/...` vs `game/...`). Not live until they match. Local: serve the repo root (`npx serve .`) and open `/game/dev/` (the base href is absolute). Hard-refresh Firefox (Ctrl+Shift+R) to beat cache.
- Rollback: `git revert <sha>` and push. Never force-push, never reset main.

### Secrets and access
- No keys are in the repo and none may be added. Supabase project `lilsynn-games` (ref hmhyfzwxvghagmkqlquh) and Stripe (TEST mode) keys must come from the owner; the client only uses the public anon/publishable keys already wired in `js/online.js`.
- Music: public Drive folder "LIL SYNN" (id 1eV-ACs7fMOgQIkWJkmkyBkEZQ1zviBH0). Streams only once the owner provides a Drive API key.

### Commit history of this handoff session (newest first)
28b811d worklist · a2b7a08 README lag note · bd42346 handoff lag note · 70d72ad full handoff · 4481373 gotchas + character pipeline · 670820e / 93ef735 models pointer · 6ae912a new models (not wired) · b5b8539 links + code map · 3bfc7b6 hard-stop status. Earlier: ec22346 (ports from game3: shadow-caster crash fix, quality presets, frame governor, click-to-move, centered menus), f3e52b4 (touch HUD + design system), e3dd430 asset path fix, a8a7370 Whispering Woods L2, 44314fd game4 prototype.

### Owner's working style (summary)
Direct, impatient with repeats, wants everything documented so he never re-explains. Tell him plainly what is done and not done; never call something fixed without proof from a real GPU. Show screenshots of visual changes. He tests on a weak PC in Firefox.

### Quality presets as coded (js/gfx.js `PRESETS`) — the lag work starts here
- LOW: shadows off, no bloom/glow/post, grass 0, flowers 160, dpr 1, msaa 1, particles 0.25, far 220, texCap 1024, terrain 0.45, `lite: true`.
- MEDIUM: shadows 1024, bloom+glow+post, grass 6000, flowers 900, dpr 1.25, far 340, texCap 2048, terrain 0.7.
- HIGH: shadows 2048, grass 14000, flowers 2000, dpr 1.5, fx on, msaa 4 (1 on Firefox), far 520, terrain 1.
- ULTRA: grass 24000, flowers 3200, dpr 2, msaa 4, far 800, texCap 4096.
- `resolvePreset()`: Settings "AUTO" starts on LOW, a one-time GPU benchmark (`autoBenchmark`) may upgrade it and saves the result as `autoPreset`; software GL forces LOW. A manually chosen preset is saved in localStorage and wins.
- Even LOW still lags on the owner's PC, so the remaining cost is NOT the toggles above: suspect terrain/mesh triangle counts, unmerged props (draw calls), character models, per-frame JS in actors/entities, materials (PBR + env probe), and any second render loop. Measure with F3 and Firefox's Performance profiler (F12 → Performance) before changing anything.

### Character pipeline
Every Blender script used to make the new models, what each stage does, the results and what failed: [tools/character-pipeline/README.md](tools/character-pipeline/README.md).

### Monetization ($100 deal)
The $100 deal and store pricing are specified in README.md (Design Bible, store/monetization sections). Its end date is an open owner decision. Store stays in Stripe TEST mode until the owner approves live.

### Owner's machine (given by the owner 2026-12-04 2:23 PM PT) — the target the game MUST run smoothly on
- GPU: **AMD Radeon(TM) Graphics** — integrated GPU on an AMD Ryzen APU (not a discrete card). Windows Task Manager reports it as "GPU 0".
- Driver 31.0.21927.4000 (dated 11/24/2026, current). DirectX 12, feature level 12.1.
- Memory: 4.0 GB dedicated (carved from system RAM; 2.0 GB already in use with the game not the focus), 13.9 GB shared. GPU utilization was 4% at the time (idle reading, not under game load).
- Browser: Firefox, hardware acceleration ON. On Windows, Firefox runs WebGL through ANGLE on Direct3D 11, so shader compiles and draw calls cost more than in Chrome; keep draw calls low and avoid shader variants created at runtime.
- What this means: integrated graphics shares memory bandwidth with the CPU. Fill rate (resolution × overdraw, transparent grass/flowers, post-FX) and draw calls are the bottlenecks, not raw triangle count alone. Target a steady 60 fps on LOW and 30+ on MEDIUM on this class of GPU (Radeon Vega / 610M / 680M-class iGPU). Ask the owner for the CPU model (Task Manager → Performance → CPU) if you need the exact APU.
- Check F3 on his machine shows an AMD renderer string, not "Microsoft Basic Render Driver", llvmpipe or SwiftShader. If it shows software rendering, the problem is Firefox/driver config, not the game.

## Update 2026-12-04 5 PM PT (owner session)
Owner, verbatim gist: characters looked horrible on phone AND desktop (Girl all yellow, Shadow Man black, LIL SYNN's clothes rip on attack); wants daytime nearly always; on-screen only melee, jump, dash with all other skills on a Grand Fantasia-style bottom bar (arrange, unlock, level, forge), same on desktop without the joystick; sign-in for shop and cloud save via Supabase + Stripe test; Drive music random; controllers later.
Root cause of the looks: `assets/models/low/*.glb` (14k decimations with broken UVs) loaded whenever LOW/lite, and the owner's machines auto-select LOW. Now always `runtime/`. Originals (1M tris, unrigged) are in `game/dev/assets/models/originals/*.glb`; read-only reference, never modify.
Done in this commit: models path, LOW texCap 2048, Realm 1 daytime, touch HUD trimmed, bottom bar tappable, `supabase/functions/drive-audio` source. See WORKLIST "Owner session 2026-12-04 5 PM PT".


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

- 2026-12-04 6:40 PM PT: training song and last-level song locked (no back/next) until played through once; README section 11 = music, credits, ROSIE playthrough reference.
- 2026-12-04 6:45 PM PT: README now opens with an owner requests log (17 items, each with status).

### 2026-12-04 LIL SYNN re-skin (rig fix)
- `assets/models/runtime/LIL_SYNN.glb` re-skinned: knees no longer bend backwards in Walk/Run (clips re-authored with proper knee/foot/arm/elbow motion, hip sway, bob), hands no longer weighted to the thighs (Attack sleeve stretch gone), arm/hoodie fused surface cut and capped so arm swings do not tear the flank. Same textures/material/look, same 17 bones and clip names (Idle/Walk/Run/Attack), Idle/Attack keys unchanged. 60.6k tris, 1.05 MB.
- Tools: `tools/character-pipeline/reskin_*` (see its README). GIRL still has the same knee bug and A-pose arms (next).
- Remaining: Walk/Run blend phase drift in js/actors.js (different speedRatios).

### 2026-12-04 GIRL re-skin
- `assets/models/runtime/GIRL.glb`: same knee-backwards fix (Walk/Run re-authored, gentler for the dress), arms lowered ~20 deg in Idle/Walk/Run/Attack (no more arms-out idle; Idle re-authored with breathing, Attack keeps its keys with arms adducted), face no longer weighted to the neck bone, skirt weighted root+thigh instead of feet (hem no longer whips). Same textures/look, 17 bones, same clip names. 1.42 MB.
- 2026-12-04 7:30 PM PT: README owner log rows 18-39 + "Owner design notes, 2026-12-04 evening" (kit, 4 classes proposed, cat missions, attic adoption letters, Never Known, duck/bow story).
- 2026-12-04 7:35 PM PT: songs never repeat after finishing except title and credits.

### 2026-12-04 7:30 PM PT Firefox bug (no characters/world in Firefox, Edge fine)
- Shipped (tested in sandbox Firefox, llvmpipe; not on owner GPU): module cache-bust (`index.html` import map, `?v=` per load), on-screen graphics diagnostics panel (`js/main.js` diagAdd / `window.RTH_diag`), context-loss save+reload-once (`watchContext`, sessionStorage `rth_ctx_reload` guard, `rth_autostart=continue`).
- Remaining: real root cause unknown. Owner to hard-refresh Firefox (Ctrl+Shift+R) and retest; if still broken, screenshot the pink "Graphics problem" panel and F3 renderer line. Unrelated issue seen: title shows "Back to my game (LIL SYNN)" on a fresh profile (CSS overrides `hidden`?).
