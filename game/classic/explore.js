// LIL SYNN: Broken Hearts — exploration layer: NPCs and their side quests, world memories, landmark obelisks, the journal
// (quest log, memories, chests, bag). Procedural only. Story text lives in story.json (npcs, memories, wanderer).
import * as THREE from 'three';
import { glowTexture } from './world.js?v=20261202p';
import { worldOf, levelInWorld, isBossLevel, TOTAL_LEVELS } from './themes.js?v=20261202p';

const V3 = THREE.Vector3;
export const QUEST_LEVELS = [3, 14, 25, 36]; // levelInWorld values that have a side-quest NPC
export const MEMORY_LEVELS = [9, 27]; // levelInWorld values that hide a world memory
const REWARD_CARDS = ['healingNote', 'speedTempo', 'kindWord', 'bassDrop', 'patience', 'healingNote', 'speedTempo', 'kindWord', 'patience'];

const css = `
#journal{position:absolute;inset:0;z-index:22;display:none;align-items:center;justify-content:center;background:rgba(4,0,12,.82);padding:10px}
#journal.show{display:flex}
#journal .in{width:100%;max-width:500px;max-height:100%;overflow:auto}
#journal .tabs{display:flex;gap:4px;flex-wrap:wrap;margin:6px 0 8px}
#journal .obj{font:800 clamp(12px,3.6cqw,16px) Georgia,serif;color:#ffe7a8;margin:6px 0}
#journal .mem{border-left:2px solid #ff7ab8;padding:4px 10px;margin:6px 0;font-style:italic}
#journal .mem b{font-style:normal;color:#ffd23a;letter-spacing:.08em;font-size:.85em}
#journal .bar{height:8px;border-radius:6px;background:rgba(255,255,255,.1);overflow:hidden;margin:4px 0 8px}
#journal .bar i{display:block;height:100%;background:linear-gradient(90deg,#ffd23a,#ff2fa8)}
#btnJournal{position:relative;pointer-events:auto;min-width:44px;min-height:44px;height:44px;padding:0 .45em;border-radius:12px;font-size:20px;z-index:6;border-color:#ffd88a;box-shadow:0 0 12px rgba(255,190,90,.4)}
`;

export function makeExplore(ctx) {
  // ctx: { scene, stage, P, G, getL, getSave, persist, toast, sfx, burst, story, say(lines, focus, done), RPG, isTouch, objective(), onTrainingFlag(k), Q }
  const { scene, P, G } = ctx; const S = () => ctx.getSave();
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const X = { npcs: [], items: [], memory: null, quest: null, revealed: false, open: false, tab: 'quest' };
  const jb = document.createElement('button'); jb.id = 'btnJournal'; jb.title = 'Journal (L)'; jb.setAttribute('aria-label', 'Journal'); jb.textContent = '📖';
  jb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); openJournal(); }); { const row = document.querySelector('#hud .topBtns'); if (row) row.insertBefore(jb, row.firstChild); else document.getElementById('hud').appendChild(jb); } // J1: journal sits first in the top HUD row (clear of the move stick, minimap and now-playing bar)

  // ---------- NPC model: a hooded traveler in the world's colours (never one of the lead characters) ----------
  function buildNPC(def, pal) {
    const g = new THREE.Group();
    const robeC = def.robe != null ? def.robe : pal[2];
    const robe = new THREE.MeshStandardMaterial({ color: new THREE.Color(robeC).multiplyScalar(0.55), roughness: 0.85, emissive: robeC, emissiveIntensity: 0.12 });
    const skin = new THREE.MeshStandardMaterial({ color: def.skin || 0xc89070, roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.5, 1.45, 12), robe); body.position.y = 0.72; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), skin); head.position.y = 1.62; g.add(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: 0x1a1010 })); e.position.set(s * 0.07, 1.65, 0.18); g.add(e); }
    const hatC = def.hat != null ? def.hat : pal[0];
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 18), new THREE.MeshStandardMaterial({ color: hatC, roughness: 0.8 })); brim.position.y = 1.78; g.add(brim);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 14), brim.material); crown.position.y = 1.99; g.add(crown);
    const arms = []; for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 0.27, 1.3, 0); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.6, 6), robe); a.position.y = -0.3; piv.add(a); piv.rotation.z = s * 0.15; g.add(piv); arms.push(piv); }
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6), new THREE.MeshStandardMaterial({ color: 0x6a4428 })); staff.position.set(0.42, 0.95, 0.1); g.add(staff);
    const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: hatC, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); lamp.position.set(0.42, 1.95, 0.1); lamp.scale.setScalar(0.6); g.add(lamp);
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTex(), transparent: true, depthWrite: false })); mark.position.y = 2.65; mark.scale.setScalar(0.55); g.add(mark);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return { g, arms, mark };
  }
  let _mt = {}; function markTex(ch = '!') { if (_mt[ch]) return _mt[ch]; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.fillStyle = '#2a0a3a'; x.font = 'bold 44px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 32, 35);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_mt[ch] = t); }

  function clear() {
    for (const n of X.npcs) scene.remove(n.g); X.npcs.length = 0;
    for (const it of X.items) scene.remove(it.obj); X.items.length = 0;
    if (X.memory) { scene.remove(X.memory.obj); X.memory = null; }
    X.quest = null; X.revealed = false;
  }
  const story = () => ctx.story() || {};
  const fill = (txt, q) => String(txt || '').replace(/\{item\}/g, q.item).replace(/\{items\}/g, q.items).replace(/\{n\}/g, q.need).replace(/\{name\}/g, q.name);

  // ---------- level setup ----------
  function setupLevel(L, n) {
    clear(); if (!L) return;
    const pal = L.theme.palette; const s = S(); s.quests = s.quests || {};
    L.onObelisk = () => obelisk(L, n);
    if (n === 0) { // training: the Wanderer teaches talking to people
      const sp = L.npcSpots.find(p => p.role === 'wanderer'); if (sp) addNPC({ name: 'THE WANDERER', hat: 0xd8b060, robe: 0x5a8a3a }, new V3(sp.x, 0, sp.z), sp.face, () => talkWanderer(), pal);
      return;
    }
    const w = worldOf(n), k = levelInWorld(n);
    // side quest NPC
    if (QUEST_LEVELS.includes(k) && !isBossLevel(n)) {
      const defs = story().npcs || []; const def = defs[w] || { name: 'A TRAVELER', item: 'lost note', items: 'lost notes' };
      const qi = QUEST_LEVELS.indexOf(k); const kinds = ['find', 'hunt', 'find', L.camps.length ? 'camp' : 'hunt'];
      const q = { id: 'q' + n, kind: kinds[qi], name: def.name, item: def.item || 'lost note', items: def.items || 'lost notes', need: 3, got: 0, state: s.quests['q' + n] === 'done' ? 'done' : 'offer', w, def };
      if (q.kind === 'hunt') q.need = 3 + Math.round(L.d * 3);
      if (q.kind === 'camp') { q.camp = L.camps[0].id; q.need = 1; }
      const sp = L.npcSpots[0] || { x: 4, z: L.start.z - 6, face: 0 };
      X.quest = q; addNPC(def, new V3(sp.x, 0, sp.z), sp.face || 0, () => talkQuest(q), pal);
    }
    // a world memory, waiting at a landmark spot
    if (MEMORY_LEVELS.includes(k)) {
      const mems = (story().memories || [])[w] || []; const mi = MEMORY_LEVELS.indexOf(k); const m = mems[mi];
      const id = `w${w + 1}-${mi + 1}`; const spot = L.memorySpots[0] || (L.pockets[0] && { x: L.pockets[0].x, z: L.pockets[0].z + 1.4 });
      if (m && spot && !(s.memories || []).includes(id)) {
        const g = new THREE.Group(); g.position.set(spot.x, 1.2, spot.z);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.06), new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 0.9, roughness: 0.3 })); g.add(fr);
        const ph = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.43, 0.08), new THREE.MeshStandardMaterial({ color: 0xffd8f0, emissive: 0xff7ab8, emissiveIntensity: 0.7 })); g.add(ph);
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff7ab8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); gl.scale.setScalar(1.8); g.add(gl);
        scene.add(g); X.memory = { obj: g, id, title: m.title, text: m.text, base: 1.2 };
      }
    }
  }
  function addNPC(def, pos, face, talk, pal) {
    const n = buildNPC(def, pal); n.g.position.copy(pos); n.g.rotation.y = face; scene.add(n.g);
    const npc = { ...n, def, pos: pos.clone(), talk, phase: Math.random() * 6 }; X.npcs.push(npc);
    const L = ctx.getL(); L.acts.push({ pos: pos.clone(), r: 2.3, label: 'TALK TO ' + (def.name || 'THEM'), used: false, repeat: true, npc: true, fn: () => { talk(); return null; } });
    return npc;
  }
  function talkWanderer() {
    const lines = (story().wanderer || [{ who: 'THE WANDERER', text: 'Lovely morning. Be gentle with her. Be gentle with you.' }]);
    ctx.say(lines, X.npcs[0] && X.npcs[0].pos, () => { ctx.onTrainingFlag('npc'); const s = S(); if (!s.quests) s.quests = {}; if (!s.quests.wanderer) { s.quests.wanderer = 'done'; s.syn += 2; ctx.persist(); ctx.toast('The Wanderer gives you 2 SYN ◈', 2); ctx.RPG.drawInfo(); } });
  }
  function talkQuest(q) {
    const d = q.def; const at = X.npcs[0] && X.npcs[0].pos; const who = q.name;
    if (q.state === 'done') { ctx.say([{ who, text: fill(d.done || 'Thank you again. Go gently.', q) }], at); return; }
    if (q.state === 'offer') {
      const ask = q.kind === 'find' ? d.askFind : q.kind === 'camp' ? d.askCamp : d.askHunt;
      ctx.say([{ who, text: fill(d.hello || 'Oh! Someone kind, I hope.', q) }, { who, text: fill(ask || 'Could you help me? Find my {n} {items}.', q) }, { who: 'NARRATOR', text: 'Side quest added to your journal.' }], at, () => { q.state = 'active'; startQuest(q); ctx.sfx('gate'); ctx.toast('📖 Side quest: ' + objectiveText(q), 2.6); });
      return;
    }
    if (q.state === 'ready') {
      ctx.say([{ who, text: fill(d.thanks || 'You did it. Thank you.', q) }], at, () => reward(q)); return;
    }
    ctx.say([{ who, text: fill(d.waiting || 'Still out there? Take your time. Patience is a kindness too.', q) }, { who: 'NARRATOR', text: objectiveText(q) }], at);
  }
  function startQuest(q) {
    const L = ctx.getL(); if (!L) return;
    if (q.kind === 'find') { // three glowing keepsakes on open ground, away from the NPC
      const slots = L.heartSlots.filter(h => h.p.y < 1.6).map(h => h.p).sort((a, b) => a.z - b.z); const pick = [];
      for (let i = 0; i < q.need && slots.length; i++) pick.push(slots[Math.floor((i + 0.5) * slots.length / q.need)]);
      for (const p of pick) { const g = new THREE.Group(); g.position.set(p.x + 0.6, 0.9, p.z);
        const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0xffe7a8, emissive: 0xffb020, emissiveIntensity: 1.8 })); g.add(c);
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd23a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); gl.scale.setScalar(1.3); g.add(gl);
        scene.add(g); X.items.push({ obj: g, taken: false, base: 0.9 }); }
      q.need = X.items.length || 1;
    }
    if (q.kind === 'hunt') q.k0 = ctx.RPG.kills;
  }
  function objectiveText(q) {
    if (!q) return '';
    if (q.state === 'done') return `✓ ${q.name}: done`;
    if (q.state === 'ready') return `Return to ${q.name}`;
    if (q.state === 'offer') return `Someone here needs help: talk to ${q.name}`;
    if (q.kind === 'find') return `Find ${q.need} ${q.items} for ${q.name} (${q.got}/${q.need})`;
    if (q.kind === 'camp') return `Clear the shadow camp for ${q.name}`;
    return `Defeat ${q.need} shadows for ${q.name} (${q.got}/${q.need})`;
  }
  function reward(q) {
    const s = S(); s.quests = s.quests || {}; s.quests[q.id] = 'done'; q.state = 'done';
    const syn = 4 + q.w * 2; s.syn += syn; s.potions++; s.xp = (s.xp || 0) + 15;
    const worldDone = Object.keys(s.quests).filter(k => k.startsWith('q') && worldOf(+k.slice(1)) === q.w).length;
    let card = ''; if (worldDone === 1) { const id = REWARD_CARDS[q.w]; if (ctx.RPG.unlockCard(id)) card = ' + a new card'; }
    ctx.persist(); ctx.RPG.drawBar(); ctx.sfx('win'); ctx.RPG.popup('📜 QUEST COMPLETE', `+${syn} SYN · +1 Heart Potion${card}`);
    for (const n of X.npcs) n.mark.material.map = markTex('♥');
  }
  function obelisk(L, n) {
    const s = S(); X.revealed = true; s.bank += 3; ctx.persist(); ctx.RPG.drawInfo();
    ctx.burst && ctx.burst(P.pos.clone().setY(P.pos.y + 1.4), 0x29e0ff, 22, 4);
    const w = n === 0 ? 0 : worldOf(n); const lessons = (story().worlds && story().worlds[w] && story().worlds[w].lessons) || ['The stone remembers you.'];
    const line = lessons[(n * 7) % lessons.length];
    return `The obelisk hums. Every chest nearby glows on your map (+3 💔). Carved in the stone: “${line}”`;
  }

  // ---------- per-frame ----------
  function update(dt, t) {
    const L = ctx.getL(); if (!L) return;
    for (const n of X.npcs) { n.g.position.y = Math.sin(t * 1.6 + n.phase) * 0.02; const to = P.pos.clone().sub(n.g.position); if (to.length() < 7) { const yaw = Math.atan2(to.x, to.z); let df = yaw - n.g.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); n.g.rotation.y += df * Math.min(1, dt * 3); }
      n.arms[0].rotation.x = Math.sin(t * 1.3 + n.phase) * 0.12; n.mark.position.y = 2.65 + Math.sin(t * 3) * 0.08;
      const q = X.quest; n.mark.visible = !q || q.state !== 'active' || q.kind === 'hunt' || q.kind === 'camp' ? !(q && q.state === 'done') || n === X.npcs[0] : false; if (q && q.state === 'ready') n.mark.material.map = markTex('?'); }
    const q = X.quest;
    if (q && q.state === 'active') {
      if (q.kind === 'find') { const c = P.pos.clone(); c.y += 0.9;
        for (const it of X.items) { if (it.taken) continue; it.obj.rotation.y += dt * 2; it.obj.position.y = it.base + Math.sin(t * 3 + it.base) * 0.12;
          if (it.obj.position.distanceTo(c) < 1.3 && G.state === 'play') { it.taken = true; it.obj.visible = false; q.got++; ctx.sfx('heart'); ctx.burst(it.obj.position, 0xffd23a, 14, 3); ctx.toast(`${q.item} found (${q.got}/${q.need})`, 1.6); } }
        if (q.got >= q.need) { q.state = 'ready'; ctx.toast(`Return to ${q.name}`, 2); }
      } else if (q.kind === 'hunt') { q.got = Math.min(q.need, ctx.RPG.kills - (q.k0 || 0)); if (q.got >= q.need) { q.state = 'ready'; ctx.toast(`Return to ${q.name}`, 2); } }
      else if (q.kind === 'camp') { if (ctx.RPG.campCleared(q.camp)) { q.state = 'ready'; ctx.toast(`The camp is clear. Return to ${q.name}`, 2); } }
    }
    const m = X.memory;
    if (m && G.state === 'play') { m.obj.position.y = m.base + Math.sin(t * 2) * 0.08; m.obj.rotation.y = t * 0.8;
      if (m.obj.position.distanceTo(P.pos.clone().setY(P.pos.y + 1.2)) < 1.4) { X.memory = null; m.obj.visible = false; scene.remove(m.obj); gotMemory(m.id, m.title, m.text); } }
  }
  function gotMemory(id, title, text) {
    const s = S(); s.memories = s.memories || []; if (!s.memories.includes(id)) s.memories.push(id); s.memoryText = s.memoryText || {}; s.memoryText[id] = { title, text }; s.xp = (s.xp || 0) + 10; ctx.persist(); ctx.sfx('pack');
    ctx.say([{ who: 'MEMORY · ' + title, text }, { who: 'NARRATOR', text: `Memories found: ${s.memories.length}. Read them in your journal (L).` }], P.pos);
  }

  // ---------- journal ----------
  const jc = document.createElement('div'); jc.id = 'journal'; jc.className = 'rpgCard'; jc.setAttribute('role', 'dialog'); jc.setAttribute('aria-label', 'Journal'); ctx.stage.appendChild(jc);
  let prevState = 'play';
  function openJournal() { if (X.open) return; if (G.state !== 'play' && G.state !== 'paused') return; prevState = G.state; if (G.state === 'play') G.state = 'shop'; X.open = true; draw(); jc.classList.add('show'); ctx.onTrainingFlag('journal', true); ctx.sfx('orb'); }
  function closeJournal() { if (!X.open) return; X.open = false; jc.classList.remove('show'); if (G.state === 'shop') G.state = prevState; }
  function draw() {
    const s = S(); const L = ctx.getL(); const tab = X.tab; let body = '';
    if (tab === 'quest') {
      body += `<div class="kick">CURRENT OBJECTIVE</div><div class="obj">✦ ${ctx.objective()}</div>`;
      if (X.quest) body += `<div class="kick">SIDE QUEST</div><div class="obj" style="color:#9ff">📜 ${objectiveText(X.quest)}</div>`;
      const done = Object.keys(s.quests || {}).filter(k => k.startsWith('q')).length;
      body += `<div class="row"><span class="ic">📜</span><span class="tx">Side quests completed: <b>${done}</b> of ${9 * QUEST_LEVELS.length}<small>Look for travelers with a gold ! above them. Each world's first quest also gives a card.</small></span></div>`;
      const lv = ctx.RPG.level(); body += `<div class="row"><span class="ic">✦</span><span class="tx">Adventurer level <b>${lv.lv}</b><small>${lv.xp} / ${lv.next} XP to the next level · +1 SYN and +3% damage per level</small></span></div><div class="bar"><i style="width:${Math.round(lv.xp / lv.next * 100)}%"></i></div>`;
    } else if (tab === 'memories') {
      const mem = s.memories || []; const txt = s.memoryText || {};
      body += `<div class="kick">MEMORIES FOUND: ${mem.length}</div>` + (mem.length ? mem.map(id => { const m = txt[id] || {}; return `<div class="mem"><b>${(m.title || id).toUpperCase()}</b><br>${m.text || 'A memory from home.'}</div>`; }).join('') : '<p>No memories yet. Look for golden picture frames: eight in the house at home, and more hidden across the nine worlds.</p>');
    } else if (tab === 'chests') {
      const here = ctx.RPG.chests; const open = here.filter(c => c.open).length; const tot = (s.chests || []).length;
      body += `<div class="row"><span class="ic">🧰</span><span class="tx">This area: <b>${open} / ${here.length}</b> chests opened<small>${X.revealed ? 'The obelisk has marked them on your map.' : 'Touch a landmark obelisk to mark every chest on your map.'}</small></span></div>`;
      body += `<div class="row"><span class="ic">🗝</span><span class="tx">All chests opened: <b>${tot}</b><small>Every chest you open is saved, level by level.</small></span></div>`;
    } else {
      const W = ctx.RPG.weaponInfo();
      body += `<div class="kick">BACKPACK</div>
        <div class="row"><span class="ic">💔</span><span class="tx">${s.bank} broken hearts<small>Trade at a merchant: 10 💔 = 1 SYN</small></span></div>
        <div class="row"><span class="ic">◈</span><span class="tx">${s.syn} SYN coin</span></div>
        <div class="row"><span class="ic">🧪</span><span class="tx">${s.potions} Heart Potion${s.potions === 1 ? '' : 's'}</span></div>
        <div class="row"><span class="ic">🔑</span><span class="tx">${(L && L.keysHeld) || 0} gate key${(L && L.keysHeld) === 1 ? '' : 's'} (this area)</span></div>
        <div class="row"><span class="ic">${W.icon}</span><span class="tx">${W.name} · Lv ${W.lv}/10<small>Weapons owned: ${W.owned}</small></span></div>
        <div class="row"><span class="ic">🂠</span><span class="tx">${(s.cards || []).length} cards<small>Arrange them in Cards & Gear (I)</small></span></div>
        <div class="row"><span class="ic">🐾</span><span class="tx">${s.tokens} cat tokens · ${(s.memories || []).length} memories</span></div>`;
    }
    jc.innerHTML = `<div class="in"><h2>📖 JOURNAL</h2><div class="tabs" role="tablist">${[['quest', 'QUESTS'], ['memories', 'MEMORIES'], ['chests', 'CHESTS'], ['bag', 'BACKPACK']].map(([k, l]) => `<button data-tab="${k}" role="tab" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div>${body}<div style="margin-top:10px;text-align:right"><button data-a="close" data-back="1">CLOSE (L / Esc)</button></div></div>`;
  }
  jc.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tab) { X.tab = b.dataset.tab; draw(); ctx.sfx('orb'); return; } if (b.dataset.a === 'close') closeJournal(); });
  addEventListener('keydown', e => { if (!X.open) return; if (e.code === 'Escape' || e.code === 'KeyL') { e.preventDefault(); e.stopImmediatePropagation(); closeJournal(); } }, true);

  return { setupLevel, update, clear, openJournal, closeJournal, journalOpen: () => X.open, toggleJournal: () => (X.open ? closeJournal() : openJournal()),
    get revealed() { return X.revealed; }, get quest() { return X.quest; }, questText: () => objectiveText(X.quest), gotMemory, setJournalVisible: (on) => { jb.style.display = on ? '' : 'none'; } };
}
