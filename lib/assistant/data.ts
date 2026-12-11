import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { addMinutes, format, isBefore, parse } from "date-fns";
import type { Appointment, Clinic, ClinicSchedule, UnavailableSlot } from "@/types";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/data/env";
import { buildSeed, type DemoDb } from "@/lib/data/seed";

/**
 * What the assistant can read and do, on the server. With Supabase it uses the
 * same publishable key and RLS as a visitor: it sees active clinics and free
 * times, and can only create pending guest bookings. Without Supabase it works
 * on the demo seed in memory.
 */

export const live = process.env.NEXT_PUBLIC_DEMO_MODE !== "1" && !!SUPABASE_URL && !!SUPABASE_KEY;

/** Clinic times are Cairo times, whatever zone the server runs in. */
export function cairoNow(d = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(d);
    const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
    return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}

export const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
export const addDaysTo = (date: string, n: number) => {
    const d = new Date(`${date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
};

interface Store {
    clinics(): Promise<Clinic[]>;
    schedules(clinicId: string): Promise<ClinicSchedule[]>;
    unavailable(clinicId: string, date: string): Promise<UnavailableSlot[]>;
    booked(clinicId: string, date: string): Promise<string[]>;
    insert(row: Appointment): Promise<"ok" | "taken">;
}

let sb: SupabaseClient | null = null;
const client = () => (sb ??= createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }));

const supabaseStore: Store = {
    async clinics() {
        const { data, error } = await client().from("clinics").select("*").eq("is_active", true);
        if (error) throw new Error(error.message);
        return data as Clinic[];
    },
    async schedules(clinicId) {
        const { data } = await client().from("clinic_schedules").select("*").eq("clinic_id", clinicId);
        return (data ?? []) as ClinicSchedule[];
    },
    async unavailable(clinicId, date) {
        const { data } = await client().from("unavailable_slots").select("*").eq("clinic_id", clinicId).eq("date", date);
        return (data ?? []) as UnavailableSlot[];
    },
    async booked(clinicId, date) {
        const { data } = await client().rpc("get_booked_times", { p_clinic_id: clinicId, p_date: date });
        return ((data ?? []) as string[]).map((t) => t.slice(0, 5));
    },
    async insert(row) {
        // Guests can't read bookings back, so the row isn't returned (same as the site).
        const { error } = await client().from("appointments").insert(row);
        if (error?.code === "23505") return "taken";
        if (error) throw new Error(error.message);
        return "ok";
    },
};

// Demo: one seed per server instance, re-made each Cairo day.
let seed: { day: string; db: DemoDb } | null = null;
const demo = () => {
    const day = cairoNow().date;
    if (seed?.day !== day) seed = { day, db: buildSeed() };
    return seed.db;
};
const seedStore: Store = {
    async clinics() { return demo().clinics.filter((c) => c.is_active); },
    async schedules(id) { return demo().schedules.filter((s) => s.clinic_id === id); },
    async unavailable(id, date) { return demo().unavailable.filter((u) => u.clinic_id === id && u.date === date); },
    async booked(id, date) {
        return demo().appointments.filter((a) => a.clinic_id === id && a.date === date && a.status !== "cancelled").map((a) => a.time.slice(0, 5));
    },
    async insert(row) {
        if ((await this.booked(row.clinic_id, row.date)).includes(row.time)) return "taken";
        demo().appointments.push(row);
        return "ok";
    },
};

export const store: Store = live ? supabaseStore : seedStore;

/** Free times (HH:mm) for a clinic on a date, in Cairo time. Mirrors lib/slots.ts. */
export async function freeTimes(clinic: Clinic, date: string): Promise<{ open: boolean; times: string[] }> {
    const [schedules, blocked, booked] = await Promise.all([
        store.schedules(clinic.id), store.unavailable(clinic.id, date), store.booked(clinic.id, date),
    ]);
    const sched = schedules.find((s) => s.day_of_week === weekday(date) && s.is_active);
    if (!sched) return { open: false, times: [] };

    const now = cairoNow();
    if (date < now.date) return { open: true, times: [] };
    const step = clinic.slot_duration_minutes || 30;
    const ref = new Date(2000, 0, 1);
    const end = parse(sched.end_time.slice(0, 5), "HH:mm", ref);
    const times: string[] = [];
    for (let t = parse(sched.start_time.slice(0, 5), "HH:mm", ref); !isBefore(end, addMinutes(t, step)); t = addMinutes(t, step)) {
        const time = format(t, "HH:mm");
        if (date === now.date && time <= now.time) continue;
        if (blocked.some((b) => time >= b.start_time.slice(0, 5) && time < b.end_time.slice(0, 5))) continue;
        if (!booked.includes(time)) times.push(time);
    }
    return { open: true, times };
}
