/* Driver board + owner dashboard. Loaded only for staff accounts. */
import { langSwitch, bindLang, normPhone, sb, S, $, $$, esc, money, fmtLbp, ago, clock, dateTime, initials, telLink, waLink, mapsLink, toast, errMsg, sheet, confirmSheet, ding, notify, pinMap, myLocation, badge, icon, go, loadSettings, loadRestaurants, installHelp, imgSrc, imgTag } from './app.js';

const C = window.APP_CONFIG;
const T = { orders: [], channel: null, booted: false, sound: localStorage.getItem('sd_sound') !== '0', menusOpen: {} };
const app = () => $('#app');
const isOwner = () => S.profile.role === 'owner';
const me = () => S.session.user.id;
const startOfDay = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const daysAgo = n => { const x = startOfDay(); x.setDate(x.getDate() - n); return x; };

async function boot() {
  if (T.booted) return; T.booted = true;
  await Promise.all([loadRestaurants(), loadLive()]);
  T.channel = sb.channel('staff-orders').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, ({ eventType, new: o, old }) => {
    if (eventType === 'DELETE') { T.orders = T.orders.filter(x => x.id !== old.id); return refresh(); }
    const i = T.orders.findIndex(x => x.id === o.id);
    const visible = isOwner() || o.status === 'new' || o.driver_id === me();
    if (!visible) { if (i >= 0) T.orders.splice(i, 1); }
    else i >= 0 ? T.orders[i] = o : T.orders.unshift(o);
    if (eventType === 'INSERT' && o.status === 'new') { if (T.sound) ding(); notify('New order 🛵', `${o.restaurant_name} · ${money(o.total)}`); toast(`New order from ${o.restaurant_name}`); T.fresh = o.id; }
    if (eventType === 'UPDATE' && old?.status === 'new' && o.status === 'taken' && o.driver_id !== me() && !isOwner()) toast(`${o.driver_name} took #${o.code}`);
    if (eventType === 'UPDATE' && o.status === 'cancelled' && old?.status !== 'cancelled' && o.driver_id === me()) { toast(`Order #${o.code} was cancelled`, true); if (T.sound) ding(); }
    refresh();
  }).subscribe();
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => { });
}
async function loadLive() {
  let q = sb.from('orders').select('*').order('created_at', { ascending: false }).limit(300);
  q = isOwner() ? q.or(`status.in.(new,taken),created_at.gte.${daysAgo(0).toISOString()}`) : q.or(`status.eq.new,driver_id.eq.${me()}`).gte('created_at', daysAgo(7).toISOString());
  const { data, error } = await q; if (error) toast(errMsg(error), true);
  T.orders = data || [];
}
let lastH = '';
function refresh() { if (/^#\/(d\/(new|mine|done)|x\/live|)$/.test(location.hash || '#/') || location.hash === '') render(lastH); }

export async function render(h) {
  lastH = h; await boot();
  if (isOwner()) return owner(h);
  return driver(h);
}

/* ============ shared job card ============ */
const isMobileLb = p => /^(3\d{6}|(70|71|76|78|79|81)\d{6})$/.test(normPhone(p));
/* a place can have several numbers in its phone field ("07 730 050 / 03 816 601") */
const phonesOf = r => String(r?.phone || '').split(/[\/,;|]| – | - /).map(x => x.trim()).filter(x => /\d{3}/.test(x));
const mobileOf = r => phonesOf(r).find(isMobileLb);
const callHref = p => normPhone(p).length <= 5 ? telLink(p) : telLink('+961' + normPhone(p));
const WA_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z"/></svg>';
/* clickable numbers: mobiles open WhatsApp, landlines (no WhatsApp) start a call */
const phoneChips = (r, text) => phonesOf(r).map(p => isMobileLb(p)
  ? `<a class="tel wa" data-nt target="_blank" rel="noopener" href="${waLink(normPhone(p), text)}">${WA_ICON}<bdi dir="ltr">${esc(p)}</bdi></a>`
  : `<a class="tel" data-nt href="${callHref(p)}">📞 <bdi dir="ltr">${esc(p)}</bdi></a>`).join('');
const restOf = o => (o.restaurant_id && S.restaurants.find(x => x.id === o.restaurant_id)) || S.restaurants.find(x => x.name === o.restaurant_name);
const thumb = r => r.cover_img?.startsWith('logo:') ? `<div class="ava logo" style="background:#${(r.cover_img.split('|')[0].match(/#([0-9a-f]{3,8})$/i) || [])[1] || 'fff'}">${imgTag(r.cover_img, 100)}</div>` : `<div class="ava" style="background:${esc(r.color)}22">${esc(r.emoji)}</div>`;
function orderText(o) {
  const lines = o.kind === 'custom' ? o.custom_text : o.items.map(i => `${i.qty}× ${i.name}${i.variant ? ` (${i.variant})` : ''}${i.note ? ` – ${i.note}` : ''}`).join('\n');
  return `Hi ${o.restaurant_name}, pickup order for ${S.settings.app_name || 'Saida Express'} (#${o.code}):\n${lines}${o.kind === 'menu' ? `\nTotal on our app: ${money(o.original_subtotal ?? o.subtotal)}` : ''}\nDriver: ${o.driver_name || S.profile.full_name}. Coming to pick it up now 🛵`;
}
function restContact(o) {
  const r = restOf(o), ps = phonesOf(r), wa = mobileOf(r);
  const btns = [];
  if (ps.length) btns.push(`<a class="btn line sm" href="${callHref(ps[0])}">📞 Call the restaurant</a>`);
  if (wa) btns.push(`<a class="btn line sm" target="_blank" rel="noopener" href="${waLink(normPhone(wa), orderText(o))}">💬 Send order</a>`);
  btns.push(`<button class="btn line sm" data-copy="${o.id}">📋 Copy order</button>`);
  return `<div class="acts" style="margin-top:10px">${btns.join('')}</div>`;
}
function jobCard(o) {
  const mine = o.driver_id === me(), own = isOwner();
  const a = o.address || {};
  const acts = [];
  if (o.status === 'new') acts.push(`<button class="btn brand sm grow" data-take="${o.id}">Take order</button>`);
  if (o.status === 'taken' && (mine || own)) acts.push(`<button class="btn ok sm grow" data-done="${o.id}">✓ Delivered</button>`, `<button class="btn line sm" data-rel="${o.id}">Release</button>`);
  if (own && (o.status === 'new' || o.status === 'taken')) acts.push(`<button class="btn line sm" data-cancel="${o.id}" style="color:var(--bad)">Cancel</button>`);
  const extra = [];
  if (o.status === 'taken' && (mine || own)) {
    if (o.needs_call) extra.push(`<button class="btn ok sm" data-conf="${o.id}">📞 Client confirmed</button>`);
    extra.push(`<button class="btn line sm" data-bill="${o.id}">🧾 ${o.kind === 'custom' ? 'Enter receipt' : 'Price changed'}</button>`);
  }
  if ((o.status === 'taken' && (mine || own)) || (own && o.status === 'new')) extra.push(`<button class="btn line sm" data-fake="${o.id}" style="color:var(--bad)">🚩 Fake / no answer</button>`);
  const showClient = o.status !== 'new' || own;
  return `<div class="job ${o.status} ${T.fresh === o.id ? 'pulse' : ''}">
    <div class="row between"><div><b style="font-size:16px">${esc(o.restaurant_name)}</b><div class="small muted">#${esc(o.code)} · ${ago(o.created_at)}${o.zone ? ` · Zone ${o.zone}` : ''}${o.distance_km ? ` · ${(+o.distance_km).toFixed(1)} km` : ''}</div>${phonesOf(restOf(o)).length ? `<div class="tels">${phoneChips(restOf(o))}</div>` : ''}</div>${badge(o.status)}</div>
    ${o.needs_call && (o.status === 'new' || o.status === 'taken') ? `<div class="small" style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#FFF4E5;color:#8A4B00;font-weight:700">🆕 New client · call to confirm before you buy anything</div>` : ''}
    ${o.scheduled_for && o.status === 'new' ? `<div class="small" style="margin-top:6px;color:var(--brand-ink);font-weight:700">🕒 Scheduled for ${dateTime(o.scheduled_for)}</div>` : ''}
    <div class="items">${o.kind === 'custom' ? `<b>🛍️ Buy:</b><div style="white-space:pre-wrap" data-nt>${esc(o.custom_text)}</div>` : o.items.map(i => `<div class="row between"><span>${i.qty}× ${esc(i.name)}${i.variant ? ` <span class="muted">(${esc(i.variant)})</span>` : ''}${i.note ? `<div class="tiny muted">“${esc(i.note)}”</div>` : ''}</span><span>${money(i.line)}</span></div>`).join('')}</div>
    <div class="row between small"><span>Food ${o.kind === 'custom' && !o.adjusted_at ? '<b>receipt</b>' : `<b>${money(o.subtotal)}</b>`} · Delivery <b>${money(o.delivery_fee)}</b>${+o.discount ? ` · −${money(o.discount)}` : ''}</span><span style="font-size:16px"><b>Collect ${money(o.total)}${o.kind === 'custom' && !o.adjusted_at ? ' + receipt' : ''}</b></span></div>
    <div class="tiny muted" style="text-align:right">${fmtLbp(o.total)}</div>
    ${o.adjusted_at ? `<div class="small" style="margin-top:4px;color:var(--brand-ink)">🧾 Bill changed at pickup${o.original_subtotal != null && o.kind === 'menu' ? `: food ${money(o.original_subtotal)} → ${money(o.subtotal)}` : ''}${o.adjust_note ? ` · ${esc(o.adjust_note)}` : ''}</div>` : ''}
    <div class="small" style="margin-top:8px">📍 <b>${showClient ? esc(o.client_name) + ' · ' : ''}</b>${esc(a.label || '')} · ${esc(a.details || '')}</div>
    ${o.note ? `<div class="small" style="margin-top:4px" data-nt>📝 ${esc(o.note)}</div>` : ''}
    ${o.driver_name && o.status !== 'new' ? `<div class="small muted" style="margin-top:4px">🛵 ${esc(o.driver_name)}${o.taken_at ? ' · took it ' + clock(o.taken_at) : ''}${o.delivered_at ? ' · delivered ' + clock(o.delivered_at) : ''}</div>` : ''}
    ${o.status === 'cancelled' && o.cancel_reason ? `<div class="small" style="color:var(--bad);margin-top:4px">${esc(o.cancel_reason)}</div>` : ''}
    ${o.rating ? `<div class="small" style="margin-top:4px">${'⭐'.repeat(o.rating)} ${esc(o.rating_note)}</div>` : ''}
    <div class="acts">
      <a class="btn line sm" target="_blank" rel="noopener" href="${mapsLink(o.restaurant_lat, o.restaurant_lng, o.restaurant_name + ' ' + (o.restaurant_area || ''))}">🏪 Pickup map</a>
      ${showClient ? `<a class="btn line sm" target="_blank" rel="noopener" href="${a.lat != null ? mapsLink(a.lat, a.lng) : mapsLink(null, null, a.details)}">🏠 Client map</a><a class="btn line sm" href="${telLink(o.client_phone)}">📞 Call</a><a class="btn line sm" target="_blank" rel="noopener" href="${waLink(o.client_phone, `Hi ${o.client_name}, it's your driver for order #${o.code}`)}">💬</a>` : ''}
    </div>
    ${o.status === 'taken' && (mine || own) ? restContact(o) : ''}
    ${extra.length ? `<div class="acts">${extra.join('')}</div>` : ''}
    ${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}</div>`;
}
function bindJobs(root, after) {
  const act = async (fn, args, ok) => { const { error } = await sb.rpc(fn, args); if (error) toast(errMsg(error), true); else { ok && toast(ok); await loadLive(); after ? after() : refresh(); } };
  $$('[data-take]', root).forEach(b => b.onclick = () => { b.disabled = true; act('take_order', { p_id: +b.dataset.take }, 'Order is yours. Go get it 🛵').then(() => { if (!isOwner()) go('#/d/mine'); }); });
  $$('[data-done]', root).forEach(b => b.onclick = async () => { if (await confirmSheet('Delivered?', 'Mark this order as delivered and paid.', 'Yes, delivered')) act('deliver_order', { p_id: +b.dataset.done }, 'Nice! Order delivered ✅'); });
  $$('[data-rel]', root).forEach(b => b.onclick = async () => { if (await confirmSheet('Release this order?', 'It goes back to the New list so another driver can take it.', 'Release')) act('release_order', { p_id: +b.dataset.rel }, 'Order released'); });
  $$('[data-copy]', root).forEach(b => b.onclick = async () => {
    const o = T.orders.find(x => x.id === +b.dataset.copy); if (!o) return;
    try { await navigator.clipboard.writeText(orderText(o)); toast('Order copied 📋 Paste it in any chat'); } catch (_) { sheet(`<h3 style="margin:0 0 8px">Order text</h3><textarea class="input" style="min-height:180px" readonly>${esc(orderText(o))}</textarea>`); }
  });
  $$('[data-conf]', root).forEach(b => b.onclick = () => act('confirm_client', { p_id: +b.dataset.conf }, 'Client confirmed ✅ Their next orders go through normally'));
  $$('[data-bill]', root).forEach(b => b.onclick = () => {
    const o = T.orders.find(x => x.id === +b.dataset.bill); if (!o) return;
    const custom = o.kind === 'custom';
    sheet(`<h3 style="margin:0 0 6px">${custom ? 'Receipt amount' : 'Price changed at the counter'}</h3>
      <p class="small muted" style="margin:0 0 12px">${custom ? 'Type what you paid at the shop. The client sees the new total right away.' : `App price for the food: <b>${money(o.original_subtotal ?? o.subtotal)}</b>. Type what the restaurant actually charged. The client sees the new total right away.`}</p>
      <div class="field"><label>Food total $</label><input class="input" id="bs" type="number" step="0.25" inputmode="decimal" value="${custom && !o.adjusted_at ? '' : o.subtotal}"></div>
      <input class="input" id="bn" style="margin-top:10px" placeholder="${custom ? 'e.g. 2 bags from Spinneys' : 'e.g. Burger is $8.5 now'}" value="${esc(o.adjust_note || '')}">
      <div class="small muted" id="bt" style="margin-top:10px"></div>
      <button class="btn brand block" style="margin-top:12px" id="by">Update bill</button>`, (el, close) => {
      const show = () => { const v = +$('#bs', el).value || 0; $('#bt', el).innerHTML = `New total to collect: <b>${money(Math.max(0, v + +o.delivery_fee + +o.service_fee - Math.min(+o.discount, v + +o.delivery_fee)))}</b>`; };
      $('#bs', el).oninput = show; show();
      $('#by', el).onclick = () => { const v = $('#bs', el).value; if (v === '' || +v < 0) return toast('Enter the amount', true); close(); act('adjust_bill', { p_id: o.id, p_subtotal: +v, p_note: $('#bn', el).value.trim() }, 'Bill updated 🧾'); };
    });
  });
  $$('[data-fake]', root).forEach(b => b.onclick = () => sheet(`<h3 style="margin:0 0 6px">Fake order / no answer?</h3><p class="small muted" style="margin:0 0 12px">The order is cancelled and the client gets a strike. After ${S.settings.auto_block_strikes ?? 2} strikes their account is put on hold automatically.</p>
      <div class="chips" style="margin:0 0 10px;padding:0">${['Phone off / no answer', 'Wrong or fake address', 'Client refused the order'].map(t => `<button class="chip" data-fr="${t}">${t}</button>`).join('')}</div>
      <input class="input" id="fr" placeholder="Reason (the client sees it)"><button class="btn bad block" style="margin-top:12px" id="fy">Cancel & add a strike</button>`, (el, close) => {
    $$('[data-fr]', el).forEach(c => c.onclick = () => { $('#fr', el).value = c.dataset.fr; $$('[data-fr]', el).forEach(x => x.classList.toggle('on', x === c)); });
    $('#fy', el).onclick = () => { close(); act('report_fake', { p_id: +b.dataset.fake, p_reason: $('#fr', el).value.trim() }, 'Reported. Order cancelled'); };
  }));
  $$('[data-cancel]', root).forEach(b => b.onclick = () => sheet(`<h3 style="margin:0 0 8px">Cancel order</h3><input class="input" id="cr" placeholder="Reason (the client sees it)"><button class="btn bad block" style="margin-top:12px" id="cy">Cancel order</button>`, (el, close) => {
    $('#cy', el).onclick = () => { close(); act('cancel_order', { p_id: +b.dataset.cancel, p_reason: $('#cr', el).value || 'Cancelled by us' }, 'Order cancelled'); };
  }));
}

/* ============ DRIVER ============ */
function dnav(active) {
  const n = T.orders.filter(o => o.status === 'new').length, m = T.orders.filter(o => o.status === 'taken' && o.driver_id === me()).length;
  const b = (k, ic, label, pill) => `<button class="${active === k ? 'on' : ''}" onclick="location.hash='#/d/${k}'">${ic}${label}${pill ? `<span class="pill">${pill}</span>` : ''}</button>`;
  return `<nav class="nav">${b('new', icon.bag, 'New', n)}${b('mine', icon.bike, 'My orders', m)}${b('places', icon.menu, 'Places')}${b('done', icon.chart, 'Earnings')}${b('me', icon.user, 'Me')}</nav>`;
}
let placeQ = '';
function driverPlaces() {
  app().innerHTML = `<div class="top"><h1 class="h1">Restaurant numbers</h1><div class="small muted">Tap a green number to open WhatsApp</div></div><div class="page">
    <input class="input" id="pq" placeholder="Search a restaurant" value="${esc(placeQ)}" style="margin-bottom:12px"><div class="lst" id="pl"></div></div>${dnav('places')}`;
  const paint = () => { const q = placeQ.trim().toLowerCase(); const l = S.restaurants.filter(r => r.is_active && (!q || r.name.toLowerCase().includes(q))).sort((a, b) => !phonesOf(a).length - !phonesOf(b).length || a.name.localeCompare(b.name));
    $('#pl').innerHTML = l.map(r => `<div>${thumb(r)}<div class="grow"><b data-nt>${esc(r.name)}</b>${r.area ? `<div class="small muted" data-nt>${esc(r.area)}</div>` : ''}<div class="tels">${phoneChips(r) || '<span class="small muted">No number yet</span>'}</div></div><a class="tel" target="_blank" rel="noopener" aria-label="Map" href="${mapsLink(r.pin_approx ? null : r.lat, r.lng, r.name + ' ' + (r.area || ''))}">📍</a></div>`).join('') || '<div class="muted small">Nothing found</div>'; };
  paint(); $('#pq').oninput = e => { placeQ = e.target.value; paint(); };
}
function driver(h) {
  const tab = (h.match(/^#\/d\/(\w+)/) || [])[1] || 'new';
  if (tab === 'me') return driverMe();
  if (tab === 'done') return driverDone();
  if (tab === 'places') return driverPlaces();
  const list = tab === 'new' ? T.orders.filter(o => o.status === 'new').sort((a, b) => new Date(a.created_at) - new Date(b.created_at)) : T.orders.filter(o => o.status === 'taken' && o.driver_id === me());
  app().innerHTML = `<div class="top"><div class="row between"><div><div class="hello">Hi <span data-nt>${esc(S.profile.full_name.split(' ')[0])}</span> 👋</div><h1 class="h1">${tab === 'new' ? 'New orders' : 'My orders'}</h1></div><button class="chip ${T.sound ? 'on' : ''}" id="snd">${T.sound ? '🔔 Sound on' : '🔕 Sound off'}</button></div></div>
    <div class="page" id="jobs">${list.length ? list.map(jobCard).join('') : `<div class="empty"><div class="e">${tab === 'new' ? '😴' : '🛵'}</div><b>${tab === 'new' ? 'No new orders right now' : 'You have no active orders'}</b><p>${tab === 'new' ? 'Keep the app open. New orders ring and appear here instantly.' : 'Take an order from the New tab.'}</p></div>`}</div>${dnav(tab)}`;
  bindJobs(app());
  $('#snd').onclick = () => { T.sound = !T.sound; localStorage.setItem('sd_sound', T.sound ? '1' : '0'); if (T.sound) ding(); driver(h); };
}
async function driverDone() {
  app().innerHTML = `<div class="top"><h1 class="h1">Earnings</h1></div><div class="page" id="dd"><div class="spin"></div></div>${dnav('done')}`;
  const { data } = await sb.from('orders').select('*').eq('driver_id', me()).eq('status', 'delivered').gte('delivered_at', daysAgo(30).toISOString()).order('delivered_at', { ascending: false });
  const all = data || [], today = all.filter(o => new Date(o.delivered_at) >= startOfDay()), week = all.filter(o => new Date(o.delivered_at) >= daysAgo(6));
  const sum = (a, k) => a.reduce((s, o) => s + +o[k], 0);
  let due = null; try { const os = await unsettled(me()); due = { n: os.length, owes: os.reduce((s, o) => s + owesOf(o), 0), cut: os.reduce((s, o) => s + cutOf(o), 0) }; } catch (_) { }
  const { data: hs } = due ? await sb.from('settlements').select('*').eq('driver_id', me()).order('created_at', { ascending: false }).limit(5) : { data: [] };
  $('#dd').innerHTML = `${due ? `<div class="card" style="background:var(--brand);color:#fff;margin-bottom:14px"><div class="small" style="opacity:.7">💵 Cash to hand to the owner</div><div style="font-size:30px;font-weight:800">${money(Math.max(0, due.owes))}</div>
      <div class="small" style="opacity:.8">${due.n ? `${due.n} order${due.n === 1 ? '' : 's'} since your last handover${due.cut ? ` · your share ${money(due.cut)} already taken out` : ''}` : 'All settled 🎉'}${due.owes < 0 ? ` · the owner owes you ${money(-due.owes)}` : ''}</div>
      ${hs?.length ? `<div class="small" style="opacity:.7;margin-top:8px">Last handover: ${money(hs[0].amount)} on ${dateTime(hs[0].created_at)}</div>` : ''}</div>` : ''}<div class="stats">
      <div class="stat hl"><span>Delivered today</span><b>${today.length}</b></div><div class="stat hl"><span>Delivery fees today</span><b>${money(sum(today, 'delivery_fee'))}</b></div>
      <div class="stat"><span>Cash collected today</span><b>${money(sum(today, 'total'))}</b></div><div class="stat"><span>Last 7 days fees</span><b>${money(sum(week, 'delivery_fee'))}</b></div></div>
    <div class="h2">Delivered (last 30 days)</div>
    <div class="card">${all.length ? `<table class="t"><tr><th>When</th><th>From</th><th class="r">Fee</th><th class="r">Collected</th></tr>${all.map(o => `<tr><td>${dateTime(o.delivered_at)}</td><td>${esc(o.restaurant_name)}</td><td class="r">${money(o.delivery_fee)}</td><td class="r">${money(o.total)}</td></tr>`).join('')}</table>` : '<div class="muted small">Nothing delivered yet.</div>'}</div>`;
}
function driverMe() {
  app().innerHTML = `<div class="top"><h1 class="h1">Me</h1></div><div class="page stack">
    <div class="card row"><div class="ava" style="width:56px;height:56px">${initials(S.profile.full_name)}</div><div><b>${esc(S.profile.full_name)}</b><div class="small muted">${esc(S.profile.phone)} · Driver</div></div></div>
    <div class="lst"><button id="nt"><div class="ava">🔔</div><div class="grow"><b>Turn on notifications</b><div class="small muted">Get alerted when the app is in the background</div></div></button>
      <button id="inst"><div class="ava">📲</div><div class="grow"><b>Install the app</b><div class="small muted">Add to home screen</div></div></button>
      <a href="${waLink(S.settings.owner_whatsapp, 'Hi, driver here')}" target="_blank" rel="noopener"><div class="ava">💬</div><b>Message the owner</b></a>
      <div><div class="ava">🌐</div><b class="grow">Language</b>${langSwitch()}</div>
      <button id="out"><div class="ava">↩</div><b style="color:var(--bad)">Log out</b></button></div></div>${dnav('me')}`;
  $('#nt').onclick = async () => { if (!('Notification' in window)) return toast('This phone does not support web notifications. Keep the app open.', true); const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Notifications on ✅' : 'Notifications blocked. Allow them in the browser settings.', p !== 'granted'); ding(); };
  $('#inst').onclick = installHelp; bindLang(app());
  $('#out').onclick = () => sb.auth.signOut();
}

/* ============ OWNER ============ */
function onav(active) {
  const n = T.orders.filter(o => o.status === 'new').length;
  const b = (k, ic, label, pill) => `<button class="${active === k ? 'on' : ''}" onclick="location.hash='#/x/${k}'">${ic}${label}${pill ? `<span class="pill">${pill}</span>` : ''}</button>`;
  return `<nav class="nav">${b('live', icon.bike, 'Live', n)}${b('history', icon.list, 'History')}${b('money', icon.chart, 'Money')}${b('menus', icon.menu, 'Menus')}${b('more', icon.gear, 'More')}</nav>`;
}
function owner(h) {
  const m = h.match(/^#\/x\/(\w+)(?:\/(\d+))?/) || [];
  const tab = m[1] || 'live', id = m[2];
  window.scrollTo(0, 0);
  ({ live: ownerLive, history: ownerHistory, money: ownerMoney, menus: id ? () => menuEditor(+id) : ownerMenus, more: ownerMore, team: ownerTeam, clients: ownerClients, promos: ownerPromos, settings: ownerSettings }[tab] || ownerLive)();
}
const header = (title, sub, back) => `<div class="top"><div class="row">${back ? `<button class="back" onclick="location.hash='${back}'">${icon.back}</button>` : ''}<div class="grow"><h1 class="h1">${title}</h1>${sub ? `<div class="small muted">${sub}</div>` : ''}</div></div></div>`;

let liveFilter = 'active';
function ownerLive() {
  const today = T.orders.filter(o => new Date(o.created_at) >= startOfDay());
  const done = today.filter(o => o.status === 'delivered');
  const nNew = T.orders.filter(o => o.status === 'new').length, nTaken = T.orders.filter(o => o.status === 'taken').length;
  const list = T.orders.filter(o => liveFilter === 'active' ? (o.status === 'new' || o.status === 'taken') : liveFilter === 'all' ? new Date(o.created_at) >= startOfDay() : o.status === liveFilter);
  app().innerHTML = `${header('Live orders', new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))}
    <div class="page">
      <div class="stats"><div class="stat hl"><span>Waiting for a driver</span><b>${nNew}</b></div><div class="stat hl"><span>On the way</span><b>${nTaken}</b></div>
        <div class="stat"><span>Delivered today</span><b>${done.length}</b></div><div class="stat"><span>Delivery fees today</span><b>${money(done.reduce((s, o) => s + +o.delivery_fee, 0))}</b></div></div>
      <div class="row between" style="margin:16px 0 10px"><div class="otabs">${[['active', 'Active'], ['new', 'New'], ['taken', 'On the way'], ['all', 'All today']].map(([k, l]) => `<button class="${liveFilter === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
        <button class="chip ${T.sound ? 'on' : ''}" id="snd">${T.sound ? '🔔' : '🔕'}</button></div>
      ${S.settings.accepting_orders ? '' : '<div class="err" style="margin-bottom:12px">Ordering is OFF. Clients can browse but not order. Turn it on in More → Settings.</div>'}
      <div id="jobs">${list.length ? list.map(jobCard).join('') : '<div class="empty"><div class="e">📭</div>No orders here.</div>'}</div></div>${onav('live')}`;
  $$('[data-f]').forEach(b => b.onclick = () => { liveFilter = b.dataset.f; ownerLive(); });
  $('#snd').onclick = () => { T.sound = !T.sound; localStorage.setItem('sd_sound', T.sound ? '1' : '0'); if (T.sound) ding(); ownerLive(); };
  bindJobs(app());
}

/* ---- history ---- */
const H = { from: daysAgo(6), to: null, status: 'all', driver: 'all', q: '' };
async function ownerHistory() {
  const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const team = await getTeam();
  app().innerHTML = `${header('Order history')}<div class="page stack">
    <div class="card stack" style="gap:10px"><div class="grid2"><div class="field"><label>From</label><input class="input" type="date" id="hf" value="${iso(H.from)}"></div><div class="field"><label>To</label><input class="input" type="date" id="ht" value="${H.to ? iso(H.to) : iso(new Date())}"></div></div>
      <div class="grid2"><select class="input" id="hs">${['all', 'new', 'taken', 'delivered', 'cancelled'].map(s => `<option ${H.status === s ? 'selected' : ''} value="${s}">${s === 'all' ? 'All statuses' : s[0].toUpperCase() + s.slice(1)}</option>`).join('')}</select>
      <select class="input" id="hd"><option value="all">All drivers</option>${team.map(t => `<option value="${t.id}" ${H.driver === t.id ? 'selected' : ''}>${esc(t.full_name)}</option>`).join('')}</select></div>
      <input class="input" id="hq" placeholder="Search client, phone, restaurant, code" value="${esc(H.q)}"></div>
    <div id="hl"><div class="spin"></div></div></div>${onav('history')}`;
  const load = async () => {
    H.from = new Date($('#hf').value + 'T00:00'); H.to = new Date($('#ht').value + 'T23:59:59'); H.status = $('#hs').value; H.driver = $('#hd').value; H.q = $('#hq').value.trim().toLowerCase();
    let q = sb.from('orders').select('*').gte('created_at', H.from.toISOString()).lte('created_at', H.to.toISOString()).order('created_at', { ascending: false }).limit(1000);
    if (H.status !== 'all') q = q.eq('status', H.status); if (H.driver !== 'all') q = q.eq('driver_id', H.driver);
    const { data, error } = await q; if (error) return toast(errMsg(error), true);
    const rows = (data || []).filter(o => !H.q || [o.client_name, o.client_phone, o.restaurant_name, o.code, o.driver_name].join(' ').toLowerCase().includes(H.q));
    $('#hl').innerHTML = `<div class="row between" style="margin-bottom:10px"><b>${rows.length} orders · ${money(rows.filter(o => o.status === 'delivered').reduce((s, o) => s + +o.total, 0))} delivered</b><button class="btn line sm" id="csv">⬇ CSV</button></div>` + (rows.length ? rows.map(jobCard).join('') : '<div class="empty">No orders in this range.</div>');
    bindJobs($('#hl'), load);
    $('#csv').onclick = () => {
      const cols = ['code', 'created_at', 'status', 'kind', 'restaurant_name', 'client_name', 'client_phone', 'driver_name', 'subtotal', 'delivery_fee', 'service_fee', 'discount', 'total', 'zone', 'distance_km', 'taken_at', 'delivered_at', 'rating'];
      const csv = [cols.join(','), ...rows.map(o => cols.map(c => `"${String(o[c] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n') + '\n';
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `orders-${$('#hf').value}-to-${$('#ht').value}.csv`; a.click();
    };
  };
  ['#hf', '#ht', '#hs', '#hd'].forEach(s => $(s).onchange = load); let t; $('#hq').oninput = () => { clearTimeout(t); t = setTimeout(load, 250); };
  load();
}

/* ---- cash with drivers ---- */
const cutOf = o => Math.round(+o.delivery_fee * (+S.settings.driver_cut_percent || 0)) / 100;
const owesOf = o => +o.total - +o.subtotal - cutOf(o);
async function unsettled(driverId) {
  let q = sb.from('orders').select('id,driver_id,driver_name,total,subtotal,delivery_fee,delivered_at,restaurant_name,code,kind').eq('status', 'delivered').is('settlement_id', null).order('delivered_at').limit(5000);
  if (driverId) q = q.eq('driver_id', driverId);
  const { data, error } = await q; if (error) throw error; return data || [];
}
async function cashCard() {
  const box = $('#cash'); if (!box) return;
  let os, hist;
  try { [os, { data: hist }] = await Promise.all([unsettled(), sb.from('settlements').select('*').order('created_at', { ascending: false }).limit(15)]); }
  catch (e) { box.innerHTML = `<div class="card small muted">Cash tracking is not switched on in the database yet (run supabase/04_cash_settlement.sql).</div>`; return; }
  const g = {}; os.forEach(o => { const k = g[o.driver_id] ||= { id: o.driver_id, name: o.driver_name || 'Driver', n: 0, coll: 0, paid: 0, cut: 0, owes: 0, since: o.delivered_at }; k.n++; k.coll += +o.total; k.paid += +o.subtotal; k.cut += cutOf(o); k.owes += owesOf(o); });
  const rows = Object.values(g).sort((a, b) => b.owes - a.owes), tot = rows.reduce((s, r) => s + r.owes, 0);
  box.innerHTML = `<div class="h2" style="margin-top:0">💵 Cash with drivers</div>
    <div class="card">${rows.length ? `<div class="line" style="margin-bottom:6px"><span class="muted small">Not handed over yet</span><b>${money(tot)}</b></div>` + rows.map(r => `<div class="row between" style="padding:10px 0;border-top:1px solid var(--line);gap:10px">
        <div class="grow"><b>${esc(r.name)}</b><div class="small muted">${r.n} order${r.n === 1 ? '' : 's'} since ${dateTime(r.since)} · collected ${money(r.coll)} · paid restaurants ${money(r.paid)}${r.cut ? ` · driver's cut ${money(r.cut)}` : ''}</div></div>
        <div style="text-align:right"><div style="font-size:17px;font-weight:800;color:${r.owes < 0 ? 'var(--bad)' : 'var(--ink)'}">${r.owes < 0 ? 'You owe ' + money(-r.owes) : 'Owes ' + money(r.owes)}</div><button class="btn brand sm" style="margin-top:6px" data-settle="${r.id}">Settle</button></div></div>`).join('') : '<div class="small muted">All settled 🎉 No cash waiting with any driver.</div>'}</div>
    ${hist?.length ? `<div class="h2">Past handovers</div><div class="card">${hist.map(h => `<div class="line small"><span><b>${esc(h.driver_name)}</b> · ${h.orders_count} orders · ${dateTime(h.created_at)}${h.note ? ` · ${esc(h.note)}` : ''}</span><b>${money(h.amount)}</b></div>`).join('')}</div>` : ''}`;
  $$('[data-settle]', box).forEach(b => b.onclick = () => {
    const r = rows.find(x => x.id === b.dataset.settle);
    sheet(`<h3 style="margin:0 0 6px">Settle with ${esc(r.name)}</h3>
      <div class="card" style="box-shadow:none;border:1px solid var(--line)"><div class="line small"><span>${r.n} delivered order${r.n === 1 ? '' : 's'}: cash collected</span><span>${money(r.coll)}</span></div><div class="line small"><span>Paid to restaurants</span><span>−${money(r.paid)}</span></div>${r.cut ? `<div class="line small"><span>Driver's cut (${S.settings.driver_cut_percent}% of fees)</span><span>−${money(r.cut)}</span></div>` : ''}<div class="line total"><span>${r.owes < 0 ? 'You pay the driver' : 'Driver hands you'}</span><span>${money(Math.abs(r.owes))}</span></div></div>
      <input class="input" id="sn" placeholder="Note (optional), e.g. paid in L.L." style="margin-top:12px"><button class="btn brand block" style="margin-top:12px" id="sy">Mark as settled</button>`, (el, close) => {
      $('#sy', el).onclick = async () => { $('#sy', el).disabled = true; const { error } = await sb.rpc('settle_driver', { p_driver: r.id, p_note: $('#sn', el).value.trim() }); if (error) { $('#sy', el).disabled = false; return toast(errMsg(error), true); } close(); toast(`Settled with ${r.name} ✅`); cashCard(); };
    });
  });
}

/* ---- money ---- */
let moneyRange = 7;
async function ownerMoney() {
  app().innerHTML = `${header('Money', 'Delivered orders only')}<div class="page"><div class="otabs" style="margin-bottom:14px">${[[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days']].map(([k, l]) => `<button class="${moneyRange === k ? 'on' : ''}" data-r="${k}">${l}</button>`).join('')}</div><div id="cash" style="margin-bottom:18px"><div class="spin"></div></div><div id="mm"><div class="spin"></div></div></div>${onav('money')}`;
  cashCard();
  $$('[data-r]').forEach(b => b.onclick = () => { moneyRange = +b.dataset.r; ownerMoney(); });
  const from = daysAgo(moneyRange - 1);
  const { data } = await sb.from('orders').select('*').gte('created_at', from.toISOString()).order('created_at').limit(5000);
  const all = data || [], d = all.filter(o => o.status === 'delivered'), cancelled = all.filter(o => o.status === 'cancelled').length;
  const sum = (a, k) => a.reduce((s, o) => s + +o[k], 0);
  const food = sum(d, 'subtotal'), fees = sum(d, 'delivery_fee'), svc = sum(d, 'service_fee'), disc = sum(d, 'discount'), total = sum(d, 'total');
  const days = [...Array(moneyRange)].map((_, i) => { const s = daysAgo(moneyRange - 1 - i), e = new Date(+s + 864e5); const dd = d.filter(o => new Date(o.delivered_at || o.created_at) >= s && new Date(o.delivered_at || o.created_at) < e); return { s, n: dd.length, fee: sum(dd, 'delivery_fee') }; });
  const maxN = Math.max(1, ...days.map(x => x.n));
  const by = (key, label) => { const m = {}; d.forEach(o => { const k = o[key] || '—'; m[k] ||= { name: o[label] || '—', n: 0, food: 0, fee: 0, total: 0 }; m[k].n++; m[k].food += +o.subtotal; m[k].fee += +o.delivery_fee; m[k].total += +o.total; }); return Object.values(m).sort((a, b) => b.n - a.n); };
  const rated = d.filter(o => o.rating);
  $('#mm').innerHTML = `<div class="stats">
      <div class="stat hl"><span>Delivered orders</span><b>${d.length}</b></div><div class="stat hl"><span>Delivery fees earned</span><b>${money(fees + svc)}</b></div>
      <div class="stat"><span>Food (paid to restaurants)</span><b>${money(food)}</b></div><div class="stat"><span>Cash collected</span><b>${money(total)}</b></div>
      <div class="stat"><span>Average order</span><b>${money(d.length ? total / d.length : 0)}</b></div><div class="stat"><span>Discounts given</span><b>${money(disc)}</b></div>
      <div class="stat"><span>Cancelled</span><b>${cancelled}</b></div><div class="stat"><span>Avg rating</span><b>${rated.length ? (rated.reduce((s, o) => s + o.rating, 0) / rated.length).toFixed(1) + ' ⭐' : '—'}</b></div></div>
    ${moneyRange > 1 ? `<div class="h2">Orders per day</div><div class="card"><div class="bars">${days.map((x, i) => `<div class="${i === days.length - 1 ? 'on' : ''}" style="height:${x.n / maxN * 100}%" title="${x.s.toDateString()}: ${x.n} orders, ${money(x.fee)}"></div>`).join('')}</div>
      <div class="bars-l">${days.map((x, i) => `<span>${moneyRange <= 7 || i % Math.ceil(moneyRange / 7) === 0 ? x.s.getDate() : ''}</span>`).join('')}</div></div>` : ''}
    <div class="h2">By driver</div><div class="card">${by('driver_id', 'driver_name').map(r => `<div class="line"><span><b>${esc(r.name)}</b> · ${r.n} orders</span><span>fees ${money(r.fee)} · cash ${money(r.total)}</span></div>`).join('') || '<div class="muted small">No deliveries yet</div>'}</div>
    <div class="h2">By restaurant</div><div class="card">${by('restaurant_name', 'restaurant_name').map(r => `<div class="line"><span><b>${esc(r.name)}</b> · ${r.n}</span><span>food ${money(r.food)}</span></div>`).join('') || '<div class="muted small">No deliveries yet</div>'}</div>
    <div class="h2">By zone</div><div class="card">${by('zone', 'zone').map(r => `<div class="line"><span><b>Zone ${esc(r.name)}</b> · ${r.n}</span><span>fees ${money(r.fee)}</span></div>`).join('') || '<div class="muted small">No deliveries yet</div>'}</div>`;
}

/* ---- more ---- */
function ownerMore() {
  app().innerHTML = `${header('More')}<div class="page stack">
    <div class="card row"><div class="ava">${initials(S.profile.full_name)}</div><div><b>${esc(S.profile.full_name)}</b><div class="small muted">Owner · ${esc(S.profile.phone)}</div></div></div>
    <div class="lst">
      <a href="#/x/team"><div class="ava">🛵</div><div class="grow"><b>Drivers</b><div class="small muted">Add drivers, turn accounts off, reset passwords</div></div></a>
      <a href="#/x/clients"><div class="ava">👥</div><div class="grow"><b>Clients</b><div class="small muted">Who orders, how often, how much</div></div></a>
      <a href="#/x/promos"><div class="ava">🏷️</div><div class="grow"><b>Promo codes</b><div class="small muted">Discounts and free delivery</div></div></a>
      <a href="#/x/settings"><div class="ava">⚙️</div><div class="grow"><b>Settings & delivery zones</b><div class="small muted">Zone prices, app name, open/closed</div></div></a>
      <button id="inst"><div class="ava">📲</div><b>Install the app</b></button>
      <button id="out"><div class="ava">↩</div><b style="color:var(--bad)">Log out</b></button></div></div>${onav('more')}`;
  $('#inst').onclick = installHelp; $('#out').onclick = () => sb.auth.signOut();
}

/* ---- team ---- */
async function getTeam() { const { data } = await sb.from('profiles').select('*').in('role', ['driver', 'owner']).order('created_at'); return data || []; }
async function callAccount(body) {
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(C.SUPABASE_URL + '/functions/v1/account', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Failed'); return j;
}
async function ownerTeam() {
  app().innerHTML = `${header('Drivers', '', '#/x/more')}<div class="page" id="tm"><div class="spin"></div></div>${onav('more')}`;
  const [team, { data: od }] = await Promise.all([getTeam(), sb.from('orders').select('driver_id,delivery_fee,delivered_at').eq('status', 'delivered').gte('delivered_at', daysAgo(0).toISOString())]);
  $('#tm').innerHTML = `<button class="btn brand block" id="add">+ Add a driver</button><div class="lst" style="margin-top:14px">${team.map(t => { const n = (od || []).filter(o => o.driver_id === t.id).length;
    return `<div><div class="ava">${initials(t.full_name)}</div><div class="grow"><b>${esc(t.full_name)}</b> ${t.role === 'owner' ? '<span class="badge b-taken">Owner</span>' : ''}${!t.is_active ? ' <span class="badge b-cancelled">Off</span>' : ''}<div class="small muted">${esc(t.phone)} · ${n} delivered today</div></div>
      ${t.id !== S.profile.id ? `<button class="btn line sm" data-pw="${t.id}">Password</button><button class="toggle ${t.is_active ? 'on' : ''}" data-act="${t.id}"></button>` : ''}</div>`; }).join('')}</div>
    <p class="small muted">Drivers log in with their phone number and the password you set. Turning a driver off blocks the app for them right away.</p>`;
  $('#add').onclick = () => sheet(`<h3 style="margin:0 0 12px">New driver</h3><div class="stack"><input class="input" id="dn" placeholder="Full name"><div class="phone-in"><span>+961</span><input id="dp" inputmode="tel" placeholder="71 123 456"></div><input class="input" id="dw" placeholder="Password (min 6)" value="${Math.random().toString(36).slice(2, 8)}"><button class="btn brand block" id="ds">Create driver</button></div>`, (el, close) => {
    $('#ds', el).onclick = async () => { try { await callAccount({ action: 'create_staff', role: 'driver', name: $('#dn', el).value, phone: $('#dp', el).value, password: $('#dw', el).value }); close(); toast('Driver added ✅'); sheet(`<h3>Send these to the driver</h3><p>Driver login: <b>${esc(location.origin + location.pathname + '#/login/driver')}</b><br>Phone: <b>${esc($('#dp', el).value)}</b><br>Password: <b>${esc($('#dw', el).value)}</b></p><a class="btn ok block" target="_blank" rel="noopener" href="${waLink($('#dp', el).value, `Your ${S.settings.app_name} driver account:\nLink: ${location.origin + location.pathname}#/login/driver\nPhone: ${$('#dp', el).value}\nPassword: ${$('#dw', el).value}`)}">Send on WhatsApp</a>`); ownerTeam(); } catch (e) { toast(e.message, true); } };
  });
  $$('[data-act]').forEach(b => b.onclick = async () => { const on = b.classList.contains('on'); const { error } = await sb.from('profiles').update({ is_active: !on }).eq('id', b.dataset.act); if (error) return toast(errMsg(error), true); b.classList.toggle('on'); toast(on ? 'Driver turned off' : 'Driver turned on'); });
  $$('[data-pw]').forEach(b => b.onclick = () => sheet(`<h3 style="margin:0 0 12px">New password</h3><input class="input" id="np" value="${Math.random().toString(36).slice(2, 8)}"><button class="btn brand block" style="margin-top:12px" id="ns">Save password</button>`, (el, close) => {
    $('#ns', el).onclick = async () => { try { await callAccount({ action: 'reset_password', user_id: b.dataset.pw, password: $('#np', el).value }); close(); toast('Password changed'); } catch (e) { toast(e.message, true); } };
  }));
}

/* ---- clients ---- */
async function ownerClients() {
  app().innerHTML = `${header('Clients', '', '#/x/more')}<div class="page" id="cl"><div class="spin"></div></div>${onav('more')}`;
  const [{ data: ps }, { data: os }] = await Promise.all([sb.from('profiles').select('*').eq('role', 'client').order('created_at', { ascending: false }).limit(2000), sb.from('orders').select('client_id,total,status,created_at').limit(10000)]);
  const st = {}; (os || []).forEach(o => { const s = st[o.client_id] ||= { n: 0, spent: 0, last: null }; if (o.status === 'delivered') { s.n++; s.spent += +o.total; } if (!s.last || o.created_at > s.last) s.last = o.created_at; });
  const rows = (ps || []).map(p => ({ ...p, ...(st[p.id] || { n: 0, spent: 0, last: null }) })).sort((a, b) => b.spent - a.spent);
  $('#cl').innerHTML = `<div class="stats" style="margin-bottom:14px"><div class="stat hl"><span>Clients</span><b>${rows.length}</b></div><div class="stat hl"><span>Ordered at least once</span><b>${rows.filter(r => r.n).length}</b></div></div>
    <div class="chips" style="margin:0 0 10px;padding:0"><button class="chip" data-cf="#strikes">🚩 With strikes (${rows.filter(r => r.strikes > 0).length})</button><button class="chip" data-cf="#blocked">⛔ On hold (${rows.filter(r => r.is_blocked).length})</button></div>
    <input class="input" id="cq" placeholder="Search name or phone" style="margin-bottom:12px"><div class="lst" id="clist"></div>`;
  const paint = q => { $('#clist').innerHTML = rows.filter(r => q === '#blocked' ? r.is_blocked : q === '#strikes' ? r.strikes > 0 : !q || (r.full_name + r.phone).toLowerCase().includes(q)).slice(0, 300).map(r => `<div><div class="ava" style="${r.is_blocked ? 'background:#FDE2E2' : ''}">${r.is_blocked ? '⛔' : initials(r.full_name)}</div><div class="grow"><b>${esc(r.full_name)}</b>${r.verified ? ' <span class="tiny" style="color:var(--ok)">✓ confirmed</span>' : ''}<div class="small muted">${esc(r.phone)} · ${r.n} orders · ${money(r.spent)} · ⭐${r.points}${r.last ? ' · last ' + ago(r.last) : ''}</div>${r.strikes || r.is_blocked ? `<div class="small" style="color:var(--bad)">${[r.strikes ? `🚩 ${r.strikes} strike${r.strikes > 1 ? 's' : ''}` : '', r.is_blocked ? `on hold${r.block_reason ? ': ' + esc(r.block_reason) : ''}` : ''].filter(Boolean).join(' · ')}</div>` : ''}<div class="row" style="gap:6px;margin-top:8px"><a class="btn line sm" href="${telLink(r.phone)}">📞 Call</a><a class="btn line sm" target="_blank" rel="noopener" href="${waLink(r.phone)}">💬</a><button class="btn line sm" data-blk="${r.id}" style="${r.is_blocked ? 'color:var(--ok)' : 'color:var(--bad)'}">${r.is_blocked ? '✅ Unblock' : '⛔ Block'}</button></div></div></div>`).join('') || '<div class="muted small">No clients here</div>';
    $$('[data-blk]').forEach(b => b.onclick = async () => {
      const r = rows.find(x => x.id === b.dataset.blk), blocking = !r.is_blocked;
      if (!await confirmSheet(blocking ? `Block ${r.full_name}?` : `Unblock ${r.full_name}?`, blocking ? 'They can still open the app but cannot place orders.' : 'Their strikes are reset and they can order again.', blocking ? 'Block' : 'Unblock', blocking)) return;
      const { error } = await sb.rpc('set_client_block', { p_user: r.id, p_blocked: blocking, p_reason: blocking ? 'Blocked by the owner' : '' }); if (error) return toast(errMsg(error), true);
      r.is_blocked = blocking; r.block_reason = blocking ? 'Blocked by the owner' : ''; if (!blocking) r.strikes = 0; toast(blocking ? 'Client blocked' : 'Client unblocked'); paint(cur);
    });
  };
  let cur = '';
  paint(''); $('#cq').oninput = e => { cur = e.target.value.toLowerCase(); paint(cur); };
  $$('[data-cf]').forEach(c => c.onclick = () => { const on = c.classList.contains('on'); $$('[data-cf]').forEach(x => x.classList.remove('on')); if (!on) c.classList.add('on'); cur = on ? '' : c.dataset.cf; $('#cq').value = ''; paint(cur); });
}

/* ---- promos ---- */
async function ownerPromos() {
  app().innerHTML = `${header('Promo codes', '', '#/x/more')}<div class="page" id="pr"><div class="spin"></div></div>${onav('more')}`;
  const { data } = await sb.from('promo_codes').select('*').order('created_at', { ascending: false });
  $('#pr').innerHTML = `<div class="card stack"><b>New code</b><div class="grid2"><input class="input" id="pc" placeholder="CODE" style="text-transform:uppercase"><select class="input" id="pk"><option value="percent">% off food</option><option value="fixed">$ off food</option><option value="free_delivery">Free delivery</option></select></div>
      <div class="grid2"><input class="input" id="pv" type="number" step="0.5" placeholder="Value (10 = 10% or $10)"><input class="input" id="pm" type="number" step="0.5" placeholder="Min order $ (optional)"></div><input class="input" id="pu" type="number" placeholder="Max uses (empty = unlimited)"><button class="btn brand block" id="ps">Create code</button></div>
    <div class="lst" style="margin-top:14px">${(data || []).map(p => `<div><div class="ava">🏷️</div><div class="grow"><b>${esc(p.code)}</b><div class="small muted">${p.kind === 'percent' ? p.value + '% off' : p.kind === 'fixed' ? money(p.value) + ' off' : 'Free delivery'}${+p.min_subtotal ? ` · min ${money(p.min_subtotal)}` : ''} · used ${p.used}${p.max_uses ? '/' + p.max_uses : ''}</div></div><button class="toggle ${p.active ? 'on' : ''}" data-pa="${esc(p.code)}"></button></div>`).join('') || '<div class="muted small">No codes yet</div>'}</div>`;
  $('#ps').onclick = async () => { const code = $('#pc').value.trim().toUpperCase(); if (!code) return toast('Write a code', true); const { error } = await sb.from('promo_codes').insert({ code, kind: $('#pk').value, value: +$('#pv').value || 0, min_subtotal: +$('#pm').value || 0, max_uses: +$('#pu').value || null }); if (error) return toast(errMsg(error), true); toast('Code created'); ownerPromos(); };
  $$('[data-pa]').forEach(b => b.onclick = async () => { const on = b.classList.contains('on'); await sb.from('promo_codes').update({ active: !on }).eq('code', b.dataset.pa); b.classList.toggle('on'); });
}

/* ---- settings & zones ---- */
async function ownerSettings() {
  await loadSettings(); const s = S.settings;
  const zones = [...s.zones].sort((a, b) => a.zone - b.zone);
  app().innerHTML = `${header('Settings', '', '#/x/more')}<div class="page stack">
    <div class="card row between"><div><b>Taking orders</b><div class="small muted">Turn off when closed or too busy</div></div><button class="toggle ${s.accepting_orders ? 'on' : ''}" id="acc"></button></div>
    <div class="card stack"><b>Delivery zones</b><p class="small muted" style="margin:0">The app measures the distance from the restaurant to the client's pin (straight line × road factor) and charges the first zone that covers it. Farther than the last zone = no delivery.</p>
      <div class="zone-row small bold muted"><span>Zone</span><span>Up to km</span><span>Fee $</span><span></span></div>
      <div id="zl">${zones.map(z => `<div class="zone-row"><b>Zone ${z.zone}</b><input class="input" type="number" step="0.5" value="${z.max_km}" data-k><input class="input" type="number" step="0.25" value="${z.fee}" data-f><button class="link" data-rm>✕</button></div>`).join('')}</div>
      <button class="btn line sm" id="za">+ Add zone</button>
      <div class="grid2"><div class="field"><label>Road factor</label><input class="input" type="number" step="0.05" id="rf" value="${s.road_factor}"></div><div class="field"><label>Zone if no pin</label><input class="input" type="number" id="dz" value="${s.default_zone}"></div></div></div>
    <div class="card stack"><b>Fees & rules</b>
      <div class="grid2"><div class="field"><label>Service fee $</label><input class="input" type="number" step="0.25" id="sf" value="${s.service_fee}"></div><div class="field"><label>Minimum order $</label><input class="input" type="number" step="0.5" id="mo" value="${s.min_order}"></div></div>
      <div class="grid2"><div class="field"><label>"Order anything" extra $</label><input class="input" type="number" step="0.25" id="cf" value="${s.custom_order_fee}"></div><div class="field"><label>$ → L.L. rate</label><input class="input" type="number" id="lr" value="${s.usd_lbp_rate}"></div></div>
      <div class="field"><label>Driver's cut of each delivery fee (%)</label><input class="input" type="number" min="0" max="100" id="dc" value="${s.driver_cut_percent ?? 0}"><div class="tiny muted">Used for cash handovers. 0 = drivers on salary, all fees go to you.</div></div>
      <div class="grid2"><div class="field"><label>Points for a reward</label><input class="input" type="number" id="pp" value="${s.points_per_reward}"></div><div class="field"><label>Reward value $</label><input class="input" type="number" step="0.5" id="rv" value="${s.reward_value}"></div></div></div>
    <div class="card stack"><b>Anti-prank rules</b><p class="small muted" style="margin:0">A "new client" has no delivered order yet and hasn't been confirmed by a driver's call.</p>
      <div class="grid2"><div class="field"><label>New client: open orders</label><input class="input" type="number" min="1" id="ap1" value="${s.new_client_max_open ?? 1}"></div><div class="field"><label>New client: max first order $</label><input class="input" type="number" step="5" id="ap2" value="${s.first_order_max ?? 40}"></div></div>
      <div class="grid2"><div class="field"><label>Anyone: open orders</label><input class="input" type="number" min="1" id="ap3" value="${s.max_open_orders ?? 3}"></div><div class="field"><label>Anyone: orders per hour</label><input class="input" type="number" min="1" id="ap4" value="${s.max_orders_per_hour ?? 4}"></div></div>
      <div class="field"><label>Auto-block after this many 🚩 strikes</label><input class="input" type="number" min="1" id="ap5" value="${s.auto_block_strikes ?? 2}"></div></div>
    <div class="card stack"><b>Brand</b><div class="field"><label>App name</label><input class="input" id="an" value="${esc(s.app_name)}"></div><div class="field"><label>Owner WhatsApp</label><input class="input" id="wa" value="${esc(s.owner_whatsapp)}"></div><div class="field"><label>Home banner (optional)</label><input class="input" id="bn" value="${esc(s.banner)}" placeholder="e.g. Free delivery all weekend with code WEEKEND"></div></div>
    <button class="btn brand block" id="sv">Save settings</button></div>${onav('more')}`;
  const zl = $('#zl');
  const bindRm = () => $$('[data-rm]', zl).forEach(b => b.onclick = () => { b.parentElement.remove(); $$('.zone-row b', zl).forEach((x, i) => x.textContent = 'Zone ' + (i + 1)); });
  bindRm();
  $('#za').onclick = () => { const n = $$('.zone-row', zl).length + 1; zl.insertAdjacentHTML('beforeend', `<div class="zone-row"><b>Zone ${n}</b><input class="input" type="number" step="0.5" value="${n * 3}" data-k><input class="input" type="number" step="0.25" value="${n + 1}" data-f><button class="link" data-rm>✕</button></div>`); bindRm(); };
  $('#acc').onclick = e => e.currentTarget.classList.toggle('on');
  $('#sv').onclick = async () => {
    const zs = $$('.zone-row', zl).map((r, i) => ({ zone: i + 1, max_km: +$('[data-k]', r).value, fee: +$('[data-f]', r).value })).sort((a, b) => a.max_km - b.max_km).map((z, i) => ({ ...z, zone: i + 1 }));
    if (!zs.length) return toast('Keep at least one zone', true);
    const up = { accepting_orders: $('#acc').classList.contains('on'), zones: zs, road_factor: +$('#rf').value || 1.3, default_zone: Math.min(zs.length, Math.max(1, +$('#dz').value || 2)), service_fee: +$('#sf').value || 0, min_order: +$('#mo').value || 0, custom_order_fee: +$('#cf').value || 0, usd_lbp_rate: +$('#lr').value || 89500, points_per_reward: +$('#pp').value || 100, reward_value: +$('#rv').value || 0, app_name: $('#an').value.trim() || 'Saida Express', owner_whatsapp: $('#wa').value.trim(), banner: $('#bn').value.trim(), new_client_max_open: Math.max(1, +$('#ap1').value || 1), first_order_max: Math.max(5, +$('#ap2').value || 40), max_open_orders: Math.max(1, +$('#ap3').value || 3), max_orders_per_hour: Math.max(1, +$('#ap4').value || 4), auto_block_strikes: Math.max(1, +$('#ap5').value || 2) };
    if (s.driver_cut_percent !== undefined) up.driver_cut_percent = Math.min(100, Math.max(0, +$('#dc').value || 0));
    const { error } = await sb.from('settings').update(up).eq('id', 1); if (error) return toast(errMsg(error), true);
    await loadSettings(); toast('Saved ✅'); ownerSettings();
  };
}

/* ---- menus ---- */
const needsPin = r => r.lat == null || r.pin_approx;
const needsPrice = r => !r.no_menu && !r.prices_checked_at;
const TAGS = ['breakfast', 'lunch', 'dinner', 'desserts', 'coffee', 'cocktails'];
async function ownerMenus() {
  await loadRestaurants();
  const { data: cnt } = await sb.from('menu_items').select('restaurant_id');
  const n = {}; (cnt || []).forEach(x => n[x.restaurant_id] = (n[x.restaurant_id] || 0) + 1);
  app().innerHTML = `${header('Restaurants & menus', S.restaurants.length + ' places')}<div class="page">
    ${S.restaurants.length < 110 ? `<div class="card" style="margin-bottom:12px;background:var(--brand-soft);box-shadow:none"><b>Load the Saida starter places</b><p class="small" style="margin:6px 0 10px">119 Saida food &amp; drink places: 30 with full menus and prices (2,366 items: Burgero, Cup &amp; Crust, Captain Seafood, Norai, Papa Joe, Su Sushi, Farid Shawarma, Gharamti &amp; Kiblawi…) plus 89 more for "order anything". Places already added are skipped.</p><button class="btn brand block" id="imp">Import now</button></div>` : ''}
    <button class="btn brand block" id="addR">+ Add a restaurant</button>
    <div class="chips" style="margin:12px 0 0;padding:0"><button class="chip" data-mf="pin">📍 Check pins (${S.restaurants.filter(needsPin).length})</button><button class="chip" data-mf="phone">📞 No number (${S.restaurants.filter(r => !phonesOf(r).length).length})</button><button class="chip" data-mf="logo">🏷️ No logo (${S.restaurants.filter(r => !r.cover_img?.startsWith('logo:')).length})</button><button class="chip" data-mf="price">💲 Check prices (${S.restaurants.filter(needsPrice).length})</button></div>
    <input class="input" id="rq" placeholder="Search" style="margin:12px 0">
    <div class="lst" id="rl"></div></div>${onav('menus')}`;
  let mf = '';
  const paint = q => $('#rl').innerHTML = S.restaurants.filter(r => (!q || r.name.toLowerCase().includes(q)) && (mf !== 'phone' || !phonesOf(r).length) && (mf !== 'logo' || !r.cover_img?.startsWith('logo:')) && (mf !== 'pin' || needsPin(r)) && (mf !== 'price' || needsPrice(r))).map(r => `<div><a class="row grow" href="#/x/menus/${r.id}">${thumb(r)}<div class="grow"><b>${esc(r.name)}</b><div class="small muted">${n[r.id] || 0} items · ${r.tags.join(', ')}${r.lat == null ? ' · <span style="color:var(--bad)">no pin</span>' : r.pin_approx ? ' · <span style="color:#B86E00">📍 approx pin</span>' : ''}${needsPrice(r) ? ' · <span style="color:#B86E00">💲 prices not checked</span>' : ''}${!r.is_active ? ' · hidden' : ''}${!r.is_open ? ' · closed' : ''}</div></div></a><div class="tels col">${phoneChips(r) || `<a class="tel none" href="#/x/menus/${r.id}">+ number</a>`}</div></div>`).join('') || '<div class="muted small">Nothing here 🎉</div>';
  paint(''); $('#rq').oninput = e => paint(e.target.value.toLowerCase());
  $$('[data-mf]').forEach(c => c.onclick = () => { const on = c.classList.contains('on'); $$('[data-mf]').forEach(x => x.classList.remove('on')); if (!on) c.classList.add('on'); mf = on ? '' : c.dataset.mf; paint($('#rq').value.toLowerCase()); });
  $('#imp') && ($('#imp').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Importing…'; try { const n = await importStarter(m => e.target.textContent = m); toast(`Imported ${n} places ✅`); ownerMenus(); } catch (err) { toast(errMsg(err), true); e.target.disabled = false; e.target.textContent = 'Try again'; } });
  $('#addR').onclick = async () => { const name = prompt('Restaurant name'); if (!name) return; const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Math.random().toString(36).slice(2, 5); const { data, error } = await sb.from('restaurants').insert({ name, slug, tags: ['lunch', 'dinner'], no_menu: true }).select().single(); if (error) return toast(errMsg(error), true); go('#/x/menus/' + data.id); };
}
async function menuEditor(id) {
  await loadRestaurants(); const r = S.restaurants.find(x => x.id === id); if (!r) return go('#/x/menus');
  const [{ data: secs }, { data: items }] = await Promise.all([sb.from('menu_sections').select('*').eq('restaurant_id', id).order('sort'), sb.from('menu_items').select('*').eq('restaurant_id', id).order('sort')]);
  app().innerHTML = `${header(esc(r.name), (items || []).length + ' items', '#/x/menus')}<div class="page stack">
    <div class="card stack" style="gap:10px">
      <div class="row between"><b>Open now</b><button class="toggle ${r.is_open ? 'on' : ''}" data-t="is_open"></button></div>
      <div class="row between"><b>Visible in the app</b><button class="toggle ${r.is_active ? 'on' : ''}" data-t="is_active"></button></div>
      <div class="row between"><b>Featured on top</b><button class="toggle ${r.featured ? 'on' : ''}" data-t="featured"></button></div></div>
    <div class="card stack"><b>Details</b>
      <div class="field"><label>Name</label><input class="input" id="rn" value="${esc(r.name)}"></div>
      <div class="field"><label>Cuisine line</label><input class="input" id="rc" value="${esc(r.cuisine)}"></div>
      <div class="field"><label>Shows under</label><div class="chips" style="margin:0;padding:0">${TAGS.map(t => `<button class="chip ${r.tags.includes(t) ? 'on' : ''}" data-tag="${t}">${t}</button>`).join('')}</div></div>
      <div class="grid2"><div class="field"><label>Area</label><input class="input" id="ra" value="${esc(r.area)}"></div><div class="field"><label>Phone</label><input class="input" id="rp" value="${esc(r.phone)}" placeholder="70 123 456 / 07 123 456"></div></div>
      <div class="field"><label>Hours</label><input class="input" id="rh" value="${esc(r.hours)}" placeholder="12 PM – 12 AM"></div>
      <div class="grid2"><div class="field"><label>Emoji</label><input class="input" id="re" value="${esc(r.emoji)}"></div><div class="field"><label>Colour</label><input class="input" type="color" id="rk" value="${esc(r.color)}" style="height:48px;padding:4px"></div></div>
      ${photoField('ri', (r.cover_img || '').replace(/^logo:/, ''), 'Logo or cover photo')}
      <div class="row between"><div><b>This is the logo</b><div class="small muted">Shows it whole on the restaurant's background, not cropped</div></div><button class="toggle ${r.cover_img?.startsWith('logo:') ? 'on' : ''}" id="rlg"></button></div>
      <div class="field"><label>Pickup location ${r.lat == null ? '<span style="color:var(--bad)">(not set: delivery fee uses the default zone)</span>' : r.pin_approx ? '<span style="color:#B86E00">(approximate, placed from the area name. Drag it to the exact spot and save)</span>' : ''}</label><div class="map" id="rmap"></div><div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap"><button class="btn line sm" id="here">📡 I'm at the restaurant, use my location</button>${r.pin_approx ? '<button class="btn line sm" id="pinok">✅ Pin is right</button>' : ''}</div></div>
      <button class="btn brand block" id="rs">Save details</button></div>
    ${r.no_menu ? '' : `<div class="card stack" style="gap:8px"><div class="row between"><b>Prices</b>${r.prices_checked_at ? `<span class="small" style="color:var(--ok)">✅ checked ${new Date(r.prices_checked_at).toLocaleDateString('en-GB')}</span>` : '<span class="small" style="color:#B86E00">💲 not checked yet</span>'}</div>
      ${r.price_source ? `<div class="small muted">${esc(r.price_source)}</div>` : ''}
      <div class="small muted">Call ${r.phone ? `<a href="${telLink(r.phone)}" style="text-decoration:underline">${esc(r.phone)}</a>` : 'the restaurant'} or check their latest menu, fix any item below, then tap "checked". Drivers can also fix a single bill at pickup.</div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn brand sm" id="pchk">✅ Prices checked today</button><button class="btn line sm" id="ppct">± Change all prices by %</button></div></div>`}
    <div class="row between"><div class="h2" style="margin:8px 0">Menu</div><div class="row"><button class="btn line sm" id="bulk">Paste list</button><button class="btn line sm" id="ns">+ Section</button></div></div>
    ${(secs || []).map(s => `<div class="card"><div class="row between"><b>${esc(s.name)}</b><div class="row"><button class="link small" data-es="${s.id}">Rename</button><button class="link small" data-ai="${s.id}">+ Item</button></div></div>
      ${(items || []).filter(i => i.section_id === s.id).map(i => `<button class="cline" style="width:100%;text-align:left" data-ei="${i.id}"><div class="grow"><b style="${i.is_available ? '' : 'text-decoration:line-through;opacity:.5'}">${esc(i.name)}</b><div class="small muted ellipsis">${esc(i.description)}</div></div><b>${i.variants?.length ? i.variants.map(v => money(v[1])).join('/') : money(i.price)}</b></button>`).join('') || '<div class="small muted">Empty section</div>'}</div>`).join('') || '<div class="card muted small">No menu yet. Add a section, or paste a list. Until then clients can still "order anything" from this place.</div>'}
    <button class="btn line block" id="del" style="color:var(--bad)">Delete restaurant</button></div>${onav('menus')}`;
  const pm = await pinMap($('#rmap'), r.lat != null ? [r.lat, r.lng] : null);
  $('#here').onclick = async () => { try { const p = await myLocation(); pm.set(p.lat, p.lng); } catch (e) { toast(e.message, true); } };
  $('#pinok') && ($('#pinok').onclick = async () => { const p = pm.get(); const { error } = await sb.from('restaurants').update({ lat: p.lat, lng: p.lng, pin_approx: false }).eq('id', id); if (error) return toast(errMsg(error), true); r.pin_approx = false; toast('Pin confirmed 📍'); menuEditor(id); });
  $('#pchk') && ($('#pchk').onclick = async () => { const { error } = await sb.from('restaurants').update({ prices_checked_at: new Date().toISOString() }).eq('id', id); if (error) return toast(errMsg(error), true); toast('Marked as checked ✅'); menuEditor(id); });
  $('#ppct') && ($('#ppct').onclick = () => sheet(`<h3 style="margin:0 0 6px">Change all prices</h3><p class="small muted" style="margin:0 0 12px">Raises (or lowers, with a minus) every item and option at ${esc(r.name)}. Example: 10 = +10%, -5 = −5%.</p><input class="input" id="pp" type="number" step="1" placeholder="%"><div class="small muted" id="px" style="margin-top:8px"></div><button class="btn brand block" style="margin-top:12px" id="pgo">Apply</button>`, (el, close) => {
    const f = v => v == null ? v : Math.round(v * (1 + (+$('#pp', el).value || 0) / 100) * 100) / 100;
    const ex = (items || []).find(i => i.price != null);
    $('#pp', el).oninput = () => { if (ex) $('#px', el).innerHTML = `e.g. ${esc(ex.name)}: ${money(ex.price)} → <b>${money(f(+ex.price))}</b>`; };
    $('#pgo', el).onclick = async () => {
      const pct = +$('#pp', el).value; if (!pct || pct < -90 || pct > 300) return toast('Enter a % between -90 and 300', true);
      const b = $('#pgo', el); b.disabled = true;
      const list = items || [];
      for (let k = 0; k < list.length; k += 20) {
        b.textContent = `Updating ${Math.min(k + 20, list.length)}/${list.length}…`;
        const res = await Promise.all(list.slice(k, k + 20).map(i => sb.from('menu_items').update({ price: f(i.price == null ? null : +i.price), variants: (i.variants || []).map(([vn, vp]) => [vn, f(+vp)]) }).eq('id', i.id)));
        const bad = res.find(x => x.error); if (bad) { b.disabled = false; b.textContent = 'Apply'; return toast(errMsg(bad.error), true); }
      }
      await sb.from('restaurants').update({ prices_checked_at: new Date().toISOString() }).eq('id', id);
      S.menus[id] = null; close(); toast(`All prices changed by ${pct > 0 ? '+' : ''}${pct}% ✅`); reload();
    };
  }));
  $$('[data-t]').forEach(b => b.onclick = async () => { const on = !b.classList.contains('on'); const { error } = await sb.from('restaurants').update({ [b.dataset.t]: on }).eq('id', id); if (error) return toast(errMsg(error), true); b.classList.toggle('on', on); });
  $$('[data-tag]').forEach(b => b.onclick = () => b.classList.toggle('on'));
  bindPhotos(app(), 'covers');
  $('#rlg').onclick = e => e.currentTarget.classList.toggle('on');
  $('#rs').onclick = async () => { const p = pm.get(); const up = { name: $('#rn').value.trim(), cuisine: $('#rc').value.trim(), area: $('#ra').value.trim(), phone: $('#rp').value.trim(), hours: $('#rh').value.trim(), emoji: $('#re').value.trim() || '🍽️', color: $('#rk').value, cover_img: $('#ri').value.trim() ? ($('#rlg').classList.contains('on') ? 'logo:' : '') + $('#ri').value.trim() : null, tags: $$('[data-tag].on').map(b => b.dataset.tag), lat: p.lat, lng: p.lng, pin_approx: !!r.pin_approx && Math.abs(p.lat - r.lat) < 2e-5 && Math.abs(p.lng - r.lng) < 2e-5 };
    const { error } = await sb.from('restaurants').update(up).eq('id', id); if (error) return toast(errMsg(error), true); toast('Saved ✅'); };
  const reload = () => menuEditor(id);
  const markHasMenu = () => r.no_menu && sb.from('restaurants').update({ no_menu: false }).eq('id', id);
  $('#ns').onclick = async () => { const name = prompt('Section name (e.g. Burgers)'); if (!name) return; await sb.from('menu_sections').insert({ restaurant_id: id, name, sort: (secs || []).length }); reload(); };
  $$('[data-es]').forEach(b => b.onclick = async () => { const s = secs.find(x => x.id === +b.dataset.es); const name = prompt('Section name (leave empty to delete the section and its items)', s.name); if (name === null) return; if (name === '') { if (await confirmSheet('Delete section?', 'All its items will be deleted too.', 'Delete', true)) await sb.from('menu_sections').delete().eq('id', s.id); } else await sb.from('menu_sections').update({ name }).eq('id', s.id); reload(); });
  const itemForm = (it, secId) => sheet(`<h3 style="margin:0 0 12px">${it ? 'Edit item' : 'New item'}</h3><div class="stack">
      <input class="input" id="in" placeholder="Name" value="${esc(it?.name || '')}"><textarea class="input" id="id" placeholder="Description" style="min-height:60px">${esc(it?.description || '')}</textarea>
      <div class="field"><label>Price $</label><input class="input" type="number" step="0.25" id="ip" value="${it?.price ?? ''}"></div>
      ${photoField('ii', it?.img, 'Dish photo')}
      <div class="field"><label>Options (one per line: Name = price)</label><textarea class="input" id="iv" placeholder="Small = 5\nLarge = 7" style="min-height:60px">${esc((it?.variants || []).map(v => v[0] + ' = ' + v[1]).join('\n'))}</textarea></div>
      <div class="row between"><b>Available</b><button class="toggle ${it?.is_available === false ? '' : 'on'}" id="ia"></button></div>
      <button class="btn brand block" id="isv">Save</button>${it ? '<button class="btn line block" id="idl" style="color:var(--bad)">Delete item</button>' : ''}</div>`, (el, close) => {
    bindPhotos(el, 'dishes');
    $('#ia', el).onclick = e => e.currentTarget.classList.toggle('on');
    $('#isv', el).onclick = async () => {
      const variants = $('#iv', el).value.split('\n').map(l => l.split('=')).filter(x => x.length === 2 && x[0].trim()).map(([a, b]) => [a.trim(), +b]);
      const row = { name: $('#in', el).value.trim(), description: $('#id', el).value.trim(), price: $('#ip', el).value === '' ? (variants[0]?.[1] ?? null) : +$('#ip', el).value, img: $('#ii', el).value.trim() || null, variants, is_available: $('#ia', el).classList.contains('on') };
      if (!row.name) return toast('Name the item', true);
      const { error } = it ? await sb.from('menu_items').update(row).eq('id', it.id) : await sb.from('menu_items').insert({ ...row, restaurant_id: id, section_id: secId, sort: 999 });
      if (error) return toast(errMsg(error), true); await markHasMenu(); S.menus[id] = null; close(); reload();
    };
    $('#idl', el) && ($('#idl', el).onclick = async () => { await sb.from('menu_items').delete().eq('id', it.id); close(); reload(); });
  });
  $$('[data-ai]').forEach(b => b.onclick = () => itemForm(null, +b.dataset.ai));
  $$('[data-ei]').forEach(b => b.onclick = () => itemForm(items.find(x => x.id === +b.dataset.ei)));
  $('#bulk').onclick = () => sheet(`<h3 style="margin:0 0 6px">Paste a menu</h3><p class="small muted" style="margin:0 0 10px">One item per line: <b>Name - price</b>. A line without a price starts a new section.</p><textarea class="input" id="bt" style="min-height:220px" placeholder="Burgers\nClassic Burger - 7\nCheese Burger - 7.5\nDrinks\nPepsi - 1.5"></textarea><button class="btn brand block" style="margin-top:12px" id="bs">Import</button>`, (el, close) => {
    $('#bs', el).onclick = async () => {
      let sec = null, sort = (secs || []).length, added = 0;
      for (const raw of $('#bt', el).value.split('\n')) {
        const line = raw.trim(); if (!line) continue;
        const m = line.match(/^(.*?)[\s\-–:=]+\$?\s*(\d+(?:[.,]\d+)?)\s*\$?$/);
        if (!m) { const { data } = await sb.from('menu_sections').insert({ restaurant_id: id, name: line, sort: sort++ }).select().single(); sec = data; continue; }
        if (!sec) { const { data } = await sb.from('menu_sections').insert({ restaurant_id: id, name: 'Menu', sort: sort++ }).select().single(); sec = data; }
        await sb.from('menu_items').insert({ restaurant_id: id, section_id: sec.id, name: m[1].trim(), price: +m[2].replace(',', '.'), sort: added++ });
      }
      await markHasMenu(); S.menus[id] = null; close(); toast(`Imported ${added} items`); reload();
    };
  });
  $('#del').onclick = async () => { if (!await confirmSheet('Delete ' + r.name + '?', 'Its whole menu is deleted. Past orders stay in history.', 'Delete', true)) return; await sb.from('restaurants').delete().eq('id', id); go('#/x/menus'); };
}

/* one-time import of the starter menus shipped in data/seed.json (skips places already in the database) */
async function importStarter(progress) {
  const seed = await (await fetch('data/seed.json', { cache: 'no-store' })).json();
  const have = new Set(S.restaurants.map(r => r.slug)); let n = 0;
  for (const [k, r] of seed.entries()) {
    if (have.has(r.slug)) continue;
    progress && progress(`Importing ${r.name}…`);
    const cover = r.cover_img || (r.sections.flatMap(s => s.items).find(i => i.img) || {}).img || null;
    const { data: rest, error } = await sb.from('restaurants').insert({ slug: r.slug, name: r.name, cuisine: r.cuisine, tags: r.tags, lat: r.lat, lng: r.lng, area: r.area || '', phone: r.phone || '', emoji: r.emoji, color: r.color, cover_img: cover, hours: r.hours || '', currency_note: r.currency_note || '', no_menu: !!r.no_menu, sort: k, pin_approx: !!r.pin_approx, price_source: r.price_source || '' }).select().single();
    if (error) throw error;
    if (r.sections.length) {
      const { data: secs, error: e2 } = await sb.from('menu_sections').insert(r.sections.map((s, i) => ({ restaurant_id: rest.id, name: s.name, note: s.note || '', sort: i }))).select();
      if (e2) throw e2;
      const byOrder = [...secs].sort((a, b) => a.sort - b.sort);
      const items = r.sections.flatMap((s, i) => s.items.map((it, j) => ({ restaurant_id: rest.id, section_id: byOrder[i].id, name: it.name, name_ar: it.name_ar || '', description: it.desc || '', price: it.price, variants: it.variants || [], img: it.img || null, is_available: it.available !== false, sort: j })));
      const { error: e3 } = await sb.from('menu_items').insert(items); if (e3) throw e3;
    }
    n++;
  }
  await loadRestaurants(); return n;
}

/* ---------- real photos: owner uploads from the phone (camera or gallery) to Supabase Storage ---------- */
const photoField = (key, val, label) => `<div class="field"><label>${label}</label><div class="photo-up" data-pu>
  <div class="pv">${val ? `<img src="${esc(imgSrc(val, 300))}" alt="">` : '<span>📷</span>'}</div>
  <div class="grow stack" style="gap:6px"><button type="button" class="btn line sm" data-pick>📷 Upload photo</button><input type="file" accept="image/*" hidden>
  <input class="input" id="${key}" value="${esc(val || '')}" placeholder="or paste a photo link"></div></div></div>`;
const shrinkImage = file => new Promise((res, rej) => {
  const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(u); c.toBlob(b => b ? res(b) : rej(new Error('Could not read this photo')), 'image/jpeg', 0.86); };
  im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Could not read this photo. Try a JPG or PNG.')); };
  im.src = u;
});
function bindPhotos(root, folder) {
  $$('[data-pu]', root).forEach(box => {
    const file = $('input[type=file]', box), txt = $('input.input', box), pv = $('.pv', box), btn = $('[data-pick]', box);
    const show = () => { const v = txt.value.trim(); pv.innerHTML = v ? `<img src="${esc(imgSrc(v, 300))}" alt="">` : '<span>📷</span>'; };
    btn.onclick = () => file.click(); txt.oninput = show;
    file.onchange = async () => {
      const f = file.files[0]; if (!f) return; btn.disabled = true; btn.textContent = 'Uploading…';
      try {
        const blob = await shrinkImage(f), path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error } = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
        if (error) throw error;
        txt.value = sb.storage.from('photos').getPublicUrl(path).data.publicUrl; show(); toast('Photo uploaded. Tap Save.');
      } catch (e) { toast(errMsg(e), true); }
      btn.disabled = false; btn.textContent = '📷 Upload photo'; file.value = '';
    };
  });
}
