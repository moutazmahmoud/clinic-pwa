import type { DataApi } from "./api";
import { demoApi } from "./demo";
import { supabaseApi } from "./supabase";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

/**
 * Demo mode runs entirely in the browser with sample data. It is on when
 * NEXT_PUBLIC_DEMO_MODE=1, or when no Supabase project is configured.
 */
export const isDemo =
    process.env.NEXT_PUBLIC_DEMO_MODE === "1" ||
    !SUPABASE_URL ||
    !SUPABASE_KEY;

/**
 * One-click "Try it as" sign-in. Always on in demo mode; on a live Supabase
 * project only when NEXT_PUBLIC_DEMO_LOGINS=1 (the public portfolio site).
 */
export const demoLogins = isDemo || process.env.NEXT_PUBLIC_DEMO_LOGINS === "1";

export const api: DataApi = isDemo ? demoApi : supabaseApi;

export { SlotTakenError } from "./api";
export type { ClinicFilter, NewAppointment } from "./api";
