/* What each homepage pop-up holds: one list, read by Studio (to build its form) and by the Worker (to check what comes in).
   Change a label or a limit here and both follow. `need` = must be filled in before it can go live. */
export const TYPES = {
  promo: {
    name: 'Promotion', about: 'A poster for a drink, a special or a seasonal item',
    fields: [
      { k: 'heading', label: 'Headline', max: 32, need: true },
      { k: 'viet', label: 'Vietnamese line', max: 28 },
      { k: 'text', label: 'Text', max: 120, long: true },
      { k: 'picture', label: 'Picture', kind: 'picture' },
      { k: 'price', label: 'Price', max: 6 },
      { k: 'color', label: 'Colour', kind: 'color', options: [['red', 'Red', '#AB221C'], ['navy', 'Navy', '#3A5276'], ['yellow', 'Yellow', '#FBAB1A']] },
      { k: 'button', label: 'Button', kind: 'button', max: 22 },
      { k: 'fine', label: 'Small print', max: 60 },
    ],
    start: { heading: 'Coffee Flight', viet: '', text: 'Salt, egg and condensed milk coffee, side by side.', price: '', color: 'red', button: { label: 'See the menu', link: '#menu' }, fine: '' },
  },
  newsletter: {
    name: 'Newsletter', about: 'A postcard with an email box to join the list',
    fields: [
      { k: 'heading', label: 'Headline', max: 32, need: true },
      { k: 'viet', label: 'Vietnamese line', max: 28 },
      { k: 'text', label: 'Text', max: 120, long: true },
      { k: 'button', label: 'Button', kind: 'button', max: 22, nolink: true, need: true },
      { k: 'thanks', label: 'Message after they join', max: 100, long: true },
    ],
    start: { heading: 'Join the list', viet: '', text: 'New drinks and shop news, by email.', button: { label: 'Sign me up' }, thanks: 'Thank you. You are on the list.' },
  },
  announcement: {
    name: 'Announcement', about: 'A hanging shop sign for big news',
    fields: [
      { k: 'tag', label: 'Tag', max: 14 },
      { k: 'heading', label: 'Headline', max: 32, need: true },
      { k: 'viet', label: 'Vietnamese line', max: 28 },
      { k: 'text', label: 'Text', max: 160, long: true },
      { k: 'picture', label: 'Picture', kind: 'picture' },
      { k: 'button', label: 'Button', kind: 'button', max: 22 },
      { k: 'fine', label: 'Small print', max: 60 },
    ],
    start: { tag: 'New', heading: 'Something new', viet: '', text: 'Tell people what is new and when it starts.', button: { label: 'See the menu', link: '#menu' }, fine: '' },
  },
};

/* Where a button may go: a part of the page, or a full https address. */
export const PLACES = [['#menu', 'The menu'], ['#story', 'Our story'], ['#contact', 'Hours, locations and contact']];
export const okLink = v => PLACES.some(p => p[0] === v) || (/^https:\/\/[^\s"'<>\\]+$/.test(v) && v.length <= 500 && URL.canParse(v));

/* -> what still has to be filled in before it can go live, in words. Empty = ready. */
export function missing(type, data) {
  const out = [];
  for (const f of TYPES[type].fields) {
    const v = data[f.k];
    if (f.kind === 'button') {
      if (f.need && !v?.label) out.push('Add the words on the button.');
      if (!f.nolink && v?.label && !v.link) out.push('Choose where the button goes.');
      if (!f.nolink && v?.link && !okLink(v.link)) out.push('The button address has to start with https://.');
    } else if (f.need && !v) out.push(`Add a ${f.label.toLowerCase()}.`);
  }
  return out;
}
