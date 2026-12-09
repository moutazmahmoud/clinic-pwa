import type { DataApi } from "./api";
import { demoApi } from "./demo";
import { supabaseApi } from "./supabase";

/**
 * Demo mode runs entirely in the browser with sample data. It is on when
 * NEXT_PUBLIC_DEMO_MODE=1, or when no Supabase project is configured.
 */
export const isDemo =
    process.env.NEXT_PUBLIC_DEMO_MODE === "1" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const api: DataApi = isDemo ? demoApi : supabaseApi;

export { SlotTakenError } from "./api";
export type { ClinicFilter, NewAppointment } from "./api";
