/* Homepage: ask for today's pop-up once the page is quiet. The pop-up's own code only loads when there is one. */
(() => {
  const load = (tag, set) => new Promise((ok, no) => { const e = Object.assign(document.createElement(tag), set); e.onload = ok; e.onerror = no; document.head.append(e); });
  const go = async () => {
    try {
      const r = await fetch('api/popups'); if (!r.ok) return;
      const { popups } = await r.json(); if (!popups?.length) return;
      await Promise.all([load('link', { rel: 'stylesheet', href: 'popup/popup.css' }), load('script', { src: 'popup/popup.js' }), popups.some(p => p.code?.qr) && load('script', { src: 'popup/qr.js' })]);
      window.SitePopup.auto(popups);
    } catch {} // no pop-up is better than a broken page
  };
  const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 1500));
  document.readyState === 'complete' ? soon() : addEventListener('load', soon);
})();
