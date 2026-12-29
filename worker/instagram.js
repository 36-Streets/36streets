/* The Instagram wall: real posts from the owners' account, read only, through Meta's Instagram API with Unified Login.
   GET /api/instagram            { posts: [{ id, title, href, image }] }, newest first. Empty until the key is set.
   GET /api/instagram/image/<id> that post's picture, cropped and shrunk to a wall tile. Meta's own picture links expire,
                                 and this way visitors' browsers never talk to Meta.
   Secret: INSTAGRAM_TOKEN, a system-user token from the Meta app dashboard (see README.md). It never reaches the page. */
const API = 'https://graph.facebook.com'; // no version in the path: Meta then uses the app's own, so nothing here goes out of date
const USERNAME = '36streetsofficial';
const COUNT = 24;                  // posts on the wall
const FRESH = 15 * 60e3;           // ask Instagram again after this long
const KEEP = 30 * 24 * 3600e3;     // while Instagram can't be reached, keep showing its last answer up to this long
const RETRY = 60e3;                // wait after a failed try
const TILE = { width: 420, height: 280, fit: 'cover', gravity: 'auto' };

class MetaError extends Error {}   // Meta answered, and said no

async function ask(token, path, params) {
  const r = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, {
    headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000),
  });
  const d = await r.json().catch(() => null);
  if (d?.error) throw Object.assign(new MetaError(`Meta error ${d.error.code}: ${d.error.message}`), { code: d.error.code });
  if (!r.ok || !Array.isArray(d?.data)) throw new Error(`unexpected answer from Meta (${r.status})`);
  return d.data;
}

/* Instagram's list -> what the wall needs. Videos use their cover picture. Meta leaves the picture out of some posts. */
export function tidy(media) {
  return media.flatMap(m => {
    const src = m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url;
    if (!/^\d+$/.test(m.id) || !src || !/^https:\/\/www\.instagram\.com\//.test(m.permalink)) return [];
    const line = (m.alt_text || m.caption || '').split('\n').map(s => s.trim()).find(Boolean) || '';
    const chars = [...line];
    return [{ id: m.id, title: chars.length > 100 ? chars.slice(0, 99).join('').trimEnd() + '…' : line || 'Instagram post', href: m.permalink, src }];
  });
}

async function read(token) {
  const accounts = await ask(token, 'me/assigned_instagram_accounts', { fields: 'id,username' });
  const account = accounts.find(a => a.username === USERNAME);
  if (!account) throw new MetaError(`the key has no access to @${USERNAME}`);
  return tidy(await ask(token, `${account.id}/media`, { fields: 'id,caption,alt_text,media_type,media_url,thumbnail_url,permalink', limit: COUNT }));
}

const m = { at: 0, tried: 0, posts: null, busy: null };
const keptKey = origin => new Request(`${origin}/api/instagram/_kept`);

async function refresh(token, origin) {
  m.tried = Date.now();
  try {
    const posts = await read(token);
    Object.assign(m, { at: Date.now(), posts });
    await caches.default.put(keptKey(origin), Response.json({ at: m.at, posts }, { headers: { 'cache-control': `public, max-age=${KEEP / 1000}` } }));
  } catch (e) { console.error(`instagram: ${e.message}`); }
}

async function latest(env, ctx, origin) {
  const token = (env.INSTAGRAM_TOKEN || '').trim();
  if (!token) return [];
  if (Date.now() - m.at > FRESH) {
    const kept = await caches.default.match(keptKey(origin)).then(r => r?.json()).catch(() => null);
    if (kept && kept.at > m.at) Object.assign(m, kept);
  }
  if (Date.now() - m.at > FRESH && Date.now() - m.tried > RETRY) m.busy ||= refresh(token, origin).finally(() => { m.busy = null; });
  const usable = () => m.posts && Date.now() - m.at < KEEP;
  if (m.busy) { if (usable()) ctx.waitUntil(m.busy); else await m.busy; } // an older answer goes out at once, the new one is for the next visitor
  return usable() ? m.posts : [];
}

async function picture(request, env, ctx, origin, id) {
  const key = new Request(`${origin}/api/instagram/image/${id}`);
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const none = status => new Response(null, { status, headers: { 'cache-control': 'no-store' } });
  const post = (await latest(env, ctx, origin)).find(p => p.id === id); // only pictures of the account's own latest posts
  if (!post) return none(404);
  const get = () => fetch(post.src, { signal: AbortSignal.timeout(10000) });
  let r;
  try { r = await get(); } catch { return none(502); }
  if (!r.ok || !(r.headers.get('content-type') || '').startsWith('image/')) { console.error(`instagram: picture ${id} answered ${r.status}`); return none(502); }
  const headers = { 'cache-control': `public, max-age=${KEEP / 1000}` };
  let out;
  try {
    const small = (await env.IMAGES.input(r.body).transform(TILE).output({ format: 'image/webp', quality: 80 })).response();
    out = new Response(small.body, { headers: { ...headers, 'content-type': 'image/webp' } });
  } catch (e) { // past the free monthly allowance, or Images is unavailable: the full-size picture still works
    console.error(`instagram: could not shrink picture ${id}: ${e.message}`);
    try { r = await get(); } catch { return none(502); }
    if (!r.ok) return none(502);
    out = new Response(r.body, { headers: { 'cache-control': 'public, max-age=86400', 'content-type': r.headers.get('content-type') } });
  }
  ctx.waitUntil(caches.default.put(key, out.clone()));
  return out;
}

export async function instagram(request, env, ctx) {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET' } });
  const { origin, pathname } = new URL(request.url);
  const id = /^\/api\/instagram\/image\/(\d+)$/.exec(pathname)?.[1];
  if (id) return picture(request, env, ctx, origin, id);
  if (pathname !== '/api/instagram') return new Response(null, { status: 404 });
  const posts = (await latest(env, ctx, origin)).map(({ id, title, href }) => ({ id, title, href, image: `/api/instagram/image/${id}` }));
  return Response.json({ posts }, { headers: { 'cache-control': 'no-store' } });
}

/* Weekly: is the key still good? Returns what Meta said if it isn't. A network hiccup is not a broken key. */
export async function keyProblem(env) {
  const token = (env.INSTAGRAM_TOKEN || '').trim();
  if (!token) return null;
  try { await read(token); return null; }
  catch (e) {
    console.error(`instagram check: ${e.message}`);
    // Meta's codes 1, 2, 4, 17, 32 and 613 are its own trouble or "slow down"
    return e instanceof MetaError && ![1, 2, 4, 17, 32, 613].includes(e.code) ? e.message : null;
  }
}
