-- ==========================================================================
-- Mawid: booking rules without exposing the patients table.
--
-- The booking policies used to look inside patients to match the signed-in
-- user. Postgres then requires table access to patients for every role that
-- books, including anonymous visitors. Instead, one small SECURITY DEFINER
-- function answers "which patient is signed in?" and nothing else, so anon
-- needs no access to patients at all.
-- ==========================================================================

create or replace function public.current_patient_id()
returns uuid
language sql stable security definer
set search_path = public
as $$
  select p.id from patients p
  where p.email = (select auth.jwt() ->> 'email')
  limit 1;
$$;

revoke all on function public.current_patient_id() from public;
grant execute on function public.current_patient_id() to anon, authenticated;

-- Visitors and patients request bookings; always pending, and only for yourself.
drop policy if exists "Anyone can request a booking" on appointments;
create policy "Anyone can request a booking" on appointments
  for insert with check (
    status = 'pending'
    and exists (select 1 from clinics c where c.id = clinic_id and c.is_active)
    and (patient_id is null or patient_id = public.current_patient_id())
  );

drop policy if exists "Patients read their own appointments" on appointments;
create policy "Patients read their own appointments" on appointments
  for select using (patient_id = public.current_patient_id());

drop policy if exists "Patients cancel their own appointments" on appointments;
create policy "Patients cancel their own appointments" on appointments
  for update
  using (patient_id = public.current_patient_id())
  with check (status = 'cancelled');

-- Undo the earlier workaround if it was applied: anon needs nothing on patients.
revoke select on patients from anon;
