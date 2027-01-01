/* Studio's Pop-ups page: make a homepage pop-up from a fixed design, preview it at computer and phone size, and choose its days.
   Loaded by index.html when the brand pack has `popups` (its server address, field list and preview page). Everything here is
   saved on the website's server, not in this browser, so it needs a sign-in. */
import { exporter } from './popup-export.js';
import { esc, section, part, fixed, row, extraRow, adds, pick, setPart, nameBar } from './controls.js';

/* `titleBar` ({ name, placeholder, max, onName }, or null) puts the open pop-up's name in Studio's top bar; without it the panel shows the name itself. */
export async function start({ B, BASE, ITEMS, ICONS, toast, shrinkImage, onTab, title: titleBar, files }) {
  const C = B.popups, $ = id => document.getElementById(id), box = $('ppBox'), stage = $('ppStage');
  const { TYPES, PLACES, missing } = await import(new URL(C.fields, document.baseURI));
  const ic = n => `<span class="ic">${ICONS[n]}</span>`;
  const P = { place: '', state: 'loading', list: [], today: '', who: '', cur: null, saved: null, busy: false, err: '', on: new Set(), stash: {}, base: {}, pool: {}, sample: new Map(), wiped: null, edit: '', sel: '' };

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
  const heard = [], told = () => heard.forEach(f => f());
  const say = e => SAY[e.code] || SAY.unavailable;
  async function load() {
    try { const d = await call('popups'); Object.assign(P, { state: 'ready', list: d.popups, today: d.today, who: d.who }); }
    catch (e) { P.state = { signed_out: 'out', not_set_up: 'setup' }[e.code] || 'error'; }
    draw(); told();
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
  const BLANK = 'Website pop-up', title = p => p.name || BLANK;
  const freshName = () => { const has = new Set(P.list.map(title)); let n = 1; while (has.has(n > 1 ? `${BLANK} ${n}` : BLANK)) n++; return n > 1 ? `${BLANK} ${n}` : BLANK; };
  const clash = p => P.list.filter(q => q.id !== p.id && q.on && !over(q) && p.start && q.start <= (p.end || '9999') && (q.end || '9999') >= p.start);

  /* ---------- the panel ---------- */
  function draw() {
    if (P.state !== 'ready') {
      const T = {
        loading: ['', 'Loading…', ''],
        out: ['Sign in to manage pop-ups', 'Pop-ups go straight to the website, so only the shop can change them. You get a code by email, no password needed.', '<button type="button" class="pgo" data-a="signin">Sign in</button>'],
        setup: ['Publishing isn’t available yet', 'Pop-ups go straight to the website, so this page needs an owner sign-in first, and that isn’t set up yet. Until it is, nobody can save or publish pop-ups here.', ''],
        error: ['The website did not answer', 'Pop-ups are saved on the website, and it could not be reached.', '<button type="button" class="pgo" data-a="retry">Try again</button>'],
      }[P.state];
      box.innerHTML = `<h2>Pop-ups</h2><div class="pmsg">${T[0] ? `<h3>${T[0]}</h3>` : ''}<p>${T[1]}</p>${T[2]}</div>`; stage.innerHTML = ''; return;
    }
    if (P.cur) drawEdit(); else { drawList(); titleBar?.(null); }
    drawStage();
  }

  function drawList() {
    const groups = [['Now', ['live', 'waiting']], ['Coming up', ['scheduled']], ['Drafts', ['draft']], ['Ended', ['ended']]];
    const card = p => { const s = status(p); return `<button type="button" class="pcard" data-a="open" data-id="${p.id}"><b>${esc(title(p))}</b><span class="pst ${s}">${LABEL[s]}</span><small>${esc(TYPES[p.type].name)} · ${esc(s === 'draft' && !p.start ? 'No dates yet' : span(p))}</small></button>`; };
    box.innerHTML = `<h2>Pop-ups</h2>
      ${titleBar ? '' : `<button type="button" class="pgo pnew" data-a="new">${ic('plus')}New pop-up</button>`}
      ${groups.map(([n, st]) => { const l = P.list.filter(p => st.includes(status(p))).sort((a, b) => (st[0] === 'ended' ? -1 : 1) * (a.start || '9').localeCompare(b.start || '9')); return l.length ? `<h3>${n}</h3><div class="plist">${l.map(card).join('')}</div>` : ''; }).join('')}
      ${P.who && P.who !== 'preview' ? `<p class="pwho">Signed in as ${esc(P.who)}</p>` : ''}`;
  }

  /* ---------- the form: sections of parts; anything optional is off until it is switched on or added ---------- */
  // the count only shows once a text is nearly full
  const count = (v, max, k) => { const n = [...(v || '')].length; return `<i class="pct" data-ct="${k}"${n < max * .8 ? ' hidden' : ''}>${n}/${max}</i>`; };
  const field = (at, v, max, name, eg = '') => `<input class="fi" ${at} maxlength="${max}" value="${esc(v)}" aria-label="${esc(name)}" placeholder="${esc(eg)}">`;
  const full = v => Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? !!(v.src || Object.entries(v).some(([k, x]) => x && k !== 'style' && k !== 'link')) : !!v;
  const own = b => b.web || (!!b.link && !PLACES.some(p => p[0] === b.link));
  const fieldOf = k => TYPES[P.cur.type].fields.find(f => f.k === k);
  // one value by its key, 'text' or 'offer.big'
  const val = k => { const [a, b] = k.split('.'), v = P.cur.data[a]; return b ? v?.[b] : v; };
  const put = (k, v) => { const [a, b] = k.split('.'); if (b) (P.cur.data[a] ||= {})[b] = v; else P.cur.data[a] = v; };
  const about = k => { const [a, b] = k.split('.'), f = fieldOf(a), p = f.parts?.find(q => q[0] === b); return p ? { name: b === 'big' ? f.label : p[1], max: p[2], eg: p[3] } : b === 'note' ? { name: `${f.label} description`, max: f.note, eg: f.nolink ? 'One short letter now and then' : 'Pickup or dine in' } : { name: b ? `${f.label} text` : f.label, max: f.max, eg: b ? f.first.label : f.eg }; };
  const input$ = k => { const [a, b] = k.split('.'); return box.querySelector(`:is(input,textarea)[data-f="${a}"]${b ? `[data-s="${b}"]` : ':not([data-s],[data-i])'}`); };
  // examples: a part starts with one, and it clears when someone goes to write there. Left empty, it comes back
  const sample = (k, v) => { put(k, v); P.sample.set(k, v); }, isSample = k => P.sample.has(k) && P.sample.get(k) === val(k);
  function begin(k) { P.edit = k; P.wiped = null; if (isSample(k)) { P.wiped = { k, v: val(k) }; put(k, ''); return true; } return false; }
  function end(k) { if (P.edit !== k) return; if (P.wiped && !(val(k) || '').trim()) sample(k, P.wiped.v); P.wiped = null; P.edit = ''; }
  // which parts are on: the ones that hold something
  function readOn() {
    const { type, data, end } = P.cur; P.on = new Set(); if (end) P.on.add('end');
    for (const f of TYPES[type].fields) {
      const v = data[f.k]; if (!full(v)) continue; P.on.add(f.k);
      if (f.kind === 'offer') for (const [k] of f.parts) { if (v[k]) P.on.add(`${f.k}.${k}`); }
      if (f.kind === 'code' && v.lead) P.on.add('code.lead');
      if (f.kind === 'button' && v.note) P.on.add(`${f.k}.note`);
    }
  }

  const filter = () => B.menuLive?.filter(P.place, 'popup') || '';   // the same "Filter by" as the other editors
  // a price can be filled in from the live menu; it is a copy, so it stays as it is until someone changes it
  const fromMenu = at => { const l = B.menuLive?.list(P.place) || []; return l.length || P.place ? `${filter()}<select class="fi" data-menu ${at} aria-label="Fill in a price from the menu"><option value="">Fill in from the menu…</option>${l.map(([n, v]) => `<option value="${esc(v)}">${esc(n)}, $${esc(v)}</option>`).join('')}</select>` : ''; };
  const whole = (f, v) => f.photo && (v || []).find(p => p.full), tally = (f, v) => whole(f, v) ? '' : `${v?.length || 0}/${f.max}`;   // an uploaded photo that fills its part of the card
  function bodyHtml(f) {
    const v = P.cur.data[f.k], at = `data-f="${f.k}"`;
    if (f.kind === 'button') {
      const b = v || {}, web = own(b), note = P.on.has(`${f.k}.note`);
      return row('Text', field(`${at} data-s="label"`, b.label, f.max, `${f.label} text`, f.first.label))
        + (f.nolink ? '' : row('Goes to', `<select class="fi" ${at} data-s="place" aria-label="${esc(f.label)} goes to"><option value="">Choose…</option>${PLACES.map(([k, n]) => `<option value="${k}"${!web && b.link === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}<option value="web"${web ? ' selected' : ''}>A web address</option></select>`)
          + (web ? row('Address', `<input class="fi" type="url" ${at} data-s="link" value="${esc(b.link)}" aria-label="${esc(f.label)} web address" placeholder="https://">`) : ''))
        + (note ? extraRow(`${f.k}.note`, 'Description', field(`${at} data-s="note"`, b.note, f.note, `${f.label} description`, f.nolink ? 'No spam, ever' : 'Ready in 10 minutes'), ic('close')) : adds([[`${f.k}.note`, 'Description']], ic('plus')));
    }
    if (f.kind === 'offer') {
      const o = v || {}, [main, ...more] = f.parts, has = p => P.on.has(`${f.k}.${p[0]}`), cell = ([k, n, max, eg]) => field(`${at} data-s="${k}"`, o[k], max, n, eg) + (k === 'was' ? fromMenu(`${at} data-s="${k}"`) : '');
      return row(main[1], cell(main)) + more.filter(has).map(p => extraRow(`${f.k}.${p[0]}`, p[1], cell(p), ic('close'))).join('')
        + adds(more.filter(p => !has(p)).map(p => [`${f.k}.${p[0]}`, p[1]]), ic('plus')) + row('Shown as', pick('Shown as', o.style || 'words', f.options, `data-a="style" ${at}`));
    }
    if (f.kind === 'code') {
      const c = v || {}, max = k => about(`code.${k}`), up = c.up || !!c.src;
      return row('Type', pick('Type', c.kind, f.kinds, `data-a="ckind" ${at}`))
        + (c.kind === 'text' ? row('Code', field(`${at} data-s="text" autocapitalize="characters" autocomplete="off" spellcheck="false"`, c.text, max('text').max, 'Promo code', max('text').eg))
          : row('QR code', pick('QR code', up ? 'up' : 'make', [['make', 'Make one'], ['up', 'Upload']], `data-a="cfrom" ${at}`))
            + (up ? `${c.src ? `<img class="pqr" src="${esc(c.src)}" alt="The QR code in use">` : ''}<button type="button" class="add${c.src ? '' : ' zone'}" data-a="upload" ${at}>${c.src ? `${ic('plus')}Upload another` : `${ic('image')}<b>Add the QR code</b><small>Drop the picture here, or tap to choose</small>`}</button>`
              : row('It says', field(`${at} data-s="qr" autocapitalize="off" autocomplete="off" spellcheck="false"`, c.qr, max('qr').max, 'What the QR code says', max('qr').eg)) + '<p class="hint">A web address that phones open, or a code for the register to scan. Short ones scan best.</p>'))
        + row('Works', pick('Works', c.where, f.places, `data-a="cwhere" ${at}`))
        + (P.on.has('code.lead') ? extraRow('code.lead', 'Line above', field(`${at} data-s="lead"`, c.lead, max('lead').max, 'Line above the code', f.first[c.kind].lead), ic('close')) : adds([['code.lead', 'Line above']], ic('plus')))
        + `<p class="hint">This shows the code. Set up the discount itself in ${esc(B.menu?.register || 'your register')}.</p>`;
    }
    const aim = p => { const [x, y] = p.focus || [50, 50]; return `<button type="button" class="pfocus" data-a="focus" ${at} aria-label="Part of the photo to keep in view. Tap it, or use the arrow keys."><img src="${esc(p.src)}" alt="" draggable="false"><i style="left:${x}%;top:${y}%"></i></button>
          <p class="hint">Tap the part that should always stay in view.</p>`; };
    if (f.kind === 'photo') {
      return `${v ? `${aim(v)}
          ${row('Shows', field(`${at} data-s="alt"`, v.alt, 120, 'What the photo shows', 'For people who can’t see it'))}` : f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ''}
          <div class="prow"><button type="button" class="add${v ? '' : ' zone'}" data-a="upload" ${at}>${v ? `${ic('plus')}Upload another` : `${ic('image')}<b>Add a photo</b><small>Drop it here, or tap to choose</small>`}</button>${v && f.need ? `<button type="button" class="add" data-a="nophoto" ${at}>Remove</button>` : ''}</div>
          ${C.photos?.length ? `<details${P.more ? ' open' : ''}><summary>Use a shop photo</summary><div class="pgrid wide">${C.photos.map(([s, n]) => `<button type="button" data-a="photo" ${at} data-v="${esc(s)}" data-n="${esc(n)}" aria-label="${esc(n)}" title="${esc(n)}" aria-pressed="${v?.src === s}"><img src="${esc(s)}" alt="" loading="lazy"></button>`).join('')}</div></details>` : ''}`;
    }
    if (f.kind === 'pictures') {
      const l = v || [], most = l.length >= f.max, path = i => new URL(i.url, document.baseURI).pathname;
      const pics = ITEMS.filter(i => i.img && (!P.place || B.menuLive.soldAt(i.id, P.place) || l.some(p => p.src === path(i)))).map(i => [path(i), i.en]);
      const whole = f.photo && l.find(p => p.full), menu = shut => `<details${P.more ? ' open' : ''}><summary>${whole ? 'Use menu pictures instead' : 'Use a menu picture'}</summary>${filter()}<div class="pgrid">${pics.map(([s, n]) => { const on = l.some(p => p.src === s); return `<button type="button" data-a="pic" ${at} data-v="${esc(s)}" data-n="${esc(n)}" aria-label="${esc(n)}" title="${esc(n)}" aria-pressed="${on}"${shut && !on ? ' disabled' : ''}><img src="${esc(s)}" alt="" loading="lazy"></button>`; }).join('')}</div></details>`;
      if (whole) return `${aim(whole)}
          ${row('Shows', field(`${at} data-i="0"`, whole.alt, 120, 'What the photo shows', 'For people who can’t see it'))}
          <div class="prow"><button type="button" class="add" data-a="upload" ${at}>${ic('plus')}Upload another</button><button type="button" class="add" data-a="nopic" ${at} data-i="0">Remove</button></div>${menu()}`;
      return `${l.map((p, i) => `<div class="ppic"><img src="${esc(p.src)}" alt=""><div>${field(`${at} data-i="${i}"`, p.alt, 120, `What picture ${i + 1} shows`, 'What it shows')}${f.max > 1 && i ? `<span class="prow"><button type="button" data-a="first" ${at} data-i="${i}">Make it the main one</button></span>` : ''}</div><button type="button" class="cut" data-a="nopic" ${at} data-i="${i}" aria-label="Remove picture ${i + 1}">${ic('close')}</button></div>`).join('')}
          ${most && f.max > 1 && !f.photo ? '' : `<button type="button" class="add${l.length ? '' : ' zone'}" data-a="upload" ${at}>${l.length ? `${ic('plus')}${f.photo ? 'Use your own photo' : most ? 'Upload another' : 'Upload a picture'}` : `${ic('image')}<b>Add a picture</b><small>Drop it here, or tap to choose</small>`}</button>`}
          ${menu(most && f.max > 1)}`;
    }
    return f.long ? `<textarea class="fi" ${at} maxlength="${f.max}" rows="3" aria-label="${esc(f.label)}" placeholder="${esc(f.eg)}">${esc(v)}</textarea>` : field(at, v, f.max, f.label, f.eg) + (f.k === 'price' ? fromMenu(at) : '');
  }
  function partHtml(f) {
    const v = P.cur.data[f.k], at = `data-f="${f.k}"`;
    if (f.kind === 'color') return row(f.label, `<div class="pcol" role="group" aria-label="${esc(f.label)}">${f.options.map(([k, n, h]) => `<button type="button" data-a="color" ${at} data-v="${k}" aria-pressed="${v === k}" aria-label="${esc(n)}" title="${esc(n)}"><i style="background:${h}"></i></button>`).join('')}</div>`);
    if (f.kind === 'choice' && f.options[0][2]) return `<div class="cn"><span>${esc(f.label)}</span></div><div class="part5" role="group" aria-label="${esc(f.label)}">${f.options.map(([k, n, src]) => `<button type="button" data-a="choose" ${at} data-v="${k}" aria-pressed="${v === k}">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : '<i></i>'}${esc(n)}</button>`).join('')}</div>`;
    if (f.kind === 'choice') return row(f.label, f.options.length < 4 ? pick(f.label, v, f.options, `data-a="choose" ${at}`) : `<select class="fi" ${at} aria-label="${esc(f.label)}">${f.options.map(([k, n]) => `<option value="${k}"${v === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`);
    const ct = f.kind === 'pictures' && f.max > 1 ? `<i class="pct">${tally(f, v)}</i>` : f.max && !f.kind ? count(v, f.max, f.k) : '';
    if (f.need) return fixed(f.k, f.label, bodyHtml(f), ct);
    const on = P.on.has(f.k); return part(f.k, f.label, on, on ? bodyHtml(f) : '', ct);
  }
  // little drawings of the four layouts
  const DRAW = {
    promo: '<rect x="1" y="1" width="46" height="28" rx="4"/><path d="M27 1c-2 4 1 8-1 13s2 9 0 15"/><circle cx="13" cy="16" r="6" class="s"/><path d="M32 10h10M32 15h7M32 21h9"/>',
    photo: '<path d="M5 1h17v28H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Z" class="s"/><rect x="1" y="1" width="46" height="28" rx="4"/><path d="M27 10h14M27 15h10M27 21h9"/>',
    newsletter: '<path d="M5 1h17v28H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Z" class="s"/><rect x="1" y="1" width="46" height="28" rx="4"/><path d="M27 8h14M27 13h10"/><rect x="27" y="18" width="15" height="6" rx="2"/>',
    announcement: '<path d="M11 0v9M37 0v9"/><rect x="4" y="9" width="40" height="20" rx="3" class="s"/><path d="M15 16h18M19 22h10"/>',
  };
  const layouts = () => section('Layout', `<div class="play4" role="group" aria-label="Layout">${Object.entries(TYPES).map(([k, t]) => `<button type="button" data-a="layout" data-v="${k}" aria-pressed="${P.cur.type === k}" title="${esc(t.about)}"><svg viewBox="0 0 48 30" aria-hidden="true">${DRAW[k] || ''}</svg>${esc(t.name)}</button>`).join('')}</div>`);

  let setName = null;
  const rename = v => { if (!P.cur) return; P.cur.name = v; P.err = ''; refresh(); drawCal(); };
  function drawEdit() {
    P.named = null; const c = P.cur, by = new Map(); for (const f of TYPES[c.type].fields) by.set(f.in, (by.get(f.in) || '') + partHtml(f));   // a section that is one part goes by that part's name
    box.innerHTML = `<div class="ev"><div class="eh"><button type="button" class="back" data-a="back" aria-label="Back to all pop-ups">${ic('left')}</button><div id="ppT">${titleBar ? '<h2>Edit pop-up</h2>' : ''}</div></div>
      <p class="pline" id="ppS"></p>
      ${layouts()}
      ${[...by].map(([n, h]) => section(TYPES[c.type].fields.filter(f => f.in === n).every(f => f.label === n) ? '' : n, h, n)).join('')}
      ${section('When it shows', row('First day', `<input class="fi" type="date" data-r="start" value="${c.start}" aria-label="First day">`) + part('end', 'Last day', P.on.has('end'), endHtml()) + '<p class="hint" id="ppD"></p>')}
      <p class="perr" id="ppE" role="alert" hidden></p>
      <div class="pacts" id="ppA"></div>
      ${P.saved ? `<button type="button" class="danger" data-a="del">${ic('bin')}Delete pop-up</button>` : ''}</div>`;
    setName = titleBar ? null : nameBar($('ppT'), { value: title(c), max: 60, label: 'Pop-up name', icon: ic('edit'), onRename: rename });
    refresh();
  }
  const endHtml = () => `<input class="fi" type="date" data-r="end" value="${P.cur.end}" min="${P.cur.start}" aria-label="Last day">`;
  // redraw one part's fields, leaving the rest of the form alone
  const redo = k => { const f = fieldOf(k), el = box.querySelector(`[data-part="${k}"] .cb>div`); if (el) el.innerHTML = bodyHtml(f); const n = f.kind === 'pictures' && box.querySelector(`[data-part="${k}"] .pct`); if (n) n.textContent = tally(f, P.cur.data[k]); refresh(); show2(); };

  // a part switched off keeps its words until the pop-up is closed, so switching it back on brings them back
  function flip(key, on) {
    const c = P.cur, el = box.querySelector(`[data-part="${key}"]`); el.querySelector('[data-sw]').checked = on; P.err = ''; leaving = false;
    if (key === 'end') { if (on) c.end = P.stash.end || plus(c.start > P.today ? c.start : P.today, 13); else { P.stash.end = c.end; c.end = ''; } }
    else if (on) {
      const f = fieldOf(key); if (full(P.stash[key])) c.data[key] = P.stash[key];
      else if (f.kind === 'code') { c.data[key] = { ...f.first.text }; P.on.add('code.lead'); sample('code.text', about('code.text').eg); }
      else if (f.first) { c.data[key] = { ...f.first }; P.sample.set(`${key}.label`, f.first.label); } else if (f.kind === 'offer') { c.data[key] = { style: 'words' }; sample(`${key}.big`, f.parts[0][3]); }
      else if (f.kind) c.data[key] = f.kind === 'pictures' ? [] : undefined; else sample(key, f.eg);
    }
    else { P.stash[key] = c.data[key]; if (fieldOf(key).kind) delete c.data[key]; else c.data[key] = ''; }
    P.on[on ? 'add' : 'delete'](key); setPart(el, on, on ? (key === 'end' ? endHtml() : bodyHtml(fieldOf(key))) : '');
    const n = el.querySelector('[data-ct]'); if (n) n.hidden = !on || [...(c.data[key] || '')].length < fieldOf(key).max * .8;
    refresh(); show2(); if (key === 'end') drawCal();
  }
  function extra(key, on) {
    const [k, s] = key.split('.'), v = P.cur.data[k] ||= {}; P.err = ''; leaving = false;
    if (on) { if (P.stash[key]) v[s] = P.stash[key]; else sample(key, about(key).eg); } else { P.stash[key] = v[s]; delete v[s]; }
    P.on[on ? 'add' : 'delete'](key); redo(k);
    if (!on) return box.querySelector(`[data-add="${key}"]`)?.focus();
    if (matchMedia('(pointer:fine)').matches) { const i = input$(key); P.still = true; i.focus(); P.still = false; i.select(); }   // typing replaces the example; a tablet's keyboard stays away until a tap
  }

  /* Another layout for the same pop-up. What someone has written or chosen comes along wherever the new layout has that part, and
     waits in P.pool where it doesn't. Example words nobody touched are swapped for the new layout's own. */
  const slot = f => f.nolink ? `${f.k}:form` : f.k, same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
  function layout(type) {
    const c = P.cur; if (type === c.type) return;
    for (const f of TYPES[c.type].fields) if (!same(c.data[f.k], P.base[f.k])) P.pool[slot(f)] = structuredClone(c.data[f.k]);
    const d = structuredClone(TYPES[type].start);
    for (const f of TYPES[type].fields) {
      if (!(slot(f) in P.pool)) continue; const v = structuredClone(P.pool[slot(f)]);
      if (f.options && !f.parts && !f.options.some(o => o[0] === v)) continue;
      const up = f.photo && v?.find(p => p.src.startsWith('/api/'));
      d[f.k] = up ? [{ focus: [50, 50], ...up, full: true }] : f.kind === 'pictures' ? (v || []).slice(0, f.max) : typeof v === 'string' ? [...v].slice(0, f.max || 99).join('') : v;
    }
    c.type = type; c.data = d; P.base = structuredClone(d); P.err = ''; leaving = false; readOn(); const y = $('panel').scrollTop; drawEdit(); $('panel').scrollTop = y;
    drawStage(); show2(true); box.querySelector(`[data-a=layout][data-v=${type}]`).focus({ preventScroll: true });
  }
  // a code as it is kept and shown: only what its kind uses, while the form remembers the rest in case someone switches back
  const tidy = c => c?.kind && { kind: c.kind, lead: c.lead || '', where: c.where || 'both', ...(c.kind === 'text' ? { text: c.text || '' } : c.src ? { src: c.src } : { qr: c.up ? '' : c.qr || '' }) };
  const plain = c => c.data.code ? { ...c.data, code: tidy(c.data.code) } : c.data;
  const dirty = () => !!P.cur && JSON.stringify(strip(P.cur)) !== P.was;
  const strip = c => ({ type: c.type, name: c.name, start: c.start, end: c.end, data: Object.fromEntries(TYPES[c.type].fields.map(f => { const v = c.data[f.k]; return [f.k, !full(v) ? undefined : f.kind === 'code' ? tidy(v) : f.kind === 'button' ? { label: v.label || '', link: v.link || '', note: v.note || '' } : f.kind === 'offer' ? { style: v.style || 'words', ...Object.fromEntries(f.parts.map(([k]) => [k, v[k] || ''])) } : v]; })) });
  // everything that depends on what was typed, without rebuilding the fields under the cursor
  function refresh() {
    const c = P.cur, s = P.saved, st = s ? status(s) : 'draft', on = ['live', 'waiting', 'scheduled'].includes(st), dis = P.busy ? ' disabled' : '';
    if (title(c) !== P.named) { P.named = title(c); setName?.(title(c)); titleBar?.({ name: title(c), placeholder: BLANK, max: 60, onName: rename }); }
    $('ppS').innerHTML = `<span class="pst ${st}">${LABEL[st]}</span>`;
    const tint = box.querySelector('[data-a=color]')?.closest('section'); if (tint) tint.style.display = TYPES[c.type].fields.some(f => whole(f, c.data[f.k])) ? 'none' : '';   // a photo covers the colour
    const later = c.start > P.today, hits = clash(c), bad = c.end && c.start && c.end < c.start;
    $('ppD').textContent = bad ? SAY.dates : `${!later && !on ? 'Goes up as soon as you publish' : `Goes up at midnight on ${c.start ? nice(c.start) : 'the first day'}`} and ${c.end ? `comes down at the end of ${nice(c.end)}` : 'stays until you take it down'}, ${C.zone}.`
      + (hits.length ? ` Shares days with ${hits.map(q => `“${title(q)}”`).join(' and ')}. Only one shows at a time: the one that starts later.` : '');
    const acts = on
      ? `<button type="button" class="pgo" data-a="save"${dis || (dirty() ? '' : ' disabled')}>${dirty() ? 'Save changes' : 'Saved'}</button><button type="button" class="pgh" data-a="off"${dis}>${st === 'scheduled' ? 'Unschedule' : 'Take down'}</button>`
      : `<button type="button" class="pgo" data-a="publish"${dis}>${later ? `Schedule for ${nice(c.start)}` : 'Publish now'}</button><button type="button" class="pgh" data-a="save"${dis || (dirty() || !s ? '' : ' disabled')}>Save draft</button>`;
    if (P.acts !== acts || !$('ppA').firstChild) $('ppA').innerHTML = P.acts = acts;   // only when it says something new
    $('ppE').hidden = !P.err; $('ppE').innerHTML = P.err === SAY.signed_out ? `${esc(P.err)} <button type="button" data-a="again">Sign in in a new tab</button>, then try again here.` : esc(P.err);
  }

  function open(p, isNew) {
    if (p.id !== P.cur?.id) Object.assign(P, { base: structuredClone(TYPES[p.type].start), pool: {}, stash: {}, sample: new Map(), wiped: null, edit: '', sel: '', agreed: '' });   // a save opens the same one again
    P.saved = isNew ? null : p; P.cur = structuredClone(p); P.was = isNew ? '' : JSON.stringify(strip(p)); P.err = '';
    // an ended pop-up is most likely opened to run it again: offer today instead of its old days
    if (!isNew && over(p)) Object.assign(P.cur, { start: P.today, end: '' });
    if (isNew && !P.cur.data.heading) sample('heading', 'Your headline');
    readOn(); draw(); $('panel').scrollTop = 0; box.querySelector('.back')?.focus({ preventScroll: true });
  }
  async function save(change) {
    const c = P.cur; if (P.busy) return false; if (P.edit) { const k = P.edit; end(k); mirror(k); }
    if (change.on ?? P.saved?.on) {
      const m = missing(c.type, plain(c)); if (c.end && c.end < (change.now ? P.today : c.start)) m.push(SAY.dates);
      if (!c.start && !change.now) m.push('Choose the first day.');
      // nothing false goes up by accident: examples that nobody changed are named once, then a second tap means it
      const eg = [...P.sample.keys()].filter(k => fieldOf(k.split('.')[0]) && !k.endsWith('.label') && (k === "heading" || P.on.has(k.replace(/\.(big|text)$/, ''))) && (k !== 'code.text' || P.cur.data.code.kind === 'text') && isSample(k)).map(k => about(k).name);
      if (!m.length && eg.length && P.agreed !== eg.join()) { P.agreed = eg.join(); m.push(`Still the example text: ${eg.join(', ')}. Change it, or tap again to use it as it is.`); }
      if (m.length) { P.err = m.join(' '); refresh(); $('ppE').scrollIntoView({ block: 'nearest' }); return false; }
    }
    P.busy = true; P.err = ''; refresh();
    try {
      const body = { ...strip(c), on: !!P.saved?.on && !over(P.saved), rev: P.saved?.rev || 0, ...change };
      const { popup } = await call(`popups/${c.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      P.list = [...P.list.filter(p => p.id !== popup.id), popup]; P.busy = false; open(popup); told(); return true;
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
      frames.forEach(f => f.addEventListener('popedit', e => onPreview(e.detail)));
      frames.forEach(f => f.addEventListener('load', () => { f.ready = true; show2(true); })); fit();
    }
    $('ppH').textContent = !show ? 'Preview' : P.cur ? 'Preview' : status(show) === 'scheduled' ? `Next: ${title(show)}` : `On the site now: ${title(show)}`;
    $('ppN').textContent = P.cur ? 'Tap any text or picture on the pop-up to change it there.' : show ? '' : 'Nothing is up or scheduled. Pick a design on the left to start.'; stage.querySelector('.pprev').hidden = !show;
    P.show = show; show2(); drawCal(); fit();
  }
  function show2(force) { P.typed = performance.now();
    if (!P.show) return; const d = { id: 'preview', type: P.show.type, ...(P.cur ? plain(P.cur) : P.show.data) };
    if (P.cur) {   // the open one can be edited on the preview, and shows where a missing picture will go
      const [a, b] = P.edit.split('.'); d.edit = true; d.slots = TYPES[d.type].fields.filter(f => (f.kind === 'photo' || f.kind === 'pictures') && !full(d[f.k]) && (f.need || P.on.has(f.k))).map(f => f.k);
      if (d.code?.kind === 'qr' && !d.code.src && !d.code.qr) d.slots.push('code');
      if (a && !val(P.edit)) d[a] = b ? { ...d[a], [b]: '\u200b' } : '\u200b';   // an emptied text keeps its place while someone is in it
    }
    const k = JSON.stringify([d, P.sel]);
    if (!force && k === last) return; last = k; const anim = !!force || shown !== P.show.id; shown = P.show.id;
    for (const f of frames) if (f.ready) f.contentWindow.postMessage({ popup: d, animate: anim, sel: P.sel }, location.origin);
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
  async function shrinkPhoto(file, under) {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const as = (t, q) => new Promise(ok => c.toBlob(ok, t, q));
    let b = await as('image/webp', .8); if (b?.type !== 'image/webp') {   // Safari can't write WebP, and JPEG turns see-through parts black
      const x = c.getContext('2d'); x.globalCompositeOperation = 'destination-over'; x.fillStyle = under; x.fillRect(0, 0, c.width, c.height); b = await as('image/jpeg', .82);
    }
    return b.size > 1.4e6 ? as('image/jpeg', .6) : b;
  }
  const aimed = b => { const v = P.cur.data[b.dataset.f]; return Array.isArray(v) ? v[0] : v; };
  function setFocus(b, x, y) {
    const n = [x, y].map(v => Math.round(Math.min(100, Math.max(0, v)))); aimed(b).focus = n;
    Object.assign(b.querySelector('i').style, { left: `${n[0]}%`, top: `${n[1]}%` }); refresh(); show2();
  }
  box.addEventListener('keydown', e => {
    const b = e.target.closest('.pfocus'), d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (!b || !d) return;
    e.preventDefault(); const f = aimed(b).focus || [50, 50]; setFocus(b, f[0] + d[0], f[1] + d[1]);
  });
  const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; let upField = '';
  input.addEventListener('change', () => { const f = input.files[0]; input.value = ''; if (f) take(f, upField); });
  async function take(f, upField) {
    const c = P.cur, fd = c && fieldOf(upField), photo = fd?.kind === 'photo' || fd?.photo, qr = fd?.kind === 'code'; if (!fd) return; P.err = '';
    if (!photo && fd.max > 1 && c.data[upField]?.length >= fd.max) { P.err = `There is room for ${fd.max} pictures. Remove one first.`; return refresh(); }
    if (!fd.need && !P.on.has(upField)) flip(upField, true);
    try {
      let pic; try { pic = qr ? await shrinkPhoto(f, '#fff') : photo ? await shrinkPhoto(f, TYPES[c.type].fields.find(f => f.kind === 'color')?.options.find(o => o[0] === c.data.color)?.[2] || '#fff') : await (await fetch((await shrinkImage(f)).data)).blob(); } catch { throw new Problem('not_a_picture'); }
      const { src } = await call('images', { method: 'POST', body: pic });
      if (P.cur !== c) return;
      if (qr) { Object.assign(c.data[upField], { kind: 'qr', up: true, src }); P.err = ''; return redo(upField); }
      if (fd.photo) { const l = c.data[upField] || []; if (!whole(fd, l)) P.stash[`${upField}.cut`] = l; c.data[upField] = [{ src, alt: '', full: true, focus: [50, 50] }]; }   // it takes the space; the cut-outs wait until it is removed
      else if (photo) c.data[upField] = { src, alt: '', focus: [50, 50] }; else addPic(c, upField, { src, alt: '' }); P.err = ''; redo(upField);
    } catch (e) { if (P.cur === c) { P.err = say(e); refresh(); } }
  }
  let leaving = false;
  const press = b => { leaving = false; P.err = ''; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  const again = (a, v) => { leaving = false; P.err = ''; redo('code'); box.querySelector(`[data-a=${a}][data-v=${v}]`)?.focus({ preventScroll: true }); };   // the fields under a choice changed with it
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6).padEnd(4, '0');
  const create = (type = Object.keys(TYPES)[0], data) => open({ id: newId(), type, name: freshName(), on: false, start: P.today, end: '', data: structuredClone(data || TYPES[type].start) }, true);
  /* ---------- editing on the preview: tap a piece there and its field lights up here; both follow each other ---------- */
  const dark = () => { for (const e of box.querySelectorAll('.hit')) e.classList.remove('hit'); };
  function light(k) {
    dark(); const [a] = k.split('.'), i = input$(k), el = (k.includes('.') && i?.closest('.cr')) || box.querySelector(`[data-part="${a}"]`); if (!el) return; el.classList.add('hit');
    if (innerWidth > 900) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });   // on a phone the preview is below, and stays put
  }
  const mirror = k => { const i = input$(k); if (i) i.value = val(k) || ''; counted(k); };
  const counted = k => { const n = box.querySelector(`[data-ct="${k}"]`); if (n) { const l = [...(val(k) || '')].length, m = fieldOf(k).max; n.textContent = `${l}/${m}`; n.hidden = l < m * .8; } };
  function onPreview(d) {
    if (!P.cur) return; P.typing = null; const f = d.k && fieldOf(d.k.split('.')[0]); leaving = false; P.err = '';
    if (d.t === 'none') { P.sel = ''; dark(); }
    else if (!f) return;
    else if (d.t === 'pick') {
      if (f.kind === 'photo' && !f.need && !P.on.has(f.k)) flip(f.k, true);
      P.sel = d.k; light(d.k);
      if (d.inline) { d.max = about(d.k).max; d.wiped = begin(d.k); mirror(d.k); } else if (!f.kind || f.kind === 'offer') input$(d.k)?.focus({ preventScroll: true });
    }
    else if (d.t === 'text') { put(d.k, f.k === 'price' || /\.(was|now)$/.test(d.k) ? d.v.replace(/\$/g, '') : d.v); if (d.v) P.sample.delete(d.k); mirror(d.k); clearTimeout(tm); tm = setTimeout(() => show2(), 120); return refresh(); }
    else if (d.t === 'done') { put(d.k, (val(d.k) || '').trim()); end(d.k); d.value = val(d.k); mirror(d.k); P.sel = ''; dark(); }
    else if (d.t === 'upload') { P.sel = d.k; light(d.k); upField = d.k; input.click(); }
    else if (d.t === 'file') { light(d.k); take(d.file, d.k); }
    refresh(); show2();
  }
  const keyOf = t => t.matches?.('input[data-f],textarea[data-f]') && !t.dataset.i && !['alt', 'link'].includes(t.dataset.s) ? t.dataset.f + (t.dataset.s ? `.${t.dataset.s}` : '') : '';
  box.addEventListener('focusin', e => { const k = keyOf(e.target); if (!k || !P.cur) return; dark(); P.sel = k; if (P.still) P.edit = k; else if (begin(k)) e.target.value = ''; show2(); });
  box.addEventListener('focusout', e => { const k = keyOf(e.target); if (!k || !P.cur || P.edit !== k) return; end(k); if (e.target.isConnected) e.target.value = val(k) || ''; if (P.sel === k) P.sel = ''; refresh(); show2(); });
  for (const n of ['dragover', 'dragleave', 'drop']) box.addEventListener(n, e => {
    const z = e.target.closest?.('[data-a=upload]'); if (!z) return; e.preventDefault(); z.classList.toggle('over', n === 'dragover'); if (n === 'drop' && e.dataTransfer.files[0]) take(e.dataTransfer.files[0], z.dataset.f);
  });

  const clickAct = {
    signin: signIn, retry: load, again: () => window.open(`${C.api}/login?to=${encodeURIComponent(location.pathname)}`, '_blank', 'noopener'),
    new: () => create(),
    open: async b => { if (b.dataset.id === P.cur?.id) return; if (P.cur && !await leave()) return; const p = P.list.find(q => q.id === b.dataset.id); if (p) open(p); },
    back: async () => { if (await leave()) { const id = P.cur?.id; P.cur = P.saved = null; draw(); box.querySelector(`[data-id="${id}"]`)?.focus(); } },
    publish: async () => { const later = P.cur.start > P.today; if (await save(later ? { on: true } : { on: true, now: true })) toast(later ? `Scheduled for ${nice(P.cur.start)}.` : 'Published. It is on the website within a minute.'); },
    save: async () => { const on = P.saved?.on && !over(P.saved); if (await save({})) toast(on ? 'Saved. The website follows within a minute.' : 'Draft saved.'); },
    off: async () => { const live = status(P.saved) !== 'scheduled'; if (await save({ on: false })) toast(live ? 'Taken down. It leaves the website within a minute.' : 'Unscheduled. It is a draft again.'); },
    del: async b => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = status(P.saved) === 'live' ? 'It is on the site now. Tap again to delete' : 'Tap again to delete'; return; }
      try { await call(`popups/${P.cur.id}`, { method: 'DELETE' }); P.list = P.list.filter(p => p.id !== P.cur.id); P.cur = P.saved = null; draw(); told(); toast('Pop-up deleted.'); } catch (e) { P.err = say(e); refresh(); }
    },
    color: b => { P.cur.data[b.dataset.f] = b.dataset.v; press(b); refresh(); show2(); },
    choose: b => { P.cur.data[b.dataset.f] = b.dataset.v; press(b); refresh(); show2(); },
    style: b => { (P.cur.data[b.dataset.f] ||= {}).style = b.dataset.v; press(b); refresh(); show2(); },
    // a line above that nobody changed follows the kind of code
    ckind: b => { const c = P.cur.data.code, F = fieldOf('code').first, v = b.dataset.v; if (c.kind === v) return; if (c.lead === F[c.kind].lead) c.lead = F[v].lead; c.kind = v; if (v === 'text' && !c.text) sample('code.text', about('code.text').eg); again('ckind', v); },
    cfrom: b => { const c = P.cur.data.code, up = b.dataset.v === 'up'; if (up === !!(c.up || c.src)) return; if (up) c.src = P.stash['code.src']; else { P.stash['code.src'] = c.src; delete c.src; } c.up = up; again('cfrom', b.dataset.v); },
    cwhere: b => { P.cur.data.code.where = b.dataset.v; press(b); refresh(); show2(); },
    layout: b => layout(b.dataset.v),
    upload: b => { upField = b.dataset.f; input.click(); },
    focus: (b, e) => { if (!e.detail) return; const q = b.getBoundingClientRect(); setFocus(b, (e.clientX - q.left) / q.width * 100, (e.clientY - q.top) / q.height * 100); },   // detail 0 = Enter or Space, which has no place
    nophoto: b => { delete P.cur.data[b.dataset.f]; redo(b.dataset.f); },
    photo: b => { const { f, v, n } = b.dataset; P.cur.data[f] = { src: v, alt: n, focus: [50, 50] }; P.more = true; redo(f); P.more = false; box.querySelector(`.pgrid [data-v="${v}"]`)?.focus({ preventScroll: true }); },
    nopic: b => { const k = b.dataset.f, d = P.cur.data; if (whole(fieldOf(k), d[k])) d[k] = P.stash[`${k}.cut`] || []; else d[k].splice(b.dataset.i, 1); redo(k); },
    first: b => { const l = P.cur.data[b.dataset.f]; l.unshift(...l.splice(b.dataset.i, 1)); redo(b.dataset.f); },
    pic: b => {
      const { f, v, n } = b.dataset; if (whole(fieldOf(f), P.cur.data[f])) P.cur.data[f] = []; const l = P.cur.data[f] ||= [], at = l.findIndex(p => p.src === v);
      if (at < 0) addPic(P.cur, f, { src: v, alt: n }); else l.splice(at, 1);
      P.more = true; redo(f); P.more = false; box.querySelector(`.pgrid [data-v="${v}"]`)?.focus({ preventScroll: true });
    },
  };
  // leaving with unsaved changes: a draft saves itself, one that people can see asks first
  async function leave() {
    if (!dirty() || leaving) { leaving = false; return true; }
    if (P.saved && P.saved.on && !over(P.saved)) { leaving = true; P.err = 'You have changes that are not saved. Go back again to drop them.'; refresh(); $('ppE').scrollIntoView({ block: 'nearest' }); return false; }
    if (await save({ on: false })) { toast('Draft saved.'); return true; }
    leaving = true; return false;
  }
  for (const el of [box, stage]) el.addEventListener('click', e => { const b = e.target.closest('[data-a],[data-add],[data-cut]'); if (!b) return; if (b.dataset.add || b.dataset.cut) extra(b.dataset.add || b.dataset.cut, !!b.dataset.add); else clickAct[b.dataset.a]?.(b, e); });
  let tm = 0;
  box.addEventListener('input', e => {
    if (e.target.dataset.mf) {   // every picker on the page follows it
      e.stopImmediatePropagation(); const k = e.target.closest('[data-part]').dataset.part; P.place = e.target.value;
      for (const n of new Set([...box.querySelectorAll('[data-mf]')].map(m => m.closest('[data-part]').dataset.part))) { P.more = !!box.querySelector(`[data-part="${n}"] details[open]`); redo(n); P.more = false; }
      box.querySelector(`[data-part="${k}"] [data-mf]`)?.focus({ preventScroll: true }); return;
    }
    if (e.target.matches('[data-menu]')) {   // hand the picked price to the box above it, as if it had been typed
      e.stopImmediatePropagation(); const t = e.target, i = t.parentElement.querySelector('input.fi'); if (!t.value || !i) return;
      i.value = t.value; t.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    const t = e.target, c = P.cur; if (!c || t.closest('#ppT')) return; if (t.dataset.sw) return flip(t.dataset.sw, t.checked); leaving = false; P.err = '';
    if (t.dataset.r) { c[t.dataset.r] = t.value; drawCal(); }
    else if (t.dataset.i) c.data[t.dataset.f][t.dataset.i].alt = t.value;
    else if (t.dataset.s) {
      const v = c.data[t.dataset.f] ||= {};
      if (t.dataset.s === 'place') { v.web = t.value === 'web'; v.link = v.web ? '' : t.value; redo(t.dataset.f); box.querySelector(`[data-f="${t.dataset.f}"][data-s="${v.web ? 'link' : 'place'}"]`)?.focus(); }
      else v[t.dataset.s] = t.dataset.s === 'link' ? t.value.trim() : t.value;
    } else if (t.dataset.f) c.data[t.dataset.f] = t.value;
    if (t.dataset.f && !t.dataset.s && !t.dataset.i) counted(t.dataset.f);
    if (t.value) P.sample.delete(keyOf(t));   // someone's own words now, even if they are the same as the example
    refresh(); clearTimeout(tm); tm = setTimeout(() => show2(), 120);
  });
  addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });
  // opening the preview's pop-up takes the focus: give it back to the control in use
  addEventListener('blur', () => setTimeout(() => { const a = P.typing; if (a && frames.includes(document.activeElement) && performance.now() - P.typed < 900) a.focus({ preventScroll: true }); }));   // after the switch, or the keys still go to the preview
  document.addEventListener('focusin', e => { if (!frames.includes(e.target)) P.typing = e.target; });
  $('replay').addEventListener('click', () => { if (document.querySelector('.app.px')) EX?.replay(); else if (document.querySelector('.app.pp')) show2(true); });

  /* ---------- the Export panel ---------- */
  const EX = files && $('pxm') && exporter({ B, BASE, ICONS, toast, box: $('pxm'), stage: $('pxStage'), files, now: () => {
    const c = P.cur; if (!c) return null; const data = { id: 'export', type: c.type, ...plain(c) }, tint = TYPES[c.type].fields.find(f => f.kind === 'color')?.options.find(o => o[0] === c.data.color);
    // only what would leave a hole in the picture stops an export; where a button goes doesn't matter here
    return { id: c.id, title: title(c), data, art: c.data.art || '', face: tint?.[2] || '', paper: tint?.[0] === 'paper' || c.data.sign === 'light', need: missing(c.type, { ...plain(c), button: { label: '-', link: '#menu' }, button2: null }) };
  } });
  let asked = false;
  const firstLoad = () => { if (!asked) { asked = true; draw(); load(); } };
  onTab((on, tab) => { EX?.open(on && tab === 'export'); if (on && !asked) firstLoad(); else if (on && P.state === 'ready') fit(); });

  /* for Studio's start screen */
  return {
    load: firstLoad, state: () => P.state, signIn, leave, onList: f => { heard.push(f); },
    list: () => P.list.map(p => ({ ...p, title: title(p), status: status(p), label: LABEL[status(p)], days: p.start ? span(p) : '' })),
    layouts: () => Object.entries(TYPES).map(([id, t]) => ({ id, name: t.name, about: t.about, start: t.start })),
    open: id => { const p = P.list.find(q => q.id === id); if (p) open(p); return !!p; },
    create, current: () => P.cur?.id || '', close: () => { P.cur = P.saved = null; },   // close: the start screen has taken over, so changes that leave() let go are gone
    remove: async id => { await call(`popups/${id}`, { method: 'DELETE' }); P.list = P.list.filter(p => p.id !== id); if (P.cur?.id === id) P.cur = P.saved = null; draw(); told(); },
    // a copy starts as a draft with today as its first day
    duplicate: async id => {
      const p = P.list.find(q => q.id === id); if (!p) return null; const body = { type: p.type, name: [...`${title(p)} copy`].slice(0, 60).join(''), start: P.today, end: '', data: p.data, on: false, rev: 0 };
      const { popup } = await call(`popups/${newId()}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); P.list = [...P.list, popup]; if (!P.cur) draw(); told(); return popup.id;
    },
  };
}
