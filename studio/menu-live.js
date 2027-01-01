/* Studio's link to the brand's live menu: the website's item list plus the register's prices (brand pack: B.menu).
   An item in a design remembers what the menu last said (x.syn). While its name and prices still equal that, they follow
   the menu. Once the owner types something else, that stays until they choose the menu's price again. */
window.menuLive = (B, BY, KEY) => {
  const M = B.menu || {}, SHOPS = M.shops || [], store = KEY + ':prices';
  let live = {}, at = 0, where = {};   // where: {shop's register: {item: [places]}}, from the labels on its items there.   live: {shop: {item: {size: {price: cents, available}}}}, as the website's own menu gets it
  try { const k = JSON.parse(localStorage.getItem(store)); if (k) { live = k.live || {}; at = k.at || 0; where = k.where || {}; } } catch (e) {}

  const shop = S => SHOPS.some(s => s[0] === S.shop) ? S.shop : (SHOPS[0] || [])[0];
  const shopName = S => (SHOPS.find(s => s[0] === shop(S)) || [])[1] || '';
  const hit = (S, id, size) => ((live[shop(S)] || {})[id] || {})[size];
  const written = (id, size) => ((BY[id] && BY[id].sizes.find(z => z[0] === size)) || [])[1];
  const price = (S, id, size) => { const h = hit(S, id, size); return h ? h.price / 100 : written(id, size); };
  const now = (S, i) => i.sizes.map(z => [z[0], price(S, i.id, z[0])]);
  const syn = (S, i) => ({en: i.en, sz: Object.fromEntries(now(S, i))});
  // designs saved before this link: compare with what Studio shipped then, to tell untouched values from typed ones
  const before = i => { const o = (M.shipped || {})[i.id]; return o ? {en: o[0], sz: Object.fromEntries(o[1])} : null; };

  function follow(S, x, i) {   // bring one item up to date; -> did anything change?
    const s = x.syn || before(i) || syn(S, i), was = JSON.stringify([x.en, x.sz]), sz = {};
    if (x.en === s.en) x.en = i.en;
    for (const [n, p] of now(S, i)) {
      const z = x.sz.find(z => z[0] === n);
      if (z && z[1] === s.sz[n]) z[1] = p;
      else if (!z && !(n in s.sz)) x.sz.push([n, p]);   // a size the menu gained
      sz[n] = p;
    }
    for (const n in s.sz) if (!(n in sz) && x.sz.length > 1) x.sz = x.sz.filter(z => z[0] !== n || z[1] !== s.sz[n]);   // and one it lost
    x.syn = {en: i.en, sz};
    return was !== JSON.stringify([x.en, x.sz]);
  }
  function sync(S) {
    S.shop = shop(S); let ch = false;
    for (const x of S.items) if (BY[x.id]) ch = follow(S, x, BY[x.id]) || ch;
    const P = S.promo, f = P && P.from;   // a promo's price stamp can follow one size of one item
    if (f) { const p = price(S, f.id, f.size); if (p == null) delete P.from; else if (P.price !== p) { P.price = p; ch = true; } }
    return ch;
  }

  // where a size's price comes from: 'register', 'website' (the register has no match), 'own' (typed), or '' (not on the menu)
  function source(S, id, z) {
    if (!BY[id] || written(id, z[0]) == null) return '';
    return z[1] !== price(S, id, z[0]) ? 'own' : hit(S, id, z[0]) ? 'register' : 'website';
  }
  const sold = (S, id, size) => (hit(S, id, size) || {}).available === false;

  /* Where an item is sold: a shop, online or catering (brand pack: B.menu.places). The register's labels decide. An item nobody
     has labelled yet goes by the website's menu (B.menu.soldAt), so the filter is useful before the labels are there. */
  const PLACES = M.places || [], isShop = p => SHOPS.some(s => s[0] === p), labels = id => Object.values(where).flatMap(r => r[id] || []);
  function soldAt(id, p) {
    const i = BY[id], l = labels(id); if (!p || !i || l.includes(p)) return true;   // the owner's own items have no label, so they always show
    // each shop has its own register, so one shop's labels say nothing about the other, unless one register labels for both
    if (isShop(p) ? (where[p] || {})[id] || Object.entries(where).some(([s, r]) => s !== p && Object.values(r).some(a => a.includes(p))) : l.length) return false;
    return !M.soldAt || M.soldAt(i).includes(p);
  }
  const place = S => PLACES.some(p => p[0] === S.place) ? S.place : '';
  const sells = (S, x) => { const i = BY[x.id], s = shop(S); return place(S) ? soldAt(x.id, place(S)) : !i || x.at === s || (labels(x.id).some(isShop) ? soldAt(x.id, s) : !i.locs || i.locs.includes(s)); };   // x.at: put on this shop's board anyway
  /* The one "Filter by" dropdown, for everywhere Studio lets someone choose from the menu. `key` comes back as data-mf on change */
  function filter(p, key, note) {
    if (!PLACES.length) return '';
    const all = Object.keys(BY), no = all.filter(id => !labels(id).length).length, r = M.register || 'the register';
    return `<label class="fl mf">Filter by<select class="fi" data-mf="${key}"><option value="">All menu items</option>${PLACES.map(([k, n]) => `<option value="${k}"${k === p ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`
      + (note && p ? `<p class="pnote">${no === all.length ? `Nothing is labelled in ${r} yet, so this goes by the website’s menu.` : no ? `From the labels in ${r}. ${no} item${no > 1 ? 's have' : ' has'} no label yet and go${no > 1 ? '' : 'es'} by the website’s menu.` : `From the labels in ${r}.`}</p>` : '');
  }

  async function load() {   // -> true when prices or sold-out marks changed
    if (!M.live) return false;
    const r = await fetch(M.live, {signal: AbortSignal.timeout(12000)}); if (!r.ok) throw new Error(`menu answered ${r.status}`);
    const d = await r.json(), l = d.locations || {}, next = {...live, ...l}, nw = {...where, ...d.places}, ch = JSON.stringify([next, nw]) !== JSON.stringify([live, where]);   // a shop missing from an answer keeps its last prices
    live = next; where = nw; if (Object.keys(l).length) at = Date.now();
    try { localStorage.setItem(store, JSON.stringify({live, at, where})); } catch (e) {}
    return ch;
  }
  function list(p) {   // every item and size sold at a place, with its price: [name, price]; one line when the shops agree
    const txt = p => p % 1 ? p.toFixed(2) : String(p), out = [];
    for (const i of Object.values(BY)) if (soldAt(i.id, p)) for (const [n] of i.sizes) {
      const nm = i.en + (/\d/.test(n) ? ' ' + n : ''), ps = SHOPS.filter(s => isShop(p) ? s[0] === p : !i.locs || i.locs.includes(s[0])).map(s => [s[1], txt(price({shop: s[0]}, i.id, n))]);
      if (ps.every(p => p[1] === ps[0][1])) out.push([nm, ps[0][1]]); else for (const [s, p] of ps) out.push([`${nm}, ${s}`, p]);
    }
    return out;
  }
  return {on: !!M.live, list, soldAt, place, isShop, filter, register: M.register || 'the register', SHOPS, shop, shopName, price, now, syn, follow, sync, source, sold, sells, load, at: () => at, linked: S => !!live[shop(S)]};
};
