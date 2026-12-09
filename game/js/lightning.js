// ATTACK 2: the Lightning Bolt (owner 2026-12-09 1:49 AM PT: "where you unlock your second attack - a lightning bolt that strikes targets").
// Unlocked deep in the underground under the meadow (js/cave.js, Storm Sanctum). Save: s.flags.lightning + card 'lightning' in hotbar slot 2.
// Keys: G (keyboard), hotbar 2 (1/2 keys, RT+Y / R2+△ on a pad), the BOLT button on touch.
// Auto-targets the nearest enemy or practice target in front of you within 18 m, strikes it (sky bolt outdoors, hand bolt underground),
// then jumps to one more foe within 6 m for half damage. GPU: one unit box drawn as thin instances (1 draw call), no lights, a CSS flash.
import { G, glowMat } from './gfx.js';
import { FX } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { Input } from './input.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const flat = v => V3(v.x, 0, v.z);
export const BOLT = { range: 18, cone: 0.15, dmg: 26, chain: 6 };

let bolt = null, flashEl = null, hideT = 0;
function boltMesh() {
  if (bolt && !bolt.isDisposed()) return bolt;
  const m = B.MeshBuilder.CreateBox('lightningBolt', { size: 1 }, G.scene); m.material = glowMat('lightningM', '#cfe9ff', 3.2); m.material.fogEnabled = false; m.isPickable = false;
  m.thinInstanceSetBuffer('matrix', new Float32Array(48 * 16), 16, false); m.thinInstanceCount = 0; m.alwaysSelectAsActiveMesh = true; m.setEnabled(false); bolt = m;
  if (!boltMesh._obs) boltMesh._obs = G.scene.onBeforeRenderObservable.add(() => { if (!bolt || bolt.isDisposed() || !bolt.isEnabled()) return; hideT -= G.engine.getDeltaTime() / 1000; bolt.visibility = hideT > 0.09 ? 1 : (Math.random() < 0.5 ? 1 : 0); if (hideT <= 0) bolt.setEnabled(false); });
  return m;
}
// a jagged line a -> b as box segments
function jag(a, b, segs, amp, out) {
  const pts = [a]; const d = b.subtract(a); const L = d.length(); const side = V3(-d.z, 0, d.x).normalize(); const up = B.Vector3.Cross(d, side).normalize();
  for (let i = 1; i < segs; i++) { const k = i / segs; const o = (1 - Math.abs(k - 0.5) * 2) * amp + amp * 0.3; pts.push(a.add(d.scale(k)).add(side.scale((Math.random() - 0.5) * o * 2)).add(up.scale((Math.random() - 0.5) * o))); }
  pts.push(b);
  for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; const v = q.subtract(p); const len = v.length(); if (len < 0.01) continue;
    const yaw = Math.atan2(v.x, v.z), pitch = -Math.asin(Math.max(-1, Math.min(1, v.y / len))); const w = L > 6 ? 0.22 : 0.12;
    out.push(B.Matrix.Compose(V3(w, w, len + 0.04), B.Quaternion.RotationYawPitchRoll(yaw, pitch, 0), p.add(q).scale(0.5))); }
  return pts;
}
function flash(under) {
  if (!flashEl) { flashEl = document.createElement('div'); flashEl.id = 'boltFlash'; flashEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:25;background:radial-gradient(circle at 50% 40%,rgba(220,240,255,.55),rgba(120,160,255,.18) 60%,rgba(0,0,0,0));opacity:0;transition:opacity .25s ease-out'; document.body.appendChild(flashEl); }
  if (document.body.classList.contains('reduce-motion')) return;
  flashEl.style.transition = 'none'; flashEl.style.opacity = under ? '0.6' : '1'; void flashEl.offsetWidth; flashEl.style.transition = 'opacity .3s ease-out'; flashEl.style.opacity = '0';
}
// the target in front: camera forward when the player is not moving, else his facing; nearest wins, favouring what is centred
export function pickBoltTarget(g, range = BOLT.range) {
  const p = g.player.pos; const f = g.cam && g.cam.mode !== 'over' ? g.cam.forward() : V3(Math.sin(g.player.yaw), 0, Math.cos(g.player.yaw));
  const lt = g.player.lockTarget; if (lt && lt.alive !== false && B.Vector3.Distance(flat(lt.pos), flat(p)) < range) return lt;
  let best = null, bs = 1e9;
  for (const e of g.allTargets()) { if (!e.pos || e.boltImmune) continue; if (Math.abs(e.pos.y - p.y) > 8) continue; const d = flat(e.pos.subtract(p)); const L = d.length(); if (L > range) continue;
    const dot = L > 0.01 ? B.Vector3.Dot(d.scale(1 / L), f) : 1; const dotP = L > 0.01 ? B.Vector3.Dot(d.scale(1 / L), V3(Math.sin(g.player.yaw), 0, Math.cos(g.player.yaw))) : 1;
    if (Math.max(dot, dotP) < BOLT.cone) continue; const sc = L * (1.6 - Math.max(dot, dotP)); if (sc < bs) { bs = sc; best = e; } }
  return best;
}
// returns false (no cooldown) when nothing is in range
export function castLightning(g) {
  const s = g.s; if (!s.flags.lightning) { UI.toast('⚡ The Lightning Bolt is still asleep, deep under the meadow.'); return false; }
  const t = pickBoltTarget(g);
  if (!t) { UI.toast('No target in front of you (18 m)'); Audio.sfx('warn'); return false; }
  const p = g.player; const d = t.pos.subtract(p.pos); p.a.setYaw(Math.atan2(d.x, d.z)); p.a.attack(2.4); g.attacking = 0.25;
  const under = !!(g.world && g.world.cave && g.world.cave.under(p.pos.y));
  const hit = t.pos.add(V3(0, (t.h || 0.8), 0)); const hand = p.pos.add(V3(Math.sin(p.yaw) * 0.35, 1.45, Math.cos(p.yaw) * 0.35));
  const mats = [];
  if (under) jag(hand, hit, 9, 0.5, mats); else { jag(hit.add(V3((Math.random() - 0.5) * 3, 13, (Math.random() - 0.5) * 3)), hit, 11, 0.9, mats); jag(hand, hand.add(V3(0, 0.9, 0)), 3, 0.12, mats); }
  // chain to one more
  let second = null; for (const e of g.allTargets()) { if (e === t || !e.pos || e.alive === false || e.onHit) continue; if (B.Vector3.Distance(e.pos, t.pos) < BOLT.chain && (!second || B.Vector3.Distance(e.pos, t.pos) < B.Vector3.Distance(second.pos, t.pos))) second = e; }
  if (second) jag(hit, second.pos.add(V3(0, second.h || 0.8, 0)), 6, 0.35, mats);
  const m = boltMesh(); const buf = new Float32Array(Math.max(1, mats.length) * 16); mats.slice(0, 48).forEach((x, i) => x.copyToArray(buf, i * 16));
  m.thinInstanceSetBuffer('matrix', buf, 16, false); m.thinInstanceRefreshBoundingInfo(false); m.setEnabled(true); hideT = 0.28;
  const dmg = BOLT.dmg * g.dmgMul() * (g.cheats && g.cheats.SONICBOOM ? 2 : 1);
  g.damage(t, dmg, { lightning: true, magic: true, kb: 5, stun: 0.6 }); if (second) g.damage(second, dmg * 0.5, { lightning: true, magic: true, kb: 3, stun: 0.4 });
  FX.burst(hit, '#cfe9ff', 26, { min: 0.05, max: 0.16 }); FX.ring(t.pos, 2.2, '#8fd0ff', 0.4); FX.floatText('⚡', hit.add(V3(0, 0.7, 0)), 'cyan big');
  Audio.sfx('zap'); setTimeout(() => Audio.sfx('thunder'), under ? 40 : 160); g.cam.shake(0.12); Input.rumble(0.7, 0.9, 140); flash(under);
  g.emit('lightning', t); return true;
}
export function disposeLightning() { if (bolt) { bolt.dispose(); bolt = null; } }
