-- ==========================================================================
-- Mawid: security hardening + bilingual clinic profile
-- Run after schema.sql, schema_update_policies.sql and schema_availability.sql.
--
-- Fixes:
--   1. Admin was a hard-coded personal email. Now: app_metadata.role = 'admin'
--      (only the service role can set app_metadata, so users can't grant it).
--   2. Anyone could insert a clinic row and become a "clinic". Now admin-only.
--   3. Anyone could insert appointments for any patient. Now patient_id must be
--      yours (or null for guest bookings), and new bookings are always 'pending'.
--   4. Patients couldn't read their own appointments. Now they can, and they can
--      cancel them (and nothing else).
--   5. Double booking: the "is this slot free?" check couldn't see other people's
--      bookings under RLS. Now a unique index enforces it, and get_booked_times()
--      returns taken times without exposing who booked them.
--   6. Clinics could edit their own rating, email or visibility. A trigger now
--      blocks those columns for non-admins.
-- ==========================================================================

-- 1. Admin helper ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- To make someone admin (SQL editor, service role):
--   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = '<admin email>';

-- 2. Bilingual profile columns -------------------------------------------------
alter table clinics
  add column if not exists name_ar text,
  add column if not exists doctor_name text,
  add column if not exists doctor_name_ar text,
  add column if not exists bio_ar text,
  add column if not exists address_ar text,
  add column if not exists fee_egp integer check (fee_egp is null or fee_egp >= 0),
  add column if not exists rating numeric(2,1) check (rating is null or rating between 0 and 5),
  add column if not exists reviews_count integer default 0,
  add column if not exists years_experience integer;

-- 3. Replace policies that used the hard-coded email ---------------------------
drop policy if exists "Admin has full access to clinics" on clinics;
drop policy if exists "Admin has full access to patients" on patients;
drop policy if exists "Admin has full access to appointments" on appointments;
drop policy if exists "Public can register as clinic" on clinics;
drop policy if exists "Public can register as patient" on patients;
drop policy if exists "Public can book appointments" on appointments;

create policy "Admin manages clinics" on clinics for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin manages patients" on patients for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin manages appointments" on appointments for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin manages schedules" on clinic_schedules for all using (public.is_admin()) with check (public.is_admin());
create policy "Admin manages time off" on unavailable_slots for all using (public.is_admin()) with check (public.is_admin());

-- Patients create only their own profile row.
create policy "Users create their own patient profile" on patients
  for insert with check ((select auth.jwt() ->> 'email') = email);

-- 4. Appointments --------------------------------------------------------------
create policy "Anyone can request a booking" on appointments
  for insert with check (
    status = 'pending'
    and exists (select 1 from clinics c where c.id = clinic_id and c.is_active)
    and (
      patient_id is null
      or patient_id in (select p.id from patients p where p.email = (select auth.jwt() ->> 'email'))
    )
  );

create policy "Patients read their own appointments" on appointments
  for select using (
    patient_id in (select p.id from patients p where p.email = (select auth.jwt() ->> 'email'))
  );

create policy "Patients cancel their own appointments" on appointments
  for update
  using (patient_id in (select p.id from patients p where p.email = (select auth.jwt() ->> 'email')))
  with check (status = 'cancelled');

-- 5. No double booking -----------------------------------------------------------
create unique index if not exists appointments_one_active_per_slot
  on appointments (clinic_id, date, time)
  where status <> 'cancelled';

create or replace function public.get_booked_times(p_clinic_id uuid, p_date date)
returns setof time
language sql stable security definer
set search_path = public
as $$
  select a.time from appointments a
  where a.clinic_id = p_clinic_id and a.date = p_date and a.status <> 'cancelled';
$$;

revoke all on function public.get_booked_times(uuid, date) from public;
grant execute on function public.get_booked_times(uuid, date) to anon, authenticated;

-- 6. Clinics can't edit protected columns ---------------------------------------
create or replace function public.protect_clinic_columns()
returns trigger
language plpgsql
as $$
begin
  if not public.is_admin() then
    if new.email is distinct from old.email
       or new.is_active is distinct from old.is_active
       or new.rating is distinct from old.rating
       or new.reviews_count is distinct from old.reviews_count then
      raise exception 'Only an admin can change email, visibility or ratings';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_clinic_columns on clinics;
create trigger protect_clinic_columns before update on clinics
  for each row execute function public.protect_clinic_columns();
