// ROAD TO HER · SYN packs through Stripe Checkout (README §8.4). Deployed to Supabase project hmhyfzwxvghagmkqlquh as
// `syn-checkout` with "Verify JWT" ON.
//
// POST { pack_id: 'syn_5' … 'syn_700', return_url } with the player's Supabase access token (Authorization: Bearer <jwt>)
//   -> 200 { url, id } : redirect the browser to url (Stripe-hosted Checkout)
//   -> 400 { error: bad_pack | bad_return } · 401 { error: not_signed_in } · 403 { error: live_disabled } · 502 { error: stripe }
//
// The price and the SYN amount come ONLY from the PACKS table below (never from the client). The Supabase user id
// goes on the session as client_reference_id; metadata { pack_id, syn, game } rides along. The existing
// `stripe-webhook` function (README game/classic 7.10, same project) verifies Stripe's signature and calls
// public.credit_purchase, which credits the wallet once per Checkout Session id (idempotent).
//
// Secrets (Edge Function secrets only, never in the repo or the client):
//   STRIPE_SECRET_KEY   Stripe key. TEST key (sk_test_ / rk_test_) for now.
//   RTH_ALLOW_LIVE      must be "1" before a live key (sk_live_ / rk_live_) is accepted. Not set = live refused.
//   RTH_DEAL_ENDS       optional ISO date-time; after it the $100 launch deal reverts to 60,000 SYN.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
// [usd, bonus %, SYN] — README §8.4 "SYN packs". Regular rate 500 SYN per $1 plus a growing bonus.
const TIERS: [number, number, number][] = [[5, 0, 2500], [10, 2, 5100], [20, 5, 10500], [30, 8, 16000], [50, 12, 28000], [60, 15, 34500], [100, 20, 60000], [150, 24, 93000], [200, 27, 127000], [250, 30, 162500], [300, 33, 199500], [325, 35, 219500], [400, 38, 276000], [450, 42, 319500], [500, 45, 362500], [700, 50, 525000]];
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
  f.set('line_items[0][price_data][product_data][description]', pack.deal ? 'LIL SYNN: ROAD TO HER · Launch deal (regular 60,000 SYN)' : `LIL SYNN: ROAD TO HER · SYN pack${pack.bonus ? ` · +${pack.bonus}% bonus` : ''}`);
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
