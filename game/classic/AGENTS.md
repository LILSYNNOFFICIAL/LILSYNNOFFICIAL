# LIL SYNN: Broken Hearts — Project Instructions

These instructions apply only to `game/classic/`. The repository is the implementation source of truth. The Notion skill **LIL SYNN three.js + GitHub Master** is the full engineering playbook:
https://app.notion.com/p/42bcc1191d98819b9926d60e8aa4cbb5

## Start every substantive task

1. Load the enabled Notion skill and read the **LIL SYNN Broken Hearts Project Control Center**.
2. Read the current `game/classic/README.md` section 13, `HANDBOOK.md`, and relevant handoff/source files. Reconcile against current `main`; never trust a stale handoff over current code.
3. Separate verified facts, observations, hypotheses, and unverified claims.
4. Use the Three.js Resources integration as the primary specialist reference. For any Three.js “how do I” or “why is this broken” question, call `threejs_search_guides` first and then retrieve the best guide with `threejs_get_guide`. Before writing code, retrieve a relevant version-stamped snippet when available. Reconcile all API usage against the actual vendored Three.js version in this repo (last verified r160). Never paste a newer-version example without compatibility review.
5. Keep the game code-only: no new image assets. Use procedural geometry, textures, shaders, lighting and post-processing.

## Priority and acceptance

The first engineering priority is the unresolved unplayable-screen bug in README section 13.0. Do not begin graphics upgrades or unrelated feature work before the diagnostic bisect is ready. Implement the documented diagnostic URL switches: `?nopost=1`, `?nofog=1`, `?nograss=1`, `?norim=1`, `?q=low|medium|high|ultra`, and `?dbg=1`. The overlay should expose FPS, draw calls, triangles, camera position, quality preset and GPU renderer string when available. Isolate one variable at a time. SwiftShader/headless tests do not establish compatibility with the user's Adreno phone GPU. Do not call the issue fixed until the user confirms on Moto G 2025 Android Chrome and desktop.

Then profile performance before graphics work. Acceptance targets: stable 60 FPS desktop High and 30–60 FPS phone Low/Medium, measured on actual target devices. Graphics changes must be small, isolated, measured and independently verified.

## Three.js engineering

Use the existing plain-ES-module, vendored Three.js architecture. Do not assume React Three Fiber, pmndrs postprocessing, physics engines or other dependencies are installed. Check source and version before adopting APIs or dependencies. Areas to verify include MeshPhysicalMaterial (sheen, clearcoat, iridescence, transmission), AgX/Neutral/ACES color management, PMREM/environment lighting, shadows/CSM, InstancedMesh/BatchedMesh/LOD, BufferGeometryUtils, procedural lathe/tube/spline geometry, subdivision, procedural normal/roughness maps, shader chunk and onBeforeCompile compatibility, composer render-target types/MSAA/resize lifecycle, mobile precision/NaN/context-loss limits, and CPU/GPU performance budgets.

## GitHub and repository rules

- Work directly on `main`; never create branches. Reconcile the current remote main before every write/push. Never force-push.
- Use focused commits authored as `LILSYNNOFFICIAL <LILSYNNOFFICIAL@users.noreply.github.com>`.
- Bump every relevant `?v=` cache tag above main's current value for every code or CSS change.
- Never push a broken or unverified page. Inspect the final diff and run relevant tests, including `node tests/levelcheck.mjs`.
- Before every push, reread the complete current README section 13.8. Its rules are mandatory:
  - Push straight to main, no extra branches.
  - Commit author is LILSYNNOFFICIAL <LILSYNNOFFICIAL@users.noreply.github.com>.
  - Bump every ?v= cache tag above main's current one on any code/CSS change.
  - Broken Hearts uses procedural geometry only; GLBs are only for Road To Her /game2/.
  - Do not touch /game2/, Road To Her, site-root index.html, or homepage badge assets/img/lsg/lsg-front.webp.
  - No secrets in the repo; never break old saves.
  - Preserve window.__LSBH and all existing element/button IDs.
  - Keep platforms to a minimum and levels walkable.
  - node tests/levelcheck.mjs must report zero failures; zero page errors.
  - Verify title → play → pause → main menu; test 390×844 and 1280×720 with the world visible.
  - Canon look is default; cosmetics change looks, gear/levels change stats only.
  - Store sales are final/no refunds; shop items beat merchant gear, but the game remains beatable on merchant gear; no multiplayer.
- Also preserve the original user handoff and any stricter current README requirements.

## Production and integration safety

- Vercel is explicitly prohibited. Do not request, connect, invoke, use, or seek workarounds for Vercel tools, APIs, dashboards, credentials or deployment controls.
- Preserve the existing GitHub-to-production workflow. Do not change hosting, DNS, deployment/build configuration, environment variables or production release controls.
- Supabase is limited to the existing game backend: authentication/login, game saves, shop/catalog and item purchases. It is production-sensitive. Read-only inspection only when relevant; no schema, migration, Edge Function, Auth, Storage, RLS, key, configuration or production-data writes without explicit user approval. Supabase is not hosting.
- PostHog is connected and may be used for relevant, authorized read-only diagnostics when instrumentation exists.
- Use GitHub, Three.js Resources, Notion, Browser/Browser Use, PostHog, Supabase and CloudConvert only where directly relevant and within these permissions.

## Session continuity

Before stopping, update README section 13 and the root README STATUS SNAPSHOT with verified progress, next action and blockers; update the Notion Project Control Center to match. Do not claim real-device tests, visual fixes, deployments or integrations without direct evidence.