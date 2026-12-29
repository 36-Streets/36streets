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
  'cat-phin': { sizes: ['Box'], names: ['Phin Coffee Box'] },
  'cat-egg': { sizes: ['Pack'], names: ['Egg Coffee Party Pack'] },
  'cat-banhmi': { sizes: ['Platter'], names: ['Panini Platter'] },
  'cat-office': { sizes: ['Package'], names: ['Office Morning'] },
};
