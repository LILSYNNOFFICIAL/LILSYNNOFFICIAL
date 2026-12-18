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
- LOW grass/ground thinning on phones: allowed only if LIL SYNN and the Cat keep full detail (not done yet).

## Built 2026-12-17 (Hark design, owner may change)
- Dayton demon boss: 520 HP, phase 2 at half with 3 imps and +35% speed, reward 150 SYN + 120 XP once; ending line: it was only ever hungry for someone to come down and not run.
- Bow-from-duck: the duck follows her through the portal and brings the bow to him at the reunion once he stops chasing and kneels (fits DECISIONS 4: recovered in the final realm just before the reunion).
- Six 5.5 secret worlds: the README only names them, so each is a themed island with 6 treasures (Sun Drops, Dewdrops, Singing Shards, Golden Jellybeans, Lost Notes, Sleepy Kittens), reward 40 SYN + 100 XP + a lore line once; entry by code or GOLDENTICKET map buttons; Keeper / Shardwright portals not wired.
- Admin extras: TOTP two-step (Require switch off by default so he cannot be locked out), error log grouped by message for 7 days with a 30-day purge and a 120/minute cap, access codes stored only as SHA-256 hashes.

## Still to build (next runs, in order)
Dayton demon boss, bow-from-duck scene, README 5.5 worlds (Cloud Kingdom, Giant Garden, Crystal Symphony, Sweet Kingdom, Musical Dimensions, Kitten Sanctuaries), admin two-step login, error log viewer, store art per mount, LOW grass thinning.

## Status
Current DONE / REMAINS list: [../STATUS.md](../STATUS.md) (2026-12-17).
