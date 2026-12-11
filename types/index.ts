export type Locale = "en" | "ar";

/** Text stored in both languages. */
export interface Localized {
    en: string;
    ar: string;
}

export interface Clinic {
    id: string;
    name: string;
    name_ar?: string | null;
    doctor_name?: string | null;
    doctor_name_ar?: string | null;
    specialty: string;          // key from SPECIALTIES
    area: string;               // key from AREAS
    phone: string;
    working_hours: string;
    is_active: boolean;
    email: string;
    bio?: string | null;
    bio_ar?: string | null;
    image_url?: string | null;
    address?: string | null;
    address_ar?: string | null;
    slot_duration_minutes?: number | null;
    fee_egp?: number | null;
    rating?: number | null;
    reviews_count?: number | null;
    years_experience?: number | null;
    created_at?: string;
}

export interface ClinicSchedule {
    id: string;
    clinic_id: string;
    day_of_week: number; // 0 = Sunday
    start_time: string;  // HH:mm:ss
    end_time: string;
    is_active: boolean;
}

export interface UnavailableSlot {
    id: string;
    clinic_id: string;
    date: string;
    start_time: string;
    end_time: string;
    reason?: string | null;
}

export type AppointmentStatus = "pending" | "confirmed" | "completed" | "no-show" | "cancelled";

export interface Appointment {
    id: string;
    clinic_id: string;
    date: string;  // yyyy-MM-dd
    time: string;  // HH:mm (normalized on read)
    patient_name: string;
    patient_phone: string;
    patient_id?: string | null;
    status: AppointmentStatus;
    created_at: string;
}

export interface Patient {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    created_at: string;
}

export type UserRole = "patient" | "clinic" | "admin";

/** Inside a clinic: the doctor runs everything, an assistant handles bookings and time off. */
export type ClinicRole = "doctor" | "assistant";

export interface ClinicStaff {
    id: string;
    clinic_id: string;
    email: string;
    name: string;
    role: ClinicRole;
    created_at?: string;
}

export interface SessionUser {
    email: string;
    role: UserRole;
    /** patients.id or clinics.id for that role; empty for admin. */
    profileId: string;
    name: string;
    /** Set for role "clinic". */
    clinicRole?: ClinicRole;
}
