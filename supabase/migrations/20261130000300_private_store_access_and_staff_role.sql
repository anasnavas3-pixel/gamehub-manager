
create unique index if not exists business_members_one_store_per_user
  on public.business_members(user_id);

create table if not exists private.store_invites (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  role text not null check (role in ('manager','staff')),
  code_hash bytea not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  redeemed_by uuid references auth.users(id) on delete set null,
  redeemed_at timestamptz
);
revoke all on private.store_invites from public, anon, authenticated;
grant usage on schema private to authenticated;
alter table private.store_invites enable row level security;

create or replace function public.create_store_invite(target_business_id uuid, invite_role text, ttl_hours integer default 72)
returns text language plpgsql security definer set search_path = '' as $$
declare new_code text; current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then raise exception 'Sign in is required'; end if;
  if invite_role not in ('manager','staff') then raise exception 'Only manager or staff invitations are supported'; end if;
  if ttl_hours < 1 or ttl_hours > 168 then raise exception 'Invite expiry must be between 1 and 168 hours'; end if;
  if invite_role = 'manager' and not private.has_business_role(target_business_id, array['owner']::text[]) then
    raise exception 'Only the store owner can invite a manager';
  end if;
  if invite_role = 'staff' and not private.has_business_role(target_business_id, array['owner','manager']::text[]) then
    raise exception 'Only the owner or manager can invite staff';
  end if;
  new_code := upper(encode(extensions.gen_random_bytes(18), 'hex'));
  insert into private.store_invites(business_id, role, code_hash, created_by, expires_at)
  values (target_business_id, invite_role, extensions.digest(convert_to(new_code, 'UTF8'), 'sha256'), current_user_id, now() + make_interval(hours => ttl_hours));
  return new_code;
end; $$;

create or replace function public.redeem_store_invite(invite_code text)
returns table(joined_business_id uuid, joined_role text)
language plpgsql security definer set search_path = '' as $$
declare current_user_id uuid := (select auth.uid()); invite_row private.store_invites%rowtype;
begin
  if current_user_id is null then raise exception 'Sign in is required'; end if;
  if invite_code is null or length(trim(invite_code)) < 20 then raise exception 'Enter a valid store invitation code'; end if;
  if exists (select 1 from public.business_members bm where bm.user_id = current_user_id) then
    raise exception 'This account is already linked to a store. One account can access only one store.';
  end if;
  select * into invite_row from private.store_invites si
  where si.code_hash = extensions.digest(convert_to(upper(trim(invite_code)), 'UTF8'), 'sha256')
    and si.redeemed_at is null and si.expires_at > now() for update;
  if not found then raise exception 'Invitation code is invalid, expired, or already used'; end if;
  insert into public.business_members(business_id, user_id, role) values (invite_row.business_id, current_user_id, invite_row.role);
  update private.store_invites set redeemed_by = current_user_id, redeemed_at = now() where id = invite_row.id;
  return query select invite_row.business_id, invite_row.role;
end; $$;

create or replace function public.create_business_for_current_user(business_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_business_id uuid; current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then raise exception 'You must be logged in'; end if;
  if exists (select 1 from public.business_members bm where bm.user_id = current_user_id) then
    raise exception 'This account is already linked to a store. One account can access only one store.';
  end if;
  insert into public.businesses(name, created_by)
  values (coalesce(nullif(trim(business_name), ''), 'GameHub Store'), current_user_id)
  returning id into new_business_id;
  insert into public.business_members(business_id, user_id, role) values (new_business_id, current_user_id, 'owner');
  return new_business_id;
end; $$;

revoke all on function public.create_store_invite(uuid,text,integer) from public, anon;
revoke all on function public.redeem_store_invite(text) from public, anon;
revoke all on function public.create_business_for_current_user(text) from public, anon;
grant execute on function public.create_store_invite(uuid,text,integer) to authenticated;
grant execute on function public.redeem_store_invite(text) to authenticated;
grant execute on function public.create_business_for_current_user(text) to authenticated;

create policy "Staff can view stations" on public.stations for select to authenticated
  using (private.has_business_role(business_id, array['staff']::text[]));
create policy "Staff can view sessions" on public.sessions for select to authenticated
  using (private.has_business_role(business_id, array['staff']::text[]));
create policy "Staff can start sessions" on public.sessions for insert to authenticated
  with check (private.has_business_role(business_id, array['staff']::text[]));
create policy "Staff can update sessions" on public.sessions for update to authenticated
  using (private.has_business_role(business_id, array['staff']::text[]))
  with check (private.has_business_role(business_id, array['staff']::text[]));
create policy "Staff can view customers" on public.customers for select to authenticated
  using (private.has_business_role(business_id, array['staff']::text[]));
create policy "Staff can view transactions" on public.transactions for select to authenticated
  using (private.has_business_role(business_id, array['staff']::text[]));
create policy "Staff role can create transactions" on public.transactions for insert to authenticated
  with check (private.has_business_role(business_id, array['staff']::text[]));
