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
