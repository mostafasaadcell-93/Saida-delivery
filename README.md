# Saida Delivery

A light delivery app for Saida (a PWA: it installs on iPhone and Android from the browser, no store needed). The app has three roles:

- **Clients** browse restaurants (Breakfast / Lunch / Dinner / Desserts / Coffee / Cocktails), search dishes, order from the menu or use **Order anything**, and pay cash on delivery.
- **Drivers** see new orders live (with a sound and a vibration), tap **Take order**, then **Delivered**. Only one driver can take an order.
- **The owner** sees everything: live orders, the full history with CSV export, money (fees, cash, per driver, per restaurant, per zone), drivers, clients, menus, promo codes, zones and settings.

Restaurants never use the app. The driver goes to the restaurant, orders and pays there, then delivers.

## Files
| File | What it is |
|---|---|
| `index.html`, `styles.css` | App shell, intro animation, design |
| `app.js` | Client app plus the shared core (login, router, cart, checkout, orders) |
| `staff.js` | Driver board and owner dashboard (loaded only for staff accounts) |
| `config.js` | Supabase URL and publishable key |
| `data/seed.json` | Starter data: 119 Saida places, 30 with full menus (2,366 items) (imported once from the owner's Menus tab) |
| `img/` | Menu photos for Burgero, Boneless House, Cup & Crust, Fayez Burger and Soubra's |
| `supabase/02_order_functions.sql` | Order logic (place, take, deliver, cancel, rate, zone quote) |
| `supabase/03_pins_prices_antiprank.sql` | Approximate pins, price-check fields, driver bill adjustment, anti-prank limits, strikes & blocking (already applied to the live database) |
| `tools/` | `build_seed.js` rebuilds the seed from the restaurant repos. `ui_test.py` takes offline screenshots |

## Backend (Supabase project `saida-delivery`)
- Tables: `profiles`, `settings`, `restaurants`, `menu_sections`, `menu_items`, `orders`, `addresses`, `favorites`, `promo_codes`. Row-level security is on for all of them.
- Prices are always calculated on the server (`place_order`), so a client can't change a price in the browser.
- Edge function `account`: phone + password sign-up (no SMS needed). The owner adds drivers and resets passwords through it.
- **Owner account:** the first person to sign up with the owner number saved in Settings (**71 892 454**) becomes the owner. After that, every new sign-up is a client.

## Delivery pricing (zones)
The fee is based on the distance from the restaurant's pin to the client's pin. The app takes the straight-line distance, multiplies it by a road factor (1.3) and charges the first zone that covers it:

| Zone | Up to | Fee |
|---|---|---|
| 1 | 2 km | $1.50 |
| 2 | 4 km | $2.00 |
| 3 | 7 km | $3.00 |
| 4 | 12 km | $4.50 |

Addresses farther than the last zone can't order. "Order anything" adds $1 handling. If a restaurant has no pin yet, the fee uses Zone 2. All of this can be changed in **More → Settings**.

## Go live
1. Put this folder in a new GitHub repo and import it on Vercel (Framework: Other, no build command), or drag the folder into Vercel.
2. Open the site and sign up with **71 892 454**. That account becomes the owner.
3. Go to **Menus → Import now** to load the starter menus.
4. Set the map pins for the restaurants that show "no pin": open the restaurant, move the map, then tap Save.
5. Go to **More → Drivers → Add a driver**. The app gives you a WhatsApp message with the driver's login.


## Safety nets (Dec 2026)

- **Pins:** every place without an exact location got an approximate pin from its area name, so delivery fees use the right zone. These are marked *📍 approx pin*. Owner: Menus → "Check pins", open each place, drag the map to the exact spot and save (or tap "Pin is right").
- **Prices:** Menus → "Check prices" lists every menu not checked yet. Inside a place: call or check their menu, fix items, then "Prices checked today", or use "Change all prices by %". At pickup the driver taps **🧾 Price changed** (or **Enter receipt** for "order anything"). The client sees the new total live. Drivers can move a menu bill up to ±50%; the owner can set any amount.
- **Anti-prank:** a new client (no delivered order, not confirmed yet) can have 1 open order of up to $40, and their order shows *🆕 call to confirm*. After the call the driver taps **Client confirmed**, and that client is unlocked. **🚩 Fake / no answer** cancels the order and adds a strike. After 2 strikes the account is put on hold automatically. The owner blocks and unblocks from More → Clients. Every limit can be changed in Settings → Anti-prank rules.

## Arabic, restaurant contact, cash handovers (Dec 2026)

- **Arabic:** customers and drivers switch English ⇄ العربية on the welcome screen, the login screen, Account or Me. The layout flips right-to-left with an Arabic font. Restaurant names, menus and addresses stay as typed. The owner dashboard stays in English. Phrases live in `i18n.js`. Add a line there to translate anything new.
- **Restaurant contact:** once a driver takes an order, the card shows **Call the restaurant**, plus **Send order**, which opens WhatsApp with the full order typed out (only for mobile numbers). **Copy order** works for anything else.
- **Cash handovers** (`supabase/04_cash_settlement.sql`): for each delivered order the driver keeps *collected − paid to the restaurant − their cut*. Money → **Cash with drivers** shows what each driver owes, and **Settle** records the handover. Drivers see "Cash to hand to the owner" in Earnings. The driver's cut is set in Settings (0% = drivers on salary).
