const W = s => new RegExp(`(?:^|[^a-z])(?:${s})(?:$|[^a-z])`, 'i');           // whole-word (latin) match
const A = s => new RegExp(s);                                                 // arabic / free match
const R = (t, en, ar) => [t, en ? W(en) : null, ar ? A(ar) : null];
const RULES = [
  R('fries', 'waffle fries|curly fries|potato wedges'),
  R('arabic_sweets', 'chokunafa', ''),
  R('coffee', 'hot chocolate|rakwa|rakwe', 'ركوة'),
  R('shawarma', 'shawarma|shawerma|shawarmas', 'شاورما'),
  R('falafel', 'falafel', 'فلافل'),
  R('manakish', "mana[ek]ish|manou?che|man2ouche|zaatar|za'atar|kishk|lahm ?b[ie] ?ajeen|lahm bi|fatayer|sfiha|sfeeha|ka3ke|kaak|ka'ak|mankoushe", 'منقوش|مناقيش|زعتر|فطاير|لحم بعجين|كشك|كعك'),
  R('pizza', 'pizzas?|margherita|pepperoni|calzone', 'بيتزا'),
  R('burger', 'burgers?|smash|sliders?|cheeseburger', 'برغر|برجر'),
  R('crepe', 'cr[eê]pes?', 'كريب'),
  R('waffle', 'waffles?|pancakes?', 'وافل|بان ?كيك'),
  R('hotdog', 'hot ?dogs?|sujuk|soujouk|sojok|sujok|makanek|sausages?|frankfurter', 'سجق|مقانق'),
  R('fried_chicken', 'broast(ed)?|crispy chicken|fried chicken|tenders?|nuggets?|strips|zinger|popcorn chicken|escalope|wings|nashville|crispy', 'بروستد|كريسبي'),
  R('grill', 'grill(ed)?|kafta|kofta|kebab|kabab|tawouk|taouk|tawook|meshwi|mashawi|lamb chops?|skewers?|charcoal|farrouj|farouj|half chicken|whole chicken', 'مشاوي|طاووق|كفتة|شقف|فروج|دجاج على الفحم'),
  R('steak', 'steaks?|entrec[oô]te|filet|fillet mignon|tenderloin|rib ?eye|striploin|sirloin', 'ستيك'),
  R('sushi_any', 'sushi|maki|nigiri|sashimi|uramaki|futomaki|hosomaki|gunkan|temaki|edamame|california roll', 'سوشي'),
  R('ramen_noodles', 'noodles?|ramen|pad thai|udon|lo mein|chow mein|tom yum|miso', 'نودلز'),
  R('curry_asian', 'curry|biryani|tikka|masala|teriyaki|mongolian|bao|gyoza|dumplings?|spring rolls?|samosas?|tempura|tataki|kung pao|butter chicken|naan', 'كاري|برياني'),
  R('seafood', 'shrimps?|prawns?|calamari|calamar|fish|sea ?food|samak|octopus|mussels?|crab|lobster|sardines?|sayadi(e)?h|sayadiyeh|paella|hammour|sultan ibrahim|salmon|tuna', 'سمك|قريدس|كاليماري|صيادية|سلطعون'),
  R('pasta', 'pasta|penne|spaghetti|fettuc+in[ie]|alfredo|lasagn[ae]|ravioli|mac ?(&|and|n) ?cheese|carbonara|linguine|tagliatelle|arrabiata|pesto', 'باستا|معكرونة'),
  R('salad', 'salads?|fattoush|fattouch|tabbouleh|tabouleh|tabbouli|caesar|ceasar|rocca|roca|quinoa|coleslaw|greek', 'سلطة|سلطات|فتوش|تبولة'),
  R('mezza', 'hummus|hommos|houmous|moutabal|mutabbal|baba ?gh?anouj|labneh?|vine leaves|warak|kebbeh|kibbeh|kebbe|rakakat|sambousek|cheese rolls?|fatteh|fattet|foul|ful|msabbaha|halloumi|shanklish|mhammara|makdous|mezza|mezze|batata harra|arnabeet', 'حمص|متبل|لبنة|كبة|رقاقات|سمبوسك|فتة|فول|مسبحة|حلوم|شنكليش|محمرة|مكدوس|ورق عنب|بطاطا حرة'),
  R('sandwich', 'sandwich(es)?|subs?|panini|wraps?|baguette|club|toast(ie)?|croque|tortilla|burrito|tacos?|quesadilla|fajitas?|submarine|marou?k', 'سندويش|سندويشة|عروس|طورطيا|مرقوق'),
  R('fries', 'fries|potato(es)?|wedges|curly|onion rings|mozzarella sticks|cheese sticks|nachos|loaded|chips', 'بطاطا|بطاطس'),
  R('soup', 'soups?|shorba|shorva|lentil|velout[eé]', 'شوربة|عدس'),
  R('breakfast', 'eggs?|omelet(te)?|breakfast|french toast|croissants?|bagels?|granola|oats?|oatmeal|shakshuka|awarma|benedict|sunny side', 'بيض|عجة|ترويقة|قاورما|كرواسان'),
  R('icecream', 'ice ?cream|gelato|sundae|scoops?|booza|bouza|sorbet|frozen yog(h)?urt|affogato', 'بوظة|ايس ?كريم|آيس ?كريم'),
  R('arabic_sweets', 'kn[ae]f[ae]h?|kunafa|kenafeh|baklawa|baklava|maamoul|ma3moul|halawet|ashta|achta|mafroukeh|osmalieh|osmalliyeh|znoud|sfouf|nammoura|namoura|harissa|meghli|riz b ?halib|mouhalabieh|mhalabieh|atayef|qatayef|ward ?el ?sham|basbousa|kellaj|shaabiyat|aish el saraya|madlouka|hrisseh|halawa|sanioura|maakroun|mamoul|katayef|boundouk|borma|asabeh|barazek|ghraybeh|karabij|sweets', 'كنافة|كنافه|بقلاوة|معمول|حلاوة|قشطة|مفروكة|عثملية|زنود|صفوف|نمورة|مغلي|رز بحليب|مهلبية|قطايف|حلويات|بلح|غريبة|برازق|سنيورة|مدلوقة|كلاج|شعيبيات'),
  R('tea', 'iced tea|ice tea|peach tea|lemon tea', ''),
  R('milkshake', 'shakes?|frapp[eé]s?|milkshakes?|milk ?shake', 'ميلك ?شيك'),
  R('iced_coffee', 'iced latte|iced coffee|ice latte|cold brew|frappuccino|iced mocha|iced americano|iced', 'ايس لاتيه'),
  R('cake', 'cakes?|cheesecake|brownies?|tarts?|pies?|muffins?|cupcakes?|tiramisu|mille ?feuille|eclairs?|éclairs?|g[aâ]teaux?|lotus|nutella|chocolate|fondant|cookies?|donuts?|doughnuts?|churros|mochi|macarons?|profiteroles?|cinnamon rolls?|dessert|desserts|kinder', 'كيك|كاتو|حلو'),
  R('cocktail_fruit', 'cocktails?|avocado|fruit salad|salade de fruits?|mixed fruits?|smoothies?|bowls?|acai|açaí|fruit', 'كوكتيل|افوكا|أفوكا|فواكه'),
  R('milkshake', 'shakes?|frapp[eé]s?|milkshakes?|milk ?shake', 'ميلك ?شيك|شيك'),
  R('iced_coffee', 'iced latte|iced coffee|ice latte|cold brew|frappuccino|iced mocha|iced americano|iced', 'ايس لاتيه'),
  R('coffee', 'coffee|espresso|latte|cappuccino|americano|macchiato|mocha|flat white|nescaf[eé]|turkish|cortado|doppio|ristretto|lungo|caf[eé]|white coffee', 'قهوة|نسكافيه|اسبريسو|كابتشينو'),
  R('tea', 'teas?|matcha|chai|karak|herbal|zhourat|green tea|yansoon|anise|chamomile|infusion|sahlab|sahleb', 'شاي|زهورات|سحلب|يانسون'),
  R('mocktail', 'mojitos?|mocktails?|virgin|blue lagoon|pina colada|piña colada', 'موهيتو'),
  R('juice', 'juices?|lemonade|limonade|jallab|tamarind|carrot|pomegranate|orange|mint lemon|fresh|citronade|lemon mint', 'عصير|ليموناضة|جلاب|تمر هندي|برتقال|جزر|رمان|ليمون'),
  R('beer', 'beers?|almaza|heineken|corona|stella|bud|lager|ipa', 'بيرة|المازة'),
  R('wine_spirits', 'wines?|champagne|prosecco|vodka|gin|whisk(e)?y|rum|tequila|arak|sake|shochu|martini|margarita', 'نبيذ|عرق'),
  R('soft_drink', 'pepsi|cola|coke|7 ?up|seven ?up|mirinda|fanta|sprite|soda|soft drinks?|red ?bull|energy drink|perrier|pellegrino|tonic|boom ?boom|xxl|ice tea', 'بيبسي|ميرندا|سفن ?اب|كولا|طاقة'),
  R('water', 'water|sohat|tannourine|rim|sparkling', 'مياه|مي '),
  R('laban', 'laban|ayran|ayrane|yog(h)?urt', 'لبن|عيران|لبنة'),
  R('rice_plate', 'rice|mjaddara|mloukhieh|moloukhia|moghrabieh|kabseh|kabsa|freekeh|ouzi|mansaf|maqluba|makloubeh|biryani|plat du jour|dish of the day|kibbeh bi laban|shish barak|yakhneh|stew', 'رز|ارز|أرز|مجدرة|ملوخية|مغربية|كبسة|فريكة|أوزي|منسف|مقلوبة|يخنة'),
  R('sauce_side', 'sauces?|garlic|toum|dips?|ketchup|mayo(nnaise)?|pickles?|extra|add ?ons?|bread|cheese|honey|jam', 'ثوم|صوص|كبيس|خبز|جبنة|زيادة'),
  R('nuts', 'nuts|cashews?|pistachios?|almonds?|roast(ery|ed)|seeds|dried fruits?|dates', 'محمص|بزورات|مكسرات|فستق|لوز|كاجو|تمر'),
  R('grocery', 'milk|bread loaf|eggs tray|rice bag|sugar|flour|oil|detergent|grocer(y|ies)', 'سمانة|حليب|طحين|سكر|زيت'),
];
// sushi-place-only words
const SUSHI_CTX = W('rolls?|crunchy|dragons?|volcano|boats?|sets?|balls?|crazy|tobico|tobiko|ebi|kani|unagi|otoro|ikura|ebico|kappa|takuan|philly|futomaki|caterpillar|rainbow|spicy (salmon|tuna|shrimp)');
const CUISINE_FALLBACK = [[/sushi|japan|asian/i, 'sushi_any'], [/pizza|ital/i, 'pizza'], [/burger/i, 'burger'], [/shawarma/i, 'shawarma'], [/broast|fried chicken|chicken/i, 'fried_chicken'], [/crêpe|crepe/i, 'crepe'], [/sweet|dessert|patis|ice cream/i, 'arabic_sweets'], [/juice|cocktail/i, 'cocktail_fruit'], [/caf[eé]|coffee/i, 'coffee'], [/sea ?food|fish/i, 'seafood'], [/manak|bakery|furn|pastr/i, 'manakish'], [/grill|lebanese|mezza/i, 'mezza'], [/sandwich|snack|fast food/i, 'sandwich']];
function match(s) { for (const [t, en, ar] of RULES) if ((en && en.test(s)) || (ar && ar.test(s))) return t; return null; }
function classify(it, sec, r) {
  const sushiPlace = /sushi|japan|asian/i.test(r.cuisine || '');
  const name = `${it.name} ${it.name_ar || ''}`;
  if (sushiPlace && SUSHI_CTX.test(name)) return 'sushi_any';
  let t = match(name); if (t) return t;
  if (sushiPlace && SUSHI_CTX.test(sec.name || '')) return 'sushi_any';
  t = match(sec.name || ''); if (t) return t;
  for (const [re, ct] of CUISINE_FALLBACK) if (re.test(r.cuisine || '')) return ct;
  t = match(it.desc || ''); if (t) return t;
  return 'generic';
}
module.exports = { classify };
if (require.main === module) {
  const d = require('../data/seed.json'); const c = {}; const ex = {};
  for (const r of d) for (const s of r.sections) for (const it of s.items) { const t = classify(it, s, r); c[t] = (c[t] || 0) + 1; ((ex[t] ||= []).length < 6) && ex[t].push(it.name); }
  for (const [t, n] of Object.entries(c).sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(4), t.padEnd(15), ex[t].join(' | ').slice(0, 120));
}
