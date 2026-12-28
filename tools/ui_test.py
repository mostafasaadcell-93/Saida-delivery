# Offline UI check: serves the app, fakes Supabase from data/seed.json, takes phone-size screenshots.
import json, re, sys, time, threading, http.server, functools, base64
from urllib.parse import urlparse, parse_qs, unquote
from playwright.sync_api import sync_playwright

APP = '/home/claude/saida-delivery'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'
ROLE = sys.argv[2] if len(sys.argv) > 2 else 'client'
LANG = sys.argv[3] if len(sys.argv) > 3 else 'en'
import os; os.makedirs(OUT, exist_ok=True)

seed = json.load(open(APP + '/data/seed.json'))
R, SEC, IT = [], [], []
rid = sid = iid = 0
for k, r in enumerate(seed):
    rid += 1
    cover = r.get('cover_img') or next((i['img'] for s in r['sections'] for i in s['items'] if i.get('img')), None)
    R.append(dict(id=rid, slug=r['slug'], name=r['name'],  cuisine=r['cuisine'], tags=r['tags'], lat=r['lat'], lng=r['lng'], area=r.get('area', ''), phone=r.get('phone', ''), emoji=r['emoji'], color=r['color'], cover_img=cover, hours=r.get('hours', ''), currency_note=r.get('currency_note', ''), no_menu=bool(r.get('no_menu')), pin_approx=bool(r.get('pin_approx')), price_source=r.get('price_source',''), prices_checked_at=None, is_open=True, is_active=True, featured=k == 0, sort=k))
    for si, s in enumerate(r['sections']):
        sid += 1; SEC.append(dict(id=sid, restaurant_id=rid, name=s['name'], note=s.get('note', ''), sort=si))
        for ii, it in enumerate(s['items']):
            iid += 1; IT.append(dict(id=iid, restaurant_id=rid, section_id=sid, name=it['name'], name_ar=it.get('name_ar', ''), description=it.get('desc', ''), price=it['price'], variants=it.get('variants') or [], img=it.get('img'), is_available=it.get('available', True), sort=ii))
SETTINGS = dict(id=1, app_name='Saida Delivery', owner_whatsapp='+96171892454', usd_lbp_rate=89500, road_factor=1.3, default_zone=2, zones=[dict(zone=1, max_km=2, fee=1.5), dict(zone=2, max_km=4, fee=2), dict(zone=3, max_km=7, fee=3), dict(zone=4, max_km=12, fee=4.5)], service_fee=0, min_order=0, custom_order_fee=1, points_per_reward=100, reward_value=5, accepting_orders=True, driver_cut_percent=20, auto_block_strikes=2, banner='Free delivery this weekend with code SAIDA')
UID = '11111111-1111-1111-1111-111111111111'
PROFILE = dict(id=UID, role=ROLE, full_name='Mostafa Saad', phone='+961 71892454', is_active=True, points=120)
ADDR = [dict(id=1, user_id=UID, label='Home', details='Dekermen, near the pharmacy, Bldg Hariri, 3rd floor', lat=33.5552, lng=35.3801)]
now = time.strftime('%Y-%m-%dT%H:%M:%S+00:00', time.gmtime())
ORDERS = [
    dict(id=1, code='A7K2P', kind='menu', client_id=UID, client_name='Rami Haddad', client_phone='+961 70123456', restaurant_id=1, restaurant_name='Burgero', restaurant_area='Saida', restaurant_lat=33.5675778, restaurant_lng=35.382146, items=[dict(item_id=1, name='Classic Burger', variant='', qty=2, unit=7, line=14, note='no onions'), dict(item_id=60, name='Oreo Milkshake', variant='', qty=1, unit=6.5, line=6.5)], custom_text='', address=ADDR[0], note='Call when downstairs', subtotal=20.5, delivery_fee=2, service_fee=0, discount=0, total=22.5, promo_code=None, points_used=0, zone=2, distance_km=2.9, payment='cash', scheduled_for=None, status='new', driver_id=None, driver_name='', driver_phone='', taken_at=None, delivered_at=None, cancelled_at=None, cancel_reason='', rating=None, rating_note='', created_at=now),
    dict(id=2, code='Q9TZ1', kind='custom', client_id=UID, client_name='Lina K.', client_phone='+961 3 456789', restaurant_id=None, restaurant_name='Kanaan Sweets', restaurant_area='', restaurant_lat=None, restaurant_lng=None, items=[], custom_text='1 kg knefe with kaak\n2 boxes of maamoul', address=ADDR[0], note='', subtotal=0, delivery_fee=3, service_fee=0, discount=0, total=3, promo_code=None, points_used=0, zone=2, distance_km=None, payment='cash', scheduled_for=None, status='taken', driver_id=UID, driver_name='Ali', driver_phone='+961 76 111222', taken_at=now, delivered_at=None, cancelled_at=None, cancel_reason='', rating=None, rating_note='', created_at=now),
    dict(id=3, code='M3XQ8', kind='menu', client_id=UID, client_name='Rami Haddad', client_phone='+961 70123456', restaurant_id=7, restaurant_name="Soubra's", restaurant_area='', restaurant_lat=None, restaurant_lng=None, items=[dict(item_id=400, name='Jalapeño Poppers', variant='', qty=1, unit=7.5, line=7.5, note='')], custom_text='', address=ADDR[0], note='', subtotal=7.5, delivery_fee=1.5, service_fee=0, discount=0, total=9, promo_code=None, points_used=0, zone=1, distance_km=1.2, payment='cash', scheduled_for=None, status='delivered', driver_id=UID, driver_name='Ali', driver_phone='', taken_at=now, delivered_at=now, cancelled_at=None, cancel_reason='', rating=5, rating_note='Fast!', created_at=now),
]
ORDERS[0].update(needs_call=True)
ORDERS[1].update(needs_call=True, adjusted_at=now, original_subtotal=0, subtotal=18.5, adjust_note='Kanaan receipt', total=21.5)
for o in ORDERS: o.setdefault('needs_call', False); o.setdefault('adjusted_at', None); o.setdefault('original_subtotal', None); o.setdefault('adjust_note', '')
CLIENTS = [dict(id='c1', role='client', full_name='Rami Haddad', phone='+961 70123456', is_active=True, points=40, created_at=now, strikes=0, is_blocked=False, verified=True, block_reason=''),
           dict(id='c2', role='client', full_name='Prank Guy', phone='+961 81000000', is_active=True, points=0, created_at=now, strikes=2, is_blocked=True, verified=False, block_reason='2 fake / unreachable orders'),
           dict(id='c3', role='client', full_name='Sara M.', phone='+961 3 222333', is_active=True, points=10, created_at=now, strikes=1, is_blocked=False, verified=False, block_reason='')]
ORDERS.append(dict(ORDERS[2], id=4, code='Z8P2D', restaurant_name='Burgero', total=22.5, subtotal=20.5, delivery_fee=2, settlement_id=None, driver_name='Ali Driver', driver_id='2', delivered_at=now))
for o in ORDERS: o.setdefault('settlement_id', None)
SETTLEMENTS = [dict(id=1, driver_id='2', driver_name='Ali Driver', orders_count=14, cash_collected=310, paid_restaurants=268, driver_cut=6, amount=36, note='paid in L.L.', created_at=now)]
TABLES = dict(settlements=SETTLEMENTS, restaurants=R, menu_sections=SEC, menu_items=IT, settings=[SETTINGS], profiles=[PROFILE, dict(PROFILE, id='2', role='driver', full_name='Ali Driver', phone='+961 76111222')] + CLIENTS, addresses=ADDR, favorites=[dict(user_id=UID, restaurant_id=3)], orders=ORDERS, promo_codes=[dict(code='SAIDA', kind='free_delivery', value=0, min_subtotal=0, max_uses=None, used=3, active=True, created_at=now)])

def handle(route, req):
    u = urlparse(req.url); path = u.path
    if '/rpc/' in path:
        fn = path.rsplit('/', 1)[-1]
        if fn == 'quote_delivery': body = dict(zone=2, fee=2, distance_km=3.1, estimated=False)
        else: body = ORDERS[0]
        return route.fulfill(status=200, content_type='application/json', body=json.dumps(body))
    m = re.search(r'/rest/v1/(\w+)', path)
    if not m: return route.fulfill(status=200, body='{}')
    rows = list(TABLES.get(m.group(1), []))
    q = parse_qs(u.query)
    for k, vs in q.items():
        for v in vs:
            if k in ('select', 'order', 'limit', 'or') : continue
            if v.startswith('eq.'):
                val = unquote(v[3:]); rows = [r for r in rows if str(r.get(k)).lower() == val.lower()]
            if v.startswith('in.('):
                vals = v[4:-1].split(','); rows = [r for r in rows if str(r.get(k)) in vals]
    if req.method != 'GET': return route.fulfill(status=201, content_type='application/json', body=json.dumps(rows[:1] or [{}]))
    single = 'vnd.pgrst.object' in (req.headers.get('accept') or '')
    body = rows[0] if single and rows else rows
    return route.fulfill(status=200, content_type='application/json', body=json.dumps(body))

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(Q, directory=APP))
threading.Thread(target=srv.serve_forever, daemon=True).start()

def b64(d): return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip('=')
exp = int(time.time()) + 3600
jwt = b64(dict(alg='HS256', typ='JWT')) + '.' + b64(dict(sub=UID, exp=exp, role='authenticated', aud='authenticated')) + '.sig'
session = dict(access_token=jwt, token_type='bearer', expires_in=3600, expires_at=exp, refresh_token='r', user=dict(id=UID, aud='authenticated', role='authenticated', email='71892454@phone.saida-delivery.app'))

shots = {
  'client': [('01-intro', '#/', 300), ('02-home', '#/', 2200), ('03-restaurant', '#/r/burgero', 1200), ('04-item', None, 0), ('05-cart', '#/cart', 800), ('06-checkout', '#/checkout', 1200), ('07-order', '#/o/1', 900), ('07b-order-adjusted', '#/o/2', 900), ('08-anything', '#/anything', 600), ('09-me', '#/me', 600), ('10-aldar', '#/r/al-dar', 1200)],
  'driver': [('d1-new', '#/d/new', 2400), ('d2-mine', '#/d/mine', 800), ('d3-done', '#/d/done', 900)],
  'owner': [('o1-live', '#/x/live', 2400), ('o2-money', '#/x/money', 1500), ('o2b-cash', None, 0), ('o1b-live-bottom', None, 0), ('o3-menus', '#/x/menus', 1200), ('o4-editor', '#/x/menus/18', 1500), ('o4b-editor-prices', None, 0), ('o5-settings', '#/x/settings', 1000), ('o5b-settings-prank', None, 0), ('o7-clients', '#/x/clients', 1000), ('o6-team', '#/x/team', 1000)],
}[ROLE]

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport=dict(width=390, height=844), device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script(f"localStorage.setItem('sd_lang','{LANG}'); localStorage.setItem('sd_onb','1'); localStorage.setItem('sb-zmudkovwcohnqyxkfwuy-auth-token', {json.dumps(json.dumps(session))});" + ("localStorage.setItem('sd_cart', JSON.stringify({rid:1,lines:[{item_id:1,name:'Classic Burger',variant:'',qty:2,unit:7,note:'no onions'},{item_id:60,name:'Oreo Milkshake',variant:'',qty:1,unit:6.5,note:''}]}));" if ROLE == 'client' else ''))
    ctx.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm', lambda r, q: r.fulfill(status=200, content_type='application/javascript', body=open('/tmp/sbb/sb.mjs').read()))
    ctx.route('https://zmudkovwcohnqyxkfwuy.supabase.co/**', handle)
    ctx.route(re.compile(r'https://(fonts|cdnjs|.*tile).*'), lambda r, q: r.abort())
    ctx.route('https://images.pexels.com/**', lambda r, q: r.fulfill(status=200, content_type='image/webp', body=open(APP + '/img/burgero/100.webp', 'rb').read()) if '1556698' not in r.request.url else r.abort())
    page = ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    page.goto('http://127.0.0.1:8765/index.html#/')
    for name, h, wait in shots:
        if h: page.evaluate(f"location.hash = {json.dumps(h)}")
        if name == '04-item':
            page.click('[data-item]'); wait = 700
        if name.endswith('-bottom') or name in ('o4b-editor-prices', 'o5b-settings-prank', 'o2b-cash'):
            sel = {'o4b-editor-prices': '#pchk', 'o5b-settings-prank': '#ap1', 'o2b-cash': '#cash'}.get(name)
            page.evaluate(f"(document.querySelector({json.dumps(sel)})||document.body).scrollIntoView({{block:'center'}})" if sel else "window.scrollTo(0, 99999)"); wait = 500
        page.wait_for_timeout(wait)
        page.screenshot(path=f'{OUT}/{name}.png')
        if LANG == 'ar':
            left = page.evaluate(r'''() => { const out = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
              while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest('script,style,noscript,[data-nt],.leaflet-container,.item,.dish,.rcard h3,.mini,.rhead h1,.sectabs,.sec h2') || getComputedStyle(p).display === 'none') continue;
                const t = n.nodeValue.trim(); if (/[A-Za-z]{3,}/.test(t)) out.add(t.slice(0, 90)); }
              document.querySelectorAll('[placeholder]').forEach(e => /[A-Za-z]{3,}/.test(e.placeholder) && out.add('PH: ' + e.placeholder)); return [...out]; }''')
            print(name, '| EN LEFT:', left)
        if name == '04-item': page.mouse.click(200, 40); page.wait_for_timeout(400)
    print('errors:', [e for e in errs if 'net::' not in e and 'Failed to load resource' not in e][:10])
    b.close()
srv.shutdown()
