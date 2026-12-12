// STATUS CORE (owner 2026-12-12 2:49 AM PT "yes, build it with the proposed numbers"; README owner log 114, section 6.4).
// One shared buff / debuff manager for LIL SYNN, the Girl, the Cat, every Enemy and boss targets. Effects + numbers: js/status-data.js.
// Works on any object: Status.apply(o, id, opts). Player / Enemy / Companion prototypes get applyStatus / hasStatus / clearStatus /
// tickStatus / cleanse / dispel through installStatus(). Backward compatible with the 2026-12-11 hook:
//   applyStatus(id, { duration, immunity, onStart, onEnd, tick }) -> true if applied (or refreshed / stacked), false if refused.
//   o.status[id] = { id, t (s left), dur, stacks, ... }, o.statusImmune[id] = s of immunity left, g.emit('status', { id, on, who, type }).
// Rules: hard control (def.hard) never stacks, leaves ST.HARD_IMMUNE s of immunity, and re-applied within ST.HARD_DR_WINDOW s after the
// last one ended lasts ST.HARD_DR[n] as long (a 4th inside the window is refused). Bosses: x ST.BOSS_HARD_MUL and ST.BOSS_HARD_IMMUNE.
// Other effects refresh their timer and add a stack up to def.max; def.at converts at max stacks (Notes -> Off-Key, Stone Skin -> Set
// in Stone). o.statMods is recomputed only when the set changes (no per-frame allocation). Cleanse removes debuffs, dispel removes buffs.
import { STATUS, ST } from './status-data.js';

const ONE = () => ({ speed: 1, dmg: 1, taken: 1, takenPhys: 1, takenMagic: 1, miss: 0, crit: 0, blockMul: 1, block: false, cantAct: false, cantCast: false, cantAttack: false, confuse: false, haze: false, reflectMagic: false, n: 0 });
const isBoss = o => !!(o && (o.boss || o.isBoss || o.big));
const isPlayer = o => !!(o && o.isPlayer);

export const Status = {
  g: null, ui: null,   // the Game and the UI (set by game.js)
  def(id) { return STATUS[id] || null; },
  apply(o, id, opts = {}) {
    if (!o || (o.alive === false)) return false;
    const st = o.status || (o.status = {}), im = o.statusImmune || (o.statusImmune = {}); const def = STATUS[id];
    const known = !!def; const d = def || { type: opts.type || 'debuff' };
    let dur = opts.duration ?? d.dur ?? 1; const cur = st[id];
    if (!known || d.hard) {
      if (cur || (im[id] || 0) > 0) return false;   // hard control never stacks; old hook: refuse while running / immune
      let immunity = opts.immunity ?? (d.hard ? ST.HARD_IMMUNE : 0), drN = 0;
      if (d.hard) { const dr = (o.statusDR || (o.statusDR = {}))[id]; if (dr && (o._stClock || 0) - dr.endAt < ST.HARD_DR_WINDOW) drN = dr.n + 1;
        if (drN >= ST.HARD_DR.length) { im[id] = ST.HARD_IMMUNE; return false; }
        dur *= ST.HARD_DR[drN]; if (isBoss(o)) { dur *= ST.BOSS_HARD_MUL; immunity = ST.BOSS_HARD_IMMUNE; } }
      st[id] = { id, t: dur, dur, stacks: 1, immunity, drN, source: opts.source || null, name: opts.name || null, onEnd: opts.onEnd, tick: opts.tick, tt: 0, hits: d.shieldHits || 0 };
    } else if (cur) {   // refresh + stack
      cur.t = Math.max(cur.t, dur); cur.dur = Math.max(cur.dur, dur); const mx = d.max || 1; const before = cur.stacks;
      cur.stacks = Math.min(mx, cur.stacks + (opts.stacks || 1)); if (d.shieldHits) cur.hits = d.shieldHits;
      if (d.at && cur.stacks >= mx) { this.clear(o, id, true); this._recalc(o); return this.apply(o, d.at, { source: opts.source }) || true; }
      if (cur.stacks !== before) { this._recalc(o); this._emit(o, id, true, d); }
      return true;
    } else {
      st[id] = { id, t: dur, dur, stacks: Math.min(d.max || 1, opts.stacks || 1), immunity: opts.immunity ?? 0, source: opts.source || null, name: opts.name || null, onEnd: opts.onEnd, tick: opts.tick, tt: 0, hits: d.shieldHits || 0 };
      if (d.at && st[id].stacks >= (d.max || 1)) { delete st[id]; return this.apply(o, d.at, { source: opts.source }); }
    }
    this._recalc(o);
    if (isPlayer(o) && o.cancelClick && (d.cantAct || id === 'frozen')) { o.vel && o.vel.setAll(0); o.dashT = 0; o.cancelClick(); }
    opts.onStart && opts.onStart(st[id]); this._emit(o, id, true, d); return true;
  },
  has(o, id) { return !!(o && o.status && o.status[id]); },
  clear(o, id, silent) {
    const e = o && o.status && o.status[id]; if (!e) return; const d = STATUS[id] || {}; delete o.status[id];
    if (e.immunity) (o.statusImmune || (o.statusImmune = {}))[id] = e.immunity;
    if (d.hard) (o.statusDR || (o.statusDR = {}))[id] = { n: e.drN || 0, endAt: o._stClock || 0 };
    this._recalc(o); e.onEnd && e.onEnd(e); if (!silent) this._emit(o, id, false, d);
  },
  // remove up to n debuffs; kind 'potion' removes only effects marked cleanse:'potion' (Heart Potion: Sour Note, Bleed)
  cleanse(o, n = 1, kind = 'any') { let k = 0; if (!o || !o.status) return 0;
    for (const id in o.status) { if (k >= n) break; const d = STATUS[id] || { type: 'debuff' }; if (d.type !== 'debuff' || d.quiet) continue; if (kind === 'potion' && d.cleanse !== 'potion') continue; this.clear(o, id); k++; }
    return k; },
  dispel(o, n = 99) { let k = 0; if (!o || !o.status) return 0; for (const id in o.status) { if (k >= n) break; const d = STATUS[id]; if (!d || d.type !== 'buff') continue; this.clear(o, id); k++; } return k; },
  // a hit landed on o: wake it from Lullaby (breakOnHit). Returns true if a Kind Heart shield ate the hit.
  onHit(o) { if (!o || !o.status) return false; let ate = false;
    for (const id in o.status) { const d = STATUS[id]; if (!d) continue; if (d.breakOnHit) this.clear(o, id);
      else if (d.shieldHits && !ate) { const e = o.status[id]; ate = true; if (--e.hits <= 0) this.clear(o, id); } }
    return ate; },
  tick(o, dt) {
    if (!o) return; o._stClock = (o._stClock || 0) + dt;
    const im = o.statusImmune; if (im) for (const k in im) { im[k] -= dt; if (im[k] <= 0) delete im[k]; }
    const st = o.status; if (!st) return;
    for (const k in st) { const e = st[k]; const d = STATUS[k]; e.t -= dt; e.tick && e.tick(e, dt);
      if (d && (d.regen || d.dot)) { const [amt, every] = d.regen || d.dot; e.tt += dt; if (e.tt >= every) { e.tt -= every; this._hp(o, (d.regen ? amt : -amt) * (d.dot ? e.stacks : 1), k); } }
      if (e.t <= 0) { const cd = d && d.countdown; this.clear(o, k); if (cd) this._ko(o); } }
    if (isPlayer(o) && o._statusFroze && o.statMods && o.statMods.cantAct) o.frozen = true;   // something else unfroze him mid-freeze
  },
  list(o) { return o && o.status ? o.status : null; },
  _recalc(o) {
    const m = o.statMods || (o.statMods = ONE()); Object.assign(m, ONE()); const st = o.status;
    for (const k in st) { const d = STATUS[k]; if (!d) { if (k === 'frozen') m.cantAct = true; continue; } const sN = st[k].stacks || 1; m.n++;
      if (d.speed != null) m.speed *= d.speed; if (d.dmg) m.dmg *= Math.pow(d.dmg, sN); if (d.taken) m.taken *= d.taken;
      if (d.takenPhys) m.takenPhys *= d.takenPhys; if (d.takenMagic) m.takenMagic *= d.takenMagic; if (d.miss) m.miss = Math.max(m.miss, d.miss);
      if (d.crit) m.crit += d.crit; if (d.blockMul) m.blockMul *= d.blockMul;
      for (const f of ['block', 'cantAct', 'cantCast', 'cantAttack', 'confuse', 'haze', 'reflectMagic']) if (d[f]) m[f] = true; }
    if (isPlayer(o)) {   // the old 'frozen' contract: cantAct sets player.frozen, and only clears it if the status set it
      if (m.cantAct && !o._statusFroze) { o._statusFroze = !o.frozen; o.frozen = true; }
      else if (!m.cantAct && o._statusFroze) { o.frozen = false; o._statusFroze = false; }
      if (typeof document !== 'undefined') document.body.classList.toggle('st-haze', m.haze);
    }
  },
  _hp(o, amt, id) { const g = this.g; if (!g) return;
    if (isPlayer(o)) { const s = g.s; if (!s) return; if (amt > 0) { if (s.hearts < s.maxHearts) { s.hearts = Math.min(s.maxHearts, s.hearts + amt); Status.ui && Status.ui.updateHud(); } }
      else if (!g.cut && !(g.cheats && g.cheats.GODMODE)) { s.hearts = Math.max(0, s.hearts + amt); if (g.cheats && g.cheats.INFINITEHEARTS && s.hearts < 0.5) s.hearts = 0.5; Status.ui && Status.ui.updateHud(); if (s.hearts <= 0) g.faded(); }
      g.emit && g.emit('statusTick', { id, amt }); return; }
    if (o.hp != null && o.maxHp) { o.hp = Math.min(o.maxHp, o.hp + amt * 0.08 * o.maxHp); if (o.hp <= 0 && o.die && o.alive !== false) o.die(g); }
  },
  _ko(o) { const g = this.g; if (!g) return; if (isPlayer(o)) { if (g.s && !(g.cheats && g.cheats.GODMODE)) { g.s.hearts = 0; g.faded(); } } else if (o.die && o.alive !== false && !isBoss(o)) { o.hp = 0; o.die(g); } },
  _emit(o, id, on, d) { const g = this.g; g && g.emit && g.emit('status', { id, on, who: o, type: d && d.type }); },
};

// prototype methods (Player keeps its own names; this is the same contract for Enemy / Companion)
export function installStatus(proto) {
  proto.applyStatus = function (id, o) { return Status.apply(this, id, o); };
  proto.hasStatus = function (id) { return Status.has(this, id); };
  proto.clearStatus = function (id) { return Status.clear(this, id); };
  proto.tickStatus = function (dt) { return Status.tick(this, dt); };
  proto.cleanse = function (n, kind) { return Status.cleanse(this, n, kind); };
  proto.dispel = function (n) { return Status.dispel(this, n); };
}

// mob self-buffs from MOB_STATUS (aggro / lowhp / every): called from Enemy.update and the jellybean update
export function mobBuffTick(e, dt, table) {
  if (!table || !table.buffs || !table.buffs.length || e.alive === false) return; const f = e._stF || (e._stF = {});
  for (let i = 0; i < table.buffs.length; i++) { const b = table.buffs[i]; const key = b.id + i;
    if (b.when === 'aggro' && e.state === 'chase' && !f[key]) { f[key] = 1; if (Math.random() < b.chance) Status.apply(e, b.id, { duration: b.dur, source: e.kind }); }
    else if (b.when === 'lowhp' && e.hp < e.maxHp * 0.5 && !f[key]) { f[key] = 1; if (Math.random() < b.chance) Status.apply(e, b.id, { duration: b.dur, source: e.kind }); }
    else if (b.when === 'every' && e.state === 'chase') { f[key] = (f[key] || b.every) - dt; if (f[key] <= 0) { f[key] = b.every; if (Math.random() < b.chance) Status.apply(e, b.id, { duration: b.dur, source: e.kind }); } } }
}

// ---------------- HUD: icon row under the hearts (player) + small icons over the locked mob ----------------
// CSS only (no textures): gold rim = buff, purple rim = debuff, a conic draining ring (--p), stack count. DOM rebuilt only when the
// set of effects changes; otherwise ~10 writes a second of one CSS variable per icon.
export const StatusHUD = {
  _t: 0, _key: '', _mkey: '', row: null, mob: null,
  els() { if (!this.row) { const st = document.querySelector('#hud .stats'); if (!st) return false; this.row = document.createElement('div'); this.row.id = 'stRow'; this.row.className = 'strow'; st.appendChild(this.row);
      this.row.addEventListener('pointerdown', ev => { const it = ev.target.closest('.sti'); if (!it) return; ev.stopPropagation(); this.explain(it.dataset.id); }); }
    if (!this.mob) { const h = document.getElementById('hud'); if (!h) return false; this.mob = document.createElement('div'); this.mob.id = 'stMob'; this.mob.className = 'stmob hidden'; h.appendChild(this.mob); }
    return true; },
  explain(id) { const g = Status.g, p = g && g.player; const e = p && p.status && p.status[id]; const d = STATUS[id]; if (!d || !Status.ui) return;
    Status.ui.toast(`${d.icon} ${(e && e.name) || d.name}${e && e.stacks > 1 ? ' ×' + e.stacks : ''} · ${d.desc}${e ? ' · ' + Math.ceil(e.t) + ' s' : ''}`, 2600); },
  icon(id, e, small) { const d = STATUS[id] || { name: id, type: 'debuff', icon: '•', desc: '' }; const nm = (e.name || d.name);
    return `<div class="sti ${d.type}${small ? ' sm' : ''}" data-id="${id}" title="${nm}: ${d.desc}"><i class="rg" style="--p:${Math.max(0, Math.min(100, e.t / e.dur * 100)).toFixed(0)}%"></i><span class="gl">${d.icon}</span>${e.stacks > 1 ? `<b class="sk">${e.stacks}</b>` : ''}</div>`; },
  update(g, dt) {
    this._t -= dt; if (this._t > 0) return; this._t = 0.1; if (!this.els()) return; const p = g.player; const st = (p && p.status) || {};
    let key = ''; for (const k in st) if (!(STATUS[k] && STATUS[k].quiet)) key += k + (st[k].stacks || 1) + (st[k].name || '') + ',';
    if (key !== this._key) { this._key = key; let h = ''; for (const k in st) if (!(STATUS[k] && STATUS[k].quiet)) h += this.icon(k, st[k]); this.row.innerHTML = h; this.row.classList.toggle('on', !!h); Status.ui && Status.ui.fitTracker && Status.ui.fitTracker(); }
    else if (key) for (const el of this.row.children) { const e = st[el.dataset.id]; if (e) el.firstChild.style.setProperty('--p', Math.max(0, Math.min(100, e.t / e.dur * 100)).toFixed(0) + '%'); }
    // the locked mob (or boss target): its effects in a small row over its head
    const t = p && p.lockTarget; const ms = t && t.alive !== false && t.status; let mkey = '';
    if (ms) for (const k in ms) mkey += k + (ms[k].stacks || 1) + ',';
    if (mkey !== this._mkey) { this._mkey = mkey; let h = ''; if (ms) for (const k in ms) h += this.icon(k, ms[k], true); this.mob.innerHTML = h; }
    if (mkey && g._screenOf) { const sp = g._screenOf(t.pos.add ? t.pos.add(new window.BABYLON.Vector3(0, (t.d && t.d.size ? t.d.size : 1) + 0.9, 0)) : t.pos);
      if (sp) { this.mob.style.transform = `translate3d(${sp.x.toFixed(0)}px,${sp.y.toFixed(0)}px,0)`; this.mob.classList.remove('hidden'); } else this.mob.classList.add('hidden'); }
    else this.mob.classList.add('hidden');
  },
  reset() { this._key = this._mkey = ''; if (this.row) { this.row.innerHTML = ''; this.row.classList.remove('on'); } if (this.mob) this.mob.classList.add('hidden'); },
};
