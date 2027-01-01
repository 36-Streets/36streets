/* 36 Streets homepage pop-ups: one renderer for the site and for Studio's preview.
   SitePopup.open(data, {base, onSubmit, onClose, animate, layout}) shows one now, replacing any open one (animate:false skips the entrance). SitePopup.auto(list, opts) applies the homepage rules.
   SitePopup.update(data, opts) changes the open one in place, touching only what differs (Studio's preview while someone types); it opens a new one if the type changed.
   SitePopup.hold(data, {base, join, buttons}) builds one without playing it, for Studio's export: seek(ms) puts it at any moment of its entrance or the motion after it. Nothing in it can be tapped:
   no close button, a sign-up form becomes the line `join`, and buttons are left out unless `buttons` is true.
   data-k marks what each piece shows, as field or field.part. Studio's preview adds edit:true (buttons that don't act) and slots:['photo'|'pictures'] (a drop zone where that picture will go); neither is ever saved or sent to visitors.
   data: {id, type:'promo'|'photo'|'newsletter'|'announcement', heading, viet, text, fine, button:{label, link, note} (note = small text under it), button2: a second, outlined button with the same fields,
     promo: pictures:[{src, alt}] (1 to 3 cut-outs, or one {src, alt, full:true, focus:[x, y]}: a photo that fills the coloured side by itself), price (on the stamp), color:'red'|'navy'|'yellow', offer (as below; a stamped offer takes the price's stamp)
     photo and newsletter: photo:{src, alt, focus:[x, y] in % = the part to keep in view} (one finished picture, runs to the card's edges), side:'left'|'right'|'top' (phones always show it on top),
       color:'paper'|'red'|'navy'|'yellow' (the words' side), offer:{lead, big, after, was, now, style:'words'|'stamp'}, for example 'Save' '20% off' 'any bag of beans', with the old and new price
     promo, photo and announcement: code: a promo code in its own box, {kind:'text', text} or {kind:'qr', qr: what it says (needs qr.js), or src: an uploaded one}, with lead (the line above) and where:'both'|'online'|'shop'
     newsletter: thanks (without a photo it shows our street drawing)
     announcement: sign:'dark' (oiled wood on twine, the default)|'light' (painted metal on a chain), tag, pictures:[{src, alt}] (0 or 1),
     art: floating illustrations behind the card, one of SitePopup.themes ('coffee', 'landmarks', 'farm', 'tet', 'none'); left out = the design's own default} */
(function (global) {
  'use strict';
  const F = 1000 / 24, EXPO = 'cubic-bezier(.16,1,.3,1)';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const safeLink = l => /^#[\w-]+$/.test(l || '') || /^https:\/\//i.test(l || '') ? l : '#menu';
  const X = '<button class="p-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.4 18.6 19M19 5 5.2 18.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>';

  /* Sizes and placement, set by eye on the tuning bench. phone = up to 760px wide, tablet = up to 1100px, desk = the rest.
     cards: w = widest the card gets, h = least height (phone: height of the picture area), t = heading size (1 = full), pics[how many] = size and shift of the pictures
     (s = times, x and y = % of their area), stamp: w = width, x = centre in % of the card, y = centre in px from the top.
     themes: the drawings behind the card, one set for all screens with a place on each. Each is pinned to one edge of the card: e = edge (t r b l), at = % along it, out = how much of it shows past the edge
     (over 1 = floating free), w = width in px, r = tilt, flip = mirrored, f = drawn frames (name-0, -1, -2.webp), ar = width / height. Later ones lie on top. */
  /*LAYOUT*/const LAYOUT = {
  "cards": {
    "promo": {
      "desk": {"w":760,"h":380,"t":0.82,"pics":{"1":{"s":0.85,"x":3,"y":-7},"2":{"s":0.8,"x":5,"y":-13},"3":{"s":0.71,"x":5.2,"y":-14.6}},"stamp":{"w":108,"x":42,"y":76}},
      "tablet": {"w":592,"h":380,"t":0.82,"pics":{"1":{"s":0.9,"x":3,"y":-12},"2":{"s":0.84,"x":5,"y":-18},"3":{"s":0.78,"x":5.5,"y":-22.9}},"stamp":{"w":108,"x":42,"y":76}},
      "phone": {"w":344,"h":216,"t":0.9,"pics":{"1":{"s":0.9,"x":0,"y":-2},"2":{"s":0.86,"x":0,"y":-2},"3":{"s":0.83,"x":-0.7,"y":-1.8}},"stamp":{"w":84,"x":18,"y":56}}},
    "photo": {
      "desk": {"w":780,"h":410,"t":0.86,"tw":540,"th":236},
      "tablet": {"w":620,"h":400,"t":0.8,"tw":500,"th":250},
      "phone": {"w":344,"h":204,"t":0.9}},
    "newsletter": {
      "desk": {"w":740,"h":370,"t":0.8,"tw":540,"th":220},
      "tablet": {"w":620,"h":360,"t":0.74,"tw":500,"th":230},
      "phone": {"w":344,"h":168,"t":0.85}},
    "announcement": {
      "desk": {"w":620,"h":290,"t":0.8,"pics":{"1":{"s":1,"x":0,"y":0}}},
      "tablet": {"w":540,"h":290,"t":0.76,"pics":{"1":{"s":1,"x":0,"y":0}}},
      "phone": {"w":336,"h":180,"t":0.85,"pics":{"1":{"s":1,"x":0,"y":0}}}}},
  "themes": {
    "coffee": {"name": "Coffee table", "pieces": [
      {"a": "popup/art/coffee/thermos", "f": 3, "ar": 0.4384,
        "desk": {"e":"r","at":3.3,"out":0.407,"w":117,"r":20.5},
        "tablet": {"e":"r","at":3.3,"out":0.407,"w":117,"r":20.5},
        "phone": {"e":"t","at":66.8,"out":0.409,"w":89,"r":15.5}},
      {"a": "popup/art/coffee/phin-stool", "f": 3, "ar": 0.6026,
        "desk": {"e":"l","at":58,"out":0.874,"w":194,"r":-19},
        "tablet": {"e":"l","at":58,"out":0.874,"w":194,"r":-19},
        "phone": {"e":"t","at":11,"out":0.6,"w":84,"r":-14}},
      {"a": "popup/art/farm/branch-l", "f": 3, "ar": 0.9598,
        "desk": {"e":"l","at":62.2,"out":0.654,"w":349,"r":144},
        "tablet": {"e":"l","at":62.2,"out":0.654,"w":349,"r":144},
        "phone": {"e":"t","at":28.5,"out":0.759,"w":205,"r":-148.5}},
      {"a": "popup/art/coffee/milk-can", "f": 3, "ar": 0.6799,
        "desk": {"e":"r","at":35.5,"out":0.758,"w":154,"r":12},
        "tablet": {"e":"r","at":35.5,"out":0.758,"w":154,"r":12},
        "phone": {"e":"t","at":93,"out":0.52,"w":70,"r":14}},
      {"a": "popup/art/coffee/bean-sack", "f": 3, "ar": 1.662,
        "desk": {"e":"r","at":79,"out":0.445,"w":453,"r":4},
        "tablet": {"e":"r","at":79,"out":0.445,"w":453,"r":4},
        "phone": {"e":"b","at":64.5,"out":0.624,"w":248,"r":-4.5}},
      {"a": "popup/art/coffee/bean-a", "f": 3, "ar": 0.8841,
        "desk": {"e":"t","at":-3.6,"out":1.358,"w":37,"r":20},
        "tablet": {"e":"t","at":-3.6,"out":1.358,"w":37,"r":20},
        "phone": {"e":"t","at":53,"out":2.1,"w":22,"r":20}},
      {"a": "popup/art/coffee/bean-b", "f": 3, "ar": 1,
        "desk": {"e":"l","at":70,"out":2.1,"w":40,"r":-30},
        "tablet": {"e":"l","at":70,"out":2.1,"w":40,"r":-30},
        "phone": {"e":"b","at":8,"out":2.6,"w":22,"r":-30}},
      {"a": "popup/art/coffee/bean-c", "f": 3, "ar": 1.2052,
        "desk": {"e":"l","at":104,"out":1.165,"w":44,"r":12},
        "tablet": {"e":"l","at":104,"out":1.165,"w":44,"r":12},
        "phone": {"e":"b","at":22,"out":1.6,"w":30,"r":12}},
      {"a": "popup/art/coffee/bean-c", "f": 3, "ar": 1.2052,
        "desk": {"e":"r","at":9.3,"out":1.521,"w":44,"r":57.5},
        "tablet": {"e":"r","at":9.3,"out":1.521,"w":44,"r":57.5},
        "phone": {"e":"t","at":84,"out":5.2,"w":24,"r":57.5}},
      {"a": "popup/art/coffee/bean-c", "f": 3, "ar": 1.2052,
        "desk": {"e":"r","at":56.9,"out":2.946,"w":44,"r":-73,"flip":1},
        "tablet": {"e":"r","at":56.9,"out":2.946,"w":44,"r":-73,"flip":1},
        "phone": {"e":"b","at":96,"out":4.6,"w":24,"r":-73,"flip":1}},
      {"a": "popup/art/coffee/bean-c", "f": 3, "ar": 1.2052,
        "desk": {"e":"r","at":26.3,"out":3.094,"w":44,"r":-30.5,"flip":1},
        "tablet": {"e":"r","at":26.3,"out":3.094,"w":44,"r":-30.5,"flip":1},
        "phone": {"e":"t","at":100,"out":6.4,"w":20,"r":-30.5,"flip":1}},
      {"a": "popup/art/coffee/bean-c", "f": 3, "ar": 1.2052,
        "desk": {"e":"l","at":1.9,"out":2.793,"w":44,"r":19,"flip":1},
        "tablet": {"e":"l","at":1.9,"out":2.793,"w":44,"r":19,"flip":1},
        "phone": {"e":"t","at":-1,"out":6.6,"w":22,"r":19,"flip":1}},
      {"a": "popup/art/coffee/bean-c", "f": 3, "ar": 1.2052,
        "desk": {"e":"l","at":109.3,"out":2.626,"w":44,"r":58.5,"flip":1},
        "tablet": {"e":"l","at":109.3,"out":2.626,"w":44,"r":58.5,"flip":1},
        "phone": {"e":"b","at":36,"out":3.4,"w":20,"r":58.5,"flip":1}},
      {"a": "popup/art/farm/branch-l", "f": 3, "ar": 0.9598,
        "desk": {"e":"t","at":71.5,"out":0.607,"w":349,"r":122.5,"flip":1},
        "tablet": {"e":"t","at":71.5,"out":0.607,"w":349,"r":122.5,"flip":1},
        "phone": {"e":"t","at":86,"out":0.56,"w":170,"r":122.5,"flip":1}},
      {"a": "popup/art/farm/leaf-a", "f": 3, "ar": 1.2484,
        "desk": {"e":"t","at":12.3,"out":0.618,"w":224,"r":-146},
        "tablet": {"e":"t","at":12.3,"out":0.618,"w":224,"r":-146},
        "phone": {"e":"b","at":12,"out":0.5,"w":130,"r":12}}]},
    "landmarks": {"name": "Hanoi landmarks", "pieces": [
      {"a": "popup/art/landmarks/khue-van-cac", "f": 3, "ar": 0.8174,
        "desk": {"e":"t","at":96,"out":0.453,"w":226,"r":11},
        "tablet": {"e":"t","at":88.9,"out":0.511,"w":205,"r":11},
        "phone": {"e":"t","at":80,"out":0.6,"w":122,"r":8}},
      {"a": "popup/art/landmarks/turtle-tower", "f": 3, "ar": 0.9424,
        "desk": {"e":"l","at":67.9,"out":0.594,"w":281,"r":-11},
        "tablet": {"e":"l","at":80.5,"out":0.55,"w":205,"r":-11},
        "phone": {"e":"t","at":15,"out":0.6,"w":118,"r":-9}},
      {"a": "popup/art/landmarks/tube-house", "f": 3, "ar": 0.4596,
        "desk": {"e":"r","at":52.2,"out":0.666,"w":136,"r":13},
        "tablet": {"e":"r","at":52,"out":0.6,"w":128,"r":8},
        "phone": {"e":"t","at":48.7,"out":0.553,"w":50,"r":10}},
      {"a": "popup/art/landmarks/the-huc-bridge", "f": 3, "ar": 3.2254,
        "desk": {"e":"t","at":18.7,"out":0.599,"w":440,"r":-8},
        "tablet": {"e":"t","at":27.5,"out":0.504,"w":420,"r":-7},
        "phone": {"e":"b","at":29.1,"out":0.718,"w":214,"r":-5}},
      {"a": "popup/art/landmarks/cyclo", "f": 3, "ar": 1.2456,
        "desk": {"e":"r","at":88,"out":0.52,"w":348,"r":5,"flip":1},
        "tablet": {"e":"b","at":91.7,"out":0.35,"w":310,"r":5,"flip":1},
        "phone": {"e":"b","at":74,"out":0.56,"w":182,"r":4}},
      {"a": "popup/art/landmarks/lotus", "f": 3, "ar": 0.6644,
        "desk": {"e":"l","at":8,"out":0.335,"w":164,"r":-24},
        "tablet": {"e":"l","at":59.1,"out":0.411,"w":164,"r":-24},
        "phone": {"e":"t","at":42,"out":0.52,"w":72,"r":-16}},
      {"a": "popup/art/landmarks/lotus", "f": 3, "ar": 0.6644,
        "desk": {"e":"t","at":63,"out":0.5,"w":158,"r":20,"flip":1},
        "tablet": {"e":"t","at":62,"out":0.5,"w":158,"r":20,"flip":1},
        "phone": {"e":"t","at":58,"out":0.46,"w":64,"r":18,"flip":1}},
      {"a": "popup/art/landmarks/non-la", "f": 3, "ar": 1.2863,
        "desk": {"e":"l","at":28.6,"out":0.79,"w":117,"r":-22},
        "tablet": {"e":"l","at":21.2,"out":0.642,"w":100,"r":-8},
        "phone": {"e":"t","at":32,"out":2.7,"w":44,"r":-18}},
      {"a": "popup/art/landmarks/non-la", "f": 3, "ar": 1.2863,
        "desk": {"e":"t","at":42,"out":0.94,"w":92,"r":12,"flip":1},
        "tablet": {"e":"t","at":42,"out":0.94,"w":88,"r":12,"flip":1},
        "phone": {"e":"b","at":49,"out":1.5,"w":44,"r":14,"flip":1}}]},
    "farm": {"name": "Coffee farm", "pieces": [
      {"a": "popup/art/farm/branch-l", "f": 3, "ar": 0.9598,
        "desk": {"e":"l","at":29.1,"out":0.596,"w":330,"r":52.5,"flip":1},
        "tablet": {"e":"l","at":29.1,"out":0.596,"w":304,"r":52.5,"flip":1},
        "phone": {"e":"t","at":21.8,"out":0.431,"w":165,"r":167,"flip":1}},
      {"a": "popup/art/farm/branch-l", "f": 3, "ar": 0.9598,
        "desk": {"e":"l","at":74,"out":0.6,"w":300,"r":146},
        "tablet": {"e":"l","at":74,"out":0.6,"w":276,"r":146},
        "phone": {"e":"b","at":34.3,"out":0.301,"w":150,"r":146}},
      {"a": "popup/art/farm/branch-r", "f": 3, "ar": 1.1178,
        "desk": {"e":"r","at":18.6,"out":0.383,"w":310,"r":10},
        "tablet": {"e":"r","at":18.6,"out":0.383,"w":285,"r":10},
        "phone": {"e":"t","at":88,"out":0.4,"w":155,"r":10}},
      {"a": "popup/art/farm/leaf-a", "f": 3, "ar": 1.2484,
        "desk": {"e":"r","at":84.8,"out":0.716,"w":250,"r":-92,"flip":1},
        "tablet": {"e":"r","at":84.8,"out":0.716,"w":230,"r":-92,"flip":1},
        "phone": {"e":"b","at":88,"out":0.716,"w":125,"r":-92,"flip":1}},
      {"a": "popup/art/farm/branch-l", "f": 3, "ar": 0.9598,
        "desk": {"e":"t","at":70,"out":0.54,"w":290,"r":122.5,"flip":1},
        "tablet": {"e":"t","at":70,"out":0.54,"w":267,"r":122.5,"flip":1},
        "phone": {"e":"t","at":70,"out":0.54,"w":145,"r":122.5,"flip":1}},
      {"a": "popup/art/farm/leaf-a", "f": 3, "ar": 1.2484,
        "desk": {"e":"t","at":24,"out":0.58,"w":214,"r":-146},
        "tablet": {"e":"t","at":24,"out":0.58,"w":197,"r":-146},
        "phone": {"e":"t","at":27,"out":0.674,"w":107,"r":-146}},
      {"a": "popup/art/coffee/bean-sack", "f": 3, "ar": 1.662,
        "desk": {"e":"l","at":98,"out":0.5,"w":372,"r":-4,"flip":1},
        "tablet": {"e":"b","at":8.7,"out":0.397,"w":342,"r":-4,"flip":1},
        "phone": {"e":"b","at":19.5,"out":0.421,"w":186,"r":9,"flip":1}},
      {"a": "popup/art/farm/leaf-a", "f": 3, "ar": 1.2484,
        "desk": {"e":"b","at":84,"out":0.52,"w":240,"r":-12},
        "tablet": {"e":"b","at":84,"out":0.52,"w":221,"r":-12},
        "phone": {"e":"b","at":84,"out":0.52,"w":120,"r":-12}},
      {"a": "popup/art/coffee/bean-a", "f": 3, "ar": 0.8841,
        "desk": {"e":"l","at":-6,"out":1.5,"w":38,"r":20},
        "tablet": {"e":"l","at":-6,"out":1.5,"w":35,"r":20},
        "phone": {"e":"t","at":12,"out":1.5,"w":19,"r":20}},
      {"a": "popup/art/coffee/bean-b", "f": 3, "ar": 1,
        "desk": {"e":"r","at":82.7,"out":1.07,"w":40,"r":-30},
        "tablet": {"e":"r","at":82.7,"out":1.07,"w":37,"r":-30},
        "phone": {"e":"b","at":88,"out":1.07,"w":20,"r":-30}},
      {"a": "popup/art/coffee/bean-c", "f": 3, "ar": 1.2052,
        "desk": {"e":"b","at":98.8,"out":1.216,"w":44,"r":57.5},
        "tablet": {"e":"b","at":98.8,"out":1.216,"w":40,"r":57.5},
        "phone": {"e":"b","at":98.8,"out":1.216,"w":22,"r":57.5}},
      {"a": "popup/art/coffee/bean-c", "f": 3, "ar": 1.2052,
        "desk": {"e":"t","at":90,"out":2.5,"w":42,"r":-30.5,"flip":1},
        "tablet": {"e":"t","at":90,"out":2.5,"w":39,"r":-30.5,"flip":1},
        "phone": {"e":"t","at":90,"out":2.5,"w":21,"r":-30.5,"flip":1}},
      {"a": "popup/art/coffee/bean-c", "f": 3, "ar": 1.2052,
        "desk": {"e":"l","at":50,"out":3.4,"w":40,"r":19,"flip":1},
        "tablet": {"e":"l","at":50,"out":3.4,"w":37,"r":19,"flip":1},
        "phone": {"e":"b","at":12,"out":1.6,"w":20,"r":19,"flip":1}}]},
    "tet": {"name": "Tết, with the year’s animal", "pieces": [
      {"a": "popup/art/tet/peach-vase", "f": 3, "ar": 0.597,
        "desk": {"e":"l","at":25.3,"out":0.2,"w":311,"r":-40.5},
        "tablet": {"e":"l","at":25.3,"out":0.2,"w":286,"r":-40.5},
        "phone": {"e":"t","at":12,"out":0.4,"w":156,"r":-40.5}},
      {"a": "popup/art/tet/kumquat-tree", "f": 3, "ar": 0.634,
        "desk": {"e":"r","at":24,"out":0.29,"w":258,"r":24.5},
        "tablet": {"e":"r","at":24,"out":0.29,"w":237,"r":24.5},
        "phone": {"e":"t","at":88,"out":0.4,"w":129,"r":24.5}},
      {"a": "popup/art/tet/lion-dance", "f": 3, "ar": 1.2459,
        "desk": {"e":"l","at":52.9,"out":0.49,"w":306,"r":-9},
        "tablet": {"e":"l","at":52.9,"out":0.49,"w":282,"r":-9},
        "phone": {"e":"t","at":47.7,"out":0.673,"w":216,"r":-9}},
      {"a": "popup/art/zodiac/ANIMAL", "f": 3, "ar": 0.8027,
        "desk": {"e":"r","at":54.7,"out":0.525,"w":226,"r":3,"flip":1},
        "tablet": {"e":"r","at":54.7,"out":0.525,"w":208,"r":3,"flip":1},
        "phone": {"e":"t","at":63.8,"out":0.466,"w":164,"r":-13.5,"flip":1}},
      {"a": "popup/art/tet/banh-chung", "f": 3, "ar": 1.9578,
        "desk": {"e":"b","at":96.4,"out":0.478,"w":340,"r":4},
        "tablet": {"e":"b","at":96.4,"out":0.478,"w":313,"r":4},
        "phone": {"e":"b","at":78.1,"out":0.552,"w":170,"r":4}},
      {"a": "popup/art/tet/li-xi", "f": 3, "ar": 0.9444,
        "desk": {"e":"l","at":93,"out":0.539,"w":136,"r":-26},
        "tablet": {"e":"l","at":93,"out":0.539,"w":125,"r":-26},
        "phone": {"e":"b","at":46.5,"out":0.696,"w":68,"r":-26}},
      {"a": "popup/art/tet/lantern", "f": 3, "ar": 0.5991,
        "desk": {"e":"t","at":19.5,"out":0.574,"w":78,"r":-7},
        "tablet": {"e":"t","at":19.5,"out":0.574,"w":72,"r":-7},
        "phone": {"e":"t","at":19.5,"out":0.574,"w":39,"r":-7}},
      {"a": "popup/art/tet/lantern", "f": 3, "ar": 0.5991,
        "desk": {"e":"l","at":15.9,"out":0.804,"w":109,"r":9},
        "tablet": {"e":"l","at":15.9,"out":0.804,"w":100,"r":9},
        "phone": {"e":"t","at":12,"out":0.804,"w":55,"r":9}},
      {"a": "popup/art/tet/blossom-a", "f": 3, "ar": 0.9691,
        "desk": {"e":"t","at":81.5,"out":0.844,"w":72,"r":10},
        "tablet": {"e":"t","at":81.5,"out":0.844,"w":66,"r":10},
        "phone": {"e":"b","at":23.4,"out":0.534,"w":59,"r":10}},
      {"a": "popup/art/tet/blossom-b", "f": 3, "ar": 1.0201,
        "desk": {"e":"l","at":16,"out":2.6,"w":44,"r":-14},
        "tablet": {"e":"l","at":16,"out":2.6,"w":40,"r":-14},
        "phone": {"e":"t","at":12,"out":1.6,"w":22,"r":-14}},
      {"a": "popup/art/tet/blossom-a", "f": 3, "ar": 0.9691,
        "desk": {"e":"r","at":72.4,"out":2.288,"w":40,"r":48},
        "tablet": {"e":"r","at":72.4,"out":2.288,"w":37,"r":48},
        "phone": {"e":"b","at":88,"out":1.6,"w":20,"r":48}},
      {"a": "popup/art/tet/petal", "f": 3, "ar": 1.1216,
        "desk": {"e":"l","at":101.2,"out":4.301,"w":24,"r":30},
        "tablet": {"e":"l","at":101.2,"out":4.301,"w":22,"r":30},
        "phone": {"e":"b","at":12,"out":1.6,"w":12,"r":30}},
      {"a": "popup/art/tet/petal", "f": 3, "ar": 1.1216,
        "desk": {"e":"l","at":27,"out":5.761,"w":22,"r":-40},
        "tablet": {"e":"l","at":27,"out":5.761,"w":20,"r":-40},
        "phone": {"e":"t","at":12,"out":1.6,"w":11,"r":-40}},
      {"a": "popup/art/tet/petal", "f": 3, "ar": 1.1216,
        "desk": {"e":"r","at":20.3,"out":5.3,"w":20,"r":75},
        "tablet": {"e":"r","at":20.3,"out":5.3,"w":18,"r":75},
        "phone": {"e":"t","at":88,"out":1.6,"w":10,"r":75}}]},
    "none": {"name": "None", "pieces": []}}};/*END*/
  const DEFAULT_ART = {promo: 'coffee', photo: 'coffee', newsletter: 'landmarks', announcement: 'farm'};
  // Vietnamese zodiac: [width, height] of each drawing. From October on, the animal is the coming year's. art: 'tet-rooster' asks for one by name.
  const ZODIAC = {rat: [655, 816], buffalo: [655, 816], tiger: [588, 816], cat: [560, 816], dragon: [550, 816], snake: [658, 816], horse: [655, 816], goat: [655, 816], monkey: [656, 816], rooster: [655, 816], dog: [503, 816], pig: [655, 816]};
  const animal = a => { const now = new Date(), k = (/^tet-(\w+)$/.exec(a || '') || [])[1]; return ZODIAC[k] ? k : Object.keys(ZODIAC)[(now.getFullYear() + (now.getMonth() > 8 ? 1 : 0) - 4) % 12]; };
  const small = () => matchMedia('(max-width:760px)').matches, screen = () => small() ? 'phone' : matchMedia('(max-width:1100px)').matches ? 'tablet' : 'desk';
  // the year's animal stands in for ANIMAL, at the same height
  const real = (p, z) => { if (!/ANIMAL$/.test(p.a)) return p; const [w, h] = ZODIAC[z]; return {...p, a: p.a.replace('ANIMAL', z), w: Math.round(p.w * (w / h) / p.ar), ar: w / h}; };
  const at = (p, s) => ({a: p.a, f: p.f, ar: p.ar, ...p[s]});
  const pin = q => { const o = q.out, at = q.at + '%'; return `--w:${q.w};--ar:${q.ar};--r:${q.r};` + {t: `left:${at};top:0;translate:-50% ${-o * 100}%`, b: `left:${at};top:100%;translate:-50% ${(o - 1) * 100}%`, l: `left:0;top:${at};translate:${-o * 100}% -50%`, r: `left:100%;top:${at};translate:${(o - 1) * 100}% -50%`}[q.e]; };
  const piece = (q, i, base) => `<div class="p-pc${q.out > 1 ? ' p-loose' : ''}${q.flip ? ' p-flip' : ''}" data-e="${q.e}" data-o="${q.out}" style="--d:${(4.2 + i * 37 % 23 / 10).toFixed(1)}s;--dl:-${(i * 1.3).toFixed(1)}s;${pin(q)}"><div class="p-mv"><div class="p-id" data-f="${q.f}">${Array.from({length: q.f}, (_, k) => `<img ${k ? 'data-' : ''}src="${base}${q.a}-${k}.webp" alt="" decoding="async">`).join('')}</div></div></div>`;
  function art(d, type, base, L) {
    const t = L.themes[String(d.art || '').replace(/^tet-\w+$/, 'tet')] || L.themes[DEFAULT_ART[type]], z = animal(d.art);
    return `<div class="p-art" aria-hidden="true">${t.pieces.map((p, i) => piece(real(at(p, screen()), z), i, base)).join('')}</div>`;
  }
  function dress(dlg, type, L) {
    const c = {...LAYOUT.cards[type][screen()], ...(L.cards[type] || {})[screen()]}, S = (el, v) => { if (el) for (const k in v) el.style.setProperty('--' + k, v[k]); }, p = dlg.querySelector('.p-pics'), m = p && c.pics[p.dataset.n];
    S(dlg.querySelector('.p-rig'), {cw: c.w, ch: c.h, t: c.t, tw: c.tw || c.w, th: c.th || c.h}); const o = dlg.querySelector('.p-offer strong'); if (o) { o.style.fontSize = '40px'; o.style.fontSize = Math.min(small() ? 76 : 88, 40 * o.parentNode.clientWidth / o.scrollWidth * .985).toFixed(1) + 'px'; } const q = dlg.querySelector('.p-codet'); if (q) { q.style.fontSize = '30px'; q.style.fontSize = Math.min(30, 30 * (q.closest('.p-codew').clientWidth - (q.nextElementSibling ? 58 : 0)) / q.scrollWidth).toFixed(1) + 'px'; }
    if (m) S(p, {ps: m.s, px: m.x, py: m.y}); if (c.stamp) S(dlg.querySelector('.p-stamp'), {sw: c.stamp.w, sx: c.stamp.x, sy: c.stamp.y});
  }
  // the drawings grow or shrink with the room above the card, so heads aren't cut off on short screens
  function fitArt(dlg) { const rig = dlg.querySelector('.p-rig'), room = Math.max(parseFloat(getComputedStyle(rig).marginTop), (innerHeight - rig.offsetHeight) / 2); dlg.querySelector('.p-art').style.setProperty('--s', Math.min(1, Math.max(.55, room / (small() ? 104 : 212))).toFixed(3)); }
  // from its place back behind the card, in the piece's own turned axes
  function tuck(pc) {
    const o = Math.min(+pc.dataset.o, 3), h = pc.offsetHeight, w = pc.offsetWidth, k = o + .12, r = -parseFloat(getComputedStyle(pc).getPropertyValue('--r')) * Math.PI / 180;
    const [x, y] = {t: [0, h * k], b: [0, -h * k], l: [w * k, 0], r: [-w * k, 0]}[pc.dataset.e];
    return `translate(${(x * Math.cos(r) - y * Math.sin(r)).toFixed(1)}px,${(x * Math.sin(r) + y * Math.cos(r)).toFixed(1)}px) rotate(${pc.dataset.e === 'l' || pc.dataset.e === 't' ? -14 : 14}deg) scale(.72)`;
  }
  const POP = 'cubic-bezier(.3,1.45,.55,1)';
  const growAt = i => 620 + i * 95;
  // the same entrance, paused, with every drawn frame loaded; a piece only shows once its turn has come
  async function growHeld(dlg) {
    const out = [];
    await Promise.all([...dlg.querySelectorAll('.p-pc')].map(async (pc, i) => {
      const mv = pc.firstElementChild, im = [...mv.querySelectorAll('img')]; im.slice(1).forEach(m => { m.src = m.dataset.src; });
      try { await Promise.all(im.map(m => m.decode())); } catch (_) { pc.remove(); return; }
      mv.classList.add('on'); out.push(mv.animate({transform: [tuck(pc), 'none']}, {duration: 820, delay: growAt(i), easing: POP, fill: 'both'}), mv.animate({opacity: [0, 1]}, {duration: 1, delay: growAt(i), fill: 'both'}));
    })); return out;
  }
  async function growArt(dlg, animate, only) {
    const from = performance.now();
    await Promise.all((only || [...dlg.querySelectorAll('.p-pc')]).map(async (pc, i) => {
      const mv = pc.firstElementChild; const im = [...mv.querySelectorAll('img')]; try { await im[0].decode(); } catch (_) { pc.remove(); return; }   // a missing picture is left out
      // the drawing shows with its first frame; the wobble frames load after and then it boils
      const boil = async () => { if (still() || (navigator.connection || {}).saveData) return; try { await Promise.all(im.slice(1).map(m => { m.src = m.dataset.src; return m.decode(); })); mv.classList.add('boil'); } catch (_) {} };
      if (!animate || still()) { mv.classList.add('on'); boil(); return; }
      await new Promise(r => setTimeout(r, Math.max(i * 60, growAt(i) - (performance.now() - from)))); if (dlg._closing || !dlg.isConnected) return;
      const a = mv.animate({transform: [tuck(pc), 'none']}, {duration: 820, easing: POP, fill: 'both'}); a.pause(); mv.classList.add('on'); await film([a], 820); if (!dlg._closing) { a.cancel(); boil(); }
    }));
  }

  let uid = 0, current = null, was = '';

  const head = d => `<h2 id="pop-h${uid}" tabindex="-1" data-k="heading"${(d.heading || '').length > 20 ? ' class="p-long"' : ''}>${esc(d.heading)}</h2>` + (d.viet ? `<p class="p-vn" lang="vi" data-k="viet">${esc(d.viet)}</p>` : '');
  const text = d => d.text ? `<p class="p-text" data-k="text">${esc(d.text)}</p>` : '';
  // one button on its own, or a row when there are two or one has a note under it
  const act = (b, alt, edit) => { if (!b || !b.label) return ''; const n = b.note ? `pop-n${uid}${alt ? 'b' : ''}` : ''; return `<div class="p-act"><${edit ? 'span' : `a href="${esc(safeLink(b.link))}"${n ? ` aria-describedby="${n}"` : ''}`} class="p-go${alt ? ' p-alt' : ''}"><span data-k="button${alt ? '2' : ''}.label">${esc(b.label)}</span></${edit ? 'span' : 'a'}>${n ? `<small class="p-note" id="${n}" data-k="button${alt ? '2' : ''}.note">${esc(b.note)}</small>` : ''}</div>`; };
  const go = d => { const a = act(d.button, false, d.edit) + act(d.button2, true, d.edit); return a ? `<div class="p-acts">${a}</div>` : ''; };
  const fine = d => d.fine ? `<p class="p-fine" data-k="fine">${esc(d.fine)}</p>` : '';
  const url = (s, base) => esc(/^(https:|data:|blob:|\/)/.test(s) ? s : base + s);
  const PAINT = ['paper', 'red', 'navy', 'yellow'], face = d => `data-side="${['left', 'right', 'top'].includes(d.side) ? d.side : 'left'}" data-color="${PAINT.includes(d.color) ? d.color : 'paper'}"`;
  const filled = (p, base) => { const f = (p.focus || []).map(n => Math.min(100, Math.max(0, +n || 0))); return `<img src="${url(p.src, base)}" alt="${esc(p.alt)}" style="object-position:${f.length === 2 ? f[0] + '% ' + f[1] + '%' : '50% 50%'}">`; };
  const shot = (p, base, zone = '') => `<div class="p-shot" data-k="photo">${p && p.src ? filled(p, base) : ''}${zone}</div>`;
  const money = v => /^[\d.]/.test(v) ? '$' + v : v;
  const cost = o => o.was || o.now ? `<p class="p-cost">${o.was ? `<s><span class="p-sr">Was </span><span data-k="offer.was">${esc(money(o.was))}</span></s> ` : ''}${o.now ? `<b>${o.was ? '<span class="p-sr">Now </span>' : ''}<span data-k="offer.now">${esc(money(o.now))}</span></b>` : ''}</p>` : '';
  const deal = d => { const o = d.offer; if (!o) return ''; const s = k => o[k] ? `<span data-k="offer.${k}">${esc(o[k])}</span> ` : ''; return (!o.big ? '' : o.style === 'stamp' ? `<p class="p-line">${s('lead')}<b data-k="offer.big">${esc(o.big)}</b> ${s('after')}</p>` : `<p class="p-offer">${s('lead')}<strong data-k="offer.big">${esc(o.big)}</strong> ${s('after')}</p>`) + cost(o); };
  const seal = d => { const o = d.offer; if (!o || !o.big || o.style !== 'stamp') return ''; const w = String(o.big).trim().split(/\s+/), l = w.length > 1 ? w.pop() : ''; return stamp(w.join(' '), l, 'offer.big'); };
  const drop = (d, k, words) => (d.slots || []).includes(k) ? `<div class="p-drop" data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><b>${words}</b><span>Drop it here, or tap to choose</span></div>` : '';
  const pics = (d, base, max) => { const l = (d.pictures || []).slice(0, max), z = l.length ? '' : drop(d, 'pictures', 'Add a picture'); if (z) return `<div class="p-pics" data-n="0">${z}</div>`; return l.length ? `<div class="p-pics" data-n="${l.length}" data-k="pictures">${l.map(p => `<img src="${url(p.src, base)}" alt="${esc(p.alt)}">`).join('')}</div>` : ''; };

  // the promo code in its box. A typed code can be copied with a tap; a QR code that holds a web address opens it, since nobody can scan their own screen
  const PLACE = {both: 'Online and in store', online: 'Online orders only', shop: 'In store only'}, COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h11v11H9zM15 9V4H4v11h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function coupon(d, base) {
    const c = d.code; if (!c || !c.kind) return '';
    const fixed = d.edit || d.still, lead = c.lead ? `<small class="p-lead" data-k="code.lead">${esc(c.lead)}</small>` : '', where = PLACE[c.where] || PLACE.both, place = `<small class="p-where" data-k="code.where"${fixed ? '' : ' role="status"'}>${where}</small>`;
    if (c.kind === 'text') { if (!c.text) return ''; const t = `<span class="p-codet" data-k="code.text">${esc(c.text)}</span>${d.still ? '' : COPY}`;
      return `<div class="p-tix">${lead}<div class="p-codew">${fixed ? `<span class="p-code">${t}</span>` : `<button class="p-code" type="button" aria-label="Copy the code ${esc(c.text)}">${t}</button>`}</div>${place}</div>`; }
    const to = !c.src && global.QRPic ? global.QRPic.link(c.qr) : '', src = c.src ? url(c.src, base) : global.QRPic ? global.QRPic(c.qr) : '', open = to && !fixed; if (!src && !(d.slots || []).includes('code')) return '';
    const box = src ? `<${open ? `a href="${esc(to)}" target="_blank" rel="noopener"` : 'span'} class="p-qr" data-k="code.qr"><img src="${src}" alt="QR code${to ? ` for ${esc(to)}` : ''}"></${open ? 'a' : 'span'}>` : `<div class="p-qr">${drop(d, 'code', 'Add a QR code').replace('Drop it here, or tap to choose', 'Drop it or tap')}</div>`;
    return `<div class="p-tix p-scan">${box}<div class="p-say">${lead}${place}</div></div>`;
  }

  function copy(btn) {   // a tap on the code
    const w = btn.closest('.p-tix').querySelector('.p-where'), t = btn.querySelector('.p-codet'), was = btn._was || (btn._was = w.textContent);
    const pick = () => { const s = getSelection(); s.selectAllChildren(t); w.textContent = 'Press and hold to copy'; };   // no permission to copy: at least it is selected
    try { navigator.clipboard.writeText(t.textContent).then(() => { w.textContent = 'Copied'; }, pick); } catch (_) { pick(); } clearTimeout(btn._t); btn._t = setTimeout(() => { w.textContent = was; }, 2200);
  }

  function stamp(big, low, k = 'price') {   // low = a second, smaller line
    const id = 'pst' + uid, p = String(big), n = p.length;
    return `<div class="p-stamp" data-k="${k}"><svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="${id}" d="M100,100 m-66,0 a66,66 0 1,1 132,0 a66,66 0 1,1 -132,0"/></defs><circle cx="100" cy="100" r="90" fill="none" stroke="#AB221C" stroke-width="5"/><circle cx="100" cy="100" r="50" fill="none" stroke="#AB221C" stroke-width="2.5"/><text fill="#AB221C" style="font:700 19px 'Work Sans',sans-serif"><textPath href="#${id}" textLength="408" lengthAdjust="spacing">VIETNAM · VIETNAM · </textPath></text><text x="100" y="${low ? 92 : 102}" fill="#3A5276" text-anchor="middle" dominant-baseline="central" style="font:400 ${n < 4 ? (low ? 33 : n < 3 ? 41 : 32) : n < 5 ? 29 : 20}px 'Dela Gothic One',sans-serif">${esc(p)}</text>${low ? `<text x="100" y="121" fill="#3A5276" text-anchor="middle" dominant-baseline="central" style="font:400 ${low.length < 5 ? 20 : 13}px 'Dela Gothic One',sans-serif">${esc(low.toUpperCase())}</text>` : ''}</svg></div>`;
  }
  const mark = () => { const id = 'pmk' + uid; return `<svg class="p-mark" viewBox="0 0 172 90" aria-hidden="true" fill="none" stroke="currentColor"><defs><path id="${id}" d="M45,45 m-30,0 a30,30 0 1,1 60,0 a30,30 0 1,1 -60,0"/></defs><circle cx="45" cy="45" r="42" stroke-width="2"/><circle cx="45" cy="45" r="24" stroke-width="1.3"/><text fill="currentColor" stroke="none" style="font:700 10.5px 'Work Sans',sans-serif"><textPath href="#${id}" textLength="184" lengthAdjust="spacing">HÀ NỘI · PHỐ CỔ · HÀ NỘI · PHỐ CỔ · </textPath></text><text x="45" y="46" fill="currentColor" stroke="none" text-anchor="middle" dominant-baseline="central" style="font:400 21px 'Dela Gothic One',sans-serif">36</text>${[22, 34, 46, 58, 70].map(y => `<path stroke-width="1.8" d="M88 ${y}q10-7 20 0t20 0t20 0t20 0"/>`).join('')}</svg>`; };

  const STREET = {src: 'story/s1/street-0.webp', alt: '', focus: [66, 60]};
  const make = {
    promo: (d, b) => { const whole = (d.pictures || []).find(p => p.full); return `<div class="p-box p-promo" data-color="${['red', 'navy', 'yellow'].includes(d.color) ? d.color : 'red'}"><div class="p-wall">${whole ? `<div class="p-fill">${filled(whole, b)}</div>` : `<img class="p-leaf" src="${b}shadow-a.webp" alt="">`}<div class="p-sheet"></div></div>${whole ? '<div class="p-pics p-whole" data-n="0" data-k="pictures"></div>' : pics(d, b, 3) || '<div class="p-pics" data-n="0"></div>'}${seal(d) || (d.price ? `<span class="p-sr">$${esc(String(d.price).replace(/^\$/, ''))}</span>` + stamp('$' + String(d.price).replace(/^\$/, '')) : '')}<div class="p-words">${head(d)}${deal(d)}${text(d)}${coupon(d, b)}${go(d)}${fine(d)}</div>${X}</div>`; },
    photo: (d, b) => `<div class="p-box p-photo" ${face(d)}>${shot(d.photo, b, drop(d, 'photo', 'Add a photo'))}${seal(d)}<div class="p-words">${head(d)}${deal(d)}${text(d)}${coupon(d, b)}${go(d)}${fine(d)}</div>${X}</div>`,
    newsletter: (d, b) => `<div class="p-box p-photo p-post" ${face(d)}>${shot(d.photo && d.photo.src ? d.photo : STREET, b, drop(d, 'photo', 'Add a photo'))}${seal(d)}<div class="p-back"><div class="p-frank">${mark()}<div class="p-tem"></div></div>${head(d)}${deal(d)}${text(d)}<form novalidate><label for="pop-e${uid}">${d.phone ? 'Your email or phone number' : 'Your email'}</label><div class="p-row"><input id="pop-e${uid}" name="email" type="${d.phone ? 'text' : 'email'}" autocomplete="email" inputmode="email" maxlength="254" required aria-describedby="pop-m${uid}"><${d.edit ? 'span' : 'button type="submit"'} class="p-go"><span data-k="button.label">${esc(d.button && d.button.label || 'Sign up')}</span></${d.edit ? 'span' : 'button'}></div><input class="p-hp" name="hp_note" tabindex="-1" autocomplete="off" aria-hidden="true">${d.button && d.button.note ? `<small class="p-note" data-k="button.note">${esc(d.button.note)}</small>` : ''}<p class="p-msg" id="pop-m${uid}" role="status"></p></form>${go({button2: d.button2, edit: d.edit})}</div>${X}</div>`,
    announcement: (d, b) => { const p = pics(d, b, 1); return `<div class="p-hang"><div class="p-box p-sign ${d.sign === 'light' ? 'p-light' : 'p-dark'} ${p ? 'p-has' : 'p-plain'}"><div class="p-board"></div><i class="p-rope l"></i><i class="p-rope r"></i>${d.tag ? `<span class="p-tag" data-k="tag">${esc(d.tag)}</span>` : ''}<div class="p-words">${head(d)}${text(d)}${coupon(d, b)}${go(d)}${fine(d)}</div>${p}${X}</div></div>`; }
  };

  // hand-drawn outline, 3 frames (the menu cards' recipe)
  function sketch(box, R) {
    const w = box.offsetWidth, h = box.offsetHeight; if (!w || (box._w === w && box._h === h)) return; box._w = w; box._h = h;
    let s = 0; const rnd = () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
    const P = [], line = (x0, y0, x1, y1, nx, ny) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 6); for (let i = 0; i < n; i++) P.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, nx, ny]); };
    const arc = (cx, cy, a) => { for (let i = 0; i < 7; i++) { const t = a + Math.PI / 2 * i / 7; P.push([cx + R * Math.cos(t), cy + R * Math.sin(t), Math.cos(t), Math.sin(t)]); } };
    line(R, 0, w - R, 0, 0, -1); arc(w - R, R, -Math.PI / 2); line(w, R, w, h - R, 1, 0); arc(w - R, h - R, 0); line(w - R, h, R, h, 0, 1); arc(R, h - R, Math.PI / 2); line(0, h - R, 0, R, -1, 0); arc(R, R, Math.PI);
    const pass = (amp, cover, start) => { const N = P.length, k = [1, 2, 3, 5].map(f => [Math.round(f * (1 + rnd() * 3)), rnd() * 6.28, amp / Math.sqrt(f)]); let o = ''; for (let i = 0; i <= N * cover; i++) { const p = P[(Math.floor(start * N) + i) % N]; let q = 0; for (const [f, ph, a] of k) q += a * Math.sin(i / N * 6.283 * f + ph); o += (i ? 'L' : 'M') + (p[0] + p[2] * q + 6).toFixed(1) + ' ' + (p[1] + p[3] * q + 6).toFixed(1); } return o; };
    let html = ''; for (let f = 0; f < 3; f++) { s = 71 + f * 977; html += `<g><path d="${pass(.8, 1.02, rnd())}"/><path class="p" d="${pass(1.7, 1.04, .2)}"/><path class="b" d="${pass(1.3, .45, rnd())}"/></g>`; }
    let svg = box.querySelector(':scope>.p-sk'); if (!svg) { box.insertAdjacentHTML('beforeend', '<svg class="p-sk" aria-hidden="true"></svg>'); svg = box.lastElementChild; }
    svg.setAttribute('viewBox', `0 0 ${w + 12} ${h + 12}`); svg.innerHTML = html;
  }

  const draw = (dlg, R) => { sketch(dlg.querySelector('.p-box'), R); const t = dlg.querySelector('.p-tix'); if (t) sketch(t, 14); };   // the card, and the promo code's box on it

  // a lone picture is cropped to what's in it, so empty margins in a cut-out don't make it look small
  async function trim(im) {
    im.style.visibility = 'hidden';
    try { await im.decode(); const W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 160 / Math.max(W, H)), w = Math.ceil(W * k), h = Math.ceil(H * k), c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const a = x.getImageData(0, 0, w, h).data; let l = w, t = h, r = 0, b = 0;
      for (let i = 0; i < w * h; i++) if (a[i * 4 + 3] > 24) { const p = i % w, q = i / w | 0; if (p < l) l = p; if (p > r) r = p; if (q < t) t = q; if (q > b) b = q; }
      const X0 = Math.max(0, (l - 1) / k), Y0 = Math.max(0, (t - 1) / k), X1 = Math.min(W, (r + 2) / k), Y1 = Math.min(H, (b + 2) / k);
      if (r > l && b > t && (X1 - X0) * (Y1 - Y0) < W * H * .94) { c.width = X1 - X0; c.height = Y1 - Y0; x.drawImage(im, -X0, -Y0); im.src = c.toDataURL('image/webp', .92); await im.decode(); }
    } catch (_) {} im.style.visibility = '';
  }

  // the site's film look: motion only changes on a 24fps clock
  function film(anims, dur) {
    return new Promise(done => { anims.forEach(a => a.pause()); const t0 = performance.now(); let last = -1, over = false;
      const end = () => { if (!over) { over = true; done(); } };
      const tick = now => { if (over) return; const k = Math.floor((now - t0) / F); if (k !== last) { last = k; anims.forEach(a => { a.currentTime = Math.max(0, k * F); }); } if (now - t0 < dur) requestAnimationFrame(tick); else end(); };
      requestAnimationFrame(tick); setTimeout(end, dur + 400); });   // the timer finishes the job if the tab is in the background
  }
  const swing = (deg, n) => { const k = []; for (let i = 0; i <= n; i++) { const t = i / n; k.push(deg * Math.exp(-4 * t) * Math.cos(t * Math.PI * 5)); } return k; };
  const inner = dlg => [...dlg.querySelectorAll('.p-words>*,.p-back>*')];
  function enter(dlg, type, hold) {   // hold: hand the motion over instead of playing it
    if (!hold && still()) return;
    const el = dlg.querySelector('.p-body').firstElementChild, a = [dlg.animate({'--bd': [0, 1]}, {duration: 400, fill: 'both'})], o = {fill: 'both', easing: EXPO}, late = type === 'announcement' ? 420 : 320;
    if (type === 'announcement') { const h = Math.round(innerHeight * .9), ks = swing(5, 40);
      a.push(el.animate({translate: [`0 ${-h}px`, '0 0']}, {...o, duration: 900}), el.animate({rotate: ks.map(d => d.toFixed(2) + 'deg')}, {duration: 3000, fill: 'both', delay: 120}));
    } else if (type === 'newsletter') a.push(el.animate({translate: ['60vw 24vh', '0 0'], rotate: ['16deg', '0deg']}, {...o, duration: 1100}));
    else a.push(el.animate({translate: ['0 140px', '0 0'], opacity: [0, 1]}, {...o, duration: 1000}));
    inner(dlg).forEach((n, i) => a.push(n.animate({transform: ['translateY(34px)', 'none'], opacity: [0, 1]}, {...o, duration: 800, delay: late + i * 70})));
    dlg.querySelectorAll('.p-pics img').forEach((im, i) => a.push(im.animate({transform: ['translateY(110px) rotate(5deg)', 'none'], opacity: [0, 1]}, {...o, duration: 1000, delay: late - 120 + i * 100})));
    const ph = dlg.querySelector('.p-shot img,.p-fill img'); if (ph) a.push(ph.animate({scale: [1.16, 1]}, {...o, duration: 1500}));
    const s = dlg.querySelector('.p-stamp,.p-tag'); if (s) a.push(s.animate({scale: [1.9, .93, 1.03, 1], opacity: [0, 1, 1, 1]}, {duration: 460, delay: 960, fill: 'both', easing: 'ease-out'}));
    const x = dlg.querySelector('.p-x'); if (x) a.push(x.animate({scale: [.3, 1], opacity: [0, 1]}, {duration: 420, delay: 760, fill: 'both', easing: POP}));
    if (hold) return a;
    film(a, type === 'announcement' ? 3150 : 1650).then(() => { if (!dlg._closing) a.forEach(x => x.cancel()); });
  }
  // out the way it came: illustrations duck behind the card, the loose pieces lift off, then the card leaves
  function leave(dlg, type) {
    const el = dlg.querySelector('.p-body').firstElementChild, IN = 'cubic-bezier(.6,0,.9,.4)', a = [], o = {fill: 'both', easing: IN};
    [...dlg.querySelectorAll('.p-mv.on')].reverse().forEach((mv, i) => a.push(mv.animate({transform: ['none', tuck(mv.parentNode)]}, {...o, duration: 300, delay: i * 28})));
    const s = dlg.querySelector('.p-stamp,.p-tag'); if (s) a.push(s.animate({scale: [1, 1.5], opacity: [1, 0]}, {...o, duration: 200}));
    a.push(dlg.querySelector('.p-x').animate({scale: [1, .3], opacity: [1, 0]}, {...o, duration: 180}));
    inner(dlg).reverse().forEach((n, i) => a.push(n.animate({transform: ['none', 'translateY(22px)'], opacity: [1, 0]}, {...o, duration: 220, delay: i * 26})));
    dlg.querySelectorAll('.p-pics img').forEach((im, i) => a.push(im.animate({transform: ['none', 'translateY(90px) rotate(5deg)'], opacity: [1, 0]}, {...o, duration: 280, delay: 60 + i * 40})));
    const t = {...o, duration: 380, delay: 300};
    a.push(el.animate(type === 'announcement' ? {translate: ['0 0', `0 ${-innerHeight}px`]} : type === 'newsletter' ? {translate: ['0 0', '-70vw 18vh'], rotate: ['0deg', '-15deg']} : {translate: ['0 0', '0 140px'], opacity: [1, 0]}, t), dlg.animate({'--bd': [1, 0]}, {duration: 320, delay: 380, fill: 'both'}));
    dlg.querySelectorAll('.p-mv.on').forEach(mv => a.push(mv.animate({opacity: [1, 0]}, {duration: 60, delay: 440, fill: 'both'})));
    return film(a, 700);
  }

  async function post(email, hp, ms) {   // the site's own form handler (worker/index.js)
    const r = await fetch('/api/contact', {method: 'POST', headers: {'content-type': 'application/json'}, signal: AbortSignal.timeout(20000), body: JSON.stringify({email, list: true, hp, ms})});
    const d = await r.json().catch(() => ({})); if (!r.ok || !d.ok) throw new Error(d.error || 'failed');
  }

  /* Change `live` from what template `a` made to what `b` makes. Only real differences reach the page, so pictures, shadows and motion
     carry on, and what the code added itself (outline, sizes, cropped pictures) stays. */
  const kin = n => n.nodeType === 1 ? n.tagName + ((n.classList[0] || '').replace('p-long', '')) : n.nodeName, srcs = n => [...n.querySelectorAll('img')].map(i => i.getAttribute('src')).join();
  function sync(live, a, b) {
    if (a.nodeType !== 1) { if (a.data !== b.data) live.data = b.data; return; }
    if (a.isEqualNode(b)) return;
    if (a.matches('.p-pics') && srcs(a) !== srcs(b)) { const n = b.cloneNode(true); live.replaceWith(n); if (n.dataset.n === '1') trim(n.firstElementChild); return; }
    for (const {name, value} of b.attributes) if (a.getAttribute(name) !== value) live.setAttribute(name, value);
    for (const {name} of [...a.attributes]) if (!b.hasAttribute(name)) live.removeAttribute(name);
    if (live.isContentEditable) return;   // someone is typing in it
    const ca = [...a.childNodes], cl = [...live.childNodes]; let i = 0;
    if (ca.some((n, k) => !cl[k] || kin(cl[k]) !== kin(n))) throw new Error('changed');
    for (const n of b.childNodes) {
      const j = ca.findIndex((x, k) => k >= i && kin(x) === kin(n));
      if (j < 0) { live.insertBefore(n.cloneNode(true), cl[i] || null); continue; }
      while (i < j) cl[i++].remove();
      sync(cl[i], ca[i], n); i++;
    }
    while (i < ca.length) cl[i++].remove();
  }
  const mold = h => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
  function update(d, opt = {}) {
    const dlg = current, m = dlg && !dlg._closing && dlg._made; if (!m || m.type !== d.type) return open(d, opt);
    try {
      const next = mold(make[m.type](d, m.base)); sync(dlg.querySelector('.p-body').firstElementChild, m.body, next); m.body = next;
    } catch (_) { return open(d, opt); }
    if ((d.art || '') !== m.art) { m.art = d.art || ''; dlg.querySelector('.p-art').outerHTML = art(d, m.type, m.base, m.L); dress(dlg, m.type, m.L); fitArt(dlg); growArt(dlg, true); } else dress(dlg, m.type, m.L);
    draw(dlg, m.R);
  }

  function open(d, opt = {}) {
    const root = document.documentElement; if (current) current.remove(); else was = root.style.overflow; uid++;
    const type = make[d.type] ? d.type : 'announcement', base = opt.base || '', L = opt.layout || LAYOUT, dlg = document.createElement('dialog');
    dlg.className = 'pop'; dlg.setAttribute('aria-labelledby', 'pop-h' + uid); dlg.innerHTML = `<div class="p-stage"><div class="p-rig">${art(d, type, esc(base), L)}<div class="p-body">${make[type](d, esc(base))}</div></div></div>`; dress(dlg, type, L); document.body.append(dlg); current = dlg;
    const t0 = performance.now(); root.style.overflow = 'hidden';
    dlg.showModal(); dlg.querySelector('h2').focus({preventScroll: true}); dlg.scrollTop = 0;
    const box = dlg.querySelector('.p-box'), R = type === 'announcement' ? 12 : 20; dlg._made = {type, base: esc(base), L, R, art: d.art || '', body: mold(make[type](d, esc(base)))}; draw(dlg, R); const ro = new ResizeObserver(() => { dress(dlg, type, L); draw(dlg, R); fitArt(dlg); }); ro.observe(box); const tix = box.querySelector('.p-tix'); if (tix) ro.observe(tix);
    dlg.querySelectorAll('.p-pics[data-n="1"] img').forEach(trim);
    if (opt.animate !== false) enter(dlg, type); fitArt(dlg); growArt(dlg, opt.animate !== false);
    const close = async (why, then) => { if (dlg._closing) return; dlg._closing = true; ro.disconnect(); if (opt.onClose) opt.onClose(why, d);
      if (!still()) await leave(dlg, type);
      if (dlg.open) dlg.close(); dlg.remove(); if (current === dlg) { current = null; root.style.overflow = was; } if (then) then(); };
    dlg.addEventListener('cancel', e => { e.preventDefault(); close('closed'); });
    dlg.addEventListener('pointerdown', e => { dlg._out = !e.target.closest('.p-box'); });
    dlg.addEventListener('click', e => {
      if (e.target.closest('.p-x') || (dlg._out && !e.target.closest('.p-box'))) return close('closed');
      const code = e.target.closest('button.p-code'); if (code) { copy(code); if (opt.onCopy) opt.onCopy(); return; }
      const a = e.target.closest('a.p-go'); if (!a) return; const l = a.getAttribute('href');
      if (l[0] === '#') { e.preventDefault(); close('button', () => { const t = document.querySelector(l); if (t) scrollTo({top: t.getBoundingClientRect().top + scrollY, behavior: still() ? 'auto' : 'smooth'}); }); } else close('button'); });
    const f = dlg.querySelector('form');
    if (f) f.addEventListener('submit', async e => { e.preventDefault(); const i = f.elements.email, m = f.querySelector('.p-msg'), b = f.querySelector('.p-go'); if (f._busy) return;
      const ok = d.phone ? /^\S+@\S+\.\S{2,}$/.test(i.value.trim()) || (/^\s*\+?[\d\s().-]+$/.test(i.value) && /^\d{10,15}$/.test(i.value.replace(/\D/g, ''))) : i.checkValidity();
      if (!ok) { i.setAttribute('aria-invalid', 'true'); m.textContent = d.phone ? (i.value ? 'That doesn’t look like an email or a phone number.' : 'Please add your email or phone number.') : i.value ? 'That email address looks off.' : 'Please add your email.'; i.focus(); return; }
      i.removeAttribute('aria-invalid'); f._busy = true; m.textContent = 'Sending…';
      try { const got = await (opt.onSubmit || post)(i.value.trim(), f.elements.hp_note.value, Math.round(performance.now() - t0)); const h = dlg.querySelector('h2'), v = dlg.querySelector('.p-vn'); f.closest('.p-back').style.minHeight = f.closest('.p-back').offsetHeight + 'px'; h.textContent = got && got.code ? 'Here’s your code' : 'You’re on the list'; if (v) v.textContent = 'Cảm ơn bạn'; const p = dlg.querySelector('.p-text'), t = got && got.text || d.thanks || 'See you at the counter.'; if (p) p.textContent = t;
        if (got && got.code) { f.insertAdjacentHTML('beforebegin', coupon({code: got.code}, esc(base))); draw(dlg, R); } f.remove(); h.focus(); if (opt.onJoin) opt.onJoin(got || d); }
      catch (e) { m.textContent = e && e.say || 'Sorry, that didn’t send. Please try again in a moment.'; } f._busy = false; });
    return {close: () => close('closed'), el: dlg};
  }

  /* For Studio's export: the same card and the same motion, but time stands still until seek() moves it. */
  async function hold(d, opt = {}) {
    if (current) current.remove(); uid++;
    const type = make[d.type] ? d.type : 'announcement', base = esc(opt.base || ''), dlg = document.createElement('dialog'), d2 = opt.buttons ? {...d, still: true} : {...d, still: true, button2: null, ...(type === 'newsletter' ? {} : {button: null})};
    dlg.className = 'pop'; dlg.innerHTML = `<div class="p-stage"><div class="p-rig">${art(d, type, base, LAYOUT)}<div class="p-body">${make[type](d2, base)}</div></div></div>`; current = dlg;
    dlg.querySelector('.p-x').remove(); const f = dlg.querySelector('form'); if (f) { const p = document.createElement('p'); p.className = 'p-text p-join'; p.textContent = opt.join || ''; f.replaceWith(p); }
    document.body.append(dlg); dlg.setAttribute('open', '');   // not showModal(): it would take the cursor out of Studio's form
    void dlg.offsetWidth; await document.fonts.ready; dress(dlg, type, LAYOUT); draw(dlg, type === 'announcement' ? 12 : 20);
    await Promise.all([...dlg.querySelectorAll('.p-pics[data-n="1"] img')].map(trim)); await Promise.all([...dlg.querySelectorAll('.p-body img')].map(m => m.decode().catch(() => m.remove())));
    const a = [...enter(dlg, type, true), ...await growHeld(dlg)], css = dlg.getAnimations({subtree: true}).filter(x => x instanceof CSSAnimation);
    [...a, ...css].forEach(x => x.pause());
    return {el: dlg, type,
      seek(ms) { for (const x of [...a, ...css]) x.currentTime = ms; }, remove() { dlg.remove(); if (current === dlg) current = null; }};
  }

  /* Homepage rules: one pop-up a visit, the first in the list that this visitor hasn't put away.
     It waits for the logo intro and 8 seconds, or until they reach the menu, and never opens over the cart, the phone menu or a field in use.
     Closed: back after 7 days (newsletter 30). Button used or signed up: not again. A new id counts as a new pop-up. */
  function auto(list, opt = {}) {
    const K = 'pop36', DAY = 864e5; let seen = {}; try { seen = JSON.parse(localStorage.getItem(K)) || {}; if (sessionStorage.getItem(K)) return; } catch (_) {}
    const d = (list || []).find(p => !(seen[p.id] > Date.now())); if (!d) return;
    const keep = until => { seen[d.id] = until; try { localStorage.setItem(K, JSON.stringify(seen)); } catch (_) {} };
    const busy = () => document.hidden || document.querySelector('dialog[open]') || document.body.classList.contains('mopen') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
    const t0 = Date.now(); const t = setInterval(() => { const s = Date.now() - t0; if (busy() || s < 4500 || (s < 8000 && scrollY < innerHeight * .8)) return; clearInterval(t);
      try { sessionStorage.setItem(K, '1'); } catch (_) {}
      let joined = false; open(d, {...opt, onJoin: () => { joined = true; keep(8.64e15); }, onClose: why => { if (!joined) keep(why === 'button' ? 8.64e15 : Date.now() + DAY * (d.type === 'newsletter' ? 30 : 7)); }}); }, 400);
  }
  if (global.CSS && CSS.registerProperty) try { CSS.registerProperty({name: '--bd', syntax: '<number>', inherits: true, initialValue: '1'}); } catch (_) {}
  global.SitePopup = {open, update, auto, hold, themes: Object.keys(LAYOUT.themes).map(id => ({id, name: LAYOUT.themes[id].name})),
    code: {html: (c, base = '') => coupon({code: c}, base), draw: el => sketch(el, 14), copy},   // the promo code's box on its own, for a campaign in the hero (hero.js) and in Studio
    tool: {layout: LAYOUT, defaults: DEFAULT_ART, animals: Object.keys(ZODIAC), animal, real, pin, piece, dress, grow: growArt}};   // for the tuning bench
})(window);
