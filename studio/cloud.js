/* Keeps Studio's designs and uploaded pictures on the website (worker/designs.js), so every owner sees the same ones.
   The browser keeps a working copy of everything: Studio reads and edits that, and this file sends changes on and brings
   in other people's. Without a sign-in or a connection nothing is lost; it goes up the next time it can.
   Each design in the list carries rev (the website's revision it is based on, none = never sent) and dirty (not sent yet).
   index.html owns the designs and the views and passes in what this needs (D). */
export function cloud({ api, KEY, D }) {
  const GONE = KEY + ':gone', STORE = KEY + ':store';
  let gone = {}; try { gone = JSON.parse(localStorage.getItem(GONE)) || {}; } catch {}   // deleted here, not yet there: {id: rev}
  const keepGone = () => { try { localStorage.setItem(GONE, JSON.stringify(gone)); } catch {} };
  const edits = {};   // edits per id during this visit, to notice one made while the last was on its way
  let state = 'loading', timer = 0, running = null, again = false, pulledAt = 0, fails = 0, seenAll = false;
  const set = s => { if (state !== s) { state = s; D.status(s); } };

  class Problem extends Error { constructor(code) { super(code); this.code = code; } }
  async function ask(path, o = {}) {
    let r; try { r = await fetch(api + path, { redirect: 'manual', signal: o.keepalive ? undefined : AbortSignal.timeout(30000), ...o }); } catch { throw new Problem('offline'); }
    if (r.type === 'opaqueredirect' || r.status === 401) throw new Problem('out');   // Cloudflare Access wants a sign-in
    const d = await r.json().catch(() => null);
    if (!r.ok || !d) throw new Problem(d?.error === 'not_set_up' ? 'setup' : d?.error || 'error');
    return d;
  }
  const send = (path, method, d, o) => ask(path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(d), ...o });
  const stops = e => ['out', 'setup', 'offline', 'unavailable', 'error'].includes(e.code);   // no point in trying the rest

  /* ---------- from the website ---------- */
  async function pull() {
    const all = await ask(''), L = D.list();
    if (localStorage.getItem(STORE) !== all.store) {   // another storage than last time: nothing here counts as sent, and nothing as deleted
      for (const d of L) { delete d.rev; d.dirty = true; }
      for (const a of Object.values(D.assets())) { delete a.rev; delete a.url; D.keepAsset(a); }
      gone = {}; keepGone(); D.saveList(); localStorage.setItem(STORE, all.store);
    }
    let pics = false;
    const there = new Set(all.assets.map(a => a.id));
    for (const a of all.assets) {
      const mine = D.assets()[a.id];
      if (a.id in gone || mine?.dirty || mine?.rev === a.rev) continue;
      if (D.takeAsset(a)) pics = true;
    }
    for (const a of Object.values(D.assets())) if (a.rev && !a.dirty && !there.has(a.id)) { D.dropAsset(a.id); pics = true; }
    if (pics) D.picturesChanged();

    const has = new Map(all.designs.map(d => [d.id, d]));
    for (const d of [...L]) if (d.rev && !has.has(d.id)) { if (d.dirty) { delete d.rev; } else await D.drop(d.id); }   // deleted by someone else; an unsent edit here wins
    const want = all.designs.filter(m => { const d = L.find(x => x.id === m.id); return !(m.id in gone) && (d ? d.rev !== m.rev && !d.dirty : true); });
    for (const m of await bodies(want.map(m => m.id))) {
      const d = D.list().find(x => x.id === m.id);
      if (m.id in gone || d?.dirty) continue;   // changed here while this was loading
      // the same design under another id, from before designs were kept here: one is enough
      const twin = !d && D.list().find(x => !x.rev && !has.has(x.id) && x.name === m.name && D.same(D.read(x.id), JSON.parse(m.body)));
      if (twin) D.adopt(twin.id, m); else D.take(m);
    }
    D.saveList(); pulledAt = Date.now(); seenAll = true; D.changed();
  }
  async function bodies(ids) {
    const out = []; for (let i = 0; i < ids.length; i += 25) out.push(...(await ask('?ids=' + ids.slice(i, i + 25).join(','))).designs);
    return out;
  }

  /* ---------- to the website ---------- */
  async function push() {
    let bad = null; const go = async f => { try { await f(); } catch (e) { if (!(e instanceof Problem)) throw e; if (stops(e)) throw e; bad ||= e; console.error('Studio could not save something on the website:', e.code); } };
    for (const [id, rev] of Object.entries(gone)) await go(async () => {
      if (rev < 0) { delete gone[id]; keepGone(); return; }   // never sent
      const pic = rev === 0;
      try { await ask(pic ? `/assets/${encodeURIComponent(id)}` : `/${id}?rev=${rev}`, { method: 'DELETE' }); } catch (e) { if (e.code !== 'changed') throw e; pulledAt = 0; again = true; }   // someone changed it since: it comes back
      if (gone[id] === rev) { delete gone[id]; keepGone(); }
    });
    for (const d of D.list()) if (d.dirty || !d.rev) { const st = D.read(d.id); if (st && await D.lift(st)) D.write(d.id, st); }   // very old designs hold their pictures themselves
    for (const a of Object.values(D.assets())) if ((a.dirty || !a.rev) && !a.bad) await go(() => pushAsset(a));
    for (const d of [...D.list()]) if (d.dirty || !d.rev) await go(() => pushDesign(d));
    return bad;
  }
  const mark = s => `${s.length}:${s.slice(-48)}`;   // tells one picture from another
  async function pushAsset(a) {
    const n = edits[a.id] || 0;
    if (a.src.startsWith('data:') && (!a.url || a.of !== mark(a.src))) {
      const src = a.src, blob = await (await fetch(src)).blob();
      try { a.url = (await ask('/images', { method: 'POST', body: blob })).src; a.of = mark(src); } catch (e) { if (['not_a_picture', 'too_big'].includes(e.code)) a.bad = true; throw e; }
      D.keepAsset(a);
    }
    const r = await send(`/assets/${encodeURIComponent(a.id)}`, 'PUT', { en: a.en, vn: a.vn, desc: a.desc, kind: a.kind, ar: a.ar, cm: a.cm, sz: a.sz, made: a.t || 0, src: a.url || '' });
    if (D.assets()[a.id] !== a) return;   // deleted meanwhile
    a.rev = r.rev; if ((edits[a.id] || 0) === n) a.dirty = false; else again = true; D.keepAsset(a);
  }
  const parcel = d => { const st = D.read(d.id); if (!st) return null; delete st.tab; return { name: d.name, kind: d.type, rev: d.rev || 0, body: st }; };
  async function pushDesign(d) {
    const n = edits[d.id] || 0, p = parcel(d); if (!p) return;
    let r;
    try { r = await send(`/${d.id}`, 'PUT', p); } catch (e) {
      if (e.code === 'gone') { delete d.rev; again = true; return; }
      if (e.code !== 'changed') throw e;
      const [m] = await bodies([d.id]); if (!m) { delete d.rev; again = true; return; }
      if (!D.list().includes(d)) return;
      if (m.name === d.name && D.same(D.read(d.id), JSON.parse(m.body))) { d.rev = m.rev; d.dirty = false; } else { D.split(d, m); again = true; }   // both versions stay
      D.saveList(); D.changed(); return;
    }
    if (!D.list().includes(d)) { if (d.id in gone) { gone[d.id] = r.rev; keepGone(); again = true; } return; }
    d.rev = r.rev; if ((edits[d.id] || 0) === n) d.dirty = false; else again = true; D.saveList();
  }

  /* ---------- when ---------- */
  const waiting = () => Object.keys(gone).length || D.list().some(d => d.dirty || !d.rev) || Object.values(D.assets()).some(a => (a.dirty || !a.rev) && !a.bad);
  async function round(fresh) {
    if (fresh || !seenAll || Date.now() - pulledAt > 20e3) await pull();
    if (waiting()) set('saving');
    return push();
  }
  function sync(fresh) {
    clearTimeout(timer); timer = 0;
    if (running) { again = true; return running; }
    return running = (async () => {
      let next = 0;
      try { const bad = await round(fresh); fails = 0; if (bad) { set(bad.code === 'full' ? 'full' : 'error'); next = 60e3; } else set(again || waiting() ? 'saving' : 'saved'); } catch (e) {
        if (!(e instanceof Problem)) console.error(e);
        set({ out: 'out', setup: 'setup', offline: 'offline' }[e.code] || 'error');
        if (state === 'offline' || state === 'error') next = Math.min(300e3, 10e3 * 2 ** fails++);
      }
      running = null;
      if (again) { again = false; if (!next && state === 'saving') next = 300; }
      if (next) timer ||= setTimeout(() => sync(), next);
    })();
  }
  const kick = (ms = 1200) => { if (state === 'saved') set('saving'); if (state === 'out' || state === 'setup') return; if (running) again = true; clearTimeout(timer); timer = setTimeout(() => sync(), ms); };
  // leaving the page: send the last edit without waiting for the answer. The next visit sorts out what it was.
  function flush() {
    if (!timer || running || state !== 'saving') return; clearTimeout(timer); timer = 0;
    const sent = D.list().filter(d => d.dirty).map(async d => { const p = parcel(d); if (p && JSON.stringify(p).length < 6e4) { d.rev = (await send(`/${d.id}`, 'PUT', p, { keepalive: true })).rev; D.saveList(); } });
    Promise.allSettled(sent).then(() => sync());
  }
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else sync(true); });
  addEventListener('online', () => sync(true));
  setInterval(() => { if (!document.hidden && state === 'saved' && !D.busy()) sync(true); }, 60e3);

  return {
    state: () => state, first: () => sync(true),
    touch: id => { edits[id] = (edits[id] || 0) + 1; kick(); },
    // forget: it was deleted here. rev: a design's revision, -1 when it was never sent, 0 for a picture
    forget: (id, rev) => { gone[id] = rev; keepGone(); kick(300); },
    // back: an Undo. -> the revision to go on from: none when the website has already deleted it
    back: id => { const r = gone[id]; if (r == null) return undefined; delete gone[id]; keepGone(); return r > 0 ? r : undefined; },
    signIn: () => { try { sessionStorage.setItem(KEY + ':back', location.hash); } catch {} location.href = api + '/login'; }
  };
}
