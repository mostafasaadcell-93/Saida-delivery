/* Saida Express: client app + shared core.
   Roles: client (orders), driver (takes & delivers), owner (sees everything). Restaurants never touch the app. */
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { initI18n, setRole, langSwitch, bindLang, locale } from './i18n.js';
export { langSwitch, bindLang };

const C = window.APP_CONFIG;
export const sb = createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

/* ---------------- tiny helpers ---------------- */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = n => n == null ? '—' : '$' + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '');
export const lbp = n => Math.round(n * (S.settings?.usd_lbp_rate || 89500) / 1000) * 1000;
export const fmtLbp = n => lbp(n).toLocaleString('en-US') + ' L.L.';
export const ago = d => { const s = (Date.now() - new Date(d)) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return new Date(d).toLocaleDateString(locale() === 'en-US' ? 'en-GB' : locale(), { day: 'numeric', month: 'short' }); };
export const clock = d => new Date(d).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
export const dateTime = d => new Date(d).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const initials = n => (n || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
export const telLink = p => 'tel:' + String(p || '').replace(/[^\d+]/g, '');
export const waLink = (p, text = '') => 'https://wa.me/' + String(p || '').replace(/\D/g, '').replace(/^0+/, '').replace(/^(?!961)/, '961') + (text ? '?text=' + encodeURIComponent(text) : '');
export const mapsLink = (lat, lng, q) => lat != null ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((q || '') + ' Saida Lebanon')}`;
const PX = id => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb`;
/* photo refs: a URL, a local path, or "px:<pexels id>" (optionally "px:A|px:B" = backup if A fails to load) */
export const imgSrc = (p, w = 400) => { if (!p) return ''; p = String(p).split('|')[0].trim().replace(/^logo:/, ''); return p.startsWith('px:') ? `${PX(p.slice(3))}&w=${w}&dpr=2` : p; };
export const imgTag = (p, w = 400, attrs = 'loading="lazy"') => { const fb = String(p || '').split('|')[1]; return `<img ${attrs} src="${esc(imgSrc(p, w))}"${fb ? ` data-fb="${esc(imgSrc(fb, w))}"` : ''} alt="">`; };
/* restaurant background: "logo:<image>#<panel colour>|<backup photo>" shows the logo whole on a colour panel; anything else is a photo with the name as a sign */
export const coverHtml = (r, w, attrs = 'loading="lazy"', sign = true) => {
  const c = String(r.cover_img || ''), isLogo = c.startsWith('logo:'), bg = (c.split('|')[0].match(/#([0-9a-f]{3,8})$/i) || [])[1];
  if (!c) return sign ? `<div class="nolg solid" style="background:${esc(r.color)}"><div class="sign" data-nt>${esc(r.name)}</div></div>` : esc(r.emoji);
  return `<div class="${isLogo ? 'lg' : 'nolg'}"${isLogo ? ` style="background:#${bg || 'fff'}"` : ''}>${imgTag(c, w, attrs)}${sign ? `<div class="sign" data-nt>${esc(r.name)}</div>` : ''}</div>`;
};
document.addEventListener('error', e => { const t = e.target; if (!t || t.tagName !== 'IMG') return; if (t.dataset.fb) { const f = t.dataset.fb; delete t.dataset.fb; t.closest('.lg')?.classList.replace('lg', 'nolg'); t.src = f; return; } t.classList.add('broken'); t.closest('.pic,.simg,.th')?.classList.add('nopic'); }, true);
export const normPhone = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('961')) d = d.slice(3); if (d.startsWith('0')) d = d.slice(1); return d; };
const STATUS = { new: ['Placed', 'b-new'], taken: ['On the way', 'b-taken'], delivered: ['Delivered', 'b-delivered'], cancelled: ['Cancelled', 'b-cancelled'] };
export const badge = s => `<span class="badge ${STATUS[s][1]}">${STATUS[s][0]}</span>`;
export const icon = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l1 14H5z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18 9 12l6-6"/></svg>',
  heart: f => `<svg viewBox="0 0 24 24" fill="${f ? '#D4AF37' : 'none'}" stroke="${f ? '#D4AF37' : '#16181D'}" stroke-width="2"><path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/></svg>`,
  bike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h6l3-7h3M10 6h5v4h-5z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 3v8a3 3 0 0 0 6 0V3M10 3v18M17 3c-1.5 2-2 4-2 7h3v11"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.2 3.8 5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};
const LOGO = '<svg viewBox="0 0 64 64"><circle cx="18" cy="46" r="8" fill="none" stroke="#D4AF37" stroke-width="5"/><circle cx="48" cy="46" r="8" fill="none" stroke="#D4AF37" stroke-width="5"/><path d="M18 46h16l8-18h8M30 20h14v10H30z" fill="none" stroke="#F2D27A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function toast(msg, bad) {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.toggle('bad', !!bad); requestAnimationFrame(() => t.classList.add('in'));
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('in'), 3200);
}
export const errMsg = e => (e?.message || String(e)).replace(/^.*?ERROR:\s*/, '').replace(/\s*\(SQLSTATE.*$/, '');

export function sheet(html, onMount) {
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const el = document.createElement('div'); el.className = 'sheet'; el.innerHTML = '<div class="grab"></div>' + html;
  document.body.append(scrim, el); document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => { scrim.classList.add('in'); el.classList.add('in'); });
  const close = () => { scrim.classList.remove('in'); el.classList.remove('in'); document.body.style.overflow = ''; setTimeout(() => { scrim.remove(); el.remove(); }, 280); };
  scrim.onclick = close; el.close = close;
  onMount && onMount(el, close);
  return el;
}
export function confirmSheet(title, text, okLabel = 'Yes', danger) {
  return new Promise(res => {
    sheet(`<h3 style="margin:0 0 6px">${esc(title)}</h3><p class="muted" style="margin:0 0 18px">${esc(text)}</p>
      <div class="row"><button class="btn ghost grow" data-n>Back</button><button class="btn ${danger ? 'bad' : 'brand'} grow" data-y>${esc(okLabel)}</button></div>`, (el, close) => {
      el.querySelector('[data-n]').onclick = () => { close(); res(false); };
      el.querySelector('[data-y]').onclick = () => { close(); res(true); };
    });
  });
}

/* sound + vibration for new orders (no audio file needed) */
let actx;
export function ding() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    [0, .18, .36].forEach((t, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = [880, 1175, 1568][i]; o.type = 'sine'; g.gain.setValueAtTime(.0001, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(.35, actx.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + t + .16); o.connect(g).connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + .18); });
  } catch (_) { }
  navigator.vibrate && navigator.vibrate([200, 80, 200]);
}
export function notify(title, body) {
  try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification(title, { body, icon: 'icon-192.png' }); } catch (_) { }
}

/* lazy Leaflet for map pins */
let leafletP;
export function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  return leafletP ||= new Promise((res, rej) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; s.onload = () => res(window.L); s.onerror = rej; document.head.appendChild(s);
  });
}
/* A map with a fixed centre pin; returns a getter for the picked point */
export async function pinMap(box, start) {
  const L = await loadLeaflet();
  box.innerHTML = '<div class="pin">📍</div>';
  const m = L.map(box, { zoomControl: false, attributionControl: true }).setView(start || C.CITY_CENTER, start ? 17 : 14);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
  setTimeout(() => m.invalidateSize(), 250);
  return { map: m, get: () => { const c = m.getCenter(); return { lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) }; }, set: (lat, lng) => m.setView([lat, lng], 17) };
}
export function myLocation() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('Location is not available on this device'));
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => rej(new Error('Allow location access to use your current spot')), { enableHighAccuracy: true, timeout: 10000 });
  });
}

/* ---------------- state ---------------- */
export const S = {
  session: null, profile: null, settings: null, restaurants: [], favs: new Set(), addresses: [],
  address: null, cart: JSON.parse(localStorage.getItem('sd_cart') || 'null') || { rid: null, lines: [] },
  meal: 'all', q: '', allItems: null, menus: {}, myOrders: [], channel: null,
};
const saveCart = () => localStorage.setItem('sd_cart', JSON.stringify(S.cart));
const cartCount = () => S.cart.lines.reduce((a, l) => a + l.qty, 0);
const cartSubtotal = () => S.cart.lines.reduce((a, l) => a + l.qty * l.unit, 0);
const app = () => $('#app');

async function loadSettings() {
  const { data } = await sb.from('settings').select('*').eq('id', 1).single();
  S.settings = data || {};
  document.title = S.settings.app_name || 'Saida Express';
}
async function loadRestaurants() {
  // clients never download restaurant phone numbers; drivers and the owner do
  const cols = S.profile?.role === 'client' || !S.profile ? 'id,slug,name,cuisine,tags,lat,lng,area,emoji,color,cover_img,hours,currency_note,no_menu,is_open,is_active,featured,sort,pin_approx' : '*';
  const { data, error } = await sb.from('restaurants').select(cols).order('featured', { ascending: false }).order('sort').order('name');
  if (error) throw error; S.restaurants = data || [];
}
async function loadProfile() {
  const { data } = await sb.from('profiles').select('*').eq('id', S.session.user.id).single();
  S.profile = data;
}
async function loadMine() {
  const uid = S.session.user.id;
  const [a, f] = await Promise.all([
    sb.from('addresses').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
    sb.from('favorites').select('restaurant_id').eq('user_id', uid),
  ]);
  S.addresses = a.data || []; S.favs = new Set((f.data || []).map(x => x.restaurant_id));
  const saved = +localStorage.getItem('sd_addr');
  S.address = S.addresses.find(x => x.id === saved) || S.addresses[0] || null;
}

/* ---------------- zones (preview only, the server decides) ---------------- */
function kmBetween(a, b, c, d) { const R = 6371, r = x => x * Math.PI / 180; const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
export function quoteLocal(rest, addr) {
  const s = S.settings, zones = [...(s.zones || [])].sort((a, b) => a.max_km - b.max_km);
  if (!rest || rest.lat == null || !addr || addr.lat == null) { const z = zones.find(z => z.zone === s.default_zone) || zones[1] || zones[0]; return { zone: z?.zone, fee: z?.fee, km: null, est: true }; }
  const km = kmBetween(rest.lat, rest.lng, addr.lat, addr.lng) * (+s.road_factor || 1.3);
  const z = zones.find(z => km <= z.max_km);
  return z ? { zone: z.zone, fee: z.fee, km } : { out: true, km };
}
const etaFor = q => q.out ? '' : `${15 + (q.zone || 2) * 7}–${25 + (q.zone || 2) * 8} min`;

/* ---------------- router ---------------- */
const routes = [];
const route = (re, fn) => routes.push([re, fn]);
export function go(h) { if (location.hash === h) render(); else location.hash = h; }
let renderSeq = 0;
async function render() {
  const h = location.hash || '#/';
  const seq = ++renderSeq;
  if (!S.session) return authView();
  if (S.profile?.role === 'driver' || S.profile?.role === 'owner') {
    const staff = await import('./staff.js');
    if (seq === renderSeq) staff.render(h);
    return;
  }
  for (const [re, fn] of routes) { const m = h.match(re); if (m) { window.scrollTo(0, 0); return fn(...m.slice(1)); } }
  go('#/');
}
window.addEventListener('hashchange', render);

function nav(active) {
  const n = cartCount(), live = S.myOrders.filter(o => o.status === 'new' || o.status === 'taken').length;
  return `<nav class="nav">
    <button class="${active === 'home' ? 'on' : ''}" onclick="location.hash='#/'">${icon.home}Home</button>
    <button class="${active === 'cart' ? 'on' : ''}" onclick="location.hash='#/cart'">${icon.bag}Cart${n ? `<span class="pill">${n}</span>` : ''}</button>
    <button class="${active === 'orders' ? 'on' : ''}" onclick="location.hash='#/orders'">${icon.list}Orders${live ? `<span class="pill">${live}</span>` : ''}</button>
    <button class="${active === 'me' ? 'on' : ''}" onclick="location.hash='#/me'">${icon.user}Account</button>
  </nav>`;
}
function cartBar(low) {
  if (!S.cart.lines.length) return '';
  const r = S.restaurants.find(x => x.id === S.cart.rid);
  return `<button class="cartbar ${low ? 'low' : ''}" onclick="location.hash='#/cart'"><span class="n">${cartCount()}</span><span class="grow ellipsis" style="text-align:left">View cart · ${esc(r?.name || '')}</span><span>${money(cartSubtotal())}</span></button>`;
}

/* ---------------- onboarding + auth ---------------- */
const ONB = [
  ['🍔', 'All of Saida, one app', 'Breakfast, lunch, dinner, desserts and drinks from Saida\'s favourite spots.'],
  ['🛵', 'We go get it for you', 'Order from the menu, or ask for anything from anywhere. A driver picks it up and brings it over.'],
  ['💵', 'Pay cash at your door', 'Clear zone-based delivery fees, points on every order, and a team you can call.'],
];
function onboarding(i = 0) {
  const [e, t, p] = ONB[i];
  app().innerHTML = `<div class="onb"><div class="row between">${langSwitch()}<button class="link" id="skip">Skip</button></div>
    <div class="onb-art">${e}</div><div class="dots">${ONB.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
    <h1>${t}</h1><p>${p}</p><button class="btn brand block" id="nx">${i < ONB.length - 1 ? 'Next' : 'Get started'}</button></div>`;
  const done = () => { localStorage.setItem('sd_onb', '1'); authView(); };
  bindLang(app()); $('#skip').onclick = done; $('#nx').onclick = () => i < ONB.length - 1 ? onboarding(i + 1) : done();
}
const PORTALS = { client: ['Client', '🛍️'], driver: ['Driver', '🛵'], owner: ['Owner', '👑'] };
const portalFromHash = () => { const m = location.hash.match(/^#\/login\/(client|driver|owner)/); return m ? m[1] : null; };
const ROLE_CARDS = [['owner', 'Owner', '👑', 'Orders, drivers, menus and money'], ['driver', 'Driver', '🛵', 'Take orders and deliver them'], ['client', 'Client', '🛍️', 'Order food & anything in Saida']];
/* main view when logged out: pick who you are, then log in */
function rolePicker() {
  app().innerHTML = `<div class="auth"><div class="row" style="justify-content:flex-end;width:100%">${langSwitch()}</div><div class="logo">${LOGO}</div>
    <h1>${esc(S.settings?.app_name || 'Saida Express')}</h1><p class="muted" style="margin:0 0 18px">Who are you?</p>
    <div class="rolecards">${ROLE_CARDS.map(([k, l, ic, d]) => `<button data-role="${k}"><span class="ic">${ic}</span><span class="tx"><b>${l}</b><small>${d}</small></span><span class="go">›</span></button>`).join('')}</div></div>`;
  bindLang(app());
  $$('[data-role]').forEach(b => b.onclick = () => { history.replaceState(null, '', '#/login/' + b.dataset.role); authView('login'); });
}
function authView(mode = 'login') {
  const portal = portalFromHash();
  if (!portal) return rolePicker();
  if (portal === 'client' && !localStorage.getItem('sd_onb')) return onboarding();
  if (portal === 'driver') mode = 'login';
  const head = portal === 'driver' ? ['Driver login', 'Your account is created by the owner. Ask him for your phone and password.']
    : portal === 'owner' ? [mode === 'login' ? 'Owner login' : 'Owner first-time setup', mode === 'login' ? 'Orders, drivers, menus and money.' : 'Use the owner phone number saved in the app settings.']
    : [mode === 'login' ? 'Welcome back' : 'Create your account', `${S.settings?.app_name || 'Saida Express'} · Saida, Lebanon`];
  const flash = sessionStorage.getItem('sd_auth_err'); sessionStorage.removeItem('sd_auth_err');
  app().innerHTML = `<div class="auth"><div class="row" style="justify-content:flex-end;width:100%">${langSwitch()}</div><div class="logo">${LOGO}</div>
    <button class="rolechip" id="rback"><span>‹</span> ${PORTALS[portal][1]} <b>${PORTALS[portal][0]}</b> <small>· Change</small></button>
    <h1>${head[0]}</h1>
    <p class="muted" style="margin:0">${esc(head[1])}</p>
    ${portal === 'driver' ? '<div style="height:18px"></div>' : `<div class="tabs2"><button data-m="login" class="${mode === 'login' ? 'on' : ''}">Log in</button><button data-m="signup" class="${mode === 'signup' ? 'on' : ''}">${portal === 'owner' ? 'First-time setup' : 'Sign up'}</button></div>`}
    <form class="stack" id="af">${flash ? `<div class="err">${esc(flash)}</div>` : ''}
      ${mode === 'signup' ? '<div class="field"><label>Full name</label><input class="input" name="name" autocomplete="name" required placeholder="Your name"></div>' : ''}
      <div class="field"><label>Phone number</label><div class="phone-in"><span>+961</span><input name="phone" inputmode="tel" autocomplete="tel" required placeholder="71 123 456"></div></div>
      <div class="field"><label>Password</label><input class="input" type="password" name="password" required minlength="6" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" placeholder="At least 6 characters"></div>
      <div id="aerr"></div>
      <button class="btn brand block" id="ab">${mode === 'login' ? 'Log in' : 'Create account'}</button>
      ${mode === 'login' ? `<p class="small muted center">Forgot your password? <a class="link" href="${waLink(S.settings?.owner_whatsapp, 'Hi, I forgot my password')}" target="_blank" rel="noopener">Message us on WhatsApp</a></p>` : ''}
    </form></div>`;
  bindLang(app()); $$('.tabs2 button').forEach(b => b.onclick = () => authView(b.dataset.m));
  $('#rback').onclick = () => { history.replaceState(null, '', location.pathname + location.search); rolePicker(); };
  $('#af').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), b = $('#ab'); b.disabled = true; $('#aerr').innerHTML = '';
    const digits = normPhone(f.get('phone')), password = f.get('password');
    try {
      if (mode === 'signup' && portal === 'owner' && S.settings?.owner_whatsapp && digits !== normPhone(S.settings.owner_whatsapp)) throw new Error("This number is not the owner number saved in the app. Clients sign up under Client.");
      sessionStorage.setItem('sd_want_role', portal);
      if (mode === 'signup') {
        const r = await fetch(C.SUPABASE_URL + '/functions/v1/account', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_KEY }, body: JSON.stringify({ action: 'signup', name: f.get('name'), phone: digits, password }) });
        const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Could not sign up');
      }
      const { error } = await sb.auth.signInWithPassword({ email: `${digits}@${C.LOGIN_DOMAIN}`, password });
      if (error) throw new Error(/invalid/i.test(error.message) ? 'Wrong phone number or password' : error.message);
    } catch (err) { $('#aerr').innerHTML = `<div class="err">${esc(err.message)}</div>`; b.disabled = false; }
  };
}

/* ---------------- home ---------------- */
const MEALS = [['all', 'All', '✨'], ['breakfast', 'Breakfast', '🥐'], ['lunch', 'Lunch', '🍔'], ['dinner', 'Dinner', '🍝'], ['desserts', 'Desserts', '🍰'], ['coffee', 'Coffee', '☕'], ['cocktails', 'Cocktails', '🍹']];
const greet = () => { const h = new Date().getHours(); return h < 11 ? ['Good morning', 'breakfast'] : h < 16 ? ['Good afternoon', 'lunch'] : h < 23 ? ['Good evening', 'dinner'] : ['Late night cravings?', 'desserts']; };

function restCard(r) {
  const q = quoteLocal(r, S.address), fav = S.favs.has(r.id);
  return `<a class="rcard" href="#/r/${esc(r.slug)}">
    <div class="cv" style="background:${esc(r.color)}22">${coverHtml(r, 640)}
      ${!r.is_open ? '<span class="tag closed">Closed now</span>' : r.no_menu ? '<span class="tag">Order anything</span>' : r.featured ? '<span class="tag">⭐ Featured</span>' : ''}
      <button class="fav" data-fav="${r.id}" aria-label="Favourite">${icon.heart(fav)}</button></div>
    <div class="bd"><h3>${esc(r.name)}</h3>
      <div class="meta"><span data-nt>${esc(r.cuisine)}</span>${q.out ? '<span>Outside delivery zones</span>' : `<span>${icon.bike.replace('<svg', '<svg width="14" height="14"')} ${money(q.fee)}${q.est ? '*' : ''}</span><span>${etaFor(q)}</span>`}</div></div></a>`;
}
function bindFavs(root) {
  $$('[data-fav]', root).forEach(b => b.onclick = async e => {
    e.preventDefault(); e.stopPropagation();
    const id = +b.dataset.fav, on = S.favs.has(id);
    on ? S.favs.delete(id) : S.favs.add(id); b.innerHTML = icon.heart(!on);
    const uid = S.session.user.id;
    const { error } = on ? await sb.from('favorites').delete().eq('user_id', uid).eq('restaurant_id', id) : await sb.from('favorites').insert({ user_id: uid, restaurant_id: id });
    if (error) toast(errMsg(error), true);
  });
}
route(/^#\/?$/, home);
function home() {
  const [hello, meal] = greet(), st = S.settings;
  const list = () => {
    const q = S.q.trim().toLowerCase();
    let rs = S.restaurants.filter(r => S.meal === 'all' || r.tags.includes(S.meal));
    if (q) rs = rs.filter(r => (r.name + ' ' + r.cuisine + ' ' + r.tags.join(' ')).toLowerCase().includes(q));
    rs.sort((a, b) => (b.is_open - a.is_open) || (a.no_menu - b.no_menu));
    let dishes = '';
    if (q && S.allItems) {
      const hits = S.allItems.filter(i => i.name.toLowerCase().includes(q) || (i.name_ar || '').includes(q)).slice(0, 30);
      if (hits.length) dishes = `<div class="h2">Dishes</div>` + hits.map(i => { const r = S.restaurants.find(x => x.id === i.restaurant_id); return r ? `<a class="dish" href="#/r/${esc(r.slug)}?i=${i.id}"><div class="th">${i.img ? `${imgTag(i.img, 300)}` : esc(r.emoji)}</div><div class="grow"><b>${esc(i.name)}</b><div class="small muted">${esc(r.name)}</div></div><b>${money(i.price)}</b></a>` : ''; }).join('');
    }
    $('#rlist').innerHTML = dishes + (rs.length ? `<div class="h2">${q ? 'Places' : S.meal === 'all' ? 'All places in Saida' : MEALS.find(m => m[0] === S.meal)[1] + ' spots'}</div>` + rs.map(restCard).join('') : (dishes ? '' : `<div class="empty"><div class="e">🔍</div>Nothing found. <br><a class="link" href="#/anything">Ask us to get it anyway</a></div>`));
    bindFavs($('#rlist'));
  };
  const favRs = S.restaurants.filter(r => S.favs.has(r.id));
  const mealRs = S.restaurants.filter(r => r.tags.includes(meal) && r.is_open && !r.no_menu).slice(0, 8);
  app().innerHTML = `<div class="top">
      <div class="hello">${hello}, <span data-nt>${esc((S.profile?.full_name || '').split(' ')[0])}</span> 👋</div>
      <button class="addr-chip" id="addr">${icon.pin}<span class="ellipsis">${S.address ? esc(S.address.label + ' · ' + S.address.details) : 'Add your delivery address'}</span><span class="muted">▾</span></button>
      <label class="search">${icon.search}<input id="q" placeholder="Search restaurants or dishes" value="${esc(S.q)}" autocomplete="off"></label>
    </div>
    <div class="page">
      <div class="chips">${MEALS.map(([k, n, e]) => `<button class="chip ${S.meal === k ? 'on' : ''}" data-meal="${k}">${e} ${n}</button>`).join('')}</div>
      ${!st.accepting_orders ? '<div class="banner" style="background:var(--brand)">We are closed right now. You can still browse menus.</div>' : st.banner ? `<div class="banner" data-nt>${esc(st.banner)}</div>` : ''}
      <a class="butler" href="#/anything"><div class="ic">🛍️</div><div class="grow"><b>Order anything</b><div class="small muted">Any shop or restaurant in Saida. Tell us what you want, we buy it and bring it.</div></div></a>
      ${favRs.length ? `<div class="h2">Your favourites</div><div class="hscroll">${favRs.map(r => `<a class="mini" href="#/r/${esc(r.slug)}"><div class="cv" style="background:${esc(r.color)}22">${coverHtml(r, 300)}</div><b class="ellipsis">${esc(r.name)}</b></a>`).join('')}</div>` : ''}
      ${!S.q && S.meal === 'all' && mealRs.length ? `<div class="h2">Perfect for ${meal}</div><div class="hscroll">${mealRs.map(r => `<a class="mini" href="#/r/${esc(r.slug)}"><div class="cv" style="background:${esc(r.color)}22">${coverHtml(r, 300)}</div><b class="ellipsis">${esc(r.name)}</b></a>`).join('')}</div>` : ''}
      <div id="rlist"></div>
      ${S.restaurants.some(r => r.lat == null) ? '<p class="tiny muted">* estimated fee, the final fee shows at checkout</p>' : ''}
    </div>${cartBar()}${nav('home')}`;
  list();
  $('#addr').onclick = addressPicker;
  $$('[data-meal]').forEach(b => b.onclick = () => { S.meal = b.dataset.meal; $$('[data-meal]').forEach(x => x.classList.toggle('on', x === b)); list(); });
  let t; $('#q').oninput = async e => {
    S.q = e.target.value; clearTimeout(t);
    if (S.q && !S.allItems) { const { data } = await sb.from('menu_items').select('id,name,name_ar,price,img,restaurant_id').eq('is_available', true).limit(5000); S.allItems = data || []; }
    t = setTimeout(list, 120);
  };
}

/* ---------------- address picker ---------------- */
function addressPicker() {
  sheet(`<h3 style="margin:0 0 12px">Deliver to</h3>
    <div class="lst" style="box-shadow:none;border:1px solid var(--line)">${S.addresses.map(a => `<button data-a="${a.id}"><div class="ava">${a.label === 'Work' ? '💼' : a.label === 'Home' ? '🏠' : '📍'}</div><div class="grow"><b>${esc(a.label)}</b><div class="small muted ellipsis">${esc(a.details)}</div></div>${S.address?.id === a.id ? '<b class="link">✓</b>' : ''}</button>`).join('') || '<div class="muted small">No saved addresses yet</div>'}</div>
    <button class="btn brand block" style="margin-top:14px" id="newA">+ Add a new address</button>`, (el, close) => {
    $$('[data-a]', el).forEach(b => b.onclick = () => { S.address = S.addresses.find(a => a.id === +b.dataset.a); localStorage.setItem('sd_addr', S.address.id); close(); render(); });
    $('#newA', el).onclick = () => { close(); setTimeout(newAddress, 300); };
  });
}
export function newAddress(after) {
  sheet(`<h3 style="margin:0 0 4px">New address</h3><p class="small muted" style="margin:0 0 12px">Move the map so the pin sits on your building.</p>
    <div class="map" id="amap"></div>
    <button class="btn line block sm" id="gps" style="margin-top:10px">📡 Use my current location</button>
    <div class="stack" style="margin-top:14px">
      <div class="seg" id="lbl">${['Home', 'Work', 'Other'].map((l, i) => `<button class="${i ? '' : 'on'}" data-l="${l}">${l}</button>`).join('')}</div>
      <div class="field"><label>Area, street, building, floor</label><textarea class="input" id="det" placeholder="e.g. Dekermen, near the pharmacy, Bldg Hariri, 3rd floor" style="min-height:70px"></textarea></div>
      <button class="btn brand block" id="saveA">Save address</button></div>`, async (el, close) => {
    let label = 'Home';
    $$('#lbl button', el).forEach(b => b.onclick = () => { label = b.dataset.l; $$('#lbl button', el).forEach(x => x.classList.toggle('on', x === b)); });
    const pm = await pinMap($('#amap', el));
    $('#gps', el).onclick = async () => { try { const p = await myLocation(); pm.set(p.lat, p.lng); } catch (e) { toast(e.message, true); } };
    myLocation().then(p => pm.set(p.lat, p.lng)).catch(() => { });
    $('#saveA', el).onclick = async () => {
      const details = $('#det', el).value.trim(); if (details.length < 4) return toast('Write your area and building so the driver finds you', true);
      const { lat, lng } = pm.get();
      const { data, error } = await sb.from('addresses').insert({ user_id: S.session.user.id, label, details, lat, lng }).select().single();
      if (error) return toast(errMsg(error), true);
      S.addresses.unshift(data); S.address = data; localStorage.setItem('sd_addr', data.id); close(); after ? after() : render();
    };
  });
}

/* ---------------- restaurant ---------------- */
route(/^#\/r\/([^?]+)(?:\?i=(\d+))?$/, restaurant);
async function getMenu(r) {
  if (S.menus[r.id]) return S.menus[r.id];
  const [s, i] = await Promise.all([
    sb.from('menu_sections').select('*').eq('restaurant_id', r.id).order('sort'),
    sb.from('menu_items').select('*').eq('restaurant_id', r.id).order('sort'),
  ]);
  return S.menus[r.id] = (s.data || []).map(sec => ({ ...sec, items: (i.data || []).filter(x => x.section_id === sec.id) })).filter(s => s.items.length);
}
async function restaurant(slug, openItem) {
  const r = S.restaurants.find(x => x.slug === decodeURIComponent(slug)); if (!r) return go('#/');
  const q = quoteLocal(r, S.address);
  app().innerHTML = `<div class="hero" style="background:${esc(r.color)}33">${coverHtml(r, 1000, 'fetchpriority="high"')}
      <div class="bar"><button class="back" onclick="history.length>1?history.back():location.hash='#/'">${icon.back}</button><button class="back" data-fav="${r.id}">${icon.heart(S.favs.has(r.id))}</button></div></div>
    <div class="rhead"><h1>${esc(r.name)}</h1><div class="meta" style="margin-top:6px"><span data-nt>${esc(r.cuisine)}</span>${r.area ? `<span data-nt>📍 ${esc(r.area)}</span>` : ''}</div>
      <div class="meta" style="margin-top:6px">${q.out ? '<span>Outside delivery zones</span>' : `<span>🛵 Delivery ${money(q.fee)}${q.est ? ' (estimate)' : ''} · Zone ${q.zone}</span><span>⏱ ${etaFor(q)}</span>`}</div>
      ${r.hours ? `<div class="meta" style="margin-top:6px"><span>🕒 ${esc(r.hours)}</span></div>` : ''}${!r.is_open ? '<div class="err" style="margin-top:10px">Closed right now</div>' : ''}
      ${r.no_menu ? '' : `<div class="tiny muted" style="margin-top:8px">💡 ${/L\.L\./.test(r.currency_note || '') ? 'Prices are set in L.L. by the restaurant and shown here in $. ' : ''}If a price changed at the counter, your driver updates your bill before you pay.</div>`}</div>
    <div id="menu"><div class="spin"></div></div>${cartBar(true)}`;
  bindFavs(app());
  if (r.no_menu) { $('#menu').innerHTML = `<div class="page"><div class="card" style="margin-top:16px"><b>Menu coming soon</b><p class="muted small">Tell us what you want from ${esc(r.name)} and our driver will buy it and bring it to you. You pay the shop's price plus delivery.</p><a class="btn brand block" href="#/anything?from=${encodeURIComponent(r.slug)}">Order from ${esc(r.name)}</a></div></div>`; return; }
  const secs = await getMenu(r);
  $('#menu').innerHTML = `<nav class="sectabs">${secs.map((s, i) => `<button class="${i ? '' : 'on'}" data-sec="${s.id}">${esc(s.name)}</button>`).join('')}</nav>
    <div class="page" style="padding-top:0">${secs.map(s => `<section class="sec" id="sec-${s.id}"><h2>${esc(s.name)}</h2>${s.note ? `<p class="small muted" style="margin:-6px 0 10px">${esc(s.note)}</p>` : ''}
      ${s.items.map(i => { const inCart = S.cart.rid === r.id ? S.cart.lines.filter(l => l.item_id === i.id).reduce((a, l) => a + l.qty, 0) : 0;
    return `<button class="item ${i.is_available ? '' : 'na'}" data-item="${i.id}"><div class="tx"><h4>${esc(i.name)}</h4>${i.name_ar ? `<div class="small muted" dir="rtl" style="text-align:left">${esc(i.name_ar)}</div>` : ''}<p>${esc(i.description)}</p>
        <div class="pr">${i.price == null ? '<span class="muted">Ask for price</span>' : (i.variants?.length ? 'from ' : '') + money(i.variants?.length ? Math.min(...i.variants.map(v => v[1])) : i.price)}${inCart ? ` <span class="incart">· ${inCart} in cart</span>` : ''}${!i.is_available ? ' <span class="muted small">· Not available</span>' : ''}</div></div>
        ${i.img ? `<div class="pic">${imgTag(i.img, 300)}<span class="add">+</span></div>` : '<span class="add solo">+</span>'}</button>`; }).join('')}</section>`).join('')}</div>`;
  const tabs = $$('[data-sec]');
  tabs.forEach(b => b.onclick = () => { const el = $('#sec-' + b.dataset.sec); window.scrollTo({ top: el.offsetTop - 56, behavior: 'smooth' }); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const id = e.target.id.slice(4); tabs.forEach(t => t.classList.toggle('on', t.dataset.sec === id)); const on = tabs.find(t => t.dataset.sec === id); on && on.scrollIntoView({ inline: 'center', block: 'nearest' }); } }), { rootMargin: '-45% 0px -50% 0px' });
  $$('.sec').forEach(s => io.observe(s));
  $$('[data-item]').forEach(b => b.onclick = () => { const it = secs.flatMap(s => s.items).find(x => x.id === +b.dataset.item); if (it.is_available) itemSheet(r, it); });
  if (openItem) { const it = secs.flatMap(s => s.items).find(x => x.id === +openItem); if (it) { const el = $(`[data-item="${it.id}"]`); el && el.scrollIntoView({ block: 'center' }); itemSheet(r, it); } }
}

function itemSheet(r, it) {
  let qty = 1, variant = it.variants?.length ? it.variants[0][0] : '';
  const unit = () => it.variants?.length ? (it.variants.find(v => v[0] === variant) || it.variants[0])[1] : it.price;
  sheet(`${it.img ? `<div class="simg">${imgTag(it.img, 900, '')}</div>` : ''}
    <h2 style="margin:0 0 4px">${esc(it.name)}</h2>${it.name_ar ? `<div class="muted" dir="rtl" style="text-align:left">${esc(it.name_ar)}</div>` : ''}
    <p class="muted" style="margin:6px 0 14px">${esc(it.description)}</p>
    ${it.variants?.length ? `<div class="small bold" style="margin-bottom:8px">Choose one</div>${it.variants.map(v => `<button class="opt ${v[0] === variant ? 'on' : ''}" data-v="${esc(v[0])}"><span>${esc(v[0])}</span><span>${money(v[1])}</span></button>`).join('')}` : ''}
    <div class="field" style="margin-top:10px"><label>Special request (optional)</label><input class="input" id="inote" placeholder="e.g. no onions, extra sauce" maxlength="200"></div>
    <div class="row" style="margin-top:16px"><div class="qty"><button id="qm">−</button><b id="qv">1</b><button id="qp">+</button></div>
    <button class="btn brand grow" id="addb" ${unit() == null ? 'disabled' : ''}>Add · <span id="tot">${money(unit())}</span></button></div>`, (el, close) => {
    const upd = () => { $('#qv', el).textContent = qty; $('#tot', el).textContent = money(unit() * qty); };
    $$('[data-v]', el).forEach(b => b.onclick = () => { variant = b.dataset.v; $$('[data-v]', el).forEach(x => x.classList.toggle('on', x === b)); upd(); });
    $('#qm', el).onclick = () => { qty = Math.max(1, qty - 1); upd(); }; $('#qp', el).onclick = () => { qty = Math.min(50, qty + 1); upd(); };
    $('#addb', el).onclick = async () => {
      if (S.cart.rid && S.cart.rid !== r.id && S.cart.lines.length) {
        const other = S.restaurants.find(x => x.id === S.cart.rid);
        if (!await confirmSheet('Start a new cart?', `Your cart has items from ${other?.name || 'another place'}. One order = one restaurant, so we'll clear it.`, 'Clear & add')) return;
        S.cart = { rid: null, lines: [] };
      }
      const note = $('#inote', el).value.trim();
      S.cart.rid = r.id;
      const ex = S.cart.lines.find(l => l.item_id === it.id && l.variant === variant && l.note === note);
      ex ? ex.qty += qty : S.cart.lines.push({ item_id: it.id, name: it.name, variant, qty, unit: unit(), note, img: it.img });
      saveCart(); close(); toast(`Added ${qty} × ${it.name}`); const y = scrollY; await restaurant(r.slug); scrollTo(0, y);
    };
  });
}

/* ---------------- cart & checkout ---------------- */
route(/^#\/cart$/, cartView);
function cartView() {
  const r = S.restaurants.find(x => x.id === S.cart.rid);
  if (!S.cart.lines.length || !r) {
    app().innerHTML = `<div class="top"><h1 class="h1">Cart</h1></div><div class="page"><div class="empty"><div class="e">🛒</div><b>Your cart is empty</b><p>Pick something tasty from Saida.</p><a class="btn brand" href="#/">Browse places</a></div></div>${nav('cart')}`; return;
  }
  app().innerHTML = `<div class="top"><div class="row"><button class="back" onclick="location.hash='#/r/${esc(r.slug)}'">${icon.back}</button><div><h1 class="h1">Cart</h1><div class="small muted">${esc(r.name)}</div></div></div></div>
    <div class="page"><div class="card">${S.cart.lines.map((l, k) => `<div class="cline"><div class="grow"><b>${esc(l.name)}</b>${l.variant ? `<div class="small muted">${esc(l.variant)}</div>` : ''}${l.note ? `<div class="small muted">“${esc(l.note)}”</div>` : ''}<div class="small bold">${money(l.unit * l.qty)}</div></div>
      <div class="qty"><button data-m="${k}">−</button><b>${l.qty}</b><button data-p="${k}">+</button></div></div>`).join('')}
      <a class="link small" href="#/r/${esc(r.slug)}" style="display:block;margin-top:10px">+ Add more items</a></div>
      <div class="card"><div class="line"><span>Subtotal</span><b>${money(cartSubtotal())}</b></div><div class="line muted small"><span>≈ in lira</span><span>${fmtLbp(cartSubtotal())}</span></div></div>
      <button class="btn brand block" style="margin-top:16px" onclick="location.hash='#/checkout'">Go to checkout</button></div>${nav('cart')}`;
  $$('[data-m]').forEach(b => b.onclick = () => { const l = S.cart.lines[+b.dataset.m]; l.qty--; if (!l.qty) S.cart.lines.splice(+b.dataset.m, 1); if (!S.cart.lines.length) S.cart.rid = null; saveCart(); cartView(); });
  $$('[data-p]').forEach(b => b.onclick = () => { S.cart.lines[+b.dataset.p].qty++; saveCart(); cartView(); });
}

function whenPicker(el, state) {
  const box = $('#when', el);
  box.innerHTML = `<div class="seg"><button class="${state.when ? '' : 'on'}" data-w="now">As soon as possible</button><button class="${state.when ? 'on' : ''}" data-w="later">Schedule</button></div>${state.when ? `<input class="input" type="datetime-local" id="wt" style="margin-top:8px" value="${state.when}">` : ''}`;
  $$('[data-w]', box).forEach(b => b.onclick = () => { if (b.dataset.w === 'now') state.when = ''; else { const d = new Date(Date.now() + 3600e3); d.setMinutes(0); state.when = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); } whenPicker(el, state); });
  const wt = $('#wt', box); if (wt) wt.onchange = () => state.when = wt.value;
}

route(/^#\/checkout$/, checkout);
async function checkout() {
  const r = S.restaurants.find(x => x.id === S.cart.rid); if (!r || !S.cart.lines.length) return go('#/cart');
  const st = S.settings, state = { when: '', promo: '', usePoints: false };
  const canPoints = (S.profile?.points || 0) >= st.points_per_reward;
  const paint = async () => {
    let q = quoteLocal(r, S.address);
    if (S.address) { const { data } = await sb.rpc('quote_delivery', { p_restaurant_id: r.id, p_lat: S.address.lat, p_lng: S.address.lng }); if (data) q = { zone: data.zone, fee: data.fee, km: data.distance_km, est: data.estimated, out: data.out_of_range }; }
    const sub = cartSubtotal(), pts = state.usePoints && canPoints ? Math.min(st.reward_value, sub) : 0;
    const total = Math.max(0, sub + (q.fee || 0) + (+st.service_fee || 0) - pts);
    $('#sum').innerHTML = `<div class="line"><span>Subtotal</span><span>${money(sub)}</span></div>
      <div class="line"><span>Delivery ${q.zone ? `· Zone ${q.zone}` : ''}${q.km ? ` · ${(+q.km).toFixed(1)} km` : ''}</span><span>${q.out ? '—' : money(q.fee)}</span></div>
      ${+st.service_fee ? `<div class="line"><span>Service fee</span><span>${money(st.service_fee)}</span></div>` : ''}
      ${pts ? `<div class="line" style="color:var(--ok)"><span>Points reward</span><span>−${money(pts)}</span></div>` : ''}
      ${state.promo ? `<div class="line muted small"><span>Promo ${esc(state.promo)}</span><span>applied at checkout</span></div>` : ''}
      <div class="line total"><span>Total (cash)</span><span>${q.out ? '—' : money(total)}</span></div><div class="line small muted"><span>≈ in lira</span><span>${q.out ? '' : fmtLbp(total)}</span></div>
      ${q.out ? '<div class="err">This address is outside our delivery zones.</div>' : ''}${q.est ? '<div class="tiny muted">Estimated: the restaurant pin is not set yet.</div>' : ''}`;
    $('#place').disabled = !S.address || q.out || !st.accepting_orders;
  };
  app().innerHTML = `<div class="top"><div class="row"><button class="back" onclick="location.hash='#/cart'">${icon.back}</button><h1 class="h1">Checkout</h1></div></div>
    <div class="page stack">
      <div class="card"><div class="row between"><b>Deliver to</b><button class="link small" id="chA">${S.address ? 'Change' : 'Add'}</button></div>
        ${S.address ? `<div class="row" style="margin-top:8px"><div class="ava">📍</div><div class="grow"><b>${esc(S.address.label)}</b><div class="small muted">${esc(S.address.details)}</div></div></div>` : '<p class="muted small">Add the address where the driver should bring your order.</p>'}</div>
      <div class="card"><b>When?</b><div id="when" style="margin-top:8px"></div></div>
      <div class="card"><b>Note for the driver</b><textarea class="input" id="note" style="margin-top:8px;min-height:60px" placeholder="Ring twice, call when downstairs…" maxlength="500"></textarea></div>
      <div class="card"><div class="row"><input class="input grow" id="promo" placeholder="Promo code" style="text-transform:uppercase"><button class="btn line sm" id="ap">Apply</button></div>
        ${canPoints ? `<div class="row between" style="margin-top:12px"><div><b>Use ${st.points_per_reward} points</b><div class="small muted">You have ${S.profile.points} points · save ${money(st.reward_value)}</div></div><button class="toggle" id="pt"></button></div>` : `<div class="small muted" style="margin-top:10px">⭐ ${S.profile?.points || 0} points · every $1 = 1 point, ${st.points_per_reward} points = ${money(st.reward_value)} off</div>`}</div>
      <div class="card"><b>Payment</b><div class="row" style="margin-top:8px"><div class="ava">💵</div><div class="grow"><b>Cash on delivery</b><div class="small muted">Pay the driver in $ or L.L.</div></div><b class="link">✓</b></div></div>
      <div class="card" id="sum"><div class="spin"></div></div>
      <button class="btn brand block" id="place" disabled>Place order</button>
    </div>`;
  whenPicker(app(), state);
  $('#chA').onclick = () => S.addresses.length ? addressPicker() : newAddress(() => checkout());
  $('#ap').onclick = () => { state.promo = $('#promo').value.trim().toUpperCase(); toast(state.promo ? 'Code will be checked when you place the order' : 'Code removed'); paint(); };
  const pt = $('#pt'); if (pt) pt.onclick = () => { state.usePoints = !state.usePoints; pt.classList.toggle('on', state.usePoints); paint(); };
  $('#place').onclick = async () => {
    const b = $('#place'); b.disabled = true; b.textContent = 'Placing…';
    const { data, error } = await sb.rpc('place_order', {
      p_restaurant_id: r.id, p_items: S.cart.lines.map(l => ({ item_id: l.item_id, qty: l.qty, variant: l.variant, note: l.note })),
      p_address: { label: S.address.label, details: S.address.details, lat: S.address.lat, lng: S.address.lng }, p_note: $('#note').value,
      p_promo: state.promo || null, p_use_points: state.usePoints, p_scheduled_for: state.when ? new Date(state.when).toISOString() : null,
    });
    if (error) { toast(errMsg(error), true); b.disabled = false; b.textContent = 'Place order'; return; }
    S.cart = { rid: null, lines: [] }; saveCart(); await loadProfile(); S.myOrders.unshift(data);
    go('#/o/' + data.id); setTimeout(() => toast('Order placed! A driver will pick it up soon 🛵'), 200);
  };
  paint();
}

/* ---------------- order anything (butler) ---------------- */
route(/^#\/anything(?:\?from=(.+))?$/, anything);
function anything(from) {
  const r = from ? S.restaurants.find(x => x.slug === decodeURIComponent(from)) : null, st = S.settings;
  app().innerHTML = `<div class="top"><div class="row"><button class="back" onclick="history.back()">${icon.back}</button><h1 class="h1">Order anything</h1></div></div>
    <div class="page stack">
      <div class="card" style="background:var(--brand-soft);box-shadow:none"><b>🛍️ How it works</b><p class="small" style="margin:6px 0 0">Tell us the place and what to get. The driver buys it with cash, brings it to you, and you pay the receipt amount + delivery (${money(st.custom_order_fee)} extra handling).</p></div>
      <div class="field"><label>From where?</label><input class="input" id="pick" placeholder="Shop or restaurant name, area" value="${esc(r ? r.name + (r.area ? ', ' + r.area : '') : '')}"></div>
      <div class="field"><label>What should we get?</label><textarea class="input" id="what" placeholder="2 Kaak with cheese, 1 kg knefe, a Pepsi…" style="min-height:120px" maxlength="1000"></textarea></div>
      <div class="card"><div class="row between"><b>Deliver to</b><button class="link small" id="chA">${S.address ? 'Change' : 'Add'}</button></div>${S.address ? `<div class="small muted" style="margin-top:6px">${esc(S.address.label)} · ${esc(S.address.details)}</div>` : ''}</div>
      <div class="field"><label>Note for the driver</label><input class="input" id="note" placeholder="Optional"></div>
      <button class="btn brand block" id="send">Send request</button></div>`;
  $('#chA').onclick = () => S.addresses.length ? addressPicker() : newAddress(() => anything(from));
  $('#send').onclick = async () => {
    const what = $('#what').value.trim(), pick = $('#pick').value.trim();
    if (!pick || what.length < 3) return toast('Write the place and what you want', true);
    if (!S.address) return newAddress(() => anything(from));
    const b = $('#send'); b.disabled = true;
    const { data, error } = await sb.rpc('place_order', { p_restaurant_id: r?.id || null, p_items: [], p_address: { label: S.address.label, details: S.address.details, lat: S.address.lat, lng: S.address.lng }, p_note: $('#note').value, p_custom_text: what, p_pickup: pick });
    if (error) { b.disabled = false; return toast(errMsg(error), true); }
    S.myOrders.unshift(data); go('#/o/' + data.id); setTimeout(() => toast('Request sent! 🛵'), 200);
  };
}

/* ---------------- orders ---------------- */
async function loadMyOrders() {
  const { data } = await sb.from('orders').select('*').eq('client_id', S.session.user.id).order('created_at', { ascending: false }).limit(100);
  S.myOrders = data || [];
}
route(/^#\/orders$/, async () => {
  app().innerHTML = `<div class="top"><h1 class="h1">My orders</h1></div><div class="page" id="ol"><div class="spin"></div></div>${nav('orders')}`;
  await loadMyOrders();
  $('#ol').innerHTML = S.myOrders.length ? S.myOrders.map(o => `<a class="ocard" href="#/o/${o.id}"><div class="row between"><b>${esc(o.restaurant_name)}</b>${badge(o.status)}</div>
    <div class="small muted" style="margin-top:4px">#${esc(o.code)} · ${dateTime(o.created_at)}</div>
    <div class="small" style="margin-top:6px">${o.kind === 'custom' ? '🛍️ ' + esc(o.custom_text.slice(0, 80)) : o.items.map(i => `${i.qty}× ${esc(i.name)}`).join(', ')}</div>
    <div class="row between" style="margin-top:8px"><b>${money(o.total)}</b>${o.status === 'delivered' && !o.rating ? '<span class="link small">Rate ⭐</span>' : ''}</div></a>`).join('')
    : `<div class="empty"><div class="e">🧾</div><b>No orders yet</b><p>Your orders will show up here.</p><a class="btn brand" href="#/">Order now</a></div>`;
});
route(/^#\/o\/(\d+)$/, orderView);
async function orderView(id) {
  let o = S.myOrders.find(x => x.id === +id);
  const { data } = await sb.from('orders').select('*').eq('id', id).single(); if (data) o = data;
  if (!o) return go('#/orders');
  const steps = [['Order placed', o.created_at, '🧾'], ['Driver picked it up & on the way', o.taken_at, '🛵'], ['Delivered', o.delivered_at, '✅']];
  const idx = o.status === 'new' ? 0 : o.status === 'taken' ? 1 : 2;
  app().innerHTML = `<div class="top"><div class="row"><button class="back" onclick="location.hash='#/orders'">${icon.back}</button><div class="grow"><h1 class="h1">Order #${esc(o.code)}</h1><div class="small muted">${dateTime(o.created_at)}</div></div>${badge(o.status)}</div></div>
    <div class="page stack">
      ${o.status === 'cancelled' ? `<div class="card"><b>This order was cancelled</b>${o.cancel_reason ? `<p class="small muted">${esc(o.cancel_reason)}</p>` : ''}</div>` : `
      <div class="card"><div class="timeline">${steps.map((s, k) => `<div class="tl ${k < idx || o.status === 'delivered' ? 'done' : k === idx ? 'now' : ''}"><div class="dot">${k < idx || o.status === 'delivered' ? '✓' : ''}</div><div><b>${s[2]} ${s[0]}</b>${s[1] && (k <= idx) ? `<div class="small muted">${clock(s[1])}</div>` : ''}</div></div>`).join('')}</div>
        ${o.scheduled_for && o.status === 'new' ? `<div class="small" style="margin-top:10px">🕒 Scheduled for ${dateTime(o.scheduled_for)}</div>` : ''}
        ${o.status === 'new' ? '<p class="small muted" style="margin:12px 0 0">Waiting for a driver to take your order…</p>' : ''}
        ${o.needs_call && (o.status === 'new' || o.status === 'taken') ? '<p class="small" style="margin:10px 0 0">📞 First order with us! Your driver will give you a quick call to confirm. Please keep your phone close.</p>' : ''}</div>`}
      ${o.driver_name && o.status === 'taken' ? `<div class="card"><div class="row"><div class="ava">${initials(o.driver_name)}</div><div class="grow"><b>${esc(o.driver_name)}</b><div class="small muted">Your driver</div></div><a class="btn ok sm" href="${telLink(o.driver_phone)}">Call</a></div></div>` : ''}
      <div class="card"><b>${esc(o.restaurant_name)}</b>
        ${o.kind === 'custom' ? `<p class="small" style="white-space:pre-wrap" data-nt>${esc(o.custom_text)}</p>` : o.items.map(i => `<div class="line small"><span>${i.qty}× ${esc(i.name)}${i.variant ? ` (${esc(i.variant)})` : ''}${i.note ? ` <span class="muted">“${esc(i.note)}”</span>` : ''}</span><span>${money(i.line)}</span></div>`).join('')}
        <div class="line small" style="border-top:1px solid var(--line);margin-top:6px;padding-top:10px"><span>Subtotal</span><span>${o.adjusted_at ? `${o.kind === 'menu' && o.original_subtotal != null ? `<s class="muted">${money(o.original_subtotal)}</s> ` : ''}${money(o.subtotal)}` : o.kind === 'custom' ? 'receipt amount' : money(o.subtotal)}</span></div>
        ${o.adjusted_at ? `<div class="small" style="margin:2px 0 6px;color:var(--brand-ink)">🧾 Bill updated at pickup${o.adjust_note ? `: <span data-nt>${esc(o.adjust_note)}</span>` : ''}</div>` : ''}
        <div class="line small"><span>Delivery${o.zone ? ` · Zone ${o.zone}` : ''}</span><span>${money(o.delivery_fee)}</span></div>
        ${+o.service_fee ? `<div class="line small"><span>Service</span><span>${money(o.service_fee)}</span></div>` : ''}
        ${+o.discount ? `<div class="line small" style="color:var(--ok)"><span>Discount</span><span>−${money(o.discount)}</span></div>` : ''}
        <div class="line total"><span>Total (cash)</span><span>${money(o.total)}${o.kind === 'custom' && !o.adjusted_at ? ' + receipt' : ''}</span></div></div>
      <div class="card small"><b>Deliver to</b><div class="muted">${esc(o.address.label)} · ${esc(o.address.details)}</div>${o.note ? `<div style="margin-top:6px" data-nt>📝 ${esc(o.note)}</div>` : ''}</div>
      ${o.status === 'delivered' ? (o.rating ? `<div class="card center">You rated ${'⭐'.repeat(o.rating)}</div>` : `<div class="card"><b>How was it?</b><div class="stars" style="margin:10px 0">${[1, 2, 3, 4, 5].map(n => `<button data-star="${n}">⭐</button>`).join('')}</div><input class="input" id="rn" placeholder="Anything to tell us? (optional)"><button class="btn brand block" style="margin-top:10px" id="rate" disabled>Send rating</button></div>`) : ''}
      ${o.status === 'new' ? '<button class="btn line block" id="cancel">Cancel order</button>' : ''}
      ${o.kind === 'menu' && (o.status === 'delivered' || o.status === 'cancelled') ? '<button class="btn brand block" id="again">Order again</button>' : ''}
      <a class="btn ghost block" href="${waLink(S.settings.owner_whatsapp, `Hi, about my order #${o.code}`)}" target="_blank" rel="noopener">Need help? WhatsApp us</a>
    </div>`;
  let stars = 0;
  $$('[data-star]').forEach(b => b.onclick = () => { stars = +b.dataset.star; $$('[data-star]').forEach(x => x.classList.toggle('on', +x.dataset.star <= stars)); $('#rate').disabled = false; });
  $('#rate') && ($('#rate').onclick = async () => { const { error } = await sb.rpc('rate_order', { p_id: o.id, p_rating: stars, p_note: $('#rn').value }); if (error) return toast(errMsg(error), true); toast('Thank you! 🙏'); orderView(id); });
  $('#cancel') && ($('#cancel').onclick = async () => { if (!await confirmSheet('Cancel this order?', 'The drivers will no longer see it.', 'Cancel order', true)) return; const { error } = await sb.rpc('cancel_order', { p_id: o.id, p_reason: 'Cancelled by client' }); if (error) return toast(errMsg(error), true); orderView(id); });
  $('#again') && ($('#again').onclick = () => { S.cart = { rid: o.restaurant_id, lines: o.items.map(i => ({ item_id: i.item_id, name: i.name, variant: i.variant, qty: i.qty, unit: i.unit, note: i.note || '' })) }; saveCart(); go('#/cart'); });
}

/* ---------------- account ---------------- */
route(/^#\/me$/, () => {
  const p = S.profile, st = S.settings;
  app().innerHTML = `<div class="top"><h1 class="h1">Account</h1></div><div class="page stack">
    <div class="card row"><div class="ava" style="width:56px;height:56px;font-size:20px">${initials(p.full_name)}</div><div class="grow"><b style="font-size:17px">${esc(p.full_name)}</b><div class="muted small">${esc(p.phone)}</div></div><button class="link small" id="edit">Edit</button></div>
    <div class="card" style="background:var(--brand);color:#fff"><div class="small" style="opacity:.7">Rewards</div><div style="font-size:28px;font-weight:800">⭐ ${p.points} points</div><div class="small" style="opacity:.8">${st.points_per_reward} points = ${money(st.reward_value)} off. You earn 1 point per $1 delivered.</div>
      <div style="height:8px;border-radius:8px;background:rgba(255,255,255,.15);margin-top:10px;overflow:hidden"><div style="height:100%;width:${Math.min(100, p.points / st.points_per_reward * 100)}%;background:var(--brand)"></div></div></div>
    <div class="card row between"><b>Language</b>${langSwitch()}</div>
    <div class="h2" style="margin:8px 0 0">Saved addresses</div>
    <div class="lst">${S.addresses.map(a => `<div><div class="ava">📍</div><div class="grow"><b>${esc(a.label)}</b><div class="small muted ellipsis">${esc(a.details)}</div></div><button class="link small" data-del="${a.id}">Remove</button></div>`).join('') || '<div class="muted small">No addresses yet</div>'}<button id="addA"><div class="ava">+</div><b>Add address</b></button></div>
    <div class="lst"><a href="${waLink(st.owner_whatsapp, 'Hi!')}" target="_blank" rel="noopener"><div class="ava">💬</div><div class="grow"><b>Help & support</b><div class="small muted">WhatsApp ${esc(st.owner_whatsapp)}</div></div></a>
      <button id="inst"><div class="ava">📲</div><div class="grow"><b>Install the app</b><div class="small muted">Add it to your home screen</div></div></button>
      <button id="out"><div class="ava">↩</div><b style="color:var(--bad)">Log out</b></button></div>
    <p class="tiny muted center">${esc(st.app_name)} · Saida, Lebanon</p></div>${nav('me')}`;
  $('#out').onclick = async () => { await sb.auth.signOut(); };
  bindLang(app());
  $('#addA').onclick = () => newAddress();
  $('#inst').onclick = installHelp;
  $$('[data-del]').forEach(b => b.onclick = async () => { await sb.from('addresses').delete().eq('id', b.dataset.del); S.addresses = S.addresses.filter(a => a.id !== +b.dataset.del); if (S.address?.id === +b.dataset.del) S.address = S.addresses[0] || null; render(); });
  $('#edit').onclick = () => sheet(`<h3 style="margin:0 0 12px">Edit profile</h3><div class="stack"><div class="field"><label>Name</label><input class="input" id="en" value="${esc(p.full_name)}"></div><button class="btn brand block" id="es">Save</button></div>`, (el, close) => {
    $('#es', el).onclick = async () => { const { error } = await sb.rpc('update_my_profile', { p_name: $('#en', el).value, p_phone: p.phone }); if (error) return toast(errMsg(error), true); await loadProfile(); close(); render(); };
  });
});
let deferredInstall; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
export function installHelp() {
  if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; return; }
  sheet(`<h3 style="margin:0 0 10px">Install the app</h3><p><b>iPhone:</b> open this page in Safari, tap the Share button, then <b>Add to Home Screen</b>.</p><p><b>Android:</b> open the Chrome menu ⋮ and tap <b>Install app</b> or <b>Add to Home screen</b>.</p>`);
}

/* ---------------- live updates for the client ---------------- */
function subscribeClient() {
  S.channel && sb.removeChannel(S.channel);
  S.channel = sb.channel('my-orders').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `client_id=eq.${S.session.user.id}` }, ({ new: o, old }) => {
    const i = S.myOrders.findIndex(x => x.id === o.id), prev = S.myOrders[i];
    i >= 0 ? S.myOrders[i] = o : S.myOrders.unshift(o);
    if (o.adjusted_at && prev && prev.adjusted_at !== o.adjusted_at) { const m = `Your bill was updated: total ${money(o.total)}`; toast(m); notify(S.settings.app_name, m); }
    if (old?.status !== o.status) {
      const msg = o.status === 'taken' ? `${o.driver_name || 'Your driver'} picked up your order 🛵` : o.status === 'delivered' ? 'Delivered! Enjoy 😋' : o.status === 'cancelled' ? 'Your order was cancelled' : '';
      if (msg) { toast(msg); ding(); notify(S.settings.app_name, msg); }
    }
    if (location.hash === '#/o/' + o.id || location.hash === '#/orders') render();
  }).subscribe();
}

/* ---------------- boot ---------------- */
async function boot() {
  const introStart = Date.now();
  initI18n();
  try { await loadSettings(); } catch (_) { S.settings = {}; }
  $('#introName').textContent = S.settings.app_name || 'Saida Express';
  const { data } = await sb.auth.getSession(); S.session = data.session;
  if (S.session) await afterLogin();
  setTimeout(() => { $('#intro').classList.add('out'); }, Math.max(0, 1500 - (Date.now() - introStart)));
  render();
  sb.auth.onAuthStateChange(async (ev, session) => {
    if (ev === 'SIGNED_IN' && !S.session) { S.session = session; await afterLogin(); render(); }
    if (ev === 'SIGNED_OUT') { location.hash = '#/'; location.reload(); }
    if (ev === 'TOKEN_REFRESHED') S.session = session;
  });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
}
async function afterLogin() {
  await loadProfile();
  setRole(S.profile?.role || null);
  const want = sessionStorage.getItem('sd_want_role'); sessionStorage.removeItem('sd_want_role');
  if (want && S.profile && want !== S.profile.role) {
    const [have] = PORTALS[S.profile.role] || ['Client'], [asked] = PORTALS[want];
    const art = w => w === 'Owner' ? 'an' : 'a';
    sessionStorage.setItem('sd_auth_err', `This phone number is ${art(have)} ${have} account, not ${art(asked)} ${asked} account. Use the ${have} login.`);
    history.replaceState(null, '', '#/login/' + S.profile.role); await sb.auth.signOut(); return;
  }
  if (!S.profile || !S.profile.is_active) { toast('This account is turned off. Contact us on WhatsApp.', true); await sb.auth.signOut(); return; }
  if (S.profile.role === 'client') { await Promise.all([loadRestaurants(), loadMine(), loadMyOrders()]); subscribeClient(); }
  if ('Notification' in window && Notification.permission === 'default') setTimeout(() => Notification.requestPermission().catch(() => { }), 4000);
}
export { loadSettings, loadRestaurants, render };
boot();
