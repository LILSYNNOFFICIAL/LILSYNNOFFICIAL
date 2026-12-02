// LIL SYNN: Broken Hearts — RPG layer: card hotbar, combat, mobs, gear, SYN coin, merchant shop, chests.
// Everything is procedural geometry. Lead characters are untouched: gear changes stats and effects only.
import * as THREE from 'three';
import { glowTexture, makeBrokenHeart } from './world.js?v=20261202r';

const V3 = THREE.Vector3;
export const RATE = 10; // 10 broken hearts = 1 SYN
export const WEAPONS = {
  // LIL SYNN's line
  pinkMic: { name: 'Pink Mic', icon: '🎤', dmg: 10, range: 2.3, cd: 0.42, color: 0xff2fa8, price: 0, line: 'lil', desc: 'Quick swings. Starter weapon.' },
  melodyBlade: { name: 'Melody Blade', icon: '🗡️', dmg: 14, range: 2.7, cd: 0.5, color: 0x29e0ff, price: 15, line: 'lil', desc: 'Longer reach, cleaner cuts.' },
  bassHammer: { name: 'Bass Hammer', icon: '🔨', dmg: 24, range: 2.4, cd: 0.8, color: 0x9a4dff, price: 30, line: 'lil', desc: 'Slow and heavy. Hits splash.' },
  starWand: { name: 'Star Wand', icon: '🪄', dmg: 11, range: 7.5, cd: 0.55, color: 0xffd23a, price: 25, line: 'lil', ranged: true, desc: 'Shoots a star at the nearest foe.' },
  // The Girl in the Yellow Dress (mage line): bow & arrow, magic staff, star orb. Spells are effects only; her look never changes.
  heartBow: { name: 'Heart Bow', icon: '🏹', dmg: 10, range: 8.5, cd: 0.5, color: 0xffe36a, price: 0, line: 'girl', ranged: true, desc: 'Her starter: a bow of light. Arrows fly to the nearest foe.' },
  moonStaff: { name: 'Moon Staff', icon: '🌙', dmg: 15, range: 7.5, cd: 0.62, color: 0xb08aff, price: 15, line: 'girl', ranged: true, splash: 1.8, desc: 'A staff of moonlight. Each bolt bursts in a small ring.' },
  starOrb: { name: 'Star Orb', icon: '🔮', dmg: 22, range: 9.5, cd: 0.85, color: 0x29e0ff, price: 30, line: 'girl', ranged: true, splash: 2.4, desc: 'A floating orb. Slow, heavy star blasts.' },
};
export const STARTER = { lil: 'pinkMic', girl: 'heartBow' };
// cards: everything on the hotbar. kind: attack | aoe | item | buff
export const CARDS = {
  strike: { name: 'Strike', icon: '⚔️', kind: 'attack', cd: 0, desc: 'Basic attack with your equipped weapon. Always available.' },
  shockwave: { name: 'Shockwave', icon: '💥', kind: 'aoe', cd: 6, radius: 4.5, mult: 1.4, color: 0xff2fa8, desc: 'Pink ring around you. Hits everything within 4.5 m.' },
  bassDrop: { name: 'Bass Drop', icon: '🔊', kind: 'aoe', cd: 12, radius: 6.5, mult: 2.4, color: 0x9a4dff, price: 12, desc: 'Huge purple ring, heavy damage.' },
  healingNote: { name: 'Healing Note', icon: '🎵', kind: 'heal', cd: 18, heal: 2, price: 6, desc: 'A soft note mends 1 heart. No potion needed.' },
  speedTempo: { name: 'Speed Tempo', icon: '⏩', kind: 'buff', cd: 20, dur: 6, price: 8, desc: 'Run 50% faster for 6 s.' },
  shieldChorus: { name: 'Shield Chorus', icon: '🛡️', kind: 'buff', cd: 24, dur: 5, boss: 0, desc: 'Boss loot (World 1). A ring of voices blocks every hit for 5 s.' },
  graffitiBurst: { name: 'Graffiti Burst', icon: '🎨', kind: 'aoe', cd: 9, radius: 5, mult: 1.8, color: 0x9bff3a, boss: 1, desc: 'Boss loot (World 2). Paint-green ring, 5 m.' },
  skylineDive: { name: 'Skyline Dive', icon: '🌅', kind: 'aoe', cd: 10, radius: 5.5, mult: 2, color: 0xffd23a, boss: 2, desc: 'Boss loot (World 3). Golden ring, 5.5 m.' },
  goldenHour: { name: 'Golden Hour', icon: '🌇', kind: 'heal', cd: 40, heal: 6, boss: 3, desc: 'Boss loot (World 4). Mends 3 hearts.' },
  thunderVerse: { name: 'Thunder Verse', icon: '⚡', kind: 'aoe', cd: 11, radius: 6, mult: 2.2, color: 0x29e0ff, boss: 4, desc: 'Boss loot (World 5). Lightning ring, 6 m.' },
  relicEcho: { name: 'Relic Echo', icon: '🏺', kind: 'aoe', cd: 12, radius: 6, mult: 2.6, color: 0xff8a2a, boss: 5, desc: 'Boss loot (World 6). Ancient ring, heavy damage.' },
  archiveLoop: { name: 'Archive Loop', icon: '🔁', kind: 'reset', cd: 45, boss: 6, desc: 'Boss loot (World 7). Resets every other card cooldown.' },
  nebulaNova: { name: 'Nebula Nova', icon: '🌌', kind: 'aoe', cd: 14, radius: 7.5, mult: 3, color: 0xb08aff, boss: 7, desc: 'Boss loot (World 8). Huge violet nova.' },
  mirrorChorus: { name: 'Mirror Chorus', icon: '🪞', kind: 'aoe', cd: 16, radius: 9, mult: 3.6, color: 0x00ffd0, boss: 8, desc: 'Boss loot (World 9). The biggest ring of all.' },
  // her magic cards (playable girl only)
  arcaneArrow: { name: 'Arcane Arrow', icon: '✴️', kind: 'shot', cd: 4, mult: 2.2, color: 0xff7ad9, who: 'girl', desc: 'A piercing arrow of magic: big damage to one foe up to 10 m.' },
  starBurst: { name: 'Star Burst', icon: '🌟', kind: 'aoe', cd: 9, radius: 5.5, mult: 1.9, color: 0xffe36a, who: 'girl', desc: 'Stars burst around her. Hits everything within 5.5 m.' },
  moonHeal: { name: 'Moon Heal', icon: '🌕', kind: 'heal', cd: 22, heal: 4, who: 'girl', desc: 'Moonlight mends 2 hearts.' },
  // side-quest reward cards (both characters)
  kindWord: { name: 'Kind Word', icon: '💬', kind: 'kind', cd: 25, heal: 2, dur: 3, desc: 'Side-quest reward. Mends 1 heart and shields you for 3 s.' },
  patience: { name: 'Patience', icon: '⏳', kind: 'calm', cd: 30, dur: 4, desc: 'Side-quest reward. Every foe nearby stops still for 4 s.' },
  potion: { name: 'Heart Potion', icon: '🧪', kind: 'item', cd: 1, heal: 4, price: 2, desc: 'Mends 2 hearts. Uses one potion.' },
};
export const ARMOR_NAME = 'Neon Hoodie';
const armorDef = (lvl) => Math.min(0.5, (lvl - 1) * 0.055); // chance to block a hit
const armorHearts = (lvl) => (lvl >= 4) + (lvl >= 7) + (lvl >= 10); // extra max hearts
export const upCost = (lvl) => lvl * 3;
export const armorCost = (lvl) => lvl * 4;
export const weaponDmg = (id, lvl) => Math.round(WEAPONS[id].dmg * (1 + 0.16 * (lvl - 1)));

export function rpgDefaults(s) {
  if (typeof s.syn !== 'number') s.syn = 0;
  if (typeof s.bank !== 'number') s.bank = 0;
  if (!s.weapons || typeof s.weapons !== 'object') s.weapons = { pinkMic: 1 };
  if (!s.weapons.pinkMic) s.weapons.pinkMic = 1;
  if (!WEAPONS[s.weapon] || !s.weapons[s.weapon]) s.weapon = 'pinkMic';
  if (typeof s.armor !== 'number') s.armor = 1;
  if (typeof s.potions !== 'number') s.potions = 1;
  if (!Array.isArray(s.cards)) s.cards = ['strike', 'shockwave', 'potion'];
  if (!s.cards.includes('strike')) s.cards.unshift('strike');
  if (!Array.isArray(s.hotbar) || s.hotbar.length !== 8) s.hotbar = ['strike', 'shockwave', 'potion', null, null, null, null, null];
  if (!Array.isArray(s.chests)) s.chests = [];
  if (typeof s.xp !== 'number') s.xp = 0;
  if (!s.quests || typeof s.quests !== 'object') s.quests = {};
  const ch = s.character === 'girl' && s.girlUnlocked ? 'girl' : 'lil'; s.character = ch;
  if (ch === 'girl' && !s.weapons.heartBow) s.weapons.heartBow = 1;
  if (WEAPONS[s.weapon].line !== ch) s.weapon = STARTER[ch];
  return s;
}

// switch the active character: each keeps its own equipped weapon and hotbar (levels, SYN, cards and progress are shared)
export function switchCharacter(s, to) {
  if (to === 'girl' && !s.girlUnlocked) return false;
  const from = s.character === 'girl' ? 'girl' : 'lil'; if (from === to) return false;
  const alt = s.alt || {}; s.alt = alt; alt[from] = { weapon: s.weapon, hotbar: s.hotbar.slice() };
  const mine = alt[to] || {};
  if (to === 'girl') { if (!s.weapons.heartBow) s.weapons.heartBow = 1; for (const c of ['arcaneArrow', 'starBurst', 'moonHeal']) if (!s.cards.includes(c)) s.cards.push(c); }
  s.weapon = mine.weapon && WEAPONS[mine.weapon] && WEAPONS[mine.weapon].line === to && s.weapons[mine.weapon] ? mine.weapon : STARTER[to];
  s.hotbar = Array.isArray(mine.hotbar) && mine.hotbar.length === 8 ? mine.hotbar : (to === 'girl' ? ['strike', 'arcaneArrow', 'starBurst', 'moonHeal', 'potion', null, null, null] : ['strike', 'shockwave', 'potion', null, null, null, null, null]);
  s.hotbar = s.hotbar.map(id => (id && CARDS[id] && (!CARDS[id].who || CARDS[id].who === to)) ? id : null); if (!s.hotbar.includes('strike')) s.hotbar[0] = 'strike';
  s.character = to; return true;
}
export const levelFromXp = (xp) => { let lv = 1, need = 30, left = xp; while (left >= need && lv < 99) { left -= need; lv++; need = 30 + lv * 15; } return { lv, xp: left, next: need }; };

const css = `
#hotbar{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(1.2% + env(safe-area-inset-bottom));display:flex;gap:3px;z-index:6;pointer-events:auto}
#hotbar .hs,#cardsPanel .hs{position:relative;width:min(44px,10.2cqw);height:min(44px,10.2cqw);border-radius:9px;border:2px solid rgba(255,255,255,.35);background:rgba(10,2,22,.72);display:flex;align-items:center;justify-content:center;font-size:min(22px,5.2cqw);padding:0;overflow:hidden;touch-action:none;cursor:pointer}
#hotbar .hs .k{position:absolute;left:3px;top:1px;font:800 10px system-ui;color:#ffd23a}
#hotbar .hs .n{position:absolute;right:3px;bottom:1px;font:800 10px system-ui;color:#fff}
#hotbar .hs .cd{position:absolute;inset:0;background:conic-gradient(rgba(0,0,0,.72) var(--p,0%),transparent 0);pointer-events:none}
#hotbar .hs.empty{opacity:.45}#hotbar .hs.flash{border-color:#ff2fa8;box-shadow:0 0 12px #ff2fa8}
#hotbar .cardsBtn{border-color:#ffd23a;font-size:min(16px,4cqw)}
body.touch #hotbar{bottom:calc(1% + env(safe-area-inset-bottom))}
#hud #lvlTag{bottom:calc(2% + min(44px,10.2cqw) + 10px) !important;top:auto !important}
#rpgHud{position:absolute;left:8px;top:calc(13% + 40px);font:800 clamp(10px,3cqw,14px) system-ui;color:#fff;text-shadow:0 0 6px #000;pointer-events:none}
#rpgHud .syn{color:#ffd23a}
#rpgPrompt{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(13% + 54px);padding:8px 16px;border-radius:999px;background:rgba(10,2,22,.85);border:2px solid #ffd23a;color:#ffd23a;font:800 clamp(11px,3.4cqw,15px) system-ui;letter-spacing:.06em;pointer-events:auto;cursor:pointer;display:none;z-index:7}
.rpgCard{position:absolute;inset:0;z-index:20;display:none;align-items:center;justify-content:center;background:rgba(4,0,12,.86);padding:10px}
.rpgCard.show{display:flex}
.rpgCard .in{width:100%;max-width:460px;max-height:100%;overflow:auto;background:linear-gradient(#1a0830,#0a0218);border:1px solid rgba(255,47,168,.5);border-radius:14px;padding:12px;color:#fff;font:600 clamp(11px,3.2cqw,14px)/1.35 system-ui}
.rpgCard h2{margin:0 0 4px;font:900 clamp(15px,5cqw,22px) system-ui;color:#ff7ad9;letter-spacing:.08em}
.rpgCard .row{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.08)}
.rpgCard .row .ic{font-size:1.6em;width:1.6em;text-align:center}.rpgCard .row .tx{flex:1}.rpgCard .row small{opacity:.7;display:block}
.rpgCard button{min-height:38px;padding:6px 12px;border-radius:10px;font:800 clamp(10px,3cqw,13px) system-ui;cursor:pointer}
.rpgCard .tabs{display:flex;gap:4px;margin:6px 0;flex-wrap:wrap}.rpgCard .tabs button.on{background:#ff2fa8;color:#fff}
.rpgCard .bal{color:#ffd23a;font-weight:900}
#cardsPanel .grid{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#cardsPanel .hs.sel{border-color:#ffd23a;box-shadow:0 0 10px #ffd23a}
.dmgNum{position:absolute;font:900 clamp(11px,3.6cqw,16px) system-ui;color:#fff;text-shadow:0 0 4px #ff2fa8,0 0 2px #000;pointer-events:none;z-index:8;transition:transform .8s ease-out,opacity .8s;white-space:nowrap}
`;

export function makeRPG(ctx) {
  // ctx: { scene, stage, camera, P, G, getL, getSave, persist, toast, sfx, burst, hurt, heal, shake, getBoss, onKill, isTouch, Q }
  const { scene, stage, camera, P, G } = ctx;
  const S = () => ctx.getSave();
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const hud = document.getElementById('hud');
  const bar = document.createElement('div'); bar.id = 'hotbar'; hud.appendChild(bar);
  const info = document.createElement('div'); info.id = 'rpgHud'; hud.appendChild(info);
  const prompt = document.createElement('button'); prompt.id = 'rpgPrompt'; hud.appendChild(prompt);
  const who = () => (S().character === 'girl' ? 'girl' : 'lil');
  const lvlInfo = () => levelFromXp(S().xp || 0);
  const lvlMul = () => 1 + 0.03 * (lvlInfo().lv - 1);
  function gainXp(n) { const s = S(); const before = lvlInfo().lv; s.xp = (s.xp || 0) + Math.round(n); const after = lvlInfo().lv;
    if (after > before) { s.syn += after - before; popup(`✦ LEVEL ${after}`, `Adventurer level up · +${after - before} SYN · damage +${Math.round((after - 1) * 3)}%`); ctx.sfx('win'); ctx.persist(); drawInfo(); } }
  const R = { shrines: [], buff: { speed: 0, shield: 0, calm: 0 }, shieldFx: null, cds: {}, mobs: [], fx: [], drops: [], merchant: null, chests: [], selCard: null, selSlot: null, near: null, kills: 0, used: {} };

  // ---------- HUD ----------
  function drawInfo() { const s = S(); info.innerHTML = `<span class="lv">✦ ${lvlInfo().lv}</span> 💔 ${s.bank} <span class="syn">◈ ${s.syn} SYN</span> · ${WEAPONS[s.weapon].icon} Lv${s.weapons[s.weapon]} · 🛡 Lv${s.armor}`; }
  function drawBar() {
    const s = S(); bar.innerHTML = '';
    s.hotbar.forEach((id, i) => {
      const c = CARDS[id]; const b = document.createElement('button'); b.className = 'hs' + (c ? '' : ' empty'); b.dataset.i = i;
      b.innerHTML = `<span class="k">${i + 1}</span>${c ? c.icon : ''}${id === 'potion' ? `<span class="n">${s.potions}</span>` : ''}<span class="cd"></span>`;
      b.title = c ? `${c.name} (${i + 1})` : `Empty slot ${i + 1}`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); useSlot(i); });
      bar.appendChild(b);
    });
    const cb = document.createElement('button'); cb.className = 'hs cardsBtn'; cb.innerHTML = '🂠'; cb.title = 'Cards (I)';
    cb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); openCards(); }); bar.appendChild(cb);
    drawInfo();
  }
  function setVisible(on) { bar.style.display = on ? 'flex' : 'none'; if (!on) prompt.style.display = 'none'; }
  function tickBar() {
    const s = S(); const now = G.time;
    [...bar.children].forEach((b, i) => { const id = s.hotbar[i]; const cd = b.querySelector('.cd'); if (!cd) return; const c = CARDS[id];
      const total = id === 'strike' ? WEAPONS[s.weapon].cd : c ? c.cd : 0; const left = (R.cds[id] || 0) - now;
      cd.style.setProperty('--p', total > 0 && left > 0 ? (left / total * 100).toFixed(0) + '%' : '0%'); });
  }

  // ---------- damage numbers ----------
  const tmp = new V3();
  function dmgNum(pos, text, color) {
    tmp.copy(pos).project(camera); if (tmp.z > 1) return;
    const el = document.createElement('div'); el.className = 'dmgNum'; el.textContent = text; if (color) el.style.color = color;
    el.style.left = ((tmp.x * 0.5 + 0.5) * stage.clientWidth) + 'px'; el.style.top = ((-tmp.y * 0.5 + 0.5) * stage.clientHeight) + 'px';
    stage.appendChild(el); requestAnimationFrame(() => { el.style.transform = 'translateY(-34px)'; el.style.opacity = '0'; }); setTimeout(() => el.remove(), 850);
  }

  // ---------- effects ----------
  const ringGeo = new THREE.TorusGeometry(1, 0.08, 6, 40);
  function ring(pos, color, radius, life = 0.45, y = 0.15) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = Math.PI / 2; m.position.copy(pos).setY(pos.y + y); m.scale.setScalar(0.2); scene.add(m);
    R.fx.push({ m, t: 0, life, radius });
  }
  const arcGeo = new THREE.TorusGeometry(1, 0.07, 4, 18, Math.PI * 0.9);
  function swing(color, range) {
    const m = new THREE.Mesh(arcGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.copy(P.pos).setY(P.pos.y + 1.05); m.rotation.set(Math.PI / 2, 0, -P.face - Math.PI * 0.05); m.scale.setScalar(range * 0.6); scene.add(m);
    R.fx.push({ m, t: 0, life: 0.22, radius: 0, spin: true });
  }
  function star(from, to, color, onHit) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(0.7); s.position.copy(from); scene.add(s); R.fx.push({ m: s, t: 0, life: 0.25, from: from.clone(), to: to.clone(), onHit });
  }
  function updateFx(dt) {
    for (let i = R.fx.length - 1; i >= 0; i--) {
      const f = R.fx[i]; f.t += dt; const k = Math.min(1, f.t / f.life);
      if (f.from) f.m.position.lerpVectors(f.from, f.to, k);
      else if (f.spin) { f.m.rotation.z += dt * 14; f.m.material.opacity = 1 - k; }
      else { f.m.scale.setScalar(0.2 + f.radius * k); f.m.material.opacity = 1 - k; }
      if (k >= 1) { if (f.onHit) f.onHit(); scene.remove(f.m); f.m.material.dispose(); R.fx.splice(i, 1); }
    }
  }

  // ---------- mobs ----------
  const MOB = {
    blob: { hp: 22, speed: 2.6, dmg: 1, aggro: 8, reach: 1.25, h: 0.9, xp: 2 },
    bat: { hp: 14, speed: 4.2, dmg: 1, aggro: 11, reach: 1.3, h: 1.7, xp: 2, fly: true },
    brute: { hp: 70, speed: 1.7, dmg: 2, aggro: 7, reach: 1.8, h: 1.6, xp: 5 },
  };
  function buildMob(type, pal) {
    const g = new THREE.Group(); const c1 = pal[0], c2 = pal[1];
    const body = new THREE.MeshStandardMaterial({ color: 0x120818, emissive: c1, emissiveIntensity: 0.35, roughness: 0.5 });
    const eye = new THREE.MeshBasicMaterial({ color: c2 }); const parts = { body };
    if (type === 'blob') {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), body); b.scale.set(1, 0.8, 1); b.position.y = 0.45; g.add(b); parts.squash = b;
      for (const x of [-0.18, 0.18]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eye); e.position.set(x, 0.6, 0.46); g.add(e); }
      for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 5), body); const a = i / 5 * Math.PI * 2; sp.position.set(Math.cos(a) * 0.3, 0.85, Math.sin(a) * 0.3); sp.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(sp); }
    } else if (type === 'bat') {
      const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), body); g.add(b);
      const wm = new THREE.MeshStandardMaterial({ color: 0x1a0a28, emissive: c2, emissiveIntensity: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
      parts.wings = [-1, 1].map(sd => { const w = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 3), wm); w.rotation.z = sd * Math.PI / 2; w.position.x = sd * 0.55; w.scale.z = 0.15; const piv = new THREE.Group(); piv.add(w); g.add(piv); piv.userData.sd = sd; return piv; });
      for (const x of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 5), eye); e.position.set(x, 0.06, 0.28); g.add(e); }
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: c2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); glow.scale.setScalar(1.1); g.add(glow);
    } else {
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 0.8), body); t.position.y = 1.15; g.add(t);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.5), body); hd.position.set(0, 1.9, 0.1); g.add(hd);
      for (const x of [-0.13, 0.13]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.04), eye); e.position.set(x, 1.95, 0.36); g.add(e); }
      parts.arms = [-1, 1].map(sd => { const piv = new THREE.Group(); piv.position.set(sd * 0.78, 1.55, 0); const a = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.2, 0.38), body); a.position.y = -0.55; piv.add(a); const f = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), body); f.position.y = -1.2; piv.add(f); g.add(piv); return piv; });
      for (const x of [-0.32, 0.32]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 0.4), body); l.position.set(x, 0.3, 0); g.add(l); }
    }
    // hp bar (billboarded)
    const hb = new THREE.Group(); hb.position.y = MOB[type].h + (type === 'bat' ? -1.1 : 0.45) + 0.35;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.1), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.6, depthWrite: false }));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.06), new THREE.MeshBasicMaterial({ color: 0xff2fa8, depthWrite: false })); fill.position.z = 0.001;
    hb.add(bg, fill); hb.visible = false; g.add(hb); parts.hb = hb; parts.fill = fill;
    return { g, parts };
  }
  function spawnMob(type, pos, pal, lvl = 1) {
    const { g, parts } = buildMob(type, pal); const cfg = MOB[type]; const mul = 1 + lvl * 1.6;
    g.position.copy(pos); if (cfg.fly) g.position.y += 1.6; scene.add(g);
    const m = { type, cfg, g, parts, lvl, home: pos.clone(), hp: Math.round(cfg.hp * mul), max: Math.round(cfg.hp * mul), dmg: cfg.dmg + (lvl > 0.75 && type === 'brute' ? 1 : 0), state: 'idle', t: Math.random() * 3, atk: 0, flash: 0, dead: false, wander: new V3(), speed: cfg.speed * (1 + lvl * 0.25) };
    R.mobs.push(m); return m;
  }
  function clearMobs() {
    setLock(null);
    for (const m of R.mobs) { scene.remove(m.g); m.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    R.mobs.length = 0; for (const d of R.drops) scene.remove(d.obj); R.drops.length = 0;
    for (const f of R.fx) scene.remove(f.m); R.fx.length = 0;
    if (R.merchant) { scene.remove(R.merchant.g); R.merchant = null; }
    for (const c of R.chests) scene.remove(c.g); R.chests.length = 0;
    for (const c of R.shrines) scene.remove(c.g); R.shrines.length = 0;
  }
  function damageMob(m, amt, from) {
    if (m.dead) return; const crit = Math.random() < 0.12; if (crit) amt = Math.round(amt * 1.8);
    m.hp -= amt; m.flash = 0.12; m.state = 'chase'; m.parts.hb.visible = true;
    const push = m.g.position.clone().sub(from).setY(0); if (push.lengthSq() > 1e-4) m.g.position.addScaledVector(push.normalize(), m.type === 'brute' ? 0.15 : 0.5);
    dmgNum(m.g.position.clone().setY(m.g.position.y + m.cfg.h + 0.4), (crit ? 'CRIT ' : '') + amt, crit ? '#ffd23a' : null);
    if (m.hp <= 0) killMob(m);
  }
  function killMob(m) {
    m.dead = true; ctx.burst(m.g.position.clone().setY(m.g.position.y + 0.6), m.parts.body.emissive.getHex(), 22, 5, 0.45, 0.8); ctx.sfx('stomp');
    scene.remove(m.g); R.kills++;
    const n = m.type === 'brute' ? 3 : 1 + (Math.random() < 0.4);
    for (let i = 0; i < n; i++) { const h = makeBrokenHeart(); h.scale.setScalar(0.7); const p = m.g.position.clone(); p.y = (m.cfg.fly ? m.home.y : m.g.position.y) + 0.8; p.x += (Math.random() - 0.5) * 1.2; p.z += (Math.random() - 0.5) * 1.2; h.position.copy(p); scene.add(h); R.drops.push({ obj: h, base: p.y, t: 0 }); }
    if (Math.random() < 0.12) { S().potions++; ctx.toast('Found a Heart Potion 🧪', 1.4); drawBar(); }
    gainXp(m.cfg.xp * (1 + m.lvl)); ctx.onKill && ctx.onKill(m);
  }
  function hitArea(center, radius, amt, arcDir) {
    let n = 0;
    for (const m of R.mobs) { if (m.dead) continue; const d = m.g.position.clone().sub(center); const hy = Math.abs(d.y - (m.cfg.fly ? 1.2 : 0)); d.y = 0; const l = d.length();
      if (l > radius + 0.4 || hy > 2.6) continue; if (arcDir && l > 0.6 && d.normalize().dot(arcDir) < 0.1) continue; damageMob(m, amt, center); n++; }
    const L = ctx.getL(); if (L) for (const w of L.wisps) if (w.alive && w.obj.position.distanceTo(center.clone().setY(center.y + 1)) < radius + 0.5) { w.alive = false; w.dying = 0.4; ctx.burst(w.obj.position, 0x9a4dff, 14, 4); n++; }
    const B = ctx.getBoss(); if (B && B.active && !B.dead && B.state === 'stunned' && Math.hypot(B.pos.x - center.x, B.pos.z - center.z) < radius + 1.2 && B.takeStrike) { B.takeStrike(); n++; }
    if (B && B.active && !B.dead && B.hitMinions) n += B.hitMinions(center, radius);
    return n;
  }
  function nearestMob(maxD) { let best = null, bd = maxD; for (const m of R.mobs) { if (m.dead) continue; const d = m.g.position.distanceTo(P.pos); if (d < bd) { bd = d; best = m; } } return best; }
  function updateMobs(dt, t) {
    const canHurt = G.state === 'play'; const camQ = camera.quaternion;
    for (const m of R.mobs) {
      if (m.dead) continue; if (G.time < R.buff.calm) { m.parts.body.emissive.setHex(0x29e0ff); m.parts.body.emissiveIntensity = 0.6; continue; } m.t += dt; m.atk -= dt; const p = m.g.position;
      const to = P.pos.clone().sub(p); const dy = to.y; to.y = 0; const dist = to.length(); const homeD = Math.hypot(p.x - m.home.x, p.z - m.home.z);
      if (m.state !== 'chase' && dist < m.cfg.aggro && Math.abs(dy) < 4) m.state = 'chase';
      if (m.state === 'chase' && (dist > m.cfg.aggro * 1.8 || homeD > 16)) m.state = 'return';
      let mv = null, spd = m.speed;
      if (m.kv && !Number.isFinite(m.kv.x + m.kv.y + m.kv.z)) m.kv.set(0, 0, 0); // guard: never slide a mob to NaN
      if (m.kv && m.kv.lengthSq() > 1e-4) { p.addScaledVector(m.kv, dt); m.kv.multiplyScalar(Math.exp(-7 * dt)); } // J4 knock-back slide
      if (m.stun > 0) { m.stun -= dt; m.atk = Math.max(m.atk, 0.3); m.g.rotation.z = Math.sin(t * 30) * 0.12 * Math.min(1, m.stun * 3); if (m.stun <= 0) m.g.rotation.z = 0; m.state = 'chase'; } // J4: brief stun (dizzy wobble)
      else if (m.state === 'chase') { if (dist > m.cfg.reach * 0.8) mv = to.normalize(); else if (m.atk <= 0 && canHurt && Math.abs(dy) < 2.2) { m.atk = m.type === 'brute' ? 1.8 : 1.2; m.lunge = 0.25; ctx.mobHit(p, m.dmg); } }
      else if (m.state === 'return') { const h = m.home.clone().sub(p).setY(0); if (h.length() < 0.5) m.state = 'idle'; else mv = h.normalize(); }
      else { if (m.t > 2.5 || !m.wander.lengthSq()) { m.t = 0; m.wander.set(m.home.x + (Math.random() - 0.5) * 5, 0, m.home.z + (Math.random() - 0.5) * 5); } const w = m.wander.clone().sub(p).setY(0); if (w.length() > 0.3) { mv = w.normalize(); spd *= 0.35; } }
      if (mv) { p.addScaledVector(mv, spd * dt); m.g.rotation.y = Math.atan2(mv.x, mv.z); }
      // per-type motion
      if (m.type === 'blob') { const hop = Math.abs(Math.sin(t * (mv ? 9 : 3) + m.home.x)); p.y = m.home.y + hop * (mv ? 0.35 : 0.08); m.parts.squash.scale.set(1 + (1 - hop) * 0.15, 0.8 - (1 - hop) * 0.12, 1 + (1 - hop) * 0.15); }
      else if (m.type === 'bat') { const ty = m.state === 'chase' ? P.pos.y + 1.3 : m.home.y + 1.6; p.y += (ty + Math.sin(t * 4 + m.home.z) * 0.25 - p.y) * Math.min(1, dt * 3); m.parts.wings.forEach(w => { w.rotation.z = w.userData.sd * Math.sin(t * 22) * 0.6; }); }
      else { p.y = m.home.y; const sw = m.lunge > 0 ? -1.6 : Math.sin(t * 4) * (mv ? 0.5 : 0.1); m.parts.arms.forEach((a, i) => { a.rotation.x = i ? sw : (m.lunge > 0 ? -1.6 : -sw); }); }
      m.lunge = (m.lunge || 0) - dt;
      m.flash -= dt; m.parts.body.emissiveIntensity = m.flash > 0 ? 3 : 0.35; m.parts.body.emissive.setHex(m.flash > 0 ? 0xffffff : m.baseCol || (m.baseCol = m.parts.body.emissive.getHex()));
      if (m.flash <= 0 && m.baseCol) m.parts.body.emissive.setHex(m.baseCol);
      if (m.parts.hb.visible) { m.parts.hb.quaternion.copy(m.g.quaternion).invert().multiply(camQ); m.parts.fill.scale.x = Math.max(0.01, m.hp / m.max); m.parts.fill.position.x = -0.43 * (1 - m.hp / m.max); }
    }
    // dropped hearts fly to the player when close
    const c = P.pos.clone(); c.y += 0.9;
    for (let i = R.drops.length - 1; i >= 0; i--) { const d = R.drops[i]; d.t += dt; d.obj.rotation.y += dt * 3; const dd = d.obj.position.distanceTo(c);
      if (dd < 3.2 && d.t > 0.4) d.obj.position.lerp(c, Math.min(1, dt * 8)); else d.obj.position.y = d.base + Math.sin(t * 3 + i) * 0.12;
      if (dd < 0.9 || (ctx.catFetch && ctx.catFetch(d.obj.position))) { scene.remove(d.obj); R.drops.splice(i, 1); S().bank++; ctx.sfx('heart'); drawInfo(); } }
  }

  // ---------- using cards ----------
  function useSlot(i) { const id = S().hotbar[i]; if (!id) { ctx.toast('Empty slot. Open Cards (🂠) to slot a card.', 1.6); return; } useCard(id, i); }
  function flashSlot(i) { const b = bar.children[i]; if (!b) return; b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 150); }
  function useCard(id, slot) {
    if (G.state !== 'play') return; const c = CARDS[id]; const s = S(); if (!c) return;
    if (c.who && c.who !== who()) { ctx.toast(`${c.name} is her magic.`, 1.2); return; }
    const now = G.time; if ((R.cds[id] || 0) > now) return;
    const W = WEAPONS[s.weapon]; const lvl = s.weapons[s.weapon] || 1; let dmg = W ? Math.round(weaponDmg(s.weapon, lvl) * lvlMul()) : 0;
    const offensive = id === 'strike' || c.kind === 'aoe' || c.kind === 'shot';
    if (offensive && ctx.onBeat && ctx.onBeat()) { dmg = Math.round(dmg * 1.25); dmgNum(P.pos.clone().setY(P.pos.y + 2.4), '♪ ON BEAT', '#ff7ad9'); }
    if (R.lock && (R.lock.dead || R.lock.g.position.distanceTo(P.pos) > 18)) setLock(null);
    if (slot !== undefined) flashSlot(slot);
    const fwd = new V3(Math.sin(P.face), 0, Math.cos(P.face));
    if (id === 'strike' && (!W || (W.ranged && !R.lock && nearestMob(1.2)))) { // J4: can't use the weapon (none, or a ranged weapon point-blank): headbutt / shove instead
      if (headbutt()) { R.used.strike = (R.used.strike || 0) + 1; } return;
    }
    if (id === 'strike') {
      R.cds[id] = now + W.cd;
      if (W.ranged) { ctx.onAttack && ctx.onAttack(true); const tg = (R.lock && R.lock.g.position.distanceTo(P.pos) < W.range + 2) ? R.lock : nearestMob(W.range); const Bs = ctx.getBoss(); const bossT = !tg && Bs && Bs.active && !Bs.dead && Bs.pos.distanceTo(P.pos) < W.range + 3 ? Bs : null;
        const to = tg ? tg.g.position.clone().setY(tg.g.position.y + 0.6) : bossT ? bossT.pos.clone().setY(2.2) : P.pos.clone().addScaledVector(fwd, W.range).setY(P.pos.y + 1);
        if (bossT) { const d = bossT.pos.clone().sub(P.pos); P.face = Math.atan2(d.x, d.z); }
        if (tg) { const d = tg.g.position.clone().sub(P.pos); P.face = Math.atan2(d.x, d.z); }
        star(P.pos.clone().setY(P.pos.y + 1.2), to, W.color, () => { if (tg && !tg.dead) damageMob(tg, dmg, P.pos); else if (bossT) { if (bossT.state === 'stunned') bossT.takeStrike(); else bossT.hitMinions(to, 1.5); } else hitArea(to, 0.8, dmg); if (W.splash) { ring(to.clone().setY(to.y - 0.6), W.color, W.splash, 0.3); hitArea(to.clone().setY(P.pos.y), W.splash, Math.round(dmg * 0.5)); } }); ctx.sfx('orb'); }
      else { ctx.onAttack && ctx.onAttack(false); const tg = (R.lock && R.lock.g.position.distanceTo(P.pos) < W.range + 1.2) ? R.lock : nearestMob(W.range + 0.6); if (tg) { const d = tg.g.position.clone().sub(P.pos); P.face = Math.atan2(d.x, d.z); fwd.set(Math.sin(P.face), 0, Math.cos(P.face)); }
        swing(W.color, W.range); ctx.sfx('dash'); const n = hitArea(P.pos.clone().addScaledVector(fwd, 0.3), W.range, dmg, fwd);
        if (s.weapon === 'bassHammer') { ring(P.pos.clone().addScaledVector(fwd, 1.4), W.color, 2, 0.3); if (n) ctx.shake(0.15); } }
      R.used.strike = (R.used.strike || 0) + 1;
    } else if (c.kind === 'shot') { // a single heavy magic projectile (Arcane Arrow)
      R.cds[id] = now + c.cd; ctx.onAttack && ctx.onAttack(true); const tg = (R.lock && !R.lock.dead && R.lock.g.position.distanceTo(P.pos) < 11) ? R.lock : nearestMob(10);
      const to = tg ? tg.g.position.clone().setY(tg.g.position.y + 0.6) : P.pos.clone().addScaledVector(fwd, 10).setY(P.pos.y + 1); if (tg) { const d = tg.g.position.clone().sub(P.pos); P.face = Math.atan2(d.x, d.z); }
      for (let k = 0; k < 3; k++) setTimeout(() => star(P.pos.clone().setY(P.pos.y + 1.3), to, k ? 0xffffff : c.color, () => { if (k) return; if (tg && !tg.dead) damageMob(tg, Math.round(dmg * c.mult), P.pos); else hitArea(to, 1.2, Math.round(dmg * c.mult)); ring(to.clone().setY(to.y - 0.5), c.color, 1.6, 0.35); }), k * 60);
      ctx.sfx('orb'); R.used[id] = (R.used[id] || 0) + 1;
    } else if (c.kind === 'aoe') { if (c.who === 'girl') ctx.onAttack && ctx.onAttack(true);
      R.cds[id] = now + c.cd; ring(P.pos, c.color, c.radius, 0.5); ring(P.pos, 0xffffff, c.radius * 0.7, 0.35, 0.4);
      ctx.burst(P.pos.clone().setY(P.pos.y + 0.8), c.color, 20, c.radius * 1.4, 0.4, 0.5); ctx.sfx('boss'); ctx.shake(0.25);
      setTimeout(() => hitArea(P.pos.clone(), c.radius, Math.round(dmg * c.mult)), 90); R.used[id] = (R.used[id] || 0) + 1;
    }
    if (offensive) combo(id, dmg);
    if (c.kind === 'heal') {
      if (P.hp >= P.maxHp) { ctx.toast('Your hearts are already whole.', 1.2); return; }
      R.cds[id] = now + c.cd; ctx.heal(c.heal); ctx.sfx('pack'); ring(P.pos, 0x2aff8a, 2.5, 0.6); ctx.burst(P.pos.clone().setY(P.pos.y + 1.4), 0x2aff8a, 16, 2.5); dmgNum(P.pos.clone().setY(P.pos.y + 2.1), `+${c.heal / 2} ♥`, '#2aff8a');
    } else if (c.kind === 'buff') {
      R.cds[id] = now + c.cd; if (id === 'speedTempo') { R.buff.speed = now + c.dur; ring(P.pos, 0x29e0ff, 3, 0.5); popup('⏩ SPEED TEMPO'); }
      else { R.buff.shield = now + c.dur; ring(P.pos, 0xffd23a, 2, 0.6); popup('🛡️ SHIELD CHORUS'); }
      ctx.sfx('win');
    } else if (c.kind === 'kind') {
      R.cds[id] = now + c.cd; ctx.heal(c.heal); R.buff.shield = now + c.dur; ring(P.pos, 0xffb0e8, 2.4, 0.6); ctx.burst(P.pos.clone().setY(P.pos.y + 1.4), 0xffb0e8, 16, 2.5); popup('💬 KIND WORD', '+1 heart · shielded'); ctx.sfx('pack');
    } else if (c.kind === 'calm') {
      R.cds[id] = now + c.cd; R.buff.calm = now + c.dur; ring(P.pos, 0x29e0ff, 9, 0.9); popup('⏳ PATIENCE', 'Everything waits'); ctx.sfx('gate');
    } else if (c.kind === 'reset') { R.cds = { [id]: now + c.cd }; ctx.sfx('gate'); popup('🔁 COOLDOWNS RESET'); ring(P.pos, 0xffffff, 3, 0.5);
    } else if (id === 'potion') {
      if (s.potions <= 0) { ctx.toast('No potions. The merchant sells them.', 1.6); return; }
      if (P.hp >= P.maxHp) { ctx.toast('Your hearts are already whole.', 1.2); return; }
      R.cds[id] = now + c.cd; s.potions--; ctx.heal(c.heal); ctx.sfx('pack'); ctx.burst(P.pos.clone().setY(P.pos.y + 1), 0x2aff8a, 18, 3); ctx.persist(); drawBar(); dmgNum(P.pos.clone().setY(P.pos.y + 2.1), '+2 ♥', '#2aff8a');
      R.used.potion = (R.used.potion || 0) + 1;
    }
  }

  // ---------- J4: unarmed melee (2026-12-02) ----------
  // LIL SYNN headbutts (lean back, snap the hooded head forward); the Girl shoves (provisional, see README J4).
  // Short reach, small damage, knock-back + a brief stun. Works on mobs, wisps, boss minions and a staggered boss. Never needs a jump.
  const MELEE = { lil: { dmg: 8, reach: 1.0, knock: 6, stun: 0.9, color: 0xff2fa8, word: 'BONK!' }, girl: { dmg: 5, reach: 1.0, knock: 9, stun: 0.6, color: 0xffe36a, word: 'SHOVE!' } };
  function headbutt() {
    if (G.state !== 'play' || (ctx.canMelee && !ctx.canMelee())) return false;
    const now = G.time; if ((R.cds.headbutt || 0) > now) return false; R.cds.headbutt = now + 0.8;
    const girl = who() === 'girl', M = girl ? MELEE.girl : MELEE.lil;
    if (R.lock && (R.lock.dead || R.lock.g.position.distanceTo(P.pos) > 18)) setLock(null);
    const tg = (R.lock && R.lock.g.position.distanceTo(P.pos) < 2.8) ? R.lock : nearestMob(2.8);
    if (tg) { const d = tg.g.position.clone().sub(P.pos); P.face = Math.atan2(d.x, d.z); }
    else { const B = ctx.getBoss(); if (B && B.active && !B.dead && B.state === 'stunned' && Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z) < 3.4) P.face = Math.atan2(B.pos.x - P.pos.x, B.pos.z - P.pos.z); }
    const fwd = new V3(Math.sin(P.face), 0, Math.cos(P.face));
    ctx.onHeadbutt && ctx.onHeadbutt(fwd, girl); ctx.sfx('dash');
    let dmg = Math.round(M.dmg * lvlMul() * (1 + 0.04 * ((S().armor || 1) - 1)));
    if (ctx.onBeat && ctx.onBeat()) { dmg = Math.round(dmg * 1.25); dmgNum(P.pos.clone().setY(P.pos.y + 2.4), '♪ ON BEAT', '#ff7ad9'); }
    R.used.headbutt = (R.used.headbutt || 0) + 1;
    setTimeout(() => {
      if (G.state !== 'play') return;
      const c = P.pos.clone().addScaledVector(fwd, 0.6); const hitMobs = [];
      for (const m of R.mobs) { if (m.dead) continue; const d = m.g.position.clone().sub(c); const hy = Math.abs(d.y - (m.cfg.fly ? 1.2 : 0)); d.y = 0; const l = d.length(); if (l <= M.reach + 0.4 && hy <= 2.6 && (l < 0.6 || d.normalize().dot(fwd) > 0.1)) hitMobs.push(m); }
      const n = hitArea(c, M.reach, dmg, fwd);
      for (const m of hitMobs) { const k = m.type === 'brute' ? 0.45 : 1; m.kv = fwd.clone().multiplyScalar(M.knock * k); m.stun = M.stun * k; m.atk = Math.max(m.atk, M.stun * k + 0.2); }
      const at = c.clone().setY(P.pos.y + (girl ? 1.1 : 1.55));
      if (n) { ctx.sfx('hit'); ctx.shake(0.18); ring(c.clone().setY(P.pos.y), M.color, 1.4, 0.3); ctx.burst(at, 0xffffff, 12, 3.2, 0.25, 0.35); ctx.burst(at, M.color, 10, 2.4, 0.3, 0.4); dmgNum(at.clone().setY(at.y + 0.7), M.word, '#ffffff'); }
      else ctx.burst(at, M.color, 5, 1.2, 0.2, 0.25);
    }, 190);
    return true;
  }

  // ---------- popups / unlocks ----------
  function popup(text, sub) {
    const el = document.createElement('div'); el.style.cssText = 'position:absolute;left:50%;top:34%;transform:translate(-50%,-50%) scale(.6);z-index:9;pointer-events:none;text-align:center;font:900 clamp(16px,6cqw,30px) system-ui;color:#ffd23a;text-shadow:0 0 14px #ff2fa8,0 0 3px #000;letter-spacing:.06em;transition:transform .35s cubic-bezier(.2,1.6,.4,1),opacity .6s;opacity:0;white-space:nowrap';
    el.innerHTML = text + (sub ? `<div style="font-size:.5em;color:#fff">${sub}</div>` : ''); stage.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translate(-50%,-50%) scale(1)'; });
    setTimeout(() => { el.style.opacity = '0'; }, 1500); setTimeout(() => el.remove(), 2200);
  }
  function unlockCard(id) { const s = S(); if (!CARDS[id] || s.cards.includes(id)) return false; s.cards.push(id); const e = s.hotbar.indexOf(null); if (e >= 0) s.hotbar[e] = id; ctx.persist(); drawBar(); popup(`${CARDS[id].icon} NEW CARD`, CARDS[id].name + (e >= 0 ? ` · slot ${e + 1}` : ' · open Cards to slot it')); ctx.sfx('win'); return true; }
  const bossCard = (w) => Object.keys(CARDS).find(k => CARDS[k].boss === w);
  const speedMul = () => (G.time < R.buff.speed ? 1.5 : 1);
  const shielded = () => G.time < R.buff.shield;

  // ---------- combos: Strike, Strike, Strike = Triple Verse; Strike, Strike, any AoE = Encore ----------
  const chain = [];
  function combo(id, dmg) {
    const now = G.time; chain.push({ id, t: now }); while (chain.length && now - chain[0].t > 3) chain.shift(); if (chain.length > 3) chain.shift();
    if (chain.length < 3) return; const [a, b, c] = chain.map(x => x.id); let name = null;
    if (a === 'strike' && b === 'strike' && c === 'strike') { name = 'TRIPLE VERSE'; const tg = R.lock && !R.lock.dead ? R.lock : nearestMob(4); if (tg) setTimeout(() => { if (!tg.dead) { damageMob(tg, Math.round(dmg * 1.5), P.pos); ring(tg.g.position, 0xffd23a, 1.5, 0.3); } }, 120); }
    else if (a === 'strike' && b === 'strike' && CARDS[c] && CARDS[c].kind === 'aoe') { name = 'ENCORE'; setTimeout(() => { ring(P.pos, 0xffffff, 3.5, 0.4); hitArea(P.pos.clone(), 3.5, Math.round(dmg * 2)); }, 260); }
    if (name) { chain.length = 0; R.combos = (R.combos || 0) + 1; dmgNum(P.pos.clone().setY(P.pos.y + 2.8), '✦ COMBO: ' + name, '#ffd23a'); ctx.sfx('win'); }
  }
  // ---------- lock-on (Tab cycles; clicking / tapping a mob locks it) ----------
  const lockRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 24), new THREE.MeshBasicMaterial({ color: 0xff3a5a, transparent: true, opacity: 0.9, depthWrite: false })); lockRing.rotation.x = -Math.PI / 2; lockRing.visible = false; scene.add(lockRing);
  function setLock(m) { R.lock = m; lockRing.visible = !!m; }
  function cycleLock() {
    const list = R.mobs.filter(m => !m.dead && m.g.position.distanceTo(P.pos) < 16).sort((a, b) => a.g.position.distanceTo(P.pos) - b.g.position.distanceTo(P.pos));
    if (!list.length) { setLock(null); ctx.toast('No foes nearby', 1); return; }
    const i = list.indexOf(R.lock); setLock(list[(i + 1) % list.length]); ctx.sfx('orb');
  }

  // ---------- armor ----------
  const blocks = () => Math.random() < armorDef(S().armor);
  const extraHearts = () => armorHearts(S().armor);

  // ---------- merchant ----------
  function buildMerchant(pos) {
    const g = new THREE.Group(); g.position.copy(pos);
    const robe = new THREE.MeshStandardMaterial({ color: 0x24103a, roughness: 0.8, emissive: 0x2a0a40, emissiveIntensity: 0.3 });
    const r = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.6, 10), robe); r.position.y = 0.8; g.add(r);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), robe); hood.position.y = 1.72; g.add(hood);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: 0x050008 })); face.position.set(0, 1.66, 0.1); g.add(face);
    for (const x of [-0.08, 0.08]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffd23a })); e.position.set(x, 1.7, 0.32); g.add(e); }
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6), robe); arm.position.set(0.42, 1.15, 0.2); arm.rotation.x = -0.9; g.add(arm);
    const lantern = new THREE.Group(); lantern.position.set(0.48, 0.85, 0.55);
    const lf = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffb020, emissiveIntensity: 3 })); lantern.add(lf);
    const lc = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.12, 4), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 1 })); lc.position.y = 0.21; lc.rotation.y = Math.PI / 4; lantern.add(lc);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffc040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); gl.scale.setScalar(1.6); lantern.add(gl);
    g.add(lantern);
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6a3a1a, roughness: 1 })); sack.position.set(-0.6, 0.3, 0.1); sack.scale.y = 0.85; g.add(sack);
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd23a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sign.position.y = 2.5; sign.scale.setScalar(0.5); g.add(sign);
    scene.add(g); R.merchant = { g, lantern, sign, pos: pos.clone() };
  }

  // ---------- heart shrines (beside checkpoints): mend every crack, once per level ----------
  function buildShrine(pos) {
    const g = new THREE.Group(); g.position.copy(pos);
    const stone = new THREE.MeshStandardMaterial({ color: 0x2a1a3a, roughness: 0.7, emissive: 0x1a0a2a, emissiveIntensity: 0.4 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1, 8), stone); ped.position.y = 0.5; g.add(ped);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 8), stone); top.position.y = 1.05; g.add(top);
    const heart = makeBrokenHeart(); heart.position.y = 1.75; heart.scale.setScalar(1.1); g.add(heart);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 6, 24), new THREE.MeshBasicMaterial({ color: 0x2aff8a })); rg.rotation.x = Math.PI / 2; rg.position.y = 1.12; g.add(rg);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x2aff8a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); gl.position.y = 1.75; gl.scale.setScalar(1.8); g.add(gl);
    scene.add(g); R.shrines.push({ g, heart, gl, rg, used: false });
  }
  function updateShrines(dt, t) {
    for (const sh of R.shrines) { sh.heart.rotation.y += dt * 1.5; sh.heart.position.y = 1.75 + Math.sin(t * 2) * 0.1;
      if (sh.used || G.state !== 'play') continue;
      if (sh.g.position.distanceTo(P.pos) < 1.8) { if (P.hp >= P.maxHp) { if (!sh.told) { sh.told = true; ctx.toast('Heart shrine: come back when you are cracked.', 1.6); } continue; }
        sh.used = true; ctx.heal(P.maxHp); ctx.sfx('win'); ring(sh.g.position, 0x2aff8a, 3, 0.6); ctx.burst(sh.g.position.clone().setY(1.8), 0x2aff8a, 26, 4); popup('💚 HEART SHRINE', 'Every crack mended');
        sh.gl.visible = false; sh.rg.material.color.set(0x444444); sh.heart.visible = false; } }
  }

  // ---------- chests ----------
  function buildChest(pos, key, loot) {
    const g = new THREE.Group(); g.position.copy(pos);
    const wood = new THREE.MeshStandardMaterial({ color: 0x5a2a6a, roughness: 0.6, emissive: 0x2a0a3a, emissiveIntensity: 0.4 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 1, roughness: 0.3, emissive: 0x664400, emissiveIntensity: 0.6 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1, 0.55, 0.7), wood); base.position.y = 0.28; g.add(base);
    const lidP = new THREE.Group(); lidP.position.set(0, 0.55, -0.35); g.add(lidP);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 10, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.position.z = 0.35; lidP.add(lid);
    for (const x of [-0.38, 0.38]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.74), gold); b.position.set(x, 0.3, 0); g.add(b); }
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.06), gold); lock.position.set(0, 0.5, 0.37); g.add(lock);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd23a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 })); gl.position.y = 0.8; gl.scale.setScalar(2); g.add(gl);
    const opened = S().chests.includes(key); if (opened) { lidP.rotation.x = -1.9; gl.visible = false; }
    scene.add(g); R.chests.push({ g, lidP, gl, key, loot, open: opened, t: 0 });
  }
  function openChest(c) {
    if (c.open) return; c.open = true; const s = S(); s.chests.push(c.key); if (s.chests.length > 4000) s.chests.splice(0, 1000);
    const l = c.loot; let msg = '';
    if (l.syn) { s.syn += l.syn; msg = `+${l.syn} SYN ◈`; }
    if (l.potions) { s.potions += l.potions; msg += (msg ? ' · ' : '') + `+${l.potions} Heart Potion 🧪`; }
    if (l.hearts) { s.bank += l.hearts; msg += (msg ? ' · ' : '') + `+${l.hearts} broken hearts 💔`; }
    ctx.persist(); drawBar(); ctx.sfx('win'); ctx.burst(c.g.position.clone().setY(c.g.position.y + 1), 0xffd23a, 26, 5); ctx.toast('Treasure! ' + msg, 2.2);
    R.used.chest = true; gainXp(8); ctx.onChest && ctx.onChest(s.chests.length);
  }
  function updateProps(dt, t) {
    R.near = null;
    if (R.merchant) { const m = R.merchant; m.lantern.rotation.z = Math.sin(t * 2) * 0.12; m.sign.position.y = 2.5 + Math.sin(t * 3) * 0.1; const to = P.pos.clone().sub(m.g.position); m.g.rotation.y = Math.atan2(to.x, to.z);
      if (to.length() < 2.6) R.near = { kind: 'shop' }; }
    for (const c of R.chests) { if (c.open) { if (c.lidP.rotation.x > -1.9) c.lidP.rotation.x -= dt * 5; c.gl.visible = false; continue; } c.gl.material.opacity = 0.35 + Math.sin(t * 3) * 0.15;
      if (!R.near && c.g.position.distanceTo(P.pos) < 2) R.near = { kind: 'chest', c }; }
    const LL = ctx.getL(); if (!R.near && LL && LL.acts) for (const a of LL.acts) if ((!a.used || a.repeat) && Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) < a.r && Math.abs(a.pos.y - P.pos.y) < 1) { R.near = { kind: 'act', a }; break; }
    const show = R.near && G.state === 'play';
    prompt.style.display = show ? 'block' : 'none';
    if (show) prompt.textContent = R.near.kind === 'act' ? (ctx.isTouch ? 'TAP: ' : 'E · ') + R.near.a.label : R.near.kind === 'shop' ? (ctx.isTouch ? 'TAP: MERCHANT 🏮' : 'E · MERCHANT 🏮') : (ctx.isTouch ? 'TAP: OPEN CHEST' : 'E · OPEN CHEST');
  }
  function interact() { if (!R.near || G.state !== 'play') return false; if (R.near.kind === 'shop') openShop(); else if (R.near.kind === 'act') { const a = R.near.a; a.used = true; const m = a.fn(); if (m) { ctx.toast(m, 2.6); ctx.sfx('gate'); } } else openChest(R.near.c); return true; }
  prompt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); interact(); });

  // ---------- shop UI ----------
  const shop = document.createElement('div'); shop.className = 'rpgCard'; shop.id = 'shopCard'; stage.appendChild(shop);
  let tab = 'trade', shopPrev = 'play';
  function openShop() { shopPrev = G.state; G.state = 'shop'; drawShop(); shop.classList.add('show'); setVisible(false); ctx.sfx('gate'); R.used.shop = true; }
  function closeShop() { shop.classList.remove('show'); G.state = shopPrev === 'shop' ? 'play' : shopPrev; setVisible(true); drawBar(); }
  function spend(n) { const s = S(); if (s.syn < n) { ctx.toast(`Not enough SYN (need ${n})`, 1.4); ctx.sfx('hurt'); return false; } s.syn -= n; return true; }
  function drawShop() {
    const s = S(); const W = WEAPONS;
    let rows = '';
    if (tab === 'trade') {
      rows = `<p>Trade your broken hearts for <b class="bal">SYN coin</b>. Fixed rate: <b class="bal">${RATE} 💔 = 1 ◈ SYN</b>.</p>
      <div class="row"><span class="ic">💔</span><span class="tx">You carry <b>${s.bank}</b> broken hearts<small>Hearts you collect (and mob drops) go here.</small></span></div>
      <div class="row"><span class="ic">◈</span><span class="tx">Trade ${RATE} 💔 → 1 SYN</span><button data-a="t1" ${s.bank < RATE ? 'disabled' : ''}>TRADE</button></div>
      <div class="row"><span class="ic">◈</span><span class="tx">Trade all → ${Math.floor(s.bank / RATE)} SYN</span><button data-a="tall" ${s.bank < RATE ? 'disabled' : ''}>TRADE ALL</button></div>`;
    } else if (tab === 'items') {
      rows = `<div class="row"><span class="ic">🧪</span><span class="tx">Heart Potion <small>Mends 2 hearts. You have ${s.potions}.</small></span><button data-a="potion">2 ◈</button></div>`;
      for (const [id, c] of Object.entries(CARDS)) if (c.price && c.kind !== 'item' && (!c.who || c.who === who())) rows += `<div class="row"><span class="ic">${c.icon}</span><span class="tx">${c.name} card<small>${c.desc}</small></span>${s.cards.includes(id) ? '<button disabled>OWNED</button>' : `<button data-a="card:${id}">${c.price} ◈</button>`}</div>`;
    } else if (tab === 'weapons') {
      for (const [id, w] of Object.entries(W)) { if (w.line !== who()) continue; const lv = s.weapons[id]; const eq = s.weapon === id;
        rows += `<div class="row"><span class="ic">${w.icon}</span><span class="tx">${w.name} ${lv ? `· Lv ${lv}/10` : ''}<small>${w.desc} Damage ${weaponDmg(id, lv || 1)}${lv && lv < 10 ? ` → ${weaponDmg(id, lv + 1)}` : ''}.</small></span>
        ${!lv ? `<button data-a="buy:${id}">BUY ${w.price} ◈</button>` : `${eq ? '<button disabled>EQUIPPED</button>' : `<button data-a="eq:${id}">EQUIP</button>`}${lv < 10 ? `<button data-a="up:${id}">UP ${upCost(lv)} ◈</button>` : '<button disabled>MAX</button>'}`}</div>`; }
    } else {
      const lv = s.armor; rows = `<div class="row"><span class="ic">🛡</span><span class="tx">${ARMOR_NAME} · Lv ${lv}/10<small>Blocks ${Math.round(armorDef(lv) * 100)}% of hits · +${armorHearts(lv)} max hearts (at Lv 4, 7, 10).${lv < 10 ? ` Next: ${Math.round(armorDef(lv + 1) * 100)}% / +${armorHearts(lv + 1)}.` : ''}</small></span>${lv < 10 ? `<button data-a="armor">UP ${armorCost(lv)} ◈</button>` : '<button disabled>MAX</button>'}</div>`;
    }
    shop.innerHTML = `<div class="in"><h2>🏮 THE MERCHANT</h2><div>“Hearts for coin, coin for strength. Fair trades only.”</div>
      <div style="margin-top:6px">Balance: <b class="bal">◈ ${s.syn} SYN</b> · 💔 ${s.bank}</div>
      <div class="tabs">${['trade', 'items', 'weapons', 'armor'].map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">${t.toUpperCase()}</button>`).join('')}</div>${rows}
      <div style="margin-top:10px;text-align:right"><button data-a="close">LEAVE (Esc)</button></div></div>`;
  }
  shop.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const s = S();
    if (b.dataset.tab) { tab = b.dataset.tab; drawShop(); return; }
    const a = b.dataset.a; if (!a) return;
    if (a === 'close') { closeShop(); return; }
    if (a === 't1' && s.bank >= RATE) { s.bank -= RATE; s.syn++; ctx.sfx('heart'); R.used.trade = true; }
    if (a === 'tall' && s.bank >= RATE) { const n = Math.floor(s.bank / RATE); s.bank -= n * RATE; s.syn += n; ctx.sfx('win'); R.used.trade = true; ctx.toast(`Traded for ${n} SYN`, 1.4); }
    if (a === 'potion' && spend(2)) { s.potions++; ctx.sfx('pack'); R.used.buy = true; }
    if (a.startsWith('card:')) { const id = a.slice(5); if (spend(CARDS[id].price)) { s.cards.push(id); const e = s.hotbar.indexOf(null); if (e >= 0) s.hotbar[e] = id; ctx.toast(`${CARDS[id].name} card unlocked`, 1.6); R.used.buy = true; } }
    if (a.startsWith('buy:')) { const id = a.slice(4); if (spend(WEAPONS[id].price)) { s.weapons[id] = 1; ctx.toast(`${WEAPONS[id].name} bought. Equip it!`, 1.6); R.used.buy = true; } }
    if (a.startsWith('eq:')) { s.weapon = a.slice(3); ctx.sfx('gate'); R.used.equip = true; }
    if (a.startsWith('up:')) { const id = a.slice(3); const lv = s.weapons[id]; if (lv < 10 && spend(upCost(lv))) { s.weapons[id] = lv + 1; ctx.sfx('win'); popup(`${WEAPONS[id].icon} LEVEL UP!`, `${WEAPONS[id].name} Lv ${lv + 1} · damage ${weaponDmg(id, lv + 1)}`); R.used.upgrade = true; R.used.buy = true; } }
    if (a === 'armor') { const lv = s.armor; if (lv < 10 && spend(armorCost(lv))) { s.armor = lv + 1; ctx.sfx('win'); popup('🛡 LEVEL UP!', `${ARMOR_NAME} Lv ${lv + 1} · blocks ${Math.round(armorDef(lv + 1) * 100)}%`); R.used.upgrade = true; R.used.buy = true; ctx.onArmor && ctx.onArmor(); } }
    ctx.persist(); drawShop(); drawInfo();
  });

  // ---------- cards panel (drag a card onto a slot, or tap card then tap slot; tap two slots to swap) ----------
  const cp = document.createElement('div'); cp.className = 'rpgCard'; cp.id = 'cardsPanel'; stage.appendChild(cp);
  let cpPrev = 'play';
  function openCards() { if (G.state !== 'play' && G.state !== 'paused') return; cpPrev = G.state; if (G.state === 'play') G.state = 'shop'; R.selCard = R.selSlot = null; drawCards(); cp.classList.add('show'); }
  function closeCards() { cp.classList.remove('show'); if (G.state === 'shop') G.state = cpPrev; drawBar(); }
  function drawCards() {
    const s = S();
    const W = WEAPONS[s.weapon], wl = s.weapons[s.weapon];
    cp.innerHTML = `<div class="in"><h2>🂠 CARDS & GEAR</h2>
      <div class="row"><span class="ic">${W.icon}</span><span class="tx">${W.name} · Lv ${wl}/10<small>Damage ${weaponDmg(s.weapon, wl)} · reach ${W.range} m · owned: ${Object.keys(s.weapons).filter(k => WEAPONS[k] && WEAPONS[k].line === who()).map(k => WEAPONS[k].icon + s.weapons[k]).join(' ')} · adventurer Lv ${lvlInfo().lv}</small></span></div>
      <div class="row"><span class="ic">🛡</span><span class="tx">${ARMOR_NAME} · Lv ${s.armor}/10<small>Blocks ${Math.round(armorDef(s.armor) * 100)}% of hits · +${armorHearts(s.armor)} max hearts</small></span></div>
      <div class="row"><span class="ic">◈</span><span class="tx"><b class="bal">${s.syn} SYN</b> · 💔 ${s.bank} · 🧪 ${s.potions}<small>Trade hearts at a merchant: ${RATE} 💔 = 1 SYN</small></span></div><div class="small">${ctx.isTouch ? 'Tap a card, then tap a slot. Tap two slots to swap them. Tap a slot then CLEAR to empty it.' : 'Drag a card onto a slot (or click card, then slot). Drag or click two slots to swap. Keys 1-8 use a slot.'}</div>
      <div style="margin-top:8px"><b>Hotbar</b></div><div class="grid slots">${s.hotbar.map((id, i) => `<button class="hs ${R.selSlot === i ? 'sel' : ''}" draggable="true" data-slot="${i}" title="${id ? CARDS[id].name : 'empty'}">${id ? CARDS[id].icon : '<span style="opacity:.4">' + (i + 1) + '</span>'}</button>`).join('')}</div>
      <div><b>Unlocked cards</b></div><div class="grid">${s.cards.filter(id => CARDS[id] && (!CARDS[id].who || CARDS[id].who === who())).map(id => `<button class="hs ${R.selCard === id ? 'sel' : ''}" draggable="true" data-card="${id}" title="${CARDS[id].name}">${CARDS[id].icon}</button>`).join('')}</div>
      ${s.cards.filter(id => CARDS[id] && (!CARDS[id].who || CARDS[id].who === who())).map(id => `<div class="row"><span class="ic">${CARDS[id].icon}</span><span class="tx">${CARDS[id].name}${CARDS[id].cd ? ` · ${CARDS[id].cd}s cooldown` : ''}<small>${CARDS[id].desc}</small></span></div>`).join('')}
      <div style="margin-top:10px;text-align:right">${R.selSlot !== null ? '<button data-a="clear">CLEAR SLOT</button> ' : ''}<button data-a="close">DONE</button></div></div>`;
  }
  function place(card, slot) { const s = S(); const prev = s.hotbar.indexOf(card); if (prev >= 0 && prev !== slot) s.hotbar[prev] = s.hotbar[slot]; s.hotbar[slot] = card; ensureStrike(); ctx.persist(); R.used.slot = true; }
  function swap(a, b) { const s = S(); [s.hotbar[a], s.hotbar[b]] = [s.hotbar[b], s.hotbar[a]]; ctx.persist(); R.used.slot = true; }
  function ensureStrike() { const s = S(); if (!s.hotbar.includes('strike')) { const e = s.hotbar.indexOf(null); s.hotbar[e >= 0 ? e : 0] = 'strike'; } }
  cp.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'close') { closeCards(); return; }
    if (b.dataset.a === 'clear') { const s = S(); if (R.selSlot !== null) { s.hotbar[R.selSlot] = null; ensureStrike(); ctx.persist(); } R.selSlot = null; drawCards(); return; }
    if (b.dataset.card) { R.selCard = R.selCard === b.dataset.card ? null : b.dataset.card; R.selSlot = null; drawCards(); return; }
    if (b.dataset.slot !== undefined) { const i = +b.dataset.slot;
      if (R.selCard) { place(R.selCard, i); R.selCard = null; } else if (R.selSlot !== null && R.selSlot !== i) { swap(R.selSlot, i); R.selSlot = null; } else R.selSlot = R.selSlot === i ? null : i;
      drawCards(); }
  });
  cp.addEventListener('dragstart', e => { const b = e.target.closest('button'); if (!b) return; e.dataTransfer.setData('text/plain', b.dataset.card ? 'c:' + b.dataset.card : 's:' + b.dataset.slot); });
  cp.addEventListener('dragover', e => { if (e.target.closest('[data-slot]')) e.preventDefault(); });
  cp.addEventListener('drop', e => { const b = e.target.closest('[data-slot]'); if (!b) return; e.preventDefault(); const d = e.dataTransfer.getData('text/plain'); const i = +b.dataset.slot;
    if (d.startsWith('c:')) place(d.slice(2), i); else if (d.startsWith('s:')) swap(+d.slice(2), i); drawCards(); });

  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (shop.classList.contains('show') || cp.classList.contains('show')) { if (e.code === 'Escape') { e.stopImmediatePropagation(); shop.classList.contains('show') ? closeShop() : closeCards(); } return; }
  }, true);

  // ---------- level setup ----------
  function setupLevel(L, n, d) {
    clearMobs(); R.cds = {}; R.used = {};
    if (!L) return;
    const pal = L.theme.palette; const solid = L.theme.ground !== 'void';
    // merchant: training spot, else near the first checkpoint (or the start)
    if (n === 0) buildMerchant(new V3(-5, 0, -112));
    else { const cp0 = L.checkpoints.find(c => !c.arena); const at = cp0 ? cp0.pos.clone().add(new V3(3.2, 0, -1)) : L.start.clone().add(new V3(3, 0, -2.5)); buildMerchant(at); }
    for (const c of L.checkpoints) if (!c.arena && c.pos) { const q = c.pos.clone().add(new V3(2.2, 0, -0.8)); buildShrine(q); }
    if (n === 0) { (L.houseChests || []).forEach((p, i) => buildChest(p.clone(), '0:h' + i, { syn: 3, potions: i % 2, hearts: 5 })); return; }
    // mobs: on solid ground along the route; void worlds use heart spots (mostly bats)
    const count = Math.min(ctx.Q.low ? 7 : 11, 2 + Math.round(d * 8) + (n % 3));
    const zs = L.exit ? L.exit.pos.z : (L.arena ? L.arena.gateZ : -100); const z0 = L.start.z - 12, z1 = (L.arena ? L.arena.gateZ + 4 : zs + 6);
    const rng = (k) => { const x = Math.sin(n * 91.7 + k * 12.9898) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < count; i++) {
      const r = rng(i); const type = !solid ? (r < 0.7 ? 'bat' : 'blob') : (r < 0.45 ? 'blob' : r < 0.78 ? 'bat' : 'brute');
      if (type === 'brute' && d < 0.25) continue;
      let pos;
      if (true) { for (let k = 0; k < 6 && !pos; k++) { const q = new V3((rng(i + 50 + k * 7) - 0.5) * 8, 0, z0 + (z1 - z0) * ((i + 0.5 + (k ? rng(i + k) - 0.5 : 0)) / count)); if (freeSpot(L, q)) pos = q; } if (!pos) continue; }
      else { const sl = L.heartSlots[Math.floor(rng(i + 7) * L.heartSlots.length)]; if (!sl) continue; pos = sl.p.clone(); pos.y = Math.max(0, pos.y - 1); }
      if (!pos) continue; if (L.arena && pos.z < L.arena.gateZ + 2) continue;
      if (pos.distanceTo(L.start) < 7) continue;
      spawnMob(type, pos, pal, d);
    }
    // mob camps: a pack of shadows around each campfire (they guard it and chase you out into the open)
    for (const cp of L.camps || []) { const k = Math.min(cp.n, ctx.Q.low ? 4 : 6);
      for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 + 0.4; const r = cp.r * (0.55 + rng(i + cp.id) * 0.4); const q = new V3(cp.x + Math.cos(a) * r, 0, cp.z + Math.sin(a) * r); if (solid && !freeSpot(L, q)) { q.x = cp.x + Math.cos(a) * 1.6; q.z = cp.z + Math.sin(a) * 1.6; }
        const type = !solid ? (i % 3 === 2 ? 'blob' : 'bat') : (i === 0 && d > 0.35 ? 'brute' : i % 3 === 2 ? 'bat' : 'blob'); const m = spawnMob(type, q, pal, d); m.camp = cp.id; m.cfg = Object.assign({}, m.cfg, { aggro: m.cfg.aggro + 2 }); } }
    // chests (exploration): one in every side pocket, plus 1-2 off the path
    let ci = 0; const loot = (i) => ({ syn: 1 + Math.floor(d * 4) + (rng(i + 60) < 0.3 ? 2 : 0), potions: rng(i + 70) < 0.35 ? 1 : 0, hearts: rng(i + 80) < 0.5 ? 5 : 0 });
    for (const pk of L.pockets || []) { if (L.arena && pk.z < L.arena.gateZ) continue; buildChest(new V3(pk.x, pk.y, pk.z), n + ':' + ci, loot(ci)); ci++;
      if (rng(ci + 90) < 0.6 + d * 0.4) spawnMob(solid ? (rng(ci + 91) < 0.3 + d * 0.3 ? 'brute' : 'blob') : 'bat', new V3(pk.x - pk.s * 1.5, pk.y, pk.z + 2), pal, d); }
    const nc = 1 + (n % 3 === 0);
    for (let i = 0; i < nc; i++) { const key = n + ':x' + i; const side = i % 2 ? 1 : -1;
      let pos; if (true) pos = new V3(side * (7 + rng(i + 30) * 2.5), 0, z0 + (z1 - z0) * (0.3 + i * 0.3 + rng(i + 40) * 0.1)); if (pos && !freeSpot(L, pos)) pos.x = side * 9.5;
      else { const hs = L.hiddenSlots[i] || (L.heartSlots[i * 3] && L.heartSlots[i * 3].p); if (!hs) continue; pos = hs.clone(); pos.y = Math.max(0, pos.y - 0.9); pos.x += 0.8; }
      buildChest(pos, key, loot(i + 20)); }
  }
  // a mob spot must be on open floor: not in a hazard pool and not inside a block
  function freeSpot(L, q) {
    if (L.theme.ground === 'void' && !L.colliders.some(c => Math.abs(c.max.y) < 0.05 && q.x > c.min.x + 0.5 && q.x < c.max.x - 0.5 && q.z > c.min.z + 0.5 && q.z < c.max.z - 0.5)) return false; // void: only on a crystal floor
    if (L.hazards.some(z => q.x > z.minX - 1 && q.x < z.maxX + 1 && q.z > z.minZ - 1 && q.z < z.maxZ + 1)) return false;
    return !L.colliders.some(c => q.x > c.min.x - 0.8 && q.x < c.max.x + 0.8 && q.z > c.min.z - 0.8 && q.z < c.max.z + 0.8 && c.max.y > 0.3 && c.min.y < 2);
  }
  // spawn a single training mob / extra mobs on demand
  const spawnAt = (type, pos, pal, d = 0) => spawnMob(type, pos, pal, d);

  function updateBuffs() {
    const on = shielded();
    if (on && !R.shieldFx) { R.shieldFx = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(R.shieldFx); }
    if (R.shieldFx) { R.shieldFx.visible = on; if (on) { R.shieldFx.position.copy(P.pos).setY(P.pos.y + 0.95); R.shieldFx.scale.setScalar(1 + Math.sin(G.time * 10) * 0.04); } }
  }
  function update(dt, t) { updateBuffs(); updateShrines(dt, t);
    if (R.lock) { if (R.lock.dead) setLock(null); else { const lp = R.lock.g.position; lockRing.position.set(lp.x, (R.lock.cfg.fly ? R.lock.home.y : lp.y) + 0.06, lp.z); lockRing.rotation.z += dt * 3; } } if (G.state === 'play' || G.state === 'cut' || G.state === 'win') updateMobs(dt, t); updateFx(dt); updateProps(dt, t); tickBar(); }
  ctx.persist(); drawBar();
  function nearestDrop(p, maxD) { let b = null, bd = maxD; for (const d of R.drops) { const dd = d.obj.position.distanceTo(p); if (dd < bd) { bd = dd; b = d; } } return b; }
  function nearestFoe(p, maxD) { let b = null, bd = maxD; for (const m of R.mobs) { if (m.dead) continue; const dd = m.g.position.distanceTo(p); if (dd < bd) { bd = dd; b = m; } } return b; }
  const campCleared = (id) => { const ms = R.mobs.filter(m => m.camp === id); return !ms.length || ms.every(m => m.dead); };
  const weaponInfo = () => { const s = S(); const W = WEAPONS[s.weapon]; return { icon: W.icon, name: W.name, lv: s.weapons[s.weapon] || 1, owned: Object.keys(s.weapons).filter(k => WEAPONS[k] && WEAPONS[k].line === who()).map(k => WEAPONS[k].icon + ' ' + WEAPONS[k].name + ' ' + s.weapons[k]).join(', ') }; };
  return { campCleared, weaponInfo, level: lvlInfo, gainXp, starterWeapon: () => STARTER[who()], calmed: () => G.time < R.buff.calm, nearestDrop, nearestFoe, setLock, cycleLock, get lock() { return R.lock; }, popup, unlockCard, bossCard, speedMul, shielded, update, setupLevel, clearMobs, useSlot, useCard, headbutt, interact, openShop, openCards, closeShop, closeCards, drawBar, drawInfo, setVisible, blocks, extraHearts, nearestMob, spawnAt, damageMob, dmgNum,
    get mobs() { return R.mobs; }, get used() { return R.used; }, get kills() { return R.kills; }, get merchant() { return R.merchant; }, get chests() { return R.chests; },
    isOpen: () => shop.classList.contains('show') || cp.classList.contains('show') };
}
