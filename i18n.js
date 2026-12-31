/* Arabic for clients and drivers. The UI is written in English; when Arabic is on, a translator swaps the
   app's own text (text nodes + placeholders) as it is rendered and flips the layout right-to-left.
   Restaurant, dish and people names are not in the dictionary, so they stay as they are. */

export const LANGS = { en: 'English', ar: 'العربية' };
export const isAr = () => active();
export const locale = () => active() ? 'ar-LB-u-nu-latn' : 'en-US';
export const lang = () => localStorage.getItem('sd_lang') || 'en';
export function setLang(l) { localStorage.setItem('sd_lang', l); location.reload(); }

let role = null, observer = null;
export function setRole(r) { role = r; apply(); }
const active = () => lang() === 'ar' && role !== 'owner';

/* ---- exact phrases ---- */
const D = {
  // intro, onboarding, auth
  "Saida's food, at your door": 'أكل صيدا لعند بابك',
  'Skip': 'تخطّي', 'Next': 'التالي', 'Get started': 'يلّا نبلّش',
  'All of Saida, one app': 'كل صيدا بتطبيق واحد',
  "Breakfast, lunch, dinner, desserts and drinks from Saida's favourite spots.": 'ترويقة، غدا، عشا، حلويات ومشروبات من أطيب محلات صيدا.',
  'We go get it for you': 'منجيبلك ياه',
  'Order from the menu, or ask for anything from anywhere. A driver picks it up and brings it over.': 'اطلب من المنيو، أو اطلب أي شي من أي محل. الديليفري بيجيبه لعندك.',
  'Pay cash at your door': 'ادفع كاش عالباب',
  'Clear zone-based delivery fees, points on every order, and a team you can call.': 'أسعار توصيل واضحة حسب المنطقة، نقاط على كل طلب، وفريق فيك تحكي معه.',
  'Welcome back': 'أهلا فيك من جديد', 'Create your account': 'اعمل حسابك',
  'Log in': 'تسجيل الدخول', 'Sign up': 'حساب جديد', 'Full name': 'الاسم الكامل', 'Your name': 'اسمك',
  'Phone number': 'رقم الهاتف', 'Password': 'كلمة السر', 'At least 6 characters': '6 أحرف على الأقل',
  'Create account': 'إنشاء الحساب', 'Forgot your password?': 'نسيت كلمة السر؟', 'Message us on WhatsApp': 'راسلنا عالواتساب',
  'Wrong phone number or password': 'رقم الهاتف أو كلمة السر غلط', 'Could not sign up': 'ما زبط التسجيل',
  'Saida, Lebanon': 'صيدا، لبنان', 'Saida Express': 'صيدا إكسبرس', 'Customer': 'زبون', 'Client': 'زبون', 'Who are you?': 'مين إنت؟', 'Change': 'غيّر', 'Orders, drivers, menus and money': 'الطلبات، الديليفري، المنيوهات والمصاري', 'Take orders and deliver them': 'خود الطلبات ووصّلها', 'Order food & anything in Saida': 'اطلب أكل وأي شي بصيدا', 'Owner': 'صاحب الشغل', 'Driver login': 'دخول الديليفري', 'Owner login': 'دخول صاحب الشغل', 'Owner first-time setup': 'تجهيز حساب صاحب الشغل', 'First-time setup': 'أول مرة',
  'Your account is created by the owner. Ask him for your phone and password.': 'حسابك بيعمله صاحب الشغل. اطلب منه الرقم وكلمة السر.',
  'Orders, drivers, menus and money.': 'الطلبات، الديليفري، المنيوهات والمصاري.', 'Use the owner phone number saved in the app settings.': 'استعمل رقم صاحب الشغل المحفوظ بالإعدادات.',
  'This number is not the owner number saved in the app. Clients sign up under Client.': 'هالرقم مش رقم صاحب الشغل. الزباين بيسجّلوا من "زبون".', 'Language': 'اللغة', 'Hi': 'مرحبا', 'Call the restaurant': 'اتّصل بالمطعم',
  // nav
  'Home': 'البيت', 'Cart': 'السلة', 'Orders': 'الطلبات', 'Account': 'حسابي',
  // home
  'Good morning': 'صباح الخير', 'Good afternoon': 'نهارك سعيد', 'Good evening': 'مسا الخير', 'Late night cravings?': 'جوعان آخر الليل؟',
  'Add your delivery address': 'زيد عنوان التوصيل', 'Search restaurants or dishes': 'فتّش على مطعم أو أكلة',
  'All': 'الكل', 'Breakfast': 'ترويقة', 'Lunch': 'غدا', 'Dinner': 'عشا', 'Desserts': 'حلويات', 'Coffee': 'قهوة', 'Cocktails': 'كوكتيل',
  'We are closed right now. You can still browse menus.': 'نحنا مسكّرين هلّق. فيك تتفرّج عالمنيوهات.',
  'Order anything': 'اطلب أي شي', 'Any shop or restaurant in Saida. Tell us what you want, we buy it and bring it.': 'أي محل أو مطعم بصيدا. قلّنا شو بدك، منشتريه ومنجيبه.',
  'Your favourites': 'المفضّلة عندك', 'Dishes': 'أكلات', 'Places': 'محلات', 'All places in Saida': 'كل المحلات بصيدا',
  'Nothing found.': 'ما لقينا شي.', 'Ask us to get it anyway': 'اطلب منّا نجيبه', 'Closed now': 'مسكّر هلّق', 'Featured': 'مميّز',
  'Outside delivery zones': 'خارج مناطق التوصيل', '* estimated fee, the final fee shows at checkout': '* سعر تقريبي، السعر النهائي بيبيّن عند الطلب',
  'Favourite': 'المفضّلة',
  // address
  'Deliver to': 'التوصيل على', 'No saved addresses yet': 'ما في عناوين محفوظة', 'Add a new address': 'زيد عنوان جديد',
  'New address': 'عنوان جديد', 'Move the map so the pin sits on your building.': 'حرّك الخريطة لتصير الدبّوسة على بنايتك.',
  'Use my current location': 'استعمل موقعي الحالي', 'Other': 'غير', 'Work': 'الشغل',
  'Area, street, building, floor': 'المنطقة، الشارع، البناية، الطابق', 'e.g. Dekermen, near the pharmacy, Bldg Hariri, 3rd floor': 'مثلاً: الدكرمان، حدّ الصيدلية، بناية الحريري، الطابق 3',
  'Save address': 'احفظ العنوان', 'Write your area and building so the driver finds you': 'اكتب المنطقة والبناية ليلاقيك الديليفري',
  'Location is not available on this device': 'الموقع مش متوفّر على هالجهاز', 'Allow location access to use your current spot': 'اسمح بالوصول للموقع لنستعمل مكانك',
  // restaurant & item
  'Closed right now': 'مسكّر هلّق', 'Menu coming soon': 'المنيو قريباً', 'Ask for price': 'اسأل عن السعر', 'Not available': 'مش متوفّر',
  "You pay the shop's price plus delivery.": 'بتدفع سعر المحل وفوقه التوصيل.',
  'Prices are set in L.L. by the restaurant and shown here in $.': 'الأسعار محطوطة بالليرة من المطعم ومعروضة هون بالدولار.',
  'If a price changed at the counter, your driver updates your bill before you pay.': 'إذا تغيّر سعر بالمحل، الديليفري بيعدّل الفاتورة قبل ما تدفع.',
  'Choose one': 'اختار واحد', 'Special request (optional)': 'طلب خاص (اختياري)', 'e.g. no onions, extra sauce': 'مثلاً: بلا بصل، صوص زيادة',
  'Add': 'زيد', 'Start a new cart?': 'بدك تبلّش سلة جديدة؟', 'Clear & add': 'امسح وزيد', 'Back': 'رجوع', 'Yes': 'إيه',
  // cart & checkout
  'Your cart is empty': 'سلتك فاضية', 'Pick something tasty from Saida.': 'نقّي شي طيّب من صيدا.', 'Browse places': 'تفرّج عالمحلات',
  'Add more items': 'زيد أغراض', 'Subtotal': 'المجموع', '≈ in lira': '≈ بالليرة', 'Go to checkout': 'كمّل الطلب',
  'Checkout': 'تأكيد الطلب', 'Change': 'غيّر', 'Add the address where the driver should bring your order.': 'زيد العنوان يلّي بدك الديليفري يجيب الطلب عليه.',
  'When?': 'إيمتى؟', 'As soon as possible': 'بأسرع وقت', 'Schedule': 'حدّد وقت', 'Note for the driver': 'ملاحظة للديليفري',
  'Ring twice, call when downstairs…': 'دقّ الجرس مرتين، اتّصل لمّا توصل تحت…', 'Promo code': 'كود الحسم', 'Apply': 'طبّق',
  'Payment': 'الدفع', 'Cash on delivery': 'كاش عند الاستلام', 'Pay the driver in $ or L.L.': 'ادفع للديليفري بالدولار أو بالليرة',
  'Place order': 'اطلب', 'Placing…': 'عم نبعت الطلب…', 'Delivery': 'التوصيل', 'Service fee': 'رسم الخدمة', 'Service': 'خدمة',
  'Points reward': 'مكافأة النقاط', 'applied at checkout': 'بينحسب عند الطلب', 'Total (cash)': 'المجموع (كاش)',
  'This address is outside our delivery zones.': 'هالعنوان خارج مناطق التوصيل.', 'Estimated: the restaurant pin is not set yet.': 'تقريبي: موقع المطعم مش محدّد بعد.',
  'Code will be checked when you place the order': 'الكود بينفحص لمّا تبعت الطلب', 'Code removed': 'انشال الكود',
  'Order placed! A driver will pick it up soon 🛵': 'انبعت الطلب! الديليفري رح ياخده قريباً 🛵',
  // order anything
  'How it works': 'كيف بتمشي', 'From where?': 'من وين؟', 'Shop or restaurant name, area': 'اسم المحل أو المطعم، المنطقة',
  'What should we get?': 'شو بدك نجيب؟', '2 Kaak with cheese, 1 kg knefe, a Pepsi…': '2 كعكة بجبنة، كيلو كنافة، بيبسي…',
  'Optional': 'اختياري', 'Send request': 'ابعت الطلب', 'Write the place and what you want': 'اكتب المحل وشو بدك', 'Request sent! 🛵': 'انبعت الطلب! 🛵',
  // orders
  'My orders': 'طلباتي', 'No orders yet': 'ما في طلبات بعد', 'Your orders will show up here.': 'طلباتك رح تبيّن هون.', 'Order now': 'اطلب هلّق',
  'Rate': 'قيّم', 'Placed': 'انبعت', 'On the way': 'عالطريق', 'Delivered': 'وصل', 'Cancelled': 'ملغى',
  'Order placed': 'انبعت الطلب', 'Driver picked it up & on the way': 'الديليفري أخد الطلب وعالطريق',
  'This order was cancelled': 'هالطلب انلغى', 'Waiting for a driver to take your order…': 'ناطرين ديليفري ياخد طلبك…',
  'First order with us! Your driver will give you a quick call to confirm. Please keep your phone close.': 'أول طلب إلك معنا! الديليفري رح يتّصل فيك يأكّد. خلّي تلفونك قريب.',
  'Your driver': 'الديليفري تبعك', 'Call': 'اتّصل', 'receipt amount': 'قيمة الفاتورة', 'Discount': 'حسم',
  'How was it?': 'كيف كان؟', 'Anything to tell us? (optional)': 'في شي بدك تقلّنا ياه؟ (اختياري)', 'Send rating': 'ابعت التقييم',
  'Cancel order': 'ألغي الطلب', 'Order again': 'اطلب مرة تانية', 'Need help? WhatsApp us': 'محتاج مساعدة؟ راسلنا واتساب',
  'Cancel this order?': 'بدك تلغي الطلب؟', 'The drivers will no longer see it.': 'الديليفري ما عاد يشوفوه.', 'Thank you! 🙏': 'شكراً! 🙏',
  'Delivered! Enjoy 😋': 'وصل! صحتين 😋', 'Your order was cancelled': 'طلبك انلغى',
  // account
  'Edit': 'تعديل', 'Rewards': 'المكافآت', 'Saved addresses': 'العناوين المحفوظة', 'No addresses yet': 'ما في عناوين بعد',
  'Remove': 'شيل', 'Add address': 'زيد عنوان', 'Help & support': 'المساعدة', 'Install the app': 'نزّل التطبيق',
  'Add it to your home screen': 'حطّه عالشاشة الرئيسية', 'Add to home screen': 'حطّه عالشاشة الرئيسية', 'Log out': 'تسجيل الخروج', 'Edit profile': 'تعديل الحساب',
  'Name': 'الاسم', 'Save': 'احفظ', 'This account is turned off. Contact us on WhatsApp.': 'هالحساب موقّف. احكينا عالواتساب.',
  // server messages
  'Please sign in first': 'سجّل دخول أوّل', 'We are not taking orders right now': 'ما عم ناخد طلبات هلّق',
  'Your account is on hold. Message us on WhatsApp to sort it out.': 'حسابك موقّف مؤقتاً. راسلنا عالواتساب لنحلّها.',
  'Your first order is still on its way. You can order again once it is delivered 🙂': 'أول طلب إلك بعده عالطريق. فيك تطلب مرة تانية بس يوصل 🙂',
  'Too many orders in one hour. Please try again a bit later': 'طلبات كتير بساعة وحدة. جرّب بعد شوي',
  'Add your delivery address': 'زيد عنوان التوصيل', 'Restaurant not found': 'المطعم مش موجود', 'Pick a restaurant': 'اختار مطعم',
  'An item in your cart is no longer available': 'في غرض بسلتك ما عاد متوفّر', 'Your cart is empty': 'سلتك فاضية',
  'Promo code not valid': 'كود الحسم مش صالح', 'This order can no longer be cancelled': 'ما عاد فيك تلغي هالطلب',
  // driver
  'Places': 'المطاعم', 'Restaurant numbers': 'أرقام المطاعم', 'Tap a green number to open WhatsApp': 'كبوس على الرقم الأخضر ليفتح واتساب', 'Search a restaurant': 'فتّش على مطعم', 'No number yet': 'ما في رقم بعد', 'Nothing found': 'ما لقينا شي',
  'New': 'جديد', 'Earnings': 'الأرباح', 'Me': 'أنا', 'New orders': 'طلبات جديدة', 'Sound on': 'الصوت شغّال', 'Sound off': 'الصوت مطفي',
  'No new orders right now': 'ما في طلبات جديدة هلّق', 'You have no active orders': 'ما عندك طلبات شغّالة',
  'Keep the app open. New orders ring and appear here instantly.': 'خلّي التطبيق مفتوح. الطلبات الجديدة بترنّ وبتبيّن هون فوراً.',
  'Take an order from the New tab.': 'خود طلب من صفحة "جديد".',
  'Take order': 'خود الطلب', 'Release': 'رجّعه', 'Pickup map': 'خريطة الاستلام', 'Client map': 'خريطة الزبون',
  'Food': 'الأكل', 'receipt': 'الفاتورة', 'Buy:': 'اشتري:', 'New client · call to confirm before you buy anything': 'زبون جديد · اتّصل فيه تأكّد قبل ما تشتري شي',
  'Client confirmed': 'الزبون أكّد', 'Enter receipt': 'دخّل الفاتورة', 'Price changed': 'تغيّر السعر', 'Fake / no answer': 'طلب وهمي / ما ردّ',
  'Restaurant': 'المطعم', 'no phone saved': 'ما في رقم', 'Send order': 'ابعت الطلب', 'Copy order': 'انسخ الطلب',
  'Order copied 📋 Paste it in any chat': 'انتسخ الطلب 📋 الصقه بأي محادثة', 'Order text': 'نص الطلب',
  'Delivered?': 'وصل؟', 'Mark this order as delivered and paid.': 'علّم إنو الطلب وصل وانْدفع.', 'Yes, delivered': 'إيه، وصل',
  'Release this order?': 'بدك ترجّع الطلب؟', 'It goes back to the New list so another driver can take it.': 'بيرجع عاللائحة الجديدة ليقدر ديليفري تاني ياخده.',
  'Order is yours. Go get it 🛵': 'الطلب إلك. روح جيبه 🛵', 'Nice! Order delivered ✅': 'عافاك! الطلب وصل ✅', 'Order released': 'رجع الطلب',
  'Too late, another driver already took this order': 'تأخّرت، ديليفري تاني أخد الطلب', 'Drivers only': 'للديليفري بس',
  'Cannot release this order': 'ما فيك ترجّع هالطلب', 'Cannot mark this order delivered': 'ما فيك تعلّم إنو وصل',
  'Receipt amount': 'قيمة الفاتورة', 'Price changed at the counter': 'السعر تغيّر بالمحل',
  'Type what you paid at the shop. The client sees the new total right away.': 'اكتب شو دفعت بالمحل. الزبون بيشوف المجموع الجديد فوراً.',
  'App price for the food:': 'سعر الأكل عالتطبيق:', 'Type what the restaurant actually charged. The client sees the new total right away.': 'اكتب شو أخد المطعم فعلياً. الزبون بيشوف المجموع الجديد فوراً.',
  'Food total $': 'مجموع الأكل $', 'New total to collect:': 'المجموع الجديد لتلمّه:', 'Update bill': 'عدّل الفاتورة', 'Bill updated 🧾': 'تعدّلت الفاتورة 🧾',
  'Enter the amount': 'دخّل المبلغ', 'Take the order first': 'خود الطلب أوّل', 'Enter the amount on the receipt': 'دخّل المبلغ يلّي عالفاتورة',
  'That is more than 50% away from the app price. Ask the owner to change it': 'الفرق أكتر من 50% عن سعر التطبيق. اطلب من صاحب الشغل يغيّره',
  'Fake order / no answer?': 'طلب وهمي / ما ردّ؟', 'Phone off / no answer': 'التلفون مسكّر / ما ردّ', 'Wrong or fake address': 'عنوان غلط أو وهمي',
  'Client refused the order': 'الزبون رفض الطلب', 'Reason (the client sees it)': 'السبب (الزبون بيشوفه)', 'Cancel & add a strike': 'ألغي وزيد إنذار',
  'Reported. Order cancelled': 'انبلّغ. الطلب انلغى', 'Cannot report this order': 'ما فيك تبلّغ عن هالطلب',
  'Client confirmed ✅ Their next orders go through normally': 'الزبون أكّد ✅ طلباته الجاية بتمشي عادي',
  'Take the order first, then confirm the client': 'خود الطلب أوّل، بعدين أكّد الزبون',
  'Delivered today': 'وصّلت اليوم', 'Delivery fees today': 'رسوم التوصيل اليوم', 'Cash collected today': 'الكاش يلّي لمّيته اليوم',
  'Last 7 days fees': 'رسوم آخر 7 أيام', 'Delivered (last 30 days)': 'الطلبات الواصلة (آخر 30 يوم)', 'When': 'إيمتى', 'From': 'من',
  'Fee': 'الرسم', 'Collected': 'المقبوض', 'Nothing delivered yet.': 'ما وصّلت شي بعد.', 'Driver': 'ديليفري',
  'Turn on notifications': 'شغّل الإشعارات', 'Get alerted when the app is in the background': 'بيجيك تنبيه حتى لو التطبيق مسكّر',
  'Message the owner': 'راسل صاحب الشغل', 'Notifications on ✅': 'الإشعارات شغّالة ✅',
  'Notifications blocked. Allow them in the browser settings.': 'الإشعارات مسكّرة. اسمح فيها من إعدادات المتصفح.',
  'This phone does not support web notifications. Keep the app open.': 'هالتلفون ما بيدعم الإشعارات. خلّي التطبيق مفتوح.',
  'Cash to hand to the owner': 'الكاش يلّي لازم تسلّمه لصاحب الشغل', 'All settled 🎉': 'كلّه مسدّد 🎉',
  // install
  'iPhone:': 'آيفون:', 'Android:': 'أندرويد:',
  'open this page in Safari, tap the Share button, then': 'افتح الصفحة بسفاري، كبوس زر المشاركة، بعدين', 'Add to Home Screen': 'إضافة إلى الشاشة الرئيسية',
  'open the Chrome menu ⋮ and tap': 'افتح قائمة كروم ⋮ وكبوس', 'Install app': 'تثبيت التطبيق', 'or': 'أو', 'Add to Home screen': 'إضافة إلى الشاشة الرئيسية',
};
const FOR_AR = { breakfast: 'للترويقة', lunch: 'للغدا', dinner: 'للعشا', desserts: 'للحلو' };
const MEAL_AR = { Breakfast: 'ترويقة', Lunch: 'غدا', Dinner: 'عشا', Desserts: 'حلويات', Coffee: 'قهوة', Cocktails: 'كوكتيل' };

/* ---- phrases with numbers / names ---- */
const P = [
  [/^Perfect for (\w+)$/, m => `مناسب ${FOR_AR[m[1]] || m[1]}`],
  [/^(\w+) spots$/, m => `محلات ${MEAL_AR[m[1]] || m[1]}`],
  [/^(\d+)–(\d+) min$/, m => `\u2066${m[1]}–${m[2]}\u2069 دقيقة`],
  [/^Delivery (\$[\d.]+)( \(estimate\))?$/, m => `التوصيل ${m[1]}${m[2] ? ' (تقريبي)' : ''}`],
  [/^Zone (\d+)$/, m => `منطقة ${m[1]}`],
  [/^([\d.]+) km$/, m => `${m[1]} كم`],
  [/^from (\$[\d.]+)$/, m => `من ${m[1]}`],
  [/^(\d+) in cart$/, m => `${m[1]} بالسلة`],
  [/^View cart$/, () => 'شوف السلة'],
  [/^Added (\d+) × (.+)$/, m => `انزاد ${m[1]} × ${m[2]}`],
  [/^Your cart has items from (.+)\. One order = one restaurant, so we'll clear it\.$/, m => `سلتك فيها أغراض من ${m[1]}. كل طلب من مطعم واحد، فرح نمسحها.`],
  [/^Tell us what you want from (.+) and our driver will buy it and bring it to you\.$/, m => `قلّنا شو بدك من ${m[1]} والديليفري بيشتريه وبيجيبلك ياه.`],
  [/^Order from (.+)$/, m => `اطلب من ${m[1]}`],
  [/^Use (\d+) points$/, m => `استعمل ${m[1]} نقطة`],
  [/^You have (\d+) points$/, m => `عندك ${m[1]} نقطة`],
  [/^save (\$[\d.]+)$/, m => `وفّر ${m[1]}`],
  [/^(\d+) points$/, m => `${m[1]} نقطة`],
  [/^every \$1 = 1 point, (\d+) points = (\$[\d.]+) off$/, m => `كل 1$ = نقطة، ${m[1]} نقطة = حسم ${m[2]}`],
  [/^(\d+) points = (\$[\d.]+) off\. You earn 1 point per \$1 delivered\.$/, m => `${m[1]} نقطة = حسم ${m[2]}. بتاخد نقطة على كل 1$ بيوصلك.`],
  [/^Promo ([A-Z0-9_-]+)$/, m => `كود ${m[1]}`],
  [/^Tell us the place and what to get\. The driver buys it with cash, brings it to you, and you pay the receipt amount \+ delivery \((\$[\d.]+) extra handling\)\.$/, m => `قلّنا المحل وشو نجيب. الديليفري بيشتريه كاش وبيجيبلك ياه، وإنت بتدفع قيمة الفاتورة + التوصيل (${m[1]} زيادة).`],
  [/^Order #(\w+)$/, m => `طلب #${m[1]}`],
  [/^Scheduled for (.+)$/, m => `محدّد على ${m[1]}`],
  [/^You rated (.*)$/, m => `قيّمت ${m[1]}`],
  [/^Bill updated at pickup(?:: (.*))?$/, m => `تعدّلت الفاتورة عند الاستلام${m[1] ? `: ${m[1]}` : ''}`],
  [/^Bill changed at pickup(?:: food (.*))?$/, m => `تغيّرت الفاتورة عند الاستلام${m[1] ? `: الأكل ${m[1]}` : ''}`],
  [/^(\$[\d.]+) \+ receipt$/, m => `${m[1]} + الفاتورة`],
  [/^Collect (\$[\d.]+)( \+ receipt)?$/, m => `لمّ ${m[1]}${m[2] ? ' + الفاتورة' : ''}`],
  [/^WhatsApp (.+)$/, m => `واتساب ${m[1]}`],
  [/^Your bill was updated: total (\$[\d.]+)$/, m => `تعدّلت فاتورتك: المجموع ${m[1]}`],
  [/^(.+) picked up your order$/, m => `${m[1] === 'Your driver' ? 'الديليفري' : m[1]} أخد طلبك`],
  [/^(\d+) min ago$/, m => `من ${m[1]} دقيقة`], [/^(\d+) h ago$/, m => `من ${m[1]} ساعة`], [/^just now$/, () => 'هلّق'],
  [/^took it (.+)$/, m => `أخده ${m[1]}`], [/^delivered (.+)$/, m => `وصّله ${m[1]}`],
  [/^Minimum order is (\$?[\d.]+)$/, m => `أقل طلب ${m[1].startsWith('$') ? m[1] : '$' + m[1]}`],
  [/^(.+) is closed right now$/, m => `${m[1]} مسكّر هلّق`],
  [/^(.+) has no price yet$/, m => `${m[1]} ما إلو سعر بعد`],
  [/^This code needs a \$([\d.]+) minimum$/, m => `هالكود بدّه طلب أقلّه $${m[1]}`],
  [/^First orders are limited to \$([\d.]+)\. After your first delivery the limit is gone$/, m => `أول طلب حدّه $${m[1]}. بعد أول توصيل بينشال الحد`],
  [/^You already have (\d+) orders on the way$/, m => `عندك ${m[1]} طلبات عالطريق`],
  [/^Sorry, this address is outside our delivery zones \(([\d.]+) km\)$/, m => `عذراً، هالعنوان خارج مناطق التوصيل (${m[1]} كم)`],
  [/^This phone number is a (Customer|Client|Driver|Owner) account, not an? (Customer|Client|Driver|Owner) account\. Use the (?:Customer|Client|Driver|Owner) login\.$/, m => { const n = { Customer: 'زبون', Client: 'زبون', Driver: 'ديليفري', Owner: 'صاحب الشغل' }; return `هالرقم حساب ${n[m[1]]} مش ${n[m[2]]}. ادخل من خانة "${n[m[1]]}".`; }],
  [/^Cancelled: (.*)$/, m => `انلغى: ${m[1] === 'we could not reach you' ? 'ما قدرنا نوصلّك' : m[1]}`],
  [/^Cancelled by (client|us)$/, m => m[1] === 'client' ? 'انلغى من الزبون' : 'انلغى من عنّا'],
  [/^The order is cancelled and the client gets a strike\. After (\d+) strikes their account is put on hold automatically\.$/, m => `الطلب بينلغى والزبون بياخد إنذار. بعد ${m[1]} إنذارات حسابه بيتوقّف لحاله.`],
  [/^(\d+) orders? since your last handover(?: · your share (\$[\d.]+) already taken out)?$/, m => `${m[1]} طلب من آخر تسليم${m[2] ? ` · حصّتك ${m[2]} محسوبة` : ''}`],
  [/^the owner owes you (\$[\d.]+)$/, m => `صاحب الشغل مديون إلك ${m[1]}`],
  [/^Last handover: (\$[\d.]+) on (.+)$/, m => `آخر تسليم: ${m[1]} بـ${m[2]}`],
];

/* ---- translator ---- */
const EDGE = /^([\s\p{Extended_Pictographic}\uFE0F\u200d·•+✓✕›‹−\-.:*"“”#]*)(.*?)([\s\p{Extended_Pictographic}\uFE0F\u200d·•…:.!,،]*)$/u;
const NAV = { Home: 'الرئيسية' };
let ctxNav = false;
function one(core) {
  if (!core) return null;
  if (ctxNav && NAV[core]) return NAV[core];
  if (Object.prototype.hasOwnProperty.call(D, core)) return D[core];
  for (const [re, f] of P) { const m = core.match(re); if (m) return f(m); }
  return null;
}
export function tr(s) {
  const whole = s.trim(); if (Object.prototype.hasOwnProperty.call(D, whole)) return s.replace(whole, D[whole]);
  const m = s.match(EDGE); if (!m || !m[2]) return null;
  const [, pre, core, post] = m;
  const pt = post.trim();
  if (pt && Object.prototype.hasOwnProperty.call(D, core + pt)) return pre + D[core + pt] + post.slice(post.indexOf(pt) + pt.length);
  let out = one(core);
  if (out == null && core.includes(' · ')) {
    const parts = core.split(' · '); let hit = false;
    const t = parts.map(p => { const x = one(p.trim()); if (x != null) { hit = true; return x; } return p; });
    if (hit) out = t.join(' · ');
  }
  if (out == null && pt) { const x = one(core + pt[0]); if (x != null) return pre + x + post.slice(post.indexOf(pt[0]) + 1); }
  return out == null ? null : pre + out + post;
}
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION']);
function walk(root) {
  if (root.nodeType === 3) return text(root);
  if (root.nodeType !== 1 || SKIP.has(root.tagName) || root.closest?.('[data-nt],.leaflet-container')) return;
  for (const a of ['placeholder', 'aria-label', 'title']) if (root.hasAttribute?.(a)) { const v = tr(root.getAttribute(a)); if (v != null) root.setAttribute(a, v); }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n; while ((n = w.nextNode())) {
    if (n.nodeType === 3) text(n);
    else if (SKIP.has(n.tagName) || n.hasAttribute('data-nt')) { if (n.hasAttribute('placeholder')) { const v = tr(n.getAttribute('placeholder')); if (v != null) n.setAttribute('placeholder', v); } }
    else for (const a of ['placeholder', 'aria-label', 'title']) if (n.hasAttribute(a)) { const v = tr(n.getAttribute(a)); if (v != null) n.setAttribute(a, v); }
  }
}
function text(n) {
  const p = n.parentElement; if (!p || SKIP.has(p.tagName) || p.closest('[data-nt],.leaflet-container')) return;
  const v = n.nodeValue; if (!v || !/[A-Za-z]/.test(v)) return;
  ctxNav = !!p.closest('.nav'); const t = tr(v); ctxNav = false;
  if (t != null && t !== v) n.nodeValue = t;
}
function apply() {
  const on = active();
  document.documentElement.lang = on ? 'ar' : 'en';
  document.documentElement.dir = on ? 'rtl' : 'ltr';
  if (on && !observer) {
    observer = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') text(m.target); else m.addedNodes.forEach(walk); } });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    walk(document.body);
  }
  if (!on && observer) { observer.disconnect(); observer = null; }
}
export function initI18n() {
  if (lang() === 'ar' && !document.getElementById('arfont')) {
    const l = document.createElement('link'); l.id = 'arfont'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Tajawal:wght@500;700;800&display=swap'; document.head.appendChild(l);
  }
  apply();
}
/* a small EN | ع switch */
export const langSwitch = () => `<div class="seg" style="max-width:220px" data-nt>${Object.entries(LANGS).map(([k, v]) => `<button class="${lang() === k ? 'on' : ''}" data-lang="${k}">${v}</button>`).join('')}</div>`;
export function bindLang(root = document) { root.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => lang() !== b.dataset.lang && setLang(b.dataset.lang)); }
