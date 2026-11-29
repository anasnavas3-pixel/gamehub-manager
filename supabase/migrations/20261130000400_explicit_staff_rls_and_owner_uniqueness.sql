
create unique index if not exists business_members_one_owner_per_store
  on public.business_members(business_id) where role = 'owner';

create index if not exists store_invites_business_id_idx on private.store_invites(business_id);
create index if not exists store_invites_created_by_idx on private.store_invites(created_by);
create index if not exists store_invites_redeemed_by_idx on private.store_invites(redeemed_by);

-- Replace broad session/station policies with explicit action-level grants.
drop policy if exists "Staff can read and manage sessions" on public.sessions;
drop policy if exists "Staff can start sessions" on public.sessions;
drop policy if exists "Staff can update sessions" on public.sessions;
drop policy if exists "Staff can view sessions" on public.sessions;
create policy "Store team can view sessions" on public.sessions for select to authenticated
  using (private.has_business_role(business_id, array['owner','manager','staff']::text[]));
create policy "Store team can start sessions" on public.sessions for insert to authenticated
  with check (private.has_business_role(business_id, array['owner','manager','staff']::text[]));
create policy "Store team can update sessions" on public.sessions for update to authenticated
  using (private.has_business_role(business_id, array['owner','manager','staff']::text[]))
  with check (private.has_business_role(business_id, array['owner','manager','staff']::text[]));
create policy "Managers can delete sessions" on public.sessions for delete to authenticated
  using (private.has_business_role(business_id, array['owner','manager']::text[]));

drop policy if exists "Staff can read and manage stations" on public.stations;
drop policy if exists "Staff can view stations" on public.stations;
create policy "Store team can view stations" on public.stations for select to authenticated
  using (private.has_business_role(business_id, array['owner','manager','staff']::text[]));
create policy "Managers can insert stations" on public.stations for insert to authenticated
  with check (private.has_business_role(business_id, array['owner','manager']::text[]));
create policy "Managers can update stations" on public.stations for update to authenticated
  using (private.has_business_role(business_id, array['owner','manager']::text[]))
  with check (private.has_business_role(business_id, array['owner','manager']::text[]));
create policy "Managers can delete stations" on public.stations for delete to authenticated
  using (private.has_business_role(business_id, array['owner','manager']::text[]));

drop policy if exists "Staff can view customers" on public.customers;
drop policy if exists "Staff can view customers and linked customer sees own" on public.customers;
create policy "Store team and linked customer can view customers" on public.customers for select to authenticated
  using (
    private.has_business_role(business_id, array['owner','manager','staff']::text[])
    or user_id = (select auth.uid())
  );

drop policy if exists "Staff can view transactions" on public.transactions;
drop policy if exists "Staff can view transactions and linked customer sees own" on public.transactions;
create policy "Store team and linked customer can view transactions" on public.transactions for select to authenticated
  using (
    private.has_business_role(business_id, array['owner','manager','staff']::text[])
    or exists (select 1 from public.customers c where c.id = transactions.customer_id and c.user_id = (select auth.uid()))
  );

drop policy if exists "Staff can create transactions" on public.transactions;
drop policy if exists "Staff role can create transactions" on public.transactions;
create policy "Store team can create transactions" on public.transactions for insert to authenticated
  with check (private.has_business_role(business_id, array['owner','manager','staff']::text[]));
