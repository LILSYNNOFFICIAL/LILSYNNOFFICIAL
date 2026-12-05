# ROAD TO HER — Complete technical handoff (repo root)

Generated 2026-12-04 2:31 PM PT by the previous AI (Hark). The game's release is `game/` (https://lilsynn.com/game/); development happens in `game/dev/` (https://lilsynn.com/game/dev/), published with `bash game/dev/tools/publish.sh`. **2026-12-05: game3/ and game4/ removed (last commit containing them `0b6c74e`); the current state is the CURRENT STATE block in `game/dev/HANDOFF.md`.** This file is the master handoff; it embeds and links everything. The deeper game docs are `game/dev/HANDOFF.md`, `game/dev/WORKLIST.md`, `game/dev/README.md` (the Design Bible), `game/dev/BUILD_NOTES.md`, `game/dev/tools/character-pipeline/README.md`, `docs/road-to-her/project-notes.md`. Read ALL of them.

## Prep steps performed (results)
1. **Git sync:** `git status` clean, nothing uncommitted. Everything is on `main` (the owner forbids new branches: "push to main only", "no new branches!"). No package.json/lockfile exists for the game: it is plain ES modules with vendored libraries (`game/dev/vendor/`), no build step. Supabase schema committed at `game/dev/supabase/migrations/`.
2. **Hark project files exported:** project notes → `docs/road-to-her/project-notes.md`. All other specs were already in the repo (`game/dev/*.md`). Music audio is deliberately NOT exported (owner rule).
3. **Audit of recent messages/actions:** last messages were doc-only commits (bd42346, a2b7a08, 28b811d, 7fd93a3, 1c1f816, ca61bec). No unapplied patches, no terminal errors. External changes listed in §9.
4. **Build/test:** there is no test suite and no build. The only automated check available is a syntax check of every module: `for f in game/dev/js/*.js; do node --check $f; done` (Node v22.23.5). Result:
```
PASS js/actors.js
PASS js/audio.js
PASS js/entities.js
PASS js/game.js
PASS js/gfx.js
PASS js/icons.js
PASS js/input.js
PASS js/main.js
PASS js/meadow.js
PASS js/online-ui.js
PASS js/online.js
PASS js/player.js
PASS js/realm1.js
PASS js/save.js
PASS js/story.js
PASS js/ui.js
PASS js/world.js
```
17 modules, all PASS syntax. **0 runtime/unit tests exist.** Visual/perf verification is manual (screenshots + F3 readout); see §4.

---
## 1. Project overview & end goal
- **What:** *LIL SYNN: ROAD TO HER*, a 3D single-player story adventure in the browser (Final Fantasy × Tomb Raider × Grand Fantasia feel; NOT a platformer, NO multiplayer). The player is LIL SYNN (the owner's music-artist persona) travelling through nine realms to rescue the Girl in the Yellow Dress. LIL SYNN's music plays as the soundtrack. Full story, characters, realms, mechanics, store and UI spec: `game/dev/README.md` (Design Bible, §1–§12).
- **Owner:** Jarred Gainer, independent artist LIL SYNN, label Syntient Records / Synova Media, Fresno CA. Emails synovamedia@gmail.com / contact@lilsynn.com.
- **User problem / purpose:** a premium interactive fan experience that promotes LIL SYNN's music and earns money through an in-game store (SYN currency, $100 deal, cosmetics) with accounts and cloud saves.
- **Target users:** LIL SYNN fans on desktop browsers (owner tests on a weak Windows laptop in **Firefox**) and Android phones (touch). PlayStation and Xbox controllers must work.
- **Definition of done:** runs smoothly (target steady 60 fps on LOW) on the owner's integrated AMD Radeon GPU in Firefox and on Android; models look like art, not prototypes ("It's my baby... give me a work of art"); girl stands naturally (no arms-out pose); menus/buttons look premium; sign-in, cloud save and store work in Stripe TEST mode; music streams; then, only with the owner's approval, the build is swapped into `/game/` (lilsynn.com/game).

## 2. GitHub repository & branch state
- Repo: https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL (owner account LILSYNNOFFICIAL). Active and ONLY branch to use: **`main`**. Never create branches, never force-push.
- Latest commit before this file: `ca61bec`. This HANDOFF.md and `docs/road-to-her/` are pushed in the commit right after it (see `git log -1`).
- Open pull requests: none created by this work.
- Deploy: Vercel auto-deploys `main` to https://lilsynn.com (config `vercel.json` at root). Game URL: https://lilsynn.com/game/dev/ . Allow 1–2 minutes after a push.
- Repo root is the LIL SYNN **website** (index.html, releases, press, etc.). Do not change website files. `game/` is the released game (behind the access gate) plus `/game/shop`, `/game/store`; `game/dev/` is the dev copy (formerly `game4/`). `game3/` and `game4/` were removed 2026-12-05 (last commit `0b6c74e`).
- Recent game4 history:
```
ca61bec ROAD TO HER: document owner's GPU (AMD Radeon integrated) as perf target
1c1f816 ROAD TO HER: document presets, character pipeline, $100 deal pointer
7fd93a3 ROAD TO HER: handoff extra reference (lag hotspots, module map, testing, md5 checks, secrets, history)
28b811d ROAD TO HER: add WORKLIST.md, linked from HANDOFF and README
a2b7a08 ROAD TO HER: README notes game still lags
bd42346 ROAD TO HER: handoff notes game still lags after Firefox HW accel
70d72ad ROAD TO HER: full handoff (menu buttons, owner context, verbatim requests, deploy, repo map)
4481373 ROAD TO HER: HANDOFF gotchas + character pipeline scripts
670820e ROAD TO HER: HANDOFF points to assets/models/next
93ef735 ROAD TO HER: HANDOFF points to assets/models/next
6ae912a ROAD TO HER: add new character models (not wired yet) to assets/models/next
b5b8539 ROAD TO HER: HANDOFF.md links, docs and code map
3bfc7b6 ROAD TO HER: hard stop at 90% daily, README status + HANDOFF.md
e3dd430 fix: resolve game4 asset paths at root URL
a8a7370 Add Whispering Woods Level 2
44314fd Add Road to Her game4 prototype
```
Earlier, not in game4 path log: ec22346 (ported from game3: shadow-caster crash fix, quality presets, frame governor, click-to-move, centered menus), f3e52b4 (touch HUD + design system).

## 3. Tech stack, environment & credentials
- Language: JavaScript (ES modules, no bundler, no TypeScript), HTML, CSS. Edge function: TypeScript on Deno (Supabase Edge Functions).
- 3D engine: **Babylon.js** (vendored in `game/dev/vendor/babylon`, plus glTF loaders and Draco decoder `game/dev/vendor/draco`). three.js is banned by the owner.
- Backend: Supabase project **lilsynn-games** (ref `hmhyfzwxvghagmkqlquh`): Auth, Postgres (accounts, wallet, store), Edge Function `syn-checkout`. Client library vendored in `game/dev/vendor/supabase`.
- Payments: Stripe, **TEST MODE ONLY** (test card 4242 4242 4242 4242, any future date/CVC).
- Music: Google Drive folder "LIL SYNN" (id `1eV-ACs7fMOgQIkWJkmkyBkEZQ1zviBH0`), list in `game/dev/tracklist.json`, player `game/dev/js/audio.js`. Silent in browsers until a Drive API key exists (Google blocks cross-site Drive playback).
- Tooling: Blender 4.x (headless) for `game/dev/tools/character-pipeline/*.py`; Node 22 only for `node --check` and `npx serve`.
- Vendored files:
```
vendor
vendor/babylon
vendor/babylon/LICENSE.md
vendor/babylon/babylon.glTFFileLoader.min.js
vendor/babylon/babylon.js
vendor/draco
vendor/draco/draco_decoder_gltf.js
vendor/draco/draco_decoder_gltf.wasm
vendor/draco/draco_wasm_wrapper_gltf.js
vendor/supabase
vendor/supabase/LICENSE
vendor/supabase/supabase.js
```
- **Environment variables** (Supabase Edge Function secrets, set with `supabase secrets set NAME=value --project-ref hmhyfzwxvghagmkqlquh`; read via `Deno.env.get` in `game/dev/supabase/functions/syn-checkout/index.ts`):
  - `SUPABASE_URL` — https URL of the project (`https://hmhyfzwxvghagmkqlquh.supabase.co`).
  - `SUPABASE_SERVICE_ROLE_KEY` — service-role JWT (secret, server only).
  - `STRIPE_SECRET_KEY` — Stripe secret key, must start `sk_test_` (test mode).
  - `RTH_ALLOW_LIVE` — set to allow live keys; leave UNSET (owner has not approved live).
  - `RTH_DEAL_ENDS` — ISO date when the $100 deal ends (owner decision pending).
- Client config: public Supabase URL + anon key and Stripe publishable key are in `game/dev/js/online.js` (public by design). No `.env` file exists. No secrets are in the repo and none may be committed. Keys come from the owner (Supabase dashboard → Settings → API; Stripe dashboard in test mode).

## 4. Local setup, run & test commands
```bash
git clone https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL.git && cd LILSYNNOFFICIAL
npx serve .   # serve the REPO ROOT, open http://localhost:3000/game/dev/ (dev) or /game/ (release) in Firefox; press F3 for fps/draw calls/tris/renderer
for f in game/dev/js/*.js; do node --check "$f" || echo FAIL $f; done   # syntax "build" check
# Supabase (needs owner access): 
npx supabase link --project-ref hmhyfzwxvghagmkqlquh
npx supabase db push                      # applies game/dev/supabase/migrations
npx supabase functions deploy syn-checkout
# Screenshots (manual verification):
npx playwright install firefox            # then script captures at 1920x1080, 1366x768, 800x360, touch 844x390
# Production: test in game/dev/, then publish to the release and commit game/ (includes game/dev/)
bash game/dev/tools/publish.sh
git add game && git commit -m '...' && git pull --rebase && git push origin HEAD:main
curl -s https://lilsynn.com/game/index.html | md5sum ; md5sum game/index.html   # must match = live (same for game/dev/index.html)
```
No migrations seeds, no unit tests, no production build step.

## 5. Architecture & file map
Entry: `game/dev/index.html` loads vendored Babylon/Supabase, `css/game.css`, `css/online.css`, then `js/main.js` (ES module). `main.js` → `gfx.createEngine/setupScene/setupShadows/setupPost/createSky/applyQuality` → title screen (`ui.js`) → area flow (`meadow.js` Level 0 → `story.js` portal → `realm1.js`). `game.js` holds state + systems; `player.js` drives LIL SYNN and camera reading `input.js`; `actors.js` loads character GLBs; `entities.js` spawns NPCs/enemies/pickups; `save.js` persists to localStorage; `online.js` syncs account/save/wallet to Supabase; `online-ui.js` hooks store/account screens into menus at runtime; `audio.js` streams music.

Module one-liners: actors (models, anim blending, secondary motion) · audio (Drive music, synth SFX) · entities (pickups, enemies, NPCs, combat FX) · game (state, combat, cards, codes, saving, `attachWeapon()`) · gfx (engine, `PRESETS`, post-FX, sky, procedural textures/materials) · icons (SVG sprite, `icon(name)`) · input (keyboard/mouse, Xbox, PS, touch → shared `Input`) · main (bootstrap, loading, title, area flow) · meadow (house + Enchanted Meadow) · online (Supabase auth, cloud save, SYN wallet, store data) · online-ui (account + store UI) · player (controller + camera) · realm1 (Whispering Woods L1/L2, Shadow Man test) · save (localStorage keys `rth3_save_v1`, `rth3_settings_v1`, `rth3_binds_v1`, `rth3_hud_v1`, `rth3_codes_v1`) · story (companions, cutscenes, prologue, lessons, portal) · ui (menus, HUD, dialogue, settings, rebinding, touch HUD editor) · world (terrain, colliders, props, particles).

game4 files (excluding vendor/, assets/, pipeline scripts):
```
./BUILD_NOTES.md
./HANDOFF.md
./README.md
./WORKLIST.md
./css/game.css
./index.html
./js/actors.js
./js/audio.js
./js/entities.js
./js/game.js
./js/gfx.js
./js/icons.js
./js/input.js
./js/main.js
./js/meadow.js
./js/online-ui.js
./js/online.js
./js/player.js
./js/realm1.js
./js/save.js
./js/story.js
./js/ui.js
./js/world.js
./supabase/.gitignore
./supabase/functions/syn-checkout/index.ts
./supabase/migrations/20261203190000_rth_accounts_wallet.sql
./tracklist.json
```
Assets:
```
assets
assets/fonts
assets/fonts/Orbitron-500.woff2
assets/fonts/Orbitron-700.woff2
assets/fonts/Orbitron-900.woff2
assets/fonts/Rajdhani-500.woff2
assets/fonts/Rajdhani-600.woff2
assets/fonts/Rajdhani-700.woff2
assets/fonts/fonts.css
assets/models
assets/models/low
assets/models/low/CAT.glb
assets/models/low/GIRL.glb
assets/models/low/LIL_SYNN.glb
assets/models/low/SHADOW_MAN.glb
assets/models/low/THE_KEEPER.glb
assets/models/next
assets/models/next/GIRL.glb
assets/models/next/LIL_SYNN.glb
assets/models/next/LIL_SYNN_LOD1.glb
assets/models/next/README_characters.md
assets/models/runtime
assets/models/runtime/CAT.glb
assets/models/runtime/DRAGON.glb
assets/models/runtime/GIRL.glb
assets/models/runtime/LIL_SYNN.glb
assets/models/runtime/SHADOW_MAN.glb
assets/models/runtime/THE_KEEPER.glb
assets/models/runtime/THE_SHARDWRIGHT.glb
assets/models/runtime/WHALE.glb
assets/store
assets/store/bh_acc_crown_chain.webp
assets/store/bh_acc_star_earring.webp
assets/store/bh_boost_double_hearts.webp
assets/store/bh_boost_guardian_elixir.webp
assets/store/bh_boost_revive_token.webp
assets/store/bh_boost_skeleton_key.webp
assets/store/bh_cloth_chrome_bomber.webp
assets/store/bh_cloth_galaxy_hoodie.webp
assets/store/bh_cloth_neon_boots.webp
assets/store/bh_mount_neon_board.webp
assets/store/bh_mount_pink_wolf.webp
assets/store/bh_mount_star_stag.webp
assets/store/bh_outfit_midnight_prince.webp
assets/store/bh_outfit_synthwave.webp
assets/store/bh_shades_heart_frames.webp
assets/store/bh_shades_nebula_gold.webp
assets/store/bh_shades_neon_visor.webp
assets/store/bh_wpn_heartsteal_blade.webp
assets/store/bh_wpn_supernova_bow.webp
assets/store/bh_wpn_thunder_mic.webp
assets/store/pack_chest.webp
assets/store/pack_heap.webp
assets/store/pack_hoard.webp
assets/store/pack_pouch.webp
assets/store/pack_stacks.webp
assets/store/syn_coin.webp
```
Exported docs: `docs/road-to-her/project-notes.md` (owner rules and history from Hark memory).

Exported functions (signatures, file:line):
```
js/actors.js:5:export const MODEL_SPECS = {
js/actors.js:13:export class Actor {
js/actors.js:83:export async function loadActor(name) {
js/actors.js:91:export async function preload(names, onProgress) {
js/audio.js:4:export const Audio = {
js/entities.js:9:export const FX = {
js/entities.js:46:export class Pickups {
js/entities.js:80:export function makeChest(pos, yaw = 0) {
js/entities.js:93:export function makeHooded(name, robe = '#3b2a4a', opts = {}) {
js/entities.js:107:export function makeDuck() {
js/entities.js:115:export function makeKitten(color = '#2a2230') {
js/entities.js:123:export function makePinkCello() {
js/entities.js:135:export function makeWeaponMesh(kind) {
js/entities.js:156:export class Enemy {
js/game.js:13:export const CODES = {
js/game.js:29:export class Game {
js/gfx.js:8:export const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
js/gfx.js:17:export const PRESETS = {
js/gfx.js:24:export const terrSubdiv = (full) => Math.max(48, Math.round(full * G.P.terr));
js/gfx.js:25:export function resolvePreset() {
js/gfx.js:35:export const G = { engine: null, scene: null, pipeline: null, glow: null, shadow: null, sun: null, hemi: null, preset: 'HIGH', P: PRESETS.HIGH, sky: null, probe: null, time: 0, casters: new Set(), blobs: [] };
js/gfx.js:37:export function createEngine(canvas) {
js/gfx.js:62:export function applyQuality(scene) {
js/gfx.js:86:export function fogFloor(scene = G.scene) { if (!scene) return; if (G.worldFog == null) G.worldFog = scene.fogDensity; scene.fogDensity = Math.max(G.worldFog, 1.6 / G.P.far); }
js/gfx.js:87:export function setWorldFog(d) { G.worldFog = d; fogFloor(); }
js/gfx.js:91:export function dynamicResolution(dt) {
js/gfx.js:112:export function autoBenchmark(onDone) {
js/gfx.js:129:export function setupScene(engine) {
js/gfx.js:148:export function setupShadows(scene) {
js/gfx.js:160:export function updateShadowFrustum(center) {
js/gfx.js:168:export function addShadowCaster(m, children = true, character = false) {
js/gfx.js:174:export const addCharacterCaster = (m) => addShadowCaster(m, true, true);
js/gfx.js:176:export function blobShadow(parent, radius = 0.45, isStatic = false) {
js/gfx.js:185:export function setupPost(scene, camera) {
js/gfx.js:221:export function freezeStaticMaterials(scene = G.scene) {
js/gfx.js:226:export function grade(opts) {
js/gfx.js:252:export function createSky(scene) {
js/gfx.js:263:export function setSky(o) {
js/gfx.js:269:export function createEnvProbe(scene) {
js/gfx.js:275:export function refreshEnv() { if (G.probe) G.probe.cubeTexture.resetRefreshCounter(); }
js/gfx.js:281:export function fbm2(x, y, s = 0, oct = 4) { let v = 0, a = 0.5; for (let i = 0; i < oct; i++) { v += a * vnoise(x, y, s + i * 13); x *= 2.02; y *= 2.02; a *= 0.5; } return v; }
js/gfx.js:301:export const Tex = {
js/gfx.js:323:export function pbr(name, o = {}) {
js/gfx.js:342:export function glowMat(name, hex, intensity = 1.5, alpha = 1) {
js/gfx.js:347:export function spriteMat(name, tex, hex, intensity = 1.5, additive = true) {
js/gfx.js:369:export function grassMaterial(scene) {
js/gfx.js:378:export function scopeLight(l, actorMeshes = G.actorMeshes || []) {
js/gfx.js:385:export function scopeAllLights() { for (const l of G.scene.lights) if (l instanceof B.PointLight && !l.metadata?.global) scopeLight(l); }
js/gfx.js:386:export function autoScopeNewLights(scene) { scene.onNewLightAddedObservable.add(l => { setTimeout(() => { if (!l.isDisposed()) scopeLight(l); }, 0); }); }
js/icons.js:67:export const ICON_NAMES = Object.keys(P);
js/icons.js:68:export const icon = (n, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
js/icons.js:70:export const CARD_ICON = { strike: 'sword', shockwave: 'shock', potion: 'potion', sonic: 'sonic', healnote: 'healnote', speed: 'speed', bassdrop: 'bass', cello: 'cello' };
js/icons.js:71:export const WEAPON_ICON = { mic: 'mic', blade: 'blade', wand: 'wand', hammer: 'hammer' };
js/icons.js:72:export function verbIcon(v) { v = String(v || '').toLowerCase();
js/input.js:6:export const ACTIONS = [
js/input.js:11:export const ACTION_LABEL = {
js/input.js:19:export const DEFAULT_KEYS = {
js/input.js:29:export const DEFAULT_PAD = {
js/input.js:33:export const PAD_LABEL = { wheel: 'Skill wheel (hold)', ...ACTION_LABEL };
js/input.js:50:export const Input = {
js/main.js:91:export function perfStats(scene = perf.scene) {
js/meadow.js:7:export const P = {
js/meadow.js:25:export function meadowHeight(x, z) {
js/meadow.js:41:export async function buildMeadow(opts = {}) {
js/online-ui.js:112:export function toast(msg, kind = '') {
js/online-ui.js:129:export function openStore(tab, from) {
js/online-ui.js:356:export function openAccount(opts = {}) {
js/online.js:10:export const CFG = {
js/online.js:27:export const PACKS = TIERS.map(([usd, bonus, syn]) => {
js/online.js:32:export const TERMS = 'All sales are final. There are no refunds on SYN purchases or on items bought with SYN, except where the law requires otherwise. SYN and in-game items are a limited, non-transferable license to use them inside the game; they have no cash value, can\u2019t be exchanged for money, and can\u2019t be sold or moved to another account. Under 18: a parent or guardian\u2019s permission is needed. Purchase didn\u2019t arrive? Email contact@lilsynn.com with your account email and receipt.';
js/online.js:42:export const errText = e => ERR[e] || ERR[String(e || '').replace(/\.$/, '')] || (typeof e === 'string' && e.length < 120 ? e : 'Something went wrong. Nothing was charged.');
js/online.js:46:export const Net = {
js/online.js:59:export function initNet() {
js/online.js:79:export async function signIn(email, password) { const { error } = await Net.sb.auth.signInWithPassword({ email, password }); return error ? errText(error.message) : null; }
js/online.js:80:export async function signUp(email, password) {
js/online.js:86:export async function magicLink(email) { const { error } = await Net.sb.auth.signInWithOtp({ email, options: { emailRedirectTo: here(), shouldCreateUser: true } }); return error ? errText(error.message) : null; }
js/online.js:87:export async function resetPassword(email) { const { error } = await Net.sb.auth.resetPasswordForEmail(email, { redirectTo: here() }); return error ? errText(error.message) : null; }
js/online.js:88:export async function setNewPassword(pw) { const { error } = await Net.sb.auth.updateUser({ password: pw }); return error ? errText(error.message) : null; }
js/online.js:89:export async function google() { const { error } = await Net.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here() } }); return error ? errText(error.message) : null; }
js/online.js:90:export async function signOut() {
js/online.js:118:export async function refreshWallet() {
js/online.js:167:export async function loadCatalog() {
js/online.js:175:export async function buyItem(id) {
js/online.js:181:export async function equipItem(id, on) {
js/online.js:186:export async function useItem(id) {
js/online.js:191:export async function unequipAll() {
js/online.js:196:export async function startCheckout(packId) {
js/online.js:208:export async function awaitPurchase(sessionId, onTick) {
js/online.js:234:export function pushSoon() {
js/online.js:239:export async function pushNow(quiet) {
js/online.js:274:export async function syncNow() { await refreshWallet(); await pushNow(); }
js/player.js:12:export class Player {
js/player.js:117:export class CameraRig {
js/realm1.js:14:export const R1 = { start: V3(0, 0, 0), fork: V3(0, 0, 38), rest: V3(0, 0, 78), merchant: V3(5, 0, 74), checkpoint: V3(-3, 0, 77), shrine: V3(-5, 0, 77), obelisk: V3(-22, 0, 86), pocketChest: V3(-25, 0, 90), arena: V3(0, 0, 128), level2Start: V3(0, 0, 145), grove: V3(0, 0, 198), keeper: V3(-4, 0, 6) };
js/realm1.js:16:export function r1Height(x, z) {
js/realm1.js:26:export async function buildRealm1(game) {
js/realm1.js:97:export function setupRealm1Entities(game, story) {
js/realm1.js:130:export class ShadowBoss {
js/save.js:10:export const DEFAULT_SETTINGS = {
js/save.js:27:export const Store = {
js/save.js:41:export function newGameState() {
js/story.js:15:export class Companion {
js/story.js:63:export class Cutscene {
js/story.js:91:export class Story {
js/ui.js:10:export const CARDS = {
js/ui.js:20:export const WEAPONS = {
js/ui.js:31:export const HUD_VERSION = 3;   // bump to reset every saved HUD-editor layout to the new default once
js/ui.js:33:export function touchDefaults(W, H, ins = { t: 0, r: 0, b: 0, l: 0 }, bs = 1) {
js/ui.js:69:export const UI = {
js/world.js:7:export class World {
js/world.js:207:export function heartMesh(name, broken = true) {
js/world.js:221:export function makeLantern(color = '#ffb347') {
```

## 6. Data models, schemas & API contracts
Full migration `game/dev/supabase/migrations/` (verbatim):
```sql
-- ROAD TO HER (/game/dev/): accounts, cloud save and the one SYN wallet (README §8.1, §8.4, §12.5).
-- Builds on the shared store schema already live on project hmhyfzwxvghagmkqlquh (supabase/migrations/20261202130000_shop.sql:
-- shop_items, wallets, inventory, purchases, syn_ledger, buy_item, credit_purchase, shop_equip). One wallet per account
-- for every LIL SYNN game and for lilsynn.com/game/shop. Idempotent: safe to run again.
--
-- Rules
--  * Clients can only READ their own wallet / inventory / purchases / ledger rows (RLS + grants from the shop migration).
--  * Every SYN change happens in a SECURITY DEFINER function below; nothing on the client sets a balance.
--  * Real-money SYN only arrives through stripe-webhook -> credit_purchase (service role).
--  * SYN earned in play is credited by rth_earn with a hard server cap (per call and per 24 h), because a browser game
--    can't prove what happened in play. Merchant spending (rth_spend) can only lower the player's own balance.
--  * Store items are bought with rth_buy (price read from shop_items on the server, one transaction).

-- ---------- cloud saves: game 'roadtoher' is already allowed by saves_game_check; own rows only ----------
alter table public.saves enable row level security;
grant select, insert, update, delete on public.saves to authenticated;
revoke all on public.saves from anon;
-- keep a save from growing without bound (a full save is a few KB)
alter table public.saves drop constraint if exists saves_data_size;
alter table public.saves add constraint saves_data_size check (pg_column_size(data) < 262144);

-- ---------- helpers ----------
create or replace function public.rth_balance(p_user uuid) returns bigint
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select syn from wallets where user_id = p_user), 0)
$$;
revoke all on function public.rth_balance(uuid) from public, anon, authenticated;

-- ---------- wallet snapshot: balance + owned items (creates the wallet row on first call) ----------
create or replace function public.rth_wallet() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  insert into wallets (user_id, syn) values (v_uid, 0) on conflict (user_id) do nothing;
  return jsonb_build_object('ok', true, 'syn', rth_balance(v_uid),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', item_id, 'qty', qty, 'equipped', equipped))
                       from inventory where user_id = v_uid and qty > 0), '[]'::jsonb));
end $$;

-- ---------- SYN earned in play (capped) ----------
-- Caps: one call grants at most 100 SYN; at most 1,500 SYN per rolling 24 h per account from play.
-- (Phase 1 play pays 1-10 SYN at a time; the store's cheapest item is 1,500 SYN, so the cap never blocks honest play
--  but stops a tampered client from minting store money.)
create or replace function public.rth_earn(p_amount integer, p_source text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_used bigint; v_grant bigint; v_bal bigint;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  if p_amount is null or p_amount < 1 then return jsonb_build_object('ok', false, 'error', 'bad_amount'); end if;
  if p_source is null or p_source !~ '^[a-z_]{2,24}$' then p_source := 'play'; end if;
  perform pg_advisory_xact_lock(hashtext('rth_earn:' || v_uid::text));
  select coalesce(sum(delta), 0) into v_used from syn_ledger
    where user_id = v_uid and reason like 'earn:%' and created_at > now() - interval '24 hours';
  v_grant := greatest(0, least(p_amount, 100, 1500 - v_used));
  if v_grant > 0 then
    insert into wallets (user_id, syn) values (v_uid, v_grant)
      on conflict (user_id) do update set syn = wallets.syn + excluded.syn, updated_at = now();
    insert into syn_ledger (user_id, delta, reason, game) values (v_uid, v_grant, 'earn:' || p_source, 'roadtoher');
  end if;
  v_bal := rth_balance(v_uid);
  return jsonb_build_object('ok', true, 'granted', v_grant, 'capped', v_grant < p_amount, 'syn', v_bal);
end $$;

-- ---------- SYN spent at the Merchant (can only lower your own balance) ----------
create or replace function public.rth_spend(p_amount integer, p_reason text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_bal bigint;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  if p_amount is null or p_amount < 1 or p_amount > 100000 then return jsonb_build_object('ok', false, 'error', 'bad_amount'); end if;
  if p_reason is null or p_reason !~ '^[a-z0-9_:]{2,40}$' then p_reason := 'merchant'; end if;
  update wallets set syn = syn - p_amount, updated_at = now() where user_id = v_uid and syn >= p_amount returning syn into v_bal;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_enough_syn', 'syn', rth_balance(v_uid)); end if;
  insert into syn_ledger (user_id, delta, reason, game) values (v_uid, -p_amount, 'spend:' || p_reason, 'roadtoher');
  return jsonb_build_object('ok', true, 'syn', v_bal);
end $$;

-- ---------- guest SYN carried into the account on first sign-in (once per account, max 500) ----------
create or replace function public.rth_merge_guest(p_amount integer) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_grant bigint;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  perform pg_advisory_xact_lock(hashtext('rth_merge:' || v_uid::text));
  if exists (select 1 from syn_ledger where user_id = v_uid and reason = 'guest_merge') then
    return jsonb_build_object('ok', true, 'granted', 0, 'already', true, 'syn', rth_balance(v_uid));
  end if;
  v_grant := greatest(0, least(coalesce(p_amount, 0), 500));
  insert into wallets (user_id, syn) values (v_uid, v_grant)
    on conflict (user_id) do update set syn = wallets.syn + excluded.syn, updated_at = now();
  insert into syn_ledger (user_id, delta, reason, game) values (v_uid, v_grant, 'guest_merge', 'roadtoher');
  return jsonb_build_object('ok', true, 'granted', v_grant, 'syn', rth_balance(v_uid));
end $$;

-- ---------- buy a store item with SYN (price from shop_items, one transaction; wraps the shared buy_item) ----------
create or replace function public.rth_buy(p_item text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  if p_item is null or p_item !~ '^[a-z0-9_]{2,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_item'); end if;
  return buy_item(v_uid, p_item);
end $$;

-- ---------- use one consumable boost (Guardian Elixir, Double Hearts, Revive Token, Skeleton Key) ----------
create or replace function public.rth_use_item(p_item text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_qty integer;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  update inventory i set qty = i.qty - 1 from shop_items s
    where s.id = i.item_id and s.consumable and i.user_id = v_uid and i.item_id = p_item and i.qty > 0
    returning i.qty into v_qty;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_owned'); end if;
  insert into syn_ledger (user_id, delta, reason, game) values (v_uid, 0, 'use:' || p_item, 'roadtoher');
  return jsonb_build_object('ok', true, 'item', p_item, 'qty', v_qty);
end $$;

-- ---------- grants: signed-in players only ----------
revoke all on function public.rth_wallet() from public, anon;
revoke all on function public.rth_earn(integer, text) from public, anon;
revoke all on function public.rth_spend(integer, text) from public, anon;
revoke all on function public.rth_merge_guest(integer) from public, anon;
revoke all on function public.rth_buy(text) from public, anon;
revoke all on function public.rth_use_item(text) from public, anon;
grant execute on function public.rth_wallet() to authenticated;
grant execute on function public.rth_earn(integer, text) to authenticated;
grant execute on function public.rth_spend(integer, text) to authenticated;
grant execute on function public.rth_merge_guest(integer) to authenticated;
grant execute on function public.rth_buy(text) to authenticated;
grant execute on function public.rth_use_item(text) to authenticated;

```
Client calls into Supabase from `game/dev/js/online.js`:
```
60:  if (!window.supabase || !window.supabase.createClient) { console.warn('[rth] supabase-js missing; online features off'); setSync('offline', 'Online features unavailable'); return; }
61:  Net.sb = window.supabase.createClient(CFG.url, CFG.key, {
120:  const r = await rpc('rth_wallet');
139:  const r = await rpc('rth_merge_guest', { p_amount: Math.floor(src.syn) });
156:  const r = d > 0 ? await rpc('rth_earn', { p_amount: Math.min(d, 100), p_source: 'play' }) : await rpc('rth_spend', { p_amount: -d, p_reason: 'merchant' });
170:    const { data, error } = await Net.sb.from('shop_items').select('*').eq('game', CFG.catalogGame).eq('active', true).order('featured', { ascending: false });
177:  const r = await rpc('rth_buy', { p_item: id });
182:  const r = await rpc('shop_equip', { p_item: id, p_on: !!on });
187:  const r = await rpc('rth_use_item', { p_item: id });
193:  for (const id of ids) await rpc('shop_equip', { p_item: id, p_on: false });
211:      const { data } = await Net.sb.from('purchases').select('syn,status,pack_id').eq('stripe_session_id', sessionId).maybeSingle();
225:  const { data, error } = await Net.sb.from('saves').select('data,updated_at').eq('user_id', Net.user.id).eq('game', CFG.saveGame).maybeSingle();
230:  const { error } = await Net.sb.from('saves').upsert({ user_id: Net.user.id, game: CFG.saveGame, version: data.v || 1, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id,game' });
```
Edge function `syn-checkout` (verbatim, defines request/response):
```ts
// ROAD TO HER · SYN packs through Stripe Checkout (README §8.4). Deployed to Supabase project hmhyfzwxvghagmkqlquh as
// `syn-checkout` with "Verify JWT" ON.
//
// POST { pack_id: 'syn_5' … 'syn_700', return_url } with the player's Supabase access token (Authorization: Bearer <jwt>)
//   -> 200 { url, id } : redirect the browser to url (Stripe-hosted Checkout)
//   -> 400 { error: bad_pack | bad_return } · 401 { error: not_signed_in } · 403 { error: live_disabled } · 502 { error: stripe }
//
// The price and the SYN amount come ONLY from the PACKS table below (never from the client). The Supabase user id
// goes on the session as client_reference_id; metadata { pack_id, syn, game } rides along. The existing
// `stripe-webhook` function (README game/classic 7.10, same project) verifies Stripe's signature and calls
// public.credit_purchase, which credits the wallet once per Checkout Session id (idempotent).
//
// Secrets (Edge Function secrets only, never in the repo or the client):
//   STRIPE_SECRET_KEY   Stripe key. TEST key (sk_test_ / rk_test_) for now.
//   RTH_ALLOW_LIVE      must be "1" before a live key (sk_live_ / rk_live_) is accepted. Not set = live refused.
//   RTH_DEAL_ENDS       optional ISO date-time; after it the $100 launch deal reverts to 60,000 SYN.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
// [usd, bonus %, SYN] — README §8.4 "SYN packs". Regular rate 500 SYN per $1 plus a growing bonus.
const TIERS: [number, number, number][] = [[5, 0, 2500], [10, 2, 5100], [20, 5, 10500], [30, 8, 16000], [50, 12, 28000], [60, 15, 34500], [100, 20, 60000], [150, 24, 93000], [200, 27, 127000], [250, 30, 162500], [300, 33, 199500], [325, 35, 219500], [400, 38, 276000], [450, 42, 319500], [500, 45, 362500], [700, 50, 525000]];
const DEAL = { pack: 'syn_100', syn: 100000 };
const ALLOWED_RETURN = [/^https:\/\/(www\.)?lilsynn\.com\//, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//];

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

function packFor(id: string) {
  const t = TIERS.find(([usd]) => 'syn_' + usd === id); if (!t) return null;
  const ends = Deno.env.get('RTH_DEAL_ENDS'); const dealOn = !ends || Date.now() < Date.parse(ends);
  const syn = id === DEAL.pack && dealOn ? DEAL.syn : t[2];
  return { id, usd: t[0], bonus: t[1], syn, deal: id === DEAL.pack && dealOn };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });
  const key = Deno.env.get('STRIPE_SECRET_KEY') ?? '';
  if (!key) return json({ error: 'not_configured' }, 503);
  if (/_live_/.test(key) && Deno.env.get('RTH_ALLOW_LIVE') !== '1') return json({ error: 'live_disabled' }, 403);

  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user }, error } = await admin.auth.getUser(jwt);
  if (error || !user) return json({ error: 'not_signed_in' }, 401);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* empty */ }
  const pack = packFor(String(body.pack_id ?? ''));
  if (!pack) return json({ error: 'bad_pack' }, 400);
  const ret = String(body.return_url ?? 'https://lilsynn.com/game/');
  if (!ALLOWED_RETURN.some((r) => r.test(ret)) || ret.length > 300) return json({ error: 'bad_return' }, 400);
  const base = ret.split('#')[0].split('?')[0];

  const f = new URLSearchParams();
  f.set('mode', 'payment');
  f.set('client_reference_id', user.id);
  if (user.email) f.set('customer_email', user.email);
  f.set('line_items[0][quantity]', '1');
  f.set('line_items[0][price_data][currency]', 'usd');
  f.set('line_items[0][price_data][unit_amount]', String(pack.usd * 100));
  f.set('line_items[0][price_data][product_data][name]', `${pack.syn.toLocaleString('en-US')} SYN`);
  f.set('line_items[0][price_data][product_data][description]', pack.deal ? 'LIL SYNN: ROAD TO HER · Launch deal (regular 60,000 SYN)' : `LIL SYNN: ROAD TO HER · SYN pack${pack.bonus ? ` · +${pack.bonus}% bonus` : ''}`);
  for (const [k, v] of Object.entries({ pack_id: pack.id, syn: String(pack.syn), game: 'roadtoher' })) {
    f.set(`metadata[${k}]`, v); f.set(`payment_intent_data[metadata][${k}]`, v);
  }
  f.set('success_url', `${base}?paid=1&session_id={CHECKOUT_SESSION_ID}`);
  f.set('cancel_url', `${base}?paid=0`);

  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' }, body: f,
  });
  const s = await r.json();
  if (!r.ok) { console.error('stripe', s?.error?.message); return json({ error: 'stripe' }, 502); }
  return json({ url: s.url, id: s.id, livemode: s.livemode });
});

```
Not in repo: functions `stripe-webhook` and `shop-buy` exist on the Supabase project but their source was never committed; download with `npx supabase functions download stripe-webhook --project-ref hmhyfzwxvghagmkqlquh` (same for `shop-buy`) and commit under `game/dev/supabase/functions/`.

## 7. Current implementation status
- **Done & verified:** Phase 1 content (prologue, Level 0 house + meadow, training, portal, Realm 1 L1 and L2); shadow-caster crash fix; quality presets; frame governor; click-to-move; centered menus; touch HUD + design system; Supabase schema + `syn-checkout`; all 17 modules pass `node --check`.
- **Partial:** new models in `game/dev/assets/models/next/` (LIL_SYNN.glb passes quality gate, GIRL.glb 60k with arms-down clips; both NOT wired); store UI (`online-ui.js`) not wired end to end; character pipeline.
- **Broken / unsolved:** **LAG** on the owner's PC (integrated AMD Radeon, Firefox, HW accel on) on every preset including LOW. No fix exists yet. 2026-12-04: diagnostic tools landed (F3 CPU split, F4 render-scale test), weight-0 animation groups pause (minor CPU win), and LOW baseline counts were measured: Meadow 124 draws / 115k tris, Realm 1 107 draws / 88k tris (see game/dev/HANDOFF.md "Lag baseline"). Waiting on owner F3/F4 readings. Girl shows arms-out pose in game (old model). Menu buttons look bad (owner: "the menu buttons suck"). Music silent. Music pill overlaps icons below ~900 px width.
- **Unverified:** 1366×768, touch 844×390, icon-row width sweep, click-marker fix, settings-wrap CSS, Firefox end to end.
- **Mocked/stubbed:** payments are Stripe test mode only.

## 8. Key decisions & rejected approaches
- Babylon.js only (three.js rejected by owner). Unity 6 discussed for future native/console, not adopted.
- No build step / no bundler; vendored libs so the game is self-contained on Vercel.
- Music never in the repo (nightly sync-music workflow was removed Dec 3 for that reason). Ending track "Rescue You (Acoustic)"; random order; opening track TBD by owner.
- One wallet per account (README §8.1); store README §8.4; saves README §12.5.
- `online-ui.js` hooks the running game at runtime rather than editing `game.js`/`ui.js` (avoids conflicts).
- Settings auto-preset: first launch LOW, benchmark may upgrade, software GL forces LOW (`gfx.resolvePreset`).
- Rejected: Girl 275k retopo (holes, faceted hair); `glb/LIL_SYNN_game.glb` (broken export, never use); copying game3 over game4 (forbidden); fps numbers from the sandbox software renderer (not real); Mixamo (needs owner Adobe ID, not available).
- Never claim "fixed" without screenshots you critiqued and measured numbers; never claim "live" until md5 matches.

## 9. External state, sessions & integrations
- **GitHub:** repo above; commits as `LILSYNNOFFICIAL <255895656+LILSYNNOFFICIAL@users.noreply.github.com>`. No GitHub Actions for the game (sync-music workflow removed). A deploy token used by the previous AI must be revoked by the owner (GitHub → Settings → Developer settings → tokens).
- **Vercel:** auto-deploy from `main`; no manual steps pending.
- **Supabase** lilsynn-games: migration applied; `syn-checkout`, `stripe-webhook`, `shop-buy` functions deployed; secrets listed in §3. Webhook: expected at `https://hmhyfzwxvghagmkqlquh.supabase.co/functions/v1/stripe-webhook` (standard Supabase path; NOT verified in the Stripe dashboard, check it). Original 8 source GLBs (unrigged) are in the owner's Google Drive: GAME > FINAL_GLBs.
- **Stripe:** test mode only; live needs owner approval.
- **Google Drive:** music folder above; needs a Drive API key (owner Google sign-in).
- **Hark-side (previous AI only, not visible to you):** a watchdog scheduled task (expires 2026-12-05 11:00 AM PT) and a non-game Spotify-pitch reminder; nothing for you to maintain.
- **Not game-related, ignore:** the owner's music release work (Shadows, Craig Scribner).

## 10. Known bugs, gotchas & edge cases
- Lag on integrated AMD GPU in Firefox (Windows Firefox uses ANGLE/D3D11: draw calls and shader compiles cost more; fill rate is the bottleneck on iGPUs). Even LOW lags, so suspects are terrain triangle counts (`terrSubdiv`), unmerged props, character meshes, per-frame JS in `actors.js`/`entities.js`, PBR + env probe (`createEnvProbe`/`refreshEnv`), a second render loop. HIGH sets msaa 1 on Firefox already.
- A saved preset in localStorage overrides AUTO; clear `rth3_settings_v1` when testing.
- `attachWeapon()` in `js/game.js` looks for bone `handR`; new rigs use `mixamorig:RightHand` → mic floats at hip unless remapped.
- Asset paths must resolve from the site root (fix e3dd430).
- Firefox cache: hard-refresh (Ctrl+Shift+R) before judging a deploy.
- Music pill overlaps HUD icons below ~900 px wide.

## 11. Step-by-step execution plan
1. **Lag** — Files: `js/gfx.js` (`PRESETS.LOW`, `applyQuality`, `setupPost`, `setupShadows`, `createEnvProbe`), `js/main.js` (render loop), `js/meadow.js`/`js/realm1.js`/`js/world.js` (terrain, props, grass), `js/actors.js`, `js/entities.js`. Steps: confirm F3 shows AMD renderer; profile with Firefox Performance tab; enforce LOW ≤150k tris, ≤80 draw calls, 1024 textures, no grass/post/reflections, no per-frame allocations, `freezeActiveMeshes`/merge static props, hardware scaling ≥1.25 on LOW. Verify: before/after F3 numbers recorded in README; owner confirms smooth.
2. **Menu buttons redesign** — `css/game.css`, `js/ui.js`, `css/online.css`, `js/online-ui.js`, `js/icons.js`. Verify: before/after screenshots of every menu at 1920×1080 and 800×360, critiqued, shown to owner.
3. **Girl arms** — load `assets/models/next/GIRL.glb` in `js/actors.js`; use its Idle/Walk/Run/Attack. Verify: screenshots, arms down.
4. **LIL SYNN model** — load `assets/models/next/LIL_SYNN.glb` (LOD1 on LOW); remap `handR`→`mixamorig:RightHand` in `attachWeapon()`; retune offsets. Verify: mic in hand in screenshots.
5. **UI verification sweep** — resolutions listed in §7; fix music pill overlap.
6. **Store** — download missing functions, wire `online-ui.js` purchase flow, test with 4242 card.
7. **Music** — once owner provides Drive API key.
8. **Docs** — update this file, `game/dev/HANDOFF.md`, `game/dev/WORKLIST.md`, `game/dev/README.md` status with every commit. Publish dev → `/game/` with `bash game/dev/tools/publish.sh` (owner-approved workflow).

## Owner's rules (explicit, from memory)
Work in `game/dev/` only, publish with `game/dev/tools/publish.sh`; never touch the website root (exception: this HANDOFF.md and `docs/road-to-her/`, which the owner requested). Push to `main` only, no new branches, no force-push. Babylon.js only. No music or secrets in the repo. Stripe test mode only. 3D single-player, not a platformer, no multiplayer, PS + Xbox controllers. Quality bar: "a work of art"; review visuals critically before showing him. Test in Firefox on his integrated AMD Radeon GPU (4 GB dedicated, DX12 FL 12.1, driver 31.0.21927.4000). He is direct and does not want to re-explain anything: read everything first. Pending owner decisions: Drive API key, Mixamo/Adobe ID, Stripe live, opening track, $100 deal end date, final deploy into `/game/`, CPU model.

## 12. First-prompt onboarding instructions for the next agent
> Read HANDOFF.md and inspect the referenced config/schema files in the repo completely. Before writing any code or making changes, summarize your understanding of the current architecture and state, list any assumptions, and ask 3 clarifying questions about edge cases.


## Update 2026-12-04 5 PM PT
Characters now load the 60k runtime models on every preset (the 14k low copies broke UVs: gold Girl, black Shadow Man). Realm 1 is daytime (owner: daytime almost always). Touch HUD is joystick + melee + jump + dash with the 8-slot attack bar along the bottom (desktop same bar, no joystick). Music relay edge function `drive-audio` added (deploy + tracklist switch pending). Next: sign-in/cloud save wiring, Grand Fantasia bar depth, attack sleeve re-skin. Details: game/dev/WORKLIST.md and game/dev/HANDOFF.md.


## Status 2026-12-04 5:25 PM PT (commit after 7d15d26)
- Real CC0 photo textures (ambientCG; game/dev/assets/textures, CREDITS.md): terrain grass detail, dirt, planks, bark, stone replace the 256 px procedural noise. LOW now draws 2500 grass blades + 400 flowers (was 0/160).
- Meadow footbridge: walkable deck now blends into both banks (old deck started 0.6 m above the bank, over the 0.5 m step, so the player walked under it). Sandbox walk test: feet rise 0.66 -> 1.30 -> 0.24 across.
- House stairs walkable (per-tread ground heights; blocking box removed). Climb reaches 3.54 m; there is no upstairs floor yet (open: build upstairs room or cap the stairs).
- Tested in sandbox SwiftShader (render + ground probes only). Not FPS-verified on owner hardware; owner check pending.


## Status 2026-12-04 6:35 PM PT
- Credits: js/credits.js rolling credits (owner text, reworded, every name kept; "JP Gainer"; SYNOVA MEDIA game in partnership with SYNTIENT RECORDS and LIL SYNN; (c) 2026; engine Babylon.js; AI: Hark AI, ChatGPT, Codex, Gemini). Plays "Rescue You" (creditsTrackId). Title menu Credits uses it; the final level should call Audio.playEnding() (Rescue You Acoustic) then rollCredits({fromEnding:true}).
- Music: back/next buttons (back restarts if >4 s in, else previous track; history 50). Random rotation excludes trainingTrackId (TBD, owner), endingTrackId (Acoustic, last level). Training/last level lock back/next. Streams only from Drive via drive-audio (Chromium canplay verified, 309 s).
- ROSIE code (title or pause menu, anywhere): separate save slot rth3_save_rosie_v1, reloads into training as Her (player actor GIRL, story companion slot gets LIL SYNN), all unlocked, stats fresh. Normal save untouched; title "Back to my game (LIL SYNN)" returns. Verified headless: actor GIRL, level 1, main save level 4 kept. Known: lesson text still says give *her* the bow.
- Narrow desktop windows: music controls moved left of the icon row.
- 6:45 PM PT music rules (owner): title = After The Cello (Drive folder Pause, titleTrackId 1Ubi9jjK-caL2hwPTLu3QFo8gMjiSucv2, starts on first tap/key), training = I Did It Again (trainingTrackId), last level = Rescue You (Acoustic), credits = Rescue You; all else random, no immediate repeats. Pause menu silent (Audio.silence). Back/next work on every in-game song; skipping a level song drops into the random rotation. Top bar shows the track name.

- 2026-12-04 6:40 PM PT: training song and last-level song locked (no back/next) until played through once; README section 11 = music, credits, ROSIE playthrough reference.
- 2026-12-04 6:45 PM PT: README now opens with an owner requests log (17 items, each with status).

### 2026-12-04 LIL SYNN re-skin (rig fix)
- `assets/models/runtime/LIL_SYNN.glb` re-skinned: knees no longer bend backwards in Walk/Run (clips re-authored with proper knee/foot/arm/elbow motion, hip sway, bob), hands no longer weighted to the thighs (Attack sleeve stretch gone), arm/hoodie fused surface cut and capped so arm swings do not tear the flank. Same textures/material/look, same 17 bones and clip names (Idle/Walk/Run/Attack), Idle/Attack keys unchanged. 60.6k tris, 1.05 MB.
- Tools: `tools/character-pipeline/reskin_*` (see its README). GIRL still has the same knee bug and A-pose arms (next).
- Remaining: Walk/Run blend phase drift in js/actors.js (different speedRatios).

### 2026-12-04 GIRL re-skin
- `assets/models/runtime/GIRL.glb`: same knee-backwards fix (Walk/Run re-authored, gentler for the dress), arms lowered ~20 deg in Idle/Walk/Run/Attack (no more arms-out idle; Idle re-authored with breathing, Attack keeps its keys with arms adducted), face no longer weighted to the neck bone, skirt weighted root+thigh instead of feet (hem no longer whips). Same textures/look, 17 bones, same clip names. 1.42 MB.
- 2026-12-04 7:30 PM PT: README owner log rows 18-39 + "Owner design notes, 2026-12-04 evening" (kit, 4 classes proposed, cat missions, attic adoption letters, Never Known, duck/bow story).
- 2026-12-04 7:35 PM PT: songs never repeat after finishing except title and credits.

- 2026-12-04 7:30 PM PT: Firefox no-characters bug: cache-bust + diagnostics panel + context-loss reload shipped (sandbox Firefox only); root cause unconfirmed, see game/dev/WORKLIST.md.
