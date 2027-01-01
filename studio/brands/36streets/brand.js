/* Brand pack: 36 Streets. Everything brand-specific lives here; the app reads only these values.
   A new brand = a new folder like this one (brand.js + its assets), no app code changes. */
{
const W = '#FFFBF7', Y = '#FBAB1A', C = '#333132', N = '#3A5276', R = '#AB221C', CR = '#FAF1EC';
const SHORT = {
  'trung': 'Phin coffee, whipped egg yolk, condensed milk',
  'sua-da': 'Phin coffee, condensed milk, ice',
  'muoi': 'Phin coffee, salted cream, condensed milk',
  'dua': 'Iced coffee, coconut cream, toasted coconut',
  'bac-xiu': 'Milk, condensed milk, a little phin coffee, ice',
  'sua-chua': 'Homemade yogurt, phin coffee',
  'bo': 'Avocado, condensed milk, phin coffee',
  'tonic': 'Espresso, tonic water, ice',
  'olong': 'Roasted oolong tea, milk',
  'matcha': 'Matcha, milk, ice',
  'panini': 'Pressed Vietnamese-style sandwich',
  'waffle': 'Pandan waffle, whipped cream, toasted coconut',
  'snack': 'Changes every week',
  'pho-co': 'Panini + 16oz condensed milk coffee',
  'flight': 'Salt coffee, egg coffee, condensed milk latte',
  'cat-street': '5 paninis, 5 condensed milk coffees (16oz)',
  'cat-flight': '10 coffees (16oz): salt, coconut, egg, condensed milk latte, creamy',
  'cat-lovers': '5 condensed milk coffees, 5 creamy coffees (16oz)',
  'cat-waffle': '5 pandan bubble waffles, 5 condensed milk coffees (16oz)',
  'cat-sweet': '5 banana breads, 5 matcha crinkle cookies, 10 coffees',
  'cat-matcha': '5 strawberry matcha lattes, 5 yakult matchas, 10 matcha crinkle cookies',
  'cat-boba': '5 boba milk teas, 5 matcha milk teas, all large'
};
(window.BRANDS = window.BRANDS || {})['36streets'] = {
  name: '36 Streets',
  // homepage pop-ups: the website's own server, its field list and its preview page. Leave this out and Studio has no Pop-ups page.
  designs: {api: '/api/studio/designs'},   // where designs are kept for everyone who signs in (worker/designs.js)
  popups: {api: '/api/studio', fields: '../popup/fields.js', preview: '../popup/preview.html', zone: 'Seattle time',
    site: '36streetsofficial.com',   // the address written under an exported pop-up
    // walls behind an exported pop-up, by its illustrations: numbers from `themes` below, best first. The first one that isn't the card's own colour is used
    walls: {coffee: [0, 5], landmarks: [5, 0], farm: [7, 0], tet: [3, 0], none: [0, 5]},
    photos: [['/popup/photos/kir-storefront.webp', 'The Kirkland shop at night: lit 36 Streets sign, neon open sign and rattan lamps in the window'], ['/popup/photos/lyn-lounge.webp', 'Lynnwood lounge chairs beside the 36 Streets banner and the Ding Tea mural'], ['/popup/photos/kir-counter.webp', 'The Kirkland counter: white plaster bar, espresso machine and trailing plants under the 36 Streets sign'], ['/popup/photos/lyn-window.webp', 'Lynnwood sofa and blue resin table by the front windows, with olive trees and hanging bulbs'], ['/popup/photos/kir-phin.webp', 'A 36 Streets phin filter on a glass in front of two bags of our coffee'], ['/popup/photos/lyn-tables.webp', 'A row of wooden chairs and tables along the bench in Lynnwood']]},
  // campaigns: the website's server, what one is (popup/campaign.js), its preview page, the words new pieces start with, and what to start from
  campaigns: {api: '/api/studio', fields: '../popup/campaign.js', preview: '../popup/hero-preview.html', popup: '../popup/popup.js', css: '../popup/hero.css',
    mail: {subject: 'Your code from 36 Streets', text: 'Thanks for joining us. Here’s your code, ready for your next visit.'},
    promo: {name: 'New promo', act: 'buy', q: 2, usd: 20, what: 'coffee', get: 'usd', pct: 10, off: 2, on: 'waffle', where: 'shop', lim: 'once', when: 'any', ck: 'text', code: '', qr: '', lead: '', d1: '', d2: '', viet: '', head: '', text: '', pic: '/menu/banh-waffle.webp', as: 'hero'},
    news: {name: 'New announcement', act: 'any', q: 1, usd: 20, what: 'coffee', get: 'pct', pct: 10, off: 2, on: 'coffee', where: 'shop', lim: 'every', when: 'any', ck: 'none', code: '', qr: '', lead: '', d1: '', d2: '', viet: '', head: 'Something new is here', text: '', pic: '/menu/ca-phe-muoi.webp', as: 'hero'},
    starts: [
      {id: 'camp-new', name: 'New visitors', about: 'A welcome code, a reminder, then a treat and some news', data: {logo: 'corner', promos: [
        {id: 'w', name: 'Welcome offer', act: 'signup', q: 1, usd: 20, what: 'coffee', get: 'pct', pct: 15, off: 2, on: 'first', where: 'shop', lim: 'once', when: 'any', ck: 'text', code: 'XINCHAO', viet: 'Xin chào', head: '15% off your first cup', text: 'Join the list and your code shows up right away.', pic: '/menu/ca-phe-trung.webp', as: 'hero'},
        {id: 'r', name: 'Code reminder', act: 'held', q: 1, usd: 20, what: 'coffee', get: 'pct', pct: 15, off: 2, on: 'first', where: 'shop', lim: 'once', when: 'any', ck: 'text', code: '', viet: 'Chào bạn', head: '', text: '', pic: '/menu/ca-phe-sua-da.webp', as: 'hero'},
        {id: 'b', name: 'Two coffees, waffle half off', act: 'buy', q: 2, usd: 20, what: 'coffee', get: 'pct', pct: 50, off: 2, on: 'waffle', where: 'shop', lim: 'day', when: 'any', ck: 'text', code: 'WAFFLE', viet: '', head: 'Two coffees, half off a waffle', text: '', pic: '/menu/banh-waffle.webp', as: 'hero'},
        {id: 'n', name: 'New: Avocado Coffee', news: 1, act: 'any', viet: 'Cà phê bơ', head: 'Avocado coffee is here', text: 'Ripe avocado, condensed milk and a slow phin drip.', pic: '/menu/avocado-coffee.webp', as: 'hero', ck: 'none'}],
        nodes: [{id: 's', t: 'start', a: 'n1'}, {id: 'n1', t: 'promo', p: 'w', n: 2, a: 'n2', b: 'n5'}, {id: 'n2', t: 'mail', subject: 'Your welcome code is here', text: 'Show this code at the counter in Kirkland or Lynnwood. We’ll have a cup ready for you.', a: 'n3'}, {id: 'n3', t: 'promo', p: 'r', n: 2, a: 'n4', b: 'n4'}, {id: 'n4', t: 'promo', p: 'b', n: 2, a: 'n5', b: 'n5'}, {id: 'n5', t: 'promo', p: 'n', n: 2}]}},
      {id: 'camp-loyal', name: 'Regulars', about: 'A treat every fifth order and a slow morning special', data: {logo: 'corner', promos: [
        {id: 'm', name: 'Slow morning special', act: 'buy', q: 1, usd: 20, what: 'coffee', get: 'usd', pct: 15, off: 2, on: 'panini', where: 'shop', lim: 'day', when: 'morn', ck: 'text', code: 'SANG', viet: 'Chào buổi sáng', head: '$2 off a panini with your coffee', text: '', pic: '/menu/ca-phe-muoi.webp', as: 'hero'},
        {id: 'p', name: 'Fifth order treat', act: 'nth', q: 5, usd: 20, what: 'coffee', get: 'free', pct: 15, off: 2, on: 'coffee', where: 'shop', lim: 'every', when: 'any', ck: 'text', code: 'CUP5', viet: 'Cảm ơn bạn', head: '', text: '', pic: '/menu/bac-xiu.webp', as: 'hero'}],
        nodes: [{id: 's', t: 'start', a: 'n1'}, {id: 'n1', t: 'if', c: 'seen', v: 2, a: 'n2', b: 'n3'}, {id: 'n2', t: 'promo', p: 'm', n: 2, a: 'n3', b: 'n3'}, {id: 'n3', t: 'promo', p: 'p', n: 3}]}}]},
  fontsCss: 'fonts/fonts.css',   // self-hosted (Dec 14): the Google Fonts link broke once and fonts silently fell back
  fonts: {display: '"Dela Gothic One",sans-serif', script: 'Licorice,cursive', body: '"Be Vietnam Pro",sans-serif', label: '"Work Sans",sans-serif', tag: '"Bebas Neue",sans-serif'},   // tag: the brand line, in the site's stand-in for the logo wordmark
  fontLoads: ['1em "Dela Gothic One"', '1em "Bebas Neue"', '1em Licorice', '1em "Be Vietnam Pro"', '600 1em "Be Vietnam Pro"', '700 1em "Work Sans"'],
  fontSample: 'Cà Phê Trứng Đồ ăn Thực đơn ABC 0123',
  displayShadow: '.07em',                 // hand-painted sign: hard offset shadow, white on light grounds, black .55 on dark
  // rule: the script font only on Vietnamese text; anything else falls back to the body font
  scriptTest: /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i,
  secondLanguage: false,               // Billy, Dec 11: Vietnamese lines off on menu boards (cluttered)
  wideImages: ['panini', 'flight', 'pho-co-combo'],
  drinkCats: ['coffee', 'tea'], drinkRef: 560,          // drink canvases: 529 wide, cup base 60px above the bottom
  drinkHeights: {matcha: 577},
  /* Real-world size of each picture (cm per picture pixel), so products keep true proportions to each other in promos.
     Drink canvases are normalised: glass 410px wide = the faceted 250 ml tumbler, 86 mm across x 90 mm tall (Duralex
     Picardie spec). Panini and waffle are measured against that glass in the Egg-bubble-panini promo, and the panini is
     cross-checked in the Pho co combo photo (glass 143px, two halves 342px = 20.6 cm). Flight + combo trays: glass width. */
  realScale: {drink: 8.6 / 410, panini: .0292, 'banh-waffle': .0391, flight: .0597, 'pho-co-combo': .060, snack: .043,
    'avocado-coffee': .023, 'espresso-tonic': .0238, 'milk-tea': .030},
  uploadWidth: 9,   // cm: an owner's own picture is treated as glass-sized until they nudge it
  title: 'Menu', titleScript: 'Thực đơn', badge: 'Fan favourite', badgeImg: 'heart-0.webp',
  textures: {plaster: 'wall-plaster-768.webp', giay: 'wall-paper-768.webp', leafA: 'shadow-a.webp', leafB: 'shadow-c.webp', wood: ['wood-0.webp', 'wood-1.webp', 'wood-2.webp'], paper: 'paper-rip.webp', paperFill: '#EBE8E0'},   // paper: torn strip, paper above the rip, seamless 1464px repeat   // wood: white pen ink on alpha, 3 boil frames
  // background illustrations: the website's line-drawn Lotties (3840x2160, stroke-only, recoloured by the theme in CSS).
  // Each file draws itself in from frame 0 to `rest`; `loop` = it has its own ambient motion from rest to the end (the spinning hats)
  tagline: [['One', 'Farm'], ['One', 'Sip'], ['One', 'Family']],
  stamp: {text: 'Vietnam', ring: R, fig: N, bg: W, dark: {ring: CR, fig: Y}},   // bg: cream disc so it never gets lost (Billy)   // the price stamp from the Coffee Flight poster
  paperInk: {tk: C},                    // on torn paper (2-tone): theme colours that don't read on the paper fall back to charcoal
  illoStroke: .0019,   // illustration line weight as a share of the frame's short side (about 2px on a 1080p screen)
  illustrations: [
    {id: 'xichlo', n: 'Xích lô', file: 'illo-xichlo.json', rest: 96, drop: [0, 1, 2, 3, 4, 5], dropAt: [24, 9]},
    {id: 'nonla', n: 'Nón lá', file: 'illo-nonla.json', rest: 60, loop: true},
    {id: 'denlong', n: 'Lanterns + stools', file: 'illo-denlong.json', rest: 66},
    {id: 'ngocson', n: 'Ngọc Sơn + Văn Miếu', file: 'illo-ngocson.json', rest: 60}
  ],
  // passing shadows from the website hero: sprite sheets of side-view silhouettes facing right, 12fps loops.
  // nat = stride in heights/s, hm = real height (m), v = walking speed (m/s), d = metres from the wall
  walkers: {
    ganh: {n: 'Shoulder-pole vendor', frames: 19, cols: 5, rows: 4, ar: .9688, nat: .62, hm: 1.62, v: 1.05, d: [1.2, 4]},
    hoa: {n: 'Flower bicycle', frames: 9, cols: 3, rows: 3, ar: 1.1328, nat: .6, hm: 1.6, v: .95, d: [1.5, 4]},
    xichlo: {n: 'Cyclo', frames: 18, cols: 4, rows: 5, ar: 1.2812, nat: 1.0, hm: 1.75, v: 2.3, d: [3.5, 6.5]},
    xedap: {n: 'Bicycle', frames: 26, cols: 5, rows: 6, ar: 1.0703, nat: 1.35, hm: 1.72, v: 3.6, d: [3.5, 7]},
    kids: {n: 'Schoolkids', frames: 32, cols: 5, rows: 7, ar: 1.3047, nat: .74, hm: 1.35, v: 1.0, d: [1, 3.5]},
    aodai: {n: 'Ao dai walker', frames: 23, cols: 7, rows: 4, ar: .5781, nat: .68, hm: 1.62, v: 1.1, d: [1.2, 4]},
    sv: {n: 'Students', frames: 18, cols: 5, rows: 4, ar: 1.0, nat: .71, hm: 1.72, v: 1.2, d: [1.5, 4.5]},
    me: {n: 'Mother and child', frames: 21, cols: 5, rows: 5, ar: .8438, nat: .56, hm: 1.6, v: .9, d: [1.2, 4]},
    xedien: {n: 'E-bike', frames: 15, cols: 4, rows: 4, ar: 1.1094, nat: 2.6, hm: 1.6, v: 4.2, d: [3.5, 7]}
  },
  surfaces: {wood: [.11, .08, .07], plaster: [.35, .16, .22], shadow: ['#5b3b22', '#1c120b'], shadowAlpha: [.42, .5]},   // [colour ground, light ground, dark ground]
  // drip logo Lottie: crop box in comp pixels (x, y, w, h) and how each theme recolours it
  logo: {file: 'driplogo-2s.json', comp: [3840, 2160], crop: [1440, 500, 950, 1190],
    lockup: {mark: [1546, 524, 736, 736], word: [1474, 1464, 880, 198]},   // horizontal lockup: circle + wordmark
    recolor(d, th, paint, rgb) {
      for (const a of d.assets || []) if (a.layers) paint(a.layers, rgb(th.cu));
      for (const l of d.layers) { if (l.nm === 'Circle') paint(l.shapes, rgb(th.ci)); if (/^36 STREETS/.test(l.nm)) paint(l.shapes, rgb(th.wd)); }
    }},
  /* starting points on Studio's start screen: `state` is what differs from a new design. The first of each kind is also that kind's
     picture on the start screen. Pop-ups: `type` and `data` as in popup/fields.js. */
  templates: [
    {id: 'menu-grid', kind: 'menu', name: 'Menu board', about: 'Every item in an even grid', state: {fmt: 'tv', den: 'grid'}},
    {id: 'menu-feat', kind: 'menu', name: 'Featured drink board', about: 'One favourite up front, the rest beside it', state: {fmt: 'tv', den: 'feat', th: 4}},
    {id: 'menu-cards', kind: 'menu', name: 'Menu cards', about: 'Each item on its own card, for a tall TV', state: {fmt: 'vtv', den: 'cards', th: 7}},
    {id: 'menu-print', kind: 'menu', name: 'Printed menu', about: 'A text list for a letter page', state: {fmt: 'print', den: 'list', th: 7, wall: 'giay', shade: 'none'}},
    {id: 'promo-flight', kind: 'promo', name: 'Coffee Flight', about: 'Three drinks in a row, headline and price', state: {fmt: 'tv', th: 7, illo: 'xichlo', promo: {tpl: 'headline', logo: 'stack', head: 'Coffee Flight', price: 13, from: {id: 'flight', size: 'Flight'}, imgs: {headline: [{id: 'muoi', sc: 1}, {id: 'trung', sc: 1}, {id: 'bac-xiu', sc: 1}]}}}},
    {id: 'promo-spread', kind: 'promo', name: 'Egg coffee, waffle and panini', about: 'A few products grouped under the logo', state: {fmt: 'story', th: 0, illo: 'denlong', promo: {tpl: 'spread', logo: 'stack'}}},
    {id: 'promo-single', kind: 'promo', name: 'Coconut Coffee', about: 'One drink on torn paper', state: {fmt: 'ig', th: 0, tone: 'bottom', promo: {tpl: 'single', logo: 'stack', imgs: {single: [{id: 'dua', sc: 1}]}}}},
    {id: 'logo-drip', kind: 'bumper', name: 'Drip logo, animated', about: 'The logo drips once, for TVs and video', state: {fmt: 'tv', th: 0, bump: {style: 'sting'}}},
    {id: 'logo-still', kind: 'bumper', name: 'Logo, still', about: 'For a post or a profile picture', state: {fmt: 'ig', th: 7, bump: {style: 'sting', anim: false}}},
    {id: 'logo-back', kind: 'bumper', name: 'Back in a moment', about: 'A message to hold on a TV', state: {fmt: 'tv', th: 4, bump: {style: 'screen', head: 'Back in a moment'}}}
  ],
  defaults: {on: i => i.cat !== 'catering', featured: ['bac-xiu']},
  cats: {coffee: ['Coffee', 'Cà phê'], tea: ['Tea', 'Trà'], food: ['Food', 'Đồ ăn'], combo: ['Combos', ''], catering: ['Catering', 'Đặt tiệc']},
  // The items are the website's own list (menu/menu.js, loaded before this file): names, pictures, sizes and shops change there.
  // Boards use plain ingredient lists instead of the website's longer descriptions; an item without one here shows the website's.
  items: window.M36Menu.items.map(i => ({...i, desc: SHORT[i.id] || i.desc || ''})),
  pictures: '../menu/',
  menu: {
    live: '/api/menu', register: 'Clover', shops: [['lyn', 'Lynnwood'], ['kir', 'Kirkland']],
    // "Filter by" in every menu picker. Ids are the shops' own, or the other places worker/menu-map.js finds in the register's labels
    places: [['kir', 'In-store Kirkland'], ['lyn', 'In-store Lynnwood'], ['online', 'Online'], ['catering', 'Catering']],
    soldAt: i => i.cat === 'catering' ? ['catering'] : [...i.locs, 'online'],   // for items without a label: what the website's own menu and cart do
    // names and prices Studio carried before it followed the menu (Dec 2026), so designs saved back then update too. Don't change these.
    shipped: {
      'trung': ['Egg Coffee', [['12oz', 6], ['16oz', 6.75]]],
      'sua-da': ['Condensed Milk Coffee', [['12oz', 5.25], ['16oz', 6]]],
      'muoi': ['Salt Coffee', [['12oz', 6], ['16oz', 6.75]]],
      'dua': ['Coconut Coffee', [['16oz', 6.75]]],
      'bac-xiu': ['Condensed Milk Latte', [['12oz', 5.5], ['16oz', 6.25]]],
      'sua-chua': ['Homemade Yogurt Coffee', [['16oz', 7]]],
      'bo': ['Avocado Coffee', [['16oz', 7.25]]],
      'tonic': ['Espresso Tonic', [['16oz', 6.5]]],
      'olong': ['Oolong Milk Tea', [['16oz', 5.75]]],
      'matcha': ['Matcha Latte', [['16oz', 6]]],
      'panini': ['Panini', [['Each', 8.5]]],
      'waffle': ['Pandan Bubble Waffle', [['Each', 6.95]]],
      'snack': ['Snack of the Week', [['Each', 2.5]]],
      'pho-co': ['Phố Cổ Combo', [['Combo', 13.25]]],
      'flight': ['3 Coffee Flight', [['Flight', 12]]]
    }
  },

  // the 10 pairings from the Color combinations board: ground, text, heading, logo circle, cup, wordmark
  themes: [
  {n: 'Yellow wall, charcoal logo', g: Y, tk: C, hd: C, ci: C, cu: '#FFFFFF', wd: C},
  {n: 'Yellow wall, navy logo', g: Y, tk: C, hd: N, ci: N, cu: '#FFFFFF', wd: N},
  {n: 'Yellow wall, red logo', g: Y, tk: C, hd: R, ci: R, cu: CR, wd: R},
  {n: 'Tết red', g: R, tk: CR, hd: Y, ci: Y, cu: R, wd: Y, dark: 1},
  {n: 'Charcoal night', g: C, tk: CR, hd: Y, ci: Y, cu: C, wd: '#FFFFFF', dark: 1},
  {n: 'Navy, cream logo', g: N, tk: CR, hd: CR, ci: CR, cu: N, wd: CR, dark: 1},
  {n: 'Navy, yellow logo', g: N, tk: CR, hd: Y, ci: Y, cu: N, wd: Y, dark: 1},
  {n: 'Cream, navy logo', light: 1, g: W, tk: C, hd: N, ci: N, cu: CR, wd: N},
  {n: 'Cream, yellow logo', light: 1, g: W, tk: C, hd: C, ci: Y, cu: CR, wd: C},
  {n: 'Cream, yellow and charcoal', light: 1, g: W, tk: C, hd: C, ci: Y, cu: C, wd: C}
],
};
}
