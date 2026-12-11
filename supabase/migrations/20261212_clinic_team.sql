-- ==========================================================================
-- Mawid: clinic teams, a doctor and their assistants.
--
-- The account whose email is on the clinic (clinics.email) is the doctor. The
-- doctor adds assistants by email; an assistant signs up with that email and
-- lands on the same clinic dashboard.
--   Doctor:    everything for the clinic, plus weekly hours, profile and team.
--   Assistant: bookings and time off only.
-- Policies ask two SECURITY DEFINER helpers who the caller is, so they never
-- need read access to clinics or clinic_staff themselves.
-- ==========================================================================

create table if not exists public.clinic_staff (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  email text not null,
  name text not null,
  role text not null default 'assistant' check (role in ('doctor', 'assistant')),
  created_at timestamptz not null default now(),
  constraint clinic_staff_email_lower check (email = lower(email))
);
-- One clinic per person: an email can be on one team only.
create unique index if not exists clinic_staff_email_key on public.clinic_staff (email);
create index if not exists clinic_staff_clinic_idx on public.clinic_staff (clinic_id);
alter table public.clinic_staff enable row level security;

-- Tidy the row, and keep clinic owners off other teams.
create or replace function public.check_clinic_staff()
returns trigger
language plpgsql security definer
set search_path = public
as $fn$
begin
  new.email := lower(trim(new.email));
  new.name := left(trim(new.name), 120);
  if exists (select 1 from clinics c where lower(c.email) = new.email) then
    raise exception 'This email already runs a clinic' using errcode = 'P0001';
  end if;
  return new;
end;
$fn$;

drop trigger if exists check_clinic_staff on public.clinic_staff;
create trigger check_clinic_staff before insert or update on public.clinic_staff
  for each row execute function public.check_clinic_staff();

-- Who is calling: their clinic, and their role in it.
create or replace function public.my_clinic_id()
returns uuid
language sql stable security definer
set search_path = public
as $fn$
  select coalesce(
    (select c.id from clinics c where c.email = (select auth.jwt() ->> 'email') limit 1),
    (select s.clinic_id from clinic_staff s where s.email = lower((select auth.jwt() ->> 'email')) limit 1)
  );
$fn$;

create or replace function public.my_clinic_role()
returns text
language sql stable security definer
set search_path = public
as $fn$
  select case
    when exists (select 1 from clinics c where c.email = (select auth.jwt() ->> 'email')) then 'doctor'
    else (select s.role from clinic_staff s where s.email = lower((select auth.jwt() ->> 'email')) limit 1)
  end;
$fn$;

revoke all on function public.my_clinic_id() from public;
revoke all on function public.my_clinic_role() from public;
grant execute on function public.my_clinic_id() to authenticated;
grant execute on function public.my_clinic_role() to authenticated;

-- Bookings and time off: the whole team.
drop policy if exists "Clinics can manage their own appointments" on appointments;
drop policy if exists "Clinic team manages its appointments" on appointments;
create policy "Clinic team manages its appointments" on appointments
  for all to authenticated
  using (clinic_id = public.my_clinic_id())
  with check (clinic_id = public.my_clinic_id());

drop policy if exists "Clinics can manage their own unavailable slots" on unavailable_slots;
drop policy if exists "Clinic team manages time off" on unavailable_slots;
create policy "Clinic team manages time off" on unavailable_slots
  for all to authenticated
  using (clinic_id = public.my_clinic_id())
  with check (clinic_id = public.my_clinic_id());

-- Weekly hours: the doctor only. (Profile edits already need the clinic's own email.)
drop policy if exists "Clinics can manage their own schedules" on clinic_schedules;
drop policy if exists "Doctor manages weekly hours" on clinic_schedules;
create policy "Doctor manages weekly hours" on clinic_schedules
  for all to authenticated
  using (clinic_id = public.my_clinic_id() and public.my_clinic_role() = 'doctor')
  with check (clinic_id = public.my_clinic_id() and public.my_clinic_role() = 'doctor');

-- The team can read its clinic even while it's hidden from the public.
drop policy if exists "Clinic team reads its clinic" on clinics;
create policy "Clinic team reads its clinic" on clinics
  for select to authenticated
  using (id = public.my_clinic_id());

-- The team list: everyone on it can read it, the doctor adds and removes assistants.
drop policy if exists "Clinic team sees its team" on clinic_staff;
drop policy if exists "Doctor adds assistants" on clinic_staff;
drop policy if exists "Doctor removes assistants" on clinic_staff;
drop policy if exists "Admin manages clinic teams" on clinic_staff;
create policy "Clinic team sees its team" on clinic_staff
  for select to authenticated
  using (clinic_id = public.my_clinic_id());
create policy "Doctor adds assistants" on clinic_staff
  for insert to authenticated
  with check (clinic_id = public.my_clinic_id() and public.my_clinic_role() = 'doctor' and role = 'assistant');
create policy "Doctor removes assistants" on clinic_staff
  for delete to authenticated
  using (clinic_id = public.my_clinic_id() and public.my_clinic_role() = 'doctor' and role = 'assistant');
create policy "Admin manages clinic teams" on clinic_staff
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.clinic_staff to authenticated;

-- Sign-up: team members and clinic owners don't get a patient profile.
create or replace function public.create_patient_profile()
returns trigger
language plpgsql security definer
set search_path = public
as $fn$
begin
  if exists (select 1 from clinic_staff s where s.email = lower(new.email))
     or exists (select 1 from clinics c where lower(c.email) = lower(new.email)) then
    return new;
  end if;
  if coalesce(new.raw_user_meta_data ->> 'role', '') = 'patient'
     and nullif(trim(new.raw_user_meta_data ->> 'full_name'), '') is not null then
    insert into patients (full_name, phone, email)
    values (
      left(trim(new.raw_user_meta_data ->> 'full_name'), 120),
      left(coalesce(trim(new.raw_user_meta_data ->> 'phone'), ''), 30),
      new.email
    )
    on conflict (email) do nothing;
  end if;
  return new;
end;
$fn$;
