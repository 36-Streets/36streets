/* A campaign: promos, and the steps that decide which of them a visitor sees on the homepage, one a visit. This is its one
   description, read by Studio (the sentence someone fills in, the preview) and by the Worker (what comes in, what goes out).
   data = { nodes, promos, logo }.
   A node is { id, t, x, y } with a (and b) = the id of the next one, or none for the normal logo intro:
     start               a
     promo p, n          a = takes it (signs up, uses the button or copies the code), b = was shown it on n visits and didn't
     if    c, v          a = yes, b = no
     mail  subject, text a. Goes out the moment someone signs up, so it only works as the step after a sign-up
   A promo says what someone does and what they get in return; `news` has no offer. The discount itself lives in the register. */

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const own = (o, k) => Object.hasOwn(o, k);

/* the blanks: value -> words */
export const BLANKS = {
  act: { signup: 'signs up', buy: 'buys', spend: 'spends', nth: 'finishes order number', held: 'hasn’t used their code yet', any: 'comes by' },
  q: { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 8: '8', 10: '10' },
  usd: { 10: '$10', 15: '$15', 20: '$20', 25: '$25', 30: '$30', 50: '$50' },
  what: { coffee: ['coffee', 'coffees'], tea: ['milk tea', 'milk teas'], waffle: ['waffle', 'waffles'], panini: ['panini', 'paninis'], thing: ['item', 'items'] },
  pct: { 5: '5%', 10: '10%', 15: '15%', 20: '20%', 25: '25%', 30: '30%', 50: '50%' },
  off: { 1: '$1', 2: '$2', 3: '$3', 5: '$5', 10: '$10' },
  on: { first: 'their first cup', coffee: 'any coffee', tea: 'any milk tea', waffle: 'a pandan bubble waffle', panini: 'a panini', order: 'the whole order' },
  where: { shop: 'in store only', online: 'online only', both: 'online and in store' },
  lim: { once: 'once per person', day: 'once a day', every: 'every time' },
  ck: { text: 'the typed code', qr: 'a QR code that says', none: 'no code' },
  when: { any: 'any time', morn: 'on weekday mornings', wknd: 'on weekends', dates: 'between two dates' },
};
export const IFS = { signed: 'has signed up', used: 'has used a code in the cart', orders: 'has ordered at least', seen: 'has visited at least' };
export const GETS = ['pct', 'usd', 'free'], STAY = [1, 2, 3, 5];   // STAY: visits a step is shown for
const ON = { first: ['the first cup', 'a free first cup'], coffee: ['any coffee', 'a free coffee'], tea: ['any milk tea', 'a free milk tea'], waffle: ['a waffle', 'a free waffle'], panini: ['a panini', 'a free panini'], order: ['the order', 'the whole order free'] };
// every text someone can write, and its longest
export const MAX = { name: 60, code: 20, qr: 60, lead: 24, head: 60, text: 120, viet: 28, subject: 70, mail: 400, note: 80, nodes: 40, promos: 40 };

/* ---------- words ---------- */
const th = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const buys = p => `${p.q} ${BLANKS.what[p.what][p.q > 1 ? 1 : 0]}`, cap = s => s[0].toUpperCase() + s.slice(1);
export const gives = p => p.get === 'free' ? ON[p.on][1] : `${p.get === 'pct' ? `${p.pct}%` : `$${p.off}`} off ${ON[p.on][0]}`;
export const need = p => ({ signup: 'Sign up', buy: `Buy ${buys(p)}`, spend: `Spend $${p.usd}`, nth: `Every ${th(p.q)} order`, held: 'Code not used yet', any: 'Everyone' })[p.act];
export const sum = p => p.news ? 'News, no offer' : `${need(p)}: ${gives(p)}`;
// the headline that says the offer itself, for as long as nobody writes their own
export const auto = p => p.news ? p.name : p.act === 'buy' ? `Buy ${buys(p)}, get ${gives(p)}` : p.act === 'spend' ? `Spend $${p.usd}, get ${gives(p)}` : p.act === 'nth' ? `${cap(gives(p))}, every ${th(p.q)} order` : p.act === 'held' ? `Your ${p.get === 'free' ? gives(p).replace(/^an? /, '') : gives(p)} is waiting` : cap(gives(p));
// a reminder has no code of its own: it shows the one this visitor signed up for
export const codeOf = p => p.news || p.act === 'held' || p.ck === 'none' || !(p.ck === 'qr' ? p.qr : p.code) ? null
  : p.ck === 'qr' ? { kind: 'qr', qr: p.qr, lead: p.lead || 'Scan this code', where: p.where } : { kind: 'text', text: p.code, lead: p.lead || 'Use this code', where: p.where };
// what a customer should know besides the offer
export const fine = p => p.news ? '' : [{ once: 'Once per person.', day: 'Once a day.' }[p.lim], { morn: 'Weekday mornings until 11.', wknd: 'Weekends only.' }[p.when]].filter(Boolean).join(' ');
export const cond = n => n.c === 'orders' ? `Ordered ${n.v}+ times?` : n.c === 'seen' ? `Visited ${n.v}+ times?` : n.c === 'used' ? 'Used a code?' : 'Signed up?';
// the lines that leave a node: [key, name]
export const outs = (n, promo) => n.t === 'promo' ? (promo?.news ? [['a', 'After that']] : [['a', 'Takes it'], ['b', 'Otherwise']]) : n.t === 'if' ? [['a', 'Yes'], ['b', 'No']] : [['a', '']];

/* ---------- what may be saved ---------- */
const NID = /^[a-z0-9]{1,12}$/i, PIC = /^\/(menu|studio\/brands\/[\w-]+)\/[\w-]+\.webp$/, DAY = /^\d{4}-\d\d-\d\d$/;
const text = (v, max, long) => [...String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\p{Cc}\u2028\u2029]/gu, c => (long && c === '\n' ? c : ' ')).trim()].slice(0, max).join('');
const among = (o, v, d) => own(o, String(v)) ? (typeof d === 'number' ? Number(v) : String(v)) : d;
export function clean(d) {
  const promos = (Array.isArray(d?.promos) ? d.promos : []).filter(p => p && NID.test(p.id)).slice(0, MAX.promos).map(p => ({
    id: p.id, name: text(p.name, MAX.name) || 'Untitled promo', ...(p.news && { news: 1 }),
    act: among(BLANKS.act, p.act, 'any'), q: among(BLANKS.q, p.q, 1), usd: among(BLANKS.usd, p.usd, 20), what: among(BLANKS.what, p.what, 'coffee'),
    get: GETS.includes(p.get) ? p.get : 'pct', pct: among(BLANKS.pct, p.pct, 10), off: among(BLANKS.off, p.off, 2), on: among(BLANKS.on, p.on, 'coffee'),
    where: among(BLANKS.where, p.where, 'shop'), lim: among(BLANKS.lim, p.lim, 'once'), when: among(BLANKS.when, p.when, 'any'),
    ck: among(BLANKS.ck, p.ck, 'text'), code: text(p.code, MAX.code), qr: text(p.qr, MAX.qr), lead: text(p.lead, MAX.lead),
    d1: DAY.test(p.d1) ? p.d1 : '', d2: DAY.test(p.d2) ? p.d2 : '',
    viet: text(p.viet, MAX.viet), head: text(p.head, MAX.head), text: text(p.text, MAX.text), pic: PIC.test(p.pic) ? p.pic : '', as: p.as === 'pop' ? 'pop' : 'hero',
  }));
  const has = new Set(promos.map(p => p.id)), seen = new Set(), num = v => Math.max(-1e5, Math.min(1e5, Math.round(Number(v) || 0)));
  const nodes = (Array.isArray(d?.nodes) ? d.nodes : []).filter(n => n && NID.test(n.id) && ['start', 'promo', 'if', 'mail'].includes(n.t) && (n.t !== 'promo' || has.has(n.p)) && (n.t === 'start') === (n.id === 's') && !seen.has(n.id) && seen.add(n.id)).slice(0, MAX.nodes);
  if (!nodes.some(n => n.id === 's')) nodes.unshift({ id: 's', t: 'start' });
  const ids = new Set(nodes.map(n => n.id)), to = (n, k) => ids.has(n[k]) && n[k] !== 's' && n[k] !== n.id ? { [k]: n[k] } : {};
  return { promos, logo: d?.logo === 'first' ? 'first' : 'corner', nodes: nodes.map(n => ({
    id: n.id, t: n.t, x: num(n.x), y: num(n.y), ...to(n, 'a'), ...(n.t === 'promo' || n.t === 'if' ? to(n, 'b') : {}),
    ...(n.t === 'promo' && { p: n.p, n: STAY.includes(Number(n.n)) ? Number(n.n) : 2 }),
    ...(n.t === 'if' && { c: among(IFS, n.c, 'signed'), v: among(BLANKS.q, n.v, 2) }),
    ...(n.t === 'mail' && { subject: text(n.subject, MAX.subject), text: text(n.text, MAX.mail, true) }) })) };
}

/* ---------- reading one ---------- */
const nodeOf = (d, id) => d.nodes.find(n => n.id === id), promoOf = (d, id) => d.promos.find(p => p.id === id);
// the steps someone can get to
export function reach(d) { const r = new Set(), go = i => { const n = nodeOf(d, i); if (!n || r.has(i)) return; r.add(i); go(n.a); go(n.b); }; go('s'); return r; }
const used = d => { const r = reach(d), ps = new Set(d.nodes.filter(n => n.t === 'promo' && r.has(n.id)).map(n => n.p)); return d.promos.filter(p => ps.has(p.id)); };
// the email someone gets when they sign up at this step: the step that follows
export const mailAfter = (d, n) => { const m = nodeOf(d, n?.a); return m?.t === 'mail' ? m : null; };
export const mailWorks = (d, m) => d.nodes.some(n => n.t === 'promo' && n.a === m.id && promoOf(d, n.p)?.act === 'signup' && !promoOf(d, n.p).news);
/* -> what has to change before it can go live, in words. Empty = ready. */
export function problems(d) {
  const out = [], codes = new Map(), ps = used(d), r = reach(d);
  if (!ps.length) return ['Put at least one promo in the campaign and connect it to the start.'];
  for (const p of ps) {
    const own = `“${p.name}”`;
    if (!p.pic) out.push(`${own} needs a picture.`);
    if (!p.news && p.act !== 'held' && p.act !== 'signup' && p.ck !== 'none' && !codeOf(p)) out.push(`${own} needs its code.`);
    if (p.act === 'signup' && !p.news && !codeOf(p)) out.push(`${own} asks people to sign up for a code, so it needs one.`);
    if (!p.news && p.when === 'dates' && (!p.d1 || !p.d2 || p.d2 < p.d1)) out.push(`${own} needs a first day and a last day after it.`);
    const c = codeOf(p); if (c?.kind === 'text') { const k = plain(c.text), g = gives(p); if (codes.has(k) && codes.get(k)[0] !== g) out.push(`${own} and “${codes.get(k)[1]}” share the code ${c.text} but give different things.`); else codes.set(k, [g, p.name]); }
  }
  if (ps.some(p => p.act === 'held' && !p.news) && !ps.some(p => p.act === 'signup' && !p.news)) out.push('A reminder about an unused code needs a sign-up step that gives one.');
  for (const n of d.nodes) if (n.t === 'mail' && r.has(n.id) && (!n.subject || !n.text)) out.push('The email needs a subject and a message.');
  return [...new Set(out)];
}
// every code the steps hand out, for the reminder to set them up in the register
export const codesIn = d => [...new Set(used(d).map(codeOf).filter(Boolean).map(c => c.kind === 'qr' ? `${c.qr} (QR)` : c.text))];

/* ---------- on the day ---------- */
const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', hourCycle: 'h23' });
const fits = (p, day) => p.news || p.when !== 'dates' || (p.d1 <= day && day <= p.d2);
export function runsNow(p, day, now = Date.now()) {
  if (p.news || p.when === 'any') return true; if (p.when === 'dates') return fits(p, day);
  const t = Object.fromEntries(clock.formatToParts(now).map(x => [x.type, x.value])), wknd = t.weekday === 'Sat' || t.weekday === 'Sun';
  return p.when === 'wknd' ? wknd : !wknd && +t.hour < 11;
}
export const CONSENT = 'We’ll use it for your code and a little news now and then.';
/* One promo as the homepage shows it. What only someone who signed up may have, its code, is left out of what goes to everyone. */
export function show(p, all) {
  const signup = p.act === 'signup' && !p.news, held = p.act === 'held' && !p.news, code = codeOf(p);
  return { as: p.as, viet: p.viet, heading: p.head || auto(p), text: p.text, pic: p.pic, fine: signup ? '' : fine(p), button: signup ? 'Get my code' : 'See the menu',
    ...(p.news && { news: 1 }), ...(signup && { signup: 1 }), ...(held && { held: 1 }), ...(!p.news && p.act === 'nth' && p.q > 1 && { punch: p.q }), ...(code && (all || (!signup && !held)) && { code }) };
}
/* The live campaign as everybody gets it, without names, emails and hidden codes. */
export function publicly(c, day, now) {
  const r = reach(c.data), nodes = c.data.nodes.filter(n => r.has(n.id)), ps = new Set(nodes.map(n => n.p));
  return { id: `${c.id}-${c.run}`, logo: c.data.logo, nodes: nodes.map(({ id, t, a, b, p, n, c, v }) => ({ id, t, a, b, p, n, c, v })),
    promos: Object.fromEntries(c.data.promos.filter(p => ps.has(p.id)).map(p => [p.id, { ...show(p), ...(!runsNow(p, day, now) && { rest: 1 }) }])) };
}
export const plain = s => String(s ?? '').normalize('NFC').replace(/\s+/g, '').toUpperCase();
/* What a code typed in the cart gives, if the campaign hands it out. One for mornings or weekends is known all day, and says when it works. */
export function findCode(c, day, typed) {
  const p = c && used(c.data).find(p => { const k = codeOf(p); return k?.kind === 'text' && plain(k.text) === typed && fits(p, day); });
  return p ? { code: p.code, where: p.where, offer: p.act === 'signup' || p.act === 'held' || p.act === 'any' ? cap(gives(p)) : `${need(p)}, get ${gives(p)}`, fine: fine(p), end: p.when === 'dates' ? p.d2 : '' } : null;
}
// the sign-up step a visitor is on, and its promo
export function signupAt(c, id) { const n = reach(c.data).has(id) && nodeOf(c.data, id), p = n && n.t === 'promo' && promoOf(c.data, n.p); return p && !p.news && p.act === 'signup' ? { n, p, mail: mailAfter(c.data, n) } : null; }

/* ---------- who signs up ---------- */
// -> { kind, to } or null. Ten or more digits is a phone number, kept as digits (with a + if it was written)
export function contact(v) {
  const s = String(v ?? '').trim(), d = s.replace(/\D/g, '');
  if (/^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/.test(s) && s.length <= 254) return { kind: 'email', to: s.toLowerCase() };
  return /^\+?[\d\s().-]+$/.test(s) && d.length >= 10 && d.length <= 15 ? { kind: 'phone', to: (s[0] === '+' ? '+' : '') + d } : null;
}

/* ---------- the email ---------- */
const PLACE = { both: 'Online and in store', online: 'Online orders only', shop: 'In store only' };
export const mailText = (m, p, site) => { const c = codeOf(p); return [p.head || auto(p), '', m.text, '', ...(c ? [`${c.kind === 'qr' ? 'Your code' : c.lead}: ${c.kind === 'qr' ? c.qr : c.text}`, `${PLACE[c.where]}. ${fine(p)}`.trim(), ''] : []), `36 Streets, Kirkland and Lynnwood`, site, '', `You get this because you signed up on our website.`].join('\n'); };
/* Made of tables and inline styles, which is what mail programs understand. `site` = where its pictures are. */
export const mailHtml = (m, p, site) => { const c = codeOf(p), F = "font-family:'Dela Gothic One','Arial Black',Arial,sans-serif", W = "font-family:'Work Sans',Arial,sans-serif";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe6"><tr><td align="center" style="padding:20px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td align="center" style="background:#FBAB1A;padding:20px 20px 12px"><img src="${esc(site)}/icon-192.png" width="52" height="52" alt="36 Streets" style="display:block;border-radius:26px;margin:0 auto 6px">${p.pic ? `<img src="${esc(site + p.pic)}" height="170" alt="" style="display:block;height:170px;width:auto;max-width:280px;margin:0 auto">` : ''}</td></tr>
<tr><td align="center" style="padding:24px 24px 26px;color:#333132;${W};font-size:16px;line-height:1.5;text-align:center"><div style="${F};font-size:24px;line-height:1.15;margin:0 0 12px">${esc(p.head || auto(p))}</div><div style="margin:0 0 18px">${esc(m.text).replace(/\n/g, '<br>')}</div>
${c ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto 18px"><tr><td align="center" style="border:2px solid #333132;border-radius:12px;padding:12px 26px;${W};font-size:14px;text-align:center">${esc(c.kind === 'qr' ? 'Your code' : c.lead)}<div style="${F};font-size:28px;line-height:1.3;color:#AB221C">${esc(c.kind === 'qr' ? c.qr : c.text)}</div><span style="color:#6b625c">${esc(PLACE[c.where])}</span></td></tr></table>${fine(p) ? `<div style="font-size:14px;color:#6b625c;margin:0 0 16px">${esc(fine(p))}</div>` : ''}` : ''}
<div style="font-size:13px;line-height:1.5;color:#6b625c">36 Streets, Kirkland and Lynnwood<br>You get this because you signed up on our website.</div></td></tr></table></td></tr></table>`; };
