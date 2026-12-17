-- ROAD TO HER admin panel (README "Admin panel", owner 2026-12-05 + 2026-12-16 6:19 PM PT "build the admin panel").
-- Every admin action is a SECURITY DEFINER RPC that checks auth.uid() against public.admins and writes admin_audit.
-- (Spec said one Edge Function 'game-admin'; RPCs give the same server-side JWT check with no service key anywhere.)
-- No keys in the client. RLS on every table. Idempotent: safe to run again.
create table if not exists public.admins (user_id uuid primary key, created_at timestamptz not null default now());
create table if not exists public.bans (user_id uuid primary key, reason text, until timestamptz, banned_by uuid, created_at timestamptz not null default now());
create table if not exists public.admin_audit (id bigserial primary key, admin_id uuid, action text not null, target uuid, detail jsonb, created_at timestamptz not null default now());
create table if not exists public.mailbox (id bigserial primary key, user_id uuid, title text not null, body text not null, created_by uuid, created_at timestamptz not null default now());
create table if not exists public.presence (user_id uuid primary key, last_seen timestamptz not null default now(), level int, area text);
create table if not exists public.settings (key text primary key, value jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create index if not exists mailbox_user_idx on public.mailbox (user_id, created_at desc);
create index if not exists presence_seen_idx on public.presence (last_seen desc);
alter table public.admins enable row level security; alter table public.bans enable row level security;
alter table public.admin_audit enable row level security; alter table public.mailbox enable row level security;
alter table public.presence enable row level security; alter table public.settings enable row level security;
revoke all on public.admins, public.bans, public.admin_audit, public.mailbox, public.presence, public.settings from anon, authenticated;
grant select on public.mailbox, public.bans to authenticated; grant select on public.settings to anon, authenticated;
drop policy if exists "own or all mail" on public.mailbox;
create policy "own or all mail" on public.mailbox for select using (user_id is null or user_id = auth.uid());
drop policy if exists "own ban" on public.bans;
create policy "own ban" on public.bans for select using (user_id = auth.uid());
drop policy if exists "public settings" on public.settings;
create policy "public settings" on public.settings for select using (key in ('maintenance', 'motd'));
insert into public.admins (user_id) values ('f2737e3a-9c92-428b-b27f-7a2d8e7f43b4') on conflict do nothing;  -- contact@lilsynn.com
insert into public.settings (key, value) values ('maintenance', '{"on":false,"message":""}'), ('motd', '{"text":""}') on conflict do nothing;

create or replace function public.rth_is_admin() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from admins where user_id = auth.uid()) $$;
create or replace function public.rth_banned(p_user uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from bans where user_id = p_user and (until is null or until > now())) $$;

-- ban enforced on the server: a banned account can't save, buy, earn or spend (paid Stripe credits still land)
create or replace function public.rth_ban_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(current_setting('rth.admin', true), '') = '1' then return new; end if;
  if tg_table_name = 'syn_ledger' and new.reason like 'purchase:%' then return new; end if;
  if rth_banned(new.user_id) then raise exception 'banned' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists rth_ban_guard on public.saves; create trigger rth_ban_guard before insert or update on public.saves for each row execute function public.rth_ban_guard();
drop trigger if exists rth_ban_guard on public.inventory; create trigger rth_ban_guard before insert or update on public.inventory for each row execute function public.rth_ban_guard();
drop trigger if exists rth_ban_guard on public.syn_ledger; create trigger rth_ban_guard before insert on public.syn_ledger for each row execute function public.rth_ban_guard();

-- game client heartbeat (every 60 s): presence + ban / maintenance / message of the day
create or replace function public.rth_heartbeat(p_level int, p_area text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v uuid := auth.uid(); b bans;
begin
  if v is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  insert into presence (user_id, last_seen, level, area) values (v, now(), p_level, left(p_area, 40))
    on conflict (user_id) do update set last_seen = now(), level = excluded.level, area = excluded.area;
  select * into b from bans where user_id = v and (until is null or until > now());
  return jsonb_build_object('ok', true, 'admin', rth_is_admin(), 'banned', b.user_id is not null, 'ban_reason', b.reason, 'ban_until', b.until,
    'maintenance', (select value from settings where key = 'maintenance'), 'motd', (select value->>'text' from settings where key = 'motd'));
end $$;

create or replace function public.admin_log(p_action text, p_target uuid, p_detail jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
begin insert into admin_audit (admin_id, action, target, detail) values (auth.uid(), p_action, p_target, p_detail); end $$;
create or replace function public.admin_check() returns void language plpgsql security definer set search_path to 'public' as $$
begin if not rth_is_admin() then raise exception 'not_admin' using errcode = '42501'; end if; perform set_config('rth.admin', '1', true); end $$;

create or replace function public.admin_stats() returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  return jsonb_build_object('players', (select count(*) from auth.users), 'online', (select count(*) from presence where last_seen > now() - interval '2 minutes'),
    'active_24h', (select count(*) from presence where last_seen > now() - interval '24 hours'), 'new_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'syn_total', (select coalesce(sum(syn), 0) from wallets), 'bans', (select count(*) from bans where until is null or until > now()),
    'orders_live', (select count(*) from purchases where livemode), 'revenue_live_cents', (select coalesce(sum(amount_total), 0) from purchases where livemode and status = 'credited'),
    'orders_test', (select count(*) from purchases where not livemode), 'revenue_test_cents', (select coalesce(sum(amount_total), 0) from purchases where not livemode and status = 'credited'),
    'orphans', (select count(*) from purchases where status = 'orphan'), 'items_active', (select count(*) from shop_items where active and game = 'classic'));
end $$;

create or replace function public.admin_find_players(p_q text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  return coalesce((select jsonb_agg(r) from (select u.id, u.email, u.created_at, u.last_sign_in_at, coalesce(w.syn, 0) as syn, p.last_seen, p.level,
      rth_banned(u.id) as banned, exists (select 1 from admins a where a.user_id = u.id) as admin
    from auth.users u left join wallets w on w.user_id = u.id left join presence p on p.user_id = u.id
    where coalesce(p_q, '') = '' or u.email ilike '%' || p_q || '%' or u.id::text = p_q
    order by coalesce(p.last_seen, u.last_sign_in_at, u.created_at) desc nulls last limit 50) r), '[]'::jsonb);
end $$;

create or replace function public.admin_player(p_user uuid) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  return jsonb_build_object('user', (select jsonb_build_object('id', id, 'email', email, 'created_at', created_at, 'last_sign_in_at', last_sign_in_at) from auth.users where id = p_user),
    'syn', rth_balance(p_user), 'presence', (select to_jsonb(p) from presence p where user_id = p_user), 'ban', (select to_jsonb(b) from bans b where user_id = p_user),
    'save', (select jsonb_build_object('updated_at', updated_at, 'level', data->'level', 'bytes', pg_column_size(data)) from saves where user_id = p_user and game = 'roadtoher'),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.item_id, 'name', s.name, 'kind', s.kind, 'qty', i.qty, 'equipped', i.equipped) order by i.acquired_at desc)
      from inventory i left join shop_items s on s.id = i.item_id where i.user_id = p_user), '[]'::jsonb),
    'ledger', coalesce((select jsonb_agg(l) from (select delta, reason, created_at from syn_ledger where user_id = p_user order by created_at desc limit 40) l), '[]'::jsonb),
    'purchases', coalesce((select jsonb_agg(q) from (select stripe_session_id, pack_id, syn, amount_total, currency, livemode, status, created_at from purchases where user_id = p_user order by created_at desc limit 40) q), '[]'::jsonb));
end $$;

create or replace function public.admin_grant_syn(p_user uuid, p_amount bigint, p_note text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare bal bigint;
begin perform admin_check();
  if p_amount is null or p_amount = 0 or abs(p_amount) > 10000000 then return jsonb_build_object('ok', false, 'error', 'bad_amount'); end if;
  if not exists (select 1 from auth.users where id = p_user) then return jsonb_build_object('ok', false, 'error', 'no_such_player'); end if;
  insert into wallets (user_id, syn) values (p_user, greatest(p_amount, 0))
    on conflict (user_id) do update set syn = greatest(wallets.syn + p_amount, 0), updated_at = now() returning syn into bal;
  insert into syn_ledger (user_id, delta, reason, game) values (p_user, p_amount, 'admin:' || left(coalesce(nullif(p_note, ''), 'grant'), 60), 'roadtoher');
  perform admin_log('grant_syn', p_user, jsonb_build_object('amount', p_amount, 'note', p_note));
  return jsonb_build_object('ok', true, 'syn', bal);
end $$;

create or replace function public.admin_grant_item(p_user uuid, p_item text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare it shop_items;
begin perform admin_check();
  select * into it from shop_items where id = p_item;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_such_item'); end if;
  if not exists (select 1 from auth.users where id = p_user) then return jsonb_build_object('ok', false, 'error', 'no_such_player'); end if;
  insert into inventory (user_id, item_id, qty, game, equipped, acquired_at) values (p_user, p_item, 1, it.game, false, now())
    on conflict (user_id, item_id) do update set qty = case when it.consumable then inventory.qty + 1 else greatest(inventory.qty, 1) end, acquired_at = now();
  perform admin_log('grant_item', p_user, jsonb_build_object('item', p_item));
  return jsonb_build_object('ok', true, 'item', p_item, 'name', it.name);
end $$;

create or replace function public.admin_orders(p_filter text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  return coalesce((select jsonb_agg(r) from (select p.stripe_session_id, p.user_id, u.email, p.pack_id, p.syn, p.amount_total, p.currency, p.livemode, p.status, p.created_at
    from purchases p left join auth.users u on u.id = p.user_id
    where coalesce(p_filter, 'all') = 'all' or (p_filter = 'live' and p.livemode) or (p_filter = 'test' and not p.livemode) or p.status = p_filter
    order by p.created_at desc limit 100) r), '[]'::jsonb);
end $$;

-- an order whose webhook landed with no player (status orphan): attach it to the right player and credit the SYN once
create or replace function public.admin_regrant_order(p_session text, p_user uuid) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o purchases;
begin perform admin_check();
  select * into o from purchases where stripe_session_id = p_session for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_such_order'); end if;
  if o.status <> 'orphan' then return jsonb_build_object('ok', false, 'error', 'already_' || o.status); end if;
  if p_user is null or not exists (select 1 from auth.users where id = p_user) then return jsonb_build_object('ok', false, 'error', 'no_such_player'); end if;
  update purchases set user_id = p_user, status = 'credited' where stripe_session_id = p_session;
  insert into wallets (user_id, syn) values (p_user, o.syn) on conflict (user_id) do update set syn = wallets.syn + excluded.syn, updated_at = now();
  insert into syn_ledger (user_id, delta, reason) values (p_user, o.syn, 'purchase:' || p_session);
  perform admin_log('regrant_order', p_user, jsonb_build_object('session', p_session, 'syn', o.syn));
  return jsonb_build_object('ok', true, 'syn', o.syn);
end $$;

create or replace function public.admin_message(p_user uuid, p_title text, p_body text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v bigint;
begin perform admin_check();
  if coalesce(trim(p_title), '') = '' or coalesce(trim(p_body), '') = '' then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  insert into mailbox (user_id, title, body, created_by) values (p_user, left(p_title, 80), left(p_body, 2000), auth.uid()) returning id into v;
  perform admin_log(case when p_user is null then 'message_all' else 'message' end, p_user, jsonb_build_object('id', v, 'title', p_title));
  return jsonb_build_object('ok', true, 'id', v);
end $$;

create or replace function public.admin_ban(p_user uuid, p_reason text, p_hours int) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  if exists (select 1 from admins where user_id = p_user) then return jsonb_build_object('ok', false, 'error', 'cannot_ban_admin'); end if;
  insert into bans (user_id, reason, until, banned_by) values (p_user, left(p_reason, 200), case when coalesce(p_hours, 0) > 0 then now() + make_interval(hours => p_hours) end, auth.uid())
    on conflict (user_id) do update set reason = excluded.reason, until = excluded.until, banned_by = excluded.banned_by, created_at = now();
  perform admin_log('ban', p_user, jsonb_build_object('reason', p_reason, 'hours', p_hours));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_unban(p_user uuid) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check(); delete from bans where user_id = p_user; perform admin_log('unban', p_user, null); return jsonb_build_object('ok', true); end $$;

create or replace function public.admin_set_setting(p_key text, p_value jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  if p_key not in ('maintenance', 'motd') then return jsonb_build_object('ok', false, 'error', 'bad_key'); end if;
  insert into settings (key, value, updated_at) values (p_key, p_value, now()) on conflict (key) do update set value = excluded.value, updated_at = now();
  perform admin_log('setting', null, jsonb_build_object('key', p_key, 'value', p_value));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_settings() returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check(); return coalesce((select jsonb_object_agg(key, value) from settings), '{}'::jsonb); end $$;

create or replace function public.admin_audit_log(p_limit int) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  return coalesce((select jsonb_agg(r) from (select a.id, a.action, a.target, u.email as target_email, a.detail, a.created_at from admin_audit a
    left join auth.users u on u.id = a.target order by a.id desc limit least(greatest(coalesce(p_limit, 100), 1), 500)) r), '[]'::jsonb);
end $$;

-- anti-cheat flags: big SYN with no purchases, heavy play earning in 24 h, ledger spam in 1 h
create or replace function public.admin_flags() returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  return coalesce((select jsonb_agg(r) from (
    select w.user_id, u.email, 'big_balance_no_purchase' as flag, w.syn as value from wallets w join auth.users u on u.id = w.user_id
      where w.syn > 1000000 and not exists (select 1 from purchases p where p.user_id = w.user_id and p.status = 'credited')
    union all select l.user_id, u.email, 'earn_24h', sum(l.delta) from syn_ledger l join auth.users u on u.id = l.user_id
      where l.reason like 'earn:%' and l.created_at > now() - interval '24 hours' group by l.user_id, u.email having sum(l.delta) > 200000
    union all select l.user_id, u.email, 'ledger_rows_1h', count(*) from syn_ledger l join auth.users u on u.id = l.user_id
      where l.created_at > now() - interval '1 hour' group by l.user_id, u.email having count(*) > 600
    order by 4 desc limit 100) r), '[]'::jsonb);
end $$;

do $$ declare f text; begin
  foreach f in array array['rth_is_admin()', 'rth_banned(uuid)', 'rth_ban_guard()', 'rth_heartbeat(int, text)', 'admin_log(text, uuid, jsonb)', 'admin_check()', 'admin_stats()',
    'admin_find_players(text)', 'admin_player(uuid)', 'admin_grant_syn(uuid, bigint, text)', 'admin_grant_item(uuid, text)', 'admin_orders(text)', 'admin_regrant_order(text, uuid)',
    'admin_message(uuid, text, text)', 'admin_ban(uuid, text, int)', 'admin_unban(uuid)', 'admin_set_setting(text, jsonb)', 'admin_settings()', 'admin_audit_log(int)', 'admin_flags()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['rth_is_admin()', 'rth_heartbeat(int, text)', 'admin_stats()', 'admin_find_players(text)', 'admin_player(uuid)', 'admin_grant_syn(uuid, bigint, text)',
    'admin_grant_item(uuid, text)', 'admin_orders(text)', 'admin_regrant_order(text, uuid)', 'admin_message(uuid, text, text)', 'admin_ban(uuid, text, int)', 'admin_unban(uuid)',
    'admin_set_setting(text, jsonb)', 'admin_settings()', 'admin_audit_log(int)', 'admin_flags()'] loop
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
select 'admin panel ready' as status, (select count(*) from public.admins) as admins, (select count(*) from public.settings) as settings;
