// MOB MAGIC (2026-12-12, owner 5:42 AM PT "yes some mobs the magic ones will have mp"): magic mobs (MOB_MP in status-data.js) get an
// MP pool and cast one ranged spell that costs MP. At 0 MP they can't cast (they still chase and lunge), so Soul Siphon draining their
// MP shuts their magic off. Muted / Freeze / Fear / Stun stop casting too. Cheap visual: one 2-point glow line that fades in 0.3 s.
import { MOB_MP } from './status-data.js';
import { G } from './gfx.js';

export function mobMpInit(e) { const m = MOB_MP[e.kind]; if (!m) return; e.mp = e.maxMp = m.mp; e.castCd = 1 + Math.random(); }

const bolts = [];
function bolt(from, to, color) {
  const B = window.BABYLON; if (!B || !G.scene) return;
  const l = B.MeshBuilder.CreateLines('mobBolt', { points: [from.add(new B.Vector3(0, 0.2, 0)), to.add(new B.Vector3(0, 1.1, 0))] }, G.scene);
  l.color = B.Color3.FromHexString(color); l.isPickable = false; bolts.push({ l, t: 0.3 });
}
export function mobMagicFx(dt) { for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t -= dt; b.l.alpha = Math.max(0, b.t / 0.3); if (b.t <= 0) { b.l.dispose(); bolts.splice(i, 1); } } }

// called from Enemy.update while chasing. Returns true if it cast this frame.
export function mobCast(e, game, dist, dt, sm, FX) {
  const m = MOB_MP[e.kind]; if (!m || e.mp == null) return false;
  if (m.regen && e.mp < e.maxMp) e.mp = Math.min(e.maxMp, e.mp + m.regen * dt);
  e.castCd -= dt;
  if (e.castCd > 0 || dist > m.range || dist < (e.d.r || 0.4) + 0.9) return false;   // in lunge range it bites instead
  if (sm && (sm.cantCast || sm.cantAct || sm.cantAttack)) return false;
  if (e.mp < m.cost) { if (!e._oomShown && FX) { e._oomShown = true; FX.floatText('NO MP', e.pos.add(new window.BABYLON.Vector3(0, 1, 0)), 'cyan'); } return false; }
  e.mp -= m.cost; e.castCd = m.cd; e.lunge = 0.25; e._oomShown = false;
  bolt(e.pos, game.player.pos, m.color); FX && FX.floatText(m.spell, e.pos.add(new window.BABYLON.Vector3(0, 1.1, 0)), '');
  game.hurt(m.dmg * (sm ? sm.dmg : 1), e.pos, 'magic'); game.emit && game.emit('mobCast', { e, spell: m.spell }); return true;
}
