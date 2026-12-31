/* Export for website pop-ups: the open pop-up as a picture (PNG) or a video (MP4) for Instagram, stories and screens.
   A pop-up floats over the website, so here it gets a wall of its own: one of the brand's themes, matched to its illustrations and
   its colour, with the logo above and the web address below. What only works on a website stays off: the close button, the email box
   and, unless asked for, the buttons. popup-paint.js paints the card; this file sets the scene, keeps the time and makes the files. */
import { esc, pick } from './controls.js';
import { readCard } from './popup-paint.js';

const FPS = 30, LENGTHS = [[6, '6 sec'], [10, '10 sec'], [15, '15 sec']], CODEC = 'avc1.640028';
const ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 4;
const rest = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); });   // lets the page breathe; timers crawl in a tab in the background
const setup = (w, h) => ({ codec: CODEC, width: w, height: h, bitrate: 12e6, framerate: FPS, avc: { format: 'avc' } });

/* now() -> { data, title, id, art, face, need } of the open pop-up */
export function exporter({ B, BASE, ICONS, toast, box, stage, files, now }) {
  const C = B.popups, { FMTS } = files, ic = n => `<span class="ic">${ICONS[n]}</span>`, still = matchMedia('(prefers-reduced-motion: reduce)');
  const X = { fm: ['story', 'ig'], kind: 'png', sec: 10, th: null, logo: true, site: true, buttons: false, id: '', busy: '', done: 0, stop: false, ready: null, video: false };
  const picks = () => FMTS.filter(f => X.fm.includes(f.id) && !(X.kind === 'mp4' && f.id === 'print'));
  const matched = () => { const p = now(), l = C.walls?.[p.art] || C.walls?.none || [0]; return l.find(i => B.themes[i].g.toLowerCase() !== p.face.toLowerCase() && !(p.paper && B.themes[i].light)) ?? l[0]; };
  const theme = () => X.th ?? matched();
  globalThis.VideoEncoder?.isConfigSupported(setup(1080, 1920)).then(r => { X.video = !!r.supported; if (on) draw(); }).catch(() => {});

  /* ---------- the panel ---------- */
  function draw() {
    const p = now(); if (!p) return; const t = theme(), sw = (k, name, v) => `<label class="tog"><span>${name}</span><input type="checkbox" role="switch" data-x="${k}"${v ? ' checked' : ''}><i></i></label>`, n = picks().length;
    const at = document.activeElement?.closest?.('#pxm') && [...box.querySelectorAll('button,input')].indexOf(document.activeElement);
    box.innerHTML = `<h2>Export</h2><p class="exn">${esc(p.title)}</p>
      <fieldset class="exm"${X.busy ? ' disabled' : ''}><p class="lab">Formats</p><div class="exf">${FMTS.map(f => `<label class="exr"${X.kind === 'mp4' && f.id === 'print' ? ' hidden' : ''}><input type="checkbox" value="${f.id}"${X.fm.includes(f.id) ? ' checked' : ''}><span>${esc(f.name)}</span><small>${f.w} × ${f.h}</small></label>`).join('')}</div>
      <p class="lab">File</p>${pick('File', X.kind, [['png', 'PNG'], ['mp4', 'MP4 video']], 'data-x="kind"')}
      ${X.kind === 'mp4' ? `<p class="lab">Length</p>${pick('Length', X.sec, LENGTHS, 'data-x="sec"')}` : ''}
      <p class="lab">Background</p><div class="themes" role="group" aria-label="Background">${B.themes.map((h, i) => `<button type="button" data-x="th" data-v="${i}" aria-pressed="${i === t}" aria-label="${esc(h.n)}" title="${esc(h.n)}" style="background:${h.g}"><i style="--c2:${h.ci};background:${h.ci}"></i></button>`).join('')}</div>
      <p class="hint">${esc(B.themes[t].n)}${X.th == null ? ', matched to this pop-up' : '. <button type="button" class="pxl" data-x="match">Match it to the pop-up</button>'}</p>
      <div class="pxs">${sw('logo', 'Logo', X.logo)}${C.site ? sw('site', 'Web address', X.site) : ''}${sw('buttons', 'Buttons', X.buttons)}</div>
      <p class="hint">People can’t tap a button in a post, so buttons are off.</p></fieldset>
      <div class="pxgo">${X.busy ? `<div class="pxb"><div class="pxbar" role="progressbar" aria-label="${esc(X.busy)}" aria-valuemin="0" aria-valuemax="100"><i></i></div><span>${esc(X.busy)}</span><button type="button" class="pgh" data-x="stop">Cancel</button></div>`
        : `<button type="button" class="exgo" data-x="go"${!n || p.need.length || (X.kind === 'mp4' && !X.video) ? ' disabled' : ''}>${ic('download')}${n > 1 ? `Download ${n} files` : 'Download'}</button>`}
      ${X.ready ? `<button type="button" class="pgh" data-x="share">Share or save to Photos</button>` : ''}
      ${p.need.length ? `<p class="perr">${esc(p.need.join(' '))}</p>` : X.kind === 'mp4' && !X.video ? '<p class="perr">This browser can’t make videos. Use Chrome, Edge or Safari on a recent computer, phone or tablet.</p>' : ''}</div>`;
    if (at > -1) box.querySelectorAll('button,input')[at]?.focus({ preventScroll: true }); bar();
  }
  const bar = () => { const b = box.querySelector('.pxbar'); if (b) { b.setAttribute('aria-valuenow', Math.round(X.done * 100)); b.firstElementChild.style.width = `${X.done * 100}%`; } };

  /* ---------- the cards: the pop-up laid out for a phone and for a computer, each in a hidden page of its own ---------- */
  const rooms = {}, room = wide => rooms[wide] ||= new Promise((ok, no) => {
    const f = document.createElement('iframe'); f.className = 'pxroom'; f.width = wide ? 1280 : 390; f.height = 800; f.tabIndex = -1; f.inert = true; f.setAttribute('aria-hidden', 'true');
    f.onload = () => f.contentWindow.SitePopup?.hold ? ok(f.contentWindow) : no(new Error('preview')); f.onerror = no; f.src = new URL(C.preview, document.baseURI).href; document.body.append(f);
  });
  const cards = {};   // wide -> { key, held, card }
  async function card(wide) {
    const p = now(), key = JSON.stringify([p.data, X.buttons]), old = cards[wide]; if (old?.key === key) return old.made;
    const made = (async () => { const last = old && await old.made.catch(() => {}), w = await room(wide); last?.held.remove(); const held = await w.SitePopup.hold(structuredClone(p.data), { base: '../', buttons: X.buttons, join: C.site ? `Join at ${C.site}` : '' }); return { held, ...await readCard(w, held) }; })();
    cards[wide] = { key, made }; made.catch(() => { if (cards[wide]?.made === made) delete cards[wide]; }); return made;
  }

  /* ---------- the wall, the logo and the address ---------- */
  const pics = new Map(), pic = u => { if (!pics.has(u)) pics.set(u, (async () => { const i = new Image(); i.src = u; await i.decode(); return i; })()); return pics.get(u); };
  const films = new Map();
  // the brand's logo as pictures, one per frame: { n, fps, at(f) -> [mark, word] }. Only its last frame until all of them are asked for
  function film(t, all) {
    const f = films.get(t) || {}; films.set(t, f); if (!window.lottie || !B.logo) return Promise.resolve(null);
    const parts = B.logo.lockup ? [B.logo.lockup.mark, B.logo.lockup.word] : [B.logo.crop];
    const shoot = (a, host, k) => { a.goToAndStop(k, true); return Promise.all(parts.map(async ([x, y, w, h]) => {
      const s = host.querySelector('svg').cloneNode(true); s.removeAttribute('style'); s.setAttribute('viewBox', `${x} ${y} ${w} ${h}`); s.setAttribute('width', w / 2); s.setAttribute('height', h / 2);
      const i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(s))}`; await i.decode();
      const c = Object.assign(document.createElement('canvas'), { width: w / 2, height: h / 2 }); c.getContext('2d').drawImage(i, 0, 0, w / 2, h / 2); return c;   // drawn once: an SVG picture is slow to draw again and again
    })); };
    const run = async () => {
      const host = document.createElement('div'); host.className = 'pxroom'; document.body.append(host);
      const a = lottie.loadAnimation({ container: host, renderer: 'svg', loop: false, autoplay: false, animationData: files.logoData(t) }); if (!a.isLoaded) await new Promise(ok => a.addEventListener('DOMLoaded', ok));
      f.n = Math.floor(a.totalFrames); f.fps = a.frameRate; f.list ||= []; f.end ||= await shoot(a, host, f.n - 1);
      if (all) for (let k = 0; k < f.n; k++) f.list[k] ||= await shoot(a, host, k);
      a.destroy(); host.remove(); return f;
    };
    return all ? f.all ||= run() : f.one ||= f.all || run();
  }
  const walls = new Map();
  async function wall(w, h, t) {   // colour and plaster, the same in every frame
    const key = `${w}x${h}:${t}`; if (walls.has(key)) return walls.get(key); const th = B.themes[t], c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d');
    x.fillStyle = th.g; x.fillRect(0, 0, w, h); const i = await pic(BASE + B.textures.plaster).catch(() => null);
    if (i) { x.globalCompositeOperation = 'hard-light'; x.globalAlpha = B.surfaces.plaster[th.light ? 1 : th.dark ? 2 : 0]; const s = Math.round(Math.min(w, h) * .8); for (let a = 0; a < w; a += s) for (let b = 0; b < h; b += s) x.drawImage(i, a, b, s, s); }
    if (walls.size > 12) walls.clear(); walls.set(key, c); return c;
  }

  /* One format, ready to paint: paint(ctx, ms, end) at any moment, `end` being when the pop-up starts to leave.
     k = how much smaller than the real file the canvas is. */
  async function scene(f, k, moving) {
    const t = theme(), th = B.themes[t], c = await card(f.w > f.h), W = f.w, H = f.h, m = Math.min(W, H), [st, sr, sb, sl] = f.safe, [bg, la, lb, lo] = await Promise.all([wall(Math.round(W * k), Math.round(H * k), t), pic(BASE + B.textures.leafA).catch(() => null), pic(BASE + B.textures.leafB).catch(() => null), X.logo ? film(t, moving).catch(() => null) : null]);
    const has = X.site && C.site, lw = Math.min(W * .37, H * .27), em = B.logo?.lockup ? lw / (2.9 * B.logo.lockup.mark[2] / B.logo.lockup.mark[3] + .5 + 1.2 * B.logo.lockup.word[2] / B.logo.lockup.word[3]) : lw / 4, fs = m * .034, gap = m * .035;
    const y0 = H * st / 100, y1 = H * (1 - sb / 100), top = y0 + (lo ? em * 2.9 + gap : 0), bottom = y1 - (has ? fs * 1.2 + gap : 0), room = bottom - top;
    // the card as large as it goes: its drawings may stand beside the logo and the address, but not under them. How wide those are next to the card depends on its size, so close in on it
    let z = 1, u = 0, d = 0; for (let i = 0; i < 6; i++) { u = lo ? c.over('t', (lw + gap) / z) : c.over('t', c.w); d = has ? c.over('b', (fs * 11 + gap) / z) : c.over('b', c.w); z = Math.min(room / (c.h + u + d), W * .88 / c.w, W * (1 - (sl + sr) / 400) / (c.w + 2 * Math.max(c.over('l'), c.over('r')))); }
    const x0 = (W - c.w * z) / 2, cy = top + (room - (c.h + u + d) * z) / 2 + u * z;
    // logo, card and address stay together when there is room to spare
    const slack = Math.min((room - (c.h + u + d) * z) / 2, H * .5), pull = Math.max(0, slack - gap * .6), dc = c.held.type === 'announcement' ? 0 : pull;
    return (x, ms, end = 1e9) => {
      const fade = 1 - Math.min(1, Math.max(0, (ms - end) / 450));
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.imageSmoothingQuality = 'high'; x.drawImage(bg, 0, 0); x.scale(k, k);
      const sway = (i, w, l, tp, s, flip) => { if (!i) return; x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = B.surfaces.shadowAlpha[0] * .7; x.translate(l, tp); if (flip) x.scale(-1, -1); x.rotate(Math.sin(ms / 1000 * Math.PI * 2 / 10 + s) * .02); x.drawImage(i, -w * .06, -w * .06, w, w * i.naturalHeight / i.naturalWidth); x.restore(); };
      sway(la, m * 1.05, 0, 0, 0); sway(lb, m * 1.05, W, H, 2, true);
      if (lo) {
        const im = moving && ms < 1e6 ? lo.list?.[Math.min(lo.n - 1, Math.max(0, Math.floor((ms - 200) / 1000 * lo.fps)))] || lo.end : lo.end, mh = em * 2.9, wh = em * 1.2; let lx = (W - lw) / 2; const ly = y0 + dc * .9;
        x.save(); x.globalAlpha = fade; if (im[1]) { const a = mh * im[0].width / im[0].height; x.drawImage(im[0], lx, ly, a, mh); lx += a + em * .5; x.drawImage(im[1], lx, ly + (mh - wh) / 2, wh * im[1].width / im[1].height, wh); } else x.drawImage(im[0], (W - mh * im[0].width / im[0].height) / 2, ly, mh * im[0].width / im[0].height, mh); x.restore();
      }
      if (has) { const a = ease((ms - 1500) / 900); x.save(); x.globalAlpha = Math.min(a, fade); x.fillStyle = th.tk; x.font = `600 ${fs}px ${B.fonts.body}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(C.site, W / 2, y1 - fs * .25 - dc * .9 + (1 - a) * fs); x.restore(); }
      c.held.seek(ms, end); x.save(); x.translate(x0, cy); c.paint(x, z, ms, z * k); x.restore();
    };
  }

  /* ---------- the preview: every chosen format, moving when the file will move ---------- */
  let on = false, turn = 0, raf = 0, t0 = 0;
  async function show() {
    const me = ++turn; cancelAnimationFrame(raf); if (!on || X.busy) return; const p = now(), l = picks(), mp4 = X.kind === 'mp4';
    if (stage.dataset.l !== l.map(f => f.id).join()) { stage.dataset.l = l.map(f => f.id).join(); stage.innerHTML = `<h2>Preview</h2><div class="pxl0">${l.map(f => `<figure><canvas style="aspect-ratio:${f.w}/${f.h}" role="img" aria-label="${esc(`${p.title}, ${f.name}`)}"></canvas><figcaption>${esc(f.name)}</figcaption></figure>`).join('') || '<p class="hint">Choose a format on the left.</p>'}</div>`; }
    const cs = [...stage.querySelectorAll('canvas')]; stage.classList.add('wait');
    try {
      const made = []; for (const [i, f] of l.entries()) { const c = cs[i], k = Math.min(1, Math.max(320, c.clientWidth * Math.min(2, devicePixelRatio)) / f.w); made.push([c, f, k, await scene(f, k, mp4)]); if (me !== turn) return; }
      const all = (ms, end) => { for (const [c, f, k, paint] of made) { if (c.width !== Math.round(f.w * k) || c.height !== Math.round(f.h * k)) { c.width = Math.round(f.w * k); c.height = Math.round(f.h * k); } paint(c.getContext('2d'), ms, end); } };
      stage.classList.remove('wait'); if (!mp4 || (still.matches && !X.again)) return all(1e6);
      X.again = false; t0 = performance.now(); let last = -1; const loop = X.sec * 1000, end = leaves();
      const tick = n => { if (me !== turn) return; const k = Math.floor((n - t0) / 1000 * FPS); if (k !== last) { last = k; all((k * 1000 / FPS) % loop, end); } if (still.matches && n - t0 > loop) return all(1e6); raf = requestAnimationFrame(tick); };
      if (me === turn) raf = requestAnimationFrame(tick);
    } catch (e) { console.error(e); if (me === turn) { stage.classList.remove('wait'); toast('The preview could not be drawn. Reload the page and try again.'); } }
  }
  const leaves = () => X.sec * 1000 - 800;   // it leaves in 0.7 s, so the last frames are the bare wall it began with and the video loops

  /* ---------- the files ---------- */
  async function movie(f, step) {
    const { Muxer, ArrayBufferTarget } = await import('./mp4-muxer.js'), paint = await scene(f, 1, true), c = Object.assign(document.createElement('canvas'), { width: f.w, height: f.h }), x = c.getContext('2d', { alpha: false }), n = X.sec * FPS, end = leaves();
    const mux = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: f.w, height: f.h, frameRate: FPS }, fastStart: 'in-memory' }); let bad = null;
    const enc = new VideoEncoder({ output: (chunk, meta) => mux.addVideoChunk(chunk, meta), error: e => { bad = e; } }); enc.configure(setup(f.w, f.h));
    try {
      for (let i = 0; i < n; i++) {
        if (X.stop) return null; if (bad) throw bad; paint(x, i * 1000 / FPS, end);
        const v = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(v, { keyFrame: i % (FPS * 2) === 0 }); v.close(); step((i + 1) / n);
        do await rest(); while (enc.encodeQueueSize > 4 && !bad);
      }
      await enc.flush(); if (bad) throw bad; mux.finalize(); return new Blob([mux.target.buffer], { type: 'video/mp4' });
    } finally { if (enc.state !== 'closed') enc.close(); }
  }
  async function photo(f) { const paint = await scene(f, 1, false), c = Object.assign(document.createElement('canvas'), { width: f.w, height: f.h }); paint(c.getContext('2d'), 1e6); return new Promise(ok => c.toBlob(ok, 'image/png')); }
  async function go() {
    const l = picks(), p = now(), mp4 = X.kind === 'mp4', out = []; if (!l.length || X.busy) return;
    Object.assign(X, { busy: mp4 ? 'Making the video…' : 'Making the picture…', done: 0, stop: false, ready: null }); turn++; cancelAnimationFrame(raf); draw();
    try {
      for (const [i, f] of l.entries()) { const b = mp4 ? await movie(f, d => { X.done = (i + d) / l.length; bar(); }) : await photo(f); if (X.stop) break; if (!b) throw new Error('empty'); out.push([b, files.name(`${p.title} - ${f.name}.${X.kind}`)]); X.done = (i + 1) / l.length; bar(); }
    } catch (e) { console.error(e); X.stop = true; toast(mp4 ? 'The video could not be made in this browser. Try Chrome on a computer, or export a PNG.' : 'The picture could not be made. Reload the page and try again.'); }
    X.busy = '';
    if (!X.stop) {
      // on a phone or tablet the share sheet is the way into Photos and Instagram; it only opens from a tap of its own
      const fl = out.map(([b, n]) => new File([b], n, { type: b.type })); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: fl })) { X.ready = fl; toast(mp4 ? 'Your video is ready to share.' : 'Ready to share.'); }
      else { const one = out.length === 1, r = one ? out[0] : [await files.zip(out), files.name(`${p.title} - ${mp4 ? 'MP4' : 'PNG'}.zip`)]; if (await files.give(...r)) toast(one ? `Exported ${r[1]}.` : `Exported ${out.length} ${mp4 ? 'videos' : 'PNGs'} in one zip.`); }
    }
    draw(); show();
  }

  const change = o => { Object.assign(X, o, { ready: null }); draw(); show(); };
  box.addEventListener('change', e => { const t = e.target; if (t.dataset.x) change({ [t.dataset.x]: t.checked }); else if (t.value) change({ fm: [...box.querySelectorAll('.exf input:checked')].map(i => i.value) }); });
  box.addEventListener('click', e => {
    const b = e.target.closest('button[data-x]'); if (!b) return; const { x, v } = b.dataset;
    if (x === 'go') go(); else if (x === 'stop') X.stop = true; else if (x === 'share') navigator.share({ files: X.ready }).catch(e => { if (e.name !== 'AbortError') toast('This device would not open its share sheet. Try the other format.'); });
    else if (x === 'match') change({ th: null }); else change({ [x]: x === 'kind' ? v : +v });
  });
  return {
    open(yes) { const p = now(), key = yes && p ? JSON.stringify(p) : ''; if (key === X.key) return; X.key = key; on = !!key; if (!on) { turn++; cancelAnimationFrame(raf); X.stop = true; return; } if (p.id !== X.id) Object.assign(X, { id: p.id, th: null }); X.ready = null; draw(); show(); },
    replay() { X.again = true; show(); },
  };
}
