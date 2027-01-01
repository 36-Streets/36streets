/* 36 Streets site Worker: the static site, GET /api/menu (Clover prices, see menu.js), GET /api/instagram (the
   Instagram wall, see instagram.js), the homepage pop-ups, the cart's promo codes and Studio's schedule page (popups.js), the campaigns and their sign-ups (campaigns.js), Studio's saved designs (designs.js), the sign-in on Studio's own page (gate.js), a weekly check of the Instagram key, and POST /api/contact, which emails the contact form to the owners.
   The inbox address is NOT in this public repo. It is the Worker secret CONTACT_TO (several addresses: separate with commas). */
import { menu } from './menu.js';
import { instagram, keyProblem } from './instagram.js';
import { popups, promo, studio, PopupStore } from './popups.js';
import { campaigns, join } from './campaigns.js';
import { designs, designImage, DesignStore } from './designs.js';
import { studioPage } from './gate.js';

const FROM = { name: '36 Streets website', email: 'website@36streetsofficial.com' };
const TOPICS = ['Just saying hi', 'Catering', 'Events and partnerships', 'Something else'];
const MAX = { name: 100, email: 254, message: 5000, body: 32768 };
const MIN_MS = 2000; // people take longer than this to fill in the form

const json = (status, error) =>
  Response.json(error ? { ok: false, error } : { ok: true }, { status, headers: { 'cache-control': 'no-store' } });
const oneLine = v => String(v ?? '').replace(/[\p{Cc}\p{Cf}\u2028\u2029\s]+/gu, ' ').trim();

const inbox = env => (env.CONTACT_TO || '').split(',').map(s => s.trim()).filter(Boolean);

async function contact(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  // only our own page may post here
  const origin = request.headers.get('origin');
  if (origin !== new URL(request.url).origin) return json(403, 'forbidden');
  if (!(request.headers.get('content-type') || '').startsWith('application/json')) return json(415, 'invalid');
  if (Number(request.headers.get('content-length')) > MAX.body) return json(413, 'too_long');

  const { success } = await env.CONTACT_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' });
  if (!success) return json(429, 'slow_down');

  let d;
  try {
    const raw = await request.text();
    if (raw.length > MAX.body) return json(413, 'too_long');
    d = JSON.parse(raw);
  } catch { return json(400, 'invalid'); }
  if (!d || typeof d !== 'object') return json(400, 'invalid');

  if (d.hp) return json(200); // hidden field, only bots fill it: look successful, send nothing
  if (!(Number(d.ms) >= MIN_MS)) return json(400, 'too_fast');

  const name = oneLine(d.name), email = oneLine(d.email), list = d.list === true;
  const topic = TOPICS.includes(d.topic) ? d.topic : 'Something else';
  const message = String(d.message ?? '').replace(/\r\n?/g, '\n').trim();
  if ((!name && !(list && !message)) || !/^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/.test(email)) return json(400, 'invalid');
  if (!message && !list) return json(400, 'invalid');
  if (name.length > MAX.name || email.length > MAX.email || message.length > MAX.message) return json(413, 'too_long');

  const to = inbox(env);
  if (!to.length) { console.error('contact: the CONTACT_TO secret is not set'); return json(503, 'unavailable'); }

  try {
    await env.EMAIL.send({
      to, from: FROM, replyTo: { name: name || email, email },
      subject: message ? `${topic}: message from ${name}` : `Email list signup: ${name || email}`,
      text: [
        `Name: ${name || '(not given)'}`, `Email: ${email}`, `Topic: ${topic}`,
        `Email list: ${list ? 'YES, wants to join the list' : 'no'}`,
        '', message || '(no message)',
        '', '--', 'Sent from 36streetsofficial.com. Reply to this email to answer them.',
      ].join('\n'),
    });
  } catch (e) {
    console.error('contact: send failed', e.code, e.message); // never log what the customer wrote
    return json(502, 'unavailable');
  }
  return json(200);
}

export { PopupStore, DesignStore };

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') return contact(request, env);
    if (pathname === '/api/menu') return menu(request, env, ctx);
    if (pathname === '/api/instagram' || pathname.startsWith('/api/instagram/')) return instagram(request, env, ctx);
    if (pathname === '/api/popups' || pathname.startsWith('/api/popups/')) return popups(request, env);
    if (pathname === '/api/promo') return promo(request, env);
    if (pathname.startsWith('/api/designs/')) return designImage(request, env);
    if (pathname === '/api/studio/designs' || pathname.startsWith('/api/studio/designs/')) return designs(request, env);
    if (pathname === '/api/campaign/join') return join(request, env);
    if (/^\/api\/studio\/(campaigns|signups|notice)(\/|$)/.test(pathname)) return campaigns(request, env);
    if (pathname.startsWith('/api/studio/')) return studio(request, env);
    if (pathname === '/studio/' || pathname === '/studio/tv') return studioPage(request, env);
    return env.ASSETS.fetch(request);
  },

  // Weekly (wrangler.jsonc): tell the owners if Instagram stopped accepting the key.
  async scheduled(event, env) {
    const problem = await keyProblem(env), to = inbox(env);
    if (!problem || !to.length) return;
    await env.EMAIL.send({
      to, from: FROM, subject: 'The website lost its Instagram connection',
      text: [
        'The website can no longer read new posts from @36streetsofficial. It keeps showing the last ones it saved for a while.',
        '', 'To fix it, make a new Instagram key in the Meta app dashboard and save it in Cloudflare as INSTAGRAM_TOKEN.',
        'The steps are under "Instagram wall" at https://github.com/36-Streets/36streets#instagram-wall',
        '', `What Meta said: ${problem}`,
        '', '--', 'Sent by 36streetsofficial.com. It checks once a week and stops writing once the key works.',
      ].join('\n'),
    });
  },
};
