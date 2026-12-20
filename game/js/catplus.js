// ROAD TO HER · THE CAT, more (README 4.4 petting / grooming / hiss arrow, README 6.12 cat missions, cat tokens, the cat shop; README 196, Hark design,
// owner may change). Owner text kept: the token reward ladder (3: +1 max heart, 8: cyan dash trail, 15: +1 heart, 25: gold crown dash trail, 40: +1 heart,
// 60: Cat Dash (dashing stuns nearby wisps), 100: +1 heart, 150: nebula dash trail) and "spend cat tokens on effects (dash trails, pickup sparkles)".
// Hark design: every level has one Cat mission (rescue levels: the kitten; otherwise floating music notes or a hidden gold crown), each = 1 cat token;
// "The Cat" interact (follows the Cat) opens a small menu: Pet (a purr: +crit for 90 s, a bond point; every 10 bond points = 1 token),
// Groom (a brush: the Cat's heal is stronger for 3 minutes, 60 s cooldown) and the Cat shop (prices below, PROPOSED).
import { G, glowMat } from './gfx.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { FX } from './entities.js';
import { Status } from './status.js';
const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const TOKEN_LADDER = [[3, 'heart', '+1 max heart'], [8, 'trail:cyan', 'cyan dash trail'], [15, 'heart', '+1 max heart'], [25, 'trail:gold', 'gold crown dash trail'], [40, 'heart', '+1 max heart'], [60, 'catdash', 'Cat Dash: dashing stuns nearby wisps'], [100, 'heart', '+1 max heart'], [150, 'trail:nebula', 'nebula dash trail']];
export const TRAILS = { pink: ['Pink (default)', '#ff4fd8', 0], cyan: ['Cyan', '#29e0ff', -1], gold: ['Gold crown', '#ffd23f', -1], nebula: ['Nebula', '#b06bff', -1], rainbow: ['Rainbow', 'rainbow', 12], mint: ['Mint', '#7affc8', 5] };   // price -1 = a token reward, 0 = free
export const SPARKLES = { none: ['None', null, 0], gold: ['Gold sparkles', '#ffd23f', 6], star: ['Star sparkles', '#ffffff', 10], heart: ['Heart sparkles', '#ff7ac8', 14] };
const st = s => { const c = s.catx2 || (s.catx2 = { tokens: 0, spent: 0, rew: {}, trails: { pink: 1 }, sparkles: { none: 1 }, trail: 'pink', sparkle: 'none', bond: 0, petAt: 0, groomAt: 0, groomUntil: 0, purrUntil: 0, mis: {} }); return c; };
export const catTokens = s => st(s).tokens - st(s).spent;
export function giveToken(g, n = 1, why = '') { const c = st(g.s); c.tokens += n; UI.toast(`\u{1F43E} +${n} cat token${why ? ' · ' + why : ''} (${catTokens(g.s)})`, 2600); Audio.sfx('heart'); applyLadder(g); g.save && g.save(); }
export function applyLadder(g) { const c = st(g.s), s = g.s; for (const [need, what, label] of TOKEN_LADDER) { if (c.tokens < need || c.rew[need]) continue; c.rew[need] = 1;
    if (what === 'heart') { s.maxHearts = (s.maxHearts || 5) + 1; s.hearts = Math.min(s.maxHearts, (s.hearts || 0) + 1); } else if (what.startsWith('trail:')) { c.trails[what.slice(6)] = 1; if (c.trail === 'pink') c.trail = what.slice(6); } else if (what === 'catdash') c.catdash = 1;
    UI.toast(`\u{1F43E} ${need} cat tokens: ${label}`, 4200); UI.updateHud && UI.updateHud(); } }

// ---------- the Cat menu ----------
export function openCatMenu(g) {
  const s = g.s, c = st(s); g.paused = true; Input.uiOpen = true; const now = Date.now(); const petOk = now - c.petAt > 60000, groomOk = now - c.groomAt > 60000;
  UI.openModal(`${UI.head('The Cat', 'sparkle', `${catTokens(s)} cat tokens · bond ${c.bond % 10} / 10`)}<p style="color:#bba7e8;margin:6px 0 10px">The Cat looks up at you with huge eyes.${c.purrUntil > now ? ' (purring)' : ''}${c.groomUntil > now ? ' (freshly groomed)' : ''}</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn" id="cmPet" ${petOk ? '' : 'disabled'}>\u{1F43E} Pet${petOk ? '' : ' (wait)'}</button><button class="btn" id="cmGroom" ${groomOk ? '' : 'disabled'}>\u{1FAA5} Groom${groomOk ? '' : ' (wait)'}</button><button class="btn" id="cmShop">\u{1F6CD}\uFE0F Cat shop</button><button class="btn" id="cmLadder">Token rewards</button><button class="btn" id="cmBack">Close</button></div>`, () => close());
  const close = () => { UI.closeModal(); g.paused = false; Input.uiOpen = false; };
  document.getElementById('cmBack').onclick = close;
  document.getElementById('cmPet').onclick = () => { close(); petCat(g); }; document.getElementById('cmGroom').onclick = () => { close(); groomCat(g); };
  document.getElementById('cmShop').onclick = () => { close(); openCatShop(g); }; document.getElementById('cmLadder').onclick = () => { close(); ladderCard(g); };
}
function petCat(g) { const s = g.s, c = st(s), cat = g.story && g.story.cat; c.petAt = Date.now(); c.purrUntil = c.petAt + 90000; c.bond++; if (cat) { FX.burst(cat.pos.add(V3(0, 0.6, 0)), '#ff7ac8', 14, { up: 1.2 }); FX.floatText('\u{1F43E} purr', cat.pos.add(V3(0, 1.1, 0)), 'gold'); }
  try { Audio.sfx('heart'); } catch (e) {} UI.toast('\u{1F43E} The Cat purrs. +crit for 90 s.', 2600); if (c.bond % 10 === 0) giveToken(g, 1, 'a very good bond'); else g.save && g.save(); }
function groomCat(g) { const s = g.s, c = st(s), cat = g.story && g.story.cat; c.groomAt = Date.now(); c.groomUntil = c.groomAt + 180000; if (cat) { FX.burst(cat.pos.add(V3(0, 0.5, 0)), '#ffffff', 18, { up: 0.8 }); FX.floatText('\u2728 groomed', cat.pos.add(V3(0, 1.1, 0)), 'cyan'); }
  try { Audio.sfx('uiOk'); } catch (e) {} UI.toast('\u{1FAA5} Groomed. The Cat\u2019s healing is stronger for 3 minutes.', 2800); g.save && g.save(); }
function ladderCard(g) { const c = st(g.s); const rows = TOKEN_LADDER.map(([n, , l]) => `<div class="item"><div class="nm"><b>${c.tokens >= n ? '\u2714' : '\u2022'} ${n} tokens</b><small>${l}</small></div></div>`).join(''); g.paused = true; Input.uiOpen = true;
  UI.openModal(`${UI.head('Cat token rewards', 'sparkle', `${c.tokens} earned in total`)}${rows}<button class="btn" id="clBack">Back</button>`, () => { UI.closeModal(); g.paused = false; Input.uiOpen = false; openCatMenu(g); }); document.getElementById('clBack').onclick = () => { UI.closeModal(); g.paused = false; Input.uiOpen = false; openCatMenu(g); }; }
export function openCatShop(g) {
  const s = g.s, c = st(s); g.paused = true; Input.uiOpen = true;
  const row = (kind, id, [name, , price]) => { const own = (kind === 'trail' ? c.trails : c.sparkles)[id]; const eq = (kind === 'trail' ? c.trail : c.sparkle) === id;
    return `<div class="item"><div class="nm"><b>${kind === 'trail' ? 'Dash trail' : 'Pickup sparkles'}: ${name}</b><small>${price < 0 ? 'Earned from the token ladder' : price ? price + ' tokens' : 'Free'}</small></div><button class="btn" data-cs="${kind}:${id}" ${price < 0 && !own ? 'disabled' : ''}>${eq ? 'Equipped' : own ? 'Equip' : 'Buy ' + price}</button></div>`; };
  UI.openModal(`${UI.head('The cat shop', 'sparkle', `${catTokens(s)} cat tokens to spend`)}${Object.entries(TRAILS).map(([k, v]) => row('trail', k, v)).join('')}${Object.entries(SPARKLES).map(([k, v]) => row('sparkle', k, v)).join('')}<button class="btn" id="csBack">Close</button>`, () => close());
  const close = () => { UI.closeModal(); g.paused = false; Input.uiOpen = false; }; document.getElementById('csBack').onclick = close;
  document.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => { const [kind, id] = b.dataset.cs.split(':'); const T = kind === 'trail' ? TRAILS : SPARKLES; const own = (kind === 'trail' ? c.trails : c.sparkles); const price = T[id][2];
    if (!own[id]) { if (price < 0 || catTokens(s) < price) { UI.toast('Not enough cat tokens'); return; } c.spent += price; own[id] = 1; Audio.sfx('coin'); } if (kind === 'trail') c.trail = id; else c.sparkle = id; g.save && g.save(); close(); openCatShop(g); });
}

// ---------- the hiss arrow, trails, sparkles, Cat Dash, purr, groom (installed once per game, ticked from game.update) ----------
let _g = null, _arrow = null, _hissSeen = 0, _t = 0;
function arrowEl() { if (_arrow && document.body.contains(_arrow)) return _arrow; const d = document.createElement('div'); d.id = 'hissArrow'; d.style.cssText = 'position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:40;display:none'; d.innerHTML = '<div style="position:absolute;left:-18px;top:-90px;font:900 36px system-ui;color:#ff4f6a;text-shadow:0 0 8px #000,0 0 14px #ff4f6a">\u25B2</div><div style="position:absolute;left:-30px;top:-120px;width:60px;text-align:center;font:700 11px system-ui;color:#fff;text-shadow:0 0 4px #000">\u{1F408}\u200D\u2B1B HISS</div>'; document.body.appendChild(d); return (_arrow = d); }
export function catPlusTick(g, dt) {
  const s = g.s; if (!s || !s.flags || g.state !== 'play') return; const c = st(s), cat = g.story && g.story.cat;
  if (_g !== g) { _g = g; const dc = g.dashColor.bind(g); g.dashColor = () => { const T = TRAILS[c.trail]; if (!T || c.trail === 'pink') return dc(); if (T[1] === 'rainbow') { const h = (performance.now() / 20) % 360; return `hsl(${Math.round(h)},100%,60%)`; } return T[1]; };
    const od = g.onDash; g.onDash = function () { if (od) od.apply(this, arguments); if (c.catdash) for (const e of this.enemies) if (e.alive && (e.kind === 'wisp' || /wisp|sprite/.test(e.kind)) && B.Vector3.Distance(e.pos, this.player.pos) < 4) { e.stun = Math.max(e.stun || 0, 1.4); FX.floatText('STUN', e.pos.add(V3(0, 1.2, 0)), 'cyan'); } };
    const op = g.onPickup; g.onPickup = function (it) { if (op) op.apply(this, arguments); const sp = SPARKLES[c.sparkle]; if (sp && sp[1]) { try { FX.burst(this.player.pos.add(V3(0, 1.1, 0)), sp[1], 10, { up: 1.2 }); } catch (e) {} } }; }
  // Purr: +crit while purring (status core)
  _t -= dt; if (_t <= 0) { _t = 2; const now = Date.now(); if (c.purrUntil > now) { try { Status.apply(g.player, 'purr', { duration: 3, source: 'petted' }); } catch (e) {} }
    if (cat && !g.interactables.some(i => i.id === 'catMenu')) g.addInteract('catMenu', () => cat.pos, 'The Cat (pet, groom, shop)', () => openCatMenu(g), { verb: 'Pet', r: 2.3, enabled: () => !g.catPlay && !g.cut }); }
  // groomed: a stronger heal (the Cat's own heal tick reads s.catx; add +0.25 heart at each of his heals via the CAT_GROOM flag)
  g._catGroomed = c.groomUntil > Date.now();
  // hiss arrow: the Cat's hiss timer jumps to 6 when it hisses (story.js): point the on-screen arrow at the mob for 3 s
  if (cat && cat.hissT > 5.9 && _hissSeen < cat.hissT) { const near = g.enemies.find(e => e.alive && !e.passive && B.Vector3.Distance(e.pos, cat.pos) < 9.5); if (near) { _arrow = arrowEl(); _arrow._until = performance.now() + 3200; _arrow._target = near; } }
  _hissSeen = cat ? cat.hissT : 0;
  const a = _arrow; if (a) { if (a._until > performance.now() && a._target && a._target.alive) { const d = a._target.pos.subtract(g.player.pos); const ang = Math.atan2(d.x, d.z) - g.cam.yaw; a.style.display = 'block'; a.style.transform = `rotate(${(-ang * 180 / Math.PI).toFixed(1)}deg)`; } else a.style.display = 'none'; }
}

// ---------- cat missions (README 6.12): one per level, each = 1 cat token ----------
export function levelCatMission(g, L, w, P) {
  const s = g.s; if (!s || !L || !w || !P || L.secret || L.n < 3) return; const c = st(s), n = L.n; if (c.mis[n]) return;
  if (L.obj === 'rescue') { const k = g.interactables.find(i => i.id === 'kitten'); if (k && !k._catTok) { k._catTok = 1; const a = k.action; k.action = function () { const r = a.apply(this, arguments); setTimeout(() => { if (!c.mis[n]) { c.mis[n] = 1; giveToken(g, 1, 'kitten rescued'); } }, 400); return r; }; } return; }
  const y0 = (x, z) => w.groundAt(x, z); const notes = n % 2 === 1;
  if (notes && P.start && P.rest) { let got = 0; const nodes = [];
    for (let k = 1; k <= 5; k++) { const t = k / 6; const x = P.start.x + (P.rest.x - P.start.x) * t + (k % 2 ? 2.5 : -2.5), z = P.start.z + (P.rest.z - P.start.z) * t; const m = B.MeshBuilder.CreateSphere('catNote', { diameter: 0.42, segments: 6 }, G.scene); m.scaling.y = 1.3; m.material = glowMat('catNoteM', '#a98aff', 1.6); m.position.set(x, y0(x, z) + 1.3, z); m.parent = w.root || null; m.isPickable = false; nodes.push(m); }
    w.updaters.push(dt => { for (let i = nodes.length - 1; i >= 0; i--) { const m = nodes[i]; m.rotation.y += dt * 2; if (B.Vector3.Distance(m.position, g.player.pos.add(V3(0, 1, 0))) < 1.5) { m.dispose(); nodes.splice(i, 1); got++; Audio.sfx('pickup'); UI.toast(`\u{1F3B5} Floating note ${got} / 5`, 1400); if (got === 5 && !c.mis[n]) { c.mis[n] = 1; giveToken(g, 1, 'all five notes'); } } } });
    UI.toast('\u{1F43E} Cat mission: collect 5 floating music notes between the start and the rest stop.', 4200); }
  else if (P.pocket) { const at = P.pocket.add(V3(7, 0, 6)), y = y0(at.x, at.z); const cr = B.MeshBuilder.CreateCylinder('catCrown', { height: 0.28, diameterTop: 0.5, diameterBottom: 0.32, tessellation: 5 }, G.scene); cr.material = glowMat('catCrownM', '#ffd23f', 1.7); cr.position.set(at.x, y + 0.5, at.z); cr.parent = w.root || null; cr.isPickable = false;
    g.addInteract('catCrown', V3(at.x, y + 0.5, at.z), 'Pick up the hidden gold crown', () => { g.removeInteract('catCrown'); cr.dispose(); c.mis[n] = 1; giveToken(g, 1, 'gold crown'); }, { verb: 'Take', r: 2 });
    UI.toast('\u{1F43E} Cat mission: sniff out the hidden gold crown near the side pocket.', 4200); }
}
