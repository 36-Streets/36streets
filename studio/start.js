import { fibers } from './fibers.js';
/* Studio's start screen and the Designs view (Billy, Dec 29): pick what to make, then start from scratch, from a template or
   from something saved. The Designs view (saved files + templates, as pictures or as a list) is one component, used on the
   start screen and in the editor's side panel. index.html owns the designs, the drawing and the navigation; this only shows them. */
export function start({ B, KEY, KINDS, ICONS, ago, match, killLogos, host, panel, designs, templates, cur, draw, popups, campaigns = () => null, store = () => '', act }) {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = n => `<span class="ic">${ICONS[n]}</span>`;
  const low = t => t.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());   // "TV promos" keeps its capitals
  const kinds = Object.keys(KINDS).filter(k => (k !== 'popup' || B.popups) && (k !== 'campaign' || B.campaigns));
  let look = localStorage.getItem(KEY + ':dview') === 'list' ? 'list' : 'grid';

  /* ---------- what there is to show ---------- */
  const pops = () => (popups()?.list() || []).map(p => ({ src: 'popup', id: p.id, kind: 'popup', name: p.title, t: p.t || 0, note: p.label, status: p.status, pop: p }));
  const camps = () => (campaigns()?.list() || []).map(c => ({ src: 'campaign', id: c.id, kind: 'campaign', name: c.title, t: c.t || 0, note: c.signups ? `${c.label}, ${c.signups} sign-up${c.signups > 1 ? 's' : ''}` : c.label, status: c.status, camp: c }));
  const site = { popup: popups, campaign: campaigns };   // kept on the website by an editor of their own
  const saved = k => [...designs().map(d => ({ src: 'design', id: d.id, kind: d.type || 'menu', name: d.name, t: d.t })), ...pops(), ...camps()]
    .filter(x => !k || x.kind === k).sort((a, b) => b.t - a.t);
  const ready = k => templates().filter(x => !k || x.kind === k).map(x => ({ src: 'tpl', id: x.id, kind: x.kind, name: x.name, note: x.about, tpl: x }));

  /* ---------- pictures: drawn one at a time after the page is up, and pop-ups only while they are on screen ---------- */
  let jobs = [], busy = 0;
  const run = () => { const j = jobs.shift(); if (!j) { busy = 0; return; } if (j[0].isConnected) { paint(...j); glow?.settle(); } busy = setTimeout(run); };
  const queue = (el, x, w, h, o) => { jobs.push([el, x, w, h, o]); busy ||= setTimeout(run); };
  function paint(el, x, w, h, o = {}) {
    if (el.firstChild) { if (!o.again || x.kind === 'popup') return; killLogos(el); el.innerHTML = ''; }
    if (x.kind === 'campaign') { el.style.cssText = `width:${w}px;height:${Math.round(o.fmt ? h : w * .625)}px`; el.innerHTML = path((x.camp || x.tpl).data); return; }
    if (x.kind === 'popup') { el._pop = x.pop || x.tpl; el.classList.add('pth'); el.style.cssText = `width:${w}px;height:${Math.round(o.fmt ? h : w * .625)}px`; seen.observe(el); return; }
    try { const f = draw(el, x.src === 'design' ? x.id : x.tpl.state, w, h, o); const n = el.closest('[data-id]')?.querySelector('.dfm'); if (n) n.textContent = f; } catch (e) { console.error(e); }
  }
  // a campaign's picture: its first promos as cards on a line
  const path = d => { const l = (d?.promos || []).slice(0, 3), at = l.length < 3 ? [[18, 26], [68, 26]] : [[18, 26], [68, 9], [68, 45]], n = Math.max(1, l.length);
    return `<svg class="cth" viewBox="0 0 128 80" aria-hidden="true"><path d="M8 39h10${n < 3 ? `M50 39h18${n > 1 ? 'M100 39h20' : ''}` : 'M50 39c10 0 8-17 18-17M50 39c10 0 8 19 18 19M100 22h20M100 58h20'}"/><circle cx="8" cy="39" r="4"/>${at.slice(0, n).map(([x, y], i) => `<rect x="${x}" y="${y}" width="32" height="26" rx="5"/>${l[i]?.pic ? `<image href="${esc(l[i].pic)}" x="${x + 3}" y="${y + 2}" width="26" height="22"/>` : ''}`).join('')}</svg>`; };
  const seen = new IntersectionObserver(l => l.forEach(({ target: el, isIntersecting: on }) => {
    if (!el.isConnected) { seen.unobserve(el); return; }
    if (!on) { el.innerHTML = ''; return; }
    if (el.firstChild) return;
    const f = document.createElement('iframe'), w = el.clientWidth; f.width = 1280; f.height = 800; f.tabIndex = -1; f.inert = true; f.title = ''; const s = w / 1280 * 1.12; f.style.transform = `translate(${(w - 1280 * s) / 2}px,${(el.clientHeight - 800 * s) / 2}px) scale(${s})`;   // a little closer than the page itself
    f.src = new URL(B.popups.preview, document.baseURI).href;
    f.addEventListener('load', () => { glow?.settle(); f.contentWindow.postMessage({ popup: { id: 'preview', type: el._pop.type, ...el._pop.data }, animate: false }, location.origin);
      setTimeout(() => { try { f.contentDocument.getAnimations().forEach(a => a.pause()); } catch {} f.classList.add('on'); }, 250); });   // a still: a page of moving pop-ups is heavy on a tablet
    el.append(f);
  }), { rootMargin: '120px' });

  /* ---------- the Designs view ---------- */
  const views = [];
  function browser(at, o) {   // o: {kind: fixed kind, tabs: Saved/Templates, filter: starting kind, wide}
    const el = document.createElement('div'); el.className = 'dv'; at.replaceChildren(el);   // a fresh element, so listeners never pile up
    const V = { el, o, tab: 'saved', kind: o.kind || o.filter || '', q: '', ren: null };
    el.innerHTML = `<div class="dv-bar">
        ${o.head ? `<h2 tabindex="-1">${esc(o.head)}</h2>` : ''}
        ${o.tabs ? `<div class="seg dv-tab" role="group" aria-label="Show"><button type="button" data-v="saved">Saved</button><button type="button" data-v="tpl">Templates</button></div>` : ''}
        <label class="psrch"><span class="ic">${ICONS.search}</span><input type="search" class="psi" placeholder="Search" aria-label="Search designs" autocomplete="off" spellcheck="false"></label>
        <div class="seg dv-look" role="group" aria-label="View"><button type="button" data-v="grid" aria-label="Pictures" data-tip="Pictures">${ic('lcards')}</button><button type="button" data-v="list" aria-label="List" data-tip="List">${ic('rows')}</button></div></div>
      ${o.kind ? '' : `<div class="chips dv-kind" role="group" aria-label="Type"><button type="button" data-v="">All</button>${kinds.map(k => `<button type="button" data-v="${k}">${esc(KINDS[k].many)}</button>`).join('')}</div>`}
      <div class="dv-note" hidden></div><div class="dv-list"></div>`;
    V.list = el.querySelector('.dv-list');
    el.addEventListener('click', e => {
      const b = e.target.closest('button'), c = e.target.closest('[data-id]'); if (!b && !c) return;
      const seg = b?.parentNode;
      if (seg?.matches('.dv-tab')) { V.tab = b.dataset.v; fill(V); }
      else if (seg?.matches('.dv-look')) { look = b.dataset.v; try { localStorage.setItem(KEY + ':dview', look); } catch {} views.forEach(fill); }
      else if (seg?.matches('.dv-kind')) { V.kind = b.dataset.v; fill(V); }
      else if (b?.dataset.a === 'signin') popups()?.signIn();
      else if (b?.dataset.a === 'signin2') act.signIn();
      else if (b?.matches('.dmore')) more(V, b, c.dataset);
      else if (c && !e.target.closest('.dren')) pick(c);
    });
    el.querySelector('[type=search]').addEventListener('input', e => { V.q = e.target.value; sift(V); });
    el.querySelector('[type=search]').addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.value) { e.stopPropagation(); e.target.value = V.q = ''; sift(V); } });
    const done = (t, keep) => { if (!V.ren) return; const id = V.ren; V.ren = null; if (keep && t.value.trim()) act.rename(id, t.value.trim()); fill(V); };
    V.list.addEventListener('keydown', e => { if (!e.target.matches('.dren')) return; if (e.key === 'Enter') done(e.target, true); if (e.key === 'Escape') { e.stopPropagation(); done(e.target, false); } });
    V.list.addEventListener('focusout', e => { if (e.target.matches('.dren')) done(e.target, true); });
    views.push(V); fill(V); return V;
  }
  function fill(V) {
    if (!V.el.isConnected) return;
    for (const [s, v] of [['.dv-tab', V.tab], ['.dv-look', look], ['.dv-kind', V.kind]]) V.el.querySelectorAll(`${s} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    const l = V.tab === 'tpl' ? ready(V.kind) : saved(V.kind), list = look === 'list', [w, h] = list ? [72, 48] : V.o.wide ? [236, 150] : [132, 96];
    V.list.querySelectorAll('.dth').forEach(killLogos);
    V.list.className = `dv-list ${list ? 'rows' : 'cards'}${V.o.wide ? ' wide' : ''}`;
    V.list.innerHTML = l.map((x, i) => `<div class="dcard${x.id === cur() ? ' cur' : ''}" data-src="${x.src}" data-id="${esc(x.id)}" style="--i:${Math.min(i, 12)}">
      <button type="button" class="dopen" aria-label="${x.src === 'tpl' ? 'Start from' : 'Open'} ${esc(x.name)}"${x.id === cur() ? ' aria-current="true"' : ''}><span class="dth"></span></button>
      <div class="dtx">${V.ren === x.id ? `<input class="fi dren" maxlength="60" value="${esc(x.name)}" aria-label="Name">` : `<b class="dn">${esc(x.name)}</b>`}
        <small>${[V.kind ? '' : esc(KINDS[x.kind].n), x.note ? `<span class="${x.status ? `dst ${esc(x.status)}` : ''}">${esc(x.note)}</span>` : x.kind === 'popup' ? '' : '<span class="dfm"></span>', x.t ? ago(x.t) : ''].filter(Boolean).join(' · ')}</small></div>
      ${x.src === 'tpl' ? '' : `<button type="button" class="ib dmore" aria-label="More for ${esc(x.name)}" aria-haspopup="menu">${ic('dots')}</button>`}</div>`).join('');
    const room = Math.min(w, V.list.querySelector('.dopen')?.clientWidth || w);   // a phone's cards are narrower
    l.forEach((x, i) => queue(V.list.children[i].querySelector('.dth'), x, room, h));
    const inp = V.list.querySelector('.dren'); if (inp) { inp.focus(); inp.select(); }
    sift(V);
  }
  function sift(V) {
    const q = V.q.trim(); let n = 0;
    for (const c of V.list.children) { const ok = match(q, c.querySelector('.dtx').textContent + (c.querySelector('.dren')?.value || '')); c.classList.toggle('fhide', !ok); n += ok; }
    const note = V.el.querySelector('.dv-note'), own = V.kind in site, st = V.tab === 'saved' && (!V.kind || own) && B.popups ? (site[V.kind] || popups)()?.state() || 'loading' : 'ready', what = V.kind === 'campaign' ? 'Campaigns' : V.kind || !B.campaigns ? 'Pop-ups' : 'Pop-ups and campaigns', many = V.kind ? low(KINDS[V.kind].many) : 'designs';
    const door = { out: `${what} are kept on the website. <button type="button" data-a="signin">Sign in to see them</button>`, setup: `${what} will show here once the website’s Studio sign-in is set up.`, error: 'The website did not answer, so what is kept there is missing here. Reload to try again.' }[st] || '';
    const ds = V.tab === 'saved' && !own ? store() : '', both = !V.kind && st === ds;   // the same sign-in, so one note for both
    const mine = { out: `${n ? 'These are the ones on this device. ' : ''}<button type="button" data-a="signin2">Sign in to see everything on the website</button>`, setup: 'Designs stay on this device until the website’s Studio sign-in is set up.', offline: 'No connection, so other people’s latest changes may be missing.', error: 'The website did not answer, so other people’s latest changes may be missing.' }[ds] || '';
    const none = n ? '' : (st === 'loading' && own) || (ds === 'loading' && !q) ? 'Loading…' : q ? 'Nothing matches.' : door && own ? '' : V.tab === 'tpl' ? `No templates for ${many} yet.` : `No saved ${many} yet.`;
    const l = [none, mine, both && mine ? '' : door].filter(Boolean); note.innerHTML = l.map(t => `<p>${t}</p>`).join(''); note.hidden = !l.length;
  }
  const pick = c => {
    const { src, id } = c.dataset, th = c.querySelector('.dth').firstElementChild;
    if (src === 'design') act.open(id, th); else if (src === 'popup') act.openPopup(id); else if (src === 'campaign') act.openCampaign(id); else act.create(templates().find(t => t.id === id), th);
  };

  /* ---------- the ... menu ---------- */
  const m = document.createElement('div'); m.className = 'addm'; m.popover = 'auto'; m.setAttribute('role', 'menu'); document.body.append(m);
  let on = null;
  function more(V, b, { id, src }) {
    const p = site[src]?.(), can = src === 'design' ? ['rename', 'dup', 'del'] : ['dup', 'del'].filter(k => p?.[{ dup: 'duplicate', del: 'remove' }[k]]), T = { rename: ['edit', 'Rename'], dup: ['copy', 'Duplicate'], del: ['bin', 'Delete'] };
    if (on?.b === b && m.matches(':popover-open')) { m.hidePopover(); return; }
    m.innerHTML = can.map(k => `<button type="button" role="menuitem" data-m="${k}">${ic(T[k][0])}<span>${T[k][1]}</span></button>`).join('');
    on = { V, b, id, src }; const r = b.getBoundingClientRect(); m.style.left = `${Math.max(8, r.right - 190)}px`; m.style.top = `${Math.min(innerHeight - can.length * 40 - 20, r.bottom + 6)}px`; m.showPopover(); m.firstElementChild?.focus();
  }
  m.addEventListener('keydown', e => { if (!/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault(); const l = [...m.children]; l[(l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].focus(); });
  m.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !on) return; const { V, id, src } = on, k = b.dataset.m;
    if (src in site && k === 'del' && !b.dataset.sure) {   // no undo for these: they leave the website's own list
      b.dataset.sure = 1; const x = saved(src).find(x => x.id === id); b.lastChild.textContent = x?.status === 'live' ? 'On the site now. Delete?' : x?.camp?.signups ? 'Delete its sign-ups too?' : 'Tap again to delete'; return;
    }
    m.hidePopover();
    if (k === 'rename') { V.ren = id; fill(V); }
    else if (src in site) { try { await site[src]()[k === 'del' ? 'remove' : 'duplicate'](id); } catch (err) { act.say(err.code === 'signed_out' ? 'Your sign-in ran out. Reload to sign in again.' : err.code === 'full' ? 'There is no room for more. Delete some old ones first.' : 'The website could not do that. Try again in a moment.'); } }
    else { act[k](id); refresh(); }
  });

  /* ---------- the start screen ---------- */
  /* It opens on one question, what to make. Saved work is on the other side of the toggle (Billy, Dec 30). A place is '' (the
     question), a kind (how to start one), 'saved', or 'saved=<kind>'. */
  let glow;   // the moving background, made the first time the start screen shows
  const back = v => { if (v && (glow === undefined || glow?.lost)) { try { glow = fibers(); } catch (e) { glow = null; } } if (v && glow) host.prepend(glow.el); glow?.run(v); };
  let page = '', last = '';   // last: the side of the toggle someone came from
  function home(place = '') {
    page = place || ''; host.querySelectorAll('.dth').forEach(killLogos); jobs = []; views.length = 0; if (panel.firstChild) panel.innerHTML = '';
    const load = page.startsWith('saved'), kind = load ? '' : page, K = KINDS[kind], tpl = ready(kind); if (!kind) last = load ? 'saved' : '';
    host.classList.toggle('st-ask', !page);
    const mode = `<div class="seg st-mode" role="group" aria-label="Start with">${[['', 'Create new'], ['saved', 'Open saved']].map(([v, n]) => `<button type="button" data-go="${v}" aria-pressed="${load === !!v}">${n}</button>`).join('')}</div>`;
    host.innerHTML = kind ? `<div class="st-in"><div class="st-top"><button type="button" class="st-back" data-go="">${ic('left')}Start</button><h2 tabindex="-1">${esc(K.make)}</h2></div>
        <div class="st-new" style="--n:${Math.min(5, Math.max(4, tpl.length + 1))}"><button type="button" class="st-card st-blank" data-new><span class="st-art">${ic('plus')}</span><b>Start from scratch</b><small>${esc(K.scratch)}</small></button>
          ${tpl.map((x, i) => `<button type="button" class="st-card" data-tpl="${esc(x.id)}" style="--i:${i + 1}"><span class="st-art"><span class="dth"></span></span><b>${esc(x.name)}</b><small>${esc(x.note || '')}</small></button>`).join('')}</div></div>`
      : load ? `<div class="st-in">${mode}<section class="st-lib"></section></div>`
      : `<div class="st-in">${mode}<div class="st-q"><h2 tabindex="-1">What are you making?</h2>
        <div class="st-kinds"${kinds.length > 4 ? ' data-odd' : ''}>${kinds.map((k, i) => `<button type="button" class="st-card" data-go="${k}" style="--i:${i}"><span class="st-art"><span class="dth"></span></span><b>${esc(KINDS[k].n)}</b><small>${esc(KINDS[k].about)}</small></button>`).join('')}</div></div></div>`;
    back(!kind);   // behind both sides of the toggle
    if (load) { browser(host.querySelector('.st-lib'), { filter: page.slice(6), wide: true, tabs: true, head: 'Designs' }); return; }
    art();
  }
  function art(again) {   // the pictures on the tiles; again: over the ones already there
    const kind = page, tpl = ready(kind);
    const w = host.querySelector('.st-art')?.clientWidth || 260;
    if (kind) host.querySelectorAll('[data-tpl]').forEach((b, i) => queue(b.querySelector('.dth'), tpl[i], w - 28, w * .625 - 24, { again }));
    else host.querySelectorAll('.st-kinds [data-go]').forEach(b => { const x = ready(b.dataset.go)[0]; if (x) queue(b.querySelector('.dth'), x, w, w * .5625, { fmt: 'tv', live: b.dataset.go === 'bumper', again }); });
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('.st-card, .st-back, .st-mode button'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
    if ('go' in b.dataset) act.go(b.dataset.go || null);
    else act.create('new' in b.dataset ? { kind: page } : templates().find(t => t.id === b.dataset.tpl), b.querySelector('.dth')?.firstElementChild);
  });
  let side = null;
  function inPanel(kind) {   // the editor's Designs panel: opens on the kind being edited
    if (side?.o.filter !== kind || !views.includes(side)) { views.length = 0; side = browser(panel, { filter: kind, tabs: true }); } else fill(side);
  }
  const prices = () => { if (!host.hidden && !page.startsWith('saved')) art(true); };   // the menu's prices changed after the tiles were drawn
  const refresh = () => views.forEach(fill);
  let rw = 0; addEventListener('resize', () => { clearTimeout(rw); const w0 = innerWidth; rw = setTimeout(() => { if (!host.hidden && w0 !== home.w) { home.w = w0; home(page); } }, 250); });
  return { home, leave: () => back(false), last: () => last, inPanel, refresh, prices, notes: () => views.forEach(V => V.el.isConnected && sift(V)), thumb: id => host.querySelector(`.dcard[data-id="${CSS.escape(id)}"] .dth`), paintNow: id => { const at = jobs.findIndex(j => j[1].id === id && j[0].closest('.dcard')); if (at >= 0) { const [j] = jobs.splice(at, 1); paint(...j); } } };
}
