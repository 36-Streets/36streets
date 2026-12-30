/* What each homepage pop-up holds: one list, read by Studio (to build its form) and by the Worker (to check what comes in).
   Change a label or a limit here and both follow. `need` = must be filled in before it can go live. */
// the drawings behind the card, by the ids popup.js knows; Tết picks the year's animal by itself
const ART = { k: 'art', label: 'Drawings behind the card', kind: 'choice', options: [['coffee', 'Coffee table'], ['landmarks', 'Hanoi landmarks'], ['farm', 'Coffee farm'], ['tet', 'Tết, with the year’s animal'], ['none', 'None']] };

// photo pop-ups: one finished picture to the card's edges, and an optional discount
const PHOTO = [
  { k: 'photo', label: 'Photo', kind: 'photo', need: true },
  { k: 'side', label: 'Photo goes', kind: 'choice', def: 'left', options: [['left', 'On the left'], ['right', 'On the right'], ['top', 'On top']] },
  { k: 'color', label: 'Colour beside the photo', kind: 'color', options: [['paper', 'Paper', '#ECE8E1'], ['red', 'Red', '#AB221C'], ['navy', 'Navy', '#3A5276'], ['yellow', 'Yellow', '#FBAB1A']] },
];
const OFFER = { k: 'offer', label: 'Discount', kind: 'offer', parts: [['lead', 'Before', 40, 'Save'], ['big', 'The discount', 16, '20% off'], ['after', 'After', 40, 'any bag of beans']], options: [['words', 'Big words'], ['stamp', 'A stamp on the photo']] };

export const TYPES = {
  promo: {
    name: 'Promotion', about: 'A poster for a drink, a special or a seasonal item',
    fields: [
      { k: 'heading', label: 'Headline', max: 32, need: true },
      { k: 'viet', label: 'Vietnamese line', max: 28 },
      { k: 'text', label: 'Text', max: 120, long: true },
      { k: 'pictures', label: 'Pictures', kind: 'pictures', max: 3, need: true },
      { k: 'price', label: 'Price', max: 6 },
      { k: 'color', label: 'Colour', kind: 'color', options: [['red', 'Red', '#AB221C'], ['navy', 'Navy', '#3A5276'], ['yellow', 'Yellow', '#FBAB1A']] },
      { k: 'button', label: 'Button', kind: 'button', max: 22 },
      { k: 'fine', label: 'Small print', max: 60 },
      ART,
    ],
    start: { heading: 'Coffee flight', viet: 'Muối, trứng và bạc xỉu', text: 'Salt coffee, egg coffee and bạc xỉu in three small glasses, so you don’t have to choose.', price: '',
      pictures: [{ src: '/studio/brands/36streets/ca-phe-trung.webp', alt: 'Egg coffee' }, { src: '/studio/brands/36streets/ca-phe-muoi.webp', alt: 'Salt coffee' }, { src: '/studio/brands/36streets/bac-xiu.webp', alt: 'Bạc xỉu' }], color: 'red', button: { label: 'See the menu', link: '#menu' }, fine: '', art: 'coffee' },
  },
  photo: {
    name: 'Photo', about: 'Your own finished photo beside the words, with room for a discount',
    fields: [
      { k: 'heading', label: 'Headline', max: 32, need: true },
      { k: 'viet', label: 'Vietnamese line', max: 28 },
      { k: 'text', label: 'Text', max: 120, long: true },
      ...PHOTO,
      OFFER,
      { k: 'button', label: 'Button', kind: 'button', max: 22 },
      { k: 'fine', label: 'Small print', max: 60 },
      ART,
    ],
    start: { heading: 'Come sit with us', viet: '', text: 'Coffee dripped slowly, the way we grew up with it.', photo: { src: '/popup/photos/kir-phin.webp', alt: 'A 36 Streets phin filter on a glass in front of two bags of our coffee', focus: [50, 50] }, side: 'left', color: 'paper', offer: { lead: '', big: '', after: '', style: 'words' }, button: { label: 'See the menu', link: '#menu' }, fine: '', art: 'coffee' },
  },
  newsletter: {
    name: 'Newsletter', about: 'A photo and an email box to join the list',
    fields: [
      { k: 'heading', label: 'Headline', max: 32, need: true },
      { k: 'viet', label: 'Vietnamese line', max: 28 },
      { k: 'text', label: 'Text', max: 120, long: true },
      { ...PHOTO[0], need: false, hint: 'Without one it shows our street drawing.' }, PHOTO[1], PHOTO[2],
      OFFER,
      { k: 'button', label: 'Button', kind: 'button', max: 22, nolink: true, need: true },
      { k: 'thanks', label: 'Message after they join', max: 100, long: true },
      ART,
    ],
    start: { heading: 'Letters from the counter', viet: 'Thư từ phố cổ', text: 'New drinks, small stories and the odd treat, sent to your inbox now and then.', side: 'left', color: 'paper', offer: { lead: '', big: '', after: '', style: 'words' }, button: { label: 'Join us' }, thanks: 'We’ll write when there’s something worth sipping.', art: 'landmarks' },
  },
  announcement: {
    name: 'Announcement', about: 'A hanging shop sign for big news',
    fields: [
      { k: 'sign', label: 'Sign', kind: 'choice', def: 'dark', options: [['dark', 'Dark wood on twine'], ['light', 'Light painted metal on a chain']] },
      { k: 'tag', label: 'Tag', max: 14 },
      { k: 'heading', label: 'Headline', max: 32, need: true },
      { k: 'viet', label: 'Vietnamese line', max: 28 },
      { k: 'text', label: 'Text', max: 160, long: true },
      { k: 'pictures', label: 'Picture', kind: 'pictures', max: 1 },
      { k: 'button', label: 'Button', kind: 'button', max: 22 },
      { k: 'fine', label: 'Small print', max: 60 },
      ART,
    ],
    start: { sign: 'dark', tag: 'New', heading: 'Something new', viet: '', text: 'Tell people what is new and when it starts.', button: { label: 'See the menu', link: '#menu' }, fine: '', art: 'farm' },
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
    if (f.kind === 'pictures') { if (f.need && !v?.length) out.push('Add a picture.'); }
    else if (f.kind === 'photo') { if (f.need && !v?.src) out.push('Add a photo.'); }
    else if (f.kind === 'offer') { if (v && !v.big && (v.lead || v.after)) out.push('Fill in the discount itself, or clear the words around it.'); }
    else if (f.kind === 'button') {
      if (f.need && !v?.label) out.push('Add the words on the button.');
      if (!f.nolink && v?.label && !v.link) out.push('Choose where the button goes.');
      if (!f.nolink && v?.link && !okLink(v.link)) out.push('The button address has to start with https://.');
    } else if (f.need && !v) out.push(`Add a ${f.label.toLowerCase()}.`);
  }
  return out;
}
