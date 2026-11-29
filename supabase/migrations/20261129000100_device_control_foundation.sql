-- GameHub device-control foundation. Additive only.
alter table public.stations drop constraint if exists stations_station_type_check;
alter table public.stations add constraint stations_station_type_check
  check (station_type = any (array['pc'::text, 'ps5'::text, 'xbox'::text]));

alter table public.stations
  add constraint stations_id_business_id_key unique (id, business_id);
alter table public.sessions
  add constraint sessions_id_business_id_key unique (id, business_id),
  add column if not exists booked_minutes integer,
  add column if not exists expires_at timestamptz,
  add column if not exists expiry_action text not null default 'manager_confirmation';
alter table public.sessions drop constraint if exists sessions_booked_minutes_check;
alter table public.sessions add constraint sessions_booked_minutes_check
  check (booked_minutes is null or booked_minutes > 0);
alter table public.sessions drop constraint if exists sessions_expiry_action_check;
alter table public.sessions add constraint sessions_expiry_action_check
  check (expiry_action = any (array['lock_session'::text, 'manager_confirmation'::text]));

create table if not exists public.gaming_devices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  station_id uuid not null,
  device_family text not null check (device_family in ('pc', 'ps5', 'xbox')),
  connection_mode text not null default 'wifi' check (connection_mode = 'wifi'),
  control_mode text not null default 'manual' check (control_mode in ('manual', 'automatic')),
  connection_status text not null default 'unknown'
    check (connection_status in ('unknown', 'online', 'offline')),
  device_label text,
  agent_version text,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gaming_devices_automatic_pc_only
    check (device_family = 'pc' or control_mode = 'manual'),
  constraint gaming_devices_id_business_id_key unique (id, business_id),
  constraint gaming_devices_station_id_key unique (station_id),
  constraint gaming_devices_station_business_fk
    foreign key (station_id, business_id)
    references public.stations(id, business_id) on delete cascade
);
create index if not exists gaming_devices_business_id_idx on public.gaming_devices(business_id);
create index if not exists gaming_devices_connection_status_idx
  on public.gaming_devices(business_id, connection_status);

create table if not exists public.device_commands (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  device_id uuid not null,
  session_id uuid,
  command_type text not null check (command_type in (
    'lock_session', 'unlock_session', 'show_expiry_warning',
    'graceful_shutdown', 'request_console_shutdown'
  )),
  command_status text not null default 'queued' check (command_status in (
    'queued', 'claimed', 'acknowledged', 'completed', 'failed', 'cancelled'
  )),
  requested_by uuid references auth.users(id) on delete set null,
  requested_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 minutes'),
  completed_at timestamptz,
  result jsonb not null default '{}'::jsonb,
  idempotency_key text not null unique,
  constraint device_commands_device_business_fk
    foreign key (device_id, business_id)
    references public.gaming_devices(id, business_id) on delete cascade,
  constraint device_commands_session_business_fk
    foreign key (session_id, business_id)
    references public.sessions(id, business_id)
);

-- Pairing challenges and agent credentials are server-only. No Data API access.
create table if not exists public.device_pairing_codes (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.gaming_devices(id) on delete cascade,
  code_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '5 minutes'),
  consumed_at timestamptz
);
create index if not exists device_pairing_codes_device_idx
  on public.device_pairing_codes(device_id, expires_at);

create table if not exists public.device_agent_credentials (
  device_id uuid primary key references public.gaming_devices(id) on delete cascade,
  token_hash text not null unique,
  token_last4 text not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.device_pairing_codes enable row level security;
alter table public.device_agent_credentials enable row level security;
revoke all on public.device_pairing_codes from anon, authenticated;
revoke all on public.device_agent_credentials from anon, authenticated;

create index if not exists device_commands_pending_idx
  on public.device_commands(device_id, requested_at)
  where command_status in ('queued', 'claimed');

alter table public.gaming_devices enable row level security;
alter table public.device_commands enable row level security;
grant select, insert, update, delete on public.gaming_devices to authenticated;
grant select, insert, update on public.device_commands to authenticated;

drop policy if exists "Staff can manage gaming devices" on public.gaming_devices;
create policy "Staff can manage gaming devices" on public.gaming_devices
  for all to authenticated
  using (public.has_business_role(business_id, array['owner', 'manager']))
  with check (public.has_business_role(business_id, array['owner', 'manager']));

drop policy if exists "Staff can read device commands" on public.device_commands;
create policy "Staff can read device commands" on public.device_commands
  for select to authenticated
  using (public.has_business_role(business_id, array['owner', 'manager']));

drop policy if exists "Staff can queue device commands" on public.device_commands;
create policy "Staff can queue device commands" on public.device_commands
  for insert to authenticated
  with check (
    public.has_business_role(business_id, array['owner', 'manager'])
    and requested_by = (select auth.uid())
  );

drop policy if exists "Staff can cancel queued device commands" on public.device_commands;
create policy "Staff can cancel queued device commands" on public.device_commands
  for update to authenticated
  using (
    public.has_business_role(business_id, array['owner', 'manager'])
    and command_status = 'queued'
  )
  with check (
    public.has_business_role(business_id, array['owner', 'manager'])
    and command_status in ('queued', 'cancelled')
  );

comment on table public.gaming_devices is
  'Inventory and connection state for PCs and consoles. Agents authenticate through a server-side pairing endpoint.';
comment on table public.device_commands is
  'Owner/manager command queue. Device agents claim and acknowledge commands through a server-side endpoint.';
