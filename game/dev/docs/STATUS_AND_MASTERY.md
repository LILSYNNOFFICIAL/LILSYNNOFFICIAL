# Buffs, Debuffs, Upgrades and Mastery — design plan (owner 2026-12-11, PROPOSED numbers) · STATUS CORE BUILT 2026-12-12

> Owner wants this **Grand Fantasia-style**, for a **single-player** game (not an MMO). Owner 9:39 PM PT: buffs / debuffs are coming as their own task ("status system: yes"). The **upgrade ranks I–V** and the **Mastery grind** were requested 9:43 PM PT. Every number below is PROPOSED until the owner confirms it. Nothing in this file is built yet except the small generic hook it plugs into: `player.applyStatus(id, { duration, immunity, onStart, onEnd, tick })` in js/player.js (2026-12-11), used today only by the practice gloomlings' goo freeze (`'frozen'`, 5 s, 3 s immunity, js/jellybean.js). See README 6.4 "Status effects" and owner log 106-111.

## BUILT 2026-12-12 (README owner log 114)
- Owner 2:49 AM PT: yes, build it with the PROPOSED numbers as they are; "mobs have different attacks in game and some have buffs and debuffs as well as lil synn". 2:51 AM PT: "think final fantasy meets grand fantasia" (Grand Fantasia structure: icon row, ranks, mastery later; Final Fantasy-style effect mechanics). 2:52 AM PT: "only name them something different": no Final Fantasy names anywhere the player sees. Every name below is PROPOSED: rename in `js/status-data.js` (`STATUS[id].name`), nothing else changes.
- **Built:** build order steps 1-3 + the mob framework (step 4 for training + Realm 1). `js/status.js` (the shared manager + HUD), `js/status-data.js` (the ONE tuning table: `ST` rules, `STATUS` effects, `MOB_STATUS` per mob kind: self-buffs, debuffs it inflicts, the Cat's steal table, `wired` flag). Rules as written below (hard control 3 s immunity, re-applied within 10 s lasts x0.5 then x0.25, a 4th inside the window is refused; bosses half duration + 15 s immunity). Damage-type split was cheap and is in: strikes / headbutts = physical, cards / area rings / lightning / star shots = magic (Bass Wall vs Echo Veil); mob melee = physical, thrown / boss attacks = magic.
- **Not built yet:** step 5 boss signatures; upgrades I–V; Mastery; Encore / Echo / Her Song / Aviator Focus / Spotlight / Charmed / Exposed / Shocked; Golden Hour **card** (there is no Golden Hour card in js/cards.js, so the buff exists for mobs only; not invented); Cat Purr from petting (Purr is from standing close); mash-out; Moon Heal.

### Name table (original names, PROPOSED; FF column is reference for the owner only and never shown)
| FF-style mechanic (reference only) | Our name (PROPOSED) | id | Notes |
|---|---|---|---|
| Haste | **Tempo** | tempo | +50% move speed (Speed Tempo card; mobs: fox, storm, comet, shade) |
| Slow | **Bass Shake** | bassshake | -40% speed (Bass Drop) |
| Protect | **Bass Wall** | basswall | -40% physical damage taken |
| Shell | **Echo Veil** | echoveil | -40% magic damage taken |
| Regen | **Golden Hour** | goldenhour | 1 heart / 5 s (mobs: +8% max HP / 5 s) |
| Poison | **Sour Note** | sournote | 0.25 heart / 2 s, Heart Potion cures |
| Blind | **Strobe** | strobe | 50% of own hits miss (doc's "Blinded") |
| Silence | **Muted** | muted | no cards / abilities (doc's "Silenced") |
| Berserk | **Mosh** | mosh | +50% damage, +20% speed, never gives up the chase (mobs; player side not wired) |
| Sleep | **Lullaby** | lullaby | asleep until hit |
| Stop | **Freeze Frame** | frozen | can't move or act; the goo shows it as **Goo'd** |
| Petrify | **Stone Skin** -> **Set in Stone** | stoneskin / setinstone | slowed per stack; 3 stacks = 3 s stone |
| Confuse | **Off-Beat** | offbeat | player: left / right swapped (doc's "Dazed"); mobs: stumble, no attacks |
| Doom | **Final Bar** | finalbar | countdown 12 s then KO; cleanse it |
| Reflect | **Feedback** | feedback | magic bounces back at the caster |
| Float | **Lift** | lift | data only (no ground hazards read it yet) |
| Reraise | **Second Wind** | secondwind | revive once at 1 heart |
| (stun) | **Stun** (BONK!) | stun | headbutt 1 s, Bass Drop Slam 1.2 s |
| (root) | **Pinned** | root | can't move 2 s (doc's "Pinched") |
| (vulnerable) | **Off-Key** | offkey | +20% damage taken, from 5 note hits (hidden "Notes" counter) |
| (shield) | **Harmony** / **Kind Heart** | harmony / kindheart | block every hit / block the next hit |
| (crit) | **Purr** | purr | +10% crit while the Cat is within 3 m |
| (Cat) | **Mind Lift** | mindlift | the Cat holds a mob in the air 1.6 s (hard control) |
| doc themed, kept | Spores, Bleed, Fear, Sundered, Nibbled | | as in the realm table |

### Where each LIL SYNN effect comes from today (mapped to cards that exist in js/cards.js)
| Effect | Source |
|---|---|
| Tempo | **Speed Tempo** card (6 s) |
| Harmony | **Harmony Shield** (4 s), **Sound Barrier** (5 s, Echo Guardian) |
| Kind Heart | **Kind Word** card (heal 1 + blocks the next hit, 3 s) |
| Second Wind | data + revive rule built; no source yet (rare drop / Kind Word upgrade later) |
| Purr | the Cat within 3 m (js/cat.js, built 2026-12-12 with the Cat rework) |
| Stun (BONK!) | headbutt 1 s (on mobs) |
| Bass Shake | **Bass Drop** (every mob in the ring, 4 s) |
| Off-Key | 5 note hits on one mob (6 s) |
| Cleanse | Heart Potion cures Sour Note + Bleed · Healing Note cleanses 1 · walking into a pink heart (mic absorb) clears 1 |

### The Cat (owner log 116-117, js/cat.js)
- Mind Lift (hard control, through the core: bosses half, immunity, diminishing) then a slam; Psychic Burst puts Off-Beat on mobs. Pickpaw reads `MOB_STATUS[kind].steal` (common / rare / SYN; bosses rare only).

### Mobs (MOB_STATUS, wired = training + Realm 1; other realms are data entries for their art passes)
| Mob | Self-buff (when) | Inflicts on hit | Wired |
|---|---|---|---|
| practice jellybeans | none | goo = Freeze Frame "Goo'd" 5 s · bite = Nibbled | yes |
| gloomling | Tempo (low HP, 50%) | none | yes |
| moss sprite | Golden Hour 10 s (low HP) | Spores 35% | yes |
| thorn fox | Tempo 5 s (aggro, 60%) | Bleed 40% | yes |
| shadow blob | Mosh (low HP, 70%) | Fear 30% | yes |
| wisp-bat | none | Strobe 3 s 25% | yes |
| wisp | Echo Veil (aggro, 40%) | none | yes |
| armor / statue / brute / storm / gull / shade / graffiti / jelly / crab / sentinel / comet / mirror | Bass Wall, Echo Veil, Mosh, Tempo, Golden Hour, Feedback | Sundered, Stone Skin, Stun, Sour Note, Strobe, Off-Beat, Bass Shake, Pinned, Muted, Final Bar | data only |

## REWARD SYSTEMS (built 2026-12-12, README owner log 120-122) — names and numbers PROPOSED (js/rewards-data.js, MOB_MP in js/status-data.js)
| What | Our name (PROPOSED) | id | Numbers |
|---|---|---|---|
| Psychic drain attack (card) | **Soul Siphon** | soulsiphon | 14 m, 8 s cd, 5 mana; 10 power x level/gear; heals 50% of HP drained (20 HP = 1 heart, max 1/cast); takes up to 15 MP only from mobs with MP, 60% back as mana |
| Gear, head | **Reverb Crown** | reverbcrown | +4% damage |
| Gear, body | **Bassline Coat** | bassline | 8% less damage taken |
| Gear, hands | **Fader Gloves** | fadergloves | +6% damage |
| Gear, feet | **Tempo Kicks** | tempokicks | +8% move speed |
| Gear, accessory | **Metronome Charm** | metronome | 5% less damage taken, +3% speed |
| Costume (looks only, over gear) | **Encore Halo** | encorehalo | gold glow ring over his head |
| Mount | **Woofer Glider** | wooferglider | x1.6 speed; no attacks; knocked off by any hit; off in cutscenes / boss fights / indoors |
| Gear caps | | | damage 30%, defense 30%, speed 25% |
| Mob spells (MP) | Hex Spark (wisp), Static Crack (storm), Sting Pulse (jelly), Warden Beam (sentinel), Tail Flare (comet), Glass Echo (mirror), Tractor Zap (ufo) | MOB_MP | MP 30/40/30/50/40/60/80, cost 10-20, 0.5-1 heart magic hit; wisp has no MP regen, others 0.5-1 MP/s |

## How it works
- Every effect has a type (buff or debuff), a duration, stacks (max), a source, and an icon with a draining timer ring.
- Icons sit in a row under the hearts. Buffs have a gold rim, debuffs a purple rim. Tap or hover one to read it.
- **Hard control** (freeze, stun, sleep, root) never stacks. It leaves 3 s of immunity after it ends and gets shorter each time it lands again within 10 s.
- Bosses resist hard control: it lasts half as long, and they're immune for 15 s after.
- **Cleanse** removes debuffs. **Dispel** removes buffs from enemies.
- Same system for LIL SYNN, the Girl, the Cat and every mob.

## LIL SYNN's buffs
| Buff | What it does | From |
|---|---|---|
| Tempo | +50% move speed | Speed Tempo card |
| Harmony | Blocks every hit | Shield Chorus, Harmony Shield |
| Kind Heart | 1-hit shield + heal | Kind Word card |
| On Beat | +25% damage for 6 s after 3 on-beat hits | Combo reward |
| Encore | Next card costs 0 mana | Encore combo |
| Hype | +15% damage per stack (max 3) | Absorbing pink hearts |
| Echo | Next attack hits twice | Archive Loop |
| Golden Hour | Regen 1 heart every 5 s | Golden Hour card |
| Purr | +crit chance | Cat stays close |
| Her Song | Big all-stats boost | The Girl nearby (story moments) |
| Aviator Focus | +aim assist, mana regen | Pink Aviators |
| Second Wind | Revive once at 1 heart | Rare drop / Kind Word upgrade |

## Debuffs LIL SYNN puts on mobs
| Debuff | What it does | From |
|---|---|---|
| Stun (BONK!) | Can't act 1 s | Headbutt |
| Muted | Can't use abilities | Sonic Blast crit |
| Off-Key | Mob takes +20% damage | Note hits stack (5 = Off-Key) |
| Bass Shake | Slowed 40% | Bass Drop |
| Charmed | Fights for you 5 s | Rare: Mirror Chorus, the Girl's song |
| Lullaby | Asleep until hit | Patience upgrade |
| Spotlight | Marked, crits guaranteed | Lock-on + Aviators |
| Shocked | Damage over time | Thunder Verse |
| Exposed | Armor broken | Bass Hammer, Relic Echo |

## Debuffs mobs put on LIL SYNN, by realm
| Realm / mob | Debuff | What it does |
|---|---|---|
| Training gloomlings | **Goo'd (frozen)** | Can't move 5 s (Roll dodges, Block stops it) |
| Training gloomlings | Nibbled | Tiny bite, no extra effect |
| Woods: moss sprites | Spores | Screen haze, slow |
| Woods: thorn foxes | Bleed (thorns) | Damage over time |
| Woods: shadow blobs | Fear | Can't attack 2 s |
| Kingdom: armor guardians | Sundered | Block chance halved |
| Kingdom: statue guardians | Stone Skin | Slowed, then petrified at 3 stacks |
| Skybound: storm sprites | Static | Shocked on landing |
| Skybound: gloom gulls | Blinded | Minimap and lock-on off |
| Skybound: wisp-bats | Drained | Lose mana over time |
| Shadow City: shade drivers | Dazed | Controls swap left/right |
| Shadow City: graffiti wisps | Tagged | Every mob targets you |
| Shadow City: brutes | Knocked Down | Floored 1.5 s |
| Sunken: gloom jellies | Stung | Poison + slower swim |
| Sunken: crab knights | Pinched | Rooted 2 s |
| Forgotten: rune sentinels | Silenced | No cards 4 s |
| Forgotten: rune sentinels | Cursed | Healing halved |
| Cosmic: comet critters | Gravity Well | Heavy, short jumps |
| Shadow Dimension: mirror-shades | Mirrored | Copy of you fights you |
| Shadow Dimension: mirror-shades | Doubt | -damage, Kind Word cures |
| Dragon's Realm | Everything above, stronger | Mixed |

## Cleanses
- **Healing Note** cleanses 1 debuff. **Moon Heal** (the Girl) cleanses all.
- **Heart Potion** cures poison and bleed.
- **Cat Purr:** pet the Cat to clear Fear and Doubt.
- **Mash out:** wiggling the stick shortens freeze, sleep and root.
- **Mic absorb:** absorbing pink hearts clears 1 debuff.

## Bosses (one signature debuff each)
| Boss | Debuff |
|---|---|
| Fear | Fear |
| Pride | Sundered |
| Impatience | Rushed (cooldowns tick backwards) |
| The Crowd | Tagged |
| Anger | Burning |
| Shame | Cursed |
| The Void | Gravity Well |
| The Record | Archive (repeats your last mistake) |
| The Mirror | Mirrored |

## Build order
1. **Status core:** applyStatus, timers, stacks, immunity, icon row, cleanse. The goo freeze is already on this hook.
2. LIL SYNN's buffs on his existing cards (Tempo, Harmony, Kind Heart, Golden Hour).
3. Debuffs he applies (Stun, Bass Shake, Off-Key).
4. Realm 1 mob debuffs, then each realm as its art pass lands.
5. Boss signatures.

All numbers are proposed until Jarred playtests. GPU rule: icons are one small shared atlas or CSS; mob effects reuse pooled particles.

## Upgrades (owner 2026-12-11 9:43 PM PT)
- Every buff and every debuff LIL SYNN applies has ranks I-V. Rank up with SYN + Mastery Points at the Merchant (I-III) and the Pink Whale forge (IV-V).
- Each rank adds +duration / +strength / -cooldown; ranks III and V add a new rider (e.g. Tempo III also gives a short dash trail that damages; Bass Shake V also roots).

## Mastery (Grand Fantasia-style grind)
- Mastery tracks: Attack, Defense, each weapon, each card, and each gear piece. Using it earns Mastery XP (hits landed, hits blocked, kills, on-beat hits).
- Every 10 mastery levels unlocks a slot; fill it with a Special Ability earned by that track:
  - Attack: Vampire Note (lifesteal), Chain Verse (hits jump to 2 nearby), Crit Chorus (+crit), Off-Key on hit chance.
  - Defense: Thorns Beat (reflect), Last Stand (+block at 1 heart), Goo-Proof (freeze resist), Cleanse on block chance.
  - Gear: Hoodie Regen, Aviator Spotlight on lock, Lucky Drop (+loot), Durability Saver.
- Mastery caps at 100 per track (proposed); max all = prestige title + cosmetic glow (never changes his look otherwise).
- Mastery panel: one tab in Cards & Gear; bar per track, slots, ability picker.
