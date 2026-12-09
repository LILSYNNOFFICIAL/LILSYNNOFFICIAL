# Forge cards in the premium store (Supabase) — TODO for the owner

Owner request 2026-12-09 #8: "forge cards purchasable in the shop". **Status: client-side only.** The in-game Merchant
(SYN earned in play) sells them now (Merchant → Items). The premium store (lilsynn.com/game/shop and the in-game 🛒 STORE)
reads `public.shop_items` on Supabase project `hmhyfzwxvghagmkqlquh`; **nothing below has been run** (no Supabase/Stripe
change was made, per owner). Run it when you sign Hark in, or paste it into the Supabase SQL editor yourself.

## What already works in the game client (game/dev, not published)
- `js/online-ui.js applyBoost()`: when a player presses **Use** on an owned store item whose `stats.forge_card` is set,
  the game adds `stats.qty` (default 1) of that forge card to the Forge card pouch (`s.inv[<forge_card>]`) and saves.
- Card ids the game understands: `forge_minor` (Lucky Note, +10% forge success), `forge_major` (Harmony, +20%),
  `forge_perfect` (Perfect Pitch, +40%). Up to 3 cards per forge attempt (`js/forge.js`).
- Store items are consumable: `rth_buy` adds them to `inventory`, `rth_use_item` takes one away (already live, see
  `supabase/migrations/20261203190000_rth_accounts_wallet.sql`).

## SQL (PROPOSED prices, owner to confirm)
Column names below are the ones the client reads (`id, game, active, featured, name, description, kind, price_syn,
consumable, is_new, hot, stats`). **Check them against `20261202130000_shop.sql` (the shared shop migration, not in
this repo) before running**; drop any column that does not exist there.

Store price bands are in SYN (500 SYN = $1, README §8.4). Merchant prices (play SYN) are 15 / 40 / 100; the premium store
sells bundles so it never undercuts play.

```sql
-- Forge cards for the premium store (Road to Her). Idempotent.
insert into public.shop_items (id, game, active, featured, name, description, kind, price_syn, consumable, is_new, hot, stats)
values
  ('rth_forge_minor_5',   'classic', true, 0, 'Forge Cards · Lucky Note ×5',
   'Five Lucky Note forge cards: +10% success each at the Forge (up to 3 per forge).', 'boost', 1500, true, true, false,
   '{"forge_card":"forge_minor","qty":5,"art":"bh_boost_skeleton_key","hue":45}'::jsonb),
  ('rth_forge_major_5',   'classic', true, 0, 'Forge Cards · Harmony ×5',
   'Five Harmony forge cards: +20% success each at the Forge (up to 3 per forge).', 'boost', 3500, true, true, false,
   '{"forge_card":"forge_major","qty":5,"art":"bh_boost_skeleton_key","hue":300}'::jsonb),
  ('rth_forge_perfect_3', 'classic', true, 1, 'Forge Cards · Perfect Pitch ×3',
   'Three Perfect Pitch forge cards: +40% success each at the Forge (up to 3 per forge).', 'boost', 6000, true, true, true,
   '{"forge_card":"forge_perfect","qty":3,"art":"bh_boost_skeleton_key","hue":200}'::jsonb)
on conflict (id) do update set name = excluded.name, description = excluded.description, price_syn = excluded.price_syn,
  consumable = excluded.consumable, stats = excluded.stats, active = excluded.active;
```

Notes
- `stats.art` / `stats.hue`: the store borrows an existing art file tinted by hue until the items get their own art
  (`online-ui.js artOf`). `bh_boost_skeleton_key` is an existing file in game/dev/assets/store/ (tinted by hue).
- Fairness (README §8.4 "not pay to win, but can be"): forge cards only raise the success chance; every card can also be
  earned in play (NPC quests, mob drops, the Merchant).
- After running: open /game/dev, sign in, buy one pack with test SYN, press **Use**, open the workbench → Card pouch and
  check the count. Stripe stays TEST mode.
- To remove: `update public.shop_items set active = false where id like 'rth_forge_%';`
