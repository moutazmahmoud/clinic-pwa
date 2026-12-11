import { format } from "date-fns";
import type { Appointment, Clinic, ClinicStaff, SessionUser, UserRole } from "@/types";
import { DataApi, SlotTakenError, normTime } from "./api";
import { buildSeed, DEMO_DB_VERSION, DEMO_USERS, type DemoDb } from "./seed";

/**
 * Demo backend: the same API as Supabase, stored in localStorage.
 * Visitors can book, cancel, and switch roles; "Reset demo" restores the seed.
 */

const DB_KEY = "mawid-demo-db";
const SESSION_KEY = "mawid-demo-session";
const browser = typeof window !== "undefined";
const listeners = new Set<(u: SessionUser | null) => void>();

let memory: DemoDb | null = null;

function load(): DemoDb {
    if (memory) return memory;
    if (browser) {
        try {
            const raw = localStorage.getItem(DB_KEY);
            if (raw) {
                const db = JSON.parse(raw) as DemoDb;
                // Re-seed when the schema changed or the data went stale, so dates stay current.
                if (db.version === DEMO_DB_VERSION && db.seededFor === format(new Date(), "yyyy-MM-dd")) {
                    memory = db;
                    return db;
                }
            }
        } catch { /* corrupted storage: fall through and re-seed */ }
    }
    memory = buildSeed();
    save();
    return memory;
}

function save() {
    if (browser && memory) localStorage.setItem(DB_KEY, JSON.stringify(memory));
}

const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms));
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 10)}`;

function sessionFor(email: string): SessionUser | null {
    const db = load();
    if (email === DEMO_USERS.admin.email) return { email, role: "admin", profileId: "", name: DEMO_USERS.admin.name };
    const clinic = db.clinics.find((c) => c.email === email);
    if (clinic) return { email, role: "clinic", profileId: clinic.id, name: clinic.name, clinicRole: "doctor" };
    const staff = db.staff.find((s) => s.email === email);
    if (staff) return { email, role: "clinic", profileId: staff.clinic_id, name: staff.name, clinicRole: staff.role };
    const patient = db.patients.find((p) => p.email === email);
    if (patient) return { email, role: "patient", profileId: patient.id, name: patient.full_name };
    return null;
}

function current(): SessionUser | null {
    if (!browser) return null;
    const email = localStorage.getItem(SESSION_KEY);
    return email ? sessionFor(email) : null;
}

function setSession(email: string | null) {
    if (email) localStorage.setItem(SESSION_KEY, email);
    else localStorage.removeItem(SESSION_KEY);
    const u = current();
    listeners.forEach((l) => l(u));
}

function need(role?: UserRole) {
    const u = current();
    if (!u || (role && u.role !== role && u.role !== "admin")) throw new Error("not-allowed");
    return u;
}

/** The clinic's doctor (or an admin) for this clinic; assistants are refused. */
function needDoctor(clinicId: string) {
    const u = need("clinic");
    if (u.role === "admin") return u;
    if (u.profileId !== clinicId || u.clinicRole !== "doctor") throw new Error("not-allowed");
    return u;
}

export function resetDemo() {
    if (!browser) return;
    localStorage.removeItem(DB_KEY);
    memory = null;
    load();
    const u = current();
    listeners.forEach((l) => l(u));
}

export const demoApi: DataApi = {
    mode: "demo",

    async getSession() {
        return current();
    },
    onSessionChange(cb) {
        listeners.add(cb);
        return () => listeners.delete(cb);
    },
    async signIn(email) {
        await wait();
        const u = sessionFor(email.trim().toLowerCase());
        if (!u) throw new Error("invalid-credentials");
        setSession(u.email);
        return u;
    },
    async signInAs(account) {
        await wait(120);
        setSession(DEMO_USERS[account].email);
        return current()!;
    },
    async registerPatient({ full_name, phone, email }) {
        await wait();
        const db = load();
        const e = email.trim().toLowerCase();
        if (sessionFor(e)) throw new Error("email-taken");
        db.patients.push({ id: uid("p"), full_name, phone, email: e, created_at: new Date().toISOString() });
        save();
        setSession(e);
        return current()!;
    },
    async signOut() {
        setSession(null);
    },

    async listClinics(filter = {}) {
        await wait(260);
        const q = filter.q?.trim().toLowerCase();
        return load().clinics.filter((c) =>
            (filter.includeInactive || c.is_active) &&
            (!filter.area || c.area === filter.area) &&
            (!filter.specialty || c.specialty === filter.specialty) &&
            (!q || [c.name, c.name_ar, c.doctor_name, c.doctor_name_ar].some((s) => s?.toLowerCase().includes(q))),
        );
    },
    async getClinic(id) {
        await wait(160);
        return load().clinics.find((c) => c.id === id) ?? null;
    },
    async createClinic(input) {
        need("admin");
        await wait();
        const clinic: Clinic = { ...input, id: uid("c"), created_at: new Date().toISOString() };
        load().clinics.unshift(clinic);
        load().schedules.push(...[0, 1, 2, 3, 4, 5, 6].map((d) => ({
            id: `${clinic.id}-d${d}`, clinic_id: clinic.id, day_of_week: d,
            start_time: "10:00:00", end_time: "18:00:00", is_active: d !== 5,
        })));
        save();
        return clinic;
    },
    async updateClinic(id, patch) {
        needDoctor(id);
        await wait();
        const c = load().clinics.find((x) => x.id === id);
        if (c) Object.assign(c, patch);
        save();
    },

    async getSchedules(clinicId) {
        return load().schedules.filter((s) => s.clinic_id === clinicId).sort((a, b) => a.day_of_week - b.day_of_week);
    },
    async listStaff(clinicId) {
        const u = need("clinic");
        if (u.role === "clinic" && u.profileId !== clinicId) throw new Error("not-allowed");
        await wait(160);
        return load().staff.filter((s) => s.clinic_id === clinicId);
    },
    async addStaff({ clinic_id, name, email }) {
        needDoctor(clinic_id);
        await wait();
        const db = load();
        const e = email.trim().toLowerCase();
        if (db.clinics.some((c) => c.email === e)) throw new Error("clinic-email");
        if (db.staff.some((s) => s.email === e)) throw new Error("staff-taken");
        const row: ClinicStaff = { id: uid("s"), clinic_id, email: e, name: name.trim(), role: "assistant", created_at: new Date().toISOString() };
        db.staff.push(row);
        save();
        return row;
    },
    async removeStaff(id) {
        const db = load();
        const row = db.staff.find((s) => s.id === id);
        if (!row) return;
        needDoctor(row.clinic_id);
        db.staff = db.staff.filter((s) => s.id !== id);
        save();
    },

    async saveSchedules(clinicId, rows) {
        needDoctor(clinicId);
        await wait();
        const db = load();
        db.schedules = db.schedules.filter((s) => s.clinic_id !== clinicId)
            .concat(rows.map((r) => ({ ...r, id: `${clinicId}-d${r.day_of_week}` })));
        save();
    },
    async listUnavailable(clinicId, fromDate) {
        return load().unavailable
            .filter((u) => u.clinic_id === clinicId && (!fromDate || u.date >= fromDate))
            .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));
    },
    async addUnavailable(slot) {
        need("clinic");
        load().unavailable.push({ ...slot, id: uid("u") });
        save();
    },
    async removeUnavailable(id) {
        need("clinic");
        const db = load();
        db.unavailable = db.unavailable.filter((u) => u.id !== id);
        save();
    },
    async getBookedTimes(clinicId, date) {
        await wait(180);
        return load().appointments
            .filter((a) => a.clinic_id === clinicId && a.date === date && a.status !== "cancelled")
            .map((a) => normTime(a.time));
    },

    async book(input) {
        await wait(450);
        const db = load();
        const taken = db.appointments.some((a) =>
            a.clinic_id === input.clinic_id && a.date === input.date && normTime(a.time) === input.time && a.status !== "cancelled");
        if (taken) throw new SlotTakenError();
        const u = current();
        const appt: Appointment = {
            ...input, id: uid("a"), status: "pending", created_at: new Date().toISOString(),
            patient_id: u?.role === "patient" ? u.profileId : null,
        };
        db.appointments.push(appt);
        save();
        return appt;
    },
    async listClinicAppointments(clinicId) {
        const u = need("clinic");
        if (u.role === "clinic" && u.profileId !== clinicId) throw new Error("not-allowed");
        await wait(200);
        return load().appointments.filter((a) => a.clinic_id === clinicId);
    },
    async listMyAppointments() {
        const u = need("patient");
        await wait(200);
        return load().appointments.filter((a) => a.patient_id === u.profileId);
    },
    async listAllAppointments() {
        need("admin");
        await wait(200);
        return load().appointments;
    },
    async setAppointmentStatus(id, status) {
        const u = need();
        const a = load().appointments.find((x) => x.id === id);
        if (!a) return;
        const allowed = u.role === "admin"
            || (u.role === "clinic" && a.clinic_id === u.profileId)
            || (u.role === "patient" && a.patient_id === u.profileId && status === "cancelled");
        if (!allowed) throw new Error("not-allowed");
        a.status = status;
        save();
    },

    async getMyPatient() {
        const u = current();
        if (u?.role !== "patient") return null;
        return load().patients.find((p) => p.id === u.profileId) ?? null;
    },
    async updateMyPatient(patch) {
        const u = need("patient");
        await wait();
        const p = load().patients.find((x) => x.id === u.profileId);
        if (p) Object.assign(p, patch);
        save();
        listeners.forEach((l) => l(current()));
    },
    async countPatients() {
        const db = load();
        return new Set(db.appointments.map((a) => a.patient_phone)).size;
    },
};
