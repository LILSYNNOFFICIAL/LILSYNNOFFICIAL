// UNLOCKS registry (2026-12-12, owner 5:40-5:43 AM PT: mansion hidden rewards = "gear, mount, one attack that is psychic power which
// drains hp and mp from target"). Anything that hands out a reward calls unlock(g, kind, id) or fires g.emit('unlock', { kind, id })
// directly; js/rewards.js listens to that event and owns what the reward does (gear slots, the mount, the Soul Siphon card).
// kind: 'gear' | 'mount' | 'skill' (| 'costume', a cosmetic gear piece). Saved in s.unlocks = { gear: [ids], mount: [ids], skill: [ids], costume: [ids] }.
// Every id and name is PROPOSED (README owner log; names table in docs/STATUS_AND_MASTERY.md).
export const UNLOCK_KINDS = ['gear', 'mount', 'skill', 'costume'];

export function unlocked(s, kind, id) { return !!(s && s.unlocks && s.unlocks[kind] && s.unlocks[kind].includes(id)); }
// record it in the save; returns true the first time
export function markUnlocked(s, kind, id) {
  if (!s || !UNLOCK_KINDS.includes(kind) || !id) return false; const u = s.unlocks || (s.unlocks = {}); const l = u[kind] || (u[kind] = []);
  if (l.includes(id)) return false; l.push(id); return true;
}
// the one call a reward source makes (mansion secrets, chests, quests)
export function unlock(g, kind, id) { if (g && g.emit) g.emit('unlock', { kind, id }); else markUnlocked(g && g.s, kind, id); }
