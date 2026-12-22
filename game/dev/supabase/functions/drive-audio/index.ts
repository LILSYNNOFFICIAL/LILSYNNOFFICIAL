// drive-audio: streams LIL SYNN's music from his public Google Drive folder to the game.
// Why: browsers block drive.usercontent.google.com audio (no CORS headers), so the game was silent.
// No API key and no audio in the repo. Only track ids listed in the live tracklist.json are served.
// README 208: the list is re-read from the live file every 10 min, so songs the Drive sync adds play with NO redeploy.
// Deploy with verify_jwt = false:  npx supabase functions deploy drive-audio --no-verify-jwt --project-ref hmhyfzwxvghagmkqlquh
const TRACKLIST = 'https://lilsynn.com/game/tracklist.json';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'range, content-type',
  'Access-Control-Expose-Headers': 'content-length, content-range, accept-ranges, content-type',
};
let allow: Set<string> | null = null; let allowAt = 0;
async function allowed(id: string) {
  if (!allow || Date.now() - allowAt > 10 * 60 * 1000) {
    try { const j = await (await fetch(TRACKLIST)).json(); const s = new Set<string>((j.tracks || []).map((t: { id: string }) => t.id));
      if (j.endingTrackId) s.add(j.endingTrackId); if (j.openingTrackId) s.add(j.openingTrackId); allow = s; allowAt = Date.now(); } catch (_) { /* keep old list */ }
  }
  return !!allow && allow.has(id);
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(id) || !(await allowed(id))) return new Response('not found', { status: 404, headers: CORS });
  const h: Record<string, string> = {}; const range = req.headers.get('range'); if (range) h['Range'] = range;
  const up = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { headers: h, redirect: 'follow' });
  const type = up.headers.get('content-type') || '';
  if (!up.ok || type.startsWith('text/html')) return new Response('drive error', { status: 502, headers: CORS });
  const out = new Headers(CORS);
  for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges']) { const v = up.headers.get(k); if (v) out.set(k, v); }
  if (!out.has('accept-ranges')) out.set('accept-ranges', 'bytes');
  out.set('cache-control', 'public, max-age=86400');
  return new Response(req.method === 'HEAD' ? null : up.body, { status: up.status, headers: out });
});
