// The Cat's helper powers (owner 2026-12-04): heart magnet + periodic small heal on LIL SYNN.
// Called once per frame from Game.update (after pickups). Values are documented in README 4.4 and WORKLIST.
import { FX } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const CAT_HEART_RADIUS = 6.0;     // m: loose pickups within this distance of the Cat fly to him and are credited to the player
export const CAT_MAGNET_SPEED = 9.0;     // m/s: how fast a magnetised pickup flies to the Cat
export const CAT_HEAL_INTERVAL = 20;     // s between heals
export const CAT_HEAL_AMOUNT = 0.5;      // hearts per heal (half a heart)
export const CAT_HEAL_RANGE = 10;        // m: the Cat must be this close to LIL SYNN to heal him
// kinds the Cat collects; the yellow bow is a story item and is never magnetised
const KINDS = new Set(['broken', 'pink', 'health', 'potion', 'syn']);

export function catAssist(game, dt) {
  const cat = game.cat, s = game.s, pl = game.player;
  if (!cat || !s || !pl || game.cut || !cat.a.pivot.isEnabled()) return;
  // only once training is over (the mic lesson teaches raising the mic near pink hearts)
  if (!s.trainingDone) return;
  const cp = cat.pos.add(V3(0, 0.3, 0));
  const items = game.pickups.items;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i]; if (!KINDS.has(it.kind) || it.vel) continue;
    const d = B.Vector3.Distance(it.base, cp);
    if (!it.catPull && d > CAT_HEART_RADIUS) continue;
    it.catPull = true;
    if (d < 0.45) { items.splice(i, 1); FX.burst(it.mesh.position, '#ff9ae6', 10, { min: 0.03, max: 0.09 }); game.pickups.take(it, game); if (Math.random() < 0.3) Audio.sfx('meow'); continue; }
    it.base.addInPlace(cp.subtract(it.base).scale(Math.min(1, CAT_MAGNET_SPEED * dt / d)));
  }
  // periodic small heal
  cat._healT = (cat._healT ?? CAT_HEAL_INTERVAL) - dt;
  if (cat._healT <= 0) {
    cat._healT = CAT_HEAL_INTERVAL;
    if (s.hearts > 0 && s.hearts < s.maxHearts && B.Vector3.Distance(cat.pos, pl.pos) < CAT_HEAL_RANGE) {
      s.hearts = Math.min(s.maxHearts, s.hearts + CAT_HEAL_AMOUNT);
      FX.notes(pl.pos.add(V3(0, 1.4, 0)), 6, '#7affc8'); FX.floatText('+½ ❤ 🐾', pl.pos.add(V3(0, 2.2, 0)), ''); Audio.sfx('heart');
      game.emit && game.emit('catHeal'); UI.updateHud();
    }
  }
}
