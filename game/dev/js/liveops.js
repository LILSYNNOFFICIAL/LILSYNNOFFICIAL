// ROAD TO HER · live ops from the admin panel (README "Admin panel" step 4, owner 2026-12-16 6:19 PM PT):
// presence heartbeat, in-game mailbox, banned screen, maintenance screen, message of the day.
// Server side: supabase/migrations/20261217040000_admin_panel.sql (rth_heartbeat, mailbox / settings / bans with RLS).
// Self-contained like online-ui.js: hooks the pause menu at runtime. Never trusts the client: bans are enforced by the
// database (a banned account can't save, buy, earn or spend); this screen only explains it.
import { Net, initNet, signOut } from './online.js';
import { UI } from './ui.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const game = () => window.RTH;
const LS = 'rth_mail_read';
export const Live = { mail: [], unread: 0, admin: false, banned: null, maint: null, motd: '', beat: 0 };
let timer = null;

function overlay(id, html) {
  let el = document.getElementById(id);
  if (!html) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = id; el.className = 'lv-over'; document.body.appendChild(el); }
  el.innerHTML = `<div class="lv-card">${html}</div>`; return el;
}
function stopPlay() { const g = game(); if (g && g.state === 'play' && !g.paused && g.pause) { try { g.pause(); UI.closeModal(); g.paused = true; } catch (e) {} } }

function paintBan() {
  const b = Live.banned;
  if (!b) { overlay('lvBan', null); return; }
  const until = b.until ? `until ${new Date(b.until).toLocaleString()}` : 'until further notice';
  const el = overlay('lvBan', `<h2>Account suspended</h2><p>This account is suspended ${esc(until)}.</p>${b.reason ? `<p class="lv-why">Reason: ${esc(b.reason)}</p>` : ''}
    <p class="lv-small">Think this is a mistake? Email contact@lilsynn.com with your account email.</p><button class="btn primary" id="lvBanOut">Sign out</button>`);
  $('#lvBanOut', el).onclick = async () => { try { await signOut(); } catch (e) {} location.reload(); };
  stopPlay();
}
function paintMaint() {
  const m = Live.maint;
  if (!m || !m.on || Live.admin) { overlay('lvMaint', null); return; }
  overlay('lvMaint', `<h2>Back soon</h2><p>${esc(m.message || 'ROAD TO HER is getting an update. Please check back in a little while.')}</p><p class="lv-small">Your progress is saved.</p>`);
  stopPlay();
}

async function loadMail() {
  if (!Net.sb || !Net.user) { Live.mail = []; Live.unread = 0; return; }
  try {
    const { data, error } = await Net.sb.from('mailbox').select('id,title,body,created_at,user_id').order('created_at', { ascending: false }).limit(30);
    if (error || !Array.isArray(data)) return;
    const read = +(localStorage.getItem(LS + ':' + Net.user.id) || 0), had = Live.mail.length ? Live.mail[0].id : read;
    Live.mail = data; Live.unread = data.filter(m => m.id > read).length;
    const fresh = data.filter(m => m.id > Math.max(read, had));
    if (fresh.length) UI.toast(`📬 New message: ${fresh[0].title}${fresh.length > 1 ? ` (+${fresh.length - 1})` : ''} · Pause → Mail`, 4200);
  } catch (e) { /* offline */ }
}
export function openMail(back) {
  const id = Net.user && Net.user.id;
  if (id && Live.mail.length) { localStorage.setItem(LS + ':' + id, String(Live.mail[0].id)); Live.unread = 0; }
  const rows = Live.mail.length ? Live.mail.map(m => `<div class="item lv-mail"><div class="nm"><b>${esc(m.title)}</b><small>${new Date(m.created_at).toLocaleString()}${m.user_id ? ' · just for you' : ''}</small><p>${esc(m.body).replace(/\n/g, '<br>')}</p></div></div>`).join('')
    : `<p style="color:#bba7e8">${Net.user ? 'No messages yet.' : 'Sign in to get messages from LIL SYNN.'}</p>`;
  UI.openModal(`${UI.head('Mail', 'book', 'Messages from LIL SYNN')}${rows}<div class="row"><span></span><button class="btn sm primary" id="lvMailBack">Back</button></div>`, back, 'narrow');
  $('#lvMailBack').onclick = () => back && back();
}

export async function beat() {
  if (!Net.sb) return;
  const g = game(), s = g && g.s;
  if (!Net.user) {   // signed out: maintenance + message of the day are public rows
    try { const { data } = await Net.sb.from('settings').select('key,value'); if (Array.isArray(data)) for (const r of data) { if (r.key === 'maintenance') Live.maint = r.value; if (r.key === 'motd') Live.motd = (r.value && r.value.text) || ''; } } catch (e) {}
    Live.admin = false; Live.banned = null;
  } else {
    try {
      const { data, error } = await Net.sb.rpc('rth_heartbeat', { p_level: s ? (s.level | 0) : null, p_area: s ? String(s.area || '') : 'title' });
      if (!error && data && data.ok) { Live.admin = !!data.admin; Live.banned = data.banned ? { reason: data.ban_reason, until: data.ban_until } : null; Live.maint = data.maintenance; Live.motd = data.motd || ''; Live.beat = Date.now(); }
    } catch (e) { /* offline: keep the last state */ }
    await loadMail();
  }
  paintBan(); paintMaint();
  if (Live.motd) { const k = 'rth_motd_seen', h = String(Live.motd).slice(0, 200); if (localStorage.getItem(k) !== h) { localStorage.setItem(k, h); UI.toast('📣 ' + Live.motd, 5200); } }
  if (Live.admin && Live.maint && Live.maint.on) UI.toast('Maintenance mode is ON (you see the game because you are an admin).', 3000);
}

function hookPause(g) {
  const pause = g.pause.bind(g);
  g.pause = (...a) => {
    pause(...a); if (!UI.modalOpen || !UI.modalOpen()) return;
    const P = $('#panel'); const set = P && $('#pSet', P); if (!set || $('#lvPMail', P)) return;
    const b = document.createElement('button'); b.id = 'lvPMail'; b.className = 'mitem';
    b.innerHTML = `<svg class="ic"><use href="#i-book"/></svg><span>Mail${Live.unread ? ` <b class="lv-badge">${Live.unread}</b>` : ''}</span>`;
    set.parentElement.insertBefore(b, set);
    b.onclick = () => { UI.closeModal(); g.paused = true; openMail(() => { g.paused = false; g.pause(); }); };
    try { UI._bindMenu && UI._bindMenu(P); } catch (e) {}
  };
}

function boot() {
  initNet();
  const st = document.createElement('style');
  st.textContent = `.lv-over{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:rgba(8,4,20,.92);padding:24px}
.lv-card{max-width:420px;width:100%;background:#1b1030;border:1px solid #6b4bb3;border-radius:16px;padding:22px;color:#efe6ff;text-align:center;font:15px/1.45 system-ui,sans-serif}
.lv-card h2{margin:0 0 10px;color:#ff8fd0}.lv-why{color:#ffd27a}.lv-small{color:#a995d6;font-size:13px}.lv-badge{background:#ff4fa3;color:#fff;border-radius:9px;padding:0 6px;font-size:12px;margin-left:4px}
.lv-mail p{margin:6px 0 0;color:#e7dcff;white-space:normal}`;
  document.head.appendChild(st);
  Net.on(w => { if (w === 'signedin' || w === 'auth') setTimeout(beat, 300); });
  const wait = () => { const g = game(); if (g && g.pause && $('#titleMenu')) { hookPause(g); beat(); } else setTimeout(wait, 80); };
  wait();
  clearInterval(timer); timer = setInterval(() => { if (!document.hidden) beat(); }, 60000);
  window.RTHLive = { Live, beat, openMail };
}
// error reporter for the admin panel's Errors tab (README 168): window errors + unhandled rejections, deduped, max 8 per session
(function () { const seen = new Set(); let n = 0;
  const send = (kind, msg, stack) => { try { msg = String(msg || '').slice(0, 300); if (!msg || /ResizeObserver|Script error|AbortError|NetworkError|Failed to fetch|Load failed/i.test(msg) || seen.has(kind + msg) || n >= 8 || !Net.sb) return; seen.add(kind + msg); n++;
    const g = game(), s = g && g.s; Net.sb.rpc('rth_log_error', { p_kind: kind, p_message: msg, p_stack: String(stack || ''), p_area: s ? String(s.area || '') + ' L' + (s.level | 0) : 'title', p_build: String(window.RTH_V || ''), p_ua: navigator.userAgent }).then(() => {}, () => {}); } catch (e) {} };
  addEventListener('error', e => send('error', e.message, e.error && e.error.stack)); addEventListener('unhandledrejection', e => send('promise', e.reason && (e.reason.message || e.reason), e.reason && e.reason.stack)); })();
boot();
