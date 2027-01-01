/* Homepage: what is on today. It asks at once, so a promo in the hero can take the place of the logo intro, and loads a
   pop-up's or a campaign's own code only when there is one. One thing a visit: a pop-up this visitor hasn't put away goes
   first, and the campaign waits for their next visit. */
(() => {
  const load = (tag, set) => new Promise((ok, no) => { const e = Object.assign(document.createElement(tag), set); e.onload = ok; e.onerror = no; document.head.append(e); });
  const css = href => load('link', { rel: 'stylesheet', href }), js = src => load('script', { src });
  const kept = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } };
  const quiet = () => new Promise(ok => { const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(ok, { timeout: 3000 }) : setTimeout(ok, 1500)); document.readyState === 'complete' ? soon() : addEventListener('load', soon); });
  (async () => {
    try {
      const r = await fetch('api/popups'); if (!r.ok) return;
      const { popups = [], campaign, notice } = await r.json(), seen = kept(localStorage, 'pop36') || {};
      const pop = popups.some(p => !(seen[p.id] > Date.now())) || kept(sessionStorage, 'pop36');
      const camp = !pop && campaign, qr = popups.some(p => p.code?.qr) || Object.values(camp?.promos || {}).some(p => p.code?.qr || p.signup);
      if (notice || camp) {
        await Promise.all([css('popup/hero.css'), camp && css('popup/popup.css'), camp && js('popup/popup.js'), camp && qr && js('popup/qr.js'), js('popup/hero.js')]);
        if (notice) window.SiteHero.notice(notice);
        if (camp) return window.SiteHero.auto(camp);
      }
      if (!popups.length) return;
      await quiet(); await Promise.all([css('popup/popup.css'), js('popup/popup.js'), qr && js('popup/qr.js')]);
      window.SitePopup.auto(popups);
    } catch {} // no pop-up is better than a broken page
  })();
})();
