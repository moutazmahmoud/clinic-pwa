# Mawid · clinic booking for Cairo

Mawid (موعد, "appointment") lets patients find a clinic, see the times that are actually free, and book in under a minute. Clinics run their day from one dashboard, and an admin manages the whole network. Fully bilingual: English and Arabic with a proper right-to-left layout.

![Home](docs/screenshots/home.jpg)

## What it does

**Patients**
- Search by doctor name, area and specialty; sort by rating or fee
- Clinic pages with fee, visit length, weekly hours and address
- Live slot picker: closed days, time off and already-booked slots are excluded
- Book as a guest or with an account; booking code, WhatsApp message and calendar file on confirmation
- "My bookings": next visit, history, cancel, book again

**Clinics**
- Today's schedule as a timeline with one-tap confirm, done and no-show
- Bookings for the next 7 days, pending requests and no-show rate
- Full bookings table with filters and search
- Weekly hours, visit length and time off
- Bilingual clinic profile

**Admin**
- Platform stats, bookings by specialty
- Show or hide any clinic, add new clinics

## Stack

| | |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, custom design tokens, self-hosted fonts (Fraunces, Inter, IBM Plex Sans Arabic) |
| Backend | Supabase: Postgres, Auth and row-level security |
| i18n | next-intl, English and Arabic (RTL) |
| PWA | Installable, offline shell via @ducanh2912/next-pwa |

## Architecture

All data access goes through one interface, `lib/data/api.ts`, with two implementations:

- **`lib/data/supabase.ts`**: the real backend. Authorization lives in Postgres row-level security, not in the client.
- **`lib/data/demo.ts`**: an in-browser store seeded with sample data, so the live demo always works without a database. It enforces the same role rules as the real policies.

Demo mode turns on when `NEXT_PUBLIC_DEMO_MODE=1` or when no Supabase keys are set.

### Database security

`supabase/migrations/20261209_security_and_profile.sql` hardens the original schema:

- Admin rights come from `app_metadata.role`, which users can't change themselves
- Only admins can add clinics; patients can only create their own profile
- Bookings are always created as `pending`, and only for yourself or as a guest
- Patients can read and cancel only their own appointments
- A unique index blocks double booking, and `get_booked_times()` returns taken times without exposing who booked them
- A trigger stops clinics from editing their own rating, email or visibility

### AI receptionist

A chat window on the public pages (`components/assistant/ChatWidget.tsx`) talks to `app/api/chat/route.ts`, which runs any OpenAI-compatible model (Groq's free tier by default, set `GROQ_API_KEY`) with four tools in `lib/assistant/tools.ts`: search clinics, get free times, book, and contact the clinic.

- It reads and books with the visitor's own Supabase permissions, so RLS applies to the AI too.
- Booking needs a summary and a yes: the server checks the patient's own last message, not only the model's word.
- Emergencies and self-harm get a fixed reply with 123 before any model runs (`lib/assistant/guardrails.ts`). The prompt forbids diagnosis and medication advice.
- Rate limits retry per model call, so a step that already ran (a booking) is never repeated by a fallback model.

### Clinic teams

`supabase/migrations/20261212_clinic_team.sql` adds a doctor and assistants to each clinic. The account on the clinic's email is the doctor; the doctor adds assistants by email on the Team page, and an assistant signs up with that email to reach the same dashboard.

| | Doctor | Assistant |
|---|---|---|
| Bookings: confirm, cancel, done, no-show | Yes | Yes |
| Time off | Yes | Yes |
| Weekly hours and slot length | Yes | View only |
| Clinic profile | Yes | No |
| Team | Yes | No |

Policies ask `my_clinic_id()` and `my_clinic_role()` (SECURITY DEFINER) who the caller is, so the rules hold in the database, not only in the UI.

## Getting started

```bash
npm install
npm run dev          # demo mode if no Supabase keys are set
```

To use a real Supabase project:

1. In Authentication, add the demo users you want to sign in with (`admin@demo.mawid.app`, `clinic@demo.mawid.app`, `assistant@demo.mawid.app`, `salma@demo.mawid.app`).
2. Run `supabase/setup.sql` in the SQL editor. It creates the schema, policies and demo data in one transaction, and gives the admin user its role. Rebuild it with `npx tsx scripts/build-setup-sql.ts` after changing the schema or seed.
3. Create `.env.local` with the project URL and its publishable (or anon) key:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

Newer Supabase projects don't grant table access to the API roles automatically; `migrations/20261211_api_grants.sql` does, and row-level security still decides which rows each user sees. Booking rules ask `current_patient_id()` instead of reading the patients table, so visitors need no access to patient data.

For a public demo on a live project, set `NEXT_PUBLIC_DEMO_LOGINS=1` to show the one-click "Try it as" buttons. The demo accounts share a public password (`lib/data/demo-users.ts`), and `reset_demo_data()` runs every night with pg_cron to restore the clinics, regenerate appointments around today and reset those accounts.

## Screenshots

| Clinic page and booking | Clinic dashboard |
|---|---|
| ![Clinic](docs/screenshots/clinic.jpg) | ![Dashboard](docs/screenshots/clinic-dashboard.jpg) |
| **Arabic (RTL)** | **Mobile** |
| ![Arabic](docs/screenshots/home-ar.jpg) | ![Mobile](docs/screenshots/mobile.jpg) |

All clinics, doctors and patients in the demo are fictional.
