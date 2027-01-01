/* Which Clover item each website menu item is. Ids and sizes must match ITEMS in the menu (menu/menu.js).
   names: an item counts as a match only when its whole Clover name (or every part of "A - B", "A / B", "A (B)")
   is in this list. Accents, capitals and punctuation don't matter, and "12oz" / "16 oz" in the name picks the size.
   PINS settle anything the names can't: PINS.kir.trung = { '12oz': 'CLOVERITEMID' }, or 'CLOVERITEMID+MODIFIERID'
   when the size is a modifier. A pin always wins over the names. Clover ids are not secret. */
export const PINS = { kir: {}, lyn: {} };

export const MENU = {
  trung: { sizes: ['12oz', '16oz'], names: ['Egg Coffee', 'Cà Phê Trứng'] },
  'sua-da': { sizes: ['12oz', '16oz'], names: ['Condensed Milk Coffee', 'Cà Phê Sữa Đá'] },
  muoi: { sizes: ['12oz', '16oz'], names: ['Salt Coffee', 'Cà Phê Muối'] },
  dua: { sizes: ['16oz'], names: ['Coconut Coffee', 'Cà Phê Dừa'] },
  'bac-xiu': { sizes: ['12oz', '16oz'], names: ['Condensed Milk Coffee Latte', 'Bạc Xỉu'] },
  'sua-chua': { sizes: ['16oz'], names: ['Homemade Yogurt Coffee', 'Yogurt Coffee', 'Cà Phê Sữa Chua'] },
  bo: { sizes: ['16oz'], names: ['Avocado Coffee', 'Cà Phê Bơ'] },
  tonic: { sizes: ['16oz'], names: ['Espresso Tonic', 'Cà Phê Tonic'] },
  olong: { sizes: ['16oz'], names: ['Oolong Milk Tea', 'Trà Sữa Ô Long'] },
  matcha: { sizes: ['16oz'], names: ['Matcha Latte', 'Trà Xanh Sữa'] },
  panini: { sizes: ['Each'], names: ['Panini', 'Bánh Mì Truyền Thống'] },
  waffle: { sizes: ['Each'], names: ['Pandan Bubble Waffle', 'Bánh Trứng Gà Non Lá Dứa'] },
  snack: { sizes: ['Each'], names: ['Snack of the Week', 'Ăn Vặt Theo Tuần'] },
  'pho-co': { sizes: ['Combo'], names: ['Phố Cổ Combo', 'Combo Phố Cổ'] },
  flight: { sizes: ['Flight'], names: ['3 Coffee Flight', 'Coffee Flight'] },
};

// The catering packages, by name, only to read their labels: their prices follow ezCater.
export const CATERING = {
  'cat-street': ['Vietnamese Street Combo'], 'cat-flight': ['Coffee Flight Package'], 'cat-lovers': ['Coffee Lover’s', 'Coffee Lovers'],
  'cat-waffle': ['Waffle & Coffee Pairing', 'Waffle and Coffee Pairing'], 'cat-sweet': ['Sweet Treats & Coffee', 'Sweet Treats and Coffee'],
  'cat-matcha': ['Healthy Matcha & Wellness', 'Healthy Matcha and Wellness'], 'cat-boba': ['Bubble Tea Delight'],
};

/* Labels in Clover that say where an item is sold (the API calls them tags). Studio's "Filter by" reads them.
   A label counts when its name has one of these words in it, whatever the accents, capitals or other words: "In-store Kirkland",
   "Online" and "Catering menu" all work. A plain "In-store" means the shop whose register it was typed into. */
export const PLACES = { kir: ['kirkland'], lyn: ['lynnwood'], online: ['online'], catering: ['catering'] };
export const IN_STORE = ['in store', 'instore'];
