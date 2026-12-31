/* What each homepage pop-up holds: one list, read by Studio (to build its form) and by the Worker (to check what comes in).
   Change a label or a limit here and both follow. `need` = must be filled in before it can go live; a field without it can be
   switched off in Studio. `in` = the section of the form it belongs to, `eg` = the example it starts with when it is
   switched on; it clears when someone goes to write their own. */
const HEADING = { k: 'heading', in: 'Text', label: 'Headline', max: 32, need: true };
const VIET = { k: 'viet', in: 'Text', label: 'Vietnamese line', max: 28, eg: 'Cà phê sữa đá' };
const TEXT = { k: 'text', in: 'Text', label: 'Description', max: 120, long: true, eg: 'Made fresh, one cup at a time.' };
const FINE = { k: 'fine', in: 'Text', label: 'Small print', max: 60, eg: 'Until we run out' };
const CTA = { k: 'button', in: 'Buttons', label: 'Primary CTA', kind: 'button', max: 22, note: 60, first: { label: 'See the menu', link: '#menu' } };
const CTA2 = { k: 'button2', in: 'Buttons', label: 'Secondary CTA', kind: 'button', max: 22, note: 60, first: { label: 'Find a shop', link: '#contact' } };
// the drawings behind the card, by the ids popup.js knows, each with one of its pictures; Tết picks the year's animal by itself
const ART = { k: 'art', in: 'Illustrations', label: 'Illustrations', kind: 'choice', always: true, options: [['coffee', 'Coffee table', '/popup/art/coffee/phin-stool-0.webp'], ['landmarks', 'Landmarks', '/popup/art/landmarks/turtle-tower-0.webp'], ['farm', 'Coffee farm', '/popup/art/coffee/bean-sack-0.webp'], ['tet', 'Tết', '/popup/art/tet/lion-dance-0.webp'], ['none', 'None', '']] };

// photo pop-ups: one finished picture to the card's edges, and an optional discount
const PHOTO = [
  { k: 'photo', in: 'Photo', label: 'Photo', kind: 'photo', need: true },
  { k: 'side', in: 'Style', label: 'Photo side', kind: 'choice', always: true, options: [['left', 'Left'], ['right', 'Right'], ['top', 'Top']] },
  { k: 'color', in: 'Style', label: 'Colour', always: true, kind: 'color', options: [['paper', 'Paper', '#ECE8E1'], ['red', 'Red', '#AB221C'], ['navy', 'Navy', '#3A5276'], ['yellow', 'Yellow', '#FBAB1A']] },
];
// `big` is the discount itself; the other parts are added one by one. was and now are prices
const OFFER = { k: 'offer', in: 'Offer', label: 'Discount', kind: 'offer',
  parts: [['big', 'Amount', 16, '20% off'], ['lead', 'Text above', 40, 'Save'], ['after', 'Text below', 40, 'any bag of beans'], ['was', 'Price before', 8, '18'], ['now', 'Price after', 8, '14']],
  options: [['words', 'Big words'], ['stamp', 'Stamp']] };

/* A promo code: one object that says everything about it, so other things than a pop-up can hold one too (Studio's promos do).
   { kind: 'text', text } a code to type or say, or { kind: 'qr', qr: what a made one says } or { kind: 'qr', src: an uploaded one };
   lead = the line above it, where = 'both' | 'online' | 'shop'. It only shows the code: the discount itself lives in the register. */
export const CODE = { k: 'code', in: 'Promo code', label: 'Promo code', kind: 'code',
  parts: [['text', 'Promo code', 20, 'WELCOME10'], ['lead', 'Line above the code', 24, 'Use this code'], ['qr', 'What the QR code says', 200, '36streetsofficial.com']],
  kinds: [['text', 'Typed code'], ['qr', 'QR code']], places: [['both', 'Both'], ['online', 'Online'], ['shop', 'In store']],
  first: { text: { kind: 'text', lead: 'Use this code', where: 'both' }, qr: { kind: 'qr', lead: 'Scan this code', where: 'both' } } };

// `photo: true` on pictures = an uploaded one fills that part of the card by itself; the rest are cut-outs that stand on its colour
export const TYPES = {
  promo: {
    name: 'Promotion', about: 'A poster for a drink, a special or a seasonal item',
    fields: [
      ART,
      HEADING, VIET, TEXT, FINE,
      { k: 'pictures', in: 'Pictures', label: 'Pictures', kind: 'pictures', max: 3, need: true, photo: true },
      { k: 'price', in: 'Offer', label: 'Price', max: 6, eg: '13' },
      OFFER, CODE,
      CTA, CTA2,
      { k: 'color', in: 'Style', label: 'Colour', always: true, kind: 'color', options: [['red', 'Red', '#AB221C'], ['navy', 'Navy', '#3A5276'], ['yellow', 'Yellow', '#FBAB1A']] },
    ],
    start: { heading: 'Coffee flight', viet: 'Muối, trứng và bạc xỉu', text: 'Salt coffee, egg coffee and bạc xỉu in three small glasses, so you don’t have to choose.', price: '',
      pictures: [{ src: '/studio/brands/36streets/ca-phe-trung.webp', alt: 'Egg coffee' }, { src: '/studio/brands/36streets/ca-phe-muoi.webp', alt: 'Salt coffee' }, { src: '/studio/brands/36streets/bac-xiu.webp', alt: 'Bạc xỉu' }], color: 'red', button: { label: 'See the menu', link: '#menu' }, fine: '', art: 'coffee' },
  },
  photo: {
    name: 'Photo', about: 'Your own finished photo beside the words, with room for a discount',
    fields: [
      ART,
      HEADING, VIET, TEXT, FINE,
      PHOTO[0], OFFER, CODE, CTA, CTA2, PHOTO[1], PHOTO[2],
    ],
    start: { heading: 'Come sit with us', viet: '', text: 'Coffee dripped slowly, the way we grew up with it.', photo: { src: '/popup/photos/kir-phin.webp', alt: 'A 36 Streets phin filter on a glass in front of two bags of our coffee', focus: [50, 50] }, side: 'left', color: 'paper', button: { label: 'See the menu', link: '#menu' }, fine: '', art: 'coffee' },
  },
  newsletter: {
    name: 'Newsletter', about: 'A photo and an email box to join the list',
    fields: [
      ART,
      HEADING, VIET, TEXT,
      { k: 'thanks', in: 'Text', label: 'Message after they join', max: 100, long: true, eg: 'See you at the counter.' },
      { ...PHOTO[0], need: false, hint: 'Until you add one it shows our street drawing.' },
      OFFER, { ...CTA, nolink: true, need: true }, CTA2, PHOTO[1], PHOTO[2],
    ],
    start: { heading: 'Letters from the counter', viet: 'Thư từ phố cổ', text: 'New drinks, small stories and the odd treat, sent to your inbox now and then.', side: 'left', color: 'paper', button: { label: 'Join us' }, thanks: 'We’ll write when there’s something worth sipping.', art: 'landmarks' },
  },
  announcement: {
    name: 'Announcement', about: 'A hanging shop sign for big news',
    fields: [
      ART,
      HEADING, VIET, { ...TEXT, max: 160 }, FINE,
      { k: 'tag', in: 'Text', label: 'Red tag', max: 14, eg: 'New' },
      { k: 'pictures', in: 'Picture', label: 'Picture', kind: 'pictures', max: 1 },
      CODE, CTA, CTA2,
      { k: 'sign', in: 'Style', label: 'Sign', kind: 'choice', always: true, options: [['dark', 'Dark wood'], ['light', 'Light metal']] },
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
    else if (f.kind === 'offer') {
      if (v && !v.big && (v.lead || v.after)) out.push('Fill in the discount itself, or remove the text around it.');
      else if (v && !v.big && v.was && !v.now) out.push('Add the discount or the price after it.');
    } else if (f.kind === 'code') {
      if (v?.kind === 'text' && !v.text) out.push('Add the promo code.');
      else if (v?.kind === 'qr' && !v.qr && !v.src) out.push('Add the QR code.');
    } else if (f.kind === 'button') {
      if (f.need && !v?.label) out.push('Add the text on the button.');
      if (!f.nolink && v?.label && !v.link) out.push(`Choose where the ${f.label} goes.`);
      if (!f.nolink && v?.label && v.link && !okLink(v.link)) out.push(`The ${f.label} address has to start with https://.`);
    } else if (f.need && !v) out.push(`Add a ${f.label.toLowerCase()}.`);
  }
  return out;
}
