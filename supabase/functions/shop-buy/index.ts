// LIL SYNN GAMES store: a player spends SYN on a shop_items row. Deployed to project hmhyfzwxvghagmkqlquh as `shop-buy`
// (this file matches the live deployment of 2026-12-02; "Verify JWT" is ON in the dashboard).
// POST { item_id } with the player's Supabase access token as `Authorization: Bearer <jwt>`
//   -> 200 { ok:true, syn, item } | 400 { ok:false, error: no_such_item | already_owned | not_enough_syn | bad_item } | 401 not_signed_in
// The price, balance check, debit, inventory grant and ledger row all happen in one SQL transaction in
// public.buy_item (security definer, EXECUTE granted to service_role only). The client never sets a price or a balance.
// Secrets come only from Deno.env (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided by Supabase).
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
