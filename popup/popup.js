/* 36 Streets homepage pop-ups: one renderer for the site and for Studio's preview.
   SitePopup.open(data, {base, onSubmit, onClose, animate}) shows one now, replacing any open one (animate:false skips the entrance). SitePopup.auto(list, opts) applies the homepage rules.
   data: {id, type:'promo'|'newsletter'|'announcement', heading, viet, text, fine, button:{label, link},
     promo: pictures:[{src, alt}] (1 to 3), price, color:'red'|'navy'|'yellow'
     newsletter: thanks
     announcement: tag, pictures:[{src, alt}] (0 or 1)} */
(function (global) {
  'use strict';
  const F = 1000 / 24, EXPO = 'cubic-bezier(.16,1,.3,1)';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const safeLink = l => /^#[\w-]+$/.test(l || '') || /^https:\/\//i.test(l || '') ? l : '#menu';
  const X = '<button class="p-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.4 18.6 19M19 5 5.2 18.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>';
  let uid = 0, current = null, was = '';

  const head = d => `<h2 id="pop-h${uid}" tabindex="-1"${(d.heading || '').length > 20 ? ' class="p-long"' : ''}>${esc(d.heading)}</h2>` + (d.viet ? `<p class="p-vn" lang="vi">${esc(d.viet)}</p>` : '');
  const text = d => d.text ? `<p class="p-text">${esc(d.text)}</p>` : '';
  const go = d => d.button && d.button.label ? `<a class="p-go" href="${esc(safeLink(d.button.link))}">${esc(d.button.label)}</a>` : '';
  const fine = d => d.fine ? `<p class="p-fine">${esc(d.fine)}</p>` : '';
  const pics = (d, base, max) => { const l = (d.pictures || []).slice(0, max); return l.length ? `<div class="p-pics" data-n="${l.length}">${l.map(p => `<img src="${esc(/^(https:|data:|blob:|\/)/.test(p.src) ? p.src : base + p.src)}" alt="${esc(p.alt)}">`).join('')}</div>` : ''; };

  function stamp(price) {
    const id = 'pst' + uid, p = String(price).replace(/^\$/, '');
    return `<div class="p-stamp"><svg viewBox="0 0 200 200" role="img" aria-label="$${esc(p)}"><defs><path id="${id}" d="M100,100 m-66,0 a66,66 0 1,1 132,0 a66,66 0 1,1 -132,0"/></defs><circle cx="100" cy="100" r="96" fill="#FAF1EC"/><circle cx="100" cy="100" r="90" fill="none" stroke="#AB221C" stroke-width="5"/><circle cx="100" cy="100" r="50" fill="none" stroke="#AB221C" stroke-width="2.5"/><text fill="#AB221C" style="font:700 19px 'Work Sans',sans-serif"><textPath href="#${id}" textLength="408" lengthAdjust="spacing">VIETNAM · VIETNAM · </textPath></text><text x="100" y="102" fill="#3A5276" text-anchor="middle" dominant-baseline="central" style="font:400 ${p.length < 3 ? 44 : p.length < 4 ? 32 : 21}px 'Dela Gothic One',sans-serif">$${esc(p)}</text></svg></div>`;
  }
  const mark = () => { const id = 'pmk' + uid; return `<svg class="p-mark" viewBox="0 0 172 90" aria-hidden="true" fill="none" stroke="currentColor"><defs><path id="${id}" d="M45,45 m-30,0 a30,30 0 1,1 60,0 a30,30 0 1,1 -60,0"/></defs><circle cx="45" cy="45" r="42" stroke-width="2"/><circle cx="45" cy="45" r="24" stroke-width="1.3"/><text fill="currentColor" stroke="none" style="font:700 10.5px 'Work Sans',sans-serif"><textPath href="#${id}" textLength="184" lengthAdjust="spacing">HÀ NỘI · PHỐ CỔ · HÀ NỘI · PHỐ CỔ · </textPath></text><text x="45" y="46" fill="currentColor" stroke="none" text-anchor="middle" dominant-baseline="central" style="font:400 21px 'Dela Gothic One',sans-serif">36</text>${[22, 34, 46, 58, 70].map(y => `<path stroke-width="1.8" d="M88 ${y}q10-7 20 0t20 0t20 0t20 0"/>`).join('')}</svg>`; };

  const make = {
    promo: (d, b) => `<div class="p-shadow"><div class="p-box p-promo" data-color="${['red', 'navy', 'yellow'].includes(d.color) ? d.color : 'red'}"><div class="p-wall"><img class="p-leaf" src="${b}shadow-a.webp" alt=""><div class="p-sheet"></div></div>${pics(d, b, 3)}${d.price ? stamp(d.price) : ''}<div class="p-words">${head(d)}${text(d)}${go(d)}${fine(d)}</div>${X}</div></div>`,
    newsletter: (d, b) => `<div class="p-shadow"><div class="p-box p-post"><div class="p-view"><span lang="vi">Phố cổ Hà Nội</span></div><div class="p-back"><div class="p-frank">${mark()}<div class="p-tem"><i><img src="${b}icon-192.png" alt=""></i></div></div>${head(d)}${text(d)}<form novalidate><label for="pop-e${uid}">Your email</label><div class="p-row"><input id="pop-e${uid}" name="email" type="email" autocomplete="email" inputmode="email" maxlength="254" required aria-describedby="pop-m${uid}"><button class="p-go" type="submit">${esc(d.button && d.button.label || 'Sign up')}</button></div><input class="p-hp" name="hp_note" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="p-msg" id="pop-m${uid}" role="status"></p></form></div>${X}</div></div>`,
    announcement: (d, b) => { const p = pics(d, b, 1); return `<div class="p-hang"><i class="p-rope l"></i><i class="p-rope r"></i><div class="p-shadow"><div class="p-box p-sign ${p ? 'p-has' : 'p-plain'}"><div class="p-board"></div>${d.tag ? `<span class="p-tag">${esc(d.tag)}</span>` : ''}<div class="p-words">${head(d)}${text(d)}${go(d)}${fine(d)}</div>${p}${X}</div></div></div>`; }
  };

  // hand-drawn outline, 3 frames (the menu cards' recipe)
  function sketch(box, R) {
    const w = box.offsetWidth, h = box.offsetHeight; if (!w || (box._w === w && box._h === h)) return; box._w = w; box._h = h;
    let s = 0; const rnd = () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
    const P = [], line = (x0, y0, x1, y1, nx, ny) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 6); for (let i = 0; i < n; i++) P.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, nx, ny]); };
    const arc = (cx, cy, a) => { for (let i = 0; i < 7; i++) { const t = a + Math.PI / 2 * i / 7; P.push([cx + R * Math.cos(t), cy + R * Math.sin(t), Math.cos(t), Math.sin(t)]); } };
    line(R, 0, w - R, 0, 0, -1); arc(w - R, R, -Math.PI / 2); line(w, R, w, h - R, 1, 0); arc(w - R, h - R, 0); line(w - R, h, R, h, 0, 1); arc(R, h - R, Math.PI / 2); line(0, h - R, 0, R, -1, 0); arc(R, R, Math.PI);
    const pass = (amp, cover, start) => { const N = P.length, k = [1, 2, 3, 5].map(f => [Math.round(f * (1 + rnd() * 3)), rnd() * 6.28, amp / Math.sqrt(f)]); let o = ''; for (let i = 0; i <= N * cover; i++) { const p = P[(Math.floor(start * N) + i) % N]; let q = 0; for (const [f, ph, a] of k) q += a * Math.sin(i / N * 6.283 * f + ph); o += (i ? 'L' : 'M') + (p[0] + p[2] * q + 6).toFixed(1) + ' ' + (p[1] + p[3] * q + 6).toFixed(1); } return o; };
    let html = ''; for (let f = 0; f < 3; f++) { s = 71 + f * 977; html += `<g><path d="${pass(.8, 1.02, rnd())}"/><path class="p" d="${pass(1.7, 1.04, .2)}"/><path class="b" d="${pass(1.3, .45, rnd())}"/></g>`; }
    let svg = box.querySelector(':scope>.p-sk'); if (!svg) { box.insertAdjacentHTML('beforeend', '<svg class="p-sk" aria-hidden="true"></svg>'); svg = box.lastElementChild; }
    svg.setAttribute('viewBox', `0 0 ${w + 12} ${h + 12}`); svg.innerHTML = html;
  }

  // a lone picture is cropped to what's in it, so empty margins in a cut-out don't make it look small
  async function trim(im) {
    im.style.visibility = 'hidden';
    try { await im.decode(); const W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 160 / Math.max(W, H)), w = Math.ceil(W * k), h = Math.ceil(H * k), c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const a = x.getImageData(0, 0, w, h).data; let l = w, t = h, r = 0, b = 0;
      for (let i = 0; i < w * h; i++) if (a[i * 4 + 3] > 24) { const p = i % w, q = i / w | 0; if (p < l) l = p; if (p > r) r = p; if (q < t) t = q; if (q > b) b = q; }
      const X0 = Math.max(0, (l - 1) / k), Y0 = Math.max(0, (t - 1) / k), X1 = Math.min(W, (r + 2) / k), Y1 = Math.min(H, (b + 2) / k);
      if (r > l && b > t && (X1 - X0) * (Y1 - Y0) < W * H * .94) { c.width = X1 - X0; c.height = Y1 - Y0; x.drawImage(im, -X0, -Y0); im.src = c.toDataURL('image/webp', .92); await im.decode(); }
    } catch (_) {} im.style.visibility = '';
  }

  // the site's film look: motion only changes on a 24fps clock
  function film(anims, dur) {
    return new Promise(done => { anims.forEach(a => a.pause()); const t0 = performance.now(); let last = -1, over = false;
      const end = () => { if (!over) { over = true; done(); } };
      const tick = now => { if (over) return; const k = Math.floor((now - t0) / F); if (k !== last) { last = k; anims.forEach(a => { a.currentTime = Math.max(0, k * F); }); } if (now - t0 < dur) requestAnimationFrame(tick); else end(); };
      requestAnimationFrame(tick); setTimeout(end, dur + 400); });   // the timer finishes the job if the tab is in the background
  }
  const swing = (deg, n) => { const k = []; for (let i = 0; i <= n; i++) { const t = i / n; k.push(deg * Math.exp(-4 * t) * Math.cos(t * Math.PI * 5)); } return k; };
  function enter(dlg, type) {
    if (still()) return;
    const el = dlg.firstElementChild, a = [dlg.animate({'--bd': [0, 1]}, {duration: 400, fill: 'both'})], o = {fill: 'both', easing: EXPO};
    if (type === 'announcement') { const h = Math.round(innerHeight * .9), ks = swing(5, 40);
      a.push(el.animate({translate: [`0 ${-h}px`, '0 0']}, {...o, duration: 900}), el.animate({rotate: ks.map(d => d.toFixed(2) + 'deg')}, {duration: 3000, fill: 'both', delay: 120}));
    } else if (type === 'newsletter') a.push(el.animate({translate: ['60vw 24vh', '0 0'], rotate: ['16deg', '-1.2deg'], filter: ['blur(4px)', 'blur(0)']}, {...o, duration: 1100}));
    else { a.push(el.animate({translate: ['0 140px', '0 0'], opacity: [0, 1], filter: ['blur(4px)', 'blur(0)']}, {...o, duration: 1000}));
      dlg.querySelectorAll('.p-pics img').forEach((im, i) => a.push(im.animate({translate: ['0 90px', '0 0'], opacity: [0, 1]}, {...o, duration: 1100, delay: 180 + i * 90})));
      const s = dlg.querySelector('.p-stamp'); if (s) a.push(s.animate({scale: [1.9, .94, 1], opacity: [0, 1, 1]}, {duration: 380, delay: 850, fill: 'both', easing: 'ease-out'})); }
    film(a, type === 'announcement' ? 3150 : 1500).then(() => { if (!dlg._closing) a.forEach(x => x.cancel()); });
  }

  async function post(email, hp, ms) {   // the site's own form handler (worker/index.js)
    const r = await fetch('/api/contact', {method: 'POST', headers: {'content-type': 'application/json'}, signal: AbortSignal.timeout(20000), body: JSON.stringify({email, list: true, hp, ms})});
    const d = await r.json().catch(() => ({})); if (!r.ok || !d.ok) throw new Error(d.error || 'failed');
  }

  function open(d, opt = {}) {
    const root = document.documentElement; if (current) current.remove(); else was = root.style.overflow; uid++;
    const type = make[d.type] ? d.type : 'announcement', base = opt.base || '', dlg = document.createElement('dialog');
    dlg.className = 'pop'; dlg.setAttribute('aria-labelledby', 'pop-h' + uid); dlg.innerHTML = make[type](d, esc(base)); document.body.append(dlg); current = dlg;
    if (type === 'newsletter') dlg.firstElementChild.style.rotate = '-1.2deg';
    const t0 = performance.now(); root.style.overflow = 'hidden';
    dlg.showModal(); dlg.querySelector('h2').focus({preventScroll: true}); dlg.scrollTop = 0;
    const box = dlg.querySelector('.p-box'), R = type === 'newsletter' ? 8 : 20; sketch(box, R); const ro = new ResizeObserver(() => sketch(box, R)); ro.observe(box);
    dlg.querySelectorAll('.p-pics[data-n="1"] img').forEach(trim);
    if (opt.animate !== false) enter(dlg, type);
    const close = async (why, then) => { if (dlg._closing) return; dlg._closing = true; ro.disconnect(); if (opt.onClose) opt.onClose(why, d);
      if (!still()) { const el = dlg.firstElementChild, up = type === 'announcement'; await film([dlg.animate({'--bd': [1, 0]}, {duration: 380, fill: 'both'}), el.animate(up ? {translate: ['0 0', `0 ${-innerHeight}px`]} : {translate: ['0 0', '0 140px'], opacity: [1, 0], filter: ['blur(0)', 'blur(4px)']}, {duration: 380, fill: 'both', easing: 'ease-in'})], 400); }
      if (dlg.open) dlg.close(); dlg.remove(); if (current === dlg) { current = null; root.style.overflow = was; } if (then) then(); };
    dlg.addEventListener('cancel', e => { e.preventDefault(); close('closed'); });
    dlg.addEventListener('pointerdown', e => { dlg._out = !e.target.closest('.p-box'); });
    dlg.addEventListener('click', e => {
      if (e.target.closest('.p-x') || (dlg._out && !e.target.closest('.p-box'))) return close('closed');
      const a = e.target.closest('a.p-go'); if (!a) return; const l = a.getAttribute('href');
      if (l[0] === '#') { e.preventDefault(); close('button', () => { const t = document.querySelector(l); if (t) scrollTo({top: t.getBoundingClientRect().top + scrollY, behavior: still() ? 'auto' : 'smooth'}); }); } else close('button'); });
    const f = dlg.querySelector('form');
    if (f) f.addEventListener('submit', async e => { e.preventDefault(); const i = f.elements.email, m = f.querySelector('.p-msg'), b = f.querySelector('.p-go'); if (f._busy) return;
      if (!i.checkValidity()) { i.setAttribute('aria-invalid', 'true'); m.textContent = i.value ? 'That email address looks off.' : 'Please add your email.'; i.focus(); return; }
      i.removeAttribute('aria-invalid'); f._busy = true; m.textContent = 'Sending…';
      try { await (opt.onSubmit || post)(i.value.trim(), f.elements.hp_note.value, Math.round(performance.now() - t0)); const h = dlg.querySelector('h2'), v = dlg.querySelector('.p-vn'); f.closest('.p-back').style.minHeight = f.closest('.p-back').offsetHeight + 'px'; h.textContent = 'You’re on the list'; if (v) v.textContent = 'Cảm ơn bạn'; const p = dlg.querySelector('.p-text'), t = d.thanks || 'See you at the counter.'; if (p) p.textContent = t; f.remove(); h.focus(); if (opt.onJoin) opt.onJoin(d); }
      catch (_) { m.textContent = 'Sorry, that didn’t send. Please try again in a moment.'; } f._busy = false; });
    return {close: () => close('closed'), el: dlg};
  }

  /* Homepage rules: one pop-up a visit, the first in the list that this visitor hasn't put away.
     It waits for the logo intro and 8 seconds, or until they reach the menu, and never opens over the cart, the phone menu or a field in use.
     Closed: back after 7 days (newsletter 30). Button used or signed up: not again. A new id counts as a new pop-up. */
  function auto(list, opt = {}) {
    const K = 'pop36', DAY = 864e5; let seen = {}; try { seen = JSON.parse(localStorage.getItem(K)) || {}; if (sessionStorage.getItem(K)) return; } catch (_) {}
    const d = (list || []).find(p => !(seen[p.id] > Date.now())); if (!d) return;
    const keep = until => { seen[d.id] = until; try { localStorage.setItem(K, JSON.stringify(seen)); } catch (_) {} };
    const busy = () => document.hidden || document.querySelector('dialog[open]') || document.body.classList.contains('mopen') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
    const t0 = Date.now(); const t = setInterval(() => { const s = Date.now() - t0; if (busy() || s < 4500 || (s < 8000 && scrollY < innerHeight * .8)) return; clearInterval(t);
      try { sessionStorage.setItem(K, '1'); } catch (_) {}
      let joined = false; open(d, {...opt, onJoin: () => { joined = true; keep(8.64e15); }, onClose: why => { if (!joined) keep(why === 'button' ? 8.64e15 : Date.now() + DAY * (d.type === 'newsletter' ? 30 : 7)); }}); }, 400);
  }
  if (global.CSS && CSS.registerProperty) try { CSS.registerProperty({name: '--bd', syntax: '<number>', inherits: true, initialValue: '1'}); } catch (_) {}
  global.SitePopup = {open, auto};
})(window);
