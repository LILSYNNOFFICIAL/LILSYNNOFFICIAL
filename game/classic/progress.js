// Save data in localStorage: unlocked level, per-level bests, cat tokens, rewards.
const KEY = 'lsbh_save_v1';
// training: '' | 'done' | 'skipped'; cheats: flags set by secret codes (main menu only). Both default safely for old saves.
const blank = () => ({ unlocked: 1, last: 1, levels: {}, tokens: 0, rewards: [], training: '', cheats: {}, character: 'lil' });
export function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s.unlocked === 'number') { const o = Object.assign(blank(), s); if (!o.cheats || typeof o.cheats !== 'object') o.cheats = {}; return o; } } catch (e) {}
  return blank();
}
export function save(s) { try { s.updatedAt = Date.now(); localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} cloudPush(s); }

// ---- cloud saves hook (auth.js connects Supabase when the player signs in) ----
// An adapter is { async pull() -> save object | null, async push(save) }. Local save always happens first (local-first);
// push is debounced and its errors are ignored so play never blocks on the network. See HANDBOOK.md 6.19 / 12.1.
let cloud = null, pushT = 0;
export function setCloudAdapter(adapter) { cloud = adapter || null; }
function cloudPush(s, now) { if (!cloud) return; clearTimeout(pushT); pushT = setTimeout(() => { Promise.resolve(cloud.push(JSON.parse(JSON.stringify(s)))).catch(() => {}); }, now ? 0 : 1500); }
// pull the cloud copy and keep the one further along (levels unlocked/done, XP, training), then the newer updatedAt.
// The save that loses is kept in localStorage 'lsbh_save_backup' so nothing is ever thrown away. Returns the kept save.
export const progressScore = (s) => !s ? -1 : (s.unlocked || 0) * 1e6 + Object.values(s.levels || {}).filter(l => l && l.done).length * 1e3 + Math.min(999, Math.floor((s.xp || 0) / 10)) + (s.training === 'done' ? 1 : 0);
export function pickSave(local, remote) {
  if (!remote || typeof remote.unlocked !== 'number') return 'local';
  const a = progressScore(local), b = progressScore(remote);
  if (a !== b) return b > a ? 'remote' : 'local';
  return (remote.updatedAt || 0) > (local.updatedAt || 0) ? 'remote' : 'local';
}
export async function syncFromCloud(local) {
  if (!cloud) return local; let remote = null; try { remote = await cloud.pull(); } catch (e) { return local; }
  if (pickSave(local, remote) === 'local') { if (remote) try { localStorage.setItem(KEY + '_backup', JSON.stringify(remote)); } catch (e) {} cloudPush(local, true); return local; }
  try { localStorage.setItem(KEY + '_backup', JSON.stringify(local)); } catch (e) {}
  const o = Object.assign(blank(), remote); if (!o.cheats || typeof o.cheats !== 'object') o.cheats = {}; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} return o;
}
export function reset() { try { localStorage.removeItem(KEY); } catch (e) {} return blank(); }

// record a finished level; returns list of newly unlocked reward labels
export function recordLevel(s, n, res, rewardTable) {
  const prev = s.levels[n] || { hearts: 0, total: res.total, cat: false, time: null, done: false };
  const gotCatNow = res.cat && !prev.cat;
  s.levels[n] = { hearts: Math.max(prev.hearts, res.hearts), total: res.total, cat: prev.cat || res.cat, time: prev.time ? Math.min(prev.time, res.time) : res.time, done: true };
  if (gotCatNow) s.tokens += 1;
  s.unlocked = Math.max(s.unlocked, Math.min(369, n + 1));
  s.last = Math.min(369, n + 1);
  const fresh = [];
  for (const r of rewardTable || []) if (s.tokens >= r.tokens && !s.rewards.includes(r.id)) { s.rewards.push(r.id); fresh.push(r.label); }
  save(s);
  return { fresh, gotCatNow };
}
export const maxHearts = (s) => (5 + s.rewards.filter(r => r.startsWith('heart')).length) * (s.cheats && s.cheats.shadowMan ? 2 : 1);
export const trailColor = (s) => s.cheats && s.cheats.purpleRain ? 'purplerain' : s.rewards.includes('trailRainbow') ? 'rainbow' : s.rewards.includes('trailGold') ? 0xffd23a : s.rewards.includes('trailCyan') ? 0x29e0ff : 0x9a4dff;
