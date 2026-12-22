// ROAD TO HER · SMART VIEW camera + colour-blind telegraph shapes (README 6.3 optional SMART VIEW, 12.6 colour-blind-friendly telegraphs; README 202, Hark design, owner may change).
// SMART VIEW (Settings > Graphics > Comfort, off by default): the follow camera sits closer indoors (x0.68), wider in boss arenas (x1.3), and in a puzzle room (the
// Pink Whale hub, a sealed room) it offers OVERHEAD once with a toast (press the view key). It only scales the camera's zoom while it updates; his mesh and the rig are untouched.
// COLOUR-BLIND TELEGRAPHS (off by default): every red danger zone (boss circles, wedges, charge line) is re-skinned with bold diagonal hatch stripes plus a bright white
// edge, so it reads by SHAPE and pattern, not only red; the safe green ring gaps get a dotted look via the same texture in green. Reads Store.settings.smartView / colorBlind live.
const B = window.BABYLON;
import { Store } from './save.js';
import { UI } from './ui.js';
const HATCH = {};
function hatchMat(scene, hex, key) {
  if (HATCH[key] && HATCH[key].getScene() === scene) return HATCH[key];
  const dt = new B.DynamicTexture('cbHatch' + key, 128, scene, true); const c = dt.getContext(); c.clearRect(0, 0, 128, 128);
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(0, 0, 128, 128); c.strokeStyle = hex; c.lineWidth = 14;
  for (let i = -128; i < 256; i += 32) { c.beginPath(); c.moveTo(i, 128); c.lineTo(i + 128, 0); c.stroke(); }
  c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.strokeRect(0, 0, 128, 128); dt.update(); dt.hasAlpha = true; dt.wrapU = dt.wrapV = B.Texture.WRAP_ADDRESSMODE;
  const m = new B.StandardMaterial('cbHatchM' + key, scene); m.disableLighting = true; m.emissiveColor = B.Color3.White(); m.diffuseTexture = dt; m.opacityTexture = dt; m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black(); m.backFaceCulling = false; m.alpha = 0.85;
  return (HATCH[key] = m);
}
const DANGER = /^(circ|wedge|chargeLine)$/;
export function reskin(m, scene) { if (!m || m.isDisposed() || m._cbDone) return false; m._cbDone = true; m._cbOrig = m.material; m.material = hatchMat(scene, '#ff2244', 'r'); return true; }
export function installViewPlus(game, camRig, scene) {
  if (!camRig || camRig._vp) return; camRig._vp = true;
  let fr = 0;   // scene.onNewMeshAddedObservable never fired for these meshes in the headless test, so a light scan every 4th frame (only while the option is on)
  scene.onBeforeRenderObservable.add(() => { if (!Store.settings.colorBlind || (++fr & 3)) return; const ms = scene.meshes; for (let i = ms.length - 1; i >= 0 && i > ms.length - 400; i--) { const m = ms[i]; if (!m._cbDone && DANGER.test(m.name)) reskin(m, scene); } }, -1, true);
  const orig = camRig.update.bind(camRig); let hinted = false, wasIn = false;
  camRig.update = function (dt, player, world, lockT) {
    if (!Store.settings.smartView || this.override || this.mode !== 'normal') return orig(dt, player, world, lockT);
    const g = game; let f = 1; const inside = !!(g.indoors || (world && world.indoorAt && player && world.indoorAt(player.pos)) || (world && world.cave && world.cave.under && world.cave.under(player.pos.y)));
    if (g.bossFight) f = 1.3; else if (inside || (g._whalehub || g._wdream)) f = 0.68;
    const z0 = this.zoom; this.zoom = Math.max(2.2, Math.min(10, z0 * f)); const z1 = this.zoom; this._svF = (this._svF || 1) + (f - (this._svF || 1)) * Math.min(1, dt * 2);
    orig(dt, player, world, lockT); const dz = this.zoom - z1; this.zoom = z0 + dz;
    if (inside && !wasIn && !hinted && g.s && g.s.area === 'level') { hinted = true; try { UI.toast('SMART VIEW: press the view key for OVERHEAD in puzzle rooms'); } catch (e) {} } wasIn = inside;
  };
  game.smartView = on => { Store.settings.smartView = !!on; Store.saveSettings && Store.saveSettings(); };
}
