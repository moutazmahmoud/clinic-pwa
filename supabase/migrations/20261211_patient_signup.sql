-- ==========================================================================
-- Mawid: create the patient profile when the account is created.
--
-- The site used to insert the patients row right after sign-up. When Supabase
-- requires email confirmation (the default), there is no session yet, so RLS
-- rejected that insert and sign-up failed. Now the name and phone travel with
-- the sign-up as user metadata, and this trigger creates the profile inside the
-- database, whether or not the email is confirmed yet.
-- Accounts made without that metadata (clinics, admins) get no patient row.
-- ==========================================================================

create or replace function public.create_patient_profile()
returns trigger
language plpgsql security definer
set search_path = public
as $fn$
begin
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

revoke all on function public.create_patient_profile() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_patient on auth.users;
create trigger on_auth_user_created_patient
  after insert on auth.users
  for each row execute function public.create_patient_profile();
