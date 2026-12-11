import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Appointment, Clinic, ClinicRole, ClinicSchedule, ClinicStaff, SessionUser, UnavailableSlot, UserRole } from "@/types";
import { DataApi, SlotTakenError, normTime } from "./api";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import { DEMO_PASSWORD, DEMO_USERS } from "./demo-users";

/**
 * Live backend on Supabase. Authorization is enforced by the RLS policies in
 * supabase/migrations; this file only shapes the calls.
 */

let client: SupabaseClient | null = null;
function db() {
    client ??= createBrowserClient(
        SUPABASE_URL,
        SUPABASE_KEY,
    );
    return client;
}

function must<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
    if (res.error) throw new Error(res.error.message);
    return res.data;
}

const normAppt = (a: Appointment): Appointment => ({ ...a, time: normTime(a.time) });

async function resolve(user: User | null): Promise<SessionUser | null> {
    if (!user?.email) return null;
    const email = user.email;
    // Role lives in app_metadata, which only the service role can write.
    const role = user.app_metadata?.role as UserRole | undefined;

    if (role === "admin") return { email, role, profileId: "", name: "Admin" };

    const { data: clinic } = await db().from("clinics").select("id, name").eq("email", email).maybeSingle();
    if (clinic && role !== "patient") return { email, role: "clinic", profileId: clinic.id, name: clinic.name, clinicRole: "doctor" };

    // An assistant on a clinic team (supabase/migrations/20261212_clinic_team.sql).
    const { data: staff } = await db().from("clinic_staff").select("clinic_id, name, role").eq("email", email.toLowerCase()).maybeSingle();
    if (staff) return { email, role: "clinic", profileId: staff.clinic_id, name: staff.name, clinicRole: staff.role as ClinicRole };

    const { data: patient } = await db().from("patients").select("id, full_name").eq("email", email).maybeSingle();
    if (patient) return { email, role: "patient", profileId: patient.id, name: patient.full_name };
    return null;
}

async function me() {
    const { data } = await db().auth.getUser();
    const u = await resolve(data.user);
    if (!u) throw new Error("not-signed-in");
    return u;
}

export const supabaseApi: DataApi = {
    mode: "live",

    async getSession() {
        const { data } = await db().auth.getUser();
        return resolve(data.user);
    },
    onSessionChange(cb) {
        // The callback runs inside Supabase's auth lock. Calling Supabase from it
        // (resolve() queries the profile) deadlocks every later request, which
        // left dashboards loading forever right after sign-up. Run it afterwards.
        const { data } = db().auth.onAuthStateChange((_e, session) => {
            setTimeout(() => { void resolve(session?.user ?? null).then(cb); }, 0);
        });
        return () => data.subscription.unsubscribe();
    },
    async signIn(email, password) {
        const { data, error } = await db().auth.signInWithPassword({ email, password });
        if (error) throw new Error("invalid-credentials");
        const u = await resolve(data.user);
        if (!u) throw new Error("no-profile");
        return u;
    },
    async signInAs(account) {
        return supabaseApi.signIn(DEMO_USERS[account].email, DEMO_PASSWORD);
    },
    async registerPatient({ full_name, phone, email, password }) {
        // The patients row is created by a database trigger from this metadata
        // (supabase/migrations/20261211_patient_signup.sql), so sign-up works
        // even while the email still needs confirming.
        const { data, error } = await db().auth.signUp({
            email, password,
            options: {
                data: { role: "patient", full_name, phone },
                emailRedirectTo: `${location.origin}/login`,
            },
        });
        if (error) throw new Error(error.message.includes("registered") ? "email-taken" : error.message);
        // With confirmation on, Supabase hides existing emails: no error, no identities.
        if (data.user && data.user.identities?.length === 0) throw new Error("email-taken");
        if (!data.session) throw new Error("check-email");
        const u = await resolve(data.user);
        if (!u) throw new Error("no-profile");
        return u;
    },
    async signOut() {
        await db().auth.signOut();
    },

    async listClinics(filter = {}) {
        let q = db().from("clinics").select("*").order("rating", { ascending: false, nullsFirst: false });
        if (!filter.includeInactive) q = q.eq("is_active", true);
        if (filter.area) q = q.eq("area", filter.area);
        if (filter.specialty) q = q.eq("specialty", filter.specialty);
        if (filter.q) {
            const s = filter.q.replace(/[%,()]/g, " ").trim();
            q = q.or(`name.ilike.%${s}%,name_ar.ilike.%${s}%,doctor_name.ilike.%${s}%,doctor_name_ar.ilike.%${s}%`);
        }
        return must(await q) as Clinic[];
    },
    async getClinic(id) {
        return (must(await db().from("clinics").select("*").eq("id", id).maybeSingle()) as Clinic) ?? null;
    },
    async createClinic(input) {
        return must(await db().from("clinics").insert(input).select().single()) as Clinic;
    },
    async updateClinic(id, patch) {
        must(await db().from("clinics").update(patch).eq("id", id));
    },

    async listStaff(clinicId) {
        return (must(await db().from("clinic_staff").select("*").eq("clinic_id", clinicId).order("created_at")) ?? []) as ClinicStaff[];
    },
    async addStaff({ clinic_id, name, email }) {
        const row = { id: crypto.randomUUID(), clinic_id, name: name.trim(), email: email.trim().toLowerCase(), role: "assistant" as const };
        const { error } = await db().from("clinic_staff").insert(row);
        if (error?.message.includes("already runs a clinic")) throw new Error("clinic-email");
        if (error?.code === "23505") throw new Error("staff-taken");
        if (error) throw new Error(error.message);
        return row;
    },
    async removeStaff(id) {
        must(await db().from("clinic_staff").delete().eq("id", id));
    },

    async getSchedules(clinicId) {
        return (must(await db().from("clinic_schedules").select("*").eq("clinic_id", clinicId).order("day_of_week")) ?? []) as ClinicSchedule[];
    },
    async saveSchedules(clinicId, rows) {
        must(await db().from("clinic_schedules").upsert(rows, { onConflict: "clinic_id,day_of_week" }));
    },
    async listUnavailable(clinicId, fromDate) {
        let q = db().from("unavailable_slots").select("*").eq("clinic_id", clinicId).order("date");
        if (fromDate) q = q.gte("date", fromDate);
        return (must(await q) ?? []) as UnavailableSlot[];
    },
    async addUnavailable(slot) {
        must(await db().from("unavailable_slots").insert(slot));
    },
    async removeUnavailable(id) {
        must(await db().from("unavailable_slots").delete().eq("id", id));
    },
    async getBookedTimes(clinicId, date) {
        // SECURITY DEFINER function: returns times only, no patient data.
        const rows = must(await db().rpc("get_booked_times", { p_clinic_id: clinicId, p_date: date })) as string[];
        return rows.map(normTime);
    },

    async book(input) {
        const u = await supabaseApi.getSession();
        // Guests may create a booking but not read bookings back (RLS), so the
        // id is made here and the row is inserted without returning it.
        const row: Appointment = {
            ...input, id: crypto.randomUUID(), status: "pending",
            patient_id: u?.role === "patient" ? u.profileId : null, created_at: new Date().toISOString(),
        };
        const { error } = await db().from("appointments").insert(row);
        // 23505 = unique violation on (clinic_id, date, time) for active bookings.
        if (error?.code === "23505") throw new SlotTakenError();
        if (error) throw new Error(error.message);
        return normAppt(row);
    },
    async listClinicAppointments(clinicId) {
        return (must(await db().from("appointments").select("*").eq("clinic_id", clinicId)) as Appointment[]).map(normAppt);
    },
    async listMyAppointments() {
        const u = await me();
        return (must(await db().from("appointments").select("*").eq("patient_id", u.profileId)) as Appointment[]).map(normAppt);
    },
    async listAllAppointments() {
        return (must(await db().from("appointments").select("*")) as Appointment[]).map(normAppt);
    },
    async setAppointmentStatus(id, status) {
        must(await db().from("appointments").update({ status }).eq("id", id));
    },

    async getMyPatient() {
        const u = await supabaseApi.getSession();
        if (u?.role !== "patient") return null;
        return must(await db().from("patients").select("*").eq("id", u.profileId).single());
    },
    async updateMyPatient(patch) {
        const u = await me();
        must(await db().from("patients").update(patch).eq("id", u.profileId));
    },
    async countPatients() {
        const { count } = await db().from("patients").select("id", { count: "exact", head: true });
        return count ?? 0;
    },
};
