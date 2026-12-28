// Merges tools/scraped/*.json into data/seed.json (keeps the original 18 places first).
// After running this, run tools/assign_photos.js to give every dish and place its photo.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const LBP = 89500;
const r2 = x => x == null ? null : Math.round(x * 100) / 100;
const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8')); // the original 18
const out = [...base];
const have = new Set(out.map(r => r.slug));

const scraped = fs.readdirSync(path.join(__dirname, 'scraped')).filter(f => f.endsWith('.json')).sort()
  .flatMap(f => JSON.parse(fs.readFileSync(path.join(__dirname, 'scraped', f), 'utf8')));
for (const s of scraped) {
  const prev = out.findIndex(r => r.slug === s.slug);
  if (prev >= 0 && !out[prev].no_menu) continue; // a real menu already exists
  if (prev >= 0) out.splice(prev, 1);              // replace a menu-less placeholder
  const conv = p => p == null ? null : s.currency === 'LBP' ? r2(p / LBP) : r2(p);
  const note = (s.currency === 'LBP' ? 'Prices set in L.L. by the restaurant, shown in $ at 89,500. ' : '') + 'Menu source: ' + s.source + '. Check prices with the restaurant.';
  out.push({
    slug: s.slug, name: s.name, cuisine: s.cuisine, tags: s.tags, lat: s.lat, lng: s.lng, area: s.area, phone: s.phone,
    emoji: s.emoji, color: s.color, hours: s.hours || '', currency_note: note,
    sections: s.sections.map(([name, items]) => ({ name, items: items.map(([n, ar, p, d, v]) => ({ name: n, name_ar: ar || '', desc: d || '', price: conv(p), variants: (v || []).map(([vn, vp]) => [vn, conv(vp)]), img: null })) })),
  });
  have.add(s.slug);
}

// Saida food & drink places found online without a readable menu: listed for "Order anything".
const NO_MENU = [
  ['Abu Arab', 'Kaak asrouni', ['breakfast'], '🥯', 'Seafront Corniche', '05 600 815'],
  ['Bob Juice', 'Juice bar', ['breakfast', 'desserts'], '🧃', '', ''],
  ['Al Akkad Cocktail', 'Fruit cocktails · Desserts', ['desserts'], '🍹', '', ''],
  ['WAFL Saida', 'Waffles · Sweets', ['desserts'], '🧇', '', ''],
  ['Shawarma Shawki', 'Shawarma', ['lunch', 'dinner'], '🌯', '', ''],
  ['Shawarma Ghassan', 'Shawarma', ['lunch', 'dinner'], '🌯', 'Hlaliyeh', ''],
  ['Abo Antar', 'Grills · Fast food', ['lunch', 'dinner'], '🍢', '', ''],
  ['Baba Ghanouj Restaurant', 'Lebanese & western meals', ['lunch', 'dinner'], '🍆', '', ''],
  ["Pacho's", 'Fresh meals', ['lunch', 'dinner'], '🥗', '', ''],
  ['Jreesh Ibn El Balad', 'Manakish', ['breakfast'], '🫓', '', ''],
  ['Shaar Ice Cream', 'Ice cream', ['desserts'], '🍦', '', ''],
  ['Al Amir Ahmad', 'Snacks · Broasted chicken', ['lunch', 'dinner'], '🍗', 'Najjasa Street', '07 755 244'],
  ['Furn Al Rashid (Americain)', 'Pizza · Pastries', ['breakfast', 'lunch'], '🍕', 'American roundabout', '81 936 078'],
  ['Manakish Al Rashid (Ghazieh)', 'Manakish · Saj', ['breakfast'], '🫓', 'Ghazieh', ''],
  ['Cocktailla', 'Resto café · Cocktails', ['lunch', 'desserts'], '🥤', 'Saida', '71 515 155', 33.5631, 35.3689],
  ['Crepe & Dip', 'Crêpes · Smoothies & juices', ['desserts'], '🥞', '', ''],
  ['Chicking Saida', 'Marinated chicken · Burgers', ['lunch', 'dinner'], '🐔', '', ''],
  ['Mikari Ice Cream', 'Ice cream', ['desserts'], '🍨', '', ''],
  ['Döner House', 'Döner', ['lunch', 'dinner'], '🥙', '', ''],
  ['Knafet Zaman', 'Knafeh · Sweets', ['breakfast', 'desserts'], '🧀', '', ''],
  ['Space Food', 'Fast food', ['lunch', 'dinner'], '🚀', '', ''],
  ['Callisto Kiosk', 'Snacks', ['lunch'], '🥪', '', ''],
  ['Saj Al Amer', 'Saj', ['breakfast', 'lunch'], '🫓', '', ''],
  ['Spuntino di Shadi', 'Italian · Pizza · Snacks', ['lunch', 'dinner'], '🍝', 'Facing Spot Mall', '76 766 696'],
  ['Al Amir Rashed', 'Restaurant', ['lunch', 'dinner'], '🍽️', '', ''],
  ['Helwayat Al Aswad', 'Oriental sweets', ['desserts'], '🍬', 'Martyrs Square', '70 866 152'],
  ['3al Fahem', 'Charcoal sandwiches & plates', ['lunch', 'dinner'], '🔥', 'Jbaa St, Taamir, Haret Saida', ''],
  ['Station Restaurant', 'Lebanese · Grills · Burgers', ['lunch', 'dinner'], '🍽️', 'Saida', ''],
  ['Su Sushi', 'Sushi', ['lunch', 'dinner'], '🍣', 'Saida', ''],
  ['Sushi Bento', 'Japanese', ['lunch', 'dinner'], '🍱', 'Abra, Kharoubi Corner', '07 750 387', 33.569443, 35.394306],
  ['Saida Rest House', 'Lebanese · Seafood', ['breakfast', 'lunch', 'dinner'], '🏰', 'Seafront, facing the Sea Castle', '07 722 469'],
  ['Tawlet Saida', 'Home-style Saida food', ['breakfast', 'lunch'], '🥘', 'Old Souk', '07 733 899'],
  ['Beit Al Samak', 'Seafood', ['lunch', 'dinner'], '🐟', 'New Corniche, Rafic Hariri Blvd', '78 919 733'],
  ['Fluka Ghassan', 'Seafood', ['lunch', 'dinner'], '🐠', 'Riad Solh Street', ''],
  ['Captain Seafood', 'Seafood', ['lunch', 'dinner'], '🦞', 'Saida', ''],
  ['Shawarma w Saj', 'Shawarma · Saj', ['lunch', 'dinner'], '🌯', 'Saida', ''],
  ["Mido's Sandwiches", 'Roast beef · Turkey · Sandwiches', ['lunch'], '🥖', 'Takieddine El Solh St', '07 727 672'],
  ['3ajineh', 'Manakish · Pizza · Breakfast', ['breakfast', 'desserts'], '🫓', 'Hlaliyeh, near Kassab hospital', '76 716 868'],
  ['Secrets', 'Desserts · Patisserie', ['desserts'], '🎂', 'Hlaliyeh', ''],
  ['Rashet Somsom', 'Manakish', ['breakfast'], '🫓', 'Hlaliyeh', ''],
  ["Dunkin'", 'Donuts · Coffee', ['breakfast', 'desserts', 'coffee'], '🍩', 'Hlaliyeh', ''],
  ['Samouka', 'Seafood · Lebanese', ['lunch', 'dinner'], '🐟', 'Saida–Jezzine main road', '70 605 872'],
  ["Hunchie's", 'Desserts', ['desserts'], '🍪', 'Hlaliyeh', ''],
  ["Ghia's Cakery", 'Cakes · Patisserie', ['desserts'], '🎂', 'Hlaliyeh', ''],
  ['Malak Al Tawouk', 'Tawouk · Sandwiches', ['lunch', 'dinner'], '🌯', 'Eastern Highway, near Al Baba Sweets', ''],
  ['Reo Plaza', 'Restaurant · Café', ['lunch', 'dinner', 'coffee'], '☕', 'Eastern Boulevard, Round 2', ''],
  ['Al Beit Al Dimashqi', 'Damascene food', ['lunch', 'dinner'], '🍲', 'Nazih El Bizri St', ''],
  ['3a Roof', 'Rooftop restaurant', ['dinner'], '🌇', 'Rafic Hariri St', ''],
  ['Ahl Al Raya', 'Lebanese', ['lunch', 'dinner'], '🍽️', 'Sea Road, 600 m after the stadium', ''],
  ['Kahwet Saida', 'Café · Traditional', ['breakfast', 'coffee'], '☕', 'Old City', ''],
  ['Falafel Akkawi', 'Falafel', ['breakfast', 'lunch'], '🧆', 'Saida', ''],
  ['Snack El Baba', 'Sandwiches', ['lunch'], '🥪', 'Riad Solh St, behind the sea mosque', ''],
  ['Asal Restaurant', 'Breakfast · Lebanese', ['breakfast', 'lunch'], '🍯', 'Saida', ''],
  ['Moro Resto Café', 'International', ['lunch', 'dinner', 'coffee'], '🍽️', 'Saida', ''],
  ['Metro Saida', 'American · Lebanese', ['lunch', 'dinner'], '🍔', 'Saida', ''],
  ['Norai', 'Restaurant', ['lunch', 'dinner'], '🍽️', 'Saida', ''],
  ['Señor Sushi', 'Japanese-Mexican', ['lunch', 'dinner'], '🍣', 'Bayland', '76 886 999'],
  ['Beit Meryam', 'Lebanese · BBQ · Saj · Breakfast', ['breakfast', 'lunch', 'dinner'], '🏡', 'Saida', '03 735 705'],
  ['Ser el Yasmine', 'Lebanese · Café', ['breakfast', 'lunch', 'dinner'], '🌼', 'Corniche El Baher', '79 375 098'],
  ['Al Mare', 'Seafood · Italian', ['lunch', 'dinner'], '🌊', 'Riad El Solh St', ''],
  ['K Asian and Sushi', 'Asian · Sushi', ['lunch', 'dinner'], '🥢', 'Hasib Abdel Jawad St', '78 868 808'],
  ['Drop by Ghassan Naffaa', 'Café · Desserts', ['desserts', 'coffee'], '💧', 'Saida', ''],
  ['Ami', 'Restaurant · Café', ['lunch', 'dinner', 'coffee'], '🍽️', 'AUST street', ''],
  ['Krispy Tender', 'Fried chicken', ['lunch', 'dinner'], '🍗', 'Husameddine Hariri St', '70 834 814'],
  ['XO Coffee Shop', 'Coffee · Snacks', ['breakfast', 'coffee', 'desserts'], '☕', 'Seaside', '71 807 602'],
  ['Kyna', 'Restaurant · Café', ['lunch', 'dinner', 'coffee'], '🍽️', 'Near Echmoun temple', '70 880 085'],
  ['Clue', 'Resto café', ['lunch', 'dinner', 'coffee'], '🔎', 'Bayland', '03 959 693'],
  ['CFC Crusty Fried Chicken', 'Fried chicken', ['lunch', 'dinner'], '🍗', 'Hlaliyeh', '76 668 623'],
  ['Bliss House Saida', 'Desserts · Crêpes · Juices', ['desserts'], '🍓', 'Saida', '03 978 012'],
  ['Zoya', 'Restaurant · Café', ['lunch', 'dinner', 'coffee'], '🍽️', 'Saida', '70 662 992'],
  ['Boo Burger', 'Burgers', ['lunch', 'dinner'], '🍔', 'Haret Saida', '76 634 621'],
  ['Albachir Cocktail', 'Fruit cocktails · Juices', ['desserts'], '🍹', 'Seaside Highway', '71 454 124'],
  ['Chateau Rouge', 'Restaurant', ['lunch', 'dinner'], '🍷', 'Saida', ''],
  ['Grand Palamera', 'Lebanese · Events', ['lunch', 'dinner'], '🌴', 'Saida', ''],
  ["Abou Rami's Falafel", 'Falafel', ['breakfast', 'lunch'], '🧆', 'Old City', ''],
  ['The Burger In', 'Burgers', ['lunch', 'dinner'], '🍔', 'Saida', ''],
  ['Feluka', 'Seafood', ['lunch', 'dinner'], '⛵', 'Saida', ''],
  ['BYB Saida', 'Burgers · Fast food', ['lunch', 'dinner'], '🍔', 'Saida', ''],
  ['Al Jouman', 'Lebanese', ['lunch', 'dinner'], '🍽️', 'Saida', ''],
  ['Bahri', 'Seafood', ['lunch', 'dinner'], '🐟', 'Saida', ''],
  ['Nabulsi Restaurant', 'Lebanese · Grills', ['lunch', 'dinner'], '🍢', 'Saida', ''],
  ['Zawat', 'Restaurant · Café', ['lunch', 'dinner'], '🍽️', 'Saida', ''],
  ['Al Capone', 'Fast food · Pizza', ['lunch', 'dinner'], '🍕', 'Saida', ''],
  // added Dec 29 2026 (web: visitsaida, beirut.com, nogarlicnoonions, restaurantguru, evendo, the961, trip.com, annahar)
  ['Sharaf Lokum Sweets', 'Lokum · Traditional sweets', ['desserts'], '🍬', 'Old souk', ''],
  ['Nassab Sweets', 'Oriental sweets · Maacroun', ['desserts'], '🍯', 'Saida', ''],
  ['Al Kassir Sweets', 'Oriental sweets', ['desserts'], '🍯', 'Saida', ''],
  ['Al Jardali Knefeh', 'Knafeh · Sweets', ['breakfast', 'desserts'], '🧀', 'Saida', ''],
  ['Zoheir Hankir Sahlab', 'Sahlab · Milk sweets', ['desserts'], '🥛', 'Behind Le Mall', ''],
  ['Mohammed Bdih Sweets', 'Oriental sweets · Katayef', ['desserts'], '🥞', 'Old city', ''],
  ['Al Bassat Sweets', 'Oriental sweets', ['desserts'], '🍯', 'Old city', ''],
  ['Al Sanioura Sweets', 'Oriental sweets', ['desserts'], '🍯', 'Old city', ''],
  ['Dimassi Sweets', 'Oriental sweets', ['desserts'], '🍯', 'Old city', ''],
  ['Badih Sweets', 'Oriental sweets', ['desserts'], '🍯', 'Old city', ''],
  ['Jouwaidi Sweets', 'Oriental sweets', ['desserts'], '🍯', 'Old city', ''],
  ['Cakelits Dessert', 'Desserts · Cakes', ['desserts'], '🍰', 'Saida', '03 351 053'],
  ['Bab Al Saray Café', 'Café · Traditional breakfast', ['breakfast', 'lunch'], '☕', 'Old city', ''],
  ['Foul Al Zaeem', 'Foul · Hummus · Breakfast', ['breakfast'], '🫘', 'Saida', ''],
  ['Furn Al Naddaf', 'Bakery · Manakish', ['breakfast'], '🫓', 'Wastani, Old Rail Road', ''],
  ['Burger Experiment', 'Burgers', ['lunch', 'dinner'], '🍔', 'Wastani, Old Rail Road', ''],
  ['Kalamanji', 'Pizza · Snacks', ['lunch', 'dinner'], '🍕', 'East Boulevard', ''],
  ["Picasso's Pizza", 'Pizza', ['lunch', 'dinner'], '🍕', 'Saida', '07 724 096'],
  ['Spudz & More', 'Baked potato · Snacks', ['lunch', 'dinner'], '🥔', 'Saida', '03 445 311'],
  ['One Piece Diner', 'Burgers · Sandwiches · Salads', ['lunch', 'dinner'], '🍔', 'Saida', ''],
  ['Super Bowl', 'Poke bowls', ['lunch', 'dinner'], '🥗', 'Saida', ''],
  ['Al Nuaimi Mandi', 'Mandi · Rice & meat', ['lunch', 'dinner'], '🍚', 'Saida', ''],
  ['SHARQY', 'Asian', ['lunch', 'dinner'], '🥢', 'Saida', ''],
  ['AVO Restaurant & Rooftop', 'Restaurant · Café', ['breakfast', 'lunch', 'dinner'], '🥑', 'Saida', ''],
  ['Don Lounge', 'Resto café', ['lunch', 'dinner'], '☕', 'Saida', ''],
  ['Taracina', 'Restaurant · Café', ['lunch', 'dinner', 'desserts'], '🍽️', 'Saida-Jezzine Road', ''],
  ['Ole Resto', 'Lebanese', ['lunch', 'dinner'], '🍽️', 'Saida', ''],
  ['La Salle Resto', 'Restaurant · Café', ['lunch', 'dinner'], '🍽️', 'Saida', ''],
  ['Pearl Restaurant', 'Seafood · Lebanese', ['lunch', 'dinner'], '🐟', 'Seaside', ''],
  ['Ambrosia', 'Restaurant · Café', ['lunch', 'dinner'], '🍽️', 'Saida', '70 733 444'],
  ["Green's", 'Café', ['breakfast', 'lunch'], '🌿', 'Saida', '81 688 522'],
  ['Mixer Juice', 'Juices · Cocktails · Crêpes', ['breakfast', 'desserts'], '🍹', 'Saida', ''],
  ['Multiverse Saida', 'Boardgame café · Coffee · Snacks', ['desserts'], '🎲', 'Oscars Mall', ''],
  ['Starbucks Saida', 'Coffee', ['breakfast', 'desserts'], '☕', 'Saida', ''],
];
const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const [name, cuisine, tags, emoji, area, phone, lat, lng] of NO_MENU) {
  const slug = slugify(name);
  if (have.has(slug)) continue;
  out.push({ slug, name, cuisine, tags, lat: lat ?? null, lng: lng ?? null, area: area || 'Saida', phone: phone || '', emoji, color: '#334155', sections: [], no_menu: true });
  have.add(slug);
}

// Approximate pins from the area name (neighbourhood level, ~0.5–1 km). Flagged pin_approx so the owner can fix them.
// First matching rule wins; anchors come from places whose exact pins we have (Submarine = Hlaliyeh, Sushi Bento = Abra, ...).
const AREA_PINS = [
  [/aalman|chouf/i, null],                                  // outside Saida: leave for the owner
  [/wastani|old rail/i, [33.5590, 35.3790]],
  [/east boulevard|saida-jezzine road/i, [33.5600, 35.3900]],
  [/le mall|oscars mall/i, [33.5575, 35.3760]],
  [/rmaileh/i, [33.6025, 35.4075]],
  [/ghazieh/i, [33.5170, 35.3675]],
  [/majdelyoun/i, [33.5650, 35.4105]],
  [/echmoun/i, [33.5856, 35.3976]],
  [/ain el delb/i, [33.5453, 35.4078]],
  [/jezzine/i, [33.5605, 35.3975]],
  [/abra/i, [33.5694, 35.3943]],
  [/taamir|jbaa st/i, [33.5480, 35.3800]],
  [/haret saida/i, [33.5515, 35.3895]],
  [/hlaliyeh|kassab/i, [33.5625, 35.3875]],
  [/eastern|east road|al baba sweets|abou draa/i, [33.5620, 35.3880]],
  [/sea castle|old souk|old city|najjasa/i, [33.5640, 35.3712]],
  [/riad (el )?solh|sea mosque/i, [33.5618, 35.3735]],
  [/martyrs|nejmeh|takieddine|american roundabout|hasib abdel jawad|nefaa/i, [33.5606, 35.3756]],
  [/hariri mosque|west main road/i, [33.5585, 35.3712]],
  [/seaside highway/i, [33.5500, 35.3690]],
  [/corniche|seafront|seaside|sea road|baher|rafic hariri blvd/i, [33.5565, 35.3685]],
  [/rafic hariri st/i, [33.5617, 35.3829]],
  [/nazih el bizri|houssam|husameddine/i, [33.5585, 35.3795]],
  [/saida mall/i, [33.5656, 35.3807]],
  [/aust|liu/i, [33.5595, 35.3840]],
  [/shamaa/i, [33.5528, 35.3818]],
];
const CENTER = [33.5606, 35.3756];
let approx = 0;
for (const r of out) {
  r.pin_approx = false;
  if (r.lat != null) continue;
  const rule = AREA_PINS.find(([re]) => re.test(r.area || ''));
  const p = rule ? rule[1] : CENTER;            // plain "Saida" / unknown street → city centre
  if (!p) continue;
  [r.lat, r.lng] = p; r.pin_approx = true; approx++;
}
// price safety: where the menu came from, and items with no price stay hidden until the owner adds one
for (const r of out) {
  r.price_source = r.sections.length ? (r.currency_note || 'Restaurant menu shared with the app owner') : '';
  for (const s of r.sections) for (const i of s.items) i.available = i.price != null || (i.variants || []).length > 0;
}

fs.writeFileSync(path.join(ROOT, 'data', 'seed.json'), JSON.stringify(out));
console.log(`approx pins: ${approx} · still unpinned: ${out.filter(r => r.lat == null).map(r => r.name).join(', ') || 'none'}`);
const withMenu = out.filter(r => r.sections.length), items = withMenu.reduce((a, r) => a + r.sections.reduce((b, s) => b + s.items.length, 0), 0);
console.log(`${out.length} places · ${withMenu.length} with full menus · ${items} menu items · ${out.length - withMenu.length} order-anything`);
for (const r of withMenu) console.log(' ', r.name, r.sections.reduce((b, s) => b + s.items.length, 0));
