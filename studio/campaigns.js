/* Studio's campaign editor (Billy, Dec 31): promos written as a sentence with blanks, put in an order on a canvas of cards and
   lines, with the homepage beside it showing the selected card. popup/campaign.js says what a campaign is; the website keeps them
   (worker/campaigns.js), and popup/hero.js shows the live one to visitors.
   It lives in a shadow root, so its short class names and Studio's never meet. Loaded by index.html when the brand pack has `campaigns`. */
export async function start({ B, ITEMS, ICONS, toast, title: titleBar, signIn }) {
const C = B.campaigns, M = await import(new URL(C.fields, document.baseURI)), BL = { ...M.BLANKS, qty: M.BLANKS.q };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), clone = o => JSON.parse(JSON.stringify(o)), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = { if: svg('<path d="M3 12h6m0 0c5 0 4-6 9-6h3M9 12c5 0 4 6 9 6h3"/>'), mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.500 6.500L20.500 7"/>'), tag: svg('<path d="M4 5v6.200a2 2 0 0 0 .6 1.400l7.300 7.300a2 2 0 0 0 2.800 0l5.200-5.200a2 2 0 0 0 0-2.800L12.600 4.600a2 2 0 0 0-1.400-.6H5a1 1 0 0 0-1 1Z"/><path d="M8.500 8.500h.01"/>'),
  horn: svg('<path d="M4 10v4a1 1 0 0 0 1 1h3l8 4V5L8 9H5a1 1 0 0 0-1 1Zm16-.500a4 4 0 0 1 0 5"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), steps: svg('<rect x="3" y="9" width="6" height="6" rx="1.500"/><rect x="15" y="3.500" width="6" height="6" rx="1.500"/><rect x="15" y="14.500" width="6" height="6" rx="1.500"/><path d="M9 12h3m3-5.500h-1a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h1"/>'), site: svg('<rect x="3" y="4.500" width="18" height="15" rx="2"/><path d="M3 9.500h18M6.500 7h.01M9.500 7h.01"/>'), back: svg('<path d="m14.500 6-6 6 6 6"/>') };

/* ---------- the page, in its own root ---------- */
const host = document.getElementById('campaign'), root = host.attachShadow({ mode: 'open' }), $ = i => root.getElementById(i), url = p => new URL(p, document.baseURI).href;
root.innerHTML = `<link rel="stylesheet" href="${url('campaigns.css')}"><link rel="stylesheet" href="${url('toggle.css')}"><link rel="stylesheet" href="${url(C.css)}">
<main id="app">
<nav class="rail" id="rail" aria-label="Campaign panels"><button type="button" data-rail="promos"><span>${I.tag}</span>Promos</button><button type="button" data-rail="steps"><span>${I.steps}</span>Steps</button><button type="button" data-rail="site"><span>${I.site}</span>Website</button></nav>
<section class="cv" id="cv" aria-label="Campaign canvas">
  <div class="wo" id="wo"><svg id="sv" aria-hidden="true"></svg></div>
  <div class="cb"><button class="gh" id="tidy" type="button">Tidy up</button><button class="gh" id="undo" type="button">Undo</button><button class="gh" id="zo" type="button" aria-label="Zoom out">−</button><button class="gh" id="zi" type="button" aria-label="Zoom in">+</button></div>
  <div class="ac"><div class="ab" id="acts"></div><p class="er" id="err" role="alert" hidden></p></div>
  <p class="hint">Tap a card to see it in the preview. Drag one onto a line to put it there, or drag from a dot to draw your own line.</p>
  <div class="sim" id="sim"><div class="sh"><div><b id="sv1"></b><small id="sv2"></small></div><button class="gh" id="dev" type="button">Phone</button><button class="gh" id="big" type="button">Bigger</button></div><div class="fr" id="fr"><iframe id="site" title="Homepage preview"></iframe><div class="ov" id="ov" hidden></div></div><div class="sb" id="sb"></div></div>
</section>
<section class="pan" id="pan" aria-label="Promos and settings"></section>
</main>`;
host.addEventListener('keydown', e => e.stopPropagation());   // Studio's own shortcuts belong to its designs

/* ---------- state ---------- */
let S = { tab: 'steps', logo: 'corner', promos: [], nodes: [{ id: 's', t: 'start' }] }, open = null, hist = [], V = { x: 30, y: 90, z: .8 }, live = false, drag = null, T = {}, device = 'desk', trail = [], ended = false, browse = false, place = null, fly = false, shown = '', filter = '';
// what the website has, and the one that is open here: cur = { id, name }, saved = its copy on the website
const R = { state: 'loading', list: [], today: '', notice: null, signups: {}, cur: null, saved: null, was: '', busy: false, err: '', sure: '', people: null, note: null };
const dataOf = () => ({ nodes: S.nodes, promos: S.promos, logo: S.logo }), dirty = () => !!R.cur && JSON.stringify([R.cur.name, dataOf()]) !== R.was;
const keep = () => { R.sure = ''; R.err = ''; leaving = false; acts(); };
const mark = () => { hist.push(clone(S)); if (hist.length > 60) hist.shift(); $('undo').disabled = false; };
const N = id => S.nodes.find(n => n.id === id), P = id => S.promos.find(p => p.id === id), nid = () => 'x' + Math.random().toString(36).slice(2, 8);
const { gives, need, sum, auto, cond } = M, outs = n => M.outs(n, n.t === 'promo' && P(n.p));
const pic = p => p || '', signer = () => S.promos.find(p => p.act === 'signup' && !p.news), codeOf = p => p.act === 'held' && !p.news ? signer() && M.codeOf(signer()) : M.codeOf(p);   // a reminder shows the code from the sign-up
const ticket = p => codeOf(p) ? `<div class="cpn">${SitePopup.code.html({ ...codeOf(p) }, url('../')).replaceAll('<button', '<span').replaceAll('</button', '</span')}</div>` : '', ink = () => root.querySelectorAll('.cpn .p-tix').forEach(x => SitePopup.code.draw(x));

/* ---------- the preview follows the selected card; its choices lead on to the next one ---------- */
const spot = () => open && N(open) || (open ? null : N('s')), title = n => !n ? 'the logo intro' : n.t === 'promo' ? P(n.p).name : n.t === 'if' ? cond(n) : n.t === 'mail' ? 'Send an email' : 'Someone visits the site';
/* the lines from the start to a card, shortest way */
function way(id) { const from = { s: null }, q = ['s']; while (q.length) { const n = N(q.shift()); if (n.id === id) break; for (const [k] of outs(n)) if (n[k] && N(n[k]) && !(n[k] in from)) { from[n[k]] = n.id + k; q.push(n[k]); } } const t = []; for (let i = id; from[i]; i = from[i].slice(0, -1)) t.unshift(from[i]); return t; }
const holds = () => { let i = 's'; for (const e of trail) { if (e.slice(0, -1) !== i || !N(i)) return false; i = N(i)[e.slice(-1)]; } return ended ? !i : i === (open || 's'); };
function pick(id, { via, stay, top = true } = {}) { open = id === 's' ? null : id; ended = browse = fly = false; place = null; if (via) trail.push(via); else trail = open && N(open) ? way(open) : []; if (!open) S.tab = 'steps'; nodes(); panel(top); play(!!via); if (!stay) follow(); }
function choose(k) { const n = spot(); if (!n) return; const e = n.id + k; if (N(n[k])) return pick(n[k], { via: e }); trail.push(e); open = null; ended = true; browse = fly = false; place = null; S.tab = 'steps'; nodes(); panel(true); play(true); }
function back() { const e = trail.pop(); if (!e) return; const i = e.slice(0, -1); open = i === 's' ? null : i; ended = browse = fly = false; place = null; if (!open) S.tab = 'steps'; nodes(); panel(true); play(false); follow(); }
const onCard = () => { const n = spot(); return ended ? null : n ? n.t === 'promo' && P(n.p) : P(open.slice(2)); };
/* play: true brings it in with its motion, false updates it in place; either way only when something changed */
const send = (play, force) => {
  if (!live) return; const p = onCard(), c = p && codeOf(p), n = R.note ? (R.note.on ? R.note.text : '') : R.notice?.text || '', at = p && S.nodes.find(x => x.p === p.id);
  const m = { camp: 'show', step: p ? { ...M.show(p, true), ...(p.act === 'signup' && !p.news ? { code: null } : c && { code: c }) } : null, code: c || null, mailed: !!at && N(at.a)?.t === 'mail', logo: S.logo, notice: n }, k = JSON.stringify(m);
  if (k === shown && !force) return; shown = k; $('site').contentWindow.postMessage({ ...m, play }, location.origin);
};
const mailFrom = m => P(S.nodes.find(n => n.t === 'promo' && n.a === m.id && P(n.p).act === 'signup' && !P(n.p).news)?.p) || signer() || S.promos[0];
const letter = n => { const p = mailFrom(n); return `<div class="ltr"><div class="hd"><b>${esc(n.subject || 'No subject yet')}</b><span>From 36 Streets</span></div>${p ? M.mailHtml(n, p, location.origin) : ''}</div>`; };
function tell() {
  const n = spot(), p = onCard(), t = ended ? '' : n?.t;
  $('sv1').textContent = ended ? 'End of this path' : p ? p.name : title(n); $('sv2').textContent = ended ? 'The normal logo intro plays' : p ? (p.as === 'pop' ? 'Pop-up on the homepage' : 'In the hero on the homepage') : t === 'mail' ? 'Email to people who signed up' : t === 'if' ? 'Visitors don’t see this step' : 'Choose a card, or walk through it here';
  const o = $('ov'), h = t === 'mail' ? letter(n) : t === 'if' ? `<div class="ask"><span class="th k">${I.if}</span><b>${cond(n)}</b><p>Nothing shows here. Choose an answer to follow that line.</p></div>` : ''; if (o._h !== h) { o.innerHTML = h; o._h = h; } o.hidden = !h; $('dev').hidden = !!h;
  const go = (k, l, to, c) => `<button class="${c} ch" type="button" data-go="${k}"><b>${esc(l)}</b><small>${esc(to)}</small></button>`, to = k => 'then ' + (N(n[k]) ? title(N(n[k])) : 'the logo intro');
  $('sb').innerHTML = (trail.length ? `<button class="gh bq" type="button" data-prev aria-label="Back one step">${I.back}</button>` : '') + (ended ? '<button class="go ch" type="button" data-over><b>Start over</b><small>Back to the first step</small></button>' : !n ? '<p>Not in this campaign yet.</p>' : n.t === 'start' ? go('a', 'Walk through it', 'First: ' + title(N(n.a)), 'go') : n.t === 'mail' ? go('a', 'Next', to('a'), 'go') : outs(n).map(([k, l], i) => go(k, l, to(k), i || n.t === 'if' ? 'gh' : 'go')).join(''));
}
function play(anim) { if (!holds()) { ended = false; trail = open && N(open) ? way(open) : []; } lines(); tell(); run(anim); send(true); }
const follow=()=>{const n=spot(),c=$('cv');if(!n||ended)return;const sm=$('sim'),w=c.clientWidth,H0=c.clientHeight,x=V.x+n.x*V.z,y=V.y+n.y*V.z,ww=W(n)*V.z,hh=H(n)*V.z,under=x+ww>sm.offsetLeft-10&&y+hh>sm.offsetTop-10;let tx=V.x,ty=V.y;if(x<16||x+ww>w-50)tx=Math.min(w*.42,w-ww-20)-n.x*V.z;if(y<118||y+hh>H0-16||under||tx!==V.x)ty=Math.min(y<118?1e9:y,Math.max(124,sm.offsetTop-hh-24))-n.y*V.z;if(y<118)ty=Math.max(124,Math.min(H0*.3,sm.offsetTop-hh-24))-n.y*V.z;if(tx===V.x&&ty===V.y)return;const a=V.x,b=V.y,t0=performance.now(),f=t=>{if(drag)return;const q=still?1:Math.min(1,(t-t0)/450),k=q<.5?2*q*q:1-(-2*q+2)**2/2;V.x=a+(tx-a)*k;V.y=b+(ty-b)*k;view();if(q<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
/* a dot runs along the line just taken */
let rafid=0;function run(anim){cancelAnimationFrame(rafid);const d=$('dot');if(!d)return;d.style.display='none';if(!anim||still)return;const e=root.querySelector(`[data-e="${trail.at(-1)}"]`);if(!e)return;const L=e.getTotalLength(),t0=performance.now(),D=Math.min(700,260+L*.6);
 const f=t=>{let k=Math.min(1,(t-t0)/D);k=k<.5?2*k*k:1-(-2*k+2)**2/2;const c=$('dot'),q=e.getPointAtLength(k*L);if(!c)return;c.style.display='';c.setAttribute('cx',q.x);c.setAttribute('cy',q.y);if(t-t0<D)rafid=requestAnimationFrame(f);else c.style.display='none'};rafid=requestAnimationFrame(f)}

/* ---------- canvas ---------- */
const el=id=>root.querySelector(`[data-n="${id}"]`),H=n=>el(n.id)?.offsetHeight||110,W=n=>n.t==='start'?150:224;
const reach=()=>{const r=new Set(),go=i=>{const n=N(i);if(!n||r.has(i))return;r.add(i);go(n.a);go(n.b)};go('s');return r};
function nodes(){const r=reach();root.querySelectorAll('.nd').forEach(e=>{if(!N(e.dataset.n))e.remove()});
 S.nodes.forEach(n=>{let e=el(n.id);if(!e){e=document.createElement('div');e.dataset.n=n.id;e.tabIndex=0;e.setAttribute('role','button');$('wo').append(e)}
 const p=n.t==='promo'&&P(n.p),head=n.t==='start'?`<div><b>Someone visits the site</b></div>`:p?`<span class="th"><img src="${pic(p.pic)}" alt=""></span><div><b>${esc(p.name)}</b><small>${esc(sum(p))}</small></div>`:n.t==='if'?`<span class="th k">${I.if}</span><div><b>${cond(n)}</b><small>If this, then that</small></div>`:`<span class="th m">${I.mail}</span><div><b>Send an email</b><small>${esc(n.subject)}</small></div>`;
 e.className=`nd${n.t==='start'?' st':''}${open===n.id||n.t==='start'&&!open&&!ended?' sel':''}${r.has(n.id)?'':' off'}${e.classList.contains('ani')?' ani':''}${e.classList.contains('mv')?' mv':''}`;
 const html=`<div class="nh">${head}</div>${outs(n).map(([k,l],i)=>`<div class="ou" data-o="${k}">${p&&!i?`<em>${n.n} visit${n.n>1?'s':''}</em>`:''}${!r.has(n.id)&&!i?'<em>Not connected</em>':''}${l}<button class="po${n[k]?' ful':''}" type="button" data-port="${k}" aria-label="Draw a line from ${esc(l||'here')}"></button></div>`).join('')}`;
 if(e._h!==html){e.innerHTML=html;e._h=html}e.style.left=(n.x||0)+'px';e.style.top=(n.y||0)+'px'})}
const at=(n,k)=>{const e=el(n.id),o=e&&e.querySelector(`[data-o="${k}"]`);return[n.x+W(n),n.y+(n.t==='start'?H(n)/2:o?o.offsetTop+15:60)]},into=n=>[n.x,n.y+34];
function route(n,k,m,lane){const[x1,y1]=at(n,k),[x2,y2]=into(m),d=Math.max(46,Math.min(140,Math.abs(x2-x1)*.5));const btw=S.nodes.filter(o=>o!==n&&o!==m&&o.x+W(o)>x1+20&&o.x<x2-20);
 const hit=btw.some(o=>{for(let t=.1;t<1;t+=.1){const u=1-t,x=u**3*x1+3*u*u*t*(x1+d)+3*u*t*t*(x2-d)+t**3*x2,y=(u**3+3*u*u*t)*y1+(3*u*t*t+t**3)*y2;if(x>o.x-6&&x<o.x+W(o)+6&&y>o.y-6&&y<o.y+H(o)+6)return true}return false});
 if(!hit)return`M${x1} ${y1}C${x1+d} ${y1} ${x2-d} ${y2} ${x2} ${y2}`;
 const lo=Math.max(...btw.map(o=>o.y+H(o)))+26+lane.i++*16,r=54;return`M${x1} ${y1}C${x1+r} ${y1} ${x1+r*.4} ${lo} ${x1+r*1.7} ${lo}L${x2-r*1.7} ${lo}C${x2-r*.4} ${lo} ${x2-r} ${y2} ${x2} ${y2}`}
function lines(){const lane={i:0},on=new Set(trail);let h='';S.nodes.forEach(n=>outs(n).forEach(([k])=>{const m=N(n[k]);if(m)h+=`<path class="wi${on.has(n.id+k)?' on':''}${T.edge===n.id+k?' drop':''}" data-e="${n.id+k}" d="${route(n,k,m,lane)}"/>`}));
 if(T.line)h+=`<path class="wi on" d="M${T.line}"/>`;const dot=$('dot');$('sv').innerHTML=h+`<circle id="dot" r="9" cx="${dot?.getAttribute('cx')||0}" cy="${dot?.getAttribute('cy')||0}" style="display:${dot?dot.style.display:'none'}"/>`}
const view=()=>{$('wo').style.transform=`translate(${V.x}px,${V.y}px) scale(${V.z})`;$('cv').style.backgroundPosition=`${V.x}px ${V.y}px`;$('cv').style.backgroundSize=`${24*V.z}px ${24*V.z}px`};
function tidy(anim=true){const dep={},seen=new Set();const go=(i,d)=>{const n=N(i);if(!n||d>40)return;if((dep[i]??-1)>=d)return;dep[i]=d;go(n.a,d+1);go(n.b,d+1)};go('s',0);
 let leaf=0;const row={};const pl=i=>{if(seen.has(i))return;seen.add(i);const n=N(i),ks=[...new Set([n.a,n.b])].filter(c=>c&&N(c)&&!seen.has(c));const r=ks.map(c=>{pl(c);return row[c]}).filter(x=>x!=null);row[i]=r.length?r.reduce((a,b)=>a+b)/r.length:leaf++};pl('s');
 const col={};Object.keys(dep).forEach(i=>(col[dep[i]]??=[]).push(i));Object.values(col).forEach(c=>{c.sort((a,b)=>row[a]-row[b]);for(let i=1;i<c.length;i++)if(row[c[i]]<row[c[i-1]]+1)row[c[i]]=row[c[i-1]]+1});
 let max=0;S.nodes.forEach(n=>{if(dep[n.id]!=null){n.x=dep[n.id]?dep[n.id]*292-74:0;n.y=row[n.id]*172+(n.t==='start'?8:0);max=Math.max(max,n.y)}});let k=0;S.nodes.forEach(n=>{if(dep[n.id]==null){n.x=218+k++*260;n.y=max+230}});
 if(anim){root.querySelectorAll('.nd').forEach(e=>e.classList.add('ani'));const t0=performance.now(),goal=new Map(S.nodes.map(n=>[n,[n.x,n.y]])),from=new Map(S.nodes.map(n=>{const e=el(n.id);return[n,e?[e.offsetLeft,e.offsetTop]:[n.x,n.y]]}));
  const f=t=>{const q=Math.min(1,(t-t0)/450),e=1-(1-q)**4;goal.forEach((g,n)=>{const a=from.get(n);n.x=a[0]+(g[0]-a[0])*e;n.y=a[1]+(g[1]-a[1])*e});root.querySelectorAll('.nd').forEach(x=>x.classList.remove('ani'));nodes();lines();if(q<1)requestAnimationFrame(f);else keep()};nodes();requestAnimationFrame(f)}}
function fit(all){const c=$('cv'),w=c.clientWidth,h=c.clientHeight,sm=$('sim'),xs=S.nodes.map(n=>n.x+W(n)),ys=S.nodes.map(n=>n.y+H(n)),x0=Math.min(...S.nodes.map(n=>n.x)),y0=Math.min(...S.nodes.map(n=>n.y));const bw=Math.max(...xs)-x0+60,bh=Math.max(...ys)-y0+40,room=Math.max(200,h-sm.offsetHeight-(innerWidth>800?100:150));V.z=Math.max(all?.3:.74,Math.min(1,(w-40)/bw,room/bh));V.x=24-x0*V.z;V.y=(innerWidth>800?74:126)-y0*V.z;view()}
const zoom=(k,cx,cy)=>{const z=Math.max(.35,Math.min(1.6,V.z*k));V.x=cx-(cx-V.x)*z/V.z;V.y=cy-(cy-V.y)*z/V.z;V.z=z;view()};
const world=e=>{const r=$('cv').getBoundingClientRect();return[(e.clientX-r.left-V.x)/V.z,(e.clientY-r.top-V.y)/V.z]};
const near=(x,y,skip)=>{let best=null,bd=46;root.querySelectorAll('.wi[data-e]').forEach(p=>{const e=p.dataset.e,from=e.slice(0,-1),n=N(from);if(!n||from===skip||n[e.slice(-1)]===skip)return;const L=p.getTotalLength();for(let s=0;s<=L;s+=14){const q=p.getPointAtLength(s),d=Math.hypot(q.x-x,q.y-y);if(d<bd){bd=d;best=e}}});return best};
/* take a step out (its neighbours join up), then put it in the middle of a line */
const unhook=id=>{const n=N(id),nx=n.b||n.a;S.nodes.forEach(m=>{if(m.a===id)m.a=nx;if(m.b===id)m.b=nx});delete n.a;delete n.b};
const insert=(id,edge)=>{const f=N(edge.slice(0,-1)),k=edge.slice(-1),n=N(id),to=f[k];f[k]=id;if(n.t==='if')n.b=to;else{n.a=to;if(outs(n).length>1)n.b=to}};
const loops=(from,to)=>{const s=new Set(),go=i=>{if(!i||s.has(i))return false;if(i===from)return true;s.add(i);const n=N(i);return n?go(n.a)||go(n.b):false};return go(to)};
const make=k=>k.startsWith('p:')?S.nodes.find(n=>n.p===k.slice(2))||{id:nid(),t:'promo',p:k.slice(2),n:2}:k==='if'?{id:nid(),t:'if',c:'signed',v:2}:{id:nid(),t:'mail',...C.mail};
const refresh=()=>{if(open&&!N(open)&&!P(open.slice(2)))open=null;nodes();play(false);panel();keep()};

/* ---------- pointers: pan, pinch, move a step, draw a line, drag in from the panel ---------- */
const pts=new Map();let pinch=0;
$('cv').addEventListener('pointerdown',e=>{if(e.target.closest('.sim,.cb,.ac'))return;pts.set(e.pointerId,e);$('cv').setPointerCapture(e.pointerId);
 if(pts.size===2){if(drag?.k==='node'&&drag.on){const n=N(drag.id);[n.x,n.y]=drag.o;el(n.id)?.classList.remove('mv');T={};nodes();lines()}drag={k:'pinch'};const[a,b]=[...pts.values()];pinch=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);return}
 const port=e.target.closest('.po'),nd=e.target.closest('.nd'),[x,y]=world(e);if(port)drag={k:'line',id:nd.dataset.n,port:port.dataset.port,x:e.clientX,y:e.clientY};else if(nd){const n=N(nd.dataset.n);drag={k:'node',id:n.id,dx:x-n.x,dy:y-n.y,o:[n.x,n.y],x:e.clientX,y:e.clientY}}else{drag={k:'pan',vx:V.x,vy:V.y,x:e.clientX,y:e.clientY};$('cv').classList.add('grab')}});
$('cv').addEventListener('pointermove',e=>{if(!pts.has(e.pointerId)||!drag)return;pts.set(e.pointerId,e);
 if(drag.k==='pinch'){const[a,b]=[...pts.values()];if(!b)return;const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),r=$('cv').getBoundingClientRect();zoom(d/pinch,(a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top);pinch=d;return}
 if(!drag.on&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;if(!drag.on){drag.on=true;if(drag.k==='node')mark()}
 const[x,y]=world(e);if(drag.k==='pan'){V.x=drag.vx+e.clientX-drag.x;V.y=drag.vy+e.clientY-drag.y;view()}
 else if(drag.k==='node'){const n=N(drag.id);n.x=x-drag.dx;n.y=y-drag.dy;const d=el(n.id);d.classList.add('mv');d.style.left=n.x+'px';d.style.top=n.y+'px';T.edge=n.t==='start'?null:near(x,y,n.id);lines()}
 else{const n=N(drag.id),[a,b]=at(n,drag.port);T.line=`${a} ${b}C${a+60} ${b} ${x-60} ${y} ${x} ${y}`;const t=root.elementsFromPoint(e.clientX,e.clientY).map(o=>o.closest?.('.nd')).find(Boolean);root.querySelectorAll('.tgt').forEach(o=>o.classList.remove('tgt'));if(t&&t.dataset.n!==n.id&&t.dataset.n!=='s'&&!loops(n.id,t.dataset.n)){t.classList.add('tgt');drag.to=t.dataset.n}else drag.to=null;lines()}});
const up=e=>{if(!pts.delete(e.pointerId))return;const d=drag;if(d?.k==='pinch'){if(!pts.size)drag=null;return}drag=null;$('cv').classList.remove('grab');root.querySelectorAll('.tgt').forEach(o=>o.classList.remove('tgt'));
 const edge=T.edge;T={};if(!d)return;if(d.k==='node'){el(d.id)?.classList.remove('mv');if(!d.on){if(e.type==='pointerup')pick(d.id,{stay:true});return}if(edge){const n=N(d.id);if(n.t!=='start'&&(!(e.type==='pointercancel'))){unhook(d.id);if(N(edge.slice(0,-1))[edge.slice(-1)]!==undefined||true)insert(d.id,edge);refresh();tidy()}}else refresh()}
 else if(d.k==='pan'){if(!d.on&&e.type==='pointerup')pick('s',{stay:true})}
 else if(d.k==='line'){if(d.on){mark();const n=N(d.id);if(d.to)n[d.port]=d.to;else delete n[d.port];refresh()}else lines()}};
$('cv').addEventListener('pointerup',up);$('cv').addEventListener('pointercancel',up);
$('cv').addEventListener('wheel',e=>{if(e.target.closest('.sim'))return;e.preventDefault();const r=$('cv').getBoundingClientRect();if(e.ctrlKey||e.metaKey)zoom(Math.exp(-e.deltaY*.008),e.clientX-r.left,e.clientY-r.top);else{V.x-=e.deltaX;V.y-=e.deltaY;view()}},{passive:false});
$('cv').addEventListener('keydown',e=>{const d=e.target.closest('.nd');if(!d)return;if(d.dataset.n==='s'&&e.key!=='Enter')return;if(e.key==='Enter')pick(d.dataset.n);else if(e.key==='Delete'||e.key==='Backspace')drop(d.dataset.n)});
const drop=id=>{mark();unhook(id);S.nodes=S.nodes.filter(n=>n.id!==id);if(open===id){open=null;browse=false;S.tab='steps'}refresh();tidy()};
let lift=null;
$('pan').addEventListener('pointerdown',e=>{const it=e.target.closest('[data-drag]');if(it)lift={k:it.dataset.drag,it,x:e.clientX,y:e.clientY,id:e.pointerId}});
addEventListener('pointermove',e=>{if(!lift||e.pointerId!==lift.id)return;if(!lift.g){const dx=e.clientX-lift.x,dy=e.clientY-lift.y;if(Math.hypot(dx,dy)<8)return;if(e.pointerType==='touch'&&Math.abs(dx)<Math.abs(dy))return;lift.it.setPointerCapture(e.pointerId);lift.g=lift.it.cloneNode(true);lift.g.classList.add('ghost');$('app').append(lift.g)}
 lift.g.style.left=e.clientX+'px';lift.g.style.top=e.clientY+'px';const r=$('cv').getBoundingClientRect(),[x,y]=world(e);lift.in=e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom;const ex=S.nodes.find(n=>'p:'+n.p===lift.k);T.edge=lift.in?near(x,y,ex?.id):null;lines()});
const put=(k,edge,x,y)=>{mark();const n=make(k);if(!N(n.id))S.nodes.push(n);else if(edge)unhook(n.id);if(edge)insert(n.id,edge);else if(x!=null){n.x=x-80;n.y=y-30}nodes();refresh();if(edge)tidy();return n};
addEventListener('pointerup',e=>{const l=lift;if(!l)return;lift=null;if(!l.g)return;l.g.remove();const eat=c=>{c.stopPropagation();c.preventDefault()};addEventListener('click',eat,true);setTimeout(()=>removeEventListener('click',eat,true),60);const[x,y]=world(e),edge=T.edge;T={};if(l.in)put(l.k,edge,x,y);else lines()});
addEventListener('pointercancel',()=>{if(lift?.g)lift.g.remove();lift=null});
/* ---------- left panel ---------- */
const blank = (k, o, v, l) => `<span class="bl">${esc(Array.isArray(o[v]) ? o[v][0] : o[v])}<select id="b-${k}" data-b="${k}" aria-label="${l}">${Object.entries(o).map(([a, t]) => `<option value="${a}"${String(v) === a ? ' selected' : ''}>${esc(Array.isArray(t) ? t[0] : t)}</option>`).join('')}</select></span>`;
const typed = (k, v, l, m) => `<span class="bl in"><input id="b-${k}" data-b="${k}" aria-label="${l}" value="${esc(v)}" maxlength="${m}" style="width:${Math.max(4, String(v).length) + 3.5}ch" autocapitalize="characters" autocomplete="off" spellcheck="false"></span>`;
const plural = p => Object.fromEntries(Object.entries(BL.what).map(([k, v]) => [k, v[p.q > 1 ? 1 : 0]])), fi = (k, l, v, ph = '', m = 70) => `<label class="fl"><span>${l}</span><input class="fi" id="f-${k}" data-f="${k}" value="${esc(v)}" placeholder="${esc(ph)}" maxlength="${m}"></label>`;
const dates = p => p.when === 'dates' ? `<div class="two"><label class="fl"><span>First day</span><input class="fi" type="date" id="f-d1" data-f="d1" value="${esc(p.d1)}"></label><label class="fl"><span>Last day</span><input class="fi" type="date" id="f-d2" data-f="d2" value="${esc(p.d2)}"></label></div>` : '';
const stale = h => /\d|free|half|\boff\b/i.test(h);   // a headline that names an offer, which is wrong once the offer changes
// a reminder is about the sign-up's own offer, so it follows it
const remind = () => { const s = signer(); if (s) for (const q of S.promos) if (q.act === 'held' && !q.news) { const was = gives(q); for (const k of ['get', 'pct', 'off', 'on', 'where', 'lim']) q[k] = s[k]; if (was !== gives(q) && stale(q.head)) q.head = ''; } };
const lib = p => {   // the sentence with its blanks
  const act = blank('act', BL.act, p.act, 'What they do'), more = p.act === 'buy' ? ` ${blank('q', BL.qty, p.q, 'How many')} ${blank('what', plural(p), p.what, 'What they buy')}` : p.act === 'spend' ? ` ${blank('usd', BL.usd, p.usd, 'How much')}` : p.act === 'nth' ? ` ${blank('q', BL.qty, p.q, 'Which order')}` : '';
  const deals = { ...Object.fromEntries(Object.entries(BL.pct).map(([k, v]) => ['pct-' + k, v + ' off'])), ...Object.fromEntries(Object.entries(BL.off).map(([k, v]) => ['usd-' + k, v + ' off'])), 'free-0': 'free' }, dl = blank('deal', deals, p.get === 'free' ? 'free-0' : `${p.get}-${p.get === 'pct' ? p.pct : p.off}`, 'What they get'), on = blank('on', BL.on, p.on, 'On what'), get = p.get === 'free' ? `${on} ${dl}` : `${dl} ${on}`;
  const held = p.act === 'held'; if (held) return `<p class="lib">When someone ${act}, remind them it’s waiting: <b>${esc(gives(p))}</b>, ${blank('when', BL.when, p.when, 'When')}.</p><p>It shows the code they got and always says what the sign-up promo gives.</p>${ticket(p) ? `<div id="tk">${ticket(p)}</div>` : warn('There is no sign-up promo in this campaign yet, so there is no code to remind them of.')}${dates(p)}`;
  const code = ` It uses ${blank('ck', BL.ck, p.ck, 'Kind of code')}${p.ck === 'none' ? '' : ` ${p.ck === 'qr' ? typed('qr', p.qr || '', 'What the QR code says', M.MAX.qr) : typed('code', p.code, 'Code', M.MAX.code)}`}.`;
  return `<p class="lib">When someone ${act}${more}, they get ${get}. It works ${blank('where', BL.where, p.where, 'Where it works')}, ${blank('lim', BL.lim, p.lim, 'How often')}, ${blank('when', BL.when, p.when, 'When')}.${code}</p>${p.ck === 'none' ? '' : `<div id="tk">${ticket(p)}</div>`}${p.ck === 'none' ? '' : fi('lead', 'Line above the code', p.lead, p.ck === 'qr' ? 'Scan this code' : 'Use this code', M.MAX.lead)}${dates(p)}`;
};
const segs = (k, o, v) => `<div class="seg" role="group">${o.map(([a, b]) => `<button type="button" data-set="${k}" data-v="${a}" aria-pressed="${a === v}">${b}</button>`).join('')}</div>`, warn = t => `<div class="warn">${t}</div>`;
const path = i => new URL(i.url, document.baseURI).pathname, register = B.menu?.register || 'the register';
const pictures = p => { const L = B.menuLive, l = ITEMS.filter(i => i.img && (!filter || L.soldAt(i.id, filter) || path(i) === p.pic)); return `${L?.filter(filter, 'campaign') || ''}<div class="pics" role="group" aria-label="Picture">${l.map(i => `<button type="button" data-pic="${esc(path(i))}" aria-label="${esc(i.en)}" title="${esc(i.en)}" aria-pressed="${path(i) === p.pic}"><img src="${esc(path(i))}" alt="" loading="lazy"></button>`).join('')}</div>`; };
function promoEd(p, n) {
  return `<button class="bk" type="button" data-back>‹ ${n && open === n.id ? 'All steps' : 'All promos'}</button>${fi('name', 'Name, for you', p.name, '', M.MAX.name)}${p.news ? '<p>News has no offer, so there are no blanks to fill in.</p>' : lib(p)}
  ${!p.news && p.act !== 'held' && codeOf(p) ? `<p>This shows the code. Set up the discount itself in ${esc(register)}.</p>` : ''}
  ${!p.news && /^(buy|spend|nth)$/.test(p.act) ? warn(`The website can’t see what people bought, so this shows as an offer. ${esc(register)} or whoever is at the counter checks it.`) : ''}
  ${!p.news && p.act === 'signup' ? '<p>They type an email or phone number and the code shows right away. Connect an email step to “Takes it” to send it too.</p>' : ''}
  ${!p.news && p.act !== 'signup' && p.where !== 'shop' ? warn(`I found no promo code box on ${esc(register)}’s own ordering page, so try an online code there before you count on it.`) : ''}
  ${n ? `<h3>In this campaign</h3><label class="fl"><span>${p.news ? 'Move on after' : 'If they don’t take it, move on after'}</span><select class="fi" id="f-n" data-n-n>${M.STAY.map(v => `<option value="${v}"${v === n.n ? ' selected' : ''}>${v} visit${v > 1 ? 's' : ''}</option>`).join('')}</select></label><button class="gh" type="button" data-rm="${n.id}">Take out of this campaign</button>` : `<button class="go" type="button" data-add="p:${p.id}">Add to the campaign</button><button class="gh" type="button" data-del="${p.id}">Delete this promo</button>`}
  <h3>How it looks</h3>${segs('as', [['hero', 'In the hero'], ['pop', 'Pop-up']], p.as)}${pictures(p)}${fi('head', 'Headline', p.head, auto(p), M.MAX.head)}${p.news ? '' : '<p>Leave the headline empty and it follows the sentence.</p>'}${fi('text', 'Text', p.text, '', M.MAX.text)}${fi('viet', 'Vietnamese line', p.viet, '', M.MAX.viet)}`;
}
const head = t => `<div class="hr"><h2>${t}</h2><button class="pl" type="button" data-plus aria-label="Add something new" aria-haspopup="menu" aria-expanded="${fly}">${I.plus}</button>${fly ? `<div class="fly" role="menu"><button type="button" role="menuitem" data-new="promo">${I.tag}New promo</button><button type="button" role="menuitem" data-new="news">${I.horn}New announcement</button><hr><small>Add a step to this campaign</small><button type="button" role="menuitem" data-place="saved">${I.tag}Saved promo</button><button type="button" role="menuitem" data-place="if">${I.if}If this, then that</button><button type="button" role="menuitem" data-place="mail">${I.mail}Send an email</button></div>` : ''}</div>`;
/* where a new step goes: every line in the campaign, in words */
const places = () => {
  const nm = k => k === 'if' ? 'If this, then that' : k === 'mail' ? 'Send an email' : P(k.slice(2)).name, bk = '<button class="bk" type="button" data-unplace>‹ Cancel</button>';
  if (place === 'saved') {
    const u = new Set(S.nodes.map(n => n.p)), l = S.promos.filter(q => !u.has(q.id)), others = R.list.filter(c => c.id !== R.cur?.id && c.data.promos.length), row = (q, d) => `<button type="button" ${d}>${esc(q.name)}<br><small>${esc(sum(q))}</small></button>`;
    return bk + `<h2>Which promo?</h2>${l.length ? `<p>Saved here, not in the order yet.</p><div class="wh">${l.map(q => row(q, `data-place="p:${q.id}"`)).join('')}</div>` : others.length ? '' : '<p>Every saved promo is already in this campaign.</p><button class="go" type="button" data-new="promo">New promo</button>'}${others.map(c => `<div class="wh"><h3>From ${esc(c.name || BLANK)}</h3>${c.data.promos.map(q => row(q, `data-copy="${c.id}:${q.id}"`)).join('')}</div>`).join('')}`;
  }
  const to = i => N(i) ? `before ${esc(title(N(i)))}` : 'at the end, before the logo intro';
  return bk + `<h2>Where does it go?</h2><p>Adding <b>${esc(nm(place))}</b>. Choose its spot.</p><div class="wh"><button type="button" data-spot="sa">At the very start<br><small>${to(N('s').a)}</small></button>${order().on.map((m, i) => `<h3>${i + 1}. ${esc(title(m))}</h3>${outs(m).map(([k, l]) => `<button type="button" data-spot="${m.id + k}">${m.t === 'mail' ? 'After the email' : m.t === 'if' ? `If ${l.toLowerCase()}` : l === 'Takes it' ? 'If they take it' : l === 'Otherwise' ? 'If they don’t take it' : 'After it has shown'}<br><small>${to(m[k])}</small></button>`).join('')}`).join('')}</div>`;
};
/* the steps in the order people meet them: as far along as their longest way in, top line first */
function order() { const d = {}, go = (i, k) => { const n = N(i); if (!n || k > 60 || (d[i] ?? -1) >= k) return; d[i] = k; go(n.a, k + 1); go(n.b, k + 1); }; go('s', 0); const ns = S.nodes.filter(n => n.t !== 'start'); return { on: ns.filter(n => d[n.id] != null).sort((a, b) => d[a.id] - d[b.id] || a.y - b.y), off: ns.filter(n => d[n.id] == null) }; }

const when = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
function websitePanel() {
  const n = R.note || { on: !!R.notice, text: R.notice?.text || '', end: R.notice?.end || R.today }, same = !!R.notice === n.on && (!n.on || (R.notice.text === n.text && R.notice.end === n.end)), c = R.signups[R.cur.id] || 0, bad = (R.people || []).filter(p => p.mail === 'failed').length;
  return `<h2>Website</h2><h3>Urgent notice</h3><p>For closures. Everyone sees it in a strip along the top, with or without a campaign. It has its own button and goes up right away.</p><label class="tog">Show the strip<input type="checkbox" id="note-on" data-note${n.on ? ' checked' : ''}><i></i></label>${n.on ? `<label class="fl"><span>Notice</span><input class="fi" id="f-note" data-notetext value="${esc(n.text)}" placeholder="Closing at 5 pm today" maxlength="${M.MAX.note}"></label><label class="fl"><span>Last day it shows</span><input class="fi" type="date" id="f-noteend" data-noteend value="${esc(n.end)}" min="${R.today}"></label>` : ''}<button class="${same ? 'gh' : 'go'}" type="button" data-notego${same || (n.on && !n.text.trim()) ? ' disabled' : ''}>${n.on ? (same ? 'On the site now' : 'Put it on the site') : R.notice ? 'Take it off the site' : 'Not on the site'}</button>
  <h3>Logo when a promo is in the hero</h3>${segs('logo', [['corner', 'Starts in the corner'], ['first', 'Lands, then moves']], S.logo)}
  <h3>Sign-ups</h3><p>${c ? `${c} ${c === 1 ? 'person has' : 'people have'} signed up through this campaign. They agreed to their code and a little news now and then.` : 'Nobody has signed up through this campaign yet.'}</p>${c && !R.people ? '<button class="gh" type="button" data-people>See who signed up</button>' : ''}
  ${R.people ? `${bad ? warn(`${bad} email${bad > 1 ? 's' : ''} didn’t go out. Cloudflare only sends to customers on its $5 a month plan. They did see their code on the page.`) : ''}<div class="prow"><button class="gh" type="button" data-csv>Download the list</button></div><ul class="pp">${R.people.map(p => `<li><div><b>${esc(p.contact)}</b><small>${when(p.t)}${p.mail === 'sent' ? ', emailed' : ''}</small></div><button class="gh" type="button" data-unsign="${p.id}" aria-label="Remove ${esc(p.contact)}">${R.sure === p.id ? 'Tap again' : 'Remove'}</button></li>`).join('')}</ul>` : ''}`;
}
function panel(top) {
  if (!R.cur) return;
  const ed = open && !browse, n = ed && N(open), p = n ? n.t === 'promo' && P(n.p) : ed && P(open.slice(2)), on = ed ? n ? 'steps' : 'promos' : S.tab; root.querySelectorAll('#rail button').forEach(b => b.setAttribute('aria-pressed', b.dataset.rail === on)); const a = root.activeElement?.id, pan = $('pan'), y = pan.scrollTop, py = pan.querySelector('.pics')?.scrollTop || 0; let h;
  if (place) h = places(); else if (p) h = promoEd(p, n || S.nodes.find(x => x.p === p.id));
  else if (n && n.t === 'if') h = `<button class="bk" type="button" data-back>‹ All steps</button><h2>If this, then that</h2><p class="lib">If this person ${blank('c', M.IFS, n.c, 'Condition')}${n.c === 'orders' || n.c === 'seen' ? ` ${blank('v', BL.qty, n.v, 'How many')} times` : ''}, follow <b>Yes</b>. If not, follow <b>No</b>.</p>${n.c === 'orders' ? warn(`The website can’t see orders in ${esc(register)} yet, so for now everyone follows No here.`) : `<p>${{ signed: 'It knows this from the sign-up on the same phone or computer.', used: 'It knows this when they type one of this campaign’s codes in the website’s cart. Codes used at the counter don’t count.', seen: 'It counts visits from the same phone or computer. Coming back after half an hour is a new visit.' }[n.c]}</p>`}<button class="gh" type="button" data-rm="${n.id}">Take out of this campaign</button>`;
  else if (n && n.t === 'mail') h = `<button class="bk" type="button" data-back>‹ All steps</button><h2>Send an email</h2>${M.mailWorks(dataOf(), n) ? '' : warn('This one won’t go out. An email is sent the moment someone signs up, so connect it to “Takes it” on a sign-up promo.')}<label class="fl"><span>Subject</span><input class="fi" id="f-subject" data-m="subject" value="${esc(n.subject)}" maxlength="${M.MAX.subject}"></label><label class="fl"><span>Message</span><textarea class="fi" id="f-mtext" data-m="text" maxlength="${M.MAX.mail}">${esc(n.text)}</textarea></label><p>Their code is added under the message. People who leave a phone number only see it on the page.</p><p>Sending needs the website’s Cloudflare account to be on its $5 a month plan. Without it, people still see their code on the page.</p><button class="gh" type="button" data-rm="${n.id}">Take out of this campaign</button>`;
  else if (S.tab === 'site') h = websitePanel();
  else if (S.tab === 'promos') { const used = new Set(S.nodes.map(x => x.p)); h = head('Promos') + `<p>${S.promos.length ? 'Drag one onto a line, or tap it to change it.' : 'No promos yet. Use the plus to make one.'}</p>${S.promos.map(q => `<div class="it" role="button" tabindex="0" data-drag="p:${q.id}" data-open="p:${q.id}"><span class="th">${q.pic ? `<img src="${esc(pic(q.pic))}" alt="" draggable="false">` : ''}</span><div><b>${esc(q.name)}</b><small>${esc(sum(q))}${used.has(q.id) ? ' (in this campaign)' : ''}</small></div></div>`).join('')}`; }
  else {
    h = head('Steps'); const { on, off } = order(), row = (m, i) => { const q = m.t === 'promo' && P(m.p); return `<li><button type="button" data-pick="${m.id}"><i>${i || ''}</i>${q ? `<span class="th">${q.pic ? `<img src="${esc(pic(q.pic))}" alt="">` : ''}</span>` : `<span class="th ${m.t === 'if' ? 'k' : 'm'}">${I[m.t]}</span>`}<div><b>${esc(title(m))}</b>${outs(m).map(([k, l]) => `<small>${l || 'Then'}: ${esc(N(m[k]) ? title(N(m[k])) : 'the logo intro')}</small>`).join('')}</div></button></li>`; };
    h += on.length ? `<p>Each visitor sees one step a visit. Tap one to see it and change it.</p><ol class="st-l">${on.map((m, i) => row(m, i + 1)).join('')}</ol>` : '<p>No steps yet. Use the plus to add one.</p>'; if (off.length) h += `<h3>Not connected</h3><ol class="st-l">${off.map(m => row(m)).join('')}</ol>`;
  }
  pan.innerHTML = h.replace(/(<span class="bl(?: in)?">(?:(?!<\/span>).)*<\/span>)([,.])/g, '<span class="nb">$1$2</span>'); ink(); pan.scrollTop = top ? 0 : y; const g = pan.querySelector('.pics'); if (g) { if (top) { const s = g.querySelector('[aria-pressed=true]'); if (s) g.scrollTop = s.offsetTop - g.offsetTop - 60; } else g.scrollTop = py; }
  if (a && !top) $(a)?.focus({ preventScroll: true }); if (top && innerWidth <= 800) pan.scrollIntoView({ behavior: 'smooth' });
}
const cur = () => { const n = open && N(open); return n ? n.t === 'promo' && P(n.p) : open && P(open.slice(2)); };
const soft = () => { nodes(); lines(); tell(); send(false); keep(); };
const pan0 = () => root.querySelector(fly ? '.fly button' : '.pl')?.focus({ preventScroll: true });
const add = q => { mark(); S.promos.push(q); return q; };
const freshPromo = news => news ? { ...C.news, id: nid(), news: 1 } : { ...C.promo, id: nid() };

/* ---------- save, publish, take down ---------- */
class Problem extends Error { constructor(code) { super(code); this.code = code; } }
async function call(path, o = {}) {
  let r; try { r = await fetch(`${C.api}/${path}`, { redirect: 'manual', ...o, ...(o.body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(o.body) }) }); } catch { throw new Problem('offline'); }   // an expired sign-in answers with a redirect to the sign-in page
  if (r.type === 'opaqueredirect') throw new Problem('signed_out');
  const d = await r.json().catch(() => null); if (!r.ok || !d) throw new Problem(d?.error || (r.status === 401 || r.status === 403 ? 'signed_out' : 'unavailable')); return d;
}
const SAY = { offline: 'No connection. Nothing was saved, so try again in a moment.', signed_out: 'Your sign-in ran out.', unavailable: 'The website could not save that. Try again in a moment.', changed: 'Someone else changed this campaign. Go back and open it again to see their version.', gone: 'Someone else deleted this campaign.', incomplete: 'Something still has to be filled in.', full: 'There is no room for more. Delete some old campaigns first.', dates: 'Choose today or a later day for the notice.' };
const say = e => SAY[e.code] || SAY.unavailable, BLANK = 'Untitled campaign', isLive = () => !!R.saved?.on;
let leaving = false; const heard = [], told = () => heard.forEach(f => f());
let actsHtml = '';
function acts() {
  if (!R.cur) return; const on = isLive(), d = dirty(), dis = R.busy ? ' disabled' : '';
  const h = `<span class="pil ${on ? 'on' : ''}">${on ? 'On the site now' : 'Draft'}</span>` + (on ? `<button class="gh" type="button" data-do="off"${dis}>Take down</button><button class="go" type="button" data-do="save"${dis || (d ? '' : ' disabled')}>${d ? 'Save changes' : 'Saved'}</button>` : `<button class="gh" type="button" data-do="save"${dis || (d || !R.saved ? '' : ' disabled')}>Save draft</button><button class="go" type="button" data-do="publish"${dis}>Publish</button>`);
  if (h !== actsHtml) $('acts').innerHTML = actsHtml = h;
  $('err').hidden = !R.err; $('err').innerHTML = R.err === SAY.signed_out ? `${esc(R.err)} <button type="button" data-do="again">Sign in in a new tab</button>, then try again here.` : esc(R.err);
}
const oops = (t) => { R.err = t; acts(); return false; };
async function save(on, sure) {
  if (R.busy) return false; const d = dataOf();
  if (on) {
    const bad = M.problems(d); if (bad.length) return oops(bad.slice(0, 3).join(' '));
    // it goes to every visitor, so what it changes is named once, and a second tap means it
    const other = R.list.find(c => c.on && c.id !== R.cur.id), codes = M.codesIn(d), before = R.saved?.on ? M.codesIn(R.saved.data) : [], fresh = codes.filter(c => !before.includes(c));
    const ask = [other && `It takes the place of “${other.name || BLANK}” on the site.`, fresh.length && `Make sure ${register} knows ${fresh.length > 1 ? 'these codes' : 'this code'}: ${fresh.join(', ')}.`].filter(Boolean).join(' ');
    if (ask && !sure && R.sure !== ask) { R.sure = ask; return oops(`${ask} Then tap again.`); }
  }
  R.busy = true; R.err = ''; R.sure = ''; acts();
  const sent = JSON.stringify([R.cur.name, d]), id = R.cur.id;
  try {
    const r = await call(`campaigns/${id}`, { method: 'PUT', body: { name: R.cur.name, data: d, on, rev: R.saved?.rev || 0 } });
    R.list = r.campaigns; R.saved = r.campaign; R.was = sent; R.busy = false; acts(); told(); return true;
  } catch (e) { R.busy = false; return oops(say(e)); }
}
const DO = {
  save: async () => { const on = isLive(); if (await save(on)) toast(on ? 'Saved. Visitors see it within a minute.' : 'Draft saved.'); },
  publish: async () => { if (await save(true)) toast('It’s on. Visitors see it within a minute.'); },
  off: async () => { if (await save(false)) toast('Taken down. It leaves the website within a minute.'); },
  again: () => window.open(`${C.api}/login?to=/studio/`, '_blank'),
};
async function notice() {
  const n = R.note; if (!n || R.busy) return; R.busy = true;
  try { const r = await call('notice', { method: 'PUT', body: n.on ? { text: n.text, end: n.end } : { text: '' } }); R.notice = r.notice; R.note = null; toast(r.notice ? 'The notice goes up within a minute.' : 'The notice comes down within a minute.'); } catch (e) { toast(say(e)); }
  R.busy = false; panel(); send(false);
}
// a cell that starts like a formula is kept as text by spreadsheets
const cell = v => `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
function csv() { const t = ['Email or phone,Kind,Signed up,Email sent', ...R.people.map(p => [p.contact, p.kind, new Date(p.t).toISOString().slice(0, 10), p.mail === 'sent' ? 'yes' : 'no'].map(cell).join(','))].join('\r\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = `${(R.cur.name || 'campaign').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}-sign-ups.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
async function people(id) { try { if (id) { await call(`signups/${id}`, { method: 'DELETE' }); R.signups[R.cur.id]--; } R.people = (await call(`signups/${R.cur.id}`)).signups; } catch (e) { toast(say(e)); } R.sure = ''; panel(); }

/* ---------- what people do ---------- */
/* pointing at a spot lights up its line */
const glow = e => { const k = place && e.target.closest?.('[data-spot]')?.dataset.spot || null; if (!drag && !lift && (T.edge || null) !== k) { T.edge = k; lines(); } }; root.addEventListener('pointerover', glow); root.addEventListener('focusin', glow);
const undo = () => { const k = hist.pop(); if (!k) return; S = { ...k, tab: S.tab }; if (open && !N(open) && !P(open.slice(2))) open = null; refresh(); $('undo').disabled = !hist.length; };
root.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (fly) { fly = false; panel(); pan0(); } else if (place) { place = null; T = {}; lines(); panel(true); } }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !e.target.matches('input,textarea')) { e.preventDefault(); undo(); }
});
root.addEventListener('click', e => {
  const b = e.target.closest('button,[data-open],[data-add]'); if (fly && !e.target.closest('.fly,.pl')) { fly = false; panel(); } if (!b || b.closest('.nd')) return; const d = b.dataset, p = cur();
  if (d.do) DO[d.do](); else if ('plus' in d) { fly = !fly; panel(); pan0(); } else if (d.place) { place = d.place; fly = false; panel(true); } else if (d.copy) { const [c, q] = d.copy.split(':'), o = R.list.find(x => x.id === c)?.data.promos.find(x => x.id === q); if (o) { const n = add({ ...clone(o), id: nid() }); place = 'p:' + n.id; panel(true); keep(); } }
  else if ('unplace' in d) { place = null; panel(true); } else if (d.spot) { const k = place; place = null; T = {}; const n = put(k, d.spot); pick(n.id, { stay: true }); setTimeout(follow, 520); }
  else if (d.rail) { S.tab = d.rail; browse = true; fly = false; place = null; panel(true); } else if (d.open) pick(S.nodes.find(n => 'p:' + n.p === d.open)?.id || d.open); else if (d.pick) pick(d.pick); else if (d.go) choose(d.go); else if ('prev' in d) back(); else if ('over' in d) pick('s');
  else if ('back' in d) { const own = !N(open); open = null; pick('s', { stay: true }); if (own) { S.tab = 'promos'; panel(true); } }
  else if (d.add) { place = d.add; panel(true); } else if (d.rm) drop(d.rm);
  else if (d.del) { mark(); S.promos = S.promos.filter(q => q.id !== d.del); open = null; S.tab = 'promos'; browse = true; refresh(); }
  else if (d.new) { fly = false; place = null; pick('p:' + add(freshPromo(d.new === 'news')).id); keep(); }
  else if (d.pic) { mark(); p.pic = d.pic; soft(); panel(); }
  else if (d.set) { mark(); if (d.set === 'logo') S.logo = d.v; else p[d.set] = d.v; refresh(); }
  else if ('notego' in d) notice(); else if ('people' in d) people(); else if ('csv' in d) csv(); else if (d.unsign) { if (R.sure === d.unsign) people(d.unsign); else { R.sure = d.unsign; panel(); } }
});
$('pan').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.it')) e.target.click(); });
root.addEventListener('change', e => {
  const t = e.target, d = t.dataset, n = open && N(open);
  if (d.mf) { filter = t.value; panel(); root.querySelector('[data-mf]')?.focus({ preventScroll: true }); }
  else if (d.b && t.tagName === 'SELECT') {
    mark(); const v = ['q', 'usd', 'v'].includes(d.b) ? +t.value : t.value;
    if (n && n.t === 'if') n[d.b] = v;
    else {
      const p = cur(); if (!p) return; const was = [need(p), gives(p)].join(); if (d.b === 'deal') { const [g, m] = v.split('-'); p.get = g; if (g === 'pct') p.pct = +m; if (g === 'usd') p.off = +m; } else p[d.b] = v;
      if (p.head && was !== [need(p), gives(p)].join() && stale(p.head)) p.head = ''; remind();
    }
    refresh();
  } else if ('nN' in d) { mark(); (n || S.nodes.find(x => x.p === cur().id)).n = +t.value; refresh(); }
  else if ('note' in d) { R.note = { text: R.notice?.text || '', end: R.notice?.end || R.today, ...R.note, on: t.checked }; panel(); send(false); }
  else if ('noteend' in d) { R.note = { on: true, text: R.notice?.text || '', ...R.note, end: t.value }; panel(); }
});
root.addEventListener('focusin', e => { if (e.target.matches('input,textarea') && e.target.closest('.pan') && !/note/.test(e.target.id)) e.target._at = JSON.stringify(S); });
root.addEventListener('input', e => {
  const t = e.target, d = t.dataset; if (t.tagName === 'SELECT' || t.type === 'checkbox' || 'noteend' in d) return;
  if (t._at) { hist.push(JSON.parse(t._at)); t._at = null; $('undo').disabled = false; }   // one Undo for everything typed in a field
  if ('notetext' in d) { R.note = { on: true, end: R.notice?.end || R.today, ...R.note, text: t.value }; const b = root.querySelector('[data-notego]'); b.disabled = !t.value.trim(); b.textContent = 'Put it on the site'; b.className = 'go'; send(false); return; }
  if (d.m) { const n = N(open); n[d.m] = t.value; tell(); } else if (d.b || d.f) { const p = cur(); if (d.b === 'code') { const c = t.selectionStart; t.value = t.value.toUpperCase().replace(/\s/g, ''); t.setSelectionRange(c, c); } if (d.b) t.style.width = Math.max(4, t.value.length) + 3.5 + 'ch'; p[d.b || d.f] = t.value; if ($('tk')) { $('tk').innerHTML = ticket(p); ink(); } } else return; soft();
});
$('tidy').onclick = () => { mark(); tidy(); setTimeout(() => fit(true), 500); }; $('undo').onclick = undo;
const mid = () => [$('cv').clientWidth / 2, $('cv').clientHeight / 3]; $('zi').onclick = () => zoom(1.25, ...mid()); $('zo').onclick = () => zoom(.8, ...mid());
const size = () => { const f = $('fr'), w = f.clientWidth, h = f.clientHeight; if (!w) return; const ph = device === 'phone', W2 = ph ? 390 : 1180, H2 = ph ? Math.max(700, 390 * h / w) : Math.round(1180 * h / w), k = Math.min(w / W2, h / H2), s = $('site').style; s.width = W2 + 'px'; s.height = H2 + 'px'; s.transform = `translateX(${(w - W2 * k) / 2}px) scale(${k})`; };
$('dev').onclick = () => { device = device === 'desk' ? 'phone' : 'desk'; $('dev').textContent = device === 'desk' ? 'Phone' : 'Computer'; $('fr').style.background = device === 'phone' ? 'var(--well)' : ''; size(); setTimeout(() => send(true, true), 80); };
$('big').onclick = () => { const b = $('sim').classList.toggle('big'); $('big').textContent = b ? 'Smaller' : 'Bigger'; };
let joined = false; addEventListener('message', e => { if (e.source !== $('site').contentWindow || e.origin !== location.origin) return; const c = e.data?.camp; if (c === 'ready' && !live) { live = true; send(true, true); } if (c === 'signed') joined = true; if (c === 'closed' && joined) { joined = false; if (spot()?.t === 'promo' && onCard()?.as === 'pop') choose('a'); } });
new ResizeObserver(size).observe($('fr')); document.fonts.ready.then(() => { if (!host.hidden && R.cur) { nodes(); lines(); } });
addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });

/* ---------- opening and leaving ---------- */
const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const script = src => new Promise((ok, no) => { const e = Object.assign(document.createElement('script'), { src: url(src), onload: ok, onerror: no }); document.head.append(e); });
const ready = window.SitePopup ? Promise.resolve() : script(C.popup).catch(() => {});
function show(c, saved) {
  R.cur = { id: c.id, name: c.name }; R.saved = saved; S = { tab: 'steps', ...clone(c.data) }; for (const n of S.nodes) { n.x ??= 0; n.y ??= 0; } open = null; hist = []; trail = []; ended = browse = fly = false; place = null; T = {}; filter = ''; Object.assign(R, { err: '', sure: '', busy: false, people: null, note: null }); leaving = false; shown = ''; actsHtml = '';
  titleBar({ name: c.name || BLANK, placeholder: BLANK, max: M.MAX.name, onName: v => { R.cur.name = v; keep(); } });
  $('sim').classList.remove('big'); $('big').textContent = 'Bigger';
  ready.then(() => requestAnimationFrame(() => {
    if (!R.cur || R.cur.id !== c.id) return; const f = $('site'); if (!f.src) f.src = url(C.preview);   // the preview loads the first time someone needs it
    root.querySelectorAll('.nd').forEach(e => e.remove()); nodes(); if (S.nodes.some(n => n.id !== 's' && !n.x && !n.y)) tidy(false); R.was = saved ? JSON.stringify([c.name, dataOf()]) : ''; nodes(); lines(); panel(); $('pan').scrollTop = 0; size(); fit(); play(false); acts(); $('undo').disabled = true;
  }));
}
async function load() {
  try { const d = await call('campaigns'); Object.assign(R, { state: 'ready', list: d.campaigns, today: d.today, notice: d.notice, signups: d.signups }); } catch (e) { R.state = { signed_out: 'out', not_set_up: 'setup' }[e.code] || 'error'; }
  told();
}
let asked = false;
return {
  load: () => { if (!asked) { asked = true; load(); } }, state: () => R.state, signIn, onList: f => heard.push(f), current: () => R.saved?.id || '', close: () => { R.cur = R.saved = null; },
  list: () => R.list.map(c => ({ ...c, title: c.name || BLANK, status: c.on ? 'live' : 'draft', label: c.on ? 'On the site now' : 'Draft', signups: R.signups[c.id] || 0 })),
  starts: () => C.starts, open: id => { const c = R.list.find(x => x.id === id); if (c) show(c, c); },
  create: (name, data) => show({ id: newId(), name: name || '', data: data || { nodes: [{ id: 's', t: 'start' }], promos: [], logo: 'corner' } }, null),
  async leave() {   // a draft is saved on the way out; changes to a live one need a second tap to drop
    if (!R.cur || leaving || !dirty() || (!R.saved && S.nodes.length < 2 && !S.promos.length)) { leaving = false; return true; }
    if (!isLive() && await save(false)) { toast('Draft saved.'); return true; }
    if (isLive()) oops('You have changes that are not saved. Go back again to drop them.'); leaving = true; return false;
  },
  async remove(id) { await call(`campaigns/${id}`, { method: 'DELETE' }); R.list = R.list.filter(c => c.id !== id); told(); },
  async duplicate(id) { const c = R.list.find(x => x.id === id); if (!c) return; const r = await call(`campaigns/${newId()}`, { method: 'PUT', body: { name: `${c.name || BLANK} copy`.slice(0, M.MAX.name), data: c.data, on: false, rev: 0 } }); R.list = r.campaigns; told(); },
};
}
