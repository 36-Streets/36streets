/* 36 Streets homepage pop-ups: one renderer for the site and for Studio's preview.
   SitePopup.open(data, {base, onSubmit, onClose, animate}) shows one now, replacing any open one (animate:false skips the entrance). SitePopup.auto(list, opts) applies the homepage rules.
   data: {id, type:'promo'|'newsletter'|'announcement', heading, viet, text, fine, button:{label, link},
     promo: pictures:[{src, alt}] (1 to 3), price, color:'red'|'navy'|'yellow'
     newsletter: thanks
     announcement: tag, pictures:[{src, alt}] (0 or 1),
     art: floating illustrations behind the card, one of SitePopup.themes ('coffee', 'landmarks', 'farm', 'tet', 'none'); left out = the design's own default} */
(function (global) {
  'use strict';
  const F = 1000 / 24, EXPO = 'cubic-bezier(.16,1,.3,1)';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const safeLink = l => /^#[\w-]+$/.test(l || '') || /^https:\/\//i.test(l || '') ? l : '#menu';
  const X = '<button class="p-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.4 18.6 19M19 5 5.2 18.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>';

  /* Floating illustrations. Each piece hangs on one edge of the card: e = edge (t r b l), at = % along it, out = how much of it shows past the edge
     (over 1 = floating free), w = width in px, r = tilt, f = drawn frames (name-0, -1, -2.webp), ar = width / height.
     m = the same for phones, where the card nearly fills the width; m: 0 leaves the piece out there. flip: 1 mirrors it. */
  const THEMES = {
    coffee: {name: 'Coffee table', pieces: [
      {a: 'popup/art/coffee/thermos', f: 3, ar: 384 / 876, e: 't', at: 86, out: 0.6, w: 106, r: 7, m: {at: 87, out: 0.55, w: 50}},
      {a: 'popup/art/coffee/phin-stool', f: 3, ar: 552 / 916, e: 't', at: 70, out: 0.66, w: 192, r: -3, m: {at: 69, out: 0.62, w: 96}},
      {a: 'popup/art/coffee/iced-coffee', f: 3, ar: 599 / 641, e: 't', at: 32, out: 0.6, w: 168, r: -9, m: {at: 36, out: 0.58, w: 88}},
      {a: 'story/s2/branch-l', f: 2, ar: 835 / 870, e: 'l', at: 14, out: 0.5, w: 310, r: -10, m: {e: 't', at: 9, out: 0.55, w: 140, r: -4}},
      {a: 'popup/art/coffee/milk-can', f: 3, ar: 446 / 656, e: 'r', at: 34, out: 0.66, w: 156, r: 12, m: 0},
      {a: 'popup/art/coffee/bean-sack', f: 3, ar: 836 / 503, e: 'r', at: 90, out: 0.56, w: 350, r: 4, m: {e: 'b', at: 76, out: 0.42, w: 200}},
      {a: 'popup/art/coffee/bean-a', f: 3, ar: 244 / 276, e: 't', at: 51, out: 2.7, w: 40, r: 20, m: {at: 53, out: 2.1, w: 22}},
      {a: 'popup/art/coffee/bean-b', f: 3, ar: 276 / 276, e: 'l', at: 70, out: 2.1, w: 44, r: -30, m: 0},
      {a: 'popup/art/coffee/bean-c', f: 3, ar: 276 / 229, e: 'b', at: 24, out: 1.9, w: 48, r: 12, m: {at: 22, out: 1.6, w: 30}}]},
    landmarks: {name: 'Hanoi landmarks', pieces: [
      {a: 'popup/art/landmarks/turtle-tower', f: 3, ar: 769 / 816, e: 't', at: 27, out: 0.6, w: 236, r: -3, m: {at: 25, out: 0.55, w: 118}},
      {a: 'popup/art/landmarks/khue-van-cac', f: 3, ar: 667 / 816, e: 't', at: 71, out: 0.68, w: 226, r: 2, m: {at: 74, out: 0.62, w: 114}},
      {a: 'popup/art/landmarks/lotus', f: 3, ar: 582 / 876, e: 'l', at: 38, out: 0.6, w: 210, r: -12, m: 0},
      {a: 'popup/art/landmarks/tube-house', f: 3, ar: 375 / 816, e: 'r', at: 40, out: 0.62, w: 142, r: 5, m: 0},
      {a: 'popup/art/landmarks/cyclo', f: 3, ar: 776 / 623, e: 'r', at: 94, out: 0.55, w: 300, r: 2, m: {e: 'b', at: 80, out: 0.52, w: 150}},
      {a: 'popup/art/landmarks/the-huc-bridge', f: 3, ar: 1016 / 315, e: 'b', at: 24, out: 0.62, w: 400, r: -3, m: {at: 26, out: 0.6, w: 210}},
      {a: 'popup/art/landmarks/non-la', f: 3, ar: 656 / 510, e: 't', at: 49, out: 1.75, w: 104, r: -8, m: {at: 50, out: 1.5, w: 52}}]},
    farm: {name: 'Coffee farm', pieces: [
      {a: 'story/s2/branch-l', f: 2, ar: 835 / 870, e: 'l', at: 22, out: 0.52, w: 380, r: -8, m: {e: 't', at: 12, out: 0.55, w: 170}},
      {a: 'story/s2/branch-r', f: 2, ar: 541 / 484, e: 'r', at: 24, out: 0.5, w: 330, r: 6, m: {e: 't', at: 84, out: 0.55, w: 150}},
      {a: 'story/s3/leaf-a', f: 2, ar: 603 / 483, flip: 1, e: 'b', at: 13, out: 0.46, w: 300, r: 12, m: {at: 14, out: 0.5, w: 165}},
      {a: 'story/s3/leaf-a', f: 2, ar: 603 / 483, e: 'b', at: 86, out: 0.5, w: 330, r: -10, m: {at: 84, out: 0.5, w: 170}},
      {a: 'popup/art/coffee/bean-sack', f: 3, ar: 836 / 503, e: 't', at: 32, out: 0.62, w: 300, r: -3, m: {at: 48, out: 0.6, w: 140}},
      {a: 'popup/art/coffee/bean-a', f: 3, ar: 244 / 276, e: 't', at: 62, out: 2.3, w: 42, r: 16, m: 0},
      {a: 'popup/art/coffee/bean-b', f: 3, ar: 276 / 276, e: 'r', at: 84, out: 2.4, w: 42, r: -20, m: 0}]},
    tet: {name: 'Tết, with the year’s animal', pieces: [
      {a: 'popup/art/zodiac/ANIMAL', f: 3, ar: 655 / 816, e: 't', at: 68, out: 0.72, w: 226, r: 0, m: {at: 66, out: 0.7, w: 116}},
      {a: 'popup/art/tet/peach-vase', f: 3, ar: 523 / 876, e: 't', at: 25, out: 0.62, w: 186, r: -5, m: {at: 22, out: 0.6, w: 92}},
      {a: 'popup/art/tet/kumquat-tree', f: 3, ar: 492 / 776, e: 'r', at: 36, out: 0.62, w: 196, r: 6, m: 0},
      {a: 'popup/art/tet/lion-dance', f: 3, ar: 836 / 671, e: 'l', at: 50, out: 0.6, w: 290, r: -4, m: 0},
      {a: 'popup/art/tet/banh-chung', f: 3, ar: 836 / 427, e: 'r', at: 94, out: 0.58, w: 310, r: 3, m: {e: 'b', at: 76, out: 0.5, w: 180}},
      {a: 'popup/art/tet/li-xi', f: 3, ar: 544 / 576, e: 'b', at: 22, out: 0.6, w: 140, r: -12, m: {at: 20, out: 0.55, w: 84}},
      {a: 'popup/art/tet/lantern', f: 3, ar: 417 / 696, e: 't', at: 47, out: 1.35, w: 84, r: 4, m: {at: 44, out: 1.2, w: 44}},
      {a: 'popup/art/tet/blossom-a', f: 3, ar: 345 / 356, e: 't', at: 88, out: 2.2, w: 46, r: 10, m: {at: 90, out: 1.6, w: 28}},
      {a: 'popup/art/tet/blossom-b', f: 3, ar: 356 / 349, e: 'l', at: 6, out: 1.5, w: 52, r: -14, m: 0},
      {a: 'popup/art/tet/petal', f: 3, ar: 166 / 148, e: 'b', at: 48, out: 2.6, w: 24, r: 30, m: {at: 50, out: 2, w: 16}},
      {a: 'popup/art/tet/petal', f: 3, ar: 166 / 148, e: 'b', at: 60, out: 1.7, w: 18, r: -40, m: 0}]},
    none: {name: 'None', pieces: []}
  };
  const DEFAULT_ART = {promo: 'coffee', newsletter: 'landmarks', announcement: 'farm'};
  // Vietnamese zodiac: [width, height] of each drawing. From October on, the animal is the coming year's. art: 'tet-rooster' asks for one by name.
  const ZODIAC = {rat: [655, 816], buffalo: [655, 816], tiger: [588, 816], cat: [560, 816], dragon: [550, 816], snake: [658, 816], horse: [655, 816], goat: [655, 816], monkey: [656, 816], rooster: [655, 816], dog: [503, 816], pig: [655, 816]};
  const animal = a => { const now = new Date(), k = (/^tet-(\w+)$/.exec(a || '') || [])[1]; return ZODIAC[k] ? k : Object.keys(ZODIAC)[(now.getFullYear() + (now.getMonth() > 8 ? 1 : 0) - 4) % 12]; };
  const small = () => matchMedia('(max-width:760px)').matches;
  function art(d, type, base) {
    const t = THEMES[String(d.art || '').replace(/^tet-\w+$/, 'tet')] || THEMES[DEFAULT_ART[type]], ph = small(), z = animal(d.art);
    return `<div class="p-art" aria-hidden="true">${t.pieces.map((p, i) => { if (ph && p.m === 0) return ''; const q = ph && p.m ? {...p, ...p.m} : {...p}; if (/ANIMAL$/.test(q.a)) { q.a = q.a.replace('ANIMAL', z); const [zw, zh] = ZODIAC[z]; q.w = Math.round(q.w * (zw / zh) / q.ar); q.ar = zw / zh; } const o = q.out, at = q.at + '%';
      const pos = {t: `left:${at};top:0;translate:-50% ${-o * 100}%`, b: `left:${at};top:100%;translate:-50% ${(o - 1) * 100}%`, l: `left:0;top:${at};translate:${-o * 100}% -50%`, r: `left:100%;top:${at};translate:${(o - 1) * 100}% -50%`}[q.e];
      return `<div class="p-pc${o > 1 ? ' p-loose' : ''}${q.flip ? ' p-flip' : ''}" data-e="${q.e}" data-o="${o}" style="--w:${q.w};--ar:${q.ar};--r:${q.r};--d:${(4.2 + i * 37 % 23 / 10).toFixed(1)}s;--dl:-${(i * 1.3).toFixed(1)}s;${pos}"><div class="p-mv"><div class="p-id" data-f="${q.f}">${Array.from({length: q.f}, (_, k) => `<img ${k ? 'data-' : ''}src="${base}${q.a}-${k}.webp" alt="" decoding="async">`).join('')}</div></div></div>`; }).join('')}</div>`;
  }
  // the drawings grow or shrink with the room above the card, so heads aren't cut off on short screens
  function fitArt(dlg) { const rig = dlg.querySelector('.p-rig'), room = Math.max(parseFloat(getComputedStyle(rig).marginTop), (innerHeight - rig.offsetHeight) / 2); dlg.querySelector('.p-art').style.setProperty('--s', Math.min(1.12, Math.max(.55, room / (small() ? 104 : 212))).toFixed(3)); }
  // from its place back behind the card, in the piece's own turned axes
  function tuck(pc) {
    const o = Math.min(+pc.dataset.o, 3), h = pc.offsetHeight, w = pc.offsetWidth, k = o + .12, r = -parseFloat(getComputedStyle(pc).getPropertyValue('--r')) * Math.PI / 180;
    const [x, y] = {t: [0, h * k], b: [0, -h * k], l: [w * k, 0], r: [-w * k, 0]}[pc.dataset.e];
    return `translate(${(x * Math.cos(r) - y * Math.sin(r)).toFixed(1)}px,${(x * Math.sin(r) + y * Math.cos(r)).toFixed(1)}px) rotate(${pc.dataset.e === 'l' || pc.dataset.e === 't' ? -14 : 14}deg) scale(.72)`;
  }
  const POP = 'cubic-bezier(.3,1.45,.55,1)';
  async function growArt(dlg, animate) {
    const from = performance.now();
    await Promise.all([...dlg.querySelectorAll('.p-pc')].map(async (pc, i) => {
      const mv = pc.firstElementChild; const im = [...mv.querySelectorAll('img')]; try { await im[0].decode(); } catch (_) { pc.remove(); return; }   // a missing picture is left out
      // the drawing shows with its first frame; the wobble frames load after and then it boils
      const boil = async () => { if (still() || (navigator.connection || {}).saveData) return; try { await Promise.all(im.slice(1).map(m => { m.src = m.dataset.src; return m.decode(); })); mv.classList.add('boil'); } catch (_) {} };
      if (!animate || still()) { mv.classList.add('on'); boil(); return; }
      await new Promise(r => setTimeout(r, Math.max(i * 60, 620 + i * 95 - (performance.now() - from)))); if (dlg._closing || !dlg.isConnected) return;
      const a = mv.animate({transform: [tuck(pc), 'none']}, {duration: 820, easing: POP, fill: 'both'}); a.pause(); mv.classList.add('on'); await film([a], 820); if (!dlg._closing) { a.cancel(); boil(); }
    }));
  }

  let uid = 0, current = null, was = '';

  const head = d => `<h2 id="pop-h${uid}" tabindex="-1"${(d.heading || '').length > 20 ? ' class="p-long"' : ''}>${esc(d.heading)}</h2>` + (d.viet ? `<p class="p-vn" lang="vi">${esc(d.viet)}</p>` : '');
  const text = d => d.text ? `<p class="p-text">${esc(d.text)}</p>` : '';
  const go = d => d.button && d.button.label ? `<a class="p-go" href="${esc(safeLink(d.button.link))}">${esc(d.button.label)}</a>` : '';
  const fine = d => d.fine ? `<p class="p-fine">${esc(d.fine)}</p>` : '';
  const pics = (d, base, max) => { const l = (d.pictures || []).slice(0, max); return l.length ? `<div class="p-pics" data-n="${l.length}">${l.map(p => `<img src="${esc(/^(https:|data:|blob:|\/)/.test(p.src) ? p.src : base + p.src)}" alt="${esc(p.alt)}">`).join('')}</div>` : ''; };

  function stamp(price) {
    const id = 'pst' + uid, p = String(price).replace(/^\$/, '');
    return `<div class="p-stamp"><svg viewBox="0 0 200 200" role="img" aria-label="$${esc(p)}"><defs><path id="${id}" d="M100,100 m-66,0 a66,66 0 1,1 132,0 a66,66 0 1,1 -132,0"/></defs><circle cx="100" cy="100" r="90" fill="none" stroke="#AB221C" stroke-width="5"/><circle cx="100" cy="100" r="50" fill="none" stroke="#AB221C" stroke-width="2.5"/><text fill="#AB221C" style="font:700 19px 'Work Sans',sans-serif"><textPath href="#${id}" textLength="408" lengthAdjust="spacing">VIETNAM · VIETNAM · </textPath></text><text x="100" y="102" fill="#3A5276" text-anchor="middle" dominant-baseline="central" style="font:400 ${p.length < 3 ? 44 : p.length < 4 ? 32 : 21}px 'Dela Gothic One',sans-serif">$${esc(p)}</text></svg></div>`;
  }
  const mark = () => { const id = 'pmk' + uid; return `<svg class="p-mark" viewBox="0 0 172 90" aria-hidden="true" fill="none" stroke="currentColor"><defs><path id="${id}" d="M45,45 m-30,0 a30,30 0 1,1 60,0 a30,30 0 1,1 -60,0"/></defs><circle cx="45" cy="45" r="42" stroke-width="2"/><circle cx="45" cy="45" r="24" stroke-width="1.3"/><text fill="currentColor" stroke="none" style="font:700 10.5px 'Work Sans',sans-serif"><textPath href="#${id}" textLength="184" lengthAdjust="spacing">HÀ NỘI · PHỐ CỔ · HÀ NỘI · PHỐ CỔ · </textPath></text><text x="45" y="46" fill="currentColor" stroke="none" text-anchor="middle" dominant-baseline="central" style="font:400 21px 'Dela Gothic One',sans-serif">36</text>${[22, 34, 46, 58, 70].map(y => `<path stroke-width="1.8" d="M88 ${y}q10-7 20 0t20 0t20 0t20 0"/>`).join('')}</svg>`; };

  const make = {
    promo: (d, b) => `<div class="p-box p-promo" data-color="${['red', 'navy', 'yellow'].includes(d.color) ? d.color : 'red'}"><div class="p-wall"><img class="p-leaf" src="${b}shadow-a.webp" alt=""><div class="p-sheet"></div></div>${pics(d, b, 3)}${d.price ? stamp(d.price) : ''}<div class="p-words">${head(d)}${text(d)}${go(d)}${fine(d)}</div>${X}</div>`,
    newsletter: (d, b) => `<div class="p-box p-post"><div class="p-view"><span lang="vi">Phố cổ Hà Nội</span></div><div class="p-back"><div class="p-frank">${mark()}<div class="p-tem"><i><img src="${b}icon-192.png" alt=""></i></div></div>${head(d)}${text(d)}<form novalidate><label for="pop-e${uid}">Your email</label><div class="p-row"><input id="pop-e${uid}" name="email" type="email" autocomplete="email" inputmode="email" maxlength="254" required aria-describedby="pop-m${uid}"><button class="p-go" type="submit">${esc(d.button && d.button.label || 'Sign up')}</button></div><input class="p-hp" name="hp_note" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="p-msg" id="pop-m${uid}" role="status"></p></form></div>${X}</div>`,
    announcement: (d, b) => { const p = pics(d, b, 1); return `<div class="p-hang"><i class="p-rope l"></i><i class="p-rope r"></i><div class="p-box p-sign ${p ? 'p-has' : 'p-plain'}"><div class="p-board"></div>${d.tag ? `<span class="p-tag">${esc(d.tag)}</span>` : ''}<div class="p-words">${head(d)}${text(d)}${go(d)}${fine(d)}</div>${p}${X}</div></div>`; }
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
  const inner = dlg => [...dlg.querySelectorAll('.p-words>*,.p-back>*')];
  function enter(dlg, type) {
    if (still()) return;
    const el = dlg.querySelector('.p-body').firstElementChild, a = [dlg.animate({'--bd': [0, 1]}, {duration: 400, fill: 'both'})], o = {fill: 'both', easing: EXPO}, late = type === 'announcement' ? 420 : 320;
    if (type === 'announcement') { const h = Math.round(innerHeight * .9), ks = swing(5, 40);
      a.push(el.animate({translate: [`0 ${-h}px`, '0 0']}, {...o, duration: 900}), el.animate({rotate: ks.map(d => d.toFixed(2) + 'deg')}, {duration: 3000, fill: 'both', delay: 120}));
    } else if (type === 'newsletter') a.push(el.animate({translate: ['60vw 24vh', '0 0'], rotate: ['16deg', '-1.2deg']}, {...o, duration: 1100}));
    else a.push(el.animate({translate: ['0 140px', '0 0'], opacity: [0, 1]}, {...o, duration: 1000}));
    inner(dlg).forEach((n, i) => a.push(n.animate({transform: ['translateY(34px)', 'none'], opacity: [0, 1]}, {...o, duration: 800, delay: late + i * 70})));
    dlg.querySelectorAll('.p-pics img').forEach((im, i) => a.push(im.animate({transform: ['translateY(110px) rotate(5deg)', 'none'], opacity: [0, 1]}, {...o, duration: 1000, delay: late - 120 + i * 100})));
    const s = dlg.querySelector('.p-stamp,.p-tag'); if (s) a.push(s.animate({scale: [1.9, .93, 1.03, 1], opacity: [0, 1, 1, 1]}, {duration: 460, delay: 960, fill: 'both', easing: 'ease-out'}));
    const x = dlg.querySelector('.p-x'); a.push(x.animate({scale: [.3, 1], opacity: [0, 1]}, {duration: 420, delay: 760, fill: 'both', easing: POP}));
    film(a, type === 'announcement' ? 3150 : 1650).then(() => { if (!dlg._closing) a.forEach(x => x.cancel()); });
  }
  // out the way it came: illustrations duck behind the card, the loose pieces lift off, then the card leaves
  function leave(dlg, type) {
    const el = dlg.querySelector('.p-body').firstElementChild, IN = 'cubic-bezier(.6,0,.9,.4)', a = [], o = {fill: 'both', easing: IN};
    [...dlg.querySelectorAll('.p-mv.on')].reverse().forEach((mv, i) => a.push(mv.animate({transform: ['none', tuck(mv.parentNode)]}, {...o, duration: 300, delay: i * 28})));
    const s = dlg.querySelector('.p-stamp,.p-tag'); if (s) a.push(s.animate({scale: [1, 1.5], opacity: [1, 0]}, {...o, duration: 200}));
    a.push(dlg.querySelector('.p-x').animate({scale: [1, .3], opacity: [1, 0]}, {...o, duration: 180}));
    inner(dlg).reverse().forEach((n, i) => a.push(n.animate({transform: ['none', 'translateY(22px)'], opacity: [1, 0]}, {...o, duration: 220, delay: i * 26})));
    dlg.querySelectorAll('.p-pics img').forEach((im, i) => a.push(im.animate({transform: ['none', 'translateY(90px) rotate(5deg)'], opacity: [1, 0]}, {...o, duration: 280, delay: 60 + i * 40})));
    const t = {...o, duration: 380, delay: 300};
    a.push(el.animate(type === 'announcement' ? {translate: ['0 0', `0 ${-innerHeight}px`]} : type === 'newsletter' ? {translate: ['0 0', '-70vw 18vh'], rotate: ['-1.2deg', '-15deg']} : {translate: ['0 0', '0 140px'], opacity: [1, 0]}, t), dlg.animate({'--bd': [1, 0]}, {duration: 320, delay: 380, fill: 'both'}));
    dlg.querySelectorAll('.p-mv.on').forEach(mv => a.push(mv.animate({opacity: [1, 0]}, {duration: 60, delay: 440, fill: 'both'})));
    return film(a, 700);
  }

  async function post(email, hp, ms) {   // the site's own form handler (worker/index.js)
    const r = await fetch('/api/contact', {method: 'POST', headers: {'content-type': 'application/json'}, signal: AbortSignal.timeout(20000), body: JSON.stringify({email, list: true, hp, ms})});
    const d = await r.json().catch(() => ({})); if (!r.ok || !d.ok) throw new Error(d.error || 'failed');
  }

  function open(d, opt = {}) {
    const root = document.documentElement; if (current) current.remove(); else was = root.style.overflow; uid++;
    const type = make[d.type] ? d.type : 'announcement', base = opt.base || '', dlg = document.createElement('dialog');
    dlg.className = 'pop'; dlg.setAttribute('aria-labelledby', 'pop-h' + uid); dlg.innerHTML = `<div class="p-stage"><div class="p-rig">${art(d, type, esc(base))}<div class="p-body">${make[type](d, esc(base))}</div></div></div>`; document.body.append(dlg); current = dlg;
    if (type === 'newsletter') dlg.querySelector('.p-box').style.rotate = '-1.2deg';
    const t0 = performance.now(); root.style.overflow = 'hidden';
    dlg.showModal(); dlg.querySelector('h2').focus({preventScroll: true}); dlg.scrollTop = 0;
    const box = dlg.querySelector('.p-box'), R = type === 'newsletter' ? 8 : 20; sketch(box, R); const ro = new ResizeObserver(() => { sketch(box, R); fitArt(dlg); }); ro.observe(box);
    dlg.querySelectorAll('.p-pics[data-n="1"] img').forEach(trim);
    if (opt.animate !== false) enter(dlg, type); fitArt(dlg); growArt(dlg, opt.animate !== false);
    const close = async (why, then) => { if (dlg._closing) return; dlg._closing = true; ro.disconnect(); if (opt.onClose) opt.onClose(why, d);
      if (!still()) await leave(dlg, type);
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
  global.SitePopup = {open, auto, themes: Object.keys(THEMES).map(id => ({id, name: THEMES[id].name}))};
})(window);
