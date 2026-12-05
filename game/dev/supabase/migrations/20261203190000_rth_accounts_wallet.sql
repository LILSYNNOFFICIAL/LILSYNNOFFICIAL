-- ROAD TO HER (/game/, dev copy /game/dev/): accounts, cloud save and the one SYN wallet (README §8.1, §8.4, §12.5).
-- Builds on the shared store schema already live on project hmhyfzwxvghagmkqlquh (supabase/migrations/20261202130000_shop.sql:
-- shop_items, wallets, inventory, purchases, syn_ledger, buy_item, credit_purchase, shop_equip). One wallet per account
-- for every LIL SYNN game and for lilsynn.com/game/shop. Idempotent: safe to run again.
--
-- Rules
--  * Clients can only READ their own wallet / inventory / purchases / ledger rows (RLS + grants from the shop migration).
--  * Every SYN change happens in a SECURITY DEFINER function below; nothing on the client sets a balance.
--  * Real-money SYN only arrives through stripe-webhook -> credit_purchase (service role).
--  * SYN earned in play is credited by rth_earn with a hard server cap (per call and per 24 h), because a browser game
--    can't prove what happened in play. Merchant spending (rth_spend) can only lower the player's own balance.
--  * Store items are bought with rth_buy (price read from shop_items on the server, one transaction).

-- ---------- cloud saves: game 'roadtoher' is already allowed by saves_game_check; own rows only ----------
alter table public.saves enable row level security;
grant select, insert, update, delete on public.saves to authenticated;
revoke all on public.saves from anon;
-- keep a save from growing without bound (a full save is a few KB)
alter table public.saves drop constraint if exists saves_data_size;
alter table public.saves add constraint saves_data_size check (pg_column_size(data) < 262144);

-- ---------- helpers ----------
create or replace function public.rth_balance(p_user uuid) returns bigint
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select syn from wallets where user_id = p_user), 0)
$$;
revoke all on function public.rth_balance(uuid) from public, anon, authenticated;

-- ---------- wallet snapshot: balance + owned items (creates the wallet row on first call) ----------
create or replace function public.rth_wallet() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  insert into wallets (user_id, syn) values (v_uid, 0) on conflict (user_id) do nothing;
  return jsonb_build_object('ok', true, 'syn', rth_balance(v_uid),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', item_id, 'qty', qty, 'equipped', equipped))
                       from inventory where user_id = v_uid and qty > 0), '[]'::jsonb));
end $$;

-- ---------- SYN earned in play (capped) ----------
-- Caps: one call grants at most 100 SYN; at most 1,500 SYN per rolling 24 h per account from play.
-- (Phase 1 play pays 1-10 SYN at a time; the store's cheapest item is 1,500 SYN, so the cap never blocks honest play
--  but stops a tampered client from minting store money.)
create or replace function public.rth_earn(p_amount integer, p_source text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_used bigint; v_grant bigint; v_bal bigint;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  if p_amount is null or p_amount < 1 then return jsonb_build_object('ok', false, 'error', 'bad_amount'); end if;
  if p_source is null or p_source !~ '^[a-z_]{2,24}$' then p_source := 'play'; end if;
  perform pg_advisory_xact_lock(hashtext('rth_earn:' || v_uid::text));
  select coalesce(sum(delta), 0) into v_used from syn_ledger
    where user_id = v_uid and reason like 'earn:%' and created_at > now() - interval '24 hours';
  v_grant := greatest(0, least(p_amount, 100, 1500 - v_used));
  if v_grant > 0 then
    insert into wallets (user_id, syn) values (v_uid, v_grant)
      on conflict (user_id) do update set syn = wallets.syn + excluded.syn, updated_at = now();
    insert into syn_ledger (user_id, delta, reason, game) values (v_uid, v_grant, 'earn:' || p_source, 'roadtoher');
  end if;
  v_bal := rth_balance(v_uid);
  return jsonb_build_object('ok', true, 'granted', v_grant, 'capped', v_grant < p_amount, 'syn', v_bal);
end $$;

-- ---------- SYN spent at the Merchant (can only lower your own balance) ----------
create or replace function public.rth_spend(p_amount integer, p_reason text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_bal bigint;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  if p_amount is null or p_amount < 1 or p_amount > 100000 then return jsonb_build_object('ok', false, 'error', 'bad_amount'); end if;
  if p_reason is null or p_reason !~ '^[a-z0-9_:]{2,40}$' then p_reason := 'merchant'; end if;
  update wallets set syn = syn - p_amount, updated_at = now() where user_id = v_uid and syn >= p_amount returning syn into v_bal;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_enough_syn', 'syn', rth_balance(v_uid)); end if;
  insert into syn_ledger (user_id, delta, reason, game) values (v_uid, -p_amount, 'spend:' || p_reason, 'roadtoher');
  return jsonb_build_object('ok', true, 'syn', v_bal);
end $$;

-- ---------- guest SYN carried into the account on first sign-in (once per account, max 500) ----------
create or replace function public.rth_merge_guest(p_amount integer) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_grant bigint;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  perform pg_advisory_xact_lock(hashtext('rth_merge:' || v_uid::text));
  if exists (select 1 from syn_ledger where user_id = v_uid and reason = 'guest_merge') then
    return jsonb_build_object('ok', true, 'granted', 0, 'already', true, 'syn', rth_balance(v_uid));
  end if;
  v_grant := greatest(0, least(coalesce(p_amount, 0), 500));
  insert into wallets (user_id, syn) values (v_uid, v_grant)
    on conflict (user_id) do update set syn = wallets.syn + excluded.syn, updated_at = now();
  insert into syn_ledger (user_id, delta, reason, game) values (v_uid, v_grant, 'guest_merge', 'roadtoher');
  return jsonb_build_object('ok', true, 'granted', v_grant, 'syn', rth_balance(v_uid));
end $$;

-- ---------- buy a store item with SYN (price from shop_items, one transaction; wraps the shared buy_item) ----------
create or replace function public.rth_buy(p_item text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  if p_item is null or p_item !~ '^[a-z0-9_]{2,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_item'); end if;
  return buy_item(v_uid, p_item);
end $$;

-- ---------- use one consumable boost (Guardian Elixir, Double Hearts, Revive Token, Skeleton Key) ----------
create or replace function public.rth_use_item(p_item text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_qty integer;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  update inventory i set qty = i.qty - 1 from shop_items s
    where s.id = i.item_id and s.consumable and i.user_id = v_uid and i.item_id = p_item and i.qty > 0
    returning i.qty into v_qty;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_owned'); end if;
  insert into syn_ledger (user_id, delta, reason, game) values (v_uid, 0, 'use:' || p_item, 'roadtoher');
  return jsonb_build_object('ok', true, 'item', p_item, 'qty', v_qty);
end $$;

-- ---------- grants: signed-in players only ----------
revoke all on function public.rth_wallet() from public, anon;
revoke all on function public.rth_earn(integer, text) from public, anon;
revoke all on function public.rth_spend(integer, text) from public, anon;
revoke all on function public.rth_merge_guest(integer) from public, anon;
revoke all on function public.rth_buy(text) from public, anon;
revoke all on function public.rth_use_item(text) from public, anon;
grant execute on function public.rth_wallet() to authenticated;
grant execute on function public.rth_earn(integer, text) to authenticated;
grant execute on function public.rth_spend(integer, text) to authenticated;
grant execute on function public.rth_merge_guest(integer) to authenticated;
grant execute on function public.rth_buy(text) to authenticated;
grant execute on function public.rth_use_item(text) to authenticated;
