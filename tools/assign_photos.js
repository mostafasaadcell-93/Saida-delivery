// Gives every menu item and every place a clear, high-res photo.
// Photos come from Pexels (free licence) and are matched by dish type, so they show the kind of dish, not that restaurant's own plate.
// Stored as "px:<id>|px:<backup id>"; the app turns that into a sized URL and falls back to the backup if the first fails.
const fs = require('fs'), path = require('path');
const { classify } = require('./classify.js');
const P = require('./photos.json');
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
const coverType = r => { for (const [re, t] of COVER) if (re.test(r.cuisine || '')) return t; return 'mezza'; };
const stats = {}; let items = 0, withImg = 0;
for (const r of d) {
  const ct = coverType(r);
  r.cover_img = pick(ct, r.slug + ':cover');
  for (const s of r.sections || []) for (const it of s.items) {
    items++;
    let t = classify(it, s, r); if (t in ALIAS) t = ALIAS[t];
    const img = t ? pick(t, it.name) : null;
    it.img = img; if (img) withImg++;
    stats[t || 'none'] = (stats[t || 'none'] || 0) + 1;
  }
}
fs.writeFileSync(SEED, JSON.stringify(d));
console.log(`places ${d.length} (all with cover), items ${items}, with photo ${withImg}`);
console.log(Object.entries(stats).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v).join(' '));
