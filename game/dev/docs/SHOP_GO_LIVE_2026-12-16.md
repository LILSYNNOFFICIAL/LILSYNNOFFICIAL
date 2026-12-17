# Shop go-live + all items + admin panel (owner 2026-12-16 6:19 PM PT)

Owner: "make shop go live - contact@lilsynn.com gets all items - also, build the admin panel - there should be documentation on this" (admin spec = README "Admin panel").
Status 2026-12-16 ~7:45 PM PT: all items to contact@lilsynn.com DONE (526 rows); admin panel BUILT (README 162). Stripe go-live NOT yet done: waiting on the Stripe sign-in authenticator code.

## Findings (read-only, 2026-12-16 ~6:25 PM PT)
- Stripe "LIL SYNN GAME" acct_1UiIsFH7LHuLomXt: fully activated, no open tasks, Payments + Payouts active, daily automatic payouts to bank. LIVE: 0 products (not needed: syn-checkout uses inline price_data from its TIERS table), NO live secret key, NO live webhook. TEST webhook we_1UiLCxH7LHuLomXt7i37LyEY -> .../functions/v1/stripe-webhook (checkout.session.completed).
- Supabase hmhyfzwxvghagmkqlquh: functions drive-audio, shop-buy (rpc buy_item), stripe-webhook (rpc credit_purchase; skips test events unless RTH_ALLOW_TEST_CREDIT), syn-checkout (refuses live keys unless RTH_ALLOW_LIVE=1). Secrets set: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET. Sources: docs/supabase/edge_function_sources_2026-12-16.md.
- Tables: inventory, purchases, saves, shop_items, syn_ledger, wallets (columns: docs/supabase/schema_2026-12-16.md). RPCs: buy_item, credit_purchase, rth_balance, rth_buy, rth_earn, rth_merge_guest, rth_spend, rth_use_item, rth_wallet, shop_equip.
- contact@lilsynn.com user id f2737e3a-9c92-428b-b27f-7a2d8e7f43b4. Active classic items: 526 (accessory 142, boost 24, clothing 173, mount 43, outfit 49, sunglasses 52, weapon 43).

## Go-live steps (owner approved "make shop go live")
1. Stripe LIVE: create a restricted key (Checkout Sessions write) -> save to Supabase secret STRIPE_SECRET_KEY (browser capture, never in repo).
2. Stripe LIVE: add webhook destination https://hmhyfzwxvghagmkqlquh.supabase.co/functions/v1/stripe-webhook, event checkout.session.completed -> its signing secret into STRIPE_WEBHOOK_SECRET.
3. Supabase secret RTH_ALLOW_LIVE=1.
4. game/dev/js/online.js CFG.stripeMode 'live'; check /game/shop page uses the same flag; publish.
5. One real small purchase test by the owner ($5 pack), confirm SYN credited + purchases row.
Note: after the switch, TEST checkouts stop working (one key at a time).

## All items to contact@lilsynn.com
Insert one inventory row per active classic shop_items id for user f2737e3a-... (on conflict do nothing); check inventory columns first. Log it in syn_ledger/purchases only if the schema needs it.

## Admin panel
Per README "Admin panel" build plan, steps 1-5. Not started.
