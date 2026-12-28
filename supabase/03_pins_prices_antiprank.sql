-- 03: approximate pins, price safety net, anti-prank rules. Safe to run more than once.

-- clients may only change their name through update_my_profile(); this old policy let them edit their own row
drop policy if exists "self edits name" on public.profiles;

alter table public.restaurants add column if not exists pin_approx boolean not null default false;
alter table public.restaurants add column if not exists price_source text not null default '';
alter table public.restaurants add column if not exists prices_checked_at timestamptz;

alter table public.profiles add column if not exists is_blocked boolean not null default false;
alter table public.profiles add column if not exists block_reason text not null default '';
alter table public.profiles add column if not exists strikes int not null default 0;
alter table public.profiles add column if not exists verified boolean not null default false;

alter table public.orders add column if not exists needs_call boolean not null default false;
alter table public.orders add column if not exists original_subtotal numeric;
alter table public.orders add column if not exists adjust_note text not null default '';
alter table public.orders add column if not exists adjusted_at timestamptz;

alter table public.settings add column if not exists new_client_max_open int not null default 1;
alter table public.settings add column if not exists max_open_orders int not null default 3;
alter table public.settings add column if not exists max_orders_per_hour int not null default 4;
alter table public.settings add column if not exists first_order_max numeric not null default 40;
alter table public.settings add column if not exists auto_block_strikes int not null default 2;

create or replace function public.place_order(
  p_restaurant_id bigint, p_items jsonb, p_address jsonb, p_note text default '',
  p_promo text default null, p_use_points boolean default false,
  p_scheduled_for timestamptz default null, p_custom_text text default '', p_pickup text default ''
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  s public.settings; r public.restaurants; me public.profiles; o public.orders;
  it jsonb; mi public.menu_items; qty int; unit numeric; vname text; v jsonb;
  lines jsonb := '[]'; sub numeric := 0; q jsonb; fee numeric; disc numeric := 0; pr public.promo_codes;
  pts int := 0; kind text := 'menu'; svc numeric;
  n_open int; n_done int; n_hour int; is_new boolean;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  select * into me from public.profiles where id = auth.uid();
  select * into s from public.settings where id = 1;
  if not s.accepting_orders then raise exception 'We are not taking orders right now'; end if;

  -- anti-prank
  if me.is_blocked then raise exception 'Your account is on hold. Message us on WhatsApp to sort it out.'; end if;
  select count(*) filter (where status in ('new','taken')), count(*) filter (where status = 'delivered'), count(*) filter (where created_at > now() - interval '1 hour')
    into n_open, n_done, n_hour from public.orders where client_id = me.id;
  is_new := n_done = 0 and not me.verified;
  if is_new and n_open >= s.new_client_max_open then raise exception 'Your first order is still on its way. You can order again once it is delivered 🙂'; end if;
  if n_open >= s.max_open_orders then raise exception 'You already have % orders on the way', n_open; end if;
  if n_hour >= s.max_orders_per_hour then raise exception 'Too many orders in one hour. Please try again a bit later'; end if;

  if p_address is null or coalesce(p_address->>'details','') = '' then raise exception 'Add your delivery address'; end if;

  if p_restaurant_id is not null then
    select * into r from public.restaurants where id = p_restaurant_id and is_active;
    if r.id is null then raise exception 'Restaurant not found'; end if;
    if not r.is_open then raise exception '% is closed right now', r.name; end if;
  end if;

  if coalesce(trim(p_custom_text),'') <> '' then
    kind := 'custom';
  else
    if r.id is null then raise exception 'Pick a restaurant'; end if;
    for it in select * from jsonb_array_elements(coalesce(p_items,'[]')) loop
      select * into mi from public.menu_items where id = (it->>'item_id')::bigint and restaurant_id = r.id and is_available;
      if mi.id is null then raise exception 'An item in your cart is no longer available'; end if;
      qty := greatest(1, least(50, coalesce((it->>'qty')::int,1)));
      unit := mi.price; vname := coalesce(it->>'variant','');
      if vname <> '' then
        select e into v from jsonb_array_elements(mi.variants) e where e->>0 = vname limit 1;
        if v is not null then unit := (v->>1)::numeric; end if;
      end if;
      if unit is null then raise exception '% has no price yet', mi.name; end if;
      lines := lines || jsonb_build_object('item_id', mi.id, 'name', mi.name, 'variant', vname, 'qty', qty, 'unit', unit, 'line', unit*qty, 'note', left(coalesce(it->>'note',''),200));
      sub := sub + unit*qty;
    end loop;
    if jsonb_array_length(lines) = 0 then raise exception 'Your cart is empty'; end if;
    if sub < s.min_order then raise exception 'Minimum order is $%', s.min_order; end if;
    if is_new and sub > s.first_order_max then raise exception 'First orders are limited to $%. After your first delivery the limit is gone', s.first_order_max; end if;
  end if;

  q := public.quote_delivery(r.id, (p_address->>'lat')::float8, (p_address->>'lng')::float8);
  if coalesce((q->>'out_of_range')::boolean,false) then raise exception 'Sorry, this address is outside our delivery zones (% km)', q->>'distance_km'; end if;
  fee := (q->>'fee')::numeric + case when kind = 'custom' then s.custom_order_fee else 0 end;
  svc := s.service_fee;

  if coalesce(trim(p_promo),'') <> '' then
    select * into pr from public.promo_codes where upper(code) = upper(trim(p_promo)) and active and (max_uses is null or used < max_uses);
    if pr.code is null then raise exception 'Promo code not valid'; end if;
    if sub < pr.min_subtotal then raise exception 'This code needs a $% minimum', pr.min_subtotal; end if;
    disc := case pr.kind when 'percent' then round(sub * pr.value / 100, 2) when 'fixed' then least(pr.value, sub) else fee end;
    update public.promo_codes set used = used + 1 where code = pr.code;
  end if;
  if p_use_points and me.points >= s.points_per_reward and kind = 'menu' then
    pts := s.points_per_reward;
    disc := disc + least(s.reward_value, sub - least(disc, sub));
    update public.profiles set points = points - pts where id = me.id;
  end if;

  insert into public.orders (code, kind, client_id, client_name, client_phone, restaurant_id, restaurant_name, restaurant_area, restaurant_lat, restaurant_lng,
    items, custom_text, address, note, subtotal, delivery_fee, service_fee, discount, total, promo_code, points_used, zone, distance_km, scheduled_for, needs_call)
  values (
    upper(substr(md5(random()::text),1,5)), kind, me.id, me.full_name, me.phone, r.id,
    coalesce(r.name, nullif(trim(p_pickup),''), 'Anywhere'), coalesce(r.area,''), r.lat, r.lng,
    lines, left(coalesce(p_custom_text,''),1000), p_address, left(coalesce(p_note,''),500),
    sub, fee, svc, disc, greatest(0, sub + fee + svc - disc), pr.code, pts, (q->>'zone')::int, (q->>'distance_km')::numeric,
    case when p_scheduled_for > now() + interval '10 minutes' then p_scheduled_for end, is_new)
  returning * into o;
  return o;
end $$;

-- driver/owner called the new client and it's real: unlock the client and clear the flag
create or replace function public.confirm_client(p_id bigint) returns public.orders
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  update public.orders set needs_call = false
   where id = p_id and status in ('new','taken') and (public.is_owner() or (public.my_role() = 'driver' and driver_id = auth.uid()))
  returning * into o;
  if o.id is null then raise exception 'Take the order first, then confirm the client'; end if;
  update public.profiles set verified = true where id = o.client_id;
  return o;
end $$;

-- fake order / client never answered: cancel, add a strike, auto-block after N strikes
create or replace function public.report_fake(p_id bigint, p_reason text default '') returns public.orders
language plpgsql security definer set search_path = public as $$
declare o public.orders; s public.settings; st int;
begin
  select * into s from public.settings where id = 1;
  update public.orders set status = 'cancelled', cancelled_at = now(), needs_call = false,
         cancel_reason = 'Cancelled: ' || coalesce(nullif(left(trim(p_reason),200),''), 'we could not reach you')
   where id = p_id and status in ('new','taken') and (public.is_owner() or (public.my_role() = 'driver' and driver_id = auth.uid()))
  returning * into o;
  if o.id is null then raise exception 'Cannot report this order'; end if;
  if o.points_used > 0 then update public.profiles set points = points + o.points_used where id = o.client_id; end if;
  update public.profiles set strikes = strikes + 1 where id = o.client_id returning strikes into st;
  if st >= s.auto_block_strikes then
    update public.profiles set is_blocked = true, block_reason = st || ' fake / unreachable orders' where id = o.client_id;
  end if;
  return o;
end $$;

create or replace function public.set_client_block(p_user uuid, p_blocked boolean, p_reason text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Owner only'; end if;
  update public.profiles set is_blocked = p_blocked,
         block_reason = case when p_blocked then left(coalesce(p_reason,''),200) else '' end,
         strikes = case when p_blocked then strikes else 0 end
   where id = p_user and role = 'client';
end $$;

-- the real bill at pickup differs from the app (old menu price, item swapped, "order anything" receipt)
create or replace function public.adjust_bill(p_id bigint, p_subtotal numeric, p_note text default '') returns public.orders
language plpgsql security definer set search_path = public as $$
declare o public.orders; base numeric;
begin
  select * into o from public.orders where id = p_id;
  if o.id is null or not (public.is_owner() or (public.my_role() = 'driver' and o.driver_id = auth.uid() and o.status = 'taken')) then
    raise exception 'Take the order first'; end if;
  if o.status not in ('new','taken') and not public.is_owner() then raise exception 'This order is closed'; end if;
  if p_subtotal is null or p_subtotal < 0 or p_subtotal > 1000 then raise exception 'Enter the amount on the receipt'; end if;
  base := coalesce(o.original_subtotal, o.subtotal);
  if not public.is_owner() and o.kind = 'menu' and base > 0 and (p_subtotal > base * 1.5 or p_subtotal < base * 0.5) then
    raise exception 'That is more than 50%% away from the app price. Ask the owner to change it'; end if;
  update public.orders set original_subtotal = base, subtotal = round(p_subtotal, 2),
         total = greatest(0, round(p_subtotal, 2) + delivery_fee + service_fee - least(discount, round(p_subtotal,2) + delivery_fee)),
         adjust_note = left(coalesce(p_note,''), 200), adjusted_at = now()
   where id = p_id returning * into o;
  return o;
end $$;

revoke execute on function public.confirm_client(bigint), public.report_fake(bigint, text), public.set_client_block(uuid, boolean, text), public.adjust_bill(bigint, numeric, text) from anon, public;
grant execute on function public.confirm_client(bigint), public.report_fake(bigint, text), public.set_client_block(uuid, boolean, text), public.adjust_bill(bigint, numeric, text) to authenticated;
