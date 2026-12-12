# Playwright test harnesses (copied from the previous developer's sandbox, 2026-12-05)

`npm install && npx playwright install chromium firefox`, then `node e2e.mjs` etc.
- `e2e.mjs`: end-to-end smoke test of /game/ and /game/dev/ (only expected failure: intro mp4 ERR_ABORTED on skip).
- `title.mjs`, `fallback.mjs`, `anim.mjs`: start sequence (PLAY NOW, intro, loop background).
- `gate.mjs`: access-code gate. `hud.mjs`: phone/desktop HUD layout. `perf2.mjs`: frame-time measurements.
Notes: the `PU`/proxy lines read the old sandbox's HTTP proxy from env; remove them if you have no proxy. Paths/URLs may need adjusting. Headless Firefox cannot create WebGL in many containers (use headed Xvfb). Numbers are direction only; real proof = owner's Firefox (AMD iGPU) and Moto G 2025.
- `trainmobs.mjs` (2026-12-11, owner log 104): practice gloomlings exist from training quest 1 (3 roaming the outer meadow + 2 in the range pen, 4 when near), passive until the 'strike' lesson, weak and slow, never the target of the combat-lesson marker. `mobctl.mjs` now also checks HUD v7 (mockup positions, tap / hold tactical menu, tap-to-lock, Arrange controls incl. the joystick). Usage: `ROOT=<repo> PORT=8099 node trainmobs.mjs`; `ROOT=<repo> VW=800 VH=360 node mobctl.mjs`. Headless Chromium + SwiftShader: NOT owner hardware.
- `clickmove.mjs` (2026-12-12, owner log 120): desktop click-to-move: real mouse clicks on the floor in the meadow, THE UNDERGROUND (cave.js chambers + a tunnel) and levels 4, 9, 126, 45, 48, 6, 7; a camera drag must not move him. `ROOT=<repo> node clickmove.mjs`; `ONLY=meadow,underground` or `ONLY=L4,L126`; `SHOTS=1` for screenshots. ~1 min per boot under SwiftShader.
