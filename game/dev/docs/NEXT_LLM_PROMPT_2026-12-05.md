# Next LLM prompt: ROAD TO HER (written 2026-12-05 8:05 PM PT by Hark)

You are continuing development of ROAD TO HER, LIL SYNN's (Jarred Gainer) 3D single-player Babylon.js browser game: a personal story of love, respect, accountability and growth. Protect the story above all. Never invent story or overwrite owner decisions: ask him.

## Repo and hosting
- GitHub LILSYNNOFFICIAL/LILSYNNOFFICIAL, branch main. Vercel deploys main to lilsynn.com.
- Live game: game/ (lilsynn.com/game/). Dev build: game/dev/ (lilsynn.com/game/dev/). Work ONLY in game/dev/.

## Read first, in this order (authority order)
1. game/dev/docs/CREATIVE_DIRECTION.md
2. game/dev/README.md (story bible + owner log; next owner-log row is 67)
3. game/dev/HANDOFF.md (NEWEST entry at top)
4. game/dev/WORKLIST.md
5. game/dev/docs/DECISIONS_2026-12-05.md (decisions 25-33)
6. game/dev/docs/TRAINING_AUDIT_2026-12-05.md
7. game/dev/docs/REMAINING_2026-12-05.md and game/dev/BUILD_NOTES.md
8. Owner's Google Doc "AI NOTE" in Drive before big work. Art folder: https://drive.google.com/drive/folders/14-zL_QHpg3Is48xBP2AwsWgqy0u6mZPw

## Rules that never bend
- UPDATE 2026-12-09 10:47 PM PT (owner, restated): "always push to main on /game and hard stop at 90% daily usage, update documentation and the readmes and commit and push to main on /game, not /dev" [superseded by owner 2026-12-10 5:36 PM PT: the hard stop is now 80% daily, README owner log 103]. Owner log 95 + 96 were published 2026-12-09 ~11 PM PT; see HANDOFF top.
- UPDATE 2026-12-06 11:09 PM PT (owner): "ALWAYS PUSH TO MAIN ON /game FOR GAME". After every verified change, publish with `bash game/dev/tools/publish.sh` and push to main. This overrides the old "publish only when the owner says so" line below.
- Publish to /game/ only via `bash game/dev/tools/publish.sh`, and only when the owner says so. Never touch site root, /Suno/, .github/workflows/. vercel.json only for game redirects.
- Babylon.js only. No music, keys, passwords or secrets in the repo; never commit audio. Music streams from the Supabase edge function drive-audio.
- Git author: LILSYNNOFFICIAL <255895656+LILSYNNOFFICIAL@users.noreply.github.com>. `git pull --rebase` first, stage specific files, never force-push main, push to main.
- No "done" without screenshots or measurements. Headless swiftshader renders are not owner hardware (Firefox on Windows AMD iGPU laptop; Moto G 2025 landscape ~800x360). Mobile is primary: premium and thumb-friendly.
- Status labels only: IMPLEMENTED, PARTIALLY IMPLEMENTED, NOT IMPLEMENTED, NEEDS INVESTIGATION, PROPOSED, UNRESOLVED. Finished = ✅ + strike-through in README owner log and WORKLIST.
- After every change: update HANDOFF (newest top), README owner log, WORKLIST; push; check the live dev file md5 matches the repo.
- Absolute dates, Pacific time. Never delete the owner's pending wishes from docs.
- Stripe stays TEST mode until the owner says the game is finished. Free tools only for character models (owner rejected Meshy). No paid purchases. Shadow Man / Keeper / other models only with the owner's go-ahead.
- If you have a usage limit: at 80% daily (owner 2026-12-10 5:36 PM PT: "HARD STOP AT 80% DAILY, UPDATE DOCUMENTS AND READMES AND PUSH THE GAME TO MAIN ON /game not /dev"), save docs, publish to /game, push to main, then stop.

## Owner decisions in force (2026-12-05)
- Level 0 overhaul first; 9-realm js/realms.js is Phase 2 (do not start until Phase 1 is verified). No content cuts for performance (150k tris is a target: use instancing, LOD, treeline, fog, shading).
- 27 twilight at dawn; 28 hidden doors follow the README rooms list; 29 studio UPSTAIRS (loft, origin 5.5,3.6,-8.0 relative to house); 30 portal = both (Shadow Man opens it, she trips, it pulls her in); 31 gift at breakfast table, then studio argument; 32 YELLOW DRESS code = Her mode; 33 ROSIE and MESS codes RETIRED.
- 25 duck takes the yellow bow (CD 7.1). 26 admin at game/dev/admin (NOT IMPLEMENTED).

## State on main (dev only, NOT published to /game/)
- d5ee24d house, autumn forest, dawn lighting, studio upstairs, codes, docs.
- aa87f60 lesson 12 swim/dive (w.swimZones, swimAt, Player._swim; air 14 s then half heart per 2 s; UNDERWATER code = unlimited; Moon Pearl).
- 1fd5b1b lessons 10 vine climb, 11 crawl, 17 stones-and-lever in js/meadow-training.js; save migration by lessonId (lessonV=3).
- 7bd4063 (merged 7:22 PM) training + pool art: rock-outcrop ivy vine wall, stone culvert, rune grove boulders/plates/iron lever/lanterns, tiled pool, teal underwater, real loungers. Sims pass. Phone LOW: 688 meshes, 202 active, ~609k verts.
- Lesson order: move, bow, look, run, letter, chest, well, jump, climb, crawl, swim, hearts, cat, talk, journal, puzzle, checkpoint, pause, strike ... (`secret` planned between letter and chest; shifts indices, so migrate saves by id).

## Unfinished work on branches (UNVERIFIED, NOT on main)
- `wip-map` (16a84c2): map-wide art pass (canopy faceting, ground tiling, broken props, sky). Files gfx.js, meadow-scenery.js, meadow.js, world.js. Earlier snapshot on `wip-map-early` (9054a81). Worker crashed before testing.
- `wip-rooms-2` (d5166b7): 9 secret rooms (Cellar, Hearth Room, Library, Pantry, Studio Vault, Wardrobe, Song Room, Attic, Rooftop) in new js/meadow-rooms.js, hidden doors in meadow-house.js, `secret` lesson in story.js ("This house keeps secrets, like you do. Fire, books, levers: try things."). Worker crashed before testing.
- Before merging either: node --check, phone 800x360 render contact sheet, rerun climb/crawl/puzzle/swim sims, mesh/vert counts. Expect conflicts in meadow.js, story.js (lesson list + migration) and HANDOFF.

## Next actions, in order
1. Verify and merge wip-map, then wip-rooms-2 (see above).
2. Portal "both" beat (decision 30): NOT IMPLEMENTED.
3. Check breakfast gift -> studio argument staging (decision 31 vs README §3).
4. Verify YELLOW DRESS -> Her mode end to end and the applyCodesToState Her-mode flag.
5. ✅ ~~Training grounds: combat ring and agility~~ (2026-12-06, js/meadow-grounds.js; see HANDOFF top).
6. Art follow-ups (PROPOSED): ragged top edge on vine ivy; loungers/pool re-check on phone.
7. Character models on Hunyuan V3.1 (hy3d.tencent.ai, synovamedia@gmail.com, login code from Gmail): LIL SYNN 4-view arms-down (images prepared, credits were 0; multi-view may be paid-only) > Purple Dragon > Pink Whale > Shardwright > Keeper > Shadow Man (only with owner go-ahead). Rig with tools/character-pipeline/rig_hy.mjs.
8. Real Moto G frame rate with the denser forest: NEEDS INVESTIGATION.

## Levels 3-369 (added 2026-12-07)
- All 369 levels come from `js/levels-data.js` (one source). Change a name/goal/mob there, then run `node game/dev/tools/gen-levels-md.mjs` to rewrite README 5.6. Builder `js/realms.js`, flow `js/levels-flow.js`. Test with `verify.mjs <label> levels` (LEVELS=3,41,...) and `verify.mjs <label> levelflow`.
- Owner rules: Levels 1-10 easy, then slightly harder, never impossible (`difficulty(n)`); guardian at level 21, Shadow Man boss at level 41 of every realm; Level 369 castle + Purple Dragon + The Mirror.

## UNRESOLVED / ask the owner
- Keeper and Shardwright abilities (owner promised descriptions 2026-12-07 "later today"); placeholders reveal a hidden cache.
- Level names / zones / weather in levels-data.js are theme data, not owner canon: owner may rename.
- README says 9 rooms vs 8 home memories vs 7 hidden doors: which count? Memory frames are empty placeholders; the owner writes their text.
- Hunyuan: wait for multi-view refresh or run a single front-image job? Is the free-tier licence OK?
- Rig Girl v2 and Cat (unrigged GLBs in Drive)? Master-code fingerprint (MASTER_HASH empty)? Moto G crash text above LOW graphics? Shadow Man purple aura? Supabase Auth redirect URLs (/game/, /game/index.html, /game/dev/, /game/dev/index.html)? Redeploy drive-audio and syn-checkout (syn-checkout source not in repo)? Phone thumb ring and separate touch DIVE button (PROPOSED; touch dive is currently DODGE)? Stripe dashboard was seen in LIVE mode on 2026-12-05: keep or change?
- Owner hasn't checked the Girl remake (published 2026-12-05 10:46 AM PT) on his devices.

## Gotchas
- Setting uScale on a shared Tex.* changes every user; some cloned procedural textures render blank. Create named textures.
- pbr(name, opts) caches by name unless unique: true.
- Anything that moves must be excluded from the static-mesh merge, or it bakes in place.
- Headless boot: click #rthPlayBtn, then #rthIntro .ri-skip, then [data-offline] or the access gate (#accessCode; ask the owner for the code). New Game: [data-act=new] then #nYes; remove #authGate if it blocks.
