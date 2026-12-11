HANDOFF: LIL SYNN: ROAD TO HER (written 2026-12-05 1:55 PM PT by Hark)

You are taking over a 3D single-player Babylon.js browser game made by the artist LIL SYNN (Jarred Gainer). It is a personal story about love, respect, accountability and growing into someone better. Protect that story above everything. Never invent story or overwrite the owner's decisions; ask him.

WHERE THINGS ARE
• Repo: GitHub LILSYNNOFFICIAL/LILSYNNOFFICIAL, branch main. Vercel deploys it to lilsynn.com.
• Live game: lilsynn.com/game/ (folder game/). Dev game: lilsynn.com/game/dev/ (folder game/dev/).
• Read these first, in this authority order: game/dev/docs/CREATIVE_DIRECTION.md > game/dev/README.md (START HERE, the bible, owner log table) > game/dev/HANDOFF.md (NEWEST entries at top) > game/dev/WORKLIST.md > game/dev/docs/DECISIONS_2026-12-05.md (26 decisions) > game/dev/docs/TRAINING_AUDIT_2026-12-05.md (every training/property/house ask with status) > game/dev/docs/REMAINING_2026-12-05.md.
• Also read the owner's Google Doc "AI NOTE" in his Drive before big work (I never got to it).

RULES THAT NEVER BEND
• Work only in game/dev/. Publish to the live game only with: bash game/dev/tools/publish.sh, and only when the owner says so (it copies dev to /game). Never touch the website root, /Suno/ or .github/workflows/. vercel.json only for game redirects.
• Babylon.js only. No music, keys, passwords or secrets in the repo. Music streams from the Supabase edge function drive-audio.
• Git author: LILSYNNOFFICIAL <255895656+LILSYNNOFFICIAL@users.noreply.github.com>. git pull --rebase before work, stage specific files, never force-push. Push to main.
• Never say something is done without screenshots or measurements. Headless renders are not the owner's hardware; say so. Owner hardware: Firefox on Windows with an AMD iGPU laptop, and a Moto G 2025 in landscape (~800x360). Mobile is the main platform. Quality bar: premium, thumb-friendly.
• Status labels only: IMPLEMENTED, PARTIALLY IMPLEMENTED, NOT IMPLEMENTED, NEEDS INVESTIGATION, PROPOSED, UNRESOLVED. Finished items get ✅ and strike-through in the README owner log and WORKLIST.
• After every change: update HANDOFF (NEWEST at top), README owner log, WORKLIST; publish only if the owner asked; push; check the live file md5.
• Absolute dates, Pacific time. Never delete the owner's pending wishes from the docs.
• Stripe stays in TEST mode until the owner says the game is finished.
• Free tools only for character models (owner rule).
• Owner usage rule for AI agents: if you have a usage meter, at 80% daily (owner 2026-12-10 5:36 PM PT; was 90%) save docs, publish to /game and push to main before stopping.

WHAT HAS BEEN DONE (2026-12-05)
• Materials pass for characters (js/materials.js), rigged higher-detail characters with a Graphics picker (ULTRA/HIGH/runtime), microphone removed (blue music notes + headbutt). Live.
• Store: 500 new items in Supabase (519 active). Art reuses existing images tinted by hue; unique art NOT IMPLEMENTED. Live.
• Master code tool tools/master-code.html; MASTER_HASH in js/save.js is EMPTY until the owner sends his fingerprint.
• Girl remake (Hunyuan GLB, 49k tris, rigged with tools/character-pipeline/rig_hy.mjs) published to game/assets/models/{ultra,high,runtime}/GIRL.glb. Owner has not checked it on his devices.
• Training land (dev only, NOT live): js/meadow-property.js adds patio, raised pool (not swimmable), koi pond with koi, weeping willow, 6 Japanese maples, ducks, autumn tree colours, a hidden "AUTUMN + LOGAN" carving low on the willow trunk (close-up not yet verified).
• Docs: full training audit, decisions 25 (the duck takes the yellow bow while she chases it at the end of training, CD 7.1 order) and 26 (admin panel lives at game/dev/admin; spec in README "Admin panel").
• Shadow Man remake was handed to another LLM (brief: game/dev/docs/handoff/SHADOW_MAN_REMAKE.md).

WHAT THE OWNER UPDATED / DECIDED TODAY
• Ending: LIL SYNN defeats HIMSELF, then the Purple Dragon at her tower, then the reunion with "Rescue You (Acoustic)".
• Training song "I Did It Again" plays once ever.
• The duck takes the bow (decision 25). Admin at game/dev/admin (decision 26).
• Stay on the free Hunyuan service for models (he rejected Meshy).

STEP 1: FINISH THE MODELS (do this first)
Service: Tencent HY 3D Global, hy3d.tencent.ai (Hunyuan3D V3.1). Owner's account: synovamedia@gmail.com (sign-in by email code; ask the owner for it). Free tier is about 5 generations a day. Use multi-view upload (front is required). Black backgrounds fail detection; use these clean white-background images. Choose PBR textures. Download the GLB. The free-tier licence is NOT confirmed; tell the owner to read it.
For each model: generate → render front/side/back and check for extra limbs or melted parts → rig to the game skeleton with tools/character-pipeline/rig_hy.mjs (usage: NAME RATIO OUT SRC TEXSIZE; run with node --max-old-space-size=6000; resize 8K textures to 2048/1024) → put in game/dev/assets/models/{ultra,high,runtime}/ → render in game at 800x360 and desktop, including Walk and Attack → show the owner → publish only on his OK.
Order and art links (every angle):

1) LIL SYNN (new 4-view art, generate FIRST)
Arms-down views. Do not mix with the T-pose image in the same generation (that made extra hands before).
  • FRONT: https://drive.google.com/file/d/1PzwoaPcp5udpdUwwZGdPNVhs0muMdYwV/view
  • BACK: https://drive.google.com/file/d/1BHafGYJOX_XcgksuV-AZZPPKTc91jU0n/view
  • LEFT: https://drive.google.com/file/d/1nsbO5G5S4mFVTrWsRAHsVRpEGZwMrBDG/view
  • RIGHT: https://drive.google.com/file/d/1xD6Vbh4M5j2st2peYEV3zV8z2W8mlqus/view
  • Old T-pose single image (backup only): https://drive.google.com/file/d/1KX_cR_amR8Xsq89u47iXuHWcUzOM01yi/view

2) Purple Dragon

  • FRONT: https://drive.google.com/file/d/1FJcOkFKki2Yb63y6OtR7MqHdm3J6ht47/view
  • BACK: https://drive.google.com/file/d/1wPOvyMYJXa9cHGU1hU7fwsuAeHQd006y/view
  • LEFT: https://drive.google.com/file/d/1H-1KFM05eSQ7Illv-jlE9_kJ2RtqMRHI/view
  • RIGHT: https://drive.google.com/file/d/1-CqoMFLFe0wofHGoigVzMREiOMHQFe06/view

3) Pink Whale
Check the backgrounds are clean white before uploading.
  • FRONT: https://drive.google.com/file/d/1saaqNnRI3eBfO93_isrK6ciHBH5NZc18/view
  • BACK: https://drive.google.com/file/d/1P40vFfTBcmERSic5LDmbJeH6VzK6i622/view
  • LEFT: https://drive.google.com/file/d/1GD6QG9Itw4OXFgql9W7Ee9ZDZujFrPl6/view
  • RIGHT: https://drive.google.com/file/d/1RUzzLwO4f5AfeRpyRE3CFbdshuX_hLS-/view

4) The Shardwright (files spelled SHARDWIGHT)

  • FRONT: https://drive.google.com/file/d/1JSqPcJU0PYoWWg_NJ288mag4DU3rVR9g/view
  • BACK: https://drive.google.com/file/d/1LBV7Z-LBjyIKTobV6uK0NEX5ee23psO7/view
  • LEFT: https://drive.google.com/file/d/1cnTpMnpX5050YVQLTVcjgnHXkakUvlaz/view
  • RIGHT: https://drive.google.com/file/d/1rIcVkJOaT31r2wH3PFJpczkhxz6_Awu7/view

5) The Keeper

  • FRONT: https://drive.google.com/file/d/16AqxuNPO1Cx7WeDotjFN_NM7KNEXBtGd/view
  • BACK: https://drive.google.com/file/d/1lWnOi9KDCQXLp7dxJzqwb9kcjC7DTSb2/view
  • LEFT: https://drive.google.com/file/d/161w_JTU5J2_QipZYgn8MtrEgHqoaP1MI/view
  • RIGHT: https://drive.google.com/file/d/1eUNiAVi1gqdO9B7GxrX4YpWSeCH-1WfE/view

6) Shadow Man (only if the owner says the other LLM's remake failed)
Full brief is in the repo: game/dev/docs/handoff/SHADOW_MAN_REMAKE.md
  • FRONT: https://drive.google.com/file/d/1hUZwDPSeepubEUDgc1ruu8CWTQC8N3X8/view
  • BACK: https://drive.google.com/file/d/16tXr7P360g9jmgPXMvtxLJa7aKP3E_CP/view
  • LEFT: https://drive.google.com/file/d/1qTwbDt0qgktJS1fYdS2ZdiZ-NzP7yWyS/view
  • RIGHT: https://drive.google.com/file/d/1aTDPVQt_Hvpp2QyqgqYLTWlOoOjJL0nt/view

Girl v2 art (already generated, for reference)

  • FRONT: https://drive.google.com/file/d/1URzbpmRbm0xZ-arWhZWJod0HS_25F1l6/view
  • BACK: https://drive.google.com/file/d/1RPG0Qcbq5K1uN1ibQnKS-UUL4NLXC18d/view
  • LEFT: https://drive.google.com/file/d/1ZXHGJZL_6A9ztUvUtPPp-nwf22_Ut44F/view
  • RIGHT: https://drive.google.com/file/d/1AcVJvjrbOwDIJTpSeJNFlgxCB0qadJ6J/view

Already-generated GLBs (unrigged, not in the repo):
  • Girl v2 (yellow dress, 71 MB): https://drive.google.com/file/d/1nV6R4TxzXg2zHLtSGzG4eD1DT-TpIZrj/view
  • Cat (85 MB): https://drive.google.com/file/d/1O6D89UMxnioDFruTpR71qy2Td1VU744a/view
Whole folder: https://drive.google.com/drive/folders/14-zL_QHpg3Is48xBP2AwsWgqy0u6mZPw

Known issues: LIL SYNN hoodie sleeve stretches in the Attack animation (needs re-skin). The Girl v2 and Cat GLBs above are unrigged and waiting for the owner's yes.

STEP 2: PUSH TO MAIN
Commit everything (specific files), update HANDOFF/README/WORKLIST, git pull --rebase, push to main, verify.

STEP 3: REDESIGN TRAINING, THEN EVERY WORLD AFTER IT
• Follow game/dev/docs/TRAINING_AUDIT_2026-12-05.md exactly, in its order: (a) flowers (morning glories, passion flowers, peonies, jasmine, rose varieties), mountains, dirt road and trails, multiple training areas, autumn lighting; (b) swim/dive deep pool for the Moon Pearl with an air meter, crawl passage, vine climb, two-stones-and-lever puzzle; (c) bigger multi-level house: downstairs bedroom, den, living room, TV area, big fireplace, red carpets with gold trim; upstairs real music studio; attic with boxes and letters (adoption storyline, song "Never Known", cat brings a paper); Tomb Raider-style hidden doors, books, levers, hidden rooms, pink whale picture; (d) duck takes the bow, portal scene per CD 7.1; (e) play through all 32 lessons (README §6.15) with screenshots on phone and desktop.
• Shadow Man teaches every control by making the player do it and acknowledging it (CD Part 6). The player must never get stuck. Optional exploration stays open.
• Then redesign each realm in order, using CREATIVE_DIRECTION and README level sections (9 worlds, 369 steps, boss rules in README §7). More exploration, less linear combat (CD Part 12).
• Admin panel at game/dev/admin per the README "Admin panel" section, when the owner asks.

OPEN QUESTIONS FOR THE OWNER
Rig Girl v2 and Cat? Master-code fingerprint. Moto G crash text above LOW graphics. YELLOW DRESS vs ROSIE codes. Hunyuan licence. Shadow Man purple aura. Supabase Auth redirect URLs. Redeploy edge functions drive-audio and syn-checkout (syn-checkout source is not in the repo). Phone thumb ring (PROPOSED).
