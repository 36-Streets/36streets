/* Studio's Pop-ups page: make a homepage pop-up from a fixed design, preview it at computer and phone size, and choose its days.
   Loaded by index.html when the brand pack has `popups` (its server address, field list and preview page). Everything here is
   saved on the website's server, not in this browser, so it needs a sign-in. */
export async function start({ B, BASE, ITEMS, ICONS, toast, shrinkImage, onTab }) {
  const C = B.popups, $ = id => document.getElementById(id), box = $('ppBox'), stage = $('ppStage');
  const { TYPES, PLACES, missing } = await import(new URL(C.fields, document.baseURI));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = n => `<span class="ic">${ICONS[n]}</span>`;
  const P = { state: 'loading', list: [], today: '', who: '', cur: null, saved: null, busy: false, err: '' };

  /* ---------- server ---------- */
  class Problem extends Error { constructor(code) { super(code); this.code = code; } }
  async function call(path, o = {}) {
    let r;
    // an expired sign-in answers with a redirect to the sign-in page, which a background request can't follow
    try { r = await fetch(`${C.api}/${path}`, { redirect: 'manual', ...o }); } catch { throw new Problem('offline'); }
    if (r.type === 'opaqueredirect') throw new Problem('signed_out');
    const d = await r.json().catch(() => null);
    if (!r.ok || !d) throw new Problem(d?.error || (r.status === 401 || r.status === 403 ? 'signed_out' : 'unavailable'));
    return d;
  }
  const SAY = {
    offline: 'No connection. Nothing was saved, so try again in a moment.', signed_out: 'Your sign-in ran out.',
    unavailable: 'The website could not save that. Try again in a moment.', changed: 'Someone else changed this pop-up. Go back and open it again to see their version.',
    gone: 'Someone else deleted this pop-up.', dates: 'The last day has to be on or after the first day.', incomplete: 'Something still has to be filled in.',
    full: 'There is no room for more. Delete some old pop-ups first.', too_big: 'That picture is too large.', not_a_picture: 'That file is not a picture the website can use.',
  };
  const say = e => SAY[e.code] || SAY.unavailable;
  async function load() {
    try { const d = await call('popups'); Object.assign(P, { state: 'ready', list: d.popups, today: d.today, who: d.who }); }
    catch (e) { P.state = { signed_out: 'out', not_set_up: 'setup' }[e.code] || 'error'; }
    draw();
  }
  const signIn = () => { location.href = `${C.api}/login?to=${encodeURIComponent(location.pathname)}`; };

  /* ---------- days: plain 'YYYY-MM-DD' strings, in the shop's own time zone ---------- */
  const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const nice = (d, o = { month: 'short', day: 'numeric' }) => new Date(d).toLocaleDateString('en-US', { timeZone: 'UTC', ...(Math.abs(gap(P.today, d)) > 300 ? { year: 'numeric' } : {}), ...o });
  const span = p => !p.start ? 'No dates yet' : p.start === p.end ? nice(p.start) : p.end ? `${nice(p.start)} to ${nice(p.end)}` : `From ${nice(p.start)}, no end date`;
  const over = p => !!p.end && p.end < P.today;
  // same rule as the server: when two overlap, the later start wins, then the one switched on last
  const winner = day => P.list.filter(p => p.on && p.start <= day && (!p.end || p.end >= day)).sort((a, b) => b.start.localeCompare(a.start) || b.onAt - a.onAt)[0];
  const status = p => !p.on ? 'draft' : over(p) ? 'ended' : p.start > P.today ? 'scheduled' : winner(P.today)?.id === p.id ? 'live' : 'waiting';
  const LABEL = { live: 'On the site now', waiting: 'Behind another pop-up', scheduled: 'Scheduled', draft: 'Draft', ended: 'Ended' };
  const title = p => p.name || p.data.heading || `Untitled ${TYPES[p.type].name.toLowerCase()}`;
  const clash = p => P.list.filter(q => q.id !== p.id && q.on && !over(q) && p.start && q.start <= (p.end || '9999') && (q.end || '9999') >= p.start);

  /* ---------- the panel ---------- */
  function draw() {
    if (P.state !== 'ready') {
      const T = {
        loading: ['', 'Loading…', ''],
        out: ['Sign in to manage pop-ups', 'Pop-ups go straight to the website, so only the shop can change them. You get a code by email, no password needed.', '<button type="button" class="pgo" data-a="signin">Sign in</button>'],
        setup: ['Sign-in is not set up yet', 'The website needs its Studio sign-in before pop-ups can be saved here.', ''],
        error: ['The website did not answer', 'Pop-ups are saved on the website, and it could not be reached.', '<button type="button" class="pgo" data-a="retry">Try again</button>'],
      }[P.state];
      box.innerHTML = `<h2>Pop-ups</h2><div class="pmsg">${T[0] ? `<h3>${T[0]}</h3>` : ''}<p>${T[1]}</p>${T[2]}</div>`; stage.innerHTML = ''; return;
    }
    P.cur ? drawEdit() : drawList();
    drawStage();
  }

  function drawList() {
    const groups = [['Now', ['live', 'waiting']], ['Coming up', ['scheduled']], ['Drafts', ['draft']], ['Ended', ['ended']]];
    const card = p => { const s = status(p); return `<button type="button" class="pcard" data-a="open" data-id="${p.id}"><b>${esc(title(p))}</b><span class="pst ${s}">${LABEL[s]}</span><small>${esc(TYPES[p.type].name)} · ${esc(s === 'draft' && !p.start ? 'No dates yet' : span(p))}</small></button>`; };
    box.innerHTML = `<h2>Pop-ups</h2>
      <h3 class="first">New pop-up</h3><div class="pnew">${Object.entries(TYPES).map(([k, t]) => `<button type="button" data-a="new" data-t="${k}"><b>${esc(t.name)}</b><small>${esc(t.about)}</small></button>`).join('')}</div>
      ${groups.map(([n, st]) => { const l = P.list.filter(p => st.includes(status(p))).sort((a, b) => (st[0] === 'ended' ? -1 : 1) * (a.start || '9').localeCompare(b.start || '9')); return l.length ? `<h3>${n}</h3><div class="plist">${l.map(card).join('')}</div>` : ''; }).join('')}
      ${P.who && P.who !== 'preview' ? `<p class="pwho">Signed in as ${esc(P.who)}</p>` : ''}`;
  }

  const count = (v, max) => `<i class="pct">${[...(v || '')].length}/${max}</i>`;
  function fieldHtml(f, d) {
    const v = d[f.k], id = `pf-${f.k}`, opt = f.need ? '' : ' <em>optional</em>';
    if (f.kind === 'color') return `<div class="fl"><span id="${id}">${esc(f.label)}</span><div class="pcol" role="group" aria-labelledby="${id}">${f.options.map(([k, n, h]) => `<button type="button" data-a="color" data-f="${f.k}" data-v="${k}" aria-pressed="${v === k}"><i style="background:${h}"></i>${esc(n)}</button>`).join('')}</div></div>`;
    if (f.kind === 'choice') return `<label class="fl"><span>${esc(f.label)}</span><select class="fi" data-f="${f.k}">${f.options.map(([k, n]) => `<option value="${k}"${(v ?? f.def ?? TYPES[P.cur.type].start[f.k]) === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    if (f.kind === 'button') {
      const b = v || {}, own = b.web || (b.link && !PLACES.some(p => p[0] === b.link));
      return `<label class="fl"><span>Button words${opt}${count(b.label, f.max)}</span><input class="fi" data-f="${f.k}" data-s="label" maxlength="${f.max}" value="${esc(b.label)}"></label>
        ${f.nolink ? '' : `<label class="fl"><span>Button goes to</span><select class="fi" data-f="${f.k}" data-s="place"><option value="">Choose…</option>${PLACES.map(([k, n]) => `<option value="${k}"${!own && b.link === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}<option value="web"${own ? ' selected' : ''}>A web address</option></select></label>
        ${own ? `<label class="fl"><span>Web address</span><input class="fi" type="url" data-f="${f.k}" data-s="link" value="${esc(b.link)}" placeholder="https://"></label>` : ''}`}`;
    }
    if (f.kind === 'offer') {
      const o = v || {};
      return `<fieldset class="pset"><legend>${esc(f.label)}${opt}</legend>${f.parts.map(([k, n, max, eg]) => `<label class="fl"><span>${esc(n)}${count(o[k], max)}</span><input class="fi" data-f="${f.k}" data-s="${k}" maxlength="${max}" value="${esc(o[k])}" placeholder="${esc(eg)}"></label>`).join('')}
        <label class="fl"><span>Shown as</span><select class="fi" data-f="${f.k}" data-s="style">${f.options.map(([k, n]) => `<option value="${k}"${o.style === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></fieldset>`;
    }
    if (f.kind === 'photo') {
      const [x, y] = v?.focus || [50, 50];
      return `<div class="fl"><span>${esc(f.label)}${opt}</span>
          ${v ? `<button type="button" class="pfocus" data-a="focus" data-f="${f.k}" aria-label="Part of the photo to keep in view. Tap it, or use the arrow keys."><img src="${esc(v.src)}" alt="" draggable="false"><i style="left:${x}%;top:${y}%"></i></button>
          <p class="hint">Tap the part that should always stay in view.</p>
          <input class="fi" data-f="${f.k}" data-s="alt" maxlength="120" value="${esc(v.alt)}" aria-label="What the photo shows" placeholder="What the photo shows">` : f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ''}
          <div class="prow"><button type="button" class="add" data-a="upload" data-f="${f.k}">${ic('plus')}${v ? 'Upload another' : 'Upload a photo'}</button>${v ? `<button type="button" class="add" data-a="nophoto" data-f="${f.k}">Remove</button>` : ''}</div>
          ${C.photos?.length ? `<details${P.more ? ' open' : ''}><summary>Use a shop photo</summary><div class="pgrid wide">${C.photos.map(([s, n]) => `<button type="button" data-a="photo" data-f="${f.k}" data-v="${esc(s)}" data-n="${esc(n)}" aria-label="${esc(n)}" title="${esc(n)}" aria-pressed="${v?.src === s}"><img src="${esc(s)}" alt="" loading="lazy"></button>`).join('')}</div></details>` : ''}</div>`;
    }
    if (f.kind === 'pictures') {
      const pics = ITEMS.filter(i => i.img).map(i => [new URL(`${BASE}${i.img}.webp`, document.baseURI).pathname, i.en]), l = v || [], full = l.length >= f.max;
      return `<div class="fl"><span>${esc(f.label)}${opt}${f.max > 1 ? `<i class="pct">${l.length}/${f.max}</i>` : ''}</span>
          ${l.map((p, i) => `<div class="ppic"><img src="${esc(p.src)}" alt=""><div><input class="fi" data-f="${f.k}" data-i="${i}" maxlength="120" value="${esc(p.alt)}" aria-label="What picture ${i + 1} shows" placeholder="What it shows"><span class="prow">${f.max > 1 && i ? `<button type="button" data-a="first" data-f="${f.k}" data-i="${i}">Make it the main one</button>` : ''}<button type="button" data-a="nopic" data-f="${f.k}" data-i="${i}">Remove</button></span></div></div>`).join('')}
          <button type="button" class="add" data-a="upload" data-f="${f.k}"${full && f.max > 1 ? ' disabled' : ''}>${ic('plus')}${full && f.max === 1 ? 'Upload another' : 'Upload a picture'}</button>
          <details${P.more ? ' open' : ''}><summary>Use a menu picture</summary><div class="pgrid">${pics.map(([s, n]) => { const on = l.some(p => p.src === s); return `<button type="button" data-a="pic" data-f="${f.k}" data-v="${esc(s)}" data-n="${esc(n)}" aria-label="${esc(n)}" title="${esc(n)}" aria-pressed="${on}"${full && !on && f.max > 1 ? ' disabled' : ''}><img src="${esc(s)}" alt="" loading="lazy"></button>`; }).join('')}</div></details></div>`;
    }
    const a = `class="fi" data-f="${f.k}" maxlength="${f.max}"`;
    return `<label class="fl"><span>${esc(f.label)}${opt}${count(v, f.max)}</span>${f.long ? `<textarea ${a} rows="3">${esc(v)}</textarea>` : `<input ${a} value="${esc(v)}">`}</label>`;
  }
  function drawEdit() {
    const c = P.cur, t = TYPES[c.type];
    box.innerHTML = `<div class="ev"><div class="eh"><button type="button" class="back" data-a="back" aria-label="Back to all pop-ups">${ic('left')}</button><h2 id="ppT"></h2></div>
      <p class="pline" id="ppS"></p>
      ${t.fields.map(f => fieldHtml(f, c.data)).join('')}
      <label class="fl"><span>Name in this list <em>optional</em></span><input class="fi" data-r="name" maxlength="60" value="${esc(c.name)}" placeholder="Only you see this"></label>
      <h3>When it shows</h3>
      <div class="pdays"><label class="fl"><span>First day</span><input class="fi" type="date" data-r="start" value="${c.start}"></label><label class="fl"><span>Last day <em>optional</em></span><input class="fi" type="date" data-r="end" value="${c.end}"></label></div>
      <p class="hint" id="ppD"></p>
      <p class="perr" id="ppE" role="alert" hidden></p>
      <div class="pacts" id="ppA"></div>
      ${P.saved ? `<button type="button" class="danger" data-a="del">${ic('bin')}Delete pop-up</button>` : ''}</div>`;
    refresh();
  }
  const dirty = () => !!P.cur && JSON.stringify(strip(P.cur)) !== P.was;
  const strip = c => ({ type: c.type, name: c.name, start: c.start, end: c.end, data: { ...c.data, ...(c.data.button ? { button: { label: c.data.button.label || '', link: c.data.button.link || '' } } : {}) } });
  // everything that depends on what was typed, without rebuilding the fields under the cursor
  function refresh() {
    const c = P.cur, s = P.saved, st = s ? status(s) : 'draft', on = ['live', 'waiting', 'scheduled'].includes(st), dis = P.busy ? ' disabled' : '';
    $('ppT').textContent = title(c);
    $('ppS').innerHTML = `<span class="pst ${st}">${LABEL[st]}</span> ${esc(TYPES[c.type].name)}`;
    const later = c.start > P.today, hits = clash(c), bad = c.end && c.start && c.end < c.start;
    $('ppD').textContent = bad ? SAY.dates : `${!later && !on ? 'Goes up as soon as you publish' : `Goes up at midnight on ${c.start ? nice(c.start) : 'the first day'}`} and ${c.end ? `comes down at the end of ${nice(c.end)}` : 'stays until you take it down'}, ${C.zone}.`
      + (hits.length ? ` Shares days with ${hits.map(q => `“${title(q)}”`).join(' and ')}. Only one shows at a time: the one that starts later.` : '');
    $('ppA').innerHTML = on
      ? `<button type="button" class="pgo" data-a="save"${dis || (dirty() ? '' : ' disabled')}>${dirty() ? 'Save changes' : 'Saved'}</button><button type="button" class="pgh" data-a="off"${dis}>${st === 'scheduled' ? 'Unschedule' : 'Take down'}</button>`
      : `<button type="button" class="pgo" data-a="publish"${dis}>${later ? `Schedule for ${nice(c.start)}` : 'Publish now'}</button><button type="button" class="pgh" data-a="save"${dis || (dirty() || !s ? '' : ' disabled')}>Save draft</button>`;
    $('ppE').hidden = !P.err; $('ppE').innerHTML = P.err === SAY.signed_out ? `${esc(P.err)} <button type="button" data-a="again">Sign in in a new tab</button>, then try again here.` : esc(P.err);
  }

  function open(p, isNew) {
    P.saved = isNew ? null : p; P.cur = structuredClone(p); P.was = isNew ? '' : JSON.stringify(strip(p)); P.err = '';
    // an ended pop-up is most likely opened to run it again: offer today instead of its old days
    if (!isNew && over(p)) Object.assign(P.cur, { start: P.today, end: '' });
    draw(); $('panel').scrollTop = 0; box.querySelector('.back')?.focus({ preventScroll: true });
  }
  async function save(change) {
    const c = P.cur; if (P.busy) return false;
    if (change.on ?? P.saved?.on) {
      const m = missing(c.type, c.data); if (c.end && c.end < (change.now ? P.today : c.start)) m.push(SAY.dates);
      if (!c.start && !change.now) m.push('Choose the first day.');
      if (m.length) { P.err = m.join(' '); refresh(); $('ppE').scrollIntoView({ block: 'nearest' }); return false; }
    }
    P.busy = true; P.err = ''; refresh();
    try {
      const body = { ...strip(c), on: !!P.saved?.on && !over(P.saved), rev: P.saved?.rev || 0, ...change };
      const { popup } = await call(`popups/${c.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      P.list = [...P.list.filter(p => p.id !== popup.id), popup]; P.busy = false; open(popup); return true;
    } catch (e) { P.err = say(e); P.busy = false; refresh(); $('ppE').scrollIntoView({ block: 'nearest' }); return false; }
  }

  /* ---------- the stage: both sizes, then the calendar ---------- */
  const SIZES = [['Computer', 1280, 800], ['Phone', 390, 800]];
  let frames = [], last = '', shown = '';
  function drawStage() {
    const show = P.cur || winner(P.today) || [...P.list].filter(p => status(p) === 'scheduled').sort((a, b) => a.start.localeCompare(b.start))[0];
    if (!frames.length || !stage.querySelector('.pprev')) {
      stage.innerHTML = `<h2 id="ppH"></h2><div class="pprev">${SIZES.map(([n, w, h]) => `<figure style="--w:${w};--h:${h}"><div class="pfr"><iframe title="${n} preview" src="${esc(new URL(C.preview, document.baseURI).href)}" width="${w}" height="${h}"></iframe></div><figcaption>${n}</figcaption></figure>`).join('')}</div><p class="note" id="ppN"></p><h2>Calendar</h2><div class="pcal" id="ppC"></div>`;
      frames = [...stage.querySelectorAll('iframe')];
      frames.forEach(f => f.addEventListener('load', () => { f.ready = true; show2(true); })); fit();
    }
    $('ppH').textContent = !show ? 'Preview' : P.cur ? 'Preview' : status(show) === 'scheduled' ? `Next: ${title(show)}` : `On the site now: ${title(show)}`;
    $('ppN').textContent = show ? '' : 'Nothing is up or scheduled. Pick a design on the left to start.'; stage.querySelector('.pprev').hidden = !show;
    P.show = show; show2(); drawCal(); fit();
  }
  function show2(force) { P.typed = performance.now();
    if (!P.show) return; const d = { id: 'preview', type: P.show.type, ...P.show.data }, k = JSON.stringify(d);
    if (!force && k === last) return; last = k; const anim = !!force || shown !== P.show.id; shown = P.show.id;
    for (const f of frames) if (f.ready) f.contentWindow.postMessage({ popup: d, animate: anim }, location.origin);
  }
  function fit() {
    const w = stage.clientWidth; if (!w || !frames.length) return;
    const both = w > 620, gapPx = 20, H = both ? Math.min(560, (w - gapPx) / ((1280 + 390) / 800)) : 0;
    frames.forEach((f, i) => { const [, fw, fh] = SIZES[i], s = both ? H / fh : (i ? Math.min(1, 280 / fw) : w / fw); f.style.transform = `scale(${s})`; f.parentNode.style.width = `${fw * s}px`; f.parentNode.style.height = `${fh * s}px`; });
  }
  new ResizeObserver(fit).observe(stage);
  const DAYS = 42;
  function drawCal() {
    const c = P.cur, from = plus(P.today, -((new Date(P.today).getUTCDay() + 6) % 7)), to = plus(from, DAYS - 1);
    // the open pop-up shows with the days typed so far, also before it is saved
    const rows = [...P.list.filter(p => p.id !== c?.id && p.on), ...(c && c.start ? [c] : [])].filter(p => p.start <= to && (!p.end || p.end >= from)).sort((a, b) => a.start.localeCompare(b.start));
    const pos = d => Math.max(0, Math.min(DAYS, gap(from, d)));
    $('ppC').innerHTML = `<div class="pcw"><div class="pch">${Array.from({ length: DAYS / 7 }, (_, i) => `<span>${nice(plus(from, i * 7))}</span>`).join('')}</div><div class="pcr">${rows.map(p => {
      const a = pos(p.start), b = p.end ? pos(p.end) + 1 : DAYS, s = p === c ? (P.saved?.on && !over(P.saved) ? status(P.saved) : 'draft') : status(p);
      return `<button type="button" class="pbar ${s}${p === c ? ' cur' : ''}${p.end ? '' : ' open'}" style="--a:${a};--n:${Math.max(1, Math.min(DAYS, b) - a)}" data-a="open" data-id="${p.id}" title="${esc(`${title(p)}, ${span(p)}`)}"><span>${esc(title(p))}</span></button>`;
    }).join('') || '<p class="hint">Nothing is scheduled in the next six weeks.</p>'}<i class="ptoday" style="--a:${gap(from, P.today)}"><b>Today</b></i></div></div>`;
  }

  /* ---------- what people do ---------- */
  function addPic(c, k, p) { const l = c.data[k] ||= [], max = TYPES[c.type].fields.find(f => f.k === k).max; if (max === 1) l.length = 0; if (l.length < max) l.push(p); }
  // a photo runs to the card's edges, so it keeps more pixels than a cut-out product picture
  async function shrinkPhoto(file) {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const as = (t, q) => new Promise(ok => c.toBlob(ok, t, q));
    let b = await as('image/webp', .8); if (b?.type !== 'image/webp') b = await as('image/jpeg', .82);   // Safari can't write WebP
    return b.size > 1.4e6 ? as('image/jpeg', .6) : b;
  }
  function setFocus(b, x, y) {
    const n = [x, y].map(v => Math.round(Math.min(100, Math.max(0, v)))); P.cur.data[b.dataset.f].focus = n;
    Object.assign(b.querySelector('i').style, { left: `${n[0]}%`, top: `${n[1]}%` }); refresh(); show2();
  }
  box.addEventListener('keydown', e => {
    const b = e.target.closest('.pfocus'), d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (!b || !d) return;
    e.preventDefault(); const f = P.cur.data[b.dataset.f].focus || [50, 50]; setFocus(b, f[0] + d[0], f[1] + d[1]);
  });
  const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; let upField = '';
  input.addEventListener('change', async () => {
    const f = input.files[0], c = P.cur, photo = c && TYPES[c.type].fields.find(q => q.k === upField)?.kind === 'photo'; input.value = ''; if (!f || !c) return;
    try {
      let pic; try { pic = photo ? await shrinkPhoto(f) : await (await fetch((await shrinkImage(f)).data)).blob(); } catch { throw new Problem('not_a_picture'); }
      const { src } = await call('images', { method: 'POST', body: pic });
      if (P.cur !== c) return;
      if (photo) c.data[upField] = { src, alt: '', focus: [50, 50] }; else addPic(c, upField, { src, alt: '' }); P.err = ''; drawEdit(); drawStage();
    } catch (e) { if (P.cur === c) { P.err = say(e); refresh(); } }
  });
  const clickAct = {
    signin: signIn, retry: load, again: () => window.open(`${C.api}/login?to=${encodeURIComponent(location.pathname)}`, '_blank', 'noopener'),
    new: b => open({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6).padEnd(4, '0'), type: b.dataset.t, name: '', on: false, start: P.today, end: '', data: structuredClone(TYPES[b.dataset.t].start) }, true),
    open: async b => { if (b.dataset.id === P.cur?.id) return; if (P.cur && !await leave()) return; const p = P.list.find(q => q.id === b.dataset.id); if (p) open(p); },
    back: async () => { if (await leave()) { const id = P.cur?.id; P.cur = P.saved = null; draw(); box.querySelector(`[data-id="${id}"]`)?.focus(); } },
    publish: async () => { const later = P.cur.start > P.today; if (await save(later ? { on: true } : { on: true, now: true })) toast(later ? `Scheduled for ${nice(P.cur.start)}.` : 'Published. It is on the website within a minute.'); },
    save: async () => { const on = P.saved?.on && !over(P.saved); if (await save({})) toast(on ? 'Saved. The website follows within a minute.' : 'Draft saved.'); },
    off: async () => { const live = status(P.saved) !== 'scheduled'; if (await save({ on: false })) toast(live ? 'Taken down. It leaves the website within a minute.' : 'Unscheduled. It is a draft again.'); },
    del: async b => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = status(P.saved) === 'live' ? 'It is on the site now. Tap again to delete' : 'Tap again to delete'; return; }
      try { await call(`popups/${P.cur.id}`, { method: 'DELETE' }); P.list = P.list.filter(p => p.id !== P.cur.id); P.cur = P.saved = null; draw(); toast('Pop-up deleted.'); } catch (e) { P.err = say(e); refresh(); }
    },
    color: b => { P.cur.data[b.dataset.f] = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); refresh(); show2(); },
    upload: b => { upField = b.dataset.f; input.click(); },
    focus: (b, e) => { if (!e.detail) return; const q = b.getBoundingClientRect(); setFocus(b, (e.clientX - q.left) / q.width * 100, (e.clientY - q.top) / q.height * 100); },   // detail 0 = Enter or Space, which has no place
    nophoto: b => { delete P.cur.data[b.dataset.f]; drawEdit(); drawStage(); },
    photo: b => { const { f, v, n } = b.dataset; P.cur.data[f] = { src: v, alt: n, focus: [50, 50] }; P.more = true; drawEdit(); drawStage(); P.more = false; box.querySelector(`.pgrid [data-v="${v}"]`)?.focus({ preventScroll: true }); },
    nopic: b => { P.cur.data[b.dataset.f].splice(b.dataset.i, 1); drawEdit(); drawStage(); },
    first: b => { const l = P.cur.data[b.dataset.f]; l.unshift(...l.splice(b.dataset.i, 1)); drawEdit(); drawStage(); },
    pic: b => {
      const { f, v, n } = b.dataset, l = P.cur.data[f] ||= [], at = l.findIndex(p => p.src === v);
      if (at < 0) addPic(P.cur, f, { src: v, alt: n }); else l.splice(at, 1);
      P.more = true; drawEdit(); drawStage(); P.more = false; box.querySelector(`.pgrid [data-v="${v}"]`)?.focus({ preventScroll: true });
    },
  };
  // leaving with unsaved changes: a draft saves itself, one that people can see asks first
  let leaving = false;
  async function leave() {
    if (!dirty() || leaving) { leaving = false; return true; }
    if (P.saved && P.saved.on && !over(P.saved)) { leaving = true; P.err = 'You have changes that are not saved. Go back again to drop them.'; refresh(); $('ppE').scrollIntoView({ block: 'nearest' }); return false; }
    if (await save({ on: false })) { toast('Draft saved.'); return true; }
    leaving = true; return false;
  }
  for (const el of [box, stage]) el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) clickAct[b.dataset.a]?.(b, e); });
  let tm = 0;
  box.addEventListener('input', e => {
    const t = e.target, c = P.cur; if (!c) return; leaving = false; P.err = '';
    if (t.dataset.r) { c[t.dataset.r] = t.value; if (t.dataset.r !== 'name') drawCal(); }
    else if (t.dataset.i) c.data[t.dataset.f][t.dataset.i].alt = t.value;
    else if (t.dataset.s) {
      const v = c.data[t.dataset.f] ||= {};
      if (t.dataset.s === 'place') { v.web = t.value === 'web'; v.link = v.web ? '' : t.value; drawEdit(); box.querySelector(`[data-f="${t.dataset.f}"][data-s="${v.web ? 'link' : 'place'}"]`)?.focus(); }
      else v[t.dataset.s] = t.dataset.s === 'link' ? t.value.trim() : t.value;
    } else if (t.dataset.f) c.data[t.dataset.f] = t.value;
    const n = t.closest('.fl')?.querySelector('.pct'); if (n) n.textContent = `${[...t.value].length}/${t.maxLength}`;
    refresh(); clearTimeout(tm); tm = setTimeout(() => show2(), 180);
  });
  addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });
  // opening the preview's pop-up takes the focus: give it back to the control in use
  addEventListener('blur', () => setTimeout(() => { const a = P.typing; if (a && frames.includes(document.activeElement) && performance.now() - P.typed < 900) a.focus({ preventScroll: true }); }));   // after the switch, or the keys still go to the preview
  document.addEventListener('focusin', e => { if (!frames.includes(e.target)) P.typing = e.target; });
  $('replay').addEventListener('click', () => { if (document.querySelector('.app.pp')) show2(true); });

  let asked = false;
  onTab(on => { if (on && !asked) { asked = true; draw(); load(); } else if (on && P.state === 'ready') fit(); });
}
