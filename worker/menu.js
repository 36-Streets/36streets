/* GET /api/menu: prices and sold-out status from the owners' Clover register, read only.
   { locations: { kir: { trung: { '12oz': { price: 600, available: true } } } } }   (price in cents)
   Only sizes that match exactly one Clover item are listed; the page keeps its written price for the rest.
   Secrets, per location: CLOVER_KIR_MERCHANT + CLOVER_KIR_TOKEN, CLOVER_LYN_MERCHANT + CLOVER_LYN_TOKEN.
   A location without them is left out. CLOVER_API can point at Clover's sandbox. */
import { MENU, PINS } from './menu-map.js';

const FRESH = 2 * 60e3;       // ask Clover again after this long
const KEEP = 24 * 3600e3;     // while Clover can't be reached, keep showing its last answer up to this long
const RETRY = 30e3;           // wait after a failed try
const PAGE = 100;

const fold = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ').trim();
const OZ = /(\d+)\s*oz\b\.?/i;
const sizeIn = s => { const m = OZ.exec(String(s ?? '')); return m ? `${+m[1]}oz` : null; };

/* ---------- Clover's list -> our menu ---------- */
export function match(items, groups, loc, menu = MENU, pins = PINS[loc] || {}) {
  const groupById = new Map(groups.map(g => [g.id, g]));
  // Every separately priced thing Clover sells: an item, or an item plus a size modifier.
  const offers = [];
  for (const it of items) {
    if (it.deletedTime || it.deleted || it.hidden) continue;
    if ((it.priceType && it.priceType !== 'FIXED') || !Number.isInteger(it.price)) continue;
    const available = it.available !== false;
    const size = sizeIn(it.name) || (it.options?.elements || []).map(o => sizeIn(o.name)).find(Boolean) || null;
    const parts = String(it.name ?? '').replace(new RegExp(OZ, 'gi'), ' ').split(/\s[-–—]\s|[/|()]/).map(fold).filter(Boolean);
    offers.push({ key: it.id, parts, size, price: it.price, available });
    if (size) continue;
    for (const { id } of it.modifierGroups?.elements || [])
      for (const m of groupById.get(id)?.modifiers?.elements || []) {
        const s = sizeIn(m.name);
        if (s && !m.deleted) offers.push({ key: `${it.id}+${m.id}`, parts, size: s, price: it.price + (m.price || 0), available: available && m.available !== false });
      }
  }
  const out = {}, unmatched = [];
  for (const [id, { sizes, names }] of Object.entries(menu)) {
    const known = new Set(names.map(fold));
    const named = offers.filter(o => o.parts.length && o.parts.every(p => known.has(p)));
    for (const s of sizes) {
      const pin = pins[id]?.[s];
      let hit;
      if (pin) hit = offers.filter(o => o.key === pin);
      else {
        hit = named.filter(o => o.size === s);
        // A one-size item may not say its size in Clover. With several sizes on the site that would be a guess.
        if (!hit.length && sizes.length === 1 && !named.some(o => o.size)) hit = named;
      }
      if (hit.length === 1 && hit[0].price > 0) (out[id] ||= {})[s] = { price: hit[0].price, available: hit[0].available };
      else unmatched.push(`${id} ${s}${hit.length > 1 ? ` (${hit.length} Clover items fit)` : pin ? ' (pin not found)' : ''}`);
    }
  }
  return { menu: out, unmatched };
}

/* ---------- reading Clover ---------- */
async function list(base, merchant, token, path) {
  const all = [];
  for (let offset = 0; offset < 50 * PAGE; offset += PAGE) {
    const r = await fetch(`${base}/v3/merchants/${encodeURIComponent(merchant)}/${path}&limit=${PAGE}&offset=${offset}`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json', 'user-agent': 'menu-sync/1.0' }, // Clover requires a user-agent
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`Clover answered ${r.status}`);
    const { elements } = await r.json();
    if (!Array.isArray(elements)) throw new Error('unexpected answer from Clover');
    all.push(...elements);
    if (elements.length < PAGE) return all;
  }
  throw new Error('too many Clover items');
}

const mem = {}; // per location: { at, tried, menu, busy }
const cacheKey = (origin, loc) => new Request(`${origin}/api/menu/_kept/${loc}`);

async function refresh(m, env, loc, merchant, token, origin) {
  m.tried = Date.now();
  try {
    const base = env.CLOVER_API || 'https://api.clover.com';
    const items = await list(base, merchant, token, 'items?expand=options,modifierGroups');
    const groups = await list(base, merchant, token, 'modifier_groups?expand=modifiers');
    const { menu, unmatched } = match(items, groups, loc);
    if (unmatched.length) console.warn(`menu ${loc}: no single Clover item for ${unmatched.join(', ')}`);
    Object.assign(m, { at: Date.now(), menu });
    await caches.default.put(cacheKey(origin, loc), Response.json({ at: m.at, menu }, { headers: { 'cache-control': `public, max-age=${KEEP / 1000}` } }));
  } catch (e) {
    console.error(`menu ${loc}: ${e.message}`);
  }
}

async function location(env, ctx, loc, origin) {
  const merchant = (env[`CLOVER_${loc.toUpperCase()}_MERCHANT`] || '').trim(), token = (env[`CLOVER_${loc.toUpperCase()}_TOKEN`] || '').trim();
  if (!merchant || !token) return null;
  const m = (mem[loc] ||= { at: 0, tried: 0, menu: null, busy: null });
  if (Date.now() - m.at > FRESH) {
    const kept = await caches.default.match(cacheKey(origin, loc)).then(r => r?.json()).catch(() => null);
    if (kept && kept.at > m.at) Object.assign(m, kept);
  }
  if (Date.now() - m.at > FRESH && Date.now() - m.tried > RETRY) m.busy ||= refresh(m, env, loc, merchant, token, origin).finally(() => { m.busy = null; });
  const usable = m.menu && Date.now() - m.at < KEEP;
  if (m.busy) { if (usable) ctx.waitUntil(m.busy); else await m.busy; } // an older answer goes out at once, the new one is for the next visitor
  return m.menu && Date.now() - m.at < KEEP ? m.menu : null;
}

export async function menu(request, env, ctx) {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET' } });
  const origin = new URL(request.url).origin;
  const locations = {};
  await Promise.all(['kir', 'lyn'].map(async loc => { const m = await location(env, ctx, loc, origin); if (m) locations[loc] = m; }));
  // A preview has no Clover keys, so it shows what the live website answers (MENU_FROM is set for previews only).
  if (env.MENU_FROM && !Object.keys(locations).length) {
    const live = await fetch(env.MENU_FROM, { signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null).catch(() => null);
    if (live?.locations) Object.assign(locations, live.locations);
  }
  return Response.json({ locations }, { headers: { 'cache-control': 'no-store' } });
}
