# ROAD TO HER · Phase 1 build notes

Technical notes for the Phase 1 test build in `/game3/`. The design bible is `README.md` in this folder; this file covers how the build is put together, the final controls, the asset pipeline and what is still open.

Phase 1 scope: prologue at home, Level 0 training (the house and the Enchanted Meadow), the Pink Cello quest, the portal, and Realm 1 · Level 1 (Whispering Woods) with Shadow Man's first test. Single player.

---

## 1. Architecture

Plain static site. No build step, no bundler, no npm at runtime: open `index.html` from any static host (Vercel serves it at `lilsynn.com/game3/`). Engine is **Babylon.js** (Apache-2.0), vendored. No three.js.

```
game3/
  index.html              DOM shell: canvas, boot/title screens, HUD, touch controls, overlays; loads Babylon then js/main.js (ES module)
  css/game.css            HUD, menus, touch layout, safe-area (notch) handling, device-specific prompt styles
  tracklist.json          music METADATA only (Drive file ids/titles). No audio in the repo.
  js/
    main.js               bootstrap: engine, loading screen, title screen, New Game / Continue, area flow (meadow ⇄ Realm 1)
    gfx.js                engine + quality presets (LOW…ULTRA), dynamic resolution, post-processing, sky, env probe,
                          procedural textures/materials (pbr, glow), point-light scoping
    input.js              one input layer for keyboard+mouse, Xbox, PlayStation and touch; rebinding; glyphs for prompts
    player.js             LIL SYNN controller (move/sprint/jump/dodge/combat states) + third-person camera rig
    actors.js             GLB loading (runtime copies), canon sizes, animation blending, procedural secondary motion
    game.js               core state + systems: combat, lock-on, aim assist, cards/hotbar, pickups, enemies, NPCs, interactables, codes, saving
    entities.js           pickups, enemies, procedural NPCs, combat FX
    world.js              shared world helpers: terrain, colliders, props, particles, lanterns
    meadow.js             Level 0: the wooden house, yard, Enchanted Meadow, waterfall + Pink Cello alcove, portal stones + portal disc
    realm1.js             Realm 1 · Whispering Woods · Level 1 and the Shadow Man boss
    story.js              companions (Girl, Cat, Shadow Man), cutscene system, prologue, training lessons, bow scene, cello, portal
    ui.js                 menus, HUD, dialogue, cutscene overlay, settings, rebinding, touch layout + HUD editor
    audio.js              streamed music (from tracklist.json) + synthesized SFX (WebAudio)
    save.js               localStorage: progress, settings, key bindings, touch HUD layout, unlocked codes
  vendor/babylon/         babylon.js + babylon.glTFFileLoader.min.js (+ LICENSE.md)
  vendor/draco/           Draco glTF decoder (wasm + js wrapper) so runtime GLBs decode offline
  assets/fonts/           Orbitron + Rajdhani (woff2, self-hosted)
  assets/models/          8 ORIGINAL GLBs as delivered (kept for re-processing)
  assets/models/runtime/  8 optimised GLBs the game actually loads
```

Frame loop (main.js): `Input.update(dt)` → `game.update(dt)` → `scene.render()`. Gameplay never reads devices directly; it only reads `Input.held / pressed / released / move / look`.

Debug handle: `window.RTH` is the Game instance (state, world, player, story, cam).

---

## 2. Final control mapping

The game detects the device in use (last input wins) and switches every prompt and glyph. Body class `dev-kbm | dev-xbox | dev-ps | dev-touch`. PlayStation is detected from the pad id (054c / DualSense / DualShock / PlayStation / "Wireless Controller"); anything with Xbox / 045e / XInput is Xbox; other pads default to Xbox glyphs. Keys and pad buttons are remappable in Settings (saved in localStorage).

### Keyboard + mouse
| Action | Input |
|---|---|
| Move | **W A S D** / arrow keys, or **left-click the ground** (walks there; double-click or a far spot runs; a pulsing ring marks the goal; any WASD key cancels it) |
| Talk / use by mouse | **Left-click an NPC or object**: walks there and interacts |
| Attack by mouse | **Left-click an enemy or practice target**: moves into range and strikes |
| Look | **Left-drag** or **right-drag** on the world (orbit). A press that moves < 6 px and releases within 300 ms is a click; anything more is a camera drag and never issues a move |
| Zoom | Mouse wheel |
| Mouse mode | Settings → Camera → Mouse mode: **Free cursor** (default; cursor stays free for the pause button, icon row and hotbar) or **Pointer lock** (old behaviour: mouse always looks, LMB attacks, RMB locks on, Esc frees the cursor) |
| Sprint | Hold **Shift** (Settings can make it a toggle) |
| Walk toggle | Left **Alt** |
| Auto-run | **U** |
| Jump / double jump | **Space** |
| Dodge / dash | **Ctrl**, **X** or **mouse button 4** |
| Crouch | **C** |
| Attack | **J** (hold = charged attack), clicking an enemy, or **LMB** in pointer-lock mode |
| Lock-on | **Right-click** (no drag) or **Tab**; in pointer-lock mode flick the mouse left/right while locked to switch target |
| Quick skills | **Q** (skill A = hotbar slot 2), **F** (skill B = hotbar slot 4) |
| Interact / talk | **E** |
| Hotbar | **1 – 8** |
| Headbutt | **B** |
| Raise the microphone | **R** |
| Heart Potion | **H** |
| Switch weapon | **T** |
| View mode | **V** |
| Recenter camera | **Z** |
| Cards & Gear / Journal / Map / Store | **I** / **L** / **M** / **O** |
| Next song | **N** |
| Pause | **Esc** (or P) |
| Secret codes (title screen) | **Ctrl** or the ✦ Codes button |

Clicks on HUD elements (pause, top-right icons, hotbar, menus) never reach the world: only presses that start on the 3D canvas count. Touch and gamepad are unchanged (touch: joystick + drag on empty screen to look; no tap-to-move).

### Xbox controller
| Action | Button |
|---|---|
| Move (light push walks) | Left stick |
| Sprint (toggle) | **L3** (LS click) |
| Look | Right stick |
| Lock-on | **R3** tap; flick the right stick left/right while locked to switch target. Hold R3 = cycle view mode |
| Jump | **A** |
| Dodge / dash | **B** |
| Attack (tap combo / hold charged) | **X** |
| Interact | **Y** |
| Skill wheel | Hold **LB**, aim with the right stick, release to cast |
| Raise the microphone | **RB** |
| Hotbar 1–4 | Hold **RT** + X / Y / B / A |
| Hotbar 5–8 | Hold **LT** + X / Y / B / A |
| Switch weapon / Journal / Heart Potion / Headbutt | D-pad up / down / left / right |
| Cards & Gear | **View** |
| Pause | **Menu** |

### PlayStation controller (DualShock 4 / DualSense)
Same layout: L3 sprint · R3 lock-on (right-stick flick switches, hold = view mode) · ✕ jump · ◯ dodge · □ attack · △ interact · hold **L1** skill wheel · R1 microphone · R2 + face = hotbar 1–4 · L2 + face = hotbar 5–8 · D-pad as Xbox · Share or touchpad press = Cards & Gear · Options = pause.

Menus on any pad: D-pad / left stick moves focus, A/✕ confirms, B/◯ goes back.

### Touch (phones and tablets)
- **Floating joystick**: put a thumb anywhere on the left half; the stick appears under it and follows if you drag past its edge. Push to the edge to sprint.
- **Swipe-look** on the right half (with inertia); **pinch** with two fingers to zoom.
- **Tap an enemy to lock on**; swipe across the LOCK button to switch target.
- Buttons: ⚔ attack (tap combo / hold charged), JUMP, DASH, four skill buttons (hotbar slots), context button (USE / CRAWL / DIVE …, appears only when relevant), LOCK, MIC, headbutt, Heart Potion, AUTO-run, view mode, switch weapon; journal and pause (II) top right.
- **HUD editor** (Settings → Touch layout): drag and resize every button; saved per device.
- Safe-area (notch) aware; a rotate hint offers landscape but portrait is playable.
- Haptics: gamepad rumble (dual-rumble) and `navigator.vibrate` on phones; toggle in Settings.

Other control settings: mouse / pad / touch sensitivity, invert X/Y, pad deadzone + response curve, sprint hold/toggle, aim assist strength, FOV, vibration, subtitles.

---

## 3. Asset pipeline

- **Originals**: `assets/models/*.glb` (8 models: LIL_SYNN, GIRL, CAT, SHADOW_MAN, DRAGON, WHALE, THE_KEEPER, THE SHARDWRIGHT), 14–26 MB each, exactly as delivered from Drive (GAME › FINAL_GLBs). Kept in the repo so they can be re-processed; the game does not load them.
- **Runtime copies**: `assets/models/runtime/*.glb`, ~0.8–2.2 MB each: decimated, **Draco**-compressed geometry and **WebP** textures. The Draco decoder is vendored in `vendor/draco/`.
- **Blender scripts** (kept outside the repo, in the build workspace at `/workspace/work/rth/`):
  - `rig.py`: auto-rig. Fits a crude **19-bone** humanoid skeleton from mesh proportions (profiles `male`, `girl`, `shadow`) and auto-weights it. Used for **LIL SYNN, the Girl and Shadow Man**.
  - `decimate.py`: merge-by-distance + Decimate modifier to a face budget, then export.
  - `render_anim.py`: Cycles turntable/animation renders for checking rigs.
  - Draco + WebP compression done with gltf-transform (Node).
- The Cat, Keeper, Shardwright, Dragon and Whale are **not rigged**; they move with procedural motion only (bob, lean, squash) in `actors.js`.
- **Recommended next step**: re-rig LIL SYNN, the Girl and Shadow Man through **Mixamo** (or a proper hand rig) for real walk/run/attack clips. The current rigs are placeholders: deformation at shoulders/hips is rough and there are no authored animation clips. Drop new GLBs into `assets/models/`, regenerate the runtime copies with the same Draco + WebP settings, keep the file names.

---

## 4. Music

- **No audio files are stored in this repo**, by the owner's rule. `tracklist.json` holds metadata only: Drive file ids, titles, folders and sizes for LIL SYNN's public Drive folder "LIL SYNN".
- `audio.js` streams each track from `https://drive.usercontent.google.com/download?id={id}&export=download` and plays them in random order (shuffle bag), with replay / pause / next in the HUD and **N** for next song.
- `openingTrackId` is **null**: the opening track is still to be chosen by LIL SYNN. Put a Drive file id there to set it.
- Ending track: **Rescue You - Acoustic Version** (`endingTrackId`).
- Sound effects are synthesized at runtime with WebAudio (no files).
- **Blocking issue (found in the final smoke test, 2026-12-03): music does not play from another website.** `drive.usercontent.google.com` answers **403 with no CORS header** to any browser request marked cross-site (`Sec-Fetch-Site: cross-site`), whether the audio element uses `crossOrigin="anonymous"` or not. Plain `curl` gets a 206 with `Access-Control-Allow-Origin: *`, which is why it looked fine from the command line. In the browser each track errors, the player skips up to 5 times and then stays silent (the game itself keeps running; the HUD still shows a title). Options: (a) Google Drive API v3 `https://www.googleapis.com/drive/v3/files/{id}?alt=media&key=API_KEY` (CORS-enabled, needs a browser-restricted API key), (b) a small streaming proxy (e.g. a Vercel function) that pipes the Drive file without storing it, or (c) the bible's preferred monetized streaming / YouTube audio-only source. Needs LIL SYNN's decision; not changed in Phase 1.
- Drive's direct-download endpoint can also rate-limit or show a virus-scan interstitial for popular/large files.

---

## 5. Performance notes

- Quality presets LOW / MEDIUM / HIGH / ULTRA (mobile defaults to LOW). Presets set hardware scaling, shadows, bloom/glow, grass and flower counts and particle density.
- Dynamic resolution steers toward the FPS target (30 on mobile, 60 on desktop, or as set).
- **Point lights are scoped**: every point light (lanterns, portal glow, FX) only lights nearby meshes plus the main actors (`scopeLight` / `scopeAllLights` / `autoScopeNewLights` in gfx.js). This removed the per-material light-count blow-up that was stalling shader compilation.
- Runtime GLBs are 5–15× smaller than the originals; total runtime model payload ≈ 11.7 MB, loaded in parallel behind the boot bar.
- **Real-GPU frame rate has not been measured.** All testing so far ran headless Chromium with SwiftShader (software WebGL), where FPS numbers are meaningless. Needs a check on a real desktop GPU and a mid-range phone.

---

## 6. Known issues / open items

- Rigs on LIL SYNN / Girl / Shadow Man are crude 19-bone auto-rigs; no authored animation clips. Mixamo re-rig recommended (see §3).
- Five models are unrigged (Cat, Keeper, Shardwright, Dragon, Whale) and use procedural motion only.
- Opening track not chosen (`openingTrackId: null`).
- **Music is silent on the live site**: Drive blocks cross-site browser requests (see §4). Needs a CORS-capable source (Drive API key, proxy, or a streaming service).
- Real-GPU performance unmeasured (see §5); dynamic resolution is tuned blind.
- Controller support verified only with simulated Standard-Gamepad pads in headless Chromium (DualSense, DS4 "Wireless Controller" and Xbox ids detected correctly; prompts switch PS ⇄ Xbox ⇄ keyboard). Needs a pass with real controllers, including rumble, on Chrome, Edge, Safari and Firefox (Firefox reports non-standard mappings for some pads).
- Touch tested in device emulation (844×390) only; needs a pass on a real iPhone and Android phone (notch, gestures, Safari audio unlock).
- The original 14–26 MB GLBs in `assets/models/` are not used at runtime; they could move to Git LFS or Drive if repo size becomes a problem.
- Phase 1 covers the prologue, Level 0 and Realm 1 · Level 1 only. `/game3/` has not yet been swapped into `/game/`.
