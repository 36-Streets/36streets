/* STAND-IN for the homepage pop-up, until the real design lands. Same outside shape as the real one:
   SitePopup.open(data) shows one; SitePopup.auto(list) shows the first one this visitor hasn't closed. */
window.SitePopup = (() => {
  const KEY = 'popup-closed'; let cur = null;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  function open(d, onClose) {
    cur?.remove();
    const m = cur = el('dialog', `spop ${d.color || ''}`), x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = () => m.close(); m.append(x);
    if (d.tag) m.append(el('p', '', d.tag));
    if (d.picture) m.append(Object.assign(el('img'), { src: d.picture.src, alt: d.picture.alt }));
    const h = el('h2', '', d.heading); h.id = 'spop-h'; m.setAttribute('aria-labelledby', h.id); m.append(h);
    if (d.viet) m.append(el('p', 'vn', d.viet)); if (d.text) m.append(el('p', '', d.text)); if (d.price) m.append(el('p', '', `$${d.price}`));
    if (d.type === 'newsletter') {
      const f = el('form'), i = Object.assign(el('input'), { type: 'email', required: true, placeholder: 'Email', autocomplete: 'email' }), b = el('button', '', d.button?.label), t0 = Date.now(), s = el('small'); i.setAttribute('aria-label', 'Email'); s.setAttribute('role', 'status'); f.append(i, b, s);
      f.onsubmit = async e => { e.preventDefault(); b.disabled = true; const r = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: i.value, list: true, ms: Date.now() - t0, hp: '' }) }).catch(() => null); if (r?.ok) f.replaceChildren(el('p', '', d.thanks || 'Thank you.')); else { b.disabled = false; s.textContent = 'That did not go through. Please try again.'; } };
      m.append(f);
    } else if (d.button?.label && d.button.link) { const a = el('a', 'go', d.button.label); a.href = d.button.link; a.onclick = () => m.close(); m.append(a); }
    if (d.fine) m.append(el('small', '', d.fine));
    m.addEventListener('close', () => { m.remove(); if (cur === m) cur = null; onClose?.(); }); m.addEventListener('click', e => { if (e.target === m) m.close(); });
    document.body.append(m); m.showModal();
  }
  function auto(list) {
    let seen = []; try { seen = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
    const d = list.find(p => !seen.includes(p.id)); if (!d) return;
    setTimeout(() => open(d, () => { try { localStorage.setItem(KEY, JSON.stringify([...seen, d.id].slice(-30))); } catch {} }), 1500);
  }
  return { open, auto };
})();
