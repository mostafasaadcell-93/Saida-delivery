-- Order logic for Saida Delivery. Run once (Supabase → SQL Editor) if it is not applied yet.
drop policy if exists "self edits name" on public.profiles;

create or replace function public.update_my_profile(p_name text, p_phone text) returns void
language sql security definer set search_path = public as $$
  update public.profiles set full_name = left(trim(p_name),80), phone = left(trim(p_phone),30) where id = auth.uid();
$$;

create or replace function public.km_between(lat1 float8, lng1 float8, lat2 float8, lng2 float8) returns numeric
language sql immutable as $$
  select (6371 * 2 * asin(sqrt(power(sin(radians(lat2-lat1)/2),2) + cos(radians(lat1))*cos(radians(lat2))*power(sin(radians(lng2-lng1)/2),2))))::numeric
$$;

-- Zone pricing: road distance = straight line x road_factor, then the first zone whose max_km covers it.
create or replace function public.quote_delivery(p_restaurant_id bigint, p_lat float8, p_lng float8)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s public.settings; r public.restaurants; d numeric; z jsonb;
begin
  select * into s from public.settings where id = 1;
  if p_restaurant_id is not null then select * into r from public.restaurants where id = p_restaurant_id; end if;
  if r.lat is null or p_lat is null then
    select e into z from jsonb_array_elements(s.zones) e where (e->>'zone')::int = s.default_zone;
    return jsonb_build_object('zone', s.default_zone, 'fee', (z->>'fee')::numeric, 'distance_km', null, 'estimated', true);
  end if;
  d := round(public.km_between(r.lat, r.lng, p_lat, p_lng) * s.road_factor, 2);
  select e into z from jsonb_array_elements(s.zones) e where (e->>'max_km')::numeric >= d order by (e->>'max_km')::numeric limit 1;
  if z is null then
    return jsonb_build_object('zone', null, 'fee', null, 'distance_km', d, 'out_of_range', true);
  end if;
  return jsonb_build_object('zone', (z->>'zone')::int, 'fee', (z->>'fee')::numeric, 'distance_km', d, 'estimated', false);
end $$;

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
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  select * into me from public.profiles where id = auth.uid();
  select * into s from public.settings where id = 1;
  if not s.accepting_orders then raise exception 'We are not taking orders right now'; end if;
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
    items, custom_text, address, note, subtotal, delivery_fee, service_fee, discount, total, promo_code, points_used, zone, distance_km, scheduled_for)
  values (
    upper(substr(md5(random()::text),1,5)), kind, me.id, me.full_name, me.phone, r.id,
    coalesce(r.name, nullif(trim(p_pickup),''), 'Anywhere'), coalesce(r.area,''), r.lat, r.lng,
    lines, left(coalesce(p_custom_text,''),1000), p_address, left(coalesce(p_note,''),500),
    sub, fee, svc, disc, greatest(0, sub + fee + svc - disc), pr.code, pts, (q->>'zone')::int, (q->>'distance_km')::numeric,
    case when p_scheduled_for > now() + interval '10 minutes' then p_scheduled_for end)
  returning * into o;
  return o;
end $$;

create or replace function public.take_order(p_id bigint) returns public.orders
language plpgsql security definer set search_path = public as $$
declare me public.profiles; o public.orders;
begin
  select * into me from public.profiles where id = auth.uid() and is_active;
  if me.role is null or me.role not in ('driver','owner') then raise exception 'Drivers only'; end if;
  update public.orders set status = 'taken', driver_id = me.id, driver_name = me.full_name, driver_phone = me.phone, taken_at = now()
   where id = p_id and status = 'new' returning * into o;
  if o.id is null then raise exception 'Too late, another driver already took this order'; end if;
  return o;
end $$;

create or replace function public.release_order(p_id bigint) returns public.orders
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  update public.orders set status = 'new', driver_id = null, driver_name = '', driver_phone = '', taken_at = null
   where id = p_id and status = 'taken' and (driver_id = auth.uid() or public.is_owner()) returning * into o;
  if o.id is null then raise exception 'Cannot release this order'; end if;
  return o;
end $$;

create or replace function public.deliver_order(p_id bigint) returns public.orders
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  update public.orders set status = 'delivered', delivered_at = now()
   where id = p_id and status = 'taken' and (driver_id = auth.uid() or public.is_owner()) returning * into o;
  if o.id is null then raise exception 'Cannot mark this order delivered'; end if;
  update public.profiles set points = points + floor(o.subtotal)::int where id = o.client_id;
  return o;
end $$;

create or replace function public.cancel_order(p_id bigint, p_reason text default '') returns public.orders
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  update public.orders set status = 'cancelled', cancelled_at = now(), cancel_reason = left(coalesce(p_reason,''),300)
   where id = p_id and status in ('new','taken')
     and ((client_id = auth.uid() and status = 'new') or public.is_owner())
  returning * into o;
  if o.id is null then raise exception 'This order can no longer be cancelled'; end if;
  if o.points_used > 0 then update public.profiles set points = points + o.points_used where id = o.client_id; end if;
  return o;
end $$;

create or replace function public.rate_order(p_id bigint, p_rating int, p_note text default '') returns void
language sql security definer set search_path = public as $$
  update public.orders set rating = greatest(1, least(5, p_rating)), rating_note = left(coalesce(p_note,''),300)
   where id = p_id and client_id = auth.uid() and status = 'delivered';
$$;

revoke execute on function public.place_order(bigint, jsonb, jsonb, text, text, boolean, timestamptz, text, text) from anon, public;
revoke execute on function public.take_order(bigint) from anon, public;
revoke execute on function public.release_order(bigint) from anon, public;
revoke execute on function public.deliver_order(bigint) from anon, public;
revoke execute on function public.cancel_order(bigint, text) from anon, public;
revoke execute on function public.rate_order(bigint, int, text) from anon, public;
revoke execute on function public.update_my_profile(text, text) from anon, public;
grant execute on function public.place_order(bigint, jsonb, jsonb, text, text, boolean, timestamptz, text, text), public.take_order(bigint), public.release_order(bigint), public.deliver_order(bigint), public.cancel_order(bigint, text), public.rate_order(bigint, int, text), public.update_my_profile(text, text) to authenticated;

-- new auth users get a client profile (the sign-up function also writes it)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (new.id, 'client', coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.raw_user_meta_data->>'phone',''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
