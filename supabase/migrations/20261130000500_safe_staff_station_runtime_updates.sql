
create or replace function public.update_station_runtime(
  target_station_id uuid,
  new_status text,
  target_session_id uuid default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare target_business_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Sign in is required'; end if;
  if new_status not in ('occupied','paused','available') then raise exception 'Invalid runtime station status'; end if;
  select s.business_id into target_business_id from public.stations s where s.id = target_station_id;
  if target_business_id is null then raise exception 'Station not found'; end if;
  if not private.has_business_role(target_business_id, array['owner','manager','staff']::text[]) then
    raise exception 'You do not have permission to update this station';
  end if;
  if new_status = 'available' then
    update public.stations set status = 'available', active_session_id = null
    where id = target_station_id and business_id = target_business_id;
  else
    update public.stations set status = new_status, active_session_id = target_session_id
    where id = target_station_id and business_id = target_business_id;
  end if;
end;
$$;
revoke all on function public.update_station_runtime(uuid,text,uuid) from public, anon;
grant execute on function public.update_station_runtime(uuid,text,uuid) to authenticated;
