/* Studio's menus, promos and logo screens, and the pictures uploaded for them, kept on the website so every owner sees the
   same ones on any device. Studio keeps a working copy in the browser and sends changes here (studio/cloud.js).
   Public:       GET  /api/designs/image/<id>            an uploaded picture, for TVs; the id can't be guessed
   Signed in:    GET  /api/studio/designs                { store, designs: [no contents], assets }
                 GET  /api/studio/designs?ids=a,b        { designs: [with contents] }
                 PUT  /api/studio/designs/<id>           save one   DELETE ?rev= removes it
                 PUT  /api/studio/designs/assets/<id>    a picture's details   DELETE removes it
                 POST /api/studio/designs/images         store a picture
                 GET  /api/studio/designs/login          Cloudflare Access asks for the sign-in here, then back to Studio
   The sign-in is the pop-ups' one (popups.js): everything under /api/studio. */
import { DurableObject } from 'cloudflare:workers';
import { signedIn, Refused, reply, sniff, body } from './popups.js';

const KINDS = ['menu', 'promo', 'bumper'];
const MAX_DESIGNS = 300, MAX_ASSETS = 500, MAX_IMAGES = 800, MAX_BODY = 200e3, MAX_IMAGE = 1.5e6, BATCH = 30;
const ID = /^[a-z0-9]{4,32}$/, ASSET = /^(a[a-z0-9]{4,32}|b:[\w-]{1,40})$/;
const PICTURE = /^\/api\/designs\/image\/[a-z0-9]{32}$/;
const line = (v, max) => [...String(v ?? '').replace(/[\p{Cc}\u2028\u2029\s]+/gu, ' ').trim()].slice(0, max).join('');
const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);

/* A design may only point at pictures kept here. */
function strip(v) {
  if (!v || typeof v !== 'object') return v;
  for (const k of Object.keys(v)) { if (k === 'src' && !PICTURE.test(v[k])) delete v[k]; else strip(v[k]); }
  return v;
}
const details = d => ({
  en: line(d.en, 200), vn: line(d.vn, 200), desc: line(d.desc, 600), kind: d.kind === 'picture' ? 'picture' : 'product', ar: num(d.ar) || 1, cm: num(d.cm), made: num(d.made),
  sz: (Array.isArray(d.sz) ? d.sz : []).slice(0, 20).map(z => [line(z?.[0], 40), z?.[1] === '' || z?.[1] == null ? '' : num(z[1])]),
  src: PICTURE.test(d.src) ? d.src : ''
});

// An error thrown in here would reach the caller without its details, so a refusal is returned.
export class DesignStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS designs (id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, rev INTEGER NOT NULL, t INTEGER NOT NULL, by TEXT NOT NULL, body TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS assets (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, body TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, type TEXT NOT NULL, bytes BLOB NOT NULL, t INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS about (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    // names this storage, so a browser that knew another one uploads its designs instead of taking them for deleted
    this.sql.exec("INSERT OR IGNORE INTO about (k, v) VALUES ('store', ?)", crypto.randomUUID());
  }
  count(t) { return this.sql.exec(`SELECT count(*) AS n FROM ${t}`).one().n; }
  list() {
    return { store: this.sql.exec("SELECT v FROM about WHERE k = 'store'").one().v,
      designs: this.sql.exec('SELECT id, name, kind, rev, t FROM designs').toArray(),
      assets: this.sql.exec('SELECT id, rev, body FROM assets').toArray().map(a => ({ ...JSON.parse(a.body), id: a.id, rev: a.rev })) };
  }
  some(ids) { return ids.flatMap(id => this.sql.exec('SELECT id, name, kind, rev, t, body FROM designs WHERE id = ?', id).toArray()); }

  put(id, d, by) {
    const old = this.sql.exec('SELECT * FROM designs WHERE id = ?', id).toArray()[0], now = Date.now();
    if (old && old.body === d.body && old.name === d.name) return { rev: old.rev, t: old.t };   // sent twice, because the first answer got lost
    if (old ? d.rev !== old.rev : d.rev) return { error: old ? 'changed' : 'gone', status: 409 };
    if (!old && this.count('designs') >= MAX_DESIGNS) return { error: 'full', status: 409 };
    // revisions never start over, so a design that was deleted and brought back isn't mistaken for the old one
    const rev = Math.max(now, (old?.rev || 0) + 1);
    this.sql.exec('INSERT INTO designs (id, name, kind, rev, t, by, body) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, kind = excluded.kind, rev = excluded.rev, t = excluded.t, by = excluded.by, body = excluded.body',
      id, d.name, d.kind, rev, now, by, d.body);
    return { rev, t: now };
  }
  remove(id, rev) {   // not when someone changed it since
    const old = this.sql.exec('SELECT rev FROM designs WHERE id = ?', id).toArray()[0];
    if (old && old.rev !== rev) return { error: 'changed', status: 409 };
    this.sql.exec('DELETE FROM designs WHERE id = ?', id); return { ok: true };
  }

  putAsset(id, d) {   // details of a picture: the last change counts
    const old = this.sql.exec('SELECT rev FROM assets WHERE id = ?', id).toArray()[0];
    if (!old && this.count('assets') >= MAX_ASSETS) return { error: 'full', status: 409 };
    const rev = Math.max(Date.now(), (old?.rev || 0) + 1);
    this.sql.exec('INSERT INTO assets (id, rev, body) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET rev = excluded.rev, body = excluded.body', id, rev, JSON.stringify(d));
    return { rev };
  }
  removeAsset(id) { this.sql.exec('DELETE FROM assets WHERE id = ?', id); return { ok: true }; }

  image(id) { return this.sql.exec('SELECT type, bytes FROM images WHERE id = ?', id).toArray()[0] || null; }
  addImage(type, b) {
    if (this.count('images') >= MAX_IMAGES) {
      // a TV may still show a picture that left the Library, so unused ones only go when room is needed, the oldest first
      const used = new Set(this.sql.exec('SELECT body FROM assets').toArray().map(a => JSON.parse(a.body).src.split('/').pop()));
      const old = this.sql.exec('SELECT id FROM images WHERE t < ? ORDER BY t', Date.now() - 864e5).toArray().filter(i => !used.has(i.id)).slice(0, 20);
      if (!old.length) return { error: 'full', status: 409 };
      for (const { id } of old) this.sql.exec('DELETE FROM images WHERE id = ?', id);
    }
    const id = crypto.randomUUID().replaceAll('-', '');
    this.sql.exec('INSERT INTO images (id, type, bytes, t) VALUES (?, ?, ?, ?)', id, type, b, Date.now());
    return { src: `/api/designs/image/${id}` };
  }
}

const store = env => env.DESIGNS.get(env.DESIGNS.idFromName('main'));
const answer = r => { if (r.error) throw new Refused(r.status, r.error); return reply(r); };
async function read(request) {
  let d;
  try { d = JSON.parse(new TextDecoder().decode(await body(request, MAX_BODY))); } catch (e) { throw e instanceof Refused ? e : new Refused(400, 'invalid'); }
  if (!d || typeof d !== 'object') throw new Refused(400, 'invalid');
  return d;
}

export async function designImage(request, env) {
  const id = new URL(request.url).pathname.match(/^\/api\/designs\/image\/([a-z0-9]{32})$/)?.[1];
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET' } });
  const p = id && await store(env).image(id);
  return p ? new Response(p.bytes, { headers: { 'content-type': p.type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } }) : new Response(null, { status: 404 });
}

export async function designs(request, env) {
  const url = new URL(request.url), path = url.pathname.slice('/api/studio/designs'.length).replace(/^\//, ''), m = request.method;
  try {
    const who = await signedIn(request, env);
    if (path === 'login' && m === 'GET') return Response.redirect(`${url.origin}/studio/`, 302);   // Studio remembers the place
    if (m !== 'GET' && request.headers.get('origin') !== url.origin) throw new Refused(403, 'forbidden');

    if (!path && m === 'GET') {
      const ids = url.searchParams.get('ids');
      return reply(ids == null ? await store(env).list() : { designs: await store(env).some(ids.split(',').filter(i => ID.test(i)).slice(0, BATCH)) });
    }
    if (path === 'images' && m === 'POST') {
      const b = await body(request, MAX_IMAGE), type = sniff(b);
      if (!type) throw new Refused(415, 'not_a_picture');
      return answer(await store(env).addImage(type, b));
    }
    const asset = path.startsWith('assets/') && decodeURIComponent(path.slice(7));
    if (asset && ASSET.test(asset)) {
      if (m === 'DELETE') return answer(await store(env).removeAsset(asset));
      if (m === 'PUT') return answer(await store(env).putAsset(asset, details(await read(request))));
    }
    if (ID.test(path)) {
      if (m === 'DELETE') return answer(await store(env).remove(path, num(url.searchParams.get('rev'))));
      if (m === 'PUT') {
        const d = await read(request);
        if (!KINDS.includes(d.kind) || !d.body || typeof d.body !== 'object' || !Array.isArray(d.body.items)) throw new Refused(400, 'invalid');
        return answer(await store(env).put(path, { name: line(d.name, 60) || 'Untitled', kind: d.kind, rev: num(d.rev), body: JSON.stringify(strip(d.body)) }, who));
      }
    }
    throw new Refused(404, 'not_found');
  } catch (e) {
    if (e instanceof Refused) return reply({ ok: false, error: e.message }, e.status);
    console.error(`designs: ${e.message}`);
    return reply({ ok: false, error: 'unavailable' }, 503);
  }
}
