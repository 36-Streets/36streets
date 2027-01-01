/* Homepage pop-ups, made and scheduled in Studio.
   Public:       GET  /api/popups                    { popups: [the one for today], or an empty list; campaign, notice: if there are any (campaigns.js) }
                 GET  /api/popups/image/<id>         an uploaded picture
                 GET  /api/promo?code=WELCOME10      { promo: what that code gives and where }, or null if no pop-up or campaign is running it
   Signed in:    GET  /api/studio/login?to=/studio/  Cloudflare Access asks for the sign-in here, then this goes back to Studio
                 GET  /api/studio/popups             everything, for the schedule page
                 PUT  /api/studio/popups/<id>        save one   DELETE removes it
                 POST /api/studio/images             store a picture
   Sign-in is Cloudflare Access in front of /api/studio. The Worker checks Access's signature itself, so if Access is
   missing or misconfigured, nobody gets in. Needs ACCESS_TEAM and ACCESS_AUD (see README.md).
   Days are shop days in Seattle time: a pop-up shows from the start of its first day to the end of its last. */
import { DurableObject } from 'cloudflare:workers';
import { TYPES, okLink, missing } from '../popup/fields.js';
import { publicly, findCode, plain } from '../popup/campaign.js';

const TZ = 'America/Los_Angeles';
const MAX_POPUPS = 200, MAX_BODY = 16384, MAX_IMAGE = 1.5e6, MAX_IMAGES = 400, MAX_CAMPAIGNS = 60, MAX_SIGNUPS = 20000, MAX_MAILS = 300;   // MAX_MAILS: in a day
const ID = /^[a-z0-9]{6,24}$/;
const PICTURE = /^\/(api\/popups\/image\/[a-z0-9]{6,40}|studio\/brands\/[\w./-]+\.webp|menu\/[\w-]+\.webp|popup\/photos\/[\w-]+\.webp)$/;
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
export const today = (now = Date.now()) => dayFormat.format(now);
export const isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

/* The one pop-up for a day. When two overlap, the one that starts later wins, then the one switched on last. */
const running = (list, day) => list.filter(p => p.on && p.start <= day && (!p.end || p.end >= day))
  .sort((a, b) => b.start.localeCompare(a.start) || b.onAt - a.onAt);
export const pick = (list, day) => running(list, day)[0] || null;

/* What a typed promo code gives, for the cart: the pop-ups running that day are the list of codes, also one that another pop-up covers.
   Capitals and spaces don't matter. Only what the pop-up itself says goes out. */
export function findPromo(list, day, typed) {
  const code = plain(typed), p = code && running(list, day).find(p => p.data.code?.kind === 'text' && plain(p.data.code.text) === code);
  if (!p) return null;
  const o = p.data.offer || {}, words = o.big ? [o.lead, o.big, o.after].filter(Boolean).join(' ') : '';
  const price = o.now ? `$${o.now}${o.was ? ` instead of $${o.was}` : ''}` : '';
  return { code: p.data.code.text, where: p.data.code.where, offer: [words, price].filter(Boolean).join(', '), fine: p.data.fine || '', end: p.end || '' };
}

/* Keep only the fields this type has, as plain text within their limits. */
export function clean(type, d) {
  const out = {};
  const text = (v, max, long) => {
    let s = String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\p{Cc}\u2028\u2029]/gu, c => (long && c === '\n' ? c : ' ')).trim();
    return [...s].slice(0, max).join('');
  };
  const focus = p => [0, 1].map(i => Math.round(Math.min(100, Math.max(0, Number(p.focus?.[i] ?? 50) || 0))));
  const okPicture = p => p && PICTURE.test(p.src) && !p.src.includes('..');
  for (const f of TYPES[type].fields) {
    const v = d?.[f.k];
    if (f.kind === 'pictures') {
      const l = (Array.isArray(v) ? v : []).filter(okPicture), whole = l.find(p => p.full === true);   // a full photo has the space to itself
      out[f.k] = (whole ? [whole] : l.slice(0, f.max)).map(p => ({ src: p.src, alt: text(p.alt, 120), ...(p.full === true && { full: true, focus: focus(p) }) }));
    }
    else if (f.kind === 'color') out[f.k] = f.options.some(o => o[0] === v) ? v : f.options[0][0];
    else if (f.kind === 'choice') out[f.k] = f.options.some(o => o[0] === v) ? v : TYPES[type].start[f.k];
    else if (f.kind === 'photo') { if (okPicture(v)) out[f.k] = { src: v.src, alt: text(v.alt, 120), focus: focus(v) }; }
    else if (f.kind === 'offer') { out[f.k] = { style: f.options.some(o => o[0] === v?.style) ? v.style : f.options[0][0] }; for (const [k, , max] of f.parts) out[f.k][k] = text(k === 'was' || k === 'now' ? String(v?.[k] ?? '').replace(/\$/g, '') : v?.[k], max); }
    else if (f.kind === 'code') {   // only what this kind of code shows
      if (!f.kinds.some(o => o[0] === v?.kind)) continue;
      const max = Object.fromEntries(f.parts.map(p => [p[0], p[2]])), c = out[f.k] = { kind: v.kind, lead: text(v.lead, max.lead), where: f.places.some(o => o[0] === v.where) ? v.where : f.places[0][0] };
      if (v.kind === 'text') c.text = text(v.text, max.text); else if (okPicture(v)) c.src = v.src; else c.qr = text(v.qr, max.qr);
    }
    else if (f.kind === 'button') {
      const b = { label: text(v?.label, f.max) };
      if (!f.nolink) { const l = text(v?.link, 500); b.link = okLink(l) ? l : ''; }
      b.note = b.label ? text(v?.note, f.note) : '';
      out[f.k] = b;
    } else out[f.k] = f.k === 'price' ? text(String(v ?? '').replace(/\$/g, ''), f.max) : text(v, f.max, f.long);
  }
  return out;
}

export class Refused extends Error { constructor(status, code) { super(code); this.status = status; } }

export class PopupStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS popups (id TEXT PRIMARY KEY, body TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, type TEXT NOT NULL, bytes BLOB NOT NULL, t INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS campaigns (id TEXT PRIMARY KEY, body TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS signups (id TEXT PRIMARY KEY, campaign TEXT NOT NULL, contact TEXT NOT NULL, kind TEXT NOT NULL, t INTEGER NOT NULL, mail TEXT NOT NULL, UNIQUE (campaign, contact))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  }
  all() { return this.sql.exec('SELECT body FROM popups').toArray().map(r => JSON.parse(r.body)); }
  live(day) { return { popup: pick(this.all(), day), campaign: this.campaign(), notice: this.notice(day) }; }
  promo(day, code) { return findPromo(this.all(), day, code) || findCode(this.campaign(), day, plain(code)); }

  // -> { ok, popup } or { error, status }. An error thrown here would reach the caller without its details.
  put(id, d, by, day) {
    const old = this.all().find(p => p.id === id);
    if (old ? d.rev !== old.rev : d.rev) return { error: old ? 'changed' : 'gone', status: 409 };
    if (!old && this.all().length >= MAX_POPUPS) return { error: 'full', status: 409 };
    const now = Date.now(), wasOn = !!old?.on && (!old.end || old.end >= day);
    const p = { id, type: d.type, name: d.name, data: d.data, on: d.on, start: d.now ? day : d.start, end: d.end,
      run: old?.run || 0, onAt: old?.onAt || 0, rev: (old?.rev || 0) + 1, by, t: now };
    // a new run gets a new public id, so people who closed the last one see it again; an edit while it's on doesn't
    if (p.on && !wasOn) { p.run++; p.onAt = now; } else if (p.on && d.now) p.onAt = now;
    this.sql.exec('INSERT INTO popups (id, body) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET body = excluded.body', id, JSON.stringify(p));
    this.sweep();
    return { ok: true, popup: p };
  }
  remove(id) { this.sql.exec('DELETE FROM popups WHERE id = ?', id); this.sweep(); }

  /* Campaigns: one is on at a time, so putting one on takes the other down. */
  campaigns() { return this.sql.exec('SELECT body FROM campaigns').toArray().map(r => JSON.parse(r.body)); }
  campaign() { return this.campaigns().find(c => c.on) || null; }
  studioCampaigns(day) { return { campaigns: this.campaigns(), notice: this.notice(day), signups: Object.fromEntries(this.sql.exec('SELECT campaign, count(*) AS n FROM signups GROUP BY campaign').toArray().map(r => [r.campaign, r.n])) }; }
  putCampaign(id, d, by) {
    const all = this.campaigns(), old = all.find(c => c.id === id), now = Date.now();
    if (old ? d.rev !== old.rev : d.rev) return { error: old ? 'changed' : 'gone', status: 409 };
    if (!old && all.length >= MAX_CAMPAIGNS) return { error: 'full', status: 409 };
    const save = c => this.sql.exec('INSERT INTO campaigns (id, body) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET body = excluded.body', c.id, JSON.stringify(c));
    // a new run gets a new public id, so people start at its first step again; an edit while it's on leaves them where they are
    const c = { id, name: d.name, data: d.data, on: d.on, run: (old?.run || 0) + (d.on && !old?.on ? 1 : 0), rev: (old?.rev || 0) + 1, by, t: now };
    if (c.on) for (const o of all) if (o.on && o.id !== id) save({ ...o, on: false, rev: o.rev + 1, t: now });
    save(c); return { ok: true, campaign: c, campaigns: this.campaigns() };
  }
  // its sign-ups go with it, so nobody's address stays behind unseen
  removeCampaign(id) { this.sql.exec('DELETE FROM campaigns WHERE id = ?', id); this.sql.exec('DELETE FROM signups WHERE campaign = ?', id); }

  notice(day) { const r = this.sql.exec("SELECT v FROM settings WHERE k = 'notice'").toArray()[0], n = r && JSON.parse(r.v); return n && n.end >= day ? n : null; }
  setNotice(n) { if (n) this.sql.exec("INSERT INTO settings (k, v) VALUES ('notice', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", JSON.stringify(n)); else this.sql.exec("DELETE FROM settings WHERE k = 'notice'"); }

  /* Someone signs up. -> { id, mail: may an email go out }. Signing up twice changes nothing and sends nothing again. */
  join(campaign, { kind, to }, wantsMail) {
    if (this.sql.exec('SELECT id FROM signups WHERE campaign = ? AND contact = ?', campaign, to).toArray().length) return { again: true };
    const now = Date.now(), n = q => this.sql.exec(...q).one().n;
    if (n(['SELECT count(*) AS n FROM signups WHERE campaign = ?', campaign]) >= MAX_SIGNUPS) return { full: true };
    const mail = wantsMail && n(["SELECT count(*) AS n FROM signups WHERE t > ? AND mail IN ('sent', 'sending')", now - 864e5]) < MAX_MAILS, id = crypto.randomUUID().replaceAll('-', '');
    this.sql.exec('INSERT INTO signups (id, campaign, contact, kind, t, mail) VALUES (?, ?, ?, ?, ?, ?)', id, campaign, to, kind, now, mail ? 'sending' : wantsMail ? 'failed' : '');
    return { id, mail };
  }
  mailed(id, ok) { this.sql.exec('UPDATE signups SET mail = ? WHERE id = ?', ok ? 'sent' : 'failed', id); }
  signups(campaign) { return this.sql.exec('SELECT id, contact, kind, t, mail FROM signups WHERE campaign = ? ORDER BY t DESC', campaign).toArray(); }
  removeSignup(id) { this.sql.exec('DELETE FROM signups WHERE id = ?', id); }

  image(id) { return this.sql.exec('SELECT type, bytes FROM images WHERE id = ?', id).toArray()[0] || null; }
  addImage(type, bytes) {
    this.sweep();
    if (this.sql.exec('SELECT count(*) AS n FROM images').one().n >= MAX_IMAGES) return null;
    const id = crypto.randomUUID().replaceAll('-', '');
    this.sql.exec('INSERT INTO images (id, type, bytes, t) VALUES (?, ?, ?, ?)', id, type, bytes, Date.now());
    return id;
  }
  sweep() {   // pictures no pop-up uses, once they are a day old (a newer one may belong to a pop-up that isn't saved yet)
    const used = new Set(this.all().flatMap(p => [...(p.data.pictures || []), p.data.photo, p.data.code].filter(i => i?.src).map(i => i.src.split('/').pop())));
    for (const { id } of this.sql.exec('SELECT id FROM images WHERE t < ?', Date.now() - 864e5).toArray()) if (!used.has(id)) this.sql.exec('DELETE FROM images WHERE id = ?', id);
  }
}

export const store = env => env.POPUPS.get(env.POPUPS.idFromName('main'));
export const reply = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

/* ---------- who is asking ---------- */
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const part = s => JSON.parse(new TextDecoder().decode(bytes(s)));
let keys = { at: 0, url: '', list: [] };
async function accessKey(team, kid) {
  const url = `https://${team}/cdn-cgi/access/certs`;
  const find = () => keys.url === url && keys.list.find(k => k.kid === kid);
  // ask again after an hour, or when Access signs with a key we haven't seen, but at most once a minute
  if (Date.now() - keys.at > 3600e3 || (!find() && Date.now() - keys.at > 60e3)) {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`Access keys answered ${r.status}`);
    keys = { at: Date.now(), url, list: (await r.json()).keys || [] };
  }
  return find() || null;
}
/* Who this token from Access belongs to: an email address, or Refused. */
async function check(token, env) {
  const team = (env.ACCESS_TEAM || '').trim().replace(/^https:\/\//, '').replace(/\/+$/, ''), aud = (env.ACCESS_AUD || '').trim();
  if (!team || !aud) {
    // pull request previews have their own empty storage and no Access; wrangler.jsonc opens them for trying things out
    if (env.STUDIO_OPEN === 'preview') return { email: 'preview' };
    throw new Refused(503, 'not_set_up');
  }
  const [h, p, s, extra] = (token || '').split('.');
  if (!s || extra !== undefined) throw new Refused(401, 'signed_out');
  let who;
  try {
    const head = part(h), jwk = head.alg === 'RS256' && await accessKey(team, head.kid);
    if (!jwk) throw new Error('unknown key');
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(s), new TextEncoder().encode(`${h}.${p}`))) throw new Error('bad signature');
    who = part(p);
  } catch (e) { console.error(`studio sign-in: ${e.message}`); throw new Refused(401, 'signed_out'); }
  const now = Date.now() / 1000;
  if (who.iss !== `https://${team}` || ![].concat(who.aud).includes(aud) || !(who.exp > now) || who.nbf > now + 60 || !who.email) throw new Refused(401, 'signed_out');
  return who;
}
// Access adds this header itself, and only where it stands in front (/api/studio), so that is the one saving relies on
const passed = request => request.headers.get('cf-access-jwt-assertion');
export const signedIn = async (request, env) => (await check(passed(request), env)).email;

/* Studio's own page (/studio/, gate.js) isn't behind Access, so that TVs can open their player. Signing in leaves Access's
   token in a cookie for that page, good for as long as the sign-in is. It opens the page and nothing else. */
const COOKIE = 'studio_pass';
export async function enter(request, env, to) {
  const who = await check(passed(request), env), headers = new Headers({ location: new URL(to, request.url).href, 'cache-control': 'no-store' });
  if (who.exp) headers.append('set-cookie', `${COOKIE}=${passed(request)}; Path=/studio; Max-Age=${Math.floor(who.exp - Date.now() / 1000)}; HttpOnly; Secure; SameSite=Lax`);
  return new Response(null, { status: 302, headers });
}
export async function mayOpen(request, env) {
  const token = (request.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  try { await check(token, env); return true; } catch (e) { if (!(e instanceof Refused)) console.error(`studio page: ${e.message}`); return false; }
}

/* ---------- the routes ---------- */
export const sniff = b => b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF ? 'image/jpeg'
  : String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP' ? 'image/webp' : '';

export async function body(request, max) {
  if (Number(request.headers.get('content-length')) > max) throw new Refused(413, 'too_big');
  const b = new Uint8Array(await request.arrayBuffer());
  if (b.length > max) throw new Refused(413, 'too_big');
  return b;
}

export async function popups(request, env) {
  const { pathname } = new URL(request.url), id = pathname.match(/^\/api\/popups\/image\/([a-z0-9]{6,40})$/)?.[1];
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET' } });
  if (id) {
    const p = await store(env).image(id);
    return p ? new Response(p.bytes, { headers: { 'content-type': p.type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } }) : new Response(null, { status: 404 });
  }
  if (pathname !== '/api/popups') return new Response(null, { status: 404 });
  let live = {}; const day = today();
  try { live = await store(env).live(day); } catch (e) { console.error(`popups: ${e.message}`); } // the homepage just shows none
  const { popup: p, campaign: c, notice: n } = live;
  return Response.json({ popups: p ? [{ id: `${p.id}-${p.run}`, type: p.type, ...p.data }] : [], ...(c && { campaign: publicly(c, day) }), ...(n && { notice: n.text }) }, { headers: { 'cache-control': 'public, max-age=60' } });
}

export async function promo(request, env) {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET' } });
  const code = new URL(request.url).searchParams.get('code') || '';
  if (!code || code.length > 100) return reply({ promo: null });
  const { success } = await env.PROMO_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' });   // no guessing codes
  if (!success) return reply({ error: 'slow_down' }, 429);
  try { return reply({ promo: await store(env).promo(today(), code) }); }
  catch (e) { console.error(`promo: ${e.message}`); return reply({ error: 'unavailable' }, 503); }
}

export async function studio(request, env) {
  const url = new URL(request.url), path = url.pathname.slice('/api/studio/'.length), m = request.method;
  try {
    if (path === 'login' && m === 'GET') {
      const to = url.searchParams.get('to') || '/studio/';
      return await enter(request, env, (/^\/studio\/[\w/]*$/.test(to) ? to : '/studio/') + '#popups');
    }
    const who = await signedIn(request, env);
    if (m !== 'GET' && request.headers.get('origin') !== url.origin) throw new Refused(403, 'forbidden');

    if (path === 'popups' && m === 'GET') return reply({ who, today: today(), popups: await store(env).all() });

    if (path === 'images' && m === 'POST') {
      const b = await body(request, MAX_IMAGE), type = sniff(b);
      if (!type) throw new Refused(415, 'not_a_picture');
      const id = await store(env).addImage(type, b);
      if (!id) throw new Refused(409, 'full');
      return reply({ src: `/api/popups/image/${id}` });
    }

    const id = path.match(/^popups\/([^/]+)$/)?.[1];
    if (id && ID.test(id) && m === 'DELETE') { await store(env).remove(id); return reply({ ok: true }); }
    if (id && ID.test(id) && m === 'PUT') {
      let d;
      try { d = JSON.parse(new TextDecoder().decode(await body(request, MAX_BODY))); } catch (e) { throw e instanceof Refused ? e : new Refused(400, 'invalid'); }
      if (!d || !Object.hasOwn(TYPES, d.type)) throw new Refused(400, 'invalid');
      const p = { type: d.type, name: String(d.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 60), data: clean(d.type, d.data), on: d.on === true, now: d.now === true,
        start: isDay(d.start) ? d.start : '', end: isDay(d.end) ? d.end : '', rev: Number(d.rev) || 0 };
      const day = today(), start = p.now ? day : p.start;
      if (p.on) {
        if (!start || (p.end && p.end < start)) throw new Refused(400, 'dates');
        if (missing(p.type, p.data).length) throw new Refused(400, 'incomplete');
      }
      const r = await store(env).put(id, p, who, day);
      if (r.error) throw new Refused(r.status, r.error);
      return reply(r);
    }
    throw new Refused(404, 'not_found');
  } catch (e) {
    if (e instanceof Refused) return reply({ ok: false, error: e.message }, e.status);
    console.error(`studio: ${e.message}`);
    return reply({ ok: false, error: 'unavailable' }, 503);
  }
}
