-- Final security/performance hardening for GameHub Manager.
-- Keep authorization helpers safe from caller-controlled search_path objects.
create or replace function public.has_business_role(target_business_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.business_members bm
    where bm.business_id = target_business_id
      and bm.user_id = (select auth.uid())
      and bm.role = any(allowed_roles)
  );
$function$;

-- Avoid overlapping permissive SELECT policies while retaining customer self-read.
drop policy if exists "Staff can manage memberships" on public.memberships;
create policy "Staff can create memberships" on public.memberships
  for insert to authenticated
  with check (public.has_business_role(business_id, array['owner','manager']));
create policy "Staff can update memberships" on public.memberships
  for update to authenticated
  using (public.has_business_role(business_id, array['owner','manager']))
  with check (public.has_business_role(business_id, array['owner','manager']));
create policy "Staff can delete memberships" on public.memberships
  for delete to authenticated
  using (public.has_business_role(business_id, array['owner','manager']));

-- Evaluate auth.uid() once per statement in policies that compare user IDs.
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

drop policy if exists "Staff can view customers and linked customer sees own" on public.customers;
create policy "Staff can view customers and linked customer sees own" on public.customers
  for select to authenticated
  using (
    public.has_business_role(business_id, array['owner','manager'])
    or user_id = (select auth.uid())
  );

drop policy if exists "Staff can read memberships and linked customer sees own" on public.memberships;
create policy "Staff can read memberships and linked customer sees own" on public.memberships
  for select to authenticated
  using (
    public.has_business_role(business_id, array['owner','manager'])
    or exists (
      select 1 from public.customers c
      where c.id = memberships.customer_id
        and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "Staff can view transactions and linked customer sees own" on public.transactions;
create policy "Staff can view transactions and linked customer sees own" on public.transactions
  for select to authenticated
  using (
    public.has_business_role(business_id, array['owner','manager'])
    or exists (
      select 1 from public.customers c
      where c.id = transactions.customer_id
        and c.user_id = (select auth.uid())
    )
  );

-- Index foreign-key and common workspace-filter columns used by RLS and screens.
create index if not exists business_members_user_business_idx on public.business_members(user_id, business_id);
create index if not exists businesses_created_by_idx on public.businesses(created_by);
create index if not exists customers_business_created_idx on public.customers(business_id, created_at desc);
create index if not exists customers_user_id_idx on public.customers(user_id) where user_id is not null;
create index if not exists device_commands_business_device_status_idx on public.device_commands(business_id, device_id, command_status, requested_at);
create index if not exists device_commands_requested_by_idx on public.device_commands(requested_by);
create index if not exists device_commands_session_business_idx on public.device_commands(session_id, business_id) where session_id is not null;
create index if not exists device_pairing_codes_created_by_idx on public.device_pairing_codes(created_by);
create index if not exists expenses_business_date_idx on public.expenses(business_id, expense_date desc);
create index if not exists inventory_items_business_created_idx on public.inventory_items(business_id, created_at);
create index if not exists memberships_customer_id_idx on public.memberships(customer_id);
create index if not exists memberships_business_created_idx on public.memberships(business_id, created_at desc);
create index if not exists sessions_customer_id_idx on public.sessions(customer_id) where customer_id is not null;
create index if not exists sessions_station_id_idx on public.sessions(station_id);
create index if not exists sessions_business_status_idx on public.sessions(business_id, session_status);
create index if not exists stations_business_created_idx on public.stations(business_id, created_at);
create index if not exists transactions_customer_id_idx on public.transactions(customer_id) where customer_id is not null;
create index if not exists transactions_business_time_idx on public.transactions(business_id, tx_time desc);
create index if not exists app_settings_business_id_idx on public.app_settings(business_id);
