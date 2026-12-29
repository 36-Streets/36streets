/* 36 Streets site Worker: the static site, GET /api/menu (Clover prices, see menu.js), and POST /api/contact,
   which emails the contact form to the owners.
   The inbox address is NOT in this public repo. It is the Worker secret CONTACT_TO (several addresses: separate with commas). */
import { menu } from './menu.js';

const FROM = { name: '36 Streets website', email: 'website@36streetsofficial.com' };
const TOPICS = ['Just saying hi', 'Catering', 'Events and partnerships', 'Something else'];
const MAX = { name: 100, email: 254, message: 5000, body: 32768 };
const MIN_MS = 2000; // people take longer than this to fill in the form

const json = (status, error) =>
  Response.json(error ? { ok: false, error } : { ok: true }, { status, headers: { 'cache-control': 'no-store' } });
const oneLine = v => String(v ?? '').replace(/[\p{Cc}\p{Cf}\u2028\u2029\s]+/gu, ' ').trim();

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
  if (!name || !/^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/.test(email)) return json(400, 'invalid');
  if (!message && !list) return json(400, 'invalid');
  if (name.length > MAX.name || email.length > MAX.email || message.length > MAX.message) return json(413, 'too_long');

  const to = (env.CONTACT_TO || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!to.length) { console.error('contact: the CONTACT_TO secret is not set'); return json(503, 'unavailable'); }

  try {
    await env.EMAIL.send({
      to, from: FROM, replyTo: { name, email },
      subject: message ? `${topic}: message from ${name}` : `Email list signup: ${name}`,
      text: [
        `Name: ${name}`, `Email: ${email}`, `Topic: ${topic}`,
        `Email list: ${list ? 'YES, wants to join the list' : 'no'}`,
        '', message || '(no message)',
        '', '--', 'Sent from the contact form on 36streetsofficial.com. Reply to this email to answer them.',
      ].join('\n'),
    });
  } catch (e) {
    console.error('contact: send failed', e.code, e.message); // never log what the customer wrote
    return json(502, 'unavailable');
  }
  return json(200);
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') return contact(request, env);
    if (pathname === '/api/menu') return menu(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
};
