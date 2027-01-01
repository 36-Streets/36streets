/* Campaigns on the homepage (popup/campaign.js says what one is): which step this visitor is on, and a promo inside the hero
   with the logo parked in the corner. Loaded by live.js only when something is on, and by hero-preview.html for Studio.
   What is known about a visitor is only what this browser saw (localStorage `camp36`): visits, sign-up, taps, a code in the cart.
   It never leaves the browser; only signing up sends something, and only what they typed. */
(() => {
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(ok => setTimeout(ok, still() ? 0 : ms));
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  const OUT = 'cubic-bezier(.16,1,.3,1)', IN = 'cubic-bezier(.6,0,.9,.4)', root = document.documentElement;
  const until = async (f, ms) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) return false; await new Promise(ok => setTimeout(ok, 40)); } return true; };
  const toMenu = () => { const m = document.getElementById('menu'); if (m) scrollTo({ top: m.getBoundingClientRect().top + scrollY, behavior: still() ? 'auto' : 'smooth' }); };

  /* ---------- the strip along the top, for closures ---------- */
  function notice(text, play = true) {
    let n = document.querySelector('.camp-n'); if (n?.firstChild.textContent === text) return;
    const gone = () => { root.classList.remove('noted'); window.heroTop = 0; window.siteLogo?.tick(); };
    if (!text) { if (n) { gone(); n.remove(); } return; }
    try { if (sessionStorage.getItem('note36') === text) return; } catch {}
    if (!n) { n = el('div', 'camp-n'); n.setAttribute('role', 'status'); n.append(el('span'), el('button')); n.lastChild.type = 'button'; n.lastChild.setAttribute('aria-label', 'Close this notice'); n.lastChild.textContent = '×'; document.body.append(n);
      n.lastChild.onclick = () => { try { sessionStorage.setItem('note36', n.firstChild.textContent); } catch {} gone(); setTimeout(() => n.remove(), 500); }; }
    n.firstChild.textContent = text; if (play) void n.offsetHeight; root.classList.add('noted');
    window.heroTop = n.offsetHeight; root.style.setProperty('--note', `${n.offsetHeight}px`); window.siteLogo?.tick();
  }

  /* ---------- the homepage's own logo (index.html): heroDock holds it in the corner, as scrolling down does ---------- */
  const site = {
    box: () => document.getElementById('hero'), base: '',
    async dock(first) {
      const L = window.siteLogo; if (!L) return; let glide = first;
      if (!await until(L.loaded, 8000)) { window.heroDock = 1; return; }
      if (first) await until(L.ready, 12000);
      else if (!L.ready()) { glide = Number(getComputedStyle(document.getElementById('logo')).opacity) > .05; window.heroDock = glide ? .001 : 1; L.skip(); }
      await until(() => { L.tick(); return L.ready(); }, 3000);
      if (still() || scrollY > 8) { window.heroDock = 1; L.tick(); return; }
      if (!glide) { window.heroDock = 1; L.tick(); document.getElementById('dock').animate({ opacity: [0, 1] }, { duration: 500 }); return; }
      const t0 = performance.now(), D = 850, step = t => { window.heroDock = Math.max(.001, Math.min(1, (t - t0) / D)); L.tick(); if (window.heroDock < 1) requestAnimationFrame(step); else L.home(); };
      requestAnimationFrame(step); await wait(480);
    },
  };
  // at the top of the page the parked logo has nowhere to go, and the intro must not start behind the promo
  addEventListener('click', e => { if (window.heroDock && scrollY < 4 && e.target.closest?.('#dock')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  /* ---------- a promo in the hero ---------- */
  const pieces = box => [...box.querySelectorAll('.camp-t>*,.camp-p>img')];
  async function clear(box, play = true) {
    const c = box.querySelector('.camp'); if (!c) return;
    if (play && !still()) await Promise.all(pieces(box).map((e, i) => e.animate({ transform: ['none', e.tagName === 'IMG' ? 'translateY(80px) rotate(4deg)' : 'translateY(-18px)'], opacity: [1, 0] }, { duration: 240, delay: i * 24, fill: 'forwards', easing: IN }).finished.catch(() => {})));
    c.remove();
  }
  function paint(s, o) {
    const box = o.site.box(), c = el('div', 'camp'), t = el('div', 'camp-t'); box.querySelector('.camp')?.remove();
    if (s.viet) t.append(Object.assign(el('p', 'camp-v', s.viet), { lang: 'vi' }));
    const h = el('h2', '', s.heading); if (s.heading.length > 34) h.className = 'long'; t.append(h);
    if (s.punch) { const p = el('div', 'camp-c'); p.setAttribute('role', 'img'); p.setAttribute('aria-label', `The treat comes with order number ${s.punch}`); for (let i = 1; i <= s.punch; i++) p.append(el('i', i === s.punch ? 'f' : '')); t.append(p); }
    if (s.text) t.append(el('p', 'camp-b', s.text));
    if (s.code) { const w = el('div', 'cpn'); w.innerHTML = window.SitePopup.code.html(s.code, o.site.base); t.append(w); w.addEventListener('click', e => { const b = e.target.closest('button.p-code'); if (b) { window.SitePopup.code.copy(b); o.on('copy'); } }); }
    if (s.fine) t.append(el('p', 'camp-f', s.fine));
    if (s.button) { const b = el('button', 'camp-g', s.button); b.type = 'button'; b.onclick = () => { if (s.signup) return signup(s, o); o.on('tap'); if (!o.site.stay) toMenu(); }; t.append(b); }
    const p = el('div', 'camp-p'); if (s.pic) p.append(Object.assign(new Image, { src: s.pic, alt: '' })); c.append(t, p); box.append(c);
    const tix = c.querySelector('.p-tix'); if (tix) { window.SitePopup.code.draw(tix); new ResizeObserver(() => window.SitePopup.code.draw(tix)).observe(tix); }
    if (o.play && !still()) pieces(box).forEach((e, i) => { const im = e.tagName === 'IMG'; e.animate({ transform: [im ? 'translateY(120px) rotate(-6deg)' : 'translateY(34px)', 'none'], opacity: [0, 1] }, { duration: im ? 900 : 700, delay: (im ? 260 : 0) + i * 75, fill: 'backwards', easing: im ? 'cubic-bezier(.2,1.25,.4,1)' : OUT }); });
  }

  /* ---------- the sign-up card, and a promo as a pop-up ---------- */
  function signup(s, o) {
    let got = null;
    window.SitePopup.open({ type: 'newsletter', phone: true, heading: s.heading, viet: s.viet, text: 'Leave your email or phone number and your code shows up right here.', photo: { src: '/popup/photos/kir-counter.webp', alt: '', focus: [50, 50] }, side: 'left', color: 'paper', button: { label: 'Show my code', note: o.consent || 'We’ll use it for your code and a little news now and then.' }, art: 'landmarks' },
      { animate: o.animate !== false, base: o.site.base, onCopy: () => o.on('copy'), onSubmit: async (...a) => { got = await o.submit(...a); return { ...got, text: `${got.mailed ? 'We emailed it to you too. ' : 'Take a screenshot so you have it with you. '}${got.code?.where === 'online' ? 'Use it when you order online.' : 'Show it at the counter.'}` }; },
        onJoin: () => o.on('signed', got), onClose: () => { if (got && s.as === 'hero') paint({ ...s, signup: 0, text: '', code: got.code, button: 'See the menu' }, { ...o, play: true }); o.on('closed', got); } });
  }
  function pop(s, o) {
    if (s.signup) return signup(s, o);
    window.SitePopup.open({ type: 'promo', heading: s.heading, viet: s.viet, text: s.text, pictures: s.pic ? [{ src: s.pic, alt: '' }] : [], color: 'red', button: s.button ? { label: s.button, link: '#menu', note: '' } : null, code: s.code || null, fine: s.fine, art: 'coffee' },
      { animate: o.animate !== false, base: o.site.base, onCopy: () => o.on('copy'), onClose: why => { if (why === 'button') o.on('tap'); o.on('closed'); } });
  }

  /* ---------- which step ---------- */
  const KEY = 'camp36', GAP = 18e5;   // a visit ends after half an hour away
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const plain = s => String(s ?? '').normalize('NFC').replace(/\s+/g, '').toUpperCase();
  /* From a step to the next one that has something for this visitor. -> { at: where they stand, n, p } (n: none = the logo intro).
     A promo that is resting right now (weekday mornings, weekends) is passed along its "Otherwise" line for this visit only. */
  function walk(c, s) {
    const N = id => c.nodes.find(n => n.id === id); let i = s.at, held = '';
    for (let k = 0; k < 80; k++) {
      const n = N(i); if (!n) return { at: held || null };
      if (n.t === 'if') { i = n[(n.c === 'signed' ? s.signed : n.c === 'used' ? s.used : n.c === 'seen' ? s.visits >= n.v : false) ? 'a' : 'b']; continue; }   // orders: nobody can tell yet, so No
      if (n.t !== 'promo') { i = n.a; continue; }
      const p = c.promos[n.p]; if (!p) return { at: held || null };
      if (p.signup && s.signed) i = n.a; else if (p.held && !s.signed) i = n.b; else if (p.held && s.used) i = n.a;
      else if (p.rest) { held ||= n.id; i = p.news ? n.a : n.b; }
      else return { at: held || n.id, n, p, passing: !!held };
    }
    return { at: held || null };
  }
  /* A new visit: move on from a step they took, or saw often enough. */
  function visit(c, s, now) {
    const old = s?.id?.split('-')[0] === c.id.split('-')[0];   // the same campaign put on again starts over, but remembers who signed up
    s = s?.id === c.id ? s : { id: c.id, at: 's', n: 0, visits: s?.visits || 0, last: 0, ...(old && { signed: s.signed, used: s.used }) };
    const has = id => c.nodes.find(n => n.id === id); if (s.at && !has(s.at)) Object.assign(s, { at: 's', n: 0, took: 0 });   // the step was taken out since
    if (now - s.last > GAP) {
      s.visits++; s.popped = 0; const n = has(s.at);
      if (n?.t === 'promo' && (s.took || s.n >= n.n)) Object.assign(s, { at: (s.took || c.promos[n.p]?.news ? n.a : n.b) || null, n: 0, took: 0 });
      s.fresh = 1;
    } else s.fresh = 0;
    s.last = now; return s;
  }
  async function auto(c) {
    const now = Date.now(), s = visit(c, read(KEY), now), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
    const inCart = read('36s-promo')?.code, mine = [s.signed?.code?.text, ...Object.values(c.promos).map(p => p.code?.text)].filter(Boolean).map(plain);
    if (inCart && mine.includes(plain(inCart))) s.used = 1;
    const was = s.at, { at, n, p, passing } = walk(c, s); if (at !== was) Object.assign(s, { at, n: 0, took: 0 });
    const shown = () => { if (s.fresh && !passing) s.n++; s.fresh = 0; keep(); };
    addEventListener('pagehide', () => { s.last = Date.now(); keep(); });
    keep(); if (!n) return;
    const step = { ...p, ...(p.held && s.signed?.code && { code: s.signed.code }) };
    const o = { site, play: true,
      on: (what, got) => { if (what === 'signed') s.signed = { code: got.code, t: Date.now() }; if (!passing && /^(tap|copy|signed)$/.test(what)) s.took = 1; keep(); },
      submit: async (contact, hp, ms) => {
        const r = await fetch('/api/campaign/join', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(20000), body: JSON.stringify({ campaign: c.id, step: n.id, contact, hp, ms }) }), d = await r.json().catch(() => ({}));
        if (!r.ok || !d.code) throw Object.assign(new Error(d.error || 'failed'), { say: { over: 'This offer just ended. Reload the page to see what’s on now.', slow_down: 'That was a lot of tries. Please wait a minute.' }[d.error] }); return d;
      } };
    if (step.as === 'hero') { await site.dock(c.logo === 'first'); paint(step, o); return shown(); }
    if (s.popped) return;   // closed or not, a pop-up comes once a visit
    const busy = () => document.hidden || document.querySelector('dialog[open]') || document.body.classList.contains('mopen') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    const t0 = Date.now(), t = setInterval(() => { const ms = Date.now() - t0; if (busy() || ms < 4500 || (ms < 8000 && scrollY < innerHeight * .8)) return; clearInterval(t); s.popped = 1; shown(); pop(step, o); }, 400);
  }
  window.SiteHero = { notice, auto, paint, pop, clear, walk, visit };
})();
