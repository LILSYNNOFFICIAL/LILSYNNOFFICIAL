// ROAD TO HER: Shadow City driving (realm 4, Levels 124-164). Built 2026-12-13 by Hark (WORKLIST "NEXT (Hark pick 2026-12-09)" part 3;
// README owner log 152; README realm table "Driving and vehicle chases", "Vehicles and driving in Shadow City. Code FAST LANE unlocks vehicles").
// Every number and name here is PROPOSED for the owner to rename / retune.
// - Each Shadow City level has the NEON RIDE parked beside the path at the start: walk up, 'Drive' (E / tap). He rides it with the
//   existing mount system (rewards.js summon / dismount / camera pull-back, mounts.js model, MOUNTS.neonride in rewards-data.js):
//   x2.2 speed, a hit does not knock him out (sturdy); driving into a mob at speed rams it (CAR.ramDmg + knockback). 'Park' gets out and
//   leaves the car where he stopped. Boss fights / cutscenes / indoors put him on foot like any mount.
// - Code FAST LANE unlocks the Neon Ride as a mount (🔊 button) anywhere riding is allowed (game.js applyCodesToState).
// - Drawn with the one car model (mounts.js buildCar: one wheel mesh + 3 instances, 4 small materials, no textures, no lights);
//   the parked car is a second copy of that model in the level (hidden while he drives it), disposed with the level.
import { G } from './gfx.js';
import { Rewards } from './rewards.js';
import { buildCar } from './mounts.js';
import { FX } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const CAR = { id: 'neonride', ramDmg: 30, ramSpeed: 6, ramReach: 2.4, ramCd: 0.8, park: [2.9, 7] };   // PROPOSED

const driving = () => Rewards.mounted() && Rewards.mountId === CAR.id;

// parked car beside the start of the path; w.drive = { spot, park(), ... }
export function buildShadowDrive(game, w, L, P, H) {
  const spot = V3(P.start.x + CAR.park[0], 0, P.start.z + CAR.park[1]); spot.y = H(spot.x, spot.z);
  const D = { spot, yaw: 0, was: false, hits: new Map(), rams: 0 };
  const car = buildCar(w.root); D.car = car;
  D.show = (on = true) => { car.root.position.copyFrom(D.spot); car.root.position.y += 0.06; car.root.rotation.set(0, D.yaw, 0); car.root.setEnabled(on); };
  D.show();
  w.updaters.push(dt => { const g = game, p = g.player; if (!p) return; const on = driving();
    if (D.was && !on) { D.spot.set(p.pos.x + Math.cos(p.a.yaw) * 1.6, 0, p.pos.z - Math.sin(p.a.yaw) * 1.6); D.spot.y = w.groundAt(D.spot.x, D.spot.z); D.yaw = p.a.yaw; D.show(); }   /* got out: the car stays where he stopped */
    if (on && !D.was) car.root.setEnabled(false); D.was = on; if (!on) return;
    const sp = Math.hypot(p.vel.x, p.vel.z); if (sp < CAR.ramSpeed) return; const fx = Math.sin(p.a.yaw), fz = Math.cos(p.a.yaw); const now = G.time || 0;
    for (const e of g.allTargets()) { if (!e.pos || e.alive === false) continue; const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > CAR.ramReach + (e.r || 0.4)) continue;
      if (d > 0.3 && (dx * fx + dz * fz) / d < 0.2) continue; if ((D.hits.get(e) || -9) > now - CAR.ramCd) continue; D.hits.set(e, now); D.rams++;
      g.damage(e, CAR.ramDmg * (g.dmgMul ? g.dmgMul() : 1), { kb: 5, byMount: true }); try { FX.burst(e.pos.add(V3(0, 0.8, 0)), '#ff4fd8', 10, { up: 0.6 }); Audio.sfx('hit'); g.cam && g.cam.shake && g.cam.shake(0.08); } catch (er) {} } });
  w.drive = D; return D;
}

// the two prompts (levels-flow adds them after the level's interactables are reset)
export function driveInteracts(g, w) {
  const D = w.drive; if (!D) return;
  g.addInteract('neonDrive', D.spot, 'Drive the Neon Ride', () => { if (Rewards.summon(g, CAR.id)) { const p = g.player; p.pos.x = D.spot.x; p.pos.z = D.spot.z; p.a.setYaw(D.yaw); D.car.root.setEnabled(false); UI.toast('🚗 Neon Ride: drive into mobs to ram them. Park (E) to get out.', 3600); } }, { verb: 'Drive', r: 2.8, enabled: () => !driving() });
  g.addInteract('neonPark', () => g.player.pos, 'Park the Neon Ride', () => { Rewards.dismount(''); }, { verb: 'Park', r: 50, enabled: driving });
}
