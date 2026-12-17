# Supabase project hmhyfzwxvghagmkqlquh (lilsynn-games) — Edge Function sources (verbatim)

Source: https://supabase.com/dashboard/project/hmhyfzwxvghagmkqlquh/functions/shop-buy/code
Files in function: index.ts (only file)

## shop-buy — index.ts

```ts
// Player spends purchased SYN on a store item. Requires the player's Supabase JWT (verify_jwt on).
// POST { item_id } -> { ok, syn, item } | { ok:false, error }
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const url = Deno.env.get('SUPABASE_URL')!;
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user }, error } = await admin.auth.getUser(jwt);
  if (error || !user) return json({ ok: false, error: 'not_signed_in' }, 401);
  let item_id = '';
  try { item_id = String((await req.json()).item_id ?? ''); } catch { /* empty */ }
  if (!/^[a-z0-9_]{2,64}$/.test(item_id)) return json({ ok: false, error: 'bad_item' }, 400);
  const { data, error: e2 } = await admin.rpc('buy_item', { p_user: user.id, p_item: item_id });
  if (e2) return json({ ok: false, error: 'server' }, 500);
  return json(data, data?.ok ? 200 : 400);
});
```
(26 lines total; line 26 blank)

---

Source: https://supabase.com/dashboard/project/hmhyfzwxvghagmkqlquh/functions/stripe-webhook/code
Files in function: index.ts (only file)

## stripe-webhook — index.ts

```ts
// LIL SYNN GAMES store: Stripe -> Supabase, credits purchased SYN. Deployed to project hmhyfzwxvghagmkqlquh as
// `stripe-webhook` with "Verify JWT" OFF (Stripe calls it, not a player). This file matches the live deployment of 2026-12-02.
// Secrets (Edge Function secrets, never in the repo): STRIPE_WEBHOOK_SECRET (whsec_...). NOT SET YET on 2026-12-02,
// so every call fails the signature check until it is added. SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// No Stripe API key needed: each SYN pack is a Stripe Payment Link whose metadata { pack_id, syn } is copied onto every
// Checkout Session it creates, and the store appends ?client_reference_id=<supabase user id> to the link.
// Crediting is idempotent by Checkout Session id (public.credit_purchase, service_role only): a replayed event returns
// 'duplicate' and credits nothing. A paid session without a valid user id is stored as 'orphan' for manual crediting.
import Stripe from 'npm:stripe@17';
import { createClient } from 'npm:@supabase/supabase-js@2';

const stripe = new Stripe('sk_unused', { httpClient: Stripe.createFetchHttpClient() });
const crypto = Stripe.createSubtleCryptoProvider();
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok');
  const sig = req.headers.get('stripe-signature') ?? '';
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, Deno.env.get('STRIPE_WEBHOOK_SECRET')!, undefined, crypto);
  } catch (e) {
    return new Response(`bad signature: ${(e as Error).message}`, { status: 400 });
  }
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const s = event.data.object as Stripe.Checkout.Session;
    // SECURITY 2026-12-09 (Hark): a TEST-mode payment (card 4242...) must never credit real SYN. Test events are skipped unless
    // the Edge Function secret RTH_ALLOW_TEST_CREDIT is set (e.g. to "1") for a deliberate test session. Answer 200 so Stripe
    // does not retry. NOTE: editing this file does not deploy it; redeploy `stripe-webhook` (Verify JWT OFF) for this to apply.
    if (!event.livemode && !Deno.env.get('RTH_ALLOW_TEST_CREDIT')) return new Response('test event skipped (RTH_ALLOW_TEST_CREDIT not set)');
    if (s.payment_status !== 'paid') return new Response('pending');
    const syn = Number(s.metadata?.syn ?? 0);
    const pack = String(s.metadata?.pack_id ?? 'unknown');
    if (!syn) return new Response('no syn metadata', { status: 200 });
    const user = s.client_reference_id && UUID.test(s.client_reference_id) ? s.client_reference_id : null;
    const { data, error } = await db.rpc('credit_purchase', {
      p_session: s.id, p_user: user, p_pack: pack, p_syn: syn,
      p_amount: s.amount_total ?? null, p_currency: s.currency ?? null, p_live: !!s.livemode,
    });
    if (error) return new Response(`db error: ${error.message}`, { status: 500 }); // Stripe retries
    return new Response(String(data));
  }
  return new Response('ignored');
});
```
(47 lines total; line 47 blank)

---

Source: https://supabase.com/dashboard/project/hmhyfzwxvghagmkqlquh/functions/drive-audio/code
Files in function: index.ts (only file)

## drive-audio — index.ts

```ts
const TRACKLIST = 'https://lilsynn.com/game4/tracklist.json';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'range, content-type',
  'Access-Control-Expose-Headers': 'content-length, content-range, accept-ranges, content-type',
};

let allow = null; let allowAt = 0;

async function allowed(id) {
  if (!allow || Date.now() - allowAt > 10 * 60 * 1000) {
    try { const j = await (await fetch(TRACKLIST)).json(); const s = new Set((j.tracks || []).map((t) => t.id));
      if (j.endingTrackId) s.add(j.endingTrackId); if (j.openingTrackId) s.add(j.openingTrackId); allow = s; allowAt = Date.now(); } catch (_) {}
  }
  return !!allow && allow.has(id);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(id) || !(await allowed(id))) return new Response('not found', { status: 404, headers: CORS });
  const h = {}; const range = req.headers.get('range'); if (range) h['Range'] = range;
  const up = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { headers: h, redirect: 'follow' });
  const type = up.headers.get('content-type') || '';
  if (!up.ok || type.startsWith('text/html')) return new Response('drive error', { status: 502, headers: CORS });
  const out = new Headers(CORS);
  for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges']) { const v = up.headers.get(k); if (v) out.set(k, v); }
  if (!out.has('accept-ranges')) out.set('accept-ranges', 'bytes');
  out.set('cache-control', 'public, max-age=86400');
  return new Response(req.method === 'HEAD' ? null : up.body, { status: up.status, headers: out });
});
```
(29 lines total)

---

Source: https://supabase.com/dashboard/project/hmhyfzwxvghagmkqlquh/functions/syn-checkout/code
Files in function: index.ts (only file)

## syn-checkout — index.ts

```ts
// ROAD TO HER · SYN packs through Stripe Checkout (README §8.4). Deployed to Supabase project hmhyfzwxvghagmkqlquh as
// `syn-checkout` with "Verify JWT" ON.
//
// POST { pack_id: 'syn_5' … 'syn_700', return_url } with the player's Supabase access token (Authorization: Bearer <jwt>)
// -> 200 { url, id } : redirect the browser to url (Stripe-hosted Checkout)
// -> 400 { error: bad_pack | bad_return } · 401 { error: not_signed_in } · 403 { error: live_disabled } · 502 { error: stripe }
//
// The price and the SYN amount come ONLY from the PACKS table below (never from the client). The Supabase user id
// goes on the session as client_reference_id; metadata { pack_id, syn, game } rides along. The existing
// `stripe-webhook` function (README game/classic 7.10, same project) verifies Stripe's signature and calls
// public.credit_purchase, which credits the wallet once per Checkout Session id (idempotent).
//
// Secrets (Edge Function secrets only, never in the repo or the client):
//   STRIPE_SECRET_KEY  Stripe key. TEST key (sk_test_ / rk_test_) for now.
//   RTH_ALLOW_LIVE     must be "1" before a live key (sk_live_ / rk_live_) is accepted. Not set = live refused.
//   RTH_DEAL_ENDS      optional ISO date-time; after it the $100 launch deal reverts to 60,000 SYN.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// [usd, bonus %, SYN] — README §8.4 "SYN packs". Regular rate 500 SYN per $1 plus a growing bonus.
const TIERS: [number, number, number][] = [[5, 0, 2500], [10, 2, 5100], [20, 5, 10500], [30, 8, 16000], [50, 12, 28000], [60, 15, 34500], [100, 20, 60000], [150,
  24, 93000], [200, 27, 127000], [250, 30, 162500], [300, 33, 199500], [325, 35, 219500], [400, 38, 276000], [450, 42, 319500], [500, 45, 362500], [700, 50, 525000]];
const DEAL = { pack: 'syn_100', syn: 100000 };
const ALLOWED_RETURN = [/^https:\/\/(www\.)?lilsynn\.com\//, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//];

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

function packFor(id: string) {
  const t = TIERS.find(([usd]) => 'syn_' + usd === id); if (!t) return null;
  const ends = Deno.env.get('RTH_DEAL_ENDS'); const dealOn = !ends || Date.now() < Date.parse(ends);
  const syn = id === DEAL.pack && dealOn ? DEAL.syn : t[2];
  return { id, usd: t[0], bonus: t[1], syn, deal: id === DEAL.pack && dealOn };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });
  const key = Deno.env.get('STRIPE_SECRET_KEY') ?? '';
  if (!key) return json({ error: 'not_configured' }, 503);
  if (/_live_/.test(key) && Deno.env.get('RTH_ALLOW_LIVE') !== '1') return json({ error: 'live_disabled' }, 403);
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user }, error } = await admin.auth.getUser(jwt);
  if (error || !user) return json({ error: 'not_signed_in' }, 401);
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* empty */ }
  const pack = packFor(String(body.pack_id ?? ''));
  if (!pack) return json({ error: 'bad_pack' }, 400);
  const ret = String(body.return_url ?? 'https://lilsynn.com/game3/');
  if (!ALLOWED_RETURN.some((r) => r.test(ret)) || ret.length > 300) return json({ error: 'bad_return' }, 400);
  const base = ret.split('#')[0].split('?')[0];
  const f = new URLSearchParams();
  f.set('mode', 'payment');
  f.set('client_reference_id', user.id);
  if (user.email) f.set('customer_email', user.email);
  f.set('line_items[0][quantity]', '1');
  f.set('line_items[0][price_data][currency]', 'usd');
  f.set('line_items[0][price_data][unit_amount]', String(pack.usd * 100));
  f.set('line_items[0][price_data][product_data][name]', `${pack.syn.toLocaleString('en-US')} SYN`);
  f.set('line_items[0][price_data][product_data][description]', pack.deal ? 'LIL SYNN: ROAD TO HER · Launch deal (regular 60,000 SYN)' : `LIL SYNN: ROAD TO HER ·
  SYN pack${pack.bonus ? ` · +${pack.bonus}% bonus` : ''}`);
  for (const [k, v] of Object.entries({ pack_id: pack.id, syn: String(pack.syn), game: 'roadtoher' })) {
    f.set(`metadata[${k}]`, v); f.set(`payment_intent_data[metadata][${k}]`, v);
  }
  f.set('success_url', `${base}?paid=1&session_id={CHECKOUT_SESSION_ID}`);
  f.set('cancel_url', `${base}?paid=0`);
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' }, body: f,
  });
  const s = await r.json();
  if (!r.ok) { console.error('stripe', s?.error?.message); return json({ error: 'stripe' }, 502); }
  return json({ url: s.url, id: s.id, livemode: s.livemode });
});
```
(79 lines total; line 79 blank). Note: lines 65-66 (the product_data description string) and lines 25-26 (TIERS array) are long and wrap in the editor; leading spaces of wrapped visual rows are shown as rendered.

# Edge Function Secrets — https://supabase.com/dashboard/project/hmhyfzwxvghagmkqlquh/functions/secrets

Custom secrets (NAMES ONLY — values never shown/retrievable):
| NAME | DIGEST SHA256 (as shown) | UPDATED |
|---|---|---|
| STRIPE_WEBHOOK_SECRET | e830b7018e331974db8f7859ebdafec6b24b5689f4b54686817b4765b626bb2a | 02 Dec 2026 21:42:57 (+0000) |
| STRIPE_SECRET_KEY | 22af08bf10c076df25eee7d198d6b2c8a048036e076bfbfc8af4286836302417 | 04 Dec 2026 03:39:41 (+0000) |

Default (reserved) secrets available in every project: SUPABASE_URL, SUPABASE_DB_URL, SUPABASE_PUBLISHABLE_KEYS,
SUPABASE_SECRET_KEYS, SUPABASE_ANON_KEY (DEPRECATED), SUPABASE_SERVICE_ROLE_KEY (DEPRECATED), SUPABASE_JWKS,
SB_REGION, SB_EXECUTION_ID, DENO_DEPLOYMENT_ID.

Not set as secrets (referenced in function code): RTH_ALLOW_TEST_CREDIT, RTH_ALLOW_LIVE, RTH_DEAL_ENDS.

# Edge function summary (Verify JWT from each function's Settings page; version = deployments count on Functions list)
| name | URL | created | updated | deployments/version | Verify JWT with legacy secret |
|---|---|---|---|---|---|
| drive-audio | https://hmhyfzwxvghagmkqlquh.supabase.co/functions/v1/drive-audio | 12 days ago | 12 days ago | 1 | OFF (Value: 0) |
| shop-buy | https://hmhyfzwxvghagmkqlquh.supabase.co/functions/v1/shop-buy | 14 days ago | 14 days ago | 3 | ON (Value: 1) |
| stripe-webhook | https://hmhyfzwxvghagmkqlquh.supabase.co/functions/v1/stripe-webhook | 14 days ago | 7 days ago | 4 | OFF (Value: 0) |
| syn-checkout | https://hmhyfzwxvghagmkqlquh.supabase.co/functions/v1/syn-checkout | 13 days ago | 13 days ago | 1 | ON (Value: 1) |

# Verification pass (2026-12-16)
All four function sources re-opened at /functions/<name>/code and re-read; each function has exactly ONE file, `index.ts`
(files tree shows only index.ts; "No unimported files"). Re-read matched the sources saved above.
Line counts: shop-buy 26 lines, stripe-webhook 47 lines, drive-audio 29 lines, syn-checkout 79 lines.
In syn-checkout the long lines (25, 64-65) wrap on screen; the wrapped remainder is shown on the following visual row.
Nothing was edited: no "Deploy updates", no secret add/replace, no settings toggles were pressed. The only dashboard
prompt answered was the browser's "unsaved changes" prompt for the throwaway SQL Editor tab (discarded, read-only queries).

## RE-VERIFIED VERBATIM SOURCE — shop-buy/index.ts (26 lines)
// Player spends purchased SYN on a store item. Requires the player's Supabase JWT (verify_jwt on).
// POST { item_id } -> { ok, syn, item } | { ok:false, error }
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const url = Deno.env.get('SUPABASE_URL')!;
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user }, error } = await admin.auth.getUser(jwt);
  if (error || !user) return json({ ok: false, error: 'not_signed_in' }, 401);
  let item_id = '';
  try { item_id = String((await req.json()).item_id ?? ''); } catch { /* empty */ }
  if (!/^[a-z0-9_]{2,64}$/.test(item_id)) return json({ ok: false, error: 'bad_item' }, 400);
  const { data, error: e2 } = await admin.rpc('buy_item', { p_user: user.id, p_item: item_id });
  if (e2) return json({ ok: false, error: 'server' }, 500);
  return json(data, data?.ok ? 200 : 400);
});

## RE-VERIFIED VERBATIM SOURCE — drive-audio/index.ts (29 lines)
const TRACKLIST = 'https://lilsynn.com/game4/tracklist.json';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'range, content-type',
  'Access-Control-Expose-Headers': 'content-length, content-range, accept-ranges, content-type',
};
let allow = null; let allowAt = 0;
async function allowed(id) {
  if (!allow || Date.now() - allowAt > 10 * 60 * 1000) {
    try { const j = await (await fetch(TRACKLIST)).json(); const s = new Set((j.tracks || []).map((t) => t.id));
      if (j.endingTrackId) s.add(j.endingTrackId); if (j.openingTrackId) s.add(j.openingTrackId); allow = s; allowAt = Date.now(); } catch (_) {}
  }
  return !!allow && allow.has(id);
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(id) || !(await allowed(id))) return new Response('not found', { status: 404, headers: CORS });
  const h = {}; const range = req.headers.get('range'); if (range) h['Range'] = range;
  const up = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { headers: h, redirect: 'follow' });
  const type = up.headers.get('content-type') || '';
  if (!up.ok || type.startsWith('text/html')) return new Response('drive error', { status: 502, headers: CORS });
  const out = new Headers(CORS);
  for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges']) { const v = up.headers.get(k); if (v) out.set(k, v); }
  if (!out.has('accept-ranges')) out.set('accept-ranges', 'bytes');
  out.set('cache-control', 'public, max-age=86400');
  return new Response(req.method === 'HEAD' ? null : up.body, { status: up.status, headers: out });
});

## RE-VERIFIED VERBATIM SOURCE — stripe-webhook/index.ts (47 lines)
// LIL SYNN GAMES store: Stripe -> Supabase, credits purchased SYN. Deployed to project hmhyfzwxvghagmkqlquh as
// `stripe-webhook` with "Verify JWT" OFF (Stripe calls it, not a player). This file matches the live deployment of 2026-12-02.
// Secrets (Edge Function secrets, never in the repo): STRIPE_WEBHOOK_SECRET (whsec_...). NOT SET YET on 2026-12-02,
// so every call fails the signature check until it is added. SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// No Stripe API key needed: each SYN pack is a Stripe Payment Link whose metadata ( pack id, syn ) is copied onto every
// Checkout Session it creates, and the store appends ?client_reference_id=<supabase user id> to the link.
// Crediting is idempotent by Checkout Session id (public.credit_purchase, service_role only): a replayed event returns
// 'duplicate' and credits nothing. A paid session without a valid user id is stored as 'orphan' for manual crediting.
import Stripe from 'npm:stripe@17';
import { createClient } from 'npm:@supabase/supabase-js@2';

const stripe = new Stripe('sk_unused', { httpClient: Stripe.createFetchHttpClient() });
const crypto = Stripe.createSubtleCryptoProvider();
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok');
  const sig = req.headers.get('stripe-signature') ?? '';
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, Deno.env.get('STRIPE_WEBHOOK_SECRET')!, undefined, crypto);
  } catch (e) {
    return new Response(`bad signature: ${(e as Error).message}`, { status: 400 });
  }
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const s = event.data.object as Stripe.Checkout.Session;
    // SECURITY 2026-12-09 (Hark): a TEST-mode payment (card 4242...) must never credit real SYN. Test events are skipped unless
    //   the Edge Function secret RTH_ALLOW_TEST_CREDIT is set (e.g. to "1") for a deliberate test session. Answer 200 so Stripe
    //   does not retry. NOTE: editing this file does not deploy it; redeploy `stripe-webhook` (Verify JWT OFF) for this to apply.
    if (!event.livemode && !Deno.env.get('RTH_ALLOW_TEST_CREDIT')) return new Response('test event skipped (RTH_ALLOW_TEST_CREDIT not set)');
    if (s.payment_status !== 'paid') return new Response('pending');
    const syn = Number(s.metadata?.syn ?? 0);
    const pack = String(s.metadata?.pack_id ?? 'unknown');
    if (!syn) return new Response('no syn metadata', { status: 200 });
    const user = s.client_reference_id && UUID.test(s.client_reference_id) ? s.client_reference_id : null;
    const { data, error } = await db.rpc('credit_purchase', {
      p_session: s.id, p_user: user, p_pack: pack, p_syn: syn,
      p_amount: s.amount_total ?? null, p_currency: s.currency ?? null, p_live: !!s.livemode,
    });
    if (error) return new Response(`db error: ${error.message}`, { status: 500 }); // Stripe retries
    return new Response(String(data));
  }
  return new Response('ignored');
});

## RE-VERIFIED VERBATIM SOURCE — syn-checkout/index.ts (79 lines; lines 25, 64-65 are single long lines that wrap on screen)
// ROAD TO HER · SYN packs through Stripe Checkout (README §8.4). Deployed to Supabase project hmhyfzwxvghagmkqlquh as
// `syn-checkout` with "Verify JWT" ON.
//
// POST { pack_id: 'syn_5' } -> syn_700*, return_url } with the player's Supabase access token (Authorization: Bearer <jwt>)
//   -> 200 { url, id } : redirect the browser to url (Stripe-hosted Checkout)
//   -> 400 { error: bad_pack | bad_return } · 401 { error: not_signed_in } · 403 { error: live_disabled } · 502 { error: stripe }
//
// ! The price and the SYN amount come ONLY from the PACKS table below (never from the client). The Supabase user id
//   goes on the session as client_reference_id; metadata { pack_id, syn, game } rides along. The existing
//   `stripe-webhook` function (README game/classic 7.10, same project) verifies Stripe's signature and calls
//   public.credit_purchase, which credits the wallet once per Checkout Session id (idempotent).
//
// Secrets (Edge Function secrets only, never in the repo or the client):
//   STRIPE_SECRET_KEY      Stripe key. TEST key (sk_test_ / rk.test.) for now.
//   RTH_ALLOW_LIVE         must be "1" before a live key (sk_live_ / rk.live_) is accepted. Not set = live refused.
//   RTH_DEAL_ENDS          optional ISO date-time; after it the $100 launch deal reverts to 60,000 SYN.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
// [usd, bonus_%, SYN] — README §8.4 "SYN packs". Regular rate 500 SYN per $1 plus a growing bonus.
const TIERS: [number, number, number][] = [[5, 0, 2500], [10, 2, 5100], [20, 5, 10500], [30, 8, 16000], [50, 12, 28000], [60, 15, 34500], [100, 20, 60000], [150, 24, 93000], [200, 27, 127000], [250, 30, 162500], [300, 33, 199500], [325, 35, 219500], [400, 38, 276000], [450, 42, 319500], [500, 45, 362500], [700, 50, 525000]];
const DEAL = { pack: 'syn_100', syn: 100000 };
const ALLOWED_RETURN = [/^https:\/\/(www\.)?lilsynn\.com\/.*/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/.*/];

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

function packFor(id: string) {
  const t = TIERS.find(([usd]) => 'syn_' + usd === id); if (!t) return null;
  const ends = Deno.env.get('RTH_DEAL_ENDS'); const dealOn = !ends || Date.now() < Date.parse(ends);
  const syn = id === DEAL.pack && dealOn ? DEAL.syn : t[2];
  return { id, usd: t[0], bonus: t[1], syn, deal: id === DEAL.pack && dealOn };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });
  const key = Deno.env.get('STRIPE_SECRET_KEY') ?? '';
  if (!key) return json({ error: 'not_configured' }, 503);
  if (/^live_/.test(key) && Deno.env.get('RTH_ALLOW_LIVE') !== '1') return json({ error: 'live_disabled' }, 403);

  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user }, error } = await admin.auth.getUser(jwt);
  if (error || !user) return json({ error: 'not_signed_in' }, 401);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* empty */ }
  const pack = packFor(String(body.pack_id ?? ''));
  if (!pack) return json({ error: 'bad_pack' }, 400);
  const ret = String(body.return_url ?? 'https://lilsynn.com/game/');
  if (!ALLOWED_RETURN.some((r) => r.test(ret)) || ret.length > 300) return json({ error: 'bad_return' }, 400);
  const base = ret.split('#')[0].split('?')[0];

  const f = new URLSearchParams();
  f.set('mode', 'payment');
  f.set('client_reference_id', user.id);
  if (user.email) f.set('customer_email', user.email);
  f.set('line_items[0][quantity]', '1');
  f.set('line_items[0][price_data][currency]', 'usd');
  f.set('line_items[0][price_data][unit_amount]', String(pack.usd * 100));
  f.set('line_items[0][price_data][product_data][name]', pack.deal ? 'LIL SYNN: ROAD TO HER - Launch deal (regular 60,000 SYN)' : 'LIL SYNN: ROAD TO HER - SYN pack${pack.bonus ? ` +${pack.bonus}% bonus` : ''}');
  f.set('line_items[0][price_data][product_data][description]', pack.deal ? 'LIL SYNN: ROAD TO HER - Launch deal (regular 60,000 SYN)' : 'LIL SYNN: ROAD TO HER - SYN pack${pack.bonus ? ` +${pack.bonus}% bonus` : ''}');
  for (const [k, v] of Object.entries({ pack_id: pack.id, syn: String(pack.syn), game: 'roadtoher' })) {
    f.set(`metadata[${k}]`, v); f.set(`payment_intent_data[metadata][${k}]`, v);
  }
  f.set('success_url', `${base}?paid=1&session_id={CHECKOUT_SESSION_ID}`);
  f.set('cancel_url', `${base}?paid=0`);

  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' }, body: f,
  });
  const s = await r.json();
  if (!r.ok) { console.error('stripe', s?.error?.message); return json({ error: 'stripe' }, 502); }
  return json({ url: s.url, id: s.id, livemode: s.livemode });
});

Corrections to the syn-checkout transcription above (per page screenshot, line 4 and lines 64-65):
- Line 4 reads exactly: `// POST { pack_id: 'syn_5' } -> { syn: 700, return_url } with the player's Supabase access token (Authorization: Bearer <jwt>)`
- Lines 64 and 65 are single long lines that wrap; each ends with the template piece `'LIL SYNN: ROAD TO HER - ' + \`SYN pack\${pack.bonus ? \` +\${pack.bonus}% bonus\` : ''}\` (rendered on screen as `... ROAD TO HER -` then the wrapped `SYN pack${pack.bonus ? ` +${pack.bonus}% bonus` : ''}');`). Treat the wrapped halves as one physical line each.

## Pages from the result
- lilsynn-games (dashboard_base): https://supabase.com/dashboard/project/hmhyfzwxvghagmkqlquh
- source_pages: https://supabase.com/dashboard/project/hmhyfzwxvghagmkqlquh/functions
- source_pages: https://supabase.com/dashboard/project/hmhyfzwxvghagmkqlquh/sql/new
