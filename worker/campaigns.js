/* Campaigns: promos in an order, made in Studio (popup/campaign.js describes one). The homepage gets the live one with the
   pop-ups (GET /api/popups) and works out in the visitor's own browser which step they are on.
   Public:       POST /api/campaign/join               { campaign, step, contact, hp, ms } -> { code, mailed }: someone signs up for a code
   Signed in:    GET  /api/studio/campaigns            all of them, the notice, and how many signed up for each
                 PUT  /api/studio/campaigns/<id>       save one   DELETE removes it with its sign-ups
                 GET  /api/studio/signups/<campaign>   who signed up   DELETE /api/studio/signups/<id> removes one person
                 PUT  /api/studio/notice               { text, end } the strip along the top of the site; an empty text takes it down
   They live in the pop-ups' storage (PopupStore in popups.js), behind the same sign-in. Addresses are never logged. */
import { signedIn, Refused, reply, body, store, today, isDay } from './popups.js';
import { clean, problems, signupAt, codeOf, contact, mailHtml, mailText, MAX } from '../popup/campaign.js';

const ID = /^[a-z0-9]{6,24}$/, MAX_BODY = 65536, MIN_MS = 1500;
const FROM = { name: '36 Streets', email: 'website@36streetsofficial.com' }, SITE = 'https://36streetsofficial.com';
const line = (v, max) => [...String(v ?? '').replace(/[\p{Cc}\u2028\u2029\s]+/gu, ' ').trim()].slice(0, max).join('');
const json = async (request, max) => { try { return JSON.parse(new TextDecoder().decode(await body(request, max))) || {}; } catch (e) { throw e instanceof Refused ? e : new Refused(400, 'invalid'); } };

export async function join(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  try {
    if (request.headers.get('origin') !== new URL(request.url).origin) throw new Refused(403, 'forbidden');   // only our own page
    const { success } = await env.JOIN_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' });
    if (!success) throw new Refused(429, 'slow_down');
    const d = await json(request, 4096);
    if (d.hp) return reply({ ok: true });   // hidden field, only bots fill it
    if (!(Number(d.ms) >= MIN_MS)) throw new Refused(400, 'too_fast');
    const who = contact(d.contact); if (!who) throw new Refused(400, 'invalid');
    const s = store(env), c = (await s.live(today())).campaign, at = c && `${c.id}-${c.run}` === d.campaign && signupAt(c, String(d.step));
    if (!at) throw new Refused(410, 'over');
    const wantsMail = !!at.mail && who.kind === 'email' && env.STUDIO_OPEN !== 'preview';   // previews never write to anyone
    const j = await s.join(c.id, who, wantsMail); if (j.full) throw new Refused(503, 'unavailable');
    let sent = false;
    if (j.mail) {
      try { await env.EMAIL.send({ to: who.to, from: FROM, subject: at.mail.subject, text: mailText(at.mail, at.p, SITE), html: mailHtml(at.mail, at.p, SITE) }); sent = true; }
      catch (e) { console.error('campaign: email failed', e.code); }   // never log whom it was for
      await s.mailed(j.id, sent);
    }
    return reply({ ok: true, code: codeOf(at.p), mailed: sent });
  } catch (e) {
    if (e instanceof Refused) return reply({ ok: false, error: e.message }, e.status);
    console.error(`campaign: ${e.message}`);
    return reply({ ok: false, error: 'unavailable' }, 503);
  }
}

export async function campaigns(request, env) {
  const url = new URL(request.url), [what, id, extra] = url.pathname.slice('/api/studio/'.length).split('/'), m = request.method, s = store(env);
  try {
    const who = await signedIn(request, env);
    if (m !== 'GET' && request.headers.get('origin') !== url.origin) throw new Refused(403, 'forbidden');
    if (extra !== undefined || (id !== undefined && !(what === 'signups' && m === 'DELETE' ? /^[a-z0-9]{32}$/ : ID).test(id))) throw new Refused(404, 'not_found');

    if (what === 'campaigns' && !id && m === 'GET') return reply({ who, today: today(), ...await s.studioCampaigns(today()) });
    if (what === 'campaigns' && id && m === 'DELETE') { await s.removeCampaign(id); return reply({ ok: true }); }
    if (what === 'campaigns' && id && m === 'PUT') {
      const d = await json(request, MAX_BODY), c = { name: line(d.name, MAX.name), data: clean(d.data), on: d.on === true, rev: Number(d.rev) || 0 };
      if (c.on && problems(c.data).length) throw new Refused(400, 'incomplete');
      const r = await s.putCampaign(id, c, who);
      if (r.error) throw new Refused(r.status, r.error);
      return reply(r);
    }
    if (what === 'signups' && id && m === 'GET') return reply({ signups: await s.signups(id) });
    if (what === 'signups' && id && m === 'DELETE') { await s.removeSignup(id); return reply({ ok: true }); }
    if (what === 'notice' && !id && m === 'PUT') {
      const d = await json(request, 4096), text = line(d.text, MAX.note);
      if (text && (!isDay(d.end) || d.end < today())) throw new Refused(400, 'dates');
      const n = text ? { text, end: d.end } : null; await s.setNotice(n);
      return reply({ ok: true, notice: n });
    }
    throw new Refused(404, 'not_found');
  } catch (e) {
    if (e instanceof Refused) return reply({ ok: false, error: e.message }, e.status);
    console.error(`campaigns: ${e.message}`);
    return reply({ ok: false, error: 'unavailable' }, 503);
  }
}
