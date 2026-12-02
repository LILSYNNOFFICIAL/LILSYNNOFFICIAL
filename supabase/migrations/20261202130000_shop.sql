-- LIL SYNN GAMES store: catalogue, wallets, inventory, purchases, SYN ledger (README game/classic 7.10).
-- Idempotent: safe to run again. Written to MATCH the schema that is already live on project hmhyfzwxvghagmkqlquh
-- (created 2026-12-02 from the lost bh-shop branch): it only adds missing columns, grants and functions, and keeps
-- every existing row, the RPCs buy_item / credit_purchase that the deployed Edge Functions call, and their contracts.
-- SYN is only ever credited or debited server-side: stripe-webhook -> credit_purchase, shop-buy -> buy_item, both
-- with the service role. Clients can read their own rows and equip items they own, nothing else.

-- ---------- tables ----------
create table if not exists public.shop_items (
  id text primary key,
  game text not null default 'classic',
  kind text not null,
  name text not null,
  price_syn bigint not null check (price_syn > 0),
  stats jsonb not null default '{}'::jsonb,
  consumable boolean not null default false,
  active boolean not null default true,
  sort integer not null default 0
);
alter table public.shop_items add column if not exists game text not null default 'classic';
alter table public.shop_items add column if not exists stats jsonb not null default '{}'::jsonb;
alter table public.shop_items add column if not exists consumable boolean not null default false;
alter table public.shop_items add column if not exists active boolean not null default true;
alter table public.shop_items add column if not exists sort integer not null default 0;
alter table public.shop_items add column if not exists description text not null default '';
alter table public.shop_items add column if not exists icon text;
alter table public.shop_items add column if not exists hot boolean not null default false;
alter table public.shop_items add column if not exists sale boolean not null default false;
alter table public.shop_items add column if not exists is_new boolean not null default false;
alter table public.shop_items add column if not exists was_price bigint;
alter table public.shop_items add column if not exists sale_ends timestamptz;
alter table public.shop_items add column if not exists featured integer not null default 0;
alter table public.shop_items add column if not exists created_at timestamptz not null default now();
-- kinds: the original eight plus outfit and boost
alter table public.shop_items drop constraint if exists shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check check (kind = any (array['mount','weapon','armor','clothing','accessory','sunglasses','item','bundle','outfit','boost']));
create index if not exists shop_items_game_idx on public.shop_items (game, active);

create table if not exists public.wallets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  syn bigint not null default 0 check (syn >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.inventory (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null references public.shop_items (id),
  qty integer not null default 1 check (qty >= 0),
  acquired_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table public.inventory add column if not exists game text not null default 'classic';
alter table public.inventory add column if not exists equipped boolean not null default false;

create table if not exists public.purchases (
  id bigserial primary key,
  stripe_session_id text unique,
  user_id uuid references auth.users (id) on delete set null,
  pack_id text,
  syn bigint,
  amount_total bigint,
  currency text,
  livemode boolean,
  status text,
  created_at timestamptz not null default now()
);

create table if not exists public.syn_ledger (
  id bigserial primary key,
  user_id uuid references auth.users (id) on delete set null,
  delta bigint not null,
  reason text not null,
  created_at timestamptz not null default now()
);
alter table public.syn_ledger add column if not exists game text not null default 'classic';

-- ---------- row level security: own rows only (policy names match the live ones) ----------
alter table public.shop_items enable row level security;
alter table public.wallets enable row level security;
alter table public.inventory enable row level security;
alter table public.purchases enable row level security;
alter table public.syn_ledger enable row level security;

drop policy if exists "catalogue public" on public.shop_items;
create policy "catalogue public" on public.shop_items for select using (active);
drop policy if exists "own wallet" on public.wallets;
create policy "own wallet" on public.wallets for select using (auth.uid() = user_id);
drop policy if exists "own inventory" on public.inventory;
create policy "own inventory" on public.inventory for select using (auth.uid() = user_id);
drop policy if exists "own purchases" on public.purchases;
create policy "own purchases" on public.purchases for select using (auth.uid() = user_id);
drop policy if exists "own ledger" on public.syn_ledger;
create policy "own ledger" on public.syn_ledger for select using (auth.uid() = user_id);

-- read-only for clients (the live project had no SELECT grants, so the store could not read anything)
revoke insert, update, delete, truncate on public.shop_items, public.wallets, public.inventory, public.purchases, public.syn_ledger from anon, authenticated;
grant select on public.shop_items to anon, authenticated;
grant select on public.wallets, public.inventory, public.purchases, public.syn_ledger to authenticated;

-- ---------- server-only RPCs (service role; called by the Edge Functions) ----------
-- shop-buy -> buy_item: price checked server-side, debit, grant, log, one transaction. Same signature, return and
-- error codes as the live version; now also records the item's game.
create or replace function public.buy_item(p_user uuid, p_item text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare it shop_items; bal bigint;
begin
  select * into it from shop_items where id = p_item and active;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_such_item'); end if;
  if not it.consumable and exists (select 1 from inventory where user_id = p_user and item_id = p_item and qty > 0) then
    return jsonb_build_object('ok', false, 'error', 'already_owned');
  end if;
  update wallets set syn = syn - it.price_syn, updated_at = now() where user_id = p_user and syn >= it.price_syn returning syn into bal;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_enough_syn'); end if;
  insert into inventory (user_id, item_id, qty, game) values (p_user, p_item, 1, it.game)
    on conflict (user_id, item_id) do update set qty = inventory.qty + 1, acquired_at = now();
  insert into syn_ledger (user_id, delta, reason, game) values (p_user, -it.price_syn, 'buy:' || p_item, it.game);
  return jsonb_build_object('ok', true, 'syn', bal, 'item', p_item);
end $function$;

-- stripe-webhook -> credit_purchase: idempotent by Checkout Session id (a replayed webhook credits nothing).
-- Unchanged from the live version.
create or replace function public.credit_purchase(p_session text, p_user uuid, p_pack text, p_syn bigint, p_amount bigint, p_currency text, p_live boolean)
returns text language plpgsql security definer set search_path to 'public' as $function$
begin
  insert into purchases (stripe_session_id, user_id, pack_id, syn, amount_total, currency, livemode, status)
    values (p_session, p_user, p_pack, p_syn, p_amount, p_currency, p_live, case when p_user is null then 'orphan' else 'credited' end)
    on conflict (stripe_session_id) do nothing;
  if not found then return 'duplicate'; end if;
  if p_user is null then return 'orphan'; end if;
  insert into wallets (user_id, syn) values (p_user, p_syn)
    on conflict (user_id) do update set syn = wallets.syn + excluded.syn, updated_at = now();
  insert into syn_ledger (user_id, delta, reason) values (p_user, p_syn, 'purchase:' || p_session);
  return 'credited';
end $function$;

-- SECURITY: Postgres grants EXECUTE to PUBLIC by default, so without this anyone with the publishable key could call
-- credit_purchase (free SYN) or buy_item for another user. Service role only.
revoke all on function public.buy_item(uuid, text) from public, anon, authenticated;
revoke all on function public.credit_purchase(text, uuid, text, bigint, bigint, text, boolean) from public, anon, authenticated;
grant execute on function public.buy_item(uuid, text) to service_role;
grant execute on function public.credit_purchase(text, uuid, text, bigint, bigint, text, boolean) to service_role;

-- Equip / unequip an owned item (the signed-in player's own rows only). One equipped item per kind per game.
create or replace function public.shop_equip(p_item text, p_on boolean)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_uid uuid := auth.uid(); v_kind text; v_game text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  select s.kind, s.game into v_kind, v_game from inventory i join shop_items s on s.id = i.item_id
    where i.user_id = v_uid and i.item_id = p_item and i.qty > 0;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_owned'); end if;
  if v_kind in ('item', 'boost') then return jsonb_build_object('ok', false, 'error', 'not_equippable'); end if;
  if p_on then
    update inventory i set equipped = false from shop_items s
      where s.id = i.item_id and i.user_id = v_uid and s.kind = v_kind and s.game = v_game and i.item_id <> p_item;
  end if;
  update inventory set equipped = p_on where user_id = v_uid and item_id = p_item;
  return jsonb_build_object('ok', true, 'item', p_item, 'equipped', p_on);
end $function$;
revoke all on function public.shop_equip(text, boolean) from public, anon;
grant execute on function public.shop_equip(text, boolean) to authenticated;

-- ---------- first Broken Hearts catalogue (premium scale, README 7.10). on conflict do nothing: edits made in the
-- dashboard (sales, hot/new flags, prices) are never overwritten by a re-run. ----------
insert into public.shop_items (id, game, kind, name, description, price_syn, stats, icon, hot, sale, is_new, featured, active) values
 ('bh_shades_nebula_gold', 'classic', 'sunglasses', 'Gold Nebula Aviators', 'Gold-rimmed aviators with a living nebula in the lenses.', 12000, '{"crit_pct":5,"slot":"face","cosmetic":true}', '🕶', true, false, false, 90, true),
 ('bh_shades_neon_visor', 'classic', 'sunglasses', 'Neon Visor', 'A wraparound cyan visor that glows in the dark.', 8000, '{"pickup_radius_pct":10,"slot":"face","cosmetic":true}', '🥽', false, false, true, 40, true),
 ('bh_shades_heart_frames', 'classic', 'sunglasses', 'Heart-Frame Shades', 'Pink heart frames. Every broken heart is worth a little more.', 5000, '{"syn_from_hearts_pct":5,"slot":"face","cosmetic":true}', '😎', false, false, true, 30, true),
 ('bh_acc_crown_chain', 'classic', 'accessory', 'Crown Chain', 'A heavy gold chain with a small jewelled crown.', 25000, '{"crit_pct":8,"card_cooldown_pct":-5,"slot":"neck","cosmetic":true}', '👑', false, false, false, 50, true),
 ('bh_acc_star_earring', 'classic', 'accessory', 'Star Earring', 'A silver star that catches the neon.', 15000, '{"card_cooldown_pct":-8,"slot":"ear","cosmetic":true}', '✨', false, false, true, 20, true),
 ('bh_cloth_galaxy_hoodie', 'classic', 'clothing', 'Galaxy Hoodie', 'An oversized hoodie printed with a slow-turning galaxy.', 35000, '{"max_hearts":1,"block_pct":5,"slot":"top","cosmetic":true}', '🧥', true, false, false, 80, true),
 ('bh_cloth_chrome_bomber', 'classic', 'clothing', 'Chrome Bomber', 'A mirror-chrome bomber jacket.', 45000, '{"block_pct":8,"slot":"top","cosmetic":true}', '🧥', false, false, false, 35, true),
 ('bh_cloth_neon_boots', 'classic', 'clothing', 'Neon Combat Boots', 'Chunky boots with pink light-strip soles.', 20000, '{"move_speed_pct":6,"slot":"feet","cosmetic":true}', '🥾', false, false, true, 25, true),
 ('bh_outfit_synthwave', 'classic', 'outfit', 'Synthwave Set', 'Full outfit: hoodie, jeans and boots in synthwave pink and cyan. Set bonus: +10% damage.', 100000, '{"set_damage_pct":10,"block_cap_pct":65,"max_hearts":1,"slot":"outfit","cosmetic":true}', '🌆', true, false, false, 95, true),
 ('bh_outfit_midnight_prince', 'classic', 'outfit', 'Midnight Prince Set', 'Full outfit: velvet coat, crown pin and silver boots. Set bonus: faster dash.', 150000, '{"dash_cooldown_pct":-20,"block_cap_pct":65,"max_hearts":2,"slot":"outfit","cosmetic":true}', '🌙', false, false, true, 70, true),
 ('bh_boost_guardian_elixir', 'classic', 'boost', 'Guardian Elixir', 'Full heal plus a 10-second shield.', 3000, '{"heal":"full","shield_s":10}', '🧪', false, false, false, 15, true),
 ('bh_boost_double_hearts', 'classic', 'boost', 'Double Hearts (10 min)', 'Every broken heart counts twice for 10 minutes.', 5000, '{"heart_mult":2,"minutes":10}', '💞', true, false, false, 60, true),
 ('bh_boost_revive_token', 'classic', 'boost', 'Revive Token', 'Get back up where you fell, once.', 8000, '{"revive":1}', '🔆', false, false, false, 10, true),
 ('bh_boost_skeleton_key', 'classic', 'boost', 'Skeleton Key', 'Opens one locked gate or chest.', 1500, '{"keys":1}', '🗝', false, false, false, 5, true),
 ('bh_wpn_thunder_mic', 'classic', 'weapon', 'Thunder Mic', 'LIL SYNN''s mic, charged. Hits chain lightning to two nearby foes.', 60000, '{"who":"lil","damage_vs_best_merchant":1.6,"max_level":15,"effect":"chain lightning","earnable":"Also a rare drop from the World 3 boss"}', '🎤', true, false, false, 85, true),
 ('bh_wpn_heartsteal_blade', 'classic', 'weapon', 'Heartsteal Blade', 'A blade that hums. Every hit mends a little of you.', 90000, '{"who":"lil","damage_vs_best_merchant":1.8,"max_level":15,"effect":"lifesteal hearts","earnable":"Also earned by clearing World 5"}', '🗡', false, false, true, 75, true),
 ('bh_wpn_supernova_bow', 'classic', 'weapon', 'Supernova Bow', 'Her bow, reforged in starfire. Arrows burn.', 120000, '{"who":"girl","damage_vs_best_merchant":1.9,"max_level":15,"effect":"burn","earnable":"Also a rare drop from the World 7 boss"}', '🏹', false, false, true, 65, true),
 ('bh_mount_neon_board', 'classic', 'mount', 'Neon Hoverboard', 'A hoverboard with pink underglow. 1.4× running speed.', 80000, '{"speed_mult":1.4}', '🛹', false, false, true, 55, true),
 ('bh_mount_pink_wolf', 'classic', 'mount', 'Pink Wolf', 'A loyal neon wolf. 1.8× running speed.', 150000, '{"speed_mult":1.8}', '🐺', true, false, false, 88, true),
 ('bh_mount_star_stag', 'classic', 'mount', 'Star Stag', 'A stag made of starlight. 2.2× running speed.', 250000, '{"speed_mult":2.2}', '🦌', false, false, false, 92, true)
on conflict (id) do nothing;
-- boosts are consumables (buy again any time); keep the old sort column in step with featured for the seeded rows
update public.shop_items set consumable = true where id like 'bh_boost_%' and not consumable;
update public.shop_items set sort = featured where id like 'bh_%' and sort = 0 and featured <> 0;
