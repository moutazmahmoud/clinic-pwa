-- ==========================================================================
-- Mawid: table privileges for the Data API roles.
--
-- Newer Supabase projects no longer grant anon/authenticated access to new
-- tables automatically, so every request failed with "permission denied".
-- These grants only open the door; row-level security (enabled on every table)
-- still decides which rows each user can see or change.
-- ==========================================================================
grant usage on schema public to anon, authenticated;

-- Visitors: browse clinics and free times, and request a booking as a guest.
grant select on clinics, clinic_schedules, unavailable_slots to anon;
grant insert on appointments to anon;

-- Signed-in users: RLS limits them to their own rows (or their clinic's).
grant select, insert, update, delete on all tables in schema public to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.get_booked_times(uuid, date) to anon, authenticated;
