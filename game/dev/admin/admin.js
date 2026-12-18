// ROAD TO HER admin panel (README "Admin panel"). Only the public publishable key lives here; every action is a
// server RPC (supabase/migrations/20261217040000_admin_panel.sql) that refuses anyone not in public.admins and
// writes public.admin_audit. Nothing here can grant itself rights.
(function () {
  'use strict';
  const URL_ = 'https://hmhyfzwxvghagmkqlquh.supabase.co', KEY = 'sb_publishable_QUNafxqIsSYO6WwcHbKWAw_WV0R2HGv';
  const sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'lsbh_auth' } });
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = t => t ? new Date(t).toLocaleString() : '—';
  const num = n => Number(n || 0).toLocaleString();
  const usd = c => '$' + (Number(c || 0) / 100).toFixed(2);
  let catalog = null;
  function say(t, bad) { const m = $('#msg'); m.textContent = t; m.style.color = bad ? 'var(--bad)' : 'var(--ink)'; m.style.display = 'block'; clearTimeout(say.t); say.t = setTimeout(() => m.style.display = 'none', 3500); }
  async function rpc(name, args) {
    const { data, error } = await sb.rpc(name, args || {});
    if (error) { if (error.message === 'mfa_required') { mfaGate(); throw error; } say(error.message === 'not_admin' ? 'This account is not an admin.' : error.message, true); throw error; }
    if (data && data.ok === false) { say('Refused: ' + data.error, true); throw new Error(data.error); }
    return data;
  }

  async function show() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { $('#login').hidden = false; $('#app').hidden = true; return; }
    // two-step login (README 168): an enrolled authenticator app must be verified before the panel opens
    try { const { data: al } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (al && al.nextLevel === 'aal2' && al.currentLevel !== 'aal2') return mfaGate(); } catch (e) {}
    const { data: isAdmin } = await sb.rpc('rth_is_admin');
    if (!isAdmin) { $('#login').hidden = false; $('#app').hidden = true; $('#lerr').textContent = 'Signed in as ' + session.user.email + ', which is not an admin account.'; return; }
    $('#login').hidden = true; $('#app').hidden = false; $('#who').textContent = session.user.email;
    overview();
  }
  async function mfaGate() {
    $('#login').hidden = true; $('#app').hidden = true; $('#mfaGate').style.display = 'flex'; $('#mfaCode').value = ''; $('#mfaCode').focus();
    const go = async () => { $('#mfaErr').textContent = ''; try {
      const { data: f } = await sb.auth.mfa.listFactors(); const fac = (f.totp || []).find(x => x.status === 'verified'); if (!fac) { $('#mfaErr').textContent = 'No authenticator is set up for this account.'; return; }
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fac.id, code: $('#mfaCode').value.trim() }); if (error) { $('#mfaErr').textContent = 'That code did not work. Try the next one.'; return; }
      $('#mfaGate').style.display = 'none'; show(); } catch (e) { $('#mfaErr').textContent = e.message; } };
    $('#mfaGo').onclick = go; $('#mfaCode').onkeydown = e => { if (e.key === 'Enter') go(); }; }
  async function mfaCard(req) {
    const st = $('#mfaState'), box = $('#mfaBox'); const { data: f } = await sb.auth.mfa.listFactors(); const fac = (f.totp || []).find(x => x.status === 'verified');
    if (fac) { st.textContent = 'Authenticator app is set up. Signing in asks for its 6-digit code.';
      box.innerHTML = `<label class="row"><input type="checkbox" id="mfaReq" ${req ? 'checked' : ''}> Require two-step for every admin action (turns off any session without it)</label><div class="row"><button class="btn" id="mfaOff">Remove authenticator</button></div>`;
      $('#mfaReq').onchange = async e => { if (e.target.checked && !confirm('Turn this on only after you have signed in once with the code. Continue?')) { e.target.checked = false; return; } await rpc('admin_set_setting', { p_key: 'require_mfa', p_value: { on: e.target.checked } }); say('Saved'); };
      $('#mfaOff').onclick = async () => { if (!confirm('Remove the authenticator? Turn "Require" off first or you may lock yourself out.')) return; const { error } = await sb.auth.mfa.unenroll({ factorId: fac.id }); say(error ? error.message : 'Removed', !!error); mfaCard(false); };
    } else { st.textContent = 'Not set up. Add an authenticator app (Google Authenticator, 1Password, Authy) for a second step at sign-in.'; box.innerHTML = '<div class="row"><button class="btn primary" id="mfaOn">Set up</button></div>';
      $('#mfaOn').onclick = async () => { const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Admin ' + new Date().toISOString().slice(0, 10) }); if (error) return say(error.message, true);
        box.innerHTML = `<p class="dim">Scan this with your authenticator app, then type the 6-digit code.</p><img src="${data.totp.qr_code}" alt="QR" style="width:180px;background:#fff;padding:6px;border-radius:8px"><p class="mono dim">Or enter this key: ${esc(data.totp.secret)}</p><div class="row"><input id="mfaV" inputmode="numeric" maxlength="6" placeholder="123456"><button class="btn primary" id="mfaVgo">Confirm</button></div>`;
        $('#mfaVgo').onclick = async () => { const { error: e2 } = await sb.auth.mfa.challengeAndVerify({ factorId: data.id, code: $('#mfaV').value.trim() }); if (e2) return say('That code did not work.', true); say('Two-step is on for sign-in'); mfaCard(false); }; }; } }
  $('#go').onclick = async () => {
    $('#lerr').textContent = '';
    const { error } = await sb.auth.signInWithPassword({ email: $('#em').value.trim(), password: $('#pw').value });
    if (error) { $('#lerr').textContent = error.message; return; } show();
  };
  $('#pw').onkeydown = e => { if (e.key === 'Enter') $('#go').click(); };
  $('#out').onclick = async () => { await sb.auth.signOut(); location.reload(); };
  $$('#tabs button').forEach(b => b.onclick = () => {
    $$('#tabs button').forEach(x => x.classList.toggle('on', x === b)); $$('main section').forEach(s => s.classList.toggle('on', s.id === b.dataset.t));
    ({ ov: overview, pl: () => players(''), or: orders, fl: flags, st: settings, au: audit, er: errors, ac: access })[b.dataset.t]?.();
  });

  async function overview() {
    const s = await rpc('admin_stats');
    const cards = [['Players', num(s.players)], ['Online now', num(s.online)], ['Active 24 h', num(s.active_24h)], ['New 7 days', num(s.new_7d)],
      ['Live revenue', usd(s.revenue_live_cents)], ['Live orders', num(s.orders_live)], ['Test orders', num(s.orders_test)], ['Orphan orders', num(s.orphans)],
      ['SYN in wallets', num(s.syn_total)], ['Banned', num(s.bans)], ['Shop items', num(s.items_active)]];
    $('#stats').innerHTML = cards.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
    $('#ovNote').textContent = 'Online = played in the last 2 minutes (the game checks in every minute). Revenue counts credited orders only.';
  }

  async function players(q) {
    const rows = await rpc('admin_find_players', { p_q: q });
    $('#plT').innerHTML = `<tr><th>Email</th><th>SYN</th><th>Lv</th><th>Last seen</th><th>Joined</th><th></th></tr>` + rows.map(r =>
      `<tr class="click" data-u="${r.id}"><td>${esc(r.email)}</td><td>${num(r.syn)}</td><td>${r.level ?? '—'}</td><td>${when(r.last_seen || r.last_sign_in_at)}</td><td>${when(r.created_at)}</td><td>${r.banned ? '<span class="tag bad">banned</span>' : ''}${r.admin ? '<span class="tag ok">admin</span>' : ''}</td></tr>`).join('');
    $$('#plT tr.click').forEach(tr => tr.onclick = () => profile(tr.dataset.u));
    if (!rows.length) $('#plT').innerHTML += '<tr><td colspan="6" class="dim">No players found.</td></tr>';
  }
  $('#qGo').onclick = () => players($('#q').value.trim()); $('#q').onkeydown = e => { if (e.key === 'Enter') $('#qGo').click(); };

  async function loadCatalog() {
    if (catalog) return catalog;
    const { data } = await sb.from('shop_items').select('id,name,kind,price_syn').eq('game', 'classic').eq('active', true).order('kind').order('name');
    return (catalog = data || []);
  }
  async function profile(id) {
    const p = await rpc('admin_player', { p_user: id }); const u = p.user || {}; const cat = await loadCatalog();
    const ban = p.ban && (!p.ban.until || new Date(p.ban.until) > new Date()) ? p.ban : null;
    $('#prof').innerHTML = `<div class="card"><h3>${esc(u.email)} <span class="dim mono">${esc(u.id)}</span></h3>
      <div class="row"><span>SYN <b>${num(p.syn)}</b></span><span class="dim">· joined ${when(u.created_at)} · last sign-in ${when(u.last_sign_in_at)} · last seen ${when(p.presence && p.presence.last_seen)}${p.presence ? ' (' + esc(p.presence.area || '') + ', Lv ' + (p.presence.level ?? '—') + ')' : ''}</span></div>
      <div class="row dim">Cloud save: ${p.save ? `${when(p.save.updated_at)} · ${num(p.save.bytes)} bytes` : 'none'}</div>
      ${ban ? `<div class="row"><span class="tag bad">banned ${ban.until ? 'until ' + when(ban.until) : 'permanently'}</span> <span>${esc(ban.reason || '')}</span></div>` : ''}
      <div class="row"><input id="gA" type="number" placeholder="SYN (negative removes)" style="width:190px"><input id="gN" placeholder="Note"><button class="btn primary" id="gSyn">Give SYN</button></div>
      <div class="row"><select id="gI" style="max-width:420px">${cat.map(c => `<option value="${esc(c.id)}">${esc(c.kind)} · ${esc(c.name)} (${num(c.price_syn)} SYN)</option>`).join('')}</select><button class="btn primary" id="gItem">Give item</button></div>
      <div class="row"><input id="pmT" placeholder="Message title"><input id="pmB" placeholder="Message" style="flex:1;min-width:200px"><button class="btn" id="pmGo">Send message</button></div>
      <div class="row">${ban ? '<button class="btn" id="ub">Unban</button>' : `<input id="bR" placeholder="Ban reason"><input id="bH" type="number" placeholder="Hours (empty = permanent)" style="width:200px"><button class="btn bad" id="bn">Ban</button>`}</div>
      <h3 style="margin-top:14px">Items (${p.items.length})</h3><div class="mono dim" style="max-height:160px;overflow:auto">${p.items.map(i => `${esc(i.name || i.id)}${i.qty > 1 ? ' ×' + i.qty : ''}${i.equipped ? ' ✓' : ''}`).join(' · ') || 'none'}</div>
      <h3 style="margin-top:14px">Orders</h3><table>${p.purchases.map(o => `<tr><td>${when(o.created_at)}</td><td>${esc(o.pack_id)}</td><td>${num(o.syn)} SYN</td><td>${usd(o.amount_total)}</td><td>${o.livemode ? 'live' : 'test'}</td><td>${esc(o.status)}</td></tr>`).join('') || '<tr><td class="dim">none</td></tr>'}</table>
      <h3 style="margin-top:14px">SYN history</h3><table>${p.ledger.map(l => `<tr><td>${when(l.created_at)}</td><td>${l.delta > 0 ? '+' : ''}${num(l.delta)}</td><td class="mono">${esc(l.reason)}</td></tr>`).join('') || '<tr><td class="dim">none</td></tr>'}</table></div>`;
    $('#gSyn').onclick = async () => { const a = parseInt($('#gA').value, 10); if (!a) return say('Enter an amount', true); if (!confirm(`${a > 0 ? 'Give' : 'Remove'} ${num(Math.abs(a))} SYN ${a > 0 ? 'to' : 'from'} ${u.email}?`)) return; const r = await rpc('admin_grant_syn', { p_user: id, p_amount: a, p_note: $('#gN').value }); say('Done. Balance ' + num(r.syn)); profile(id); };
    $('#gItem').onclick = async () => { const it = $('#gI').value; const r = await rpc('admin_grant_item', { p_user: id, p_item: it }); say('Gave ' + r.name); profile(id); };
    $('#pmGo').onclick = async () => { await rpc('admin_message', { p_user: id, p_title: $('#pmT').value, p_body: $('#pmB').value }); say('Message sent'); $('#pmT').value = $('#pmB').value = ''; };
    if (ban) $('#ub').onclick = async () => { await rpc('admin_unban', { p_user: id }); say('Unbanned'); profile(id); };
    else $('#bn').onclick = async () => { if (!confirm('Ban ' + u.email + '?')) return; const h = parseInt($('#bH').value, 10) || null; await rpc('admin_ban', { p_user: id, p_reason: $('#bR').value, p_hours: h }); say('Banned'); profile(id); };
    $('#prof').scrollIntoView({ behavior: 'smooth' });
  }

  async function orders() {
    const rows = await rpc('admin_orders', { p_filter: $('#oF').value });
    $('#orT').innerHTML = `<tr><th>When</th><th>Player</th><th>Pack</th><th>SYN</th><th>Paid</th><th>Mode</th><th>Status</th><th></th></tr>` + rows.map(o =>
      `<tr><td>${when(o.created_at)}</td><td>${esc(o.email || '—')}</td><td>${esc(o.pack_id)}</td><td>${num(o.syn)}</td><td>${usd(o.amount_total)} ${esc((o.currency || '').toUpperCase())}</td><td>${o.livemode ? '<span class="tag ok">live</span>' : '<span class="tag">test</span>'}</td><td>${esc(o.status)}</td>
      <td>${o.status === 'orphan' ? `<button class="btn" data-s="${esc(o.stripe_session_id)}">Attach + credit</button>` : `<span class="mono dim">${esc((o.stripe_session_id || '').slice(-10))}</span>`}</td></tr>`).join('');
    $$('#orT button[data-s]').forEach(b => b.onclick = async () => {
      const em = prompt('Player email to credit this order to:'); if (!em) return;
      const found = await rpc('admin_find_players', { p_q: em.trim() }); const hit = found.find(f => (f.email || '').toLowerCase() === em.trim().toLowerCase());
      if (!hit) return say('No player with that exact email', true);
      const r = await rpc('admin_regrant_order', { p_session: b.dataset.s, p_user: hit.id }); say(`Credited ${num(r.syn)} SYN to ${hit.email}`); orders();
    });
    if (!rows.length) $('#orT').innerHTML += '<tr><td colspan="8" class="dim">No orders.</td></tr>';
  }
  $('#oGo').onclick = orders; $('#oF').onchange = orders;

  $('#mGo').onclick = async () => {
    const t = $('#mT').value.trim(), b = $('#mB').value.trim(); if (!t || !b) return say('Add a title and a message', true);
    if (!confirm('Send this message to every player?')) return;
    await rpc('admin_message', { p_user: null, p_title: t, p_body: b }); say('Sent to everyone'); $('#mT').value = $('#mB').value = '';
  };

  async function flags() {
    const rows = await rpc('admin_flags');
    const label = { big_balance_no_purchase: 'Big balance, no purchase', earn_24h: 'Play SYN in 24 h', ledger_rows_1h: 'SYN changes in 1 h' };
    $('#flT').innerHTML = `<tr><th>Player</th><th>Flag</th><th>Value</th></tr>` + rows.map(r => `<tr class="click" data-u="${r.user_id}"><td>${esc(r.email)}</td><td>${label[r.flag] || esc(r.flag)}</td><td>${num(r.value)}</td></tr>`).join('');
    $$('#flT tr.click').forEach(tr => tr.onclick = () => { $('#tabs [data-t=pl]').click(); setTimeout(() => profile(tr.dataset.u), 200); });
    if (!rows.length) $('#flT').innerHTML += '<tr><td colspan="3" class="dim">Nothing flagged.</td></tr>';
  }

  async function settings() {
    const s = await rpc('admin_settings'); const m = s.maintenance || {}; mfaCard(!!(s.require_mfa && s.require_mfa.on)).catch(() => {});
    $('#mtOn').checked = !!m.on; $('#mtMsg').value = m.message || ''; $('#motd').value = (s.motd && s.motd.text) || '';
  }
  $('#mtGo').onclick = async () => { if ($('#mtOn').checked && !confirm('Turn maintenance ON? Players will be locked out until you turn it off.')) return; await rpc('admin_set_setting', { p_key: 'maintenance', p_value: { on: $('#mtOn').checked, message: $('#mtMsg').value } }); say('Saved'); };
  $('#motdGo').onclick = async () => { await rpc('admin_set_setting', { p_key: 'motd', p_value: { text: $('#motd').value.trim() } }); say('Saved'); };

  async function audit() {
    const rows = await rpc('admin_audit_log', { p_limit: 200 });
    $('#auT').innerHTML = `<tr><th>When</th><th>Action</th><th>Player</th><th>Detail</th></tr>` + rows.map(a => `<tr><td>${when(a.created_at)}</td><td>${esc(a.action)}</td><td>${esc(a.target_email || '')}</td><td class="mono">${esc(a.detail ? JSON.stringify(a.detail) : '')}</td></tr>`).join('');
    if (!rows.length) $('#auT').innerHTML += '<tr><td colspan="4" class="dim">No admin actions yet.</td></tr>';
  }

  async function errors() {
    const r = await rpc('admin_error_log', { p_limit: 150 }); $('#erTot').textContent = `${num(r.total_24h)} reports in the last 24 hours`;
    $('#erT').innerHTML = `<tr><th>Last seen</th><th>Times</th><th>Players</th><th>Where</th><th>Message</th></tr>` + r.groups.map(e => `<tr><td>${when(e.last_seen)}</td><td>${num(e.n)}</td><td>${num(e.players)}</td><td>${esc(e.area || '')}<br><span class="dim">${esc(e.build || '')}</span></td><td><b>${esc(e.kind)}</b> ${esc(e.message)}<div class="mono dim">${esc((e.stack || '').split('\n').slice(0, 3).join(' | '))}</div></td></tr>`).join('');
    if (!r.groups.length) $('#erT').innerHTML += '<tr><td colspan="5" class="dim">No errors reported. Nice.</td></tr>';
    $('#erClear').onclick = async () => { if (!confirm('Delete every error report?')) return; await rpc('admin_error_clear'); say('Cleared'); errors(); };
  }
  const BUILT_IN = [['GOLD MICROPHONE', '1192218645422bdd03d9c620d95b6b1d4cd777690e37f6d176ffe28d8cd7cc0f'], ['SYNITH', '46da4234ee1b89af742b2654137ade8237addc2b1a9a97f373f3a409ceab200c']];
  const sha = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''));
  async function access() {
    const cur = (await rpc('admin_settings')).access_codes || {}; let add = cur.add || [], rev = cur.revoke || [];
    const save = async () => { await rpc('admin_set_setting', { p_key: 'access_codes', p_value: { add, revoke: rev } }); say('Saved'); access(); };
    $('#acT').innerHTML = `<tr><th>Code</th><th>Status</th><th></th></tr>` + BUILT_IN.map(([n, h]) => `<tr><td>${n} <span class="dim">(built in)</span></td><td>${rev.includes(h) ? 'Off' : 'On'}</td><td><button class="btn" data-bh="${h}">${rev.includes(h) ? 'Turn on' : 'Turn off'}</button></td></tr>`).join('')
      + add.map(h => `<tr><td class="mono">${h.slice(0, 10)}… <span class="dim">(added)</span></td><td>On</td><td><button class="btn" data-del="${h}">Delete</button></td></tr>`).join('');
    $$('[data-bh]').forEach(b => b.onclick = () => { const h = b.dataset.bh; rev = rev.includes(h) ? rev.filter(x => x !== h) : [...rev, h]; if (!confirm('Change this built-in code? Players who already entered it keep their access on that device.')) return; save(); });
    $$('[data-del]').forEach(b => b.onclick = () => { add = add.filter(x => x !== b.dataset.del); save(); });
    $('#acAdd').onclick = async () => { const v = $('#acNew').value.trim().replace(/\s+/g, ' ').toUpperCase(); if (v.length < 4) return say('Use at least 4 characters', true); const h = await sha(v); if (!add.includes(h)) add = [...add, h]; rev = rev.filter(x => x !== h); $('#acNew').value = ''; save(); };
  }

  show();
})();
