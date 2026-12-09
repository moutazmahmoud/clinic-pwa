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

## Getting started

```bash
npm install
npm run dev          # demo mode if no Supabase keys are set
```

To use a real Supabase project, create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

Then run, in order: `supabase/schema.sql`, `schema_update_policies.sql`, `schema_availability.sql`, and `migrations/20261209_security_and_profile.sql`.

## Screenshots

| Clinic page and booking | Clinic dashboard |
|---|---|
| ![Clinic](docs/screenshots/clinic.jpg) | ![Dashboard](docs/screenshots/clinic-dashboard.jpg) |
| **Arabic (RTL)** | **Mobile** |
| ![Arabic](docs/screenshots/home-ar.jpg) | ![Mobile](docs/screenshots/mobile.jpg) |

All clinics, doctors and patients in the demo are fictional.
