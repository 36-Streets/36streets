/* Studio's panel controls, shared by every editor. Each returns HTML; the editor listens for the data attributes.
   One rule for optional things, as in Framer: a part people think of as on or off gets a switch, and its fields only exist while it is on.
   A small extra inside such a part gets an "add" button instead, and a cross that takes it away again. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// a section with its own heading. Without a name its first part is the heading, and `label` names it for screen readers
export const section = (name, html, label = name) => `<section class="cs${name ? '' : ' solo'}" aria-label="${esc(label)}">${name ? `<h3>${esc(name)}</h3>` : ''}${html}</section>`;
// a part with a switch (data-sw = its key); `body` is '' while it is off. `extra` sits between the name and the switch
export const part = (key, name, on, body, extra = '') => `<div class="cp${on ? ' on' : ''}" data-part="${key}">
  <label class="tog"><span>${esc(name)}</span>${extra}<input type="checkbox" role="switch" data-sw="${key}"${on ? ' checked' : ''}><i></i></label><div class="cb"><div>${on ? body : ''}</div></div></div>`;
// the same, always there
export const fixed = (key, name, body, extra = '') => `<div class="cp on" data-part="${key}"><div class="cn"><span>${esc(name)}</span>${extra}</div><div class="cb"><div>${body}</div></div></div>`;
// name on the left, control on the right
export const row = (name, html) => `<div class="cr"><span>${esc(name)}</span>${html}</div>`;
// an added extra: name, field, cross (data-cut = its key)
export const extraRow = (key, name, html, icon) => `<div class="cr cx"><span>${esc(name)}</span>${html}<button type="button" class="cut" data-cut="${key}" aria-label="Remove ${esc(name.toLowerCase())}">${icon}</button></div>`;
// the extras that aren't there yet: [[key, name]]
export const adds = (list, icon) => list.length ? `<div class="ca">${list.map(([k, n]) => `<button type="button" data-add="${k}">${icon}${esc(n)}</button>`).join('')}</div>` : '';
// two or three short choices side by side
export const pick = (name, value, options, attrs) => `<div class="seg cseg" role="group" aria-label="${esc(name)}">${options.map(([k, n]) => `<button type="button" ${attrs} data-v="${k}" aria-pressed="${k === value}">${esc(n)}</button>`).join('')}</div>`;

// open or close a part's body. It rolls open, and its fields leave the page once it has rolled shut
export function setPart(el, on, body) {
  const b = el.querySelector('.cb'), inner = b.firstElementChild; clearTimeout(el._t); el.classList.toggle('on', on); b.inert = !on;
  if (on) { inner.innerHTML = body; } else el._t = setTimeout(() => { inner.innerHTML = ''; }, 260);
}

/* A name with a pencil: plain text until the pencil is pressed. Enter or leaving the field keeps it, Escape doesn't. -> set(value) */
export function nameBar(host, { value = '', max = 60, label = 'Name', icon, onRename }) {
  host.classList.add('nb');
  const show = focus => {
    host.innerHTML = `<h2 title="${esc(value)}">${esc(value)}</h2><button type="button" class="nb-e" aria-label="Rename">${icon}</button>`;
    host.querySelector('button').onclick = edit; if (focus) host.querySelector('button').focus();
  };
  const edit = () => {
    host.innerHTML = `<input class="fi" maxlength="${max}" aria-label="${esc(label)}">`; const i = host.firstElementChild; let done = false; i.value = value; i.focus(); i.select();
    const end = (keep, focus) => { if (done) return; done = true; const v = i.value.replace(/\s+/g, ' ').trim(), changed = keep && v && v !== value; if (changed) value = v; show(focus); if (changed) onRename(v); };
    i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); end(true, true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false, true); } };
    i.onblur = () => end(true);
  };
  show();
  return v => { if (v !== value) { value = v; if (!host.querySelector('input')) show(); } };
}
