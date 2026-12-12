# Buffs, Debuffs, Upgrades and Mastery — design plan (owner 2026-12-11, PROPOSED numbers, not built yet)

> Owner wants this **Grand Fantasia-style**, for a **single-player** game (not an MMO). Owner 9:39 PM PT: buffs / debuffs are coming as their own task ("status system: yes"). The **upgrade ranks I–V** and the **Mastery grind** were requested 9:43 PM PT. Every number below is PROPOSED until the owner confirms it. Nothing in this file is built yet except the small generic hook it plugs into: `player.applyStatus(id, { duration, immunity, onStart, onEnd, tick })` in js/player.js (2026-12-11), used today only by the practice gloomlings' goo freeze (`'frozen'`, 5 s, 3 s immunity, js/jellybean.js). See README 6.4 "Status effects" and owner log 106-111.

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
