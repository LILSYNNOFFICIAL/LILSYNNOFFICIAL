# Design decisions made by Hark for the owner ("make it up", 2026-12-16 9:04 PM PT)
All marked **Hark design, owner may change**. Nothing here overrides anything the owner wrote earlier in the README.

## Built
- **HEADLINER show rewards** (js/concert.js headlinerFlow): first show = 30 SYN + 80 XP + loot "🎤 Headliner Pass"; each later show = 3 SYN, for the first 20 after that; then no pay.
- **GOLDENTICKET** (game.js CHEATS, levels-flow.js, secret.js): "bonus areas" = every secret world open on the Pink Whale map (Trailer Park 1001, Fresno 1002, Hidden Concert Stage 1003), and the first Headliner show pays double (60 SYN, 160 XP).
- **ACOUSTIC** = acoustic-only music + softer SFX (built 2026-12-16 1 PM, README 160).

## Decided (values to keep; numbers already in code unless noted)
- Tap-to-walk on touch: NO. A tap stays lock-on (avoids mis-taps in fights); the joystick walks. Click-to-move stays desktop only.
- Cat strength: keep as built (fetch within 8 m, Psi Bolt, steal rate); tune only if the owner says it is too strong.
- Names table (docs/STATUS_AND_MASTERY.md): keep the PROPOSED names.
- Mount numbers: keep (wolf x2.0, Fang Snap 22 / Pounce Rush 38 / Moon Howl 10, flight 7.5 / 9 m/s, 45 m ceiling), store mounts stay sturdy.
- Guest SYN merge cap: keep 500. SYN play-earn cap: keep 1,000,000 / 24 h.
- Dragon HP: keep 80,000,000 (a late-game wall by design; 780 was a typo-scale test value).
- PROPOSED numbers elsewhere (gear.js STATS, durability, glide, heart song 36 bars, chase numbers): keep.
- LOW grass/ground thinning on phones: allowed only if LIL SYNN and the Cat keep full detail. DONE 2026-12-18 (README 172): phone + LOW only, grass x0.6, flowers x0.6, leaf carpet x0.55, terrain subdivisions x0.75; leads untouched.

## Built 2026-12-17 (Hark design, owner may change)
- Dayton demon boss: 520 HP, phase 2 at half with 3 imps and +35% speed, reward 150 SYN + 120 XP once; ending line: it was only ever hungry for someone to come down and not run.
- Bow-from-duck: the duck follows her through the portal and brings the bow to him at the reunion once he stops chasing and kneels (fits DECISIONS 4: recovered in the final realm just before the reunion).
- Six 5.5 secret worlds: the README only names them, so each is a themed island with 6 treasures (Sun Drops, Dewdrops, Singing Shards, Golden Jellybeans, Lost Notes, Sleepy Kittens), reward 40 SYN + 100 XP + a lore line once; entry by code or GOLDENTICKET map buttons; Keeper / Shardwright portals not wired.
- Admin extras: TOTP two-step (Require switch off by default so he cannot be locked out), error log grouped by message for 7 days with a 30-day purge and a 120/minute cap, access codes stored only as SHA-256 hashes.

## OWNER SPEC 2026-12-18 (not a Hark design): the Pink Whale hub (README 170)
Owner, voice-typed (Hark's reading in brackets): "The pink whale thing... it's actually not exactly a menu but then again it is. Pink whale is a level where the character is within the canopy of the pink whale (glb should have been provided) and in there is a save crystal and health [fountain], the merchant and Logan the blacksmith (he forges items) and remember they're both kids... unless you use [a cheat code] (already defined), you unlock the pink whale and you can go back to any prior level so long as you don't go above your current level... think of the pink whale like the airship in Final Fantasy X. It's an area where the character can get items, forge items and rest and go to any prior level but not above their current level that they haven't beat yet... levels they have passed they can travel back to [to] do extra stuff like weapons and items and cat side quests (... if you pass all of them the Fresno level is unlocked (unless you enter the code (already defined))). Document it and build it as well. There are no mobs on this level." Then: "Inside the pink whale will be a control station as it soars along in the sky. If you interact with it, it then brings up a menu."
- Built as specified in js/whalehub.js. The codes are the existing ones (no new code). "Current level" = the highest level he has reached (s.lvl.max), the same rule the map already used. Staging details (deck layout, where each station stands, cloud speed) are Hark's.

## Built 2026-12-18 (Hark design, owner may change): small story text (README 171)
- Trailer Park flashback song: "Just Tonight" (LIL SYNN; plays on the music bar during the hotel memory if the bar is free). Hidden Spell name: **The Last Verse** ("every song ends on its last verse"; card id stays hiddenspell).
- Aliens: one telepathic line per realm tied to that realm's boss (Fear, Pride, Impatience, The Crowd, Anger, Shame, The Void, The Record, The Mirror), then README 3.2's lesson. Text in js/cryptids.js ALIEN_LINES.
- Famous landmarks: Lost Kingdom = the Hall of Mirrors at Versailles, the Alhambra, Neuschwanstein Castle, the Tower of London; Shadow City = Grand Central Terminal, the Paris Opera House, Radio City Music Hall, the Empire State Building; Dragon's Realm = the Forbidden City, Hagia Sophia, Angkor Wat, the Sistine Chapel. Each landmark level names one ("Inside ..." on the level card), in turn. js/levels-data.js LANDMARKS.
- Home memories (the 9 golden frames behind the house's secret doors): The Pool Table (Cellar), The Fire (Hearth Room), The Pressed Flower (Library), Pancakes at Midnight (Pantry), The First Take (Studio Vault), The Yellow Dress (Wardrobe), The Music Box (Song Room), The Box of Letters (Attic), Counting Stars (Rooftop). Look at a frame: a card, +5 XP the first time, kept in Journal -> Memories. js/memories-data.js.
- Her mode (YELLOW DRESS) lesson text: the 12 training quests get her own titles and intros, spoken by The Keeper instead of Shadow Man (same lessons). js/quests.js HER_QUESTS. Her collectibles (glasses) and mage kit (README 46) are NOT built: mechanics, not text.

## Still to build (next runs, in order)
Dayton demon boss, bow-from-duck scene, README 5.5 worlds (Cloud Kingdom, Giant Garden, Crystal Symphony, Sweet Kingdom, Musical Dimensions, Kitten Sanctuaries), admin two-step login, error log viewer, store art per mount, LOW grass thinning.

## Status
Current DONE / REMAINS list: [../STATUS.md](../STATUS.md) (2026-12-17).

## Keeper / Shardwright portals into the six README 5.5 worlds (README 176, 2026-12-18) - Hark design, owner may change
- Each world has a home realm and a guide (README 3.7: the Keeper "opens portals to alternate worlds", the Shardwright "opens portals between fractured dimensions"):
  Giant Garden = Keeper in Whispering Woods; Sweet Kingdom = Keeper in Lost Kingdom; Cloud Kingdom = Shardwright in Skybound Isles; Musical Dimensions = Keeper in Shadow City; Magical Kitten Sanctuary = Keeper in Sunken World; Crystal Symphony = Shardwright in Cosmic Frontier.
- How it unlocks: talk to the guide on any of his levels in that realm twice (the old talks: Keeper's lantern path + clue, Shardwright's mended path + shortcut portal), then a THIRD talk opens a portal beside him (golden ring from the Keeper's lantern, icy ring from a mended crack for the Shardwright). Stepping through enters the world and opens it for good: flag dreamOpen_<id>, and its button stays on the Pink Whale map. The portal stays beside him on later visits.
- Codes (CLOUDKINGDOM ... KITTENSANCTUARY) and GOLDENTICKET still open them exactly as before. The world's treasures and one-time gift are unchanged (README 167).
- Keeper levels: i = 1, 20, 40 of each realm; Shardwright: Skybound / Cosmic / Shadow Dimension at i = 1 and 30. The Keeper's portal never lies (it is a threshold, not a clue).

## 2026-12-18 night: owner answers + Hark decisions (README 180+)
Owner 2026-12-18 9:49 PM PT: "I'll let you decide... Dragon is castle tho. You can find lore all around lilsynn.com". Lore digest: [LORE_LILSYNN_COM_2026-12-18.md](LORE_LILSYNN_COM_2026-12-18.md). Order of authority: owner words > lilsynn.com lore (owner spec) > Hark design.
| Question | Decision | Source |
|---|---|---|
| Tower or castle in the Dragon's Realm | **Castle.** README / CD fixed. "Rescue You" lyric ("rescue you from your tower") is the owner's lyric and stays as written | OWNER 2026-12-18 |
| Her name on screen | **HER** as the speaker everywhere (prologue was "THE GIRL", Cosmic intro "HER VOICE"). "The girl in the yellow dress" stays in descriptive text | lilsynn.com never names her ("the girl in the yellow dress"); game title ROAD TO HER. Hark design, owner may change |
| Shadow Man first fight | Stays the built **Level 1 test** (player Lv 3 gate, short, escapable); the full fights come in the realms. CD note updated | Hark design, owner may change |
| Bows -> mana in training | **Kept.** DECISIONS 18 ("remove") was Hark's delegated proposal; the owner's own spec (README 3.3/4.3/6.5 and NG+ 3.11 step 5) keeps it | Owner spec (README) |
| The Cat's target | **Nearest hostile within 10 m, his lock-on target first** (owner 2026-12-12 Sparx spec; newer than CD 17 "player's target only") | OWNER 2026-12-12 |
| Necklace | Breakfast table (owner answer 31); README START HERE D1 + DECISIONS 1 marked superseded | OWNER |
| Purple Dragon lore | Not on lilsynn.com. Hark design: the Dragon is the castle's guardian, not evil; it guards what was broken until he is whole. In New Game+ Shadow Man rides it (README 3.11). No backstory dialogue beyond that | Hark design, owner may change |
| ROSIE and the Keeper | ROSIE = "unlock everything" (owner 2026-12-09). Hark design: the unlock is "the Keeper's key"; the Keeper never explains it | Hark design, owner may change |
| The Keeper's allegiance | Neutral: keeper of memories, on the side of whoever remembers. In the Shadow Man lore ending he is the one who kept the memories Shadow Man could not carry | Hark design, owner may change |
| Bench scene video | Not on lilsynn.com. Built in-engine (NG+ Secret Opening: she sits on the bench by the pool and screams at the water), no video embed | Hark design, owner may change |
| Opening track | Unchanged (the title / training tracks in tracklist.json) | Hark design, owner may change |
| When the microphone returns | The pink microphone stays out of combat (DECISIONS 5). It returns as the **Magical Microphone** skin through the PINK Lost Microphone quest, and on stage at the finale concert | lilsynn.com sticker "On the mic"; Hark design |
| Shadow Man lore ending | lilsynn.com's closing image "Shadow Man, LIL SYNN, the girl in the yellow dress and the cat together at sunset" = the ending picture | lilsynn.com (owner spec) |


## 2026-12-19 Play as Her (Hark design, owner may change; README 3.10 text kept verbatim)
| Topic | Decision |
|---|---|
| Kit unlock | Heart Bow + Arcane Arrow after she returns his glasses; Star Burst Lv 3; Moon Staff + Moon Heal Lv 5; Harmony Shield Lv 8; Star Orb Lv 10; Sonic Singing Blast Lv 12; Musical Healing Lv 15; AoE Singing Attack Lv 20; Ultimate Vocal Lv 40. Numbers PROPOSED |
| Shove | Unarmed (Music Notes) she shoves: 2.3 m, strong knockback |
| Mirror | In Her mode The Mirror is herself at her worst |
| Mailbox letter | His letter to her in the garden lesson |

## 2026-12-19 NG+ Secret Opening (Hark design, owner may change; README 3.11 beats kept)
| Topic | Decision |
|---|---|
| Chase | She runs at 4.4 m/s; contact = 0.5 heart, never kills (below 1 heart she hugs and pushes him back); 6 bows end it, 10 in supply, +1 every 4 s |
| Bench | Log bench 3.4 m west of the pool; she screams at the water once, then calm |

## 2026-12-19 Inside the whale (Hark design, owner may change; README 5.4 text kept)
| Topic | Decision |
|---|---|
| Where | A side island off the hub deck via a gold ring; the deck itself stays mob-free |
| Puzzles | Crystals low-high-middle; bells 2-4-1-3, told by the Pips |
| Starfish | 6 at a time, every 5 kills +1 weapon level up to 10 |
| Lost microphone | Not hidden here; the PINK quest keeps it |

## 2026-12-19 Melody routes and doors (Hark design, owner may change)
| Topic | Decision |
|---|---|
| Pad | 7 notes C to B, fires on the last 3 / 6 / 9 notes |
| Worlds | Cloud C E G, Garden G E C, Crystal C E G E C G, Sweet C C G G A A, Musical C D E C C D E C E, Kitten G E G E C D E D C |
| Where | Sing at the Dreaming Whale after helping her; riddles one per talk |
| Level doors | n%6==0 melody door, n%6==3 key door, beside the side pocket |

## 2026-12-19 The Mirror echo (Hark design, owner may change)
| Topic | Decision |
|---|---|
| Echo | One 'echo' attack per phase repeats your last weapon style or card as a telegraphed Mirror attack |

## 2026-12-19 Cat (Hark design, owner may change; token ladder is owner text)
| Topic | Decision |
|---|---|
| Missions | Rescue levels = the kitten; odd levels = 5 floating notes; even levels = a hidden gold crown; each 1 token |
| Pet / Groom | Pet: purr +crit 90 s, 10 pets = 1 token; Groom: heal x1.5 for 3 min, 60 s cooldown each |
| Shop | Mint trail 5, Rainbow trail 12, Gold sparkles 6, Star 10, Heart 14 tokens |

## 2026-12-19 Magic Book (Hark design, owner may change; the Lv 30 rule is owner text)
| Topic | Decision |
|---|---|
| Pages | Power +2% dmg (max 25), Ward -1% dmg taken (max 25), Durable -4% wear (max 20); SYN per page |

## 2026-12-19 Musical weapons (Hark design, owner may change; the weapon list is owner text)
| Topic | Decision |
|---|---|
| Earned | One per realm boss R1-R9; Cloud / Sweet / Kitten worlds give Golden Bell / Candy Comet / Dreamcatcher |
| Class attacks | 3rd at Lv 30, 4th at Lv 40 |

## 2026-12-19 Daily challenge (Hark design, owner may change)
| Topic | Decision |
|---|---|
| Pick | One already-beaten non-boss level per day by date hash |
| Rules | No rewards, no stars, no progress change; best time + streak kept |

## 2026-12-19 Creatures + gravity (Hark design, owner may change)
| Topic | Decision |
|---|---|
| Rides | Moss Wolf (Woods, +60%), Sky Wyrm (Skybound, +50%, glides) |
| Gravity | LOW violet jump x1.6 fall 55%; HEAVY amber jump x0.65 fall 160%; 4 zones per Cosmic level |

## 2026-12-21 SMART VIEW + colour-blind telegraphs (Hark design, owner may change)
| Topic | Decision |
|---|---|
| SMART VIEW | Off by default. Zoom x0.68 indoors, x1.3 in boss arenas, a one-time toast about OVERHEAD in puzzle rooms |
| Colour-blind telegraphs | Off by default. Red danger zones get diagonal stripes + white edge (pattern, not only colour) |

## 2026-12-21 Legendary sets (Hark design, owner may change)
| Topic | Decision |
|---|---|
| Sets | Neon King (LIL Legend look) 1,000,000 SYN, Midnight Crown (Royal Gold look) 1,250,000, Starlight for HER 1,500,000; all +3 max hearts; rows PROPOSED only |

## 2026-12-23 Touch controls v8 + top stack (README 211, Hark design, owner may change)
| Topic | Decision |
|---|---|
| Why | Owner 8:46 PM PT: "the navigation is crowded and people are gonna be using the jump button most" (song bar covered the attack buttons, labels on labels at the top) |
| JUMP | Biggest button (diameter 76 px at a 360 px wide phone, scales with the short side), bottom-right, ~24 px in from the edge |
| Arc | ATTACK 66 px left of JUMP; DASH above JUMP; BLOCK above ATTACK; USE/PET (only when something is near) + 3 favourites + loadout swap on an outer arc, all 48 px; >= 12 px between any two buttons |
| Landscape | Same order, wider and lower (favourites spread left, nothing under the top icon row) |
| Song bar | Owner 8:48 PM PT: TOP of the screen, one slim bar below the minimap + hearts (no auto-hide); the note pill still hides / shows the transport |
| Top labels | Street tag + time / weather pill share one line under the song bar (street name trimmed with ...), then the USE prompt; nothing drawn on top of anything else |
| Narrow landscape | Hearts shrink then wrap so the stack fits beside them; the prompt steps aside when it would reach the buttons (the USE/PET button carries the action) |
| Saved layouts | HUD_VERSION 8: anyone's custom HUD-editor arrangement resets once to the new default |
| Not done | Left-handed mirror option (not trivial with the editor offsets; ask if wanted). PC Fresno street tag still sits under the PC music panel (pre-existing, PC left untouched as asked) |

## README 212 (owner 2026-12-26 10:52 AM PT): touch HUD v9, paged bottom bar, actions row, backpack (Hark design, owner may change)

| Topic | Decision |
|---|---|
| Cluster | Bottom-right corner, 8 px gaps at k = 1: ATTACK 76 (corner, largest), JUMP 62 left of it, AOE 56 above ATTACK, DASH 50 above JUMP, BLOCK 50 above DASH, USE/PET chip 48 above AOE only when usable. Scales with the short side (k 0.85-1.3) and the Button size setting |
| ATTACK | Casts the attack picked on the bar when it is ready; on cooldown / without mana / Strike picked it throws the weapon hit, so the button never goes dead. Hold = slowed-time menu (unchanged) |
| Bottom bar | [▲ actions][5 slots][🎒], 48 px hit boxes (42 px tiles), dark glass + neon pink edge; beside the cluster when it fits, full width under it on narrow portrait phones. Pages ATTACKS / AOE / ITEMS; swipe or tap the tab |
| Slot logic | ATTACKS / AOE slot tap = cast once + becomes the ATTACK / AOE button's attack (pink glow). ITEMS slot = use (potions with counts, mount on/off, support cards: heal, shield, speed, buffs). Long-press = backpack. New attacks fill the first empty slot of their page, else wait in the backpack |
| Icon rail | Out of the play view on touch: ▲ opens it as one row of 40 px icons above the bar (scrolls sideways if needed) + a Settings icon; a 48 px pause is the only icon top-right. PC rail unchanged |
| Backpack | Tabs Gear / Items / Potions & Mana / Mounts / Cards / Hotbar. Equip / Use / Ride, Add to hotbar (pick the slot), Remove from hotbar, Store (Stored shelf) / Take out, Discard (tap twice), Sell |
| Selling | Only at the Merchant (near him or his new Sell tab). Pays broken hearts, never SYN: 25% of the SYN value x 10 broken hearts per SYN (PROPOSED: potion 5, mana potion 7, forge cards 37 / 100 / 250, bought weapon (price + upgrades) x 2.5, unlock card 10) |
| Protected | Premium store purchases (shop_items / Net.items, real money or SYN store), attack cards (abilities), mounts, mansion gear + costumes, starter / class / realm music weapons, quest items, the weapon in hand: store / hide only, never sold or discarded |
| Not done | A "pet" item (no callable pet action exists yet besides PET at the Cat); left-handed mirror; HUD-editor arranging of the bar |

