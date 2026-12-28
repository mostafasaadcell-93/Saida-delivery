-- 04: driver cash settlement. Safe to run more than once.
-- For every delivered order the driver keeps (total collected − food paid at the restaurant).
-- That cash, minus the driver's cut of the delivery fee, is what they hand to the owner.

alter table public.settings add column if not exists driver_cut_percent numeric not null default 0;

create table if not exists public.settlements (
  id bigserial primary key,
  driver_id uuid not null references public.profiles(id) on delete cascade,
  driver_name text not null default '',
  orders_count int not null default 0,
  cash_collected numeric not null default 0,
  paid_restaurants numeric not null default 0,
  driver_cut numeric not null default 0,
  amount numeric not null default 0,          -- handed to the owner (negative = owner paid the driver)
  note text not null default '',
  created_by uuid,
  created_at timestamptz not null default now()
);
alter table public.settlements enable row level security;
drop policy if exists "see settlements" on public.settlements;
create policy "see settlements" on public.settlements for select using (public.is_owner() or driver_id = auth.uid());

alter table public.orders add column if not exists settlement_id bigint references public.settlements(id) on delete set null;
create index if not exists orders_unsettled on public.orders (driver_id) where status = 'delivered' and settlement_id is null;

create or replace function public.settle_driver(p_driver uuid, p_note text default '') returns public.settlements
language plpgsql security definer set search_path = public as $$
declare s public.settings; d public.profiles; st public.settlements;
  n int; coll numeric; paid numeric; cut numeric;
begin
  if not public.is_owner() then raise exception 'Owner only'; end if;
  select * into s from public.settings where id = 1;
  select * into d from public.profiles where id = p_driver;
  select count(*), coalesce(sum(total),0), coalesce(sum(subtotal),0), coalesce(sum(round(delivery_fee * s.driver_cut_percent / 100, 2)),0)
    into n, coll, paid, cut
    from public.orders where driver_id = p_driver and status = 'delivered' and settlement_id is null;
  if n = 0 then raise exception 'Nothing to settle for this driver'; end if;
  insert into public.settlements (driver_id, driver_name, orders_count, cash_collected, paid_restaurants, driver_cut, amount, note, created_by)
  values (p_driver, coalesce(d.full_name,''), n, coll, paid, cut, coll - paid - cut, left(coalesce(p_note,''),200), auth.uid())
  returning * into st;
  update public.orders set settlement_id = st.id where driver_id = p_driver and status = 'delivered' and settlement_id is null;
  return st;
end $$;
revoke execute on function public.settle_driver(uuid, text) from anon, public;
grant execute on function public.settle_driver(uuid, text) to authenticated;
