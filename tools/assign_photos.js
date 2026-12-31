// Gives every menu item and every place a clear, high-res photo.
// Photos come from Pexels (free licence) and are matched by dish type, so they show the kind of dish, not that restaurant's own plate.
// Real photos always win: the restaurant's own photos (img/<slug>/…, img/real/<slug>/…) are kept, stock only fills the gaps.
// Stored as "px:<id>|px:<backup id>"; the app turns that into a sized URL and falls back to the backup if the first fails.
const fs = require('fs'), path = require('path');
const { classify } = require('./classify.js');
const P = require('./photos.json');
const LOGOS = require('./logos.json'), PHONES = require('./phones.json'); // real logos and numbers per place
const SEED = path.join(__dirname, '../data/seed.json');
const d = JSON.parse(fs.readFileSync(SEED, 'utf8'));
const h = s => { let x = 2166136261; for (const c of String(s).toLowerCase()) x = Math.imul(x ^ c.codePointAt(0), 16777619); return x >>> 0; };
const ALIAS = { wine_spirits: null, beer: null, generic: null, sauce_side: null, grocery: null };
const pick = (type, key) => { const pool = P[type]; if (!pool || !pool.length) return null; const i = h(key) % pool.length; const a = pool[i], b = pool[(i + 1) % pool.length]; return pool.length > 1 ? `px:${a}|px:${b}` : `px:${a}`; };
const COVER = [
  [/kaak/i, 'bakery'], [/poke bowl/i, 'salad'], [/mandi/i, 'rice_plate'], [/foul|hummus/i, 'mezza'], [/baked potato/i, 'fries'],
  [/juice|smoothie|fruit cocktail/i, 'cocktail_fruit'],
  [/sushi|japan|poke/i, 'sushi_any'], [/asian|indian/i, 'curry_asian'], [/knafeh|sweet|baklaw|lokum/i, 'arabic_sweets'],
  [/ice cream/i, 'icecream'], [/donut|cake|patis|dessert/i, 'cake'], [/waffle/i, 'waffle'], [/cr[eê]pe/i, 'crepe'],
  [/juice|smoothie|fruit cocktail/i, 'cocktail_fruit'], [/lounge|resto bar|cocktail/i, 'mocktail'], [/coffee|caf[eé]/i, 'coffee'],
  [/sea ?food|fish/i, 'seafood'], [/steak/i, 'steak'], [/pizza|ital/i, 'pizza'], [/burger|american/i, 'burger'],
  [/shawarma|d[öo]ner/i, 'shawarma'], [/falafel/i, 'falafel'], [/manak|saj|bakery|pastr/i, 'manakish'],
  [/broast|fried chicken|crispy|zinger/i, 'fried_chicken'], [/charcoal|grill|tawouk|bbq|marinated chicken/i, 'grill'],
  [/sub|sandwich|wrap|snack|fast food|roast beef/i, 'sandwich'], [/breakfast/i, 'breakfast'], [/fresh meal|salad/i, 'salad'],
  [/damascene|home-style|saida food/i, 'rice_plate'], [/lebanese|mezza|restaurant|rooftop|traditional|events|international/i, 'mezza'],
];
// the restaurants' own photos (from their Instagram / live menus, via Haidar's sites for them)
const REAL_COVER = { 'al-dar': 'img/real/al-dar/sofra.webp', 'lavender-lounge': 'img/real/lavender-lounge/mocktails.webp', burgero: 'img/real/burgero/g1.webp',
  'boneless-house': 'img/real/boneless-house/g1.webp', 'cup-crust': 'img/real/cup-crust/tray.webp', 'fayez-burger': 'img/real/fayez-burger/smash.webp' };
const RD = 'img/real/al-dar/', RL = 'img/real/lavender-lounge/';
const REAL_ITEM = {
  'al-dar': (it, sec) => /offer for two/i.test(sec.name) ? RD + 'offer-grill.webp' : /hummus/i.test(it.name) ? RD + 'hummus.webp' : /fried kibbeh/i.test(it.name) ? RD + 'fried-kibbeh.webp'
    : /raw meat|nayyeh|frakeh/i.test(it.name) ? RD + 'kibbeh-nayyeh.webp' : /makanek|sujuk/i.test(it.name) ? RD + 'makanek.webp'
    : /^grills/i.test(sec.name) && /mixed|kafta|taouk|cubes|kebab/i.test(it.name) && !/sandwich|meal|mashwish/i.test(it.name) ? RD + 'mixed-grill.webp' : null,
  'lavender-lounge': (it, sec) => ({ 'Hot Beverages': 'hot', 'Lattes': 'latte', 'Iced Lattes': 'iced', 'Frappés': 'frappe', 'Milkshakes': 'shakes', 'Smoothies': 'smoothies',
    'Mocktails & Juices': 'mocktails', 'Refreshers': 'refreshers', 'Cocktails': 'cocktails' }[sec.name] || '') && RL + { 'Hot Beverages': 'hot', 'Lattes': 'latte', 'Iced Lattes': 'iced', 'Frappés': 'frappe',
    'Milkshakes': 'shakes', 'Smoothies': 'smoothies', 'Mocktails & Juices': 'mocktails', 'Refreshers': 'refreshers', 'Cocktails': 'cocktails' }[sec.name] + '.webp',
};
const coverType = r => { for (const [re, t] of COVER) if (re.test(r.cuisine || '')) return t; return 'mezza'; };
const stats = {}; let items = 0, withImg = 0;
let real = 0, realCovers = 0;
for (const r of d) {
  let firstReal = null;
  for (const s of r.sections || []) for (const it of s.items) {
    items++;
    if (it.img === 'img/burgero/100.webp') it.img = null; // a customer portrait on Burgero's menu, not the dish
    const own = (it.img && /^img\//.test(it.img) && it.img) || (REAL_ITEM[r.slug] && REAL_ITEM[r.slug](it, s)) || null;
    if (own) { it.img = own; real++; withImg++; firstReal ||= own; stats.real = (stats.real || 0) + 1; continue; }
    let t = /goth grill/i.test(it.name) ? 'burger' : classify(it, s, r); if (t in ALIAS) t = ALIAS[t];
    const img = t ? pick(t, it.name) : null;
    it.img = img; if (img) withImg++;
    stats[t || 'none'] = (stats[t || 'none'] || 0) + 1;
  }
  const rc = REAL_COVER[r.slug] || firstReal;
  if (rc) realCovers++;
  r.cover_img = rc || pick(coverType(r), r.slug + ':cover');
  if (LOGOS[r.slug]) r.cover_img = `logo:${LOGOS[r.slug]}|${r.cover_img.split('|')[0]}`;
  if (PHONES[r.slug]) r.phone = PHONES[r.slug];
}
console.log(`real photos: ${real} dishes, ${realCovers} covers`);
fs.writeFileSync(SEED, JSON.stringify(d));
console.log(`places ${d.length} (all with cover), items ${items}, with photo ${withImg}`);
console.log(Object.entries(stats).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v).join(' '));
