# ROAD TO HER: STATUS (what is DONE, what REMAINS)

Updated 2026-12-30 ~10:00 PM PT (Hark, README 222: Logan's hammer swing now rises out to his side and in front of his chest and never covers his face; README 221: Logan checked on every dream world and Cat map, Logan and Autumn have their own models, HUD tests updated, old model to-dos closed as superseded; README 215-220: the OWNER DIRECTIVE 2026-12-27 D1-D22 is built and published to /game/: Logan the blacksmith on every map and the only way to forge, Autumn the merchant with stones / buff cards / Health Packs, forge tabs with real stat bonuses, socketed stones, a thin top buff / debuff bar, class + level ability tables with specializations, ability-card forging, variable quest rewards, Give / Turn in on the action button, top icons + Gear screen, quest tracker everywhere with minimize, song bar under the coins row; before that README 212: ATTACK is now the big corner button with AOE / JUMP / DASH / BLOCK tight around it, a styled bottom bar with ATTACKS / AOE / ITEMS pages, the icon rail moved behind an actions arrow, and a backpack that sells to the Merchant; README 211: touch controls re-laid, JUMP is the biggest button in the thumb spot and the song bar sits at the top; README 209-210: new main-menu art with the nebula spinning around the eye; no access code any more, players create an account or sign in; before that README 205-208). **All Hark-buildable items are done. Only owner items remain:** your device check on the Moto G and the AMD PC in Firefox, your yes / changes on the tables in docs/DESIGN_DECISIONS_2026-12-27.md and on the Logan / Autumn look, and one real purchase. Music: new songs from the Drive folder reach the game automatically (README 208). This is the one-page answer. Details live in HANDOFF.md (top entries), WORKLIST.md (top) and the README owner log. Machine copy for the Home panel: `status.json` (same folder). **Every run that changes status updates both files.**

Live: https://lilsynn.com/game/ (release) · dev: https://lilsynn.com/game/dev/ · admin: https://lilsynn.com/game/admin

All results below are from headless tests in Hark's sandbox: direction only, not the owner's phone or PC.

## Realms (all 9 finished)

| # | Realm | Levels | Guardian (L21) | Boss (L41) | Extra |
|---|---|---|---|---|---|
| 1 | Whispering Woods | 1-41 | the ancient corrupted tree spirit | Fear | Art pass (glow plants, god rays, mist) README 159 |
| 2 | Lost Kingdom | 42-82 | the Gate Golem | Pride | Art pass (kerbs, gate arches, braziers) README 158 |
| 3 | Skybound Isles | 83-123 | the Thunder Kite | Impatience | Gliding (js/skybound.js) README 151 |
| 4 | Shadow City | 124-164 | chase, then rooftop duel (js/chase.js) | The Crowd | Neon Ride driving + guardian chase README 152/158 |
| 5 | Sunken World | 165-205 | the underwater guardian (ally) | Anger | Art pass + real swimming (js/sunken.js) README 147 |
| 6 | Forgotten Realm | 206-246 | optional temple guardian | Shame | Art pass (temples, runes) README 159 |
| 7 | Cosmic Frontier | 247-287 | the Constellation Beast | The Void | Art pass (crystal walkways, moons) README 158 |
| 8 | Shadow Dimension | 288-328 | Shadow Man's trial | The Record | Art pass (inverted, floating islands) README 159 |
| 9 | Dragon's Realm | 329-369 | the Purple Dragon (first sighting) | The Mirror, then the Purple Dragon | Art pass + finale concert stage + heart song README 158/159 |

## DONE

- Prologue (studio, necklace, duck takes the bow, portal) and Level 0 training: house, 9 secret rooms, pool swim/dive, crawl, vine climb, combat ring, agility course, Synn Manor
- All 369 levels in 9 realms: guardian at Level 21 and boss at Level 41 of each realm; Keeper, Shardwright and travelers placed
- Level 369 finale: The Mirror, then the Purple Dragon; reunion in the arena; concert stage with Rescue You (Acoustic); heart song (36 bars); credits
- Pink Whale hub, world map and fast travel (after Level 15)
- Art pass on every realm (all 9)
- Swimming (Sunken), gliding (Skybound), Neon Ride driving + guardian chase and rooftop duel (Shadow City)
- Secret worlds: Trailer Park (1001), Christmas Tree Lane Fresno (1002, house beacons, Dayton trap door, 24 Easter eggs), Hidden Concert Stage (1003, code HEADLINER) with show rewards
- Codes: SYNTIENT room, ENCORE replay, GOLDENTICKET (opens every secret world, doubles the first show), ROSIE, YELLOW DRESS (Play as Her), TRAILERPARK, FRESNO, outfit codes
- Wardrobe outfits (7 looks from codes + 7 store rows) and ACOUSTIC mode
- Day/night cycle, weather, twilight memory flashbacks, 14 biomes, cryptids
- The Cat as Sparx (fetch, Psi Bolt, steal, heal), status effects, forge, durability and repair, classes at Lv 10, NPC quests, mob loot
- Mounts: 40 store mounts (8 dragons with breath + glide, wolves, beasts, rocs, boards) + DEVMOUNT / DEVFLY; new buffs on all 526 shop items
- Shop LIVE in Stripe; contact@lilsynn.com owns all 526 items; admin panel at /game/admin with live ops (mail, bans, maintenance, MOTD)
- Graphics: quality tiers, lighting pass, graphics pass 2, LOW triangle pass, GPU-loss recovery; mobile HUD and controls; always-on music bar, no song repeats
- Admin panel extras: two-step login (authenticator app), Errors tab, Access codes tab (README 168, Hark design; no longer gates the game since README 210)
- Six README 5.5 secret worlds: Cloud Kingdom, Giant Garden, Crystal Symphony, Sweet Kingdom, Musical Dimensions, Magical Kitten Sanctuary (codes, GOLDENTICKET, Pink Whale map buttons; 6 treasures each) (README 167, Hark design)
- Bow-from-duck scene: the duck waddles up with the bow, he kneels, it drops it in his hand, then the reunion (README 166, Hark design)
- Dayton demon boss: wake it under 637 E Dayton, 520 HP, phase 2 at half (imps, faster), 150 SYN + 120 XP once (README 165, Hark design)
- Store art for each mount: all 40 store mounts show their own in-game model (dragons, wolves, beasts, rocs, boards in their element colours), launch mounts keep their hand-made art (README 169)
- Pink Whale hub (OWNER SPEC 2026-12-18): a walkable level inside the flying whale with a save crystal, health fountain, the Merchant and Logan the blacksmith (both kids), the Cat's bed, a control station (travel menu: levels up to your current one, secret worlds) and no mobs (README 170)
- Small story text: Trailer Park song (Just Tonight) + Hidden Spell name (The Last Verse), aliens' lines per realm, famous-landmark names, 9 home memories (Journal -> Memories), Her-mode quest text (README 171, Hark design)
- Thinner LOW grass/ground on phones (phone + LOW only: grass, flowers, leaf carpet, terrain), LIL SYNN and the Cat keep full detail (README 172)
- Fresno CHRISTMAS TREE LANE sign reads right from both directions (no mirrored text) (README 173)
- Studio Vault and porch camera fixed (a maple grew through the vault, leaves no longer fall indoors, cutscene cameras stay in front of walls and under the porch roof), attic brighter on LOW (README 174)
- Click-to-move ignores LIL SYNN and companions (flaky Pool Grotto click fixed); the Cat leaps with a procedural arc (nose up/down, stretch, landing squash) and trots (README 175, Hark design)
- Keeper / Shardwright portals into the six README 5.5 worlds: a third talk with the realm's guide opens a portal, stepping through opens the world for good on the Pink Whale map (README 176, Hark design)
- Keeper / Shardwright hint at the portal on the second talk (README 177, Hark design)
- GPU-reset recovery re-checked: both rounds come back to play (the old round-2 stall was the test's time limit) (README 178)
- README 180 (a0ef73b): castle + HER + doc fixes, attic letters + Never Known + the Cat's last letter, reunion bow tie, full credits cast, endings (Standard / True / Completionist / Shadow Man lore), 18 realm memories + 9 musical + 9 feathers in the Journal
- README 181 (9d83641): every dead code acts in play, the Magic Sword (Lv 1-369, Logan forges it), Cat HP / 12-min knock-out / revive / levels
- README 182 (c33991e): The Wish (3 uses per playthrough, NG+ path)
- README 183 (791e307): the Cat's sunglasses mission (he wears them), Sunken guardian tells of Shadow Man's fragments, Second Wind from the Pink Whale fountain
- README 184 (e771ae0): stars per level (hearts, the Cat stayed up, par time)
- README 185 (30ede1f): 21 achievements (toast once, Journal list)
- README 187 (85423a7): Lost Kittens quest log with personalities + reward for all
- SONIC BOOM 'Maximum Sonic Blast': Sonic Blast card at its top level Lv 10 (README 188)
- README 191-202: Play as Her, NG+ Secret Opening, Dreaming Whale, melody routes + doors, Mirror echo, Cat menu / tokens / shop, Magic Book, 14 musical weapons + class attacks 3/4, daily challenge, creature riding + gravity zones, full main menu + 3 save slots, SMART VIEW + colour-blind shapes
- README 203 + 207: legendary sets (Neon King, Midnight Crown, Starlight for HER) live in the store
- README 204-206: stairs verified, ivy top edge, NG+ black-portal beat, Sunken ally guardian talk, Second Wind tested
- README 215-220 (OWNER DIRECTIVE 2026-12-27, built in game/dev, headless only, NOT published to /game/ yet): Logan the blacksmith stands on every map and is the only way to forge (gear / stones / ability cards / repair); the Merchant is Autumn (potions, Health Packs, buff cards, stones, weapons); every gear forge adds a real bonus stat; 15 stones with trade-offs and specials; stones from Autumn, quests, bounties, a find on every level and NPC gifts; a thin top bar for permanent + timed buff / debuff cards with countdowns; base abilities Lv 2-8, class abilities to Lv 75, specialization at Lv 40 / Rank III at 70; new abilities never remove old ones (you choose in Gear); ability cards gain attributes when forged; quest rewards vary (sometimes a stone); the action button reads Give / Turn in at quest NPCs; World Map / Store / Journal top icons, View + Cards & Gear in Settings, a Gear icon on the bottom bar; a quest checklist on every level (tap to minimize); song bar under the coins row (details: docs/DESIGN_DECISIONS_2026-12-27.md)
- README 212: phone HUD reworked: ATTACK is the biggest button in the corner (shows the attack you picked), JUMP, AOE, DASH, BLOCK tight around it; a styled bottom bar with 3 pages (ATTACKS / AOE / ITEMS), tap a slot to cast it and make it your ATTACK / AOE; the icon rail is behind the ▲ actions arrow (only pause stays up top); a backpack (Gear, Items, Potions & Mana, Mounts, Cards, Hotbar) where you can store, discard and sell old items to the Merchant for broken hearts (store purchases are protected); PC unchanged
- README 211: phone controls de-crowded: JUMP is the biggest button in the right-thumb spot, ATTACK next to it, DASH / BLOCK / PET / favourites on a spaced arc (nothing touches); the song bar is a slim bar at the top under the hearts; street, time and USE labels each have their own space (headless only; check on your phone)
- README 210: no access code any more: every visitor gets the account popup (Create account or Sign in, two equal buttons) and then plays; a saved sign-in goes straight to the menu
- README 209: your new main-menu art; the nebula spins around the eye (one turn every 48 s), LIL SYNN, the eye, planets and rocks stay still (headless only; check it on your phone and PC)

- Logan (young blacksmith: apron, goggles, soot, working hammer) and Autumn (young merchant girl in autumn colours with a satchel and a little crate stall) have their own models on every map and the Pink Whale (README 221, Hark design, phone-light)
- Logan's hammer swing rises out to his right side and in front of his chest (shoulder height at the top) and never crosses his face from any camera angle (README 222, headless-checked from 3,936 views)

## REMAINS: Hark builds or designs these (no owner input needed)

**All done (README 222, 2026-12-30).** Nothing Hark can build is left; everything below is checked. What remains is in WAITING ON THE OWNER.

From the full audit of 2026-12-18 (README "Remaining items 12/18/26", detail with files in docs/AUDIT_2026-12-18.md: 38 verified, 17 partial, 29 missing, 11 owner-only, 10 doc contradictions). The DONE list above was correct for what it names, but it was not the whole game the README describes.

- [x] Story: attic adoption letters + Cat reading scene + 'Never Known' in the attic (VERIFIED a0ef73b)
- [x] Story: reunion beat where she ties the bow back in her hair (VERIFIED a0ef73b)
- [x] Story: Play as Her as its own story (reversed opening, his glasses, fight against herself) + her mage kit (Heart Bow, Moon Staff, Star Orb, her cards, shove) (BUILT README 191, js/her.js; blue-eye look needs an owner check)
- [x] Story: New Game+ Secret Opening and The Wish; True / Completionist / Shadow Man lore endings (BUILT: endings, The Wish, Secret Opening scene README 192, black-portal beat with the Dragon README 205)
- [x] Story: 18 realm memory frames (levels 9 and 27), cracked memories, musical memories (VERIFIED a0ef73b)
- [x] Story: inside-the-whale adventure (talk to the whale, tiny creatures, musical puzzles, kitten, starfish) (BUILT README 193, js/whaledream.js)
- [x] Story: 3-6-9-note melody routes to secret worlds (BUILT README 194, js/melody.js)
- [x] Story: credits cast with The Keeper, The Shardwright and the other model characters (VERIFIED a0ef73b)
- [x] Story: fix doc contradictions + name her one way on screen + tower vs castle + bows->mana decision (see README Remaining items 12/18/26) (FIXED a0ef73b)
- [x] Cat: own HP, knock-out 12 min, revive, own levels; his sunglasses + attic letter missions (VERIFIED 9d83641 / 791e307 (HP, KO, levels, both missions))
- [x] Cat: cat tokens, rewards ladder, cat shop, petting, grooming, hiss arrow (BUILT README 196, js/catplus.js); Lost Kittens log built (README 187)
- [x] Combat: the magic sword Lv 1-369 (built README 181), the Magic Book (BUILT README 197, js/book.js)
- [x] Combat: more musical weapons + MUSIC BOX, 4th class attacks, Second Wind source (BUILT: SONIC BOOM README 188; Second Wind 791e307; musical weapons + MUSIC BOX + class attacks 3 and 4 README 198 js/arsenal.js) [was: musical weapons + MUSIC BOX + 4th class attacks left)
- [x] Progress: daily challenge (BUILT README 199, js/daily.js); stars, achievements (built), melody / key doors (BUILT README 194)
- [x] Codes that only show a message: BOSS MASTER, LOST KITTENS, BLACK CAT, CAT DAD, PINK STORM, WINGS; SHADOW MAN / CELLO / MUSIC BOX apply only after reload (VERIFIED 9d83641)
- [x] World: creature riding (Woods, Skybound), Cosmic gravity zones (BUILT README 200, js/creatures.js)
- [x] Menus: full main menu + 3 save slots (BUILT README 201, js/menuplus.js), SMART VIEW camera + colour-blind telegraph shapes (BUILT README 202, js/viewplus.js); headless only
- [x] Store: legendary sets + premium forge-card rows (game side BUILT README 203; the 3 legendary rows are INSERTED and live in Supabase shop_items, verified 2026-12-21 4:23 PM PT: Neon King 1,000,000, Midnight Crown 1,250,000, Starlight (HER) 1,500,000 SYN, owner-approved prices, README 207)
- [x] Polish: vine ivy ragged top edge on the training wall (BUILT README 204; headless screenshot only, Hark design)
- [x] The Mirror copies his moves and weapons (BUILT README 195); training house stairs re-checked (VERIFIED README 204: 9 treads to the loft studio at 3.97 m)
- [x] README 183 in-play tests: Second Wind at the Pink Whale fountain works; the Sunken guardian fragments lines were never reachable (the guardian is an ally, no fight) and now play when you Talk to it (FIXED + TESTED README 206)

## OWNER DIRECTIVE 2026-12-27 (D1-D22): status per item (README 215-220)

All 22 are BUILT and wired into real game state, headless-tested only (tests directive215.mjs, maps215.mjs, hud219.mjs). Published to /game/ (README 215-220 at ~7:45 PM PT, README 221 after it). maps215.mjs now covers all six dream worlds and the Cat map (README 221). What is left is your device check and your yes / changes on the Hark design numbers.

- [x] D1 top icons (Map / Store / Journal), View + Cards & Gear in Settings · D2 Gear icon + Gear screen · D15 action bar = your Gear loadout (README 219)
- [x] D3 Logan forges / Autumn trades · D4 Logan on every map, no global forge · D5 forge tabs · D6 Autumn's stock · D7 forging changes real stats (README 215)
- [x] D8 stones (trade-offs, specials, passive + conditional) · D9 stone sources · D10 variable quest rewards (README 215 + 218)
- [x] D11 class selection + specialization · D12 level / class ability tables · D13 replace cards, never lose old ones · D14 ability-card forging (README 217)
- [x] D16 thin top buff / debuff bar · D17 permanent + timed modifiers with countdowns · D18 stacking + independent expiry (README 216)
- [x] D19 contextual action button (it already was one; now live verbs) · D20 Give / Turn in handoffs (README 218)
- [x] D21 quest checklist on every level + minimize · D22 song bar under the coins row, street / place + time line (README 220)

## MUSIC (README 208)

- Rules (owner, unchanged): title = After The Cello, training = I Did It Again (once, then random), last level = Rescue You (Acoustic), credits = Rescue You; everything else random, no immediate repeats (re-checked headless README 208; the credits song is now kept out of the rotation too).
- **To add a song:** put the audio file (MP3 best) in the Google Drive folder "LIL SYNN" or one of its subfolders (not Video), with sharing "Anyone with the link". Within about 30 minutes the GitHub Actions sync (.github/workflows/sync-tracklist.yml) adds it to tracklist.json and it joins the random rotation. Delete it from the folder and it drops out. No code change, no Supabase redeploy.

## WAITING ON THE OWNER

Only these are left (all Hark-buildable items are done as of README 222): (1) device check on the Moto G and the AMD PC in Firefox, (2) yes / changes on the tables in docs/DESIGN_DECISIONS_2026-12-27.md and on the Logan / Autumn look, (3) one real purchase.

- Try the new phone HUD (README 212) on your Moto G: ATTACK / JUMP / AOE / DASH / BLOCK sizes and spacing, the bottom bar (swipe pages, tap = cast + pick), the ▲ actions row, the backpack, and the sell prices (25% of value, paid in broken hearts)

- Try the OWNER DIRECTIVE build (README 215-222, published to /game/) on your Moto G and PC: walk to Logan (he is on every map; K marks him), Autumn's Stones and Buff cards tabs, socket a stone, the thin top buff bar, the Gear icon and Gear screen, the top Map / Store / Journal icons, the quest tracker minimize, the song bar under the coins, Logan's hammer swing. Say what to change (Only you can do this)
- Say yes or change the Hark design tables in docs/DESIGN_DECISIONS_2026-12-27.md (stones, prices, buff cards, ability names and levels, specializations, reward rates, and the new Logan / Autumn look) (Not blocking)

Nothing is blocked on an owner design or story answer any more. These are things only he can do:

- [ ] Play it on your Moto G and AMD PC in Firefox (and High on a strong GPU) and say what looks or feels wrong (Only you can do this)
- [ ] One real purchase to prove SYN lands (skipped for now; you said no money for a test) (Only you can do this)
- [ ] Optional: say yes / change any Hark design (outfit looks, ACOUSTIC, GOLDENTICKET, show rewards, numbers in docs/DESIGN_DECISIONS_2026-12-16.md) (Not blocking)
- [ ] Assets only you have: a second menu image with his head turned, your gold signature for the credits, an ElevenLabs voice clone if you want voiced lines (Not blocking)

## Built as Hark designs (owner may change)

Outfit looks and prices, ACOUSTIC = acoustic-only music + softer SFX, GOLDENTICKET = every secret world open + first show doubled, HEADLINER rewards (30 SYN + 80 XP + Headliner Pass, then 3 SYN x 20), and the kept PROPOSED numbers (mounts, Cat, guest SYN cap 500, Dragon HP 80,000,000, heart song 36 bars, chase). See docs/DESIGN_DECISIONS_2026-12-16.md.

## Older lists

 docs/REMAINING_2026-12-05.md and HANDOFF "OWNER WANTS, NOT DONE" (2026-12-05) are history; where they disagree with this file, this file wins.
