export async function onRequestGet(context) {
  const cache = caches.default;
  const cacheKey = new Request(new URL('/api/radar', context.request.url).toString(), { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const sbUrl = (context.env && context.env.SUPABASE_URL) || 'https://dbpfmdxmssiwlcacctec.supabase.co';
  const sbKey = (context.env && context.env.SUPABASE_ANON_KEY) || 'sb_publishable_EvCwe5H5O0okTMO-eiyXxw_-E1vWdx5';
  if (!sbUrl.startsWith('http') || !sbKey) {
    return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=5' } });
  }

  const endpoint = sbUrl.replace(/\/+$/, '') +
    '/rest/v1/rt_radar?select=piloto_id,apodo,camion,x,y,vel,hdg,destino_codigo,actualizado_at&order=actualizado_at.desc&limit=150';

  const up = await fetch(endpoint, {
    headers: { apikey: sbKey, Authorization: 'Bearer ' + sbKey, Accept: 'application/json' }
  });
  if (!up.ok) {
    return new Response('[]', { status: 502, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  }

  const body = await up.text();
  const res = new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=10, s-maxage=10'
    }
  });
  context.waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}
