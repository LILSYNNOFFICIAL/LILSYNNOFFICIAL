# Playwright test harnesses (copied from the previous developer's sandbox, 2026-12-05)

`npm install && npx playwright install chromium firefox`, then `node e2e.mjs` etc.
- `e2e.mjs`: end-to-end smoke test of /game/ and /game/dev/ (only expected failure: intro mp4 ERR_ABORTED on skip).
- `title.mjs`, `fallback.mjs`, `anim.mjs`: start sequence (PLAY NOW, intro, loop background).
- `gate.mjs`: access-code gate. `hud.mjs`: phone/desktop HUD layout. `perf2.mjs`: frame-time measurements.
Notes: the `PU`/proxy lines read the old sandbox's HTTP proxy from env; remove them if you have no proxy. Paths/URLs may need adjusting. Headless Firefox cannot create WebGL in many containers (use headed Xvfb). Numbers are direction only; real proof = owner's Firefox (AMD iGPU) and Moto G 2025.
