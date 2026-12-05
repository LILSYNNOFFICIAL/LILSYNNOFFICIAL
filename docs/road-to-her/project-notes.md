# ROAD TO HER — project notes exported from the Hark project memory (2026-12-04)

# ROAD TO HER (LIL SYNN game)
- Repo github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL, deployed to lilsynn.com via Vercel from main. Game lives at lilsynn.com/game.
- Dec 3, 2026: Broken Hearts ("Classic") merged with Road To Her into one game called ROAD TO HER. Design bible = /game3/README.md (the owner's direction doc says the README is the bible). Old /game2/, /game/classic, game images and plot removed; /game/ shows a coming-soon page; /game/shop kept.
- Dec 5, 2026: release at /game/ (lilsynn.com/game), dev copy at /game/dev/ (formerly /game4/), publish with game/dev/tools/publish.sh. game3/ and game4/ removed from the repo (last commit 0b6c74e); /game4/* redirects to /game/dev/*, /game3/* to /game/. Handoff for other AIs: game/dev/HANDOFF.md.
- Owner's rules: 3D single-player adventure (Final Fantasy x Tomb Raider x Grand Fantasia), not a platformer, no multiplayer, PS + Xbox controllers, no three.js. Build only in /game3/, then swap /game3/ into /game/ when done.
- Music: never host tracks on GitHub; stream from Drive folder "LIL SYNN" or preferably monetized streaming/YouTube audio-only; random order, ending track "Rescue You (Acoustic)", opening track TBD. Nightly sync-music workflow removed Dec 3 for that reason.
- 8 GLB models (Drive GAME > FINAL_GLBs) are unrigged and need rigging.
- Engine: Babylon.js, approved by owner Dec 3, 2026. All game files (engine, models) live on GitHub in the repo; music is the exception and stays streamed.
- Dec 3, 2026: Phase 1 (prologue, Level 0 meadow, portal, Realm 1 Level 1) live at lilsynn.com/game3/ (commit 318c7a7). Technical notes in /game3/BUILD_NOTES.md. Open decision: music streaming from Drive is blocked by Google for cross-site playback, so a different source (Drive API key, proxy, or streaming service) is needed.

## Quality standard (owner, 2026-12-03 evening)
- "It's my baby... give me a work of art." Owner tested Phase 1 on his Android phone and rejected it: crude rigs (Girl stuck in T/A-pose), low-detail models, primitive environments, crammed touch buttons, no jump button found, and no sign-in or store even though the README requires them. Never ship a build that merely works; review visuals critically before showing him.
- Engine stays Babylon.js (web-first). Unity 6 was discussed as the step up for native or console builds; no change decided.

- Owner PC (Dec 4 2026): AMD Radeon(TM) Graphics integrated GPU (Ryzen APU), 4 GB dedicated VRAM, Firefox with HW accel on. Game must run smoothly on it.
