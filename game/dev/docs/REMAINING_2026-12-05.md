> **HISTORY (2026-12-05).** Superseded by [../STATUS.md](../STATUS.md) (2026-12-17). Where they disagree, STATUS.md wins.

# EVERYTHING THAT REMAINS — LIL SYNN: ROAD TO HER

Written 2026-12-05 10:50 AM PT by Hark, on the owner's request ("document everything that remains", "be detailed").
This is the single list of open work as of commit `458e50a`. It does not replace the owner's words in README owner log, HANDOFF or DECISIONS; where they disagree, those files win (authority order: CREATIVE_DIRECTION > README > HANDOFF CURRENT STATE > WORKLIST > BUILD_NOTES).

Labels: IMPLEMENTED, PARTIALLY IMPLEMENTED, NOT IMPLEMENTED, NEEDS INVESTIGATION, PROPOSED, UNRESOLVED.
Important: `tools/publish.sh` copies ALL of `game/dev/` to `/game/`. Anything sitting in dev goes live with the next publish. Last publish: 2026-12-05 10:46 AM PT (`458e50a`).

---

## 0. Waiting on the OWNER (nothing can move without him)

| # | What we need | Why | Where it's asked |
|---|---|---|---|
| O1 | **Master-code fingerprint.** Open `game/dev/tools/master-code.html` on his own device, type his private code, send back ONLY the hex fingerprint. | `MASTER_HASH` in `js/save.js` is empty, so the master code does nothing yet. | README row 50; asked 7:42 + 8:05 AM PT |
| O2 | **Phone crash text/screenshot** when the game errors above LOW on the Moto G. | Crash cause unknown. Phones are capped at MEDIUM meanwhile. NEEDS INVESTIGATION. | README row 41; asked 7:20 AM PT |
| O3 | **YELLOW DRESS vs ROSIE codes.** Owner chose ROSIE = play as Her. Does YELLOW DRESS do anything? | UNRESOLVED mapping. | README row 46 |
| O4 | **Hunyuan3D licence.** Read hy3d.tencent.ai terms for the free tier; confirm commercial use in a paid game is OK. | All remade characters (Girl live now) come from it. NOT CONFIRMED. | Asked 2026-12-05 |
| O5 | **Owner hardware check** of what is live now: Girl remake, rigged ULTRA/HIGH leads, materials v2, graphics picker, headbutt + blue notes, phone layout. Firefox/AMD laptop + Moto G 2025 (800x360). | Every render so far is headless SwiftShader, not his hardware. | Many rows |
| O6 | **Supabase Auth Redirect URLs**: add `https://lilsynn.com/game/`, `/game/index.html`, `/game/dev/`, `/game/dev/index.html` (Auth → URL Configuration). | Sign-in redirect breaks without them. (Hark is signed in to Supabase and can do this if the owner says so.) | WORKLIST |
| O7 | **Redeploy edge functions** `drive-audio` and `syn-checkout`. `syn-checkout` source is NOT in the repo. | SYN pack discounts and store checkout depend on it. | WORKLIST |
| O8 | Optional extras he mentioned: CPU model; ElevenLabs voice clip + account (voice dialogue); Adobe ID for Mixamo; opening track choice; $100 deal end date; Stripe live approval (only when the game is finished). | | WORKLIST |
| O9 | **Phone attack thumb ring** (4 around attack + swap): waiting on his OK. PROPOSED. | | WORKLIST |
| O10 | **Shadow Man purple aura VFX**: offered, no answer. PROPOSED. | | README row 32 notes |

---

## 1. CHARACTERS (remakes, free tools only — owner rule)

Tool: Tencent HY 3D Global (hy3d.tencent.ai), V3.1 PBR, image-to-3D multi-view. Free = about 1–5 generations/day, jobs queue 30+ min. Rules learned: never mix poses across views (made LIL SYNN with extra hands); black backgrounds fail detection (clean to white first). Rig script: `tools/character-pipeline/rig_hy.mjs` (copies skeleton, weights and Idle/Walk/Run/Attack from `assets/models/runtime/<NAME>.glb`; env `MODELS`, `TEXDIR`; textures must be pre-resized to 2048/1024).
Loader facts (`js/actors.js`): ULTRA → `ultra/`, HIGH → `high/`, everything else and all phones → `runtime/`. **`low/` is never loaded.** Only LIL_SYNN, GIRL, SHADOW_MAN have ultra/high tiers.

| Character | Status | What remains |
|---|---|---|
| **Girl (Her)** | **IMPLEMENTED, live on /game 10:46 AM PT** (owner GLB, 49k tris, rigged, 2K ultra/high 1.0 MB, 1K runtime 0.67 MB). | (a) Owner look on his devices. (b) A SECOND version from his new 4-view yellow-dress art is generating on Hunyuan (queued 10:40 AM PT, last free gen of the day); when it lands: render, compare with the live one, owner picks, rig, publish only on his OK. (c) Check skin shine (raw GLB had KHR_materials_specular). (d) Arms-out idle issue from old notes — re-check on the new mesh. |
| **LIL SYNN** | NOT IMPLEMENTED (new model). Live game uses the earlier rigged original. | Owner sent new 4-view art 10:39 AM PT (hoodie, purple shades, crown chain, gloves, jeans, boots; all same pose). Cleaned to white (sandbox `/workspace/work/hy/lil2/`; copy into repo if handing off). Generate on next free quota → render → rig with rig_hy.mjs → ultra/high/runtime → owner OK → publish. Old open bug: hoodie sleeve stretches in Attack (re-skin). The T-pose regen (`LIL_SYNN_tpose_hy31.glb`, unrigged) is superseded by the new art unless owner prefers it. |
| **Shadow Man** | NOT IMPLEMENTED. **Handed off to another LLM** (owner 10:40 AM PT). | Full brief: `docs/handoff/SHADOW_MAN_REMAKE.md` + art in `docs/handoff/shadow_man/`. Bigger pen + book, crisp "LYRICS" cover, keep gold S on the back, props split and pinned to hand bones, scale/align fix before weight transfer. |
| **Cat** | NOT IMPLEMENTED in game. Unrigged Hunyuan GLB exists in Hark's sandbox only (`CAT_hy31.glb`, 84.7 MB, ~1.5M tris). | Owner never answered "rig it?". Needs decimation (~60k) + rig onto runtime CAT skeleton. No ultra/high tier exists for Cat in actors.js (add to HI_MODELS if wanted). |
| **Pink Whale** | NOT IMPLEMENTED. | Front image failed detection (black bg); clean to white, generate, decimate, rig. |
| **Purple Dragon** | NOT IMPLEMENTED. | Owner images in project uploads; generate, rig. Final boss at her tower (canon). |
| **The Shardwright** | NOT IMPLEMENTED. | Owner file is spelled SHARDWIGHT; generate, rig. |
| **The Keeper** | NOT IMPLEMENTED. | Generate, rig. |
| **Unique LOW tier** | Not needed (never loaded). | Delete `assets/models/low/` only if owner agrees (pending-wishes rule: don't delete without asking). |

---

## 2. STORY / CANON NOT YET IN CODE (DECISIONS_2026-12-05.md)

All NOT IMPLEMENTED unless noted.
1. **Opening:** breakfast removed; she gives the golden-cross necklace in the studio; he calls her stupid; she runs off.
2. **Duck + portal:** duck steals the yellow bow; Shadow Man activates the portal; she trips on a rock and falls in; Shadow Man and Dragon follow; Pink Cello still opens the portal. LIL SYNN recovers the bow from the duck in the final realm before the reunion.
3. **Ending order:** he defeats HIMSELF (playable boss), THEN the Purple Dragon at her tower (playable boss), cut-scenes + dialogue around both; bow returned; reunion; concert with "Rescue You (Acoustic)".
4. **Heart song:** each broken heart unlocks a few bars of Rescue You (Acoustic); at the concert the full song is the one the player rebuilt. Owner wants more ideas like it (4 PROPOSED in DECISIONS).
5. **Mana:** slow regen + bursts from defeated enemies and collected hearts. Remove "many bows → mana"; the yellow bow stays a single gift.
6. **Class choice at level 10:** Bladesinger, Starbow Ranger, Maestro, Echo Guardian.
7. **Cat:** knocked out = 12 minutes down, returns on its own; heal = half a heart; auto-collect hearts in a radius; attacks only the player's target.
8. **Shadow Man first boss at player level 5** (short, escapable); full fight later. Shadow Man rises from the studio floor after the fight.
9. **Attic paper:** press-and-HOLD to unfold; release early = folds back. Attic explorable early; emotional letter unlocks near the end.
10. **Home:** autumn colours, studio upstairs.
11. **Fewer mobs, every fight escapable** (FF-style RPG, not a platformer).
12. **Realms:** keep the nine named realms; suggested names are not canon.
13. **Microphone:** out of combat now (IMPLEMENTED: headbutt + blue thrown notes); LIL SYNN gets a mic much later — owner defines when. Rename Thunder Mic / Mic Mace store weapons to non-mic music weapons.
14. **Her playthrough (ROSIE):** different opening, same level; collects glasses (not hearts); mage with stronger wizard powers. Details still to come from owner. Also reachable from pause menu.
15. **Her store items:** accessories, hair-up, bows; she ALWAYS wears the yellow dress.

---

## 3. LEVELS / WORLD

| Item | Status | Detail |
|---|---|---|
| **Training level redesign** | NOT STARTED (next after characters per owner) | Exactly per README §3.3, §6.15 and CREATIVE_DIRECTION Part 6/11. Shadow Man guides EVERY control and option, including raising graphics one step and a pause-menu graphics lesson. |
| **House + land redesign** | NOT STARTED | Autumn colours, studio upstairs, attic. |
| **Training music** (queue #2) | NOT IMPLEMENTED | "I Did It Again" plays ONCE EVER (saved in save data), then random tracks. Code path noted in `notes/takeover-report-2026-12-05.md`. |
| **Menu vortex** (queue #3) | NOT IMPLEMENTED | True continuous rotation around the eye, 60–120 s perfect seamless loop, no ~2 s reset softening. |
| **Grand Fantasia bar depth** | NOT IMPLEMENTED | Unlock, level, forge cards from the bar (README 6.x, 5.4 Forge). |
| **Backpack** | NOT IMPLEMENTED | B key conflicts with headbutt (move headbutt to G); backpack action + bar button; list potions, cello, bow, cards, gear. |
| **Desktop hotbar click** | NEEDS CHECK | Cause found earlier: `.hotbar` pointer-events none on desktop; fix `.hotbar{pointer-events:auto}` and test mouse + touch. |
| **Autorun icon** | NOT IMPLEMENTED | Running-person icon in `js/icons.js`. |
| **Credits** | PARTIALLY IMPLEMENTED | Owner signature at end of credits (asset not committed); credits at half speed; CAST section (LIL SYNN, Girl in the Yellow Dress, the Cat, Shadow Man, The Keeper, The Shardwright, Purple Dragon, Pink Whale, Merchant, Wanderer, travellers, magical duck, kittens). |
| **Controllers** (PS/Xbox) | Later, per owner. | |
| **Voice dialogue** (ElevenLabs) | NOT IMPLEMENTED | Needs owner voice clip + account. |
| **"Listen on Spotify"** button next to song name | PROPOSED (optional) | |

---

## 4. PERFORMANCE / PHONE

| Item | Status | Detail |
|---|---|---|
| Crash above LOW on Moto G | NEEDS INVESTIGATION | Needs O2. Phones capped at MEDIUM and never load ultra/high models. |
| Firefox AMD iGPU fps | NOT MEASURED | Owner said ULTRA runs smooth on his laptop (7:32 AM PT); no F3 overlay numbers received. |
| LOW look polish | PROPOSED | |
| Character materials (queue #1) | PARTIALLY IMPLEMENTED | v2 live (rough skin/cloth, PBR Neutral tonemap on characters). Detail normal maps not started. Re-check against new Hunyuan models, which bring their own normal/MR maps. |

---

## 5. STORE / ACCOUNTS / MONEY (Stripe TEST MODE until owner says the game is finished)

| Item | Status | Detail |
|---|---|---|
| 500 items | PARTIALLY IMPLEMENTED | Live in Supabase (519 active). Art is tinted copies of 19 images by `stats.hue`; **unique art per item NOT IMPLEMENTED**. Her items never a dress. `bh_shades_neon_visor` inactive (owner asked to remove). |
| SYN pack sale tiers 15/20/30% | NOT IMPLEMENTED | Needs `syn-checkout` edge function source (not in repo) — see O7. |
| Master code | PARTIALLY IMPLEMENTED | Code side done; needs O1. Local unlock only; server ownership not granted. |
| Sign-in for shop + cloud save | PARTIALLY IMPLEMENTED | Wire `online.js`/`online-ui.js` fully, write `.rx-*` styles in `css/online.css`, load `vendor/supabase`. Untested: reload persistence + Settings → Sign out round-trip. Guest SYN merges once (max 500); earnings capped 1500/24h server-side. |
| Stripe TEST checkout end to end | NOT VERIFIED | With a signed-in test account, card 4242 4242 4242 4242. |
| Optional `saves.game 'roadtoher_rosie'` migration | PROPOSED | If a separate ROSIE save row is wanted. |
| Hark vault check | OPEN (Hark-side) | Confirm Stripe + Supabase logins are saved in Hark's vault. |

---

## 6. ADMIN (queue #4) — `game/admin/` (only exception to game/dev)

NOT STARTED. Only contact@lilsynn.com. Server-side admin check (edge functions + admin table by UUID, service role only in Supabase secrets), RLS, noindex, TOTP. Features: player counts / online now, give items/SYN, Stripe orders + webhooks + re-grant, mass message (mailbox), server-enforced ban/unban, search, audit log, anti-abuse. Hark deploys the edge functions + migration; Stripe stays TEST.

---

## 7. DOCS / HOUSEKEEPING

- `tools/character-pipeline/README.md`: add the Hunyuan pipeline (rig_hy.mjs, pose rule, white backgrounds, texture resizing, tier sizes).
- Upload test screenshots to the owner's Drive folder (old item, not done).
- Owner Drive "AI NOTE" doc (`1DygZNT57kf0Um5Bg3pupAMGutzSbXT7ugL_XjV-LjXo`) has NOT been read yet — read it before the next big task; it may change priorities.
- Old onboarding checklist items at the top of WORKLIST ("read HANDOFF", "skim code") are for new agents; leave them.
- Scratch file `game/dev/tools/tests/_hy.html` (GLB preview page, untracked): commit it as a tool or delete it.

---

## Suggested order (owner's stated order first)
1. Owner checks Girl live; Girl v2 lands → owner picks.
2. LIL SYNN new model (next free generation) → rig → owner OK → publish.
3. Cat, Whale, Dragon, Shardwright, Keeper (one or two per day on the free tier).
4. Training level + house/land redesign with Shadow Man guiding everything; training music once-ever.
5. Menu vortex; admin; store art + sale tiers; story canon (section 2) level by level.
