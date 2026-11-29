-- Keep authorization helpers out of the exposed public Data API schema.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function private.has_business_role(target_business_id uuid, allowed_roles text[])
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (
    select 1 from public.business_members bm
    where bm.business_id = target_business_id
      and bm.user_id = (select auth.uid())
      and bm.role = any(allowed_roles)
  );
$function$;

create or replace function private.is_business_member(target_business uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (
    select 1 from public.business_members bm
    where bm.business_id = target_business
      and bm.user_id = (select auth.uid())
  );
$function$;

revoke all on function private.has_business_role(uuid, text[]) from public, anon;
revoke all on function private.is_business_member(uuid) from public, anon;
grant execute on function private.has_business_role(uuid, text[]) to authenticated, service_role;
grant execute on function private.is_business_member(uuid) to authenticated, service_role;

-- Rewrite all RLS policies to call the non-exposed helpers before dropping public RPCs.
do $block$
declare p record; stmt text; q text; wc text;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (
        coalesce(qual, '') like '%has_business_role(%'
        or coalesce(with_check, '') like '%has_business_role(%'
        or coalesce(qual, '') like '%is_business_member(%'
        or coalesce(with_check, '') like '%is_business_member(%'
      )
  loop
    q := case when p.qual is null then null else
      replace(replace(p.qual, 'has_business_role(', 'private.has_business_role('),
                    'is_business_member(', 'private.is_business_member(') end;
    wc := case when p.with_check is null then null else
      replace(replace(p.with_check, 'has_business_role(', 'private.has_business_role('),
                    'is_business_member(', 'private.is_business_member(') end;
    stmt := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if q is not null then stmt := stmt || format(' using (%s)', q); end if;
    if wc is not null then stmt := stmt || format(' with check (%s)', wc); end if;
    execute stmt;
  end loop;
end
$block$;

drop function public.has_business_role(uuid, text[]);
drop function public.is_business_member(uuid);

create index if not exists device_commands_device_business_idx
  on public.device_commands(device_id, business_id);
create index if not exists gaming_devices_station_business_idx
  on public.gaming_devices(station_id, business_id);
