import type {
    Appointment, AppointmentStatus, Clinic, ClinicSchedule, ClinicStaff, Patient, SessionUser, UnavailableSlot,
} from "@/types";
import type { DemoAccount } from "./demo-users";

export interface ClinicFilter {
    area?: string;
    specialty?: string;
    q?: string;
    includeInactive?: boolean;
}

export interface NewAppointment {
    clinic_id: string;
    date: string;
    time: string;
    patient_name: string;
    patient_phone: string;
}

export interface NewPatient {
    full_name: string;
    phone: string;
    email: string;
    password: string;
}

export interface NewStaff {
    clinic_id: string;
    name: string;
    email: string;
}

export type ClinicInput = Omit<Clinic, "id" | "created_at">;

/**
 * Everything the UI needs from the backend. Two implementations:
 * - live: Supabase (Postgres + Auth + RLS), see ./supabase.ts
 * - demo: in-browser store seeded with sample data, see ./demo.ts
 */
export interface DataApi {
    mode: "live" | "demo";

    getSession(): Promise<SessionUser | null>;
    onSessionChange(cb: (user: SessionUser | null) => void): () => void;
    signIn(email: string, password: string): Promise<SessionUser>;
    signInAs?(account: DemoAccount): Promise<SessionUser>;
    registerPatient(input: NewPatient): Promise<SessionUser>;
    signOut(): Promise<void>;

    listClinics(filter?: ClinicFilter): Promise<Clinic[]>;
    getClinic(id: string): Promise<Clinic | null>;
    createClinic(input: ClinicInput): Promise<Clinic>;
    updateClinic(id: string, patch: Partial<ClinicInput>): Promise<void>;

    /** The clinic's assistants. The doctor is the clinic's own account, not a row here. */
    listStaff(clinicId: string): Promise<ClinicStaff[]>;
    /** Doctor only. Throws "staff-taken" or "clinic-email". */
    addStaff(input: NewStaff): Promise<ClinicStaff>;
    removeStaff(id: string): Promise<void>;

    getSchedules(clinicId: string): Promise<ClinicSchedule[]>;
    saveSchedules(clinicId: string, rows: Omit<ClinicSchedule, "id">[]): Promise<void>;
    listUnavailable(clinicId: string, fromDate?: string): Promise<UnavailableSlot[]>;
    addUnavailable(slot: Omit<UnavailableSlot, "id">): Promise<void>;
    removeUnavailable(id: string): Promise<void>;
    /** Times (HH:mm) already taken on a date. Never exposes who booked them. */
    getBookedTimes(clinicId: string, date: string): Promise<string[]>;

    book(input: NewAppointment): Promise<Appointment>;
    listClinicAppointments(clinicId: string): Promise<Appointment[]>;
    listMyAppointments(): Promise<Appointment[]>;
    listAllAppointments(): Promise<Appointment[]>;
    setAppointmentStatus(id: string, status: AppointmentStatus): Promise<void>;

    getMyPatient(): Promise<Patient | null>;
    updateMyPatient(patch: Pick<Patient, "full_name" | "phone">): Promise<void>;
    countPatients(): Promise<number>;
}

export class SlotTakenError extends Error {
    constructor() {
        super("slot-taken");
    }
}

export function normTime(t: string) {
    return t.slice(0, 5);
}
