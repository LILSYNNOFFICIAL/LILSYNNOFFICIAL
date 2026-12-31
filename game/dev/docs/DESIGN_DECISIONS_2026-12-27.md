# ROAD TO HER · Design decisions for the OWNER DIRECTIVE 2026-12-27 (README 215-220)

Built by Hark 2026-12-30 PT in `game/dev/` only (not published to `/game/`). **Every name, number, price and drop rate below is Hark design: the owner may change any of it.** Where a number lives is given so a change is one edit. The directive itself: [OWNER_DIRECTIVE_2026-12-27.md](OWNER_DIRECTIVE_2026-12-27.md). Tracking: WORKLIST.md "OWNER DIRECTIVE 2026-12-27" D1-D22.

## Conflicts found and how they were resolved (directive section 10 asks for this)

| # | Existing behaviour | Directive | Resolution |
|---|---|---|---|
| C1 | README 95 (2026-12-09): a global Forge (anvil icon on the rail, K key, pause menu "The Forge", main-menu "Upgrades", Cards & Gear "Forge" button) | D4: forging only through Logan, physically, on every map | Directive wins. None of those open the forge any more: they **mark the nearest Logan** (marker + minimap dot + distance toast). The anvil rail icon is hidden; K = "Find Logan". `js/logan.js` `g.openForge` only opens next to Logan. |
| C2 | "The Merchant" (unnamed) sells potions, cards, forge cards, weapons, armor, repairs | D3/D6: Autumn = merchant + item trader | The Merchant **is Autumn** (name on the panel and the interact). She keeps weapons (existing economy, directive allows either) and adds Stones, Buff cards and Health Packs. Logan only forges, sockets, card-forges and repairs. |
| C3 | README 212: the bottom bar's last button is the 🎒 backpack | D2: a dedicated Gear icon on the bottom bar | The bar keeps its 7 boxes (no layout change for the owner's thumb); the last box is now the **Gear** icon, and the **Backpack is a tab inside Gear** (one tap further, sell at Autumn unchanged). PC: a Gear box (I) at the end of the attack bar. |
| C4 | README 212-214: Map, Journal, Store, View, Cards & Gear, Forge in the ▲ actions row (touch) / the rail (PC) | D1: Map, Store, Journal as top icons; View + Cards & Gear into Settings | Touch: Map / Store / Journal are top icons beside pause; the ▲ actions row keeps the rest (auto-run, weapon, mount, settings). PC: rail keeps Map / Journal / Store + adds Settings; View, Cards & Gear and the anvil left the rail. Settings has a new first tab **Game & view** (View mode, Open Gear, Show me Logan, Auto-run). |
| C5 | Queued 2026-12-27 2:14 AM proposal "▲ becomes a Menu button" | D1 replaces it | **Not built** (per the owner's directive). |
| C6 | `s.hotbar` / hb212 pages auto-fill new cards | D13: new cards must never remove old ones; player chooses | Kept: a new ability goes into an empty slot only; otherwise it waits in Gear with a NEW badge. Gear's loadout replaces a slot's card, the old card stays owned. |

## Stat layer (js/charmods.js, js/charhooks.js)
One sum of points from: forge bonuses (`s.eqx`), socketed stones (`s.sockets`), buff-bar permanent cards, timed effects (`s.mods`), class specialization. Applied through the existing gear hooks (damage, crit, taken, dodge, speed, cooldowns, mana, regen, max hearts, life steal).

| Point | Effect | Cap |
|---|---|---|
| atk 1 | +1% damage | — |
| mag 1 | +1% card / magic / area / ranged damage | — |
| def 1 / mdef 1 | -0.4% melee / magic damage taken (negative = more damage) | 60% |
| crit 1 | +1% critical chance | — |
| spd 1 | +1% move speed | floor 50% |
| hp 1 | +1 max heart | — |
| regen 1 | 1 heart / minute | — |
| fire 1 | -1% fire / hazard ('env') damage | 90% |
| dodge 1, cdr 1, mana 1, steal 1 | +1% dodge, -1% card cooldown (cap 40%), +1% mana regen, 0.01 heart per hit | |

Stacking (D18): each effect has a key (its source). Same key = timer refresh (no double stack); different keys add; each expires on its own and stats are recomputed (nothing is subtracted by hand).

## Logan's forge (js/forge.js)
Tabs: **Forge gear** (hoodie, aviators, weapons, Block) · **Stones** · **Ability cards** · Repair · Card pouch. Old costs / chances unchanged (95% -7%/level, forge cards add chance).
- Every successful equipment forge also adds one bonus stat (doubled on every 5th level): hoodie def 2 / mdef 2 / regen 0.25; aviators crit 1 / mag 2 / mana 4; weapons atk 2 / crit 1 / mag 2; Block def 1 / mdef 1. (`stones.js BONUS_POOL`)
- Ability cards: Lv 3, 6, 9 each add an attribute: Power +12% damage, Swift -10% cooldown, Focus -25% mana, Reach +20% radius (`cards.js CARD_AFFIX`). Forging improves a card you own; it never unlocks one.

## Stones (js/stones.js)
Sockets: hoodie 2 (+1 at Lv 15), aviators 1 (+1 at Lv 15), each weapon 1 (+1 at Lv 10, +1 at Lv 20). Only worn gear counts (weapon in hand). Socketing free; taking out 3 broken hearts (stone returned).

| Stone | Tier | Stats | Special |
|---|---|---|---|
| Fury Ruby | 1 | atk +8, def -4 | |
| Sage Sapphire | 1 | mag +10, atk -3 | |
| Guardian Onyx | 1 | def +10, spd -4 | |
| Veil Pearl | 1 | mdef +10 | |
| Swift Opal | 1 | spd +8 | |
| Lucky Topaz | 1 | crit +5 | |
| Ember Heart | 2 | atk +3 | strikes burn +25% a second later |
| Frost Tear | 2 | mdef +4 | 20% of hits slow the foe (Bass Shake) |
| Blood Garnet | 2 | steal +3, def -6 | |
| Ward Amber | 2 | fire +40, regen 0.5 | passive hazard protection |
| Echo Quartz | 2 | cdr +8, mana +15 | |
| Cursed Obsidian | 3 | atk +18, hp -1 | |
| Last-Stand Moonstone | 3 | — | below 30% hearts: +20 atk, +20 def |
| Thorn Jade | 3 | def +3 | melee hit on you: 30% lash nearest foe ×2 weapon damage |
| Phoenix Ash | 3 | hp +1 | once per map, get up at 1 heart |

Sources (D9): Autumn sells tier 1 (45 SYN) and Ember / Frost / Amber (160 SYN); NPC quest hand-ins 30% a stone (final chain step 60%, tier 3 possible); level bounties 15%; one glinting stone find per regular level (pocket area, tier 3 possible after Level 120, collected once with the action button); first talk with a quest NPC / traveler / Keeper / Shardwright on a map 8%.

## Variable quest rewards (D10, js/npcquests.js + js/logan.js rollQuestBonus)
Fixed chain reward unchanged (cards, XP, SYN) + a roll: 30% stone (weighted tier 1 ×6 / tier 2 ×3 / tier 3 ×1), 25% a buff card or Health Pack. Last step of a chain: 60% stone, tiers up to 3. Bounty: 15% stone, 10% item.

## Autumn (D6)
New: Health Pack 6 SYN (mends 5 hearts; usable from the ITEMS page / bag), Stones tab, Buff cards tab. Prices above / below.

## Buff / debuff top bar (D16-D18, js/buffbar.js)
5 slots (keys 9 0 - = ` on PC, tap on touch). Permanent cards are never spent; temporary cards are spent on use.

| Card | Kind | Effect | Price |
|---|---|---|---|
| Fire Ward | permanent | fire +50 (fire / hazard protection) | 120 |
| Iron Skin | permanent | def +8 | 90 |
| Spell Guard | permanent | mdef +8 | 90 |
| Keen Eye | permanent | crit +3 | 110 |
| Glass Heart | permanent | atk +12, def -10 (debuff side) | 140 |
| Moon Shell | 25 s | mdef +100 (the directive's example) | 25 |
| Fury Chord | 20 s | atk +25 | 25 |
| Bulwark | 20 s | def +60 | 25 |
| Allegro | 15 s | spd +30 | 20 |
| Berserk Riff | 15 s | atk +40, def -30 (debuff side, shown red) | 30 |
| Lullaby | 30 s | regen 6 | 30 |

The existing status icons (js/status.js: mob debuffs, card buffs) are unchanged and still show under the hearts.

## Classes and abilities (D11-D13, js/abilities.js)
- Base table before a class: Lv 2 Riff Jab (shot ×1.8), Lv 4 Stomp Beat (area 3.5 m ×1.5), Lv 6 Twin Notes (2 homing ×1.4), Lv 8 Power Chord (cone 4 m ×2.0, 6 mana).
- Class at Lv 10 (unchanged). Class tables: Lv 10 / 20 (progression.js), 30 / 40 (arsenal.js), and new Lv 50 / 60 / 75:
  - Bladesinger: Symphony Edge (cone 5.5 m ×3.2), Finale Blade (area 5 m ×3.6, 15 mana), Cadenza Storm (area 6.5 m ×4.5, 20 mana)
  - Starbow Ranger: Starfall (target area 6 m ×3.2, 15 mana), Comet Trail (7 ×2.2, 20 mana), Nova Shot (×9, 25 mana)
  - Maestro: Grand Finale (area 7 m ×3.4, 25 mana), Time Signature (stop 6 s, 20 mana), Opus (10 ×2, 30 mana)
  - Echo Guardian: Wall of Sound (block 7 s), Sub Quake (6 m ×3, stun 1.5 s), Resonance (block 5 s then ×4.5 in 7 m)
- Specialization at Lv 40 (choose one; Rank II), Rank III at Lv 70 doubles it: Bladesinger Blademaster (atk 8, crit 4) / Spellblade (mag 10, mdef 6); Ranger Sharpshooter (crit 8, atk 4) / Windrunner (spd 10, dodge 5); Maestro Virtuoso (mag 12, cdr 6) / Conductor (mana 30, mdef 8); Guardian Bulwark (def 14, hp 1) / Warden (mdef 12, regen 0.5).

## Navigation (D1 D2) and HUD (D21 D22)
See conflicts C3-C5. Tracker: every place now draws a checklist (objective + active NPC side quests + bounty); tap the header to minimize (saved). Touch: song bar directly under the coins / mana row; the Offline / Guest badge moves below it; street (Fresno) or place name + time on the next line; the buff bar on its own line in the same stack.

## Contextual action button (D19 D20) — answer to the owner's question
The round button that read "Pet" near the Cat is, and always was, the **general contextual action button** (E on keyboard, Y / △ on a pad, USE on touch): it shows the verb of the nearest interactable. Audit 2026-12-30: doors (Open, Knock, Unlock, Enter), NPCs (Talk, Trade, Forge), the Cat (Pet), pickups (Pick up, Take), objects (Pull, Light, Read, Rest, Touch, Climb, Ride, Drive, Board...) — 40+ verbs in the code. New: verbs can change live (README 218): a quest NPC reads **Give** ("Give 3 lanterns to Rosa") when you carry what they asked for, **Turn in** when a hunt is done, and the button hands the items over.

## Logan + Autumn kid models (README 221, Hark design 2026-12-30; owner may change)
Before: both kids were the generic hooded NPC (makeHooded, a robe + hood + void face) scaled to 0.7, plus an anvil for Logan, so the blacksmith and the merchant looked like every robed stranger. Now each has an own procedural model in js/kidnpcs.js, in the game's existing NPC style (primitive shapes, PBR, no textures), built at kid height (~1.3 m):
- **Logan, young blacksmith:** linen shirt with rolled sleeves, a thick brown leather apron (bib + long panel + neck strap + brass buckle), leather gloves, dark work trousers and boots, messy dark hair with amber goggles pushed up on the forehead, soot smudges on his cheek, apron and forearm, and a hammer in his right hand that slowly works (lift, strike, rest, about one blow every 2.4 s) next to his anvil and forge.
- **Autumn, young merchant girl:** autumn colours: rust flared skirt with a darker hem, burnt-orange top, mustard scarf with a hanging end, auburn hair with a fringe and two braids tied in mustard, an orange leaf clip, a leather satchel on a cross strap, stockings and little boots; she sways gently. On the levels and Realm 1 she stands at a small crate stall (gourds and apples) with her lantern on it (the old merchant always carried a lantern on the dark maps); in the meadow and on the Pink Whale she uses the stall that is already there.
- **Phone budget:** all parts of one kid are baked into one mesh with vertex colours (one shared material per kid, cached), Logan's swinging arm + hammer are 2 more meshes: Logan 3 draws / ~1.5k triangles, Autumn 1 draw / ~1.0k (+ crate 1 draw / ~0.45k + the lantern she always had). The old hooded kid was ~1.1k triangles and 3 draws; tests/kids221.mjs fails above 1.6k triangles per kid.
- Where: every Logan (js/logan.js placeLogan: levels, Realm 1, meadow, secret / dream worlds, Cat maps; the Pink Whale deck) and every Autumn (levels-flow, realm1, story.js meadow, the Pink Whale deck).
