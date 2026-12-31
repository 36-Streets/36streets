/* Paints a held pop-up (SitePopup.hold in popup/popup.js) onto a canvas, at any size and any moment of its motion.
   It reads the real card: where the browser put each box, line of text and picture, and the styles and motion it has right now. So the
   design stays in popup.css, and this file only has to know the CSS that file uses. It covers no more than that: a new kind of effect
   there (a filter, a new gradient) has to be added here too, or it will be missing from exports.
   Plain canvas drawing works in every browser, also on an iPad, where a page can't be drawn into a picture directly. */
const BOIL = 400 / 3;   // ms a drawn frame stays up, as in popup.css
const px = v => parseFloat(v) || 0, url = v => /url\("?([^")]+)"?\)/.exec(v)?.[1];
const len = (v, of) => v.includes('%') ? px(v) / 100 * of : px(v);
// split a CSS list at the commas outside brackets
const list = v => { const out = []; let d = 0, s = ''; for (const c of v) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) { out.push(s.trim()); s = ''; } else s += c; } if (s.trim()) out.push(s.trim()); return out; };
// 'rgb(0, 0, 0) 1px 2px 3px 4px inset' -> its parts
const shadows = v => v === 'none' ? [] : list(v).map(s => { const c = /(rgba?|color|oklab)\([^)]*\)|#\w+/.exec(s)[0], n = s.replace(c, '').match(/-?[\d.]+px/g).map(px); return { c, x: n[0], y: n[1], b: n[2] || 0, s: n[3] || 0, inset: s.includes('inset') }; });
const clear = c => c === 'transparent' || /,\s*0\)$|\/ 0\)$/.test(c);
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const fine = x => { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return x; };
const fontOf = cs => `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;

/* -> { w, h: the card's size, over(edge, wide): how far the drawings reach past an edge of it ('t' or 'b' within the middle `wide` px, 'l' or 'r' at most), paint(ctx, scale, ms, dots) with the card's corner at 0,0 }; dots = canvas pixels per CSS pixel, when ctx is scaled already */
export async function readCard(win, held) {
  const doc = win.document, root = held.el.querySelector('.p-rig'), css = el => win.getComputedStyle(el), pcs = (el, p) => win.getComputedStyle(el, p);
  held.seek(1e6);   // at rest
  const box = held.el.querySelector('.p-box');

  // every box where it lies without its turns and shifts; those are added back per frame, from the live styles
  const flat = doc.createElement('style'); flat.textContent = '.pop *,.pop *::before,.pop *::after{transform:none!important;translate:none!important;rotate:none!important;scale:none!important}'; doc.head.append(flat);
  const zero = box.getBoundingClientRect(), pictures = new Map(), want = u => { if (u && !pictures.has(u)) pictures.set(u, null); return u; };
  const pseudo = (n, p) => {
    const cs = pcs(n.el, p); if (cs.content === 'none' || cs.content === 'normal' || cs.position !== 'absolute') return null;
    const bw = ['Top', 'Right', 'Bottom', 'Left'].map(s => cs[`border${s}Style`] === 'none' ? 0 : px(cs[`border${s}Width`]));
    return skin({ cs, still: true, x: n.x + px(cs.left), y: n.y + px(cs.top), w: px(cs.width) + bw[1] + bw[3], h: px(cs.height) + bw[0] + bw[2], bw, kids: [], z: +cs.zIndex || 0 }, n);
  };
  // the parts of the look that never change
  function skin(n, of) {
    const cs = n.cs; n.r = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => Math.min(len(cs[`border${k}Radius`], n.w), n.w / 2, n.h / 2));
    n.bg = clear(cs.backgroundColor) ? '' : cs.backgroundColor; n.shadow = shadows(cs.boxShadow); n.blend = cs.mixBlendMode === 'normal' ? '' : cs.mixBlendMode;
    const im = list(cs.backgroundImage), size = list(cs.backgroundSize), pos = list(cs.backgroundPosition), rep = list(cs.backgroundRepeat);
    n.im = im.map((v, i) => ({ u: want(url(v)), size: size[i % size.length], pos: pos[i % pos.length], rep: rep[i % rep.length] })).filter(b => b.u);
    if (n.bg && cs.backgroundBlendMode.includes('hard-light')) n.im = [];   // the wall behind a photo, which covers it
    for (const b of n.im) if (/-0\.webp/.test(b.u) && of?.el.matches('.p-rope')) { b.boil = [0, 1, 2].map(k => want(b.u.replace('-0.', `-${k}.`))); }
    const src = url(cs.borderImageSource); if (src) { const s = cs.borderImageSlice.match(/[\d.]+/g).map(Number); n.edge = { u: want(src), s: [s[0], s[1] ?? s[0], s[2] ?? s[0], s[3] ?? s[1] ?? s[0]], fill: cs.borderImageSlice.includes('fill') }; }
    n.clip = !of && cs.overflowX !== 'visible'; return n;
  }
  function lines(t, cs) {
    const s = t.data, r = doc.createRange(), out = []; let l = null;
    for (let i = 0; i < s.length;) {
      const c = String.fromCodePoint(s.codePointAt(i)); r.setStart(t, i); r.setEnd(t, i + c.length); const q = r.getClientRects()[0]; i += c.length;
      if (!q || (!q.width && !/\p{M}/u.test(c))) continue; if (!l || Math.abs(q.top - l.top) > q.height / 2) { if (/\s/.test(c)) continue; out.push(l = { s: '', top: q.top, x: q.left - zero.left, y: q.top - zero.top, h: q.height, end: 0 }); }
      l.s += c; if (/\S/.test(c)) l.end = q.right - zero.left;
    }
    return out.map(l => ({ ...l, s: cs.textTransform === 'uppercase' ? l.s.trimEnd().toUpperCase() : l.s.trimEnd() }));
  }
  function read(el) {
    const cs = css(el), q = el.getBoundingClientRect(), n = { el, cs, x: q.left - zero.left, y: q.top - zero.top, w: q.width, h: q.height, kids: [], text: [], z: +cs.zIndex || 0 };
    if (el.matches('.p-sr') || cs.display === 'none') return null;
    if (el.tagName === 'svg') { n.svg = el.matches('.p-sk') ? [...el.children].map(g => [...g.children].map(p => { const c = css(p); return { d: new Path2D(p.getAttribute('d')), w: px(c.strokeWidth), c: c.stroke, a: +c.strokeOpacity }; })) : el; n.mask = want(url(cs.maskImage || cs.webkitMaskImage || '')); n.blend = cs.mixBlendMode === 'normal' ? '' : cs.mixBlendMode; return n; }
    if (el.tagName === 'IMG') { n.blend = cs.mixBlendMode === 'normal' ? '' : cs.mixBlendMode; n.fit = cs.objectFit; n.pos = cs.objectPosition; return n; }
    skin(n); if (el.matches('.p-rope') && el.closest('.p-light')) n.hole = true;
    for (const c of el.childNodes) { if (c.nodeType === 3 && c.data.trim()) n.text.push(...lines(c, cs)); else if (c.nodeType === 1) { const k = read(c); if (k) n.kids.push(k); } }
    const b = pseudo(n, '::before'), a = pseudo(n, '::after'); if (b) n.kids.unshift(b); if (a) n.kids.push(a);
    n.boil = el.matches('.p-id'); n.under = n.kids.filter(k => k.z < 0); n.kids = n.kids.filter(k => k.z >= 0).sort((a, b) => a.z - b.z); return n;
  }
  const tree = read(root); flat.remove();
  await Promise.all([...pictures.keys()].map(async u => { const i = new Image(); i.src = u; try { await i.decode(); pictures.set(u, i); } catch { /* left out */ } }));

  let S = 1, T = 0, kept = null, depth = 0; const sizes = new Map(); const spare = [];
  const keep = (n, k, make) => { let m = kept.get(n); if (!m) kept.set(n, m = {}); return m[k] ||= make(); };   // work that is the same in every frame, once per size
  const rr = (x, n, d = 0) => { x.beginPath(); x.roundRect(n.x - d, n.y - d, n.w + 2 * d, n.h + 2 * d, n.r.map(r => r ? Math.max(0, r + d) : 0)); };

  // colour and pictures of one box, on whole pixels so that repeats have no seams
  function ground(n, f) {
    const W = Math.round(n.w * S), H = Math.round(n.h * S), c = canvas(W, H), x = fine(c.getContext('2d')); if (n.bg) { x.fillStyle = n.bg; x.fillRect(0, 0, W, H); }
    for (const b of [...n.im].reverse()) {
      const i = pictures.get(b.boil ? b.boil[f] : b.u); if (!i) continue; const ar = i.naturalWidth / i.naturalHeight; let w, h;
      if (b.size === 'cover' || b.size === 'contain') { w = Math[b.size === 'cover' ? 'max' : 'min'](n.w, n.h * ar); h = w / ar; } else { const [a, e = 'auto'] = b.size.split(' '); w = a === 'auto' ? 0 : len(a, n.w); h = e === 'auto' ? 0 : len(e, n.h); if (!w && !h) w = i.naturalWidth; w ||= h * ar; h ||= w / ar; }
      const [p, q = '50%'] = b.pos.split(' '), x0 = p.includes('%') ? (n.w - w) * px(p) / 100 : px(p), y0 = q.includes('%') ? (n.h - h) * px(q) / 100 : px(q);
      const across = /^(repeat|repeat-x)$/.test(b.rep) || b.rep.startsWith('repeat '), down = /^(repeat|repeat-y)$/.test(b.rep) || b.rep.endsWith(' repeat'), R = Math.round;
      for (let u = across ? x0 - Math.ceil(x0 / w) * w : x0; u < n.w; u += w) { for (let v = down ? y0 - Math.ceil(y0 / h) * h : y0; v < n.h; v += h) { x.drawImage(i, R(u * S), R(v * S), R((u + w) * S) - R(u * S), R((v + h) * S) - R(v * S)); if (!down) break; } if (!across) break; }
    }
    return c;
  }
  function nine(x, n) {
    const i = pictures.get(n.edge.u); if (!i) return; const [st, sr, sb, sl] = n.edge.s, [t, r, b, l] = n.bw, W = i.naturalWidth, H = i.naturalHeight;
    const X = [[0, sl, 0, l], [sl, W - sl - sr, l, n.w - l - r], [W - sr, sr, n.w - r, r]], Y = [[0, st, 0, t], [st, H - st - sb, t, n.h - t - b], [H - sb, sb, n.h - b, b]];
    X.forEach(([sx, sw, dx, dw], a) => Y.forEach(([sy, sh, dy, dh], c) => { if (sw > 0 && sh > 0 && dw > 0 && dh > 0 && (a !== 1 || c !== 1 || n.edge.fill)) x.drawImage(i, sx, sy, sw, sh, n.x + dx, n.y + dy, dw, dh); }));
  }
  // drawn far off to the side, so that only the shadow lands on the card
  const FAR = 2e4;
  function dropped(x, s, shape) { x.save(); x.shadowColor = s.c; x.shadowBlur = s.b * S; x.shadowOffsetX = s.x * S + FAR; x.shadowOffsetY = s.y * S; const m = x.getTransform(); x.setTransform(new DOMMatrix([1, 0, 0, 1, -FAR, 0]).multiply(m)); x.fillStyle = '#000'; shape(); x.fill('evenodd'); x.restore(); }
  function skinOn(x, n) {
    for (const s of n.shadow) if (!s.inset) dropped(x, s, () => rr(x, n, s.s));
    if (n.bg || n.im.length) { const f = n.im.some(b => b.boil) ? Math.floor(T / BOIL) % 3 : 0, c = keep(n, `g${f}`, () => ground(n, f)); x.save(); if (n.r.some(Boolean)) { rr(x, n); x.clip(); } x.drawImage(c, n.x, n.y, n.w, n.h); x.restore(); }
    for (const s of n.shadow) if (s.inset) { x.save(); rr(x, n); x.clip(); dropped(x, s, () => { rr(x, n, -s.s); x.rect(n.x - 60, n.y - 60, n.w + 120, n.h + 120); }); x.restore(); }
    if (n.edge) nine(x, n);
    if (n.hole) { const cx = n.x + 11.5, cy = n.y + win.innerHeight + 11; for (const [r, c] of [[5, 'rgba(107,58,28,.35)'], [4.3, '#6b3a1c'], [3.6, '#17110d']]) { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } }
  }
  function words(x, n) {
    const cs = n.cs, size = px(cs.fontSize); x.font = fontOf(cs); x.textBaseline = 'alphabetic'; x.textAlign = 'left'; if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    const m = x.measureText('x'), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent, sh = keep(n, 'ts', () => shadows(cs.textShadow)), cut = cs.textDecorationLine.includes('line-through') || n.el.closest('s');
    for (const l of n.text) {
      const y = l.y + (l.h - a - d) / 2 + a;
      for (const s of sh) if (s.b) { x.save(); x.shadowColor = s.c; x.shadowBlur = s.b * S; x.shadowOffsetX = s.x * S; x.shadowOffsetY = s.y * S; x.fillStyle = cs.color; x.fillText(l.s, l.x, y); x.restore(); } else { x.fillStyle = s.c; x.fillText(l.s, l.x + s.x, y + s.y); }
      x.fillStyle = cs.color; if (!sh.some(s => s.b)) x.fillText(l.s, l.x, y); if (cut) x.fillRect(l.x, y - size * .3 - 1, l.end - l.x, 2);
    }
  }
  // the round stamps: circles, wavy lines, a word in the middle and words around a circle
  function seal(n) {
    const c = canvas(n.w * S * 1.5, n.h * S * 1.5), x = fine(c.getContext('2d')), [, , vw, vh] = n.svg.getAttribute('viewBox').split(' ').map(Number); x.scale(c.width / vw, c.height / vh);
    const num = (e, k) => +e.getAttribute(k);
    for (const e of n.svg.children) {
      const cs = css(e); if (e.tagName === 'defs') continue; x.fillStyle = cs.fill; x.strokeStyle = cs.stroke; x.lineWidth = px(cs.strokeWidth);
      if (e.tagName === 'circle') { x.beginPath(); x.arc(num(e, 'cx'), num(e, 'cy'), num(e, 'r'), 0, 7); x.stroke(); }
      else if (e.tagName === 'path') x.stroke(new Path2D(e.getAttribute('d')));
      else {
        x.font = fontOf(cs); x.textBaseline = 'alphabetic'; const p = e.querySelector('textPath');
        if (!p) { const m = x.measureText('x'); x.textAlign = 'center'; x.fillText(e.textContent, num(e, 'x'), num(e, 'y') + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2); continue; }
        const [cx, cy, r] = /M([\d.]+),([\d.]+) m-([\d.]+)/.exec(n.svg.querySelector(p.getAttribute('href')).getAttribute('d')).slice(1).map(Number), t = [...p.textContent], w = t.map(k => x.measureText(k).width), gap = (num(p, 'textLength') - w.reduce((a, b) => a + b, 0)) / t.length; let along = 0;
        x.textAlign = 'center'; t.forEach((k, i) => { const a = Math.PI + (along + w[i] / 2) / r; x.save(); x.translate(cx + r * Math.cos(a), cy + r * Math.sin(a)); x.rotate(a + Math.PI / 2); x.fillText(k, 0, 0); x.restore(); along += w[i] + gap; });
      }
    }
    const m = n.mask && pictures.get(n.mask); if (m) { x.resetTransform(); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0, c.width * 1.44, c.width * 1.44 * m.naturalHeight / m.naturalWidth); }
    return c;
  }
  function photo(x, n) {
    const i = n.el, W = i.naturalWidth, H = i.naturalHeight; if (!W || !n.w || !n.h) return;
    if (n.fit === 'fill') return x.drawImage(i, n.x, n.y, n.w, n.h);
    const [p, q] = n.pos.split(' '), k = Math[n.fit === 'cover' ? 'max' : 'min'](n.w / W, n.h / H), w = W * k, h = H * k, l = p.includes('%') ? (n.w - w) * px(p) / 100 : px(p), t = q.includes('%') ? (n.h - h) * px(q) / 100 : px(q);
    if (n.fit === 'cover') x.drawImage(i, -l / k, -t / k, n.w / k, n.h / k, n.x, n.y, n.w, n.h); else x.drawImage(i, n.x + l, n.y + t, w, h);
  }

  function turn(x, n) {
    const { translate: t, rotate: r, scale: s, transform: m } = n.cs; if (t === 'none' && r === 'none' && s === 'none' && m === 'none') return;
    const [ox, oy] = n.cs.transformOrigin.split(' ').map(px), cx = n.x + ox, cy = n.y + oy;
    if (t !== 'none') { const [a, b = '0'] = t.split(' '); x.translate(len(a, n.w), len(b, n.h)); }
    x.translate(cx, cy); if (r !== 'none') x.rotate(px(r) * Math.PI / 180); if (s !== 'none') { const [a, b = a] = s.split(' '); x.scale(+a, +b); } if (m !== 'none') x.transform(...m.match(/-?[\d.e-]+/g).slice(-6).map(Number)); x.translate(-cx, -cy);
  }
  function draw(x, n) {
    let a = +n.cs.opacity; if (n.film) a = 1; if (a <= 0 || n.cs.visibility === 'hidden') return;
    x.save(); if (!n.still) turn(x, n);
    const group = a < 1 && (n.kids.length || n.under?.length || n.text?.length > 1); let y = x, c;
    if (group) { c = spare[depth] ||= canvas(1, 1); if (c.width !== x.canvas.width || c.height !== x.canvas.height) { c.width = x.canvas.width; c.height = x.canvas.height; } y = fine(c.getContext('2d')); y.reset?.(); y.resetTransform(); y.clearRect(0, 0, c.width, c.height); y.setTransform(x.getTransform()); fine(y); depth++; }
    else x.globalAlpha = a;
    if (n.blend) y.globalCompositeOperation = n.blend;
    if (n.svg) {
      if (Array.isArray(n.svg)) { y.lineCap = y.lineJoin = 'round'; y.translate(n.x, n.y); for (const p of n.svg[Math.floor(T / BOIL) % 3]) { y.globalAlpha = a * p.a; y.strokeStyle = p.c; y.lineWidth = p.w; y.stroke(p.d); } }
      else y.drawImage(keep(n, 'seal', () => seal(n)), n.x, n.y, n.w, n.h);
    } else if (n.fit) photo(y, n);
    else {
      skinOn(y, n); if (n.clip) { rr(y, n); y.clip(); }
      for (const k of n.under || []) draw(y, k);
      if (n.text?.length) words(y, n);
      if (n.boil) { const k = n.kids[Math.floor(T / BOIL) % n.kids.length]; k.film = true; draw(y, k); } else for (const k of n.kids) draw(y, k);
    }
    if (group) { depth--; y.resetTransform(); x.resetTransform(); x.globalAlpha = a; x.drawImage(c, 0, 0); }
    x.restore();
  }
  // where the drawings really are: painted once, small, and read back
  const M = 260, PW = Math.ceil(zero.width + 2 * M), PH = Math.ceil(zero.height + 2 * M), probe = canvas(PW / 2, PH / 2), px2 = probe.getContext('2d', { willReadFrequently: true }), reach = { t: new Float32Array(probe.width), b: new Float32Array(probe.width), l: 0, r: 0 };
  S = .5; kept = new Map(); T = 0; px2.scale(.5, .5); px2.translate(M, M); for (const n of tree.kids) if (n.el.matches('.p-art')) draw(px2, n);
  const tag = held.el.querySelector('.p-tag') && 25, a = px2.getImageData(0, 0, probe.width, probe.height).data;
  for (let x = 0; x < probe.width; x++) for (let y = 0; y < probe.height; y++) if (a[(y * probe.width + x) * 4 + 3] > 60) { const X = x * 2 - M, Y = y * 2 - M; reach.t[x] = Math.max(reach.t[x], -Y); reach.b[x] = Math.max(reach.b[x], Y - zero.height); reach.l = Math.max(reach.l, -X); reach.r = Math.max(reach.r, X - zero.width); }
  const over = (e, wide) => { if (e === 'l' || e === 'r') return reach[e]; const mid = probe.width / 2, half = wide / 4; return Math.max(e === 't' ? tag || 0 : 0, ...reach[e].subarray(Math.max(0, Math.floor(mid - half)), Math.ceil(mid + half) + 1)); };
  return { w: zero.width, h: zero.height, over,
    paint(x, scale, ms, dots = scale) { S = dots; kept = sizes.get(S) || sizes.set(S, new Map()).get(S); T = ms; x.save(); fine(x); x.scale(scale, scale); draw(x, tree); x.restore(); } };
}
