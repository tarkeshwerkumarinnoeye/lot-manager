-- Vehicle Lot Management MVP - Supabase PostgreSQL migration
-- Review and test in a development project before using real customer data.
begin;

create extension if not exists btree_gist with schema extensions;

create type public.lot_member_role as enum ('MANAGER','OWNER');
create type public.membership_status as enum ('PENDING','ACTIVE','REJECTED','REMOVED');
create type public.lot_vehicle_status as enum ('PENDING','APPROVED','REJECTED','REMOVED');
create type public.booking_source_type as enum ('LOT','INDEPENDENT','OWNER_BLOCK');
create type public.booking_status as enum ('ACTIVE','CANCELLED');

-- Core records
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lots (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lot_settings (
  lot_id uuid primary key references public.lots(id) on delete cascade,
  owners_can_view_other_vehicle_availability boolean not null default false,
  owners_can_view_other_owner_identity boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lot_memberships (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.lots(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.lot_member_role not null default 'OWNER',
  status public.membership_status not null default 'PENDING',
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  unique(lot_id,user_id)
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  registration_number text not null,
  registration_number_normalized text generated always as
    (upper(regexp_replace(trim(registration_number),'[^A-Za-z0-9]','','g'))) stored,
  vehicle_type text not null,
  make text,
  model text,
  color text,
  seat_count integer check (seat_count is null or seat_count > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (length(trim(registration_number)) between 3 and 24),
  check (length(trim(vehicle_type)) between 2 and 60),
  unique(registration_number_normalized)
);

create table public.lot_vehicles (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.lots(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id),
  status public.lot_vehicle_status not null default 'PENDING',
  submitted_by uuid not null references public.profiles(id),
  reviewed_by uuid references public.profiles(id),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique(lot_id,vehicle_id)
);

create table public.member_permissions (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.lots(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  can_view_other_vehicle_availability boolean,
  can_view_other_owner_identity boolean,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  unique(lot_id,user_id)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  source_type public.booking_source_type not null,
  lot_id uuid references public.lots(id),
  created_by uuid not null references public.profiles(id),
  start_date date not null,
  end_date date not null,
  status public.booking_status not null default 'ACTIVE',
  customer_name text,
  customer_phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  cancelled_at timestamptz,
  check(end_date >= start_date),
  check((source_type='LOT' and lot_id is not null) or
        (source_type in ('INDEPENDENT','OWNER_BLOCK') and lot_id is null))
);

-- Canonical global availability ledger: one row per booked vehicle.
create table public.vehicle_reservations (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id),
  booking_id uuid not null references public.bookings(id),
  booking_period daterange not null,
  status public.booking_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  unique(vehicle_id,booking_id),
  check(not isempty(booking_period) and not lower_inf(booking_period)
    and not upper_inf(booking_period) and lower_inc(booking_period)
    and not upper_inc(booking_period))
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lot_id uuid references public.lots(id) on delete set null,
  booking_id uuid references public.bookings(id) on delete set null,
  notification_type text not null,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Indexes and database-level overlap protection
create index lot_memberships_user_status_idx on public.lot_memberships(user_id,status);
create index lot_memberships_lot_status_idx on public.lot_memberships(lot_id,status);
create index vehicles_owner_idx on public.vehicles(owner_id);
create index lot_vehicles_vehicle_idx on public.lot_vehicles(vehicle_id);
create index lot_vehicles_lot_status_idx on public.lot_vehicles(lot_id,status);
create index bookings_lot_dates_idx on public.bookings(lot_id,start_date,end_date) where status='ACTIVE';
create index bookings_creator_idx on public.bookings(created_by,created_at desc);
create index reservations_booking_idx on public.vehicle_reservations(booking_id);
create index notifications_user_unread_idx on public.notifications(user_id,created_at desc) where read_at is null;
alter table public.vehicle_reservations add constraint prevent_vehicle_double_booking
  exclude using gist(vehicle_id with =, booking_period with &&) where(status='ACTIVE');

-- Common updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path=''
as $$ begin new.updated_at := now(); return new; end; $$;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger lots_updated before update on public.lots for each row execute function public.set_updated_at();
create trigger lot_settings_updated before update on public.lot_settings for each row execute function public.set_updated_at();
create trigger vehicles_updated before update on public.vehicles for each row execute function public.set_updated_at();
create trigger bookings_updated before update on public.bookings for each row execute function public.set_updated_at();

-- Create profile after Supabase Auth signup
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path=''
as $$ begin
  insert into public.profiles(id,full_name,phone)
  values(new.id,nullif(trim(new.raw_user_meta_data->>'full_name'),''),nullif(trim(new.phone),''))
  on conflict(id) do nothing;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

-- Backfill profiles if this migration is applied after users already exist.
insert into public.profiles(id,full_name,phone)
select id, nullif(trim(raw_user_meta_data->>'full_name'), ''), nullif(trim(phone), '')
from auth.users
on conflict(id) do nothing;

-- RLS-safe membership helpers. Fixed search_path is important for SECURITY DEFINER.
create or replace function public.is_lot_manager(p_lot_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.lot_memberships lm
  where lm.lot_id=p_lot_id and lm.user_id=(select auth.uid())
  and lm.role='MANAGER' and lm.status='ACTIVE'); $$;

create or replace function public.is_active_lot_member(p_lot_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.lot_memberships lm
  where lm.lot_id=p_lot_id and lm.user_id=(select auth.uid()) and lm.status='ACTIVE'); $$;

-- Enable RLS everywhere
alter table public.profiles enable row level security;
alter table public.lots enable row level security;
alter table public.lot_settings enable row level security;
alter table public.lot_memberships enable row level security;
alter table public.vehicles enable row level security;
alter table public.lot_vehicles enable row level security;
alter table public.member_permissions enable row level security;
alter table public.bookings enable row level security;
alter table public.vehicle_reservations enable row level security;
alter table public.notifications enable row level security;

-- Profiles: own row only
create policy profile_read_self on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy profile_update_self on public.profiles for update to authenticated
  using(id=(select auth.uid())) with check(id=(select auth.uid()));

-- Lots and settings
create policy lots_read_members on public.lots for select to authenticated using(public.is_active_lot_member(id));
create policy lots_create_self on public.lots for insert to authenticated with check(created_by=(select auth.uid()));
create policy lots_update_manager on public.lots for update to authenticated
  using(public.is_lot_manager(id)) with check(public.is_lot_manager(id));
create policy lot_settings_read_members on public.lot_settings for select to authenticated using(public.is_active_lot_member(lot_id));
create policy lot_settings_insert_manager on public.lot_settings for insert to authenticated with check(public.is_lot_manager(lot_id));
create policy lot_settings_update_manager on public.lot_settings for update to authenticated
  using(public.is_lot_manager(lot_id)) with check(public.is_lot_manager(lot_id));

-- Memberships: own request or manager view/review
create policy memberships_read_self_or_manager on public.lot_memberships for select to authenticated
  using(user_id=(select auth.uid()) or public.is_lot_manager(lot_id));
create policy memberships_request_self on public.lot_memberships for insert to authenticated
  with check(user_id=(select auth.uid()) and role='OWNER' and status='PENDING');
-- Membership approvals are performed only through review_lot_membership().

-- Vehicles: owner access, manager can read approved lot vehicles
create policy vehicles_read_owner_or_manager on public.vehicles for select to authenticated using(
  owner_id=(select auth.uid()) or exists(select 1 from public.lot_vehicles lv
    where lv.vehicle_id=vehicles.id and lv.status='APPROVED' and public.is_lot_manager(lv.lot_id)));
create policy vehicles_insert_owner on public.vehicles for insert to authenticated with check(owner_id=(select auth.uid()));
create policy vehicles_update_owner on public.vehicles for update to authenticated
  using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy vehicles_delete_owner on public.vehicles for delete to authenticated using(owner_id=(select auth.uid()));

-- Vehicle-to-lot submissions
create policy lot_vehicles_read_related on public.lot_vehicles for select to authenticated using(
  submitted_by=(select auth.uid()) or public.is_lot_manager(lot_id) or exists(
    select 1 from public.vehicles v where v.id=lot_vehicles.vehicle_id and v.owner_id=(select auth.uid())));
create policy lot_vehicles_submit_owner on public.lot_vehicles for insert to authenticated with check(
  submitted_by=(select auth.uid()) and status='PENDING' and public.is_active_lot_member(lot_id)
  and exists(select 1 from public.vehicles v where v.id=lot_vehicles.vehicle_id and v.owner_id=(select auth.uid())));
-- Vehicle approvals are performed only through review_lot_vehicle().

-- Individual permission overrides
create policy member_permissions_read_self_or_manager on public.member_permissions for select to authenticated
  using(user_id=(select auth.uid()) or public.is_lot_manager(lot_id));
create policy member_permissions_insert_manager on public.member_permissions for insert to authenticated with check(public.is_lot_manager(lot_id));
create policy member_permissions_update_manager on public.member_permissions for update to authenticated
  using(public.is_lot_manager(lot_id)) with check(public.is_lot_manager(lot_id));
create policy member_permissions_delete_manager on public.member_permissions for delete to authenticated using(public.is_lot_manager(lot_id));

-- Booking details are private to the creator; no direct client writes.
create policy bookings_read_creator on public.bookings for select to authenticated using(created_by=(select auth.uid()));

-- Reservations can be read by the vehicle owner or manager of an approved lot.
-- No direct client writes; use the transactional RPCs below.
create policy reservations_read_owner_or_manager on public.vehicle_reservations for select to authenticated using(
  exists(select 1 from public.vehicles v where v.id=vehicle_reservations.vehicle_id and v.owner_id=(select auth.uid()))
  or exists(select 1 from public.lot_vehicles lv where lv.vehicle_id=vehicle_reservations.vehicle_id
    and lv.status='APPROVED' and public.is_lot_manager(lv.lot_id)));

create policy notifications_read_self on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy notifications_update_self on public.notifications for update to authenticated
  using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

-- Create a lot and its manager membership/settings atomically
create or replace function public.create_lot(p_name text)
returns uuid language plpgsql security definer set search_path=''
as $$ declare v_uid uuid:=auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_name is null or length(trim(p_name)) not between 2 and 120 then raise exception 'Invalid lot name'; end if;
  insert into public.lots(name,created_by) values(trim(p_name),v_uid) returning id into v_id;
  insert into public.lot_memberships(lot_id,user_id,role,status,reviewed_at,reviewed_by)
    values(v_id,v_uid,'MANAGER','ACTIVE',now(),v_uid);
  insert into public.lot_settings(lot_id) values(v_id);
  return v_id;
end; $$;

create or replace function public.request_to_join_lot(p_lot_id uuid)
returns uuid language plpgsql security definer set search_path=''
as $$ declare v_uid uuid:=auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not exists(select 1 from public.lots where id=p_lot_id) then raise exception 'Lot not found'; end if;
  insert into public.lot_memberships(lot_id,user_id,role,status)
    values(p_lot_id,v_uid,'OWNER','PENDING')
    on conflict(lot_id,user_id) do update set status='PENDING',requested_at=now(),reviewed_at=null,reviewed_by=null
    where public.lot_memberships.status in ('REJECTED','REMOVED')
    returning id into v_id;
  if v_id is null then select id into v_id from public.lot_memberships where lot_id=p_lot_id and user_id=v_uid; end if;
  return v_id;
end; $$;

create or replace function public.review_lot_membership(p_membership_id uuid,p_approve boolean)
returns void language plpgsql security definer set search_path=''
as $$ declare v_lot uuid;
begin
  select lot_id into v_lot from public.lot_memberships where id=p_membership_id for update;
  if v_lot is null or not public.is_lot_manager(v_lot) then raise exception 'Not authorized' using errcode='42501'; end if;
  update public.lot_memberships set status=case when p_approve then 'ACTIVE'::public.membership_status else 'REJECTED'::public.membership_status end,
    reviewed_at=now(),reviewed_by=auth.uid() where id=p_membership_id and role='OWNER' and status='PENDING';
  if not found then raise exception 'Membership is not pending'; end if;
end; $$;

create or replace function public.submit_vehicle_to_lot(p_lot_id uuid,p_vehicle_id uuid)
returns uuid language plpgsql security definer set search_path=''
as $$ declare v_uid uuid:=auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not public.is_active_lot_member(p_lot_id) then raise exception 'Active lot membership required'; end if;
  if not exists(select 1 from public.vehicles where id=p_vehicle_id and owner_id=v_uid) then raise exception 'Only your own vehicle can be submitted' using errcode='42501'; end if;
  insert into public.lot_vehicles(lot_id,vehicle_id,submitted_by,status) values(p_lot_id,p_vehicle_id,v_uid,'PENDING')
    on conflict(lot_id,vehicle_id) do update set status='PENDING',submitted_by=v_uid,submitted_at=now(),reviewed_by=null,reviewed_at=null
    where public.lot_vehicles.status in ('REJECTED','REMOVED') returning id into v_id;
  if v_id is null then select id into v_id from public.lot_vehicles where lot_id=p_lot_id and vehicle_id=p_vehicle_id; end if;
  return v_id;
end; $$;

create or replace function public.review_lot_vehicle(p_lot_vehicle_id uuid,p_approve boolean)
returns void language plpgsql security definer set search_path=''
as $$ declare v_lot uuid;
begin
  select lot_id into v_lot from public.lot_vehicles where id=p_lot_vehicle_id for update;
  if v_lot is null or not public.is_lot_manager(v_lot) then raise exception 'Not authorized' using errcode='42501'; end if;
  update public.lot_vehicles set status=case when p_approve then 'APPROVED'::public.lot_vehicle_status else 'REJECTED'::public.lot_vehicle_status end,
    reviewed_by=auth.uid(),reviewed_at=now() where id=p_lot_vehicle_id and status='PENDING';
  if not found then raise exception 'Vehicle submission is not pending'; end if;
end; $$;

-- Create lot booking + all vehicle reservations in one transaction.
create or replace function public.create_lot_booking(
  p_lot_id uuid,p_vehicle_ids uuid[],p_start_date date,p_end_date date,
  p_customer_name text default null,p_customer_phone text default null,p_notes text default null)
returns uuid language plpgsql security definer set search_path=''
as $$ declare v_uid uuid:=auth.uid(); v_booking uuid; v_vehicle uuid; v_period daterange;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not public.is_lot_manager(p_lot_id) then raise exception 'Active lot manager required' using errcode='42501'; end if;
  if p_start_date is null or p_end_date is null or p_end_date<p_start_date then raise exception 'Invalid date range'; end if;
  if p_vehicle_ids is null or cardinality(p_vehicle_ids)=0 then raise exception 'Select at least one vehicle'; end if;
  if cardinality(p_vehicle_ids)<>(select count(distinct x) from unnest(p_vehicle_ids) as t(x)) then raise exception 'Duplicate vehicle IDs'; end if;
  if exists(select 1 from unnest(p_vehicle_ids) as requested(id) where not exists(
    select 1 from public.lot_vehicles lv where lv.lot_id=p_lot_id and lv.vehicle_id=requested.id and lv.status='APPROVED'))
    then raise exception 'Every vehicle must be approved in this lot'; end if;
  v_period:=daterange(p_start_date,p_end_date+1,'[)');
  insert into public.bookings(source_type,lot_id,created_by,start_date,end_date,customer_name,customer_phone,notes)
    values('LOT',p_lot_id,v_uid,p_start_date,p_end_date,nullif(trim(p_customer_name),''),nullif(trim(p_customer_phone),''),nullif(trim(p_notes),''))
    returning id into v_booking;
  foreach v_vehicle in array p_vehicle_ids loop
    insert into public.vehicle_reservations(vehicle_id,booking_id,booking_period,status)
      values(v_vehicle,v_booking,v_period,'ACTIVE');
  end loop;
  return v_booking;
end; $$;

create or replace function public.create_independent_booking(
  p_vehicle_id uuid,p_start_date date,p_end_date date,p_customer_name text default null,
  p_customer_phone text default null,p_notes text default null)
returns uuid language plpgsql security definer set search_path=''
as $$ declare v_uid uuid:=auth.uid(); v_booking uuid;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not exists(select 1 from public.vehicles where id=p_vehicle_id and owner_id=v_uid) then raise exception 'Only your own vehicle can be booked' using errcode='42501'; end if;
  if p_start_date is null or p_end_date is null or p_end_date<p_start_date then raise exception 'Invalid date range'; end if;
  insert into public.bookings(source_type,created_by,start_date,end_date,customer_name,customer_phone,notes)
    values('INDEPENDENT',v_uid,p_start_date,p_end_date,nullif(trim(p_customer_name),''),nullif(trim(p_customer_phone),''),nullif(trim(p_notes),'')) returning id into v_booking;
  insert into public.vehicle_reservations(vehicle_id,booking_id,booking_period,status)
    values(p_vehicle_id,v_booking,daterange(p_start_date,p_end_date+1,'[)'),'ACTIVE');
  insert into public.notifications(user_id,lot_id,booking_id,notification_type,title,body)
    select distinct lm.user_id,lv.lot_id,v_booking,'INDEPENDENT_BOOKING','Vehicle availability changed',
      'A vehicle in your lot has been marked unavailable.'
    from public.lot_vehicles lv join public.lot_memberships lm on lm.lot_id=lv.lot_id
      and lm.role='MANAGER' and lm.status='ACTIVE'
    where lv.vehicle_id=p_vehicle_id and lv.status='APPROVED';
  return v_booking;
end; $$;

create or replace function public.create_owner_block(p_vehicle_id uuid,p_start_date date,p_end_date date,p_notes text default null)
returns uuid language plpgsql security definer set search_path=''
as $$ declare v_uid uuid:=auth.uid(); v_booking uuid;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not exists(select 1 from public.vehicles where id=p_vehicle_id and owner_id=v_uid) then raise exception 'Only your own vehicle can be blocked' using errcode='42501'; end if;
  if p_start_date is null or p_end_date is null or p_end_date<p_start_date then raise exception 'Invalid date range'; end if;
  insert into public.bookings(source_type,created_by,start_date,end_date,notes)
    values('OWNER_BLOCK',v_uid,p_start_date,p_end_date,nullif(trim(p_notes),'')) returning id into v_booking;
  insert into public.vehicle_reservations(vehicle_id,booking_id,booking_period,status)
    values(p_vehicle_id,v_booking,daterange(p_start_date,p_end_date+1,'[)'),'ACTIVE');
  insert into public.notifications(user_id,lot_id,booking_id,notification_type,title,body)
    select distinct lm.user_id,lv.lot_id,v_booking,'OWNER_BLOCK','Vehicle availability changed',
      'A vehicle in your lot has been marked unavailable.'
    from public.lot_vehicles lv join public.lot_memberships lm on lm.lot_id=lv.lot_id
      and lm.role='MANAGER' and lm.status='ACTIVE'
    where lv.vehicle_id=p_vehicle_id and lv.status='APPROVED';
  return v_booking;
end; $$;

create or replace function public.cancel_booking(p_booking_id uuid)
returns void language plpgsql security definer set search_path=''
as $$ declare v_booking public.bookings%rowtype;
begin
  select * into v_booking from public.bookings where id=p_booking_id for update;
  if not found then raise exception 'Booking not found'; end if;
  if v_booking.created_by<>auth.uid() then raise exception 'Only the booking creator can cancel' using errcode='42501'; end if;
  if v_booking.status<>'ACTIVE' then raise exception 'Booking is already cancelled'; end if;
  update public.bookings set status='CANCELLED',cancelled_at=now() where id=p_booking_id;
  update public.vehicle_reservations set status='CANCELLED' where booking_id=p_booking_id and status='ACTIVE';
  if v_booking.source_type in ('INDEPENDENT','OWNER_BLOCK') then
    insert into public.notifications(user_id,lot_id,booking_id,notification_type,title,body)
      select distinct lm.user_id,lv.lot_id,p_booking_id,'OWNER_RESERVATION_CANCELLED','Vehicle availability changed',
        'A vehicle in your lot may be available again.'
      from public.vehicle_reservations vr join public.lot_vehicles lv on lv.vehicle_id=vr.vehicle_id and lv.status='APPROVED'
      join public.lot_memberships lm on lm.lot_id=lv.lot_id and lm.role='MANAGER' and lm.status='ACTIVE'
      where vr.booking_id=p_booking_id;
  end if;
end; $$;

-- Safe, limited availability response; never returns customer information.
create or replace function public.get_vehicle_availability(p_lot_id uuid,p_start_date date,p_end_date date)
returns table(vehicle_id uuid,booking_start date,booking_end_inclusive date,reservation_status public.booking_status)
language plpgsql stable security definer set search_path=''
as $$ begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_end_date<p_start_date then raise exception 'Invalid date range'; end if;
  if not public.is_active_lot_member(p_lot_id) then raise exception 'Active lot membership required' using errcode='42501'; end if;
  return query select vr.vehicle_id,lower(vr.booking_period),upper(vr.booking_period)-1,vr.status
  from public.vehicle_reservations vr join public.lot_vehicles lv on lv.vehicle_id=vr.vehicle_id
    and lv.lot_id=p_lot_id and lv.status='APPROVED'
  where vr.status='ACTIVE'
    and vr.booking_period && daterange(p_start_date,p_end_date+1,'[)')
    and (public.is_lot_manager(p_lot_id)
      or exists(select 1 from public.vehicles v where v.id=vr.vehicle_id and v.owner_id=auth.uid())
      or coalesce((select mp.can_view_other_vehicle_availability from public.member_permissions mp
        where mp.lot_id=p_lot_id and mp.user_id=auth.uid()),
        (select ls.owners_can_view_other_vehicle_availability from public.lot_settings ls where ls.lot_id=p_lot_id),false));
end; $$;

-- Restrict this migration's RPCs to authenticated sessions. Avoid changing
-- execute privileges on unrelated functions that may already exist in public.
revoke all on function public.set_updated_at() from public,anon,authenticated;
revoke all on function public.handle_new_auth_user() from public,anon,authenticated;
revoke all on function public.is_lot_manager(uuid) from public,anon;
revoke all on function public.is_active_lot_member(uuid) from public,anon;
revoke all on function public.create_lot(text) from public,anon;
revoke all on function public.request_to_join_lot(uuid) from public,anon;
revoke all on function public.review_lot_membership(uuid,boolean) from public,anon;
revoke all on function public.submit_vehicle_to_lot(uuid,uuid) from public,anon;
revoke all on function public.review_lot_vehicle(uuid,boolean) from public,anon;
revoke all on function public.create_lot_booking(uuid,uuid[],date,date,text,text,text) from public,anon;
revoke all on function public.create_independent_booking(uuid,date,date,text,text,text) from public,anon;
revoke all on function public.create_owner_block(uuid,date,date,text) from public,anon;
revoke all on function public.cancel_booking(uuid) from public,anon;
revoke all on function public.get_vehicle_availability(uuid,date,date) from public,anon;
grant execute on function public.is_lot_manager(uuid) to authenticated;
grant execute on function public.is_active_lot_member(uuid) to authenticated;
grant execute on function public.create_lot(text) to authenticated;
grant execute on function public.request_to_join_lot(uuid) to authenticated;
grant execute on function public.review_lot_membership(uuid,boolean) to authenticated;
grant execute on function public.submit_vehicle_to_lot(uuid,uuid) to authenticated;
grant execute on function public.review_lot_vehicle(uuid,boolean) to authenticated;
grant execute on function public.create_lot_booking(uuid,uuid[],date,date,text,text,text) to authenticated;
grant execute on function public.create_independent_booking(uuid,date,date,text,text,text) to authenticated;
grant execute on function public.create_owner_block(uuid,date,date,text) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.get_vehicle_availability(uuid,date,date) to authenticated;

-- Table privileges; RLS still governs row access. No direct client writes for bookings/reservations.
grant usage on schema public to authenticated;
grant select,update on public.profiles to authenticated;
grant select,insert,update on public.lots to authenticated;
grant select,insert,update on public.lot_settings to authenticated;
grant select,insert on public.lot_memberships to authenticated;
grant select,insert,update,delete on public.vehicles to authenticated;
grant select,insert on public.lot_vehicles to authenticated;
grant select,insert,update,delete on public.member_permissions to authenticated;
grant select on public.bookings to authenticated;
grant select on public.vehicle_reservations to authenticated;
grant select on public.notifications to authenticated;
grant update(read_at) on public.notifications to authenticated;

commit;
