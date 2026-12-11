import { addDays, format, subDays } from "date-fns";
import type { Appointment, AppointmentStatus, Clinic, ClinicSchedule, ClinicStaff, Patient, UnavailableSlot } from "@/types";

/**
 * Demo data. Every name, phone number and address here is invented.
 * Appointments are generated relative to "today" so the demo always looks current.
 */

import { DEMO_USERS } from "./demo-users";

export { DEMO_USERS };

const C = (n: number) => `c-${String(n).padStart(2, "0")}`;

export const SEED_CLINICS: Clinic[] = [
    {
        id: C(1), email: DEMO_USERS.clinic.email,
        name: "Nile Smile Dental", name_ar: "عيادة نايل سمايل للأسنان",
        doctor_name: "Dr. Karim Fathy", doctor_name_ar: "د. كريم فتحي",
        specialty: "dentistry", area: "maadi", phone: "+20 100 000 0101",
        working_hours: "Sat–Thu, 10:00–18:00",
        bio: "Gentle family dentistry, implants and same-day whitening. We explain every step before we start, and we run on time.",
        bio_ar: "طب أسنان للعائلة، وزراعة، وتبييض في نفس اليوم. بنشرح كل خطوة قبل ما نبدأ، والمواعيد بتمشي في وقتها.",
        address: "12 Road 9, Maadi, Cairo", address_ar: "١٢ شارع ٩، المعادي، القاهرة",
        slot_duration_minutes: 30, fee_egp: 450, rating: 4.9, reviews_count: 312, years_experience: 14, is_active: true,
    },
    {
        id: C(2), email: "heart@demo.mawid.app",
        name: "Heliopolis Heart Center", name_ar: "مركز مصر الجديدة للقلب",
        doctor_name: "Dr. Mona Hegazy", doctor_name_ar: "د. منى حجازي",
        specialty: "cardiology", area: "heliopolis", phone: "+20 100 000 0102",
        working_hours: "Sun–Thu, 12:00–20:00",
        bio: "Consultant cardiologist. ECG and echo on site, with results explained in the same visit.",
        bio_ar: "استشاري قلب. رسم قلب وإيكو في العيادة، والنتيجة بتتشرح في نفس الزيارة.",
        address: "40 El-Merghany St, Heliopolis", address_ar: "٤٠ شارع الميرغني، مصر الجديدة",
        slot_duration_minutes: 30, fee_egp: 700, rating: 4.8, reviews_count: 204, years_experience: 21, is_active: true,
    },
    {
        id: C(3), email: "kids@demo.mawid.app",
        name: "Little Steps Pediatrics", name_ar: "عيادة ليتل ستيبس للأطفال",
        doctor_name: "Dr. Yasmine Ragab", doctor_name_ar: "د. ياسمين رجب",
        specialty: "pediatrics", area: "new-cairo", phone: "+20 100 000 0103",
        working_hours: "Sat–Thu, 16:00–22:00",
        bio: "Newborn checkups, vaccinations and growth follow-up in a calm, child-friendly clinic.",
        bio_ar: "متابعة حديثي الولادة والتطعيمات والنمو، في عيادة هادية ومناسبة للأطفال.",
        address: "90th Street, Fifth Settlement", address_ar: "شارع التسعين، التجمع الخامس",
        slot_duration_minutes: 20, fee_egp: 500, rating: 4.9, reviews_count: 418, years_experience: 11, is_active: true,
    },
    {
        id: C(4), email: "skin@demo.mawid.app",
        name: "Zamalek Skin Studio", name_ar: "ستوديو الزمالك للجلدية",
        doctor_name: "Dr. Omar Lotfy", doctor_name_ar: "د. عمر لطفي",
        specialty: "dermatology", area: "zamalek", phone: "+20 100 000 0104",
        working_hours: "Sat–Wed, 11:00–19:00",
        bio: "Medical and cosmetic dermatology: acne, eczema, hair loss and laser.",
        bio_ar: "جلدية علاجية وتجميلية: حب الشباب، والإكزيما، وتساقط الشعر، والليزر.",
        address: "26 Brazil St, Zamalek", address_ar: "٢٦ شارع البرازيل، الزمالك",
        slot_duration_minutes: 30, fee_egp: 600, rating: 4.7, reviews_count: 157, years_experience: 9, is_active: true,
    },
    {
        id: C(5), email: "bones@demo.mawid.app",
        name: "Dokki Orthopedic Clinic", name_ar: "عيادة الدقي للعظام",
        doctor_name: "Dr. Hassan Badr", doctor_name_ar: "د. حسن بدر",
        specialty: "orthopedics", area: "dokki", phone: "+20 100 000 0105",
        working_hours: "Sun–Thu, 14:00–21:00",
        bio: "Sports injuries, back pain and joint care, with physiotherapy plans you can follow at home.",
        bio_ar: "إصابات الملاعب، وآلام الضهر، والمفاصل، مع برنامج علاج طبيعي تقدر تكمّله في البيت.",
        address: "8 Mosaddak St, Dokki", address_ar: "٨ شارع مصدق، الدقي",
        slot_duration_minutes: 30, fee_egp: 550, rating: 4.6, reviews_count: 98, years_experience: 17, is_active: true,
    },
    {
        id: C(6), email: "eyes@demo.mawid.app",
        name: "Clear Vision Eye Care", name_ar: "كلير فيجن لطب العيون",
        doctor_name: "Dr. Laila Mansour", doctor_name_ar: "د. ليلى منصور",
        specialty: "ophthalmology", area: "sheikh-zayed", phone: "+20 100 000 0106",
        working_hours: "Sat–Thu, 10:00–17:00",
        bio: "Full eye exams, glasses and contact lens fitting, and LASIK consultations.",
        bio_ar: "كشف نظر كامل، ونظارات وعدسات، واستشارات الليزك.",
        address: "Arkan Plaza, Sheikh Zayed", address_ar: "أركان بلازا، الشيخ زايد",
        slot_duration_minutes: 20, fee_egp: 400, rating: 4.8, reviews_count: 176, years_experience: 12, is_active: true,
    },
    {
        id: C(7), email: "family@demo.mawid.app",
        name: "Nasr City Family Clinic", name_ar: "عيادة الأسرة بمدينة نصر",
        doctor_name: "Dr. Ahmed Samir", doctor_name_ar: "د. أحمد سمير",
        specialty: "general", area: "nasr-city", phone: "+20 100 000 0107",
        working_hours: "Daily, 09:00–21:00",
        bio: "Internal medicine and general checkups for the whole family. Walk-in friendly.",
        bio_ar: "باطنة وكشف عام لكل أفراد الأسرة.",
        address: "Abbas El-Akkad St, Nasr City", address_ar: "شارع عباس العقاد، مدينة نصر",
        slot_duration_minutes: 20, fee_egp: 300, rating: 4.5, reviews_count: 263, years_experience: 8, is_active: true,
    },
    {
        id: C(8), email: "ent@demo.mawid.app",
        name: "Maadi ENT Clinic", name_ar: "عيادة المعادي للأنف والأذن",
        doctor_name: "Dr. Tarek Nabil", doctor_name_ar: "د. طارق نبيل",
        specialty: "ent", area: "maadi", phone: "+20 100 000 0108",
        working_hours: "Sat–Wed, 15:00–21:00",
        bio: "Sinus, hearing and throat care, with in-clinic endoscopy.",
        bio_ar: "الجيوب الأنفية والسمع والحنجرة، مع منظار في العيادة.",
        address: "Road 233, Degla, Maadi", address_ar: "شارع ٢٣٣، دجلة، المعادي",
        slot_duration_minutes: 30, fee_egp: 500, rating: 4.7, reviews_count: 121, years_experience: 15, is_active: true,
    },
    {
        id: C(9), email: "neuro@demo.mawid.app",
        name: "New Cairo Neuro Clinic", name_ar: "عيادة القاهرة الجديدة للمخ والأعصاب",
        doctor_name: "Dr. Rania Fouad", doctor_name_ar: "د. رانيا فؤاد",
        specialty: "neurology", area: "new-cairo", phone: "+20 100 000 0109",
        working_hours: "Sun–Wed, 13:00–19:00",
        bio: "Headaches, migraines, nerve pain and sleep problems.",
        bio_ar: "الصداع والصداع النصفي وآلام الأعصاب ومشاكل النوم.",
        address: "Point 90 Mall, New Cairo", address_ar: "بوينت ٩٠، القاهرة الجديدة",
        slot_duration_minutes: 40, fee_egp: 800, rating: 4.9, reviews_count: 87, years_experience: 19, is_active: true,
    },
    {
        id: C(10), email: "smile2@demo.mawid.app",
        name: "Heliopolis Dental Lounge", name_ar: "هليوبوليس دنتال لاونج",
        doctor_name: "Dr. Nada Sherif", doctor_name_ar: "د. ندى شريف",
        specialty: "dentistry", area: "heliopolis", phone: "+20 100 000 0110",
        working_hours: "Sat–Thu, 12:00–20:00",
        bio: "Orthodontics and clear aligners for teens and adults.",
        bio_ar: "تقويم أسنان وتقويم شفاف للمراهقين والكبار.",
        address: "Korba, Heliopolis", address_ar: "الكوربة، مصر الجديدة",
        slot_duration_minutes: 30, fee_egp: 500, rating: 4.8, reviews_count: 142, years_experience: 10, is_active: true,
    },
    {
        id: C(11), email: "kids2@demo.mawid.app",
        name: "Sunny Kids Clinic", name_ar: "عيادة صني كيدز",
        doctor_name: "Dr. Mahmoud Adel", doctor_name_ar: "د. محمود عادل",
        specialty: "pediatrics", area: "dokki", phone: "+20 100 000 0111",
        working_hours: "Sat–Thu, 17:00–22:00",
        bio: "Pediatric care and nutrition advice for babies and school-age children.",
        bio_ar: "رعاية أطفال واستشارات تغذية للرضع وأطفال المدارس.",
        address: "Tahrir St, Dokki", address_ar: "شارع التحرير، الدقي",
        slot_duration_minutes: 20, fee_egp: 350, rating: 4.6, reviews_count: 189, years_experience: 7, is_active: true,
    },
    {
        id: C(12), email: "zayed-derm@demo.mawid.app",
        name: "Zayed Derma Clinic", name_ar: "عيادة زايد ديرما",
        doctor_name: "Dr. Hoda Kamal", doctor_name_ar: "د. هدى كمال",
        specialty: "dermatology", area: "sheikh-zayed", phone: "+20 100 000 0112",
        working_hours: "Sun–Thu, 12:00–18:00",
        bio: "Skin checks, pigmentation and scar treatment.",
        bio_ar: "فحص الجلد وعلاج التصبغات والندبات.",
        address: "Galleria 40, Sheikh Zayed", address_ar: "جاليريا ٤٠، الشيخ زايد",
        slot_duration_minutes: 30, fee_egp: 450, rating: 4.4, reviews_count: 64, years_experience: 6, is_active: false,
    },
];

/** Parse "Sat–Thu, 10:00–18:00" style hours into weekly schedule rows. */
function scheduleFor(clinic: Clinic): ClinicSchedule[] {
    const m = clinic.working_hours.match(/^(\w+)(?:–(\w+))?, (\d\d:\d\d)–(\d\d:\d\d)$/);
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    let active = new Set<number>([0, 1, 2, 3, 4]);
    let start = "10:00", end = "18:00";
    if (m) {
        start = m[3]; end = m[4];
        if (m[1] === "Daily") active = new Set([0, 1, 2, 3, 4, 5, 6]);
        else {
            const a = days.indexOf(m[1]), b = days.indexOf(m[2] ?? m[1]);
            active = new Set<number>();
            for (let d = a; ; d = (d + 1) % 7) { active.add(d); if (d === b) break; }
        }
    }
    return days.map((_, d) => ({
        id: `${clinic.id}-d${d}`, clinic_id: clinic.id, day_of_week: d,
        start_time: `${start}:00`, end_time: `${end}:00`, is_active: active.has(d),
    }));
}

export const SEED_PATIENT: Patient = {
    id: "p-01", full_name: DEMO_USERS.patient.name, email: DEMO_USERS.patient.email,
    phone: "+20 100 000 0200", created_at: "2026-01-04T10:00:00Z",
};

/** The demo doctor's assistant. */
export const SEED_STAFF: ClinicStaff[] = [{
    id: "s-01", clinic_id: C(1), email: DEMO_USERS.assistant.email, name: DEMO_USERS.assistant.name,
    role: "assistant", created_at: "2026-02-01T10:00:00Z",
}];

const FIRST = ["Ahmed", "Mariam", "Youssef", "Nour", "Omar", "Habiba", "Mostafa", "Farida", "Ali", "Malak", "Khaled", "Jana", "Hassan", "Laila", "Ziad", "Salma"];
const LAST = ["Hassan", "Mahmoud", "Ibrahim", "Saeed", "Fawzy", "Ezzat", "Ramadan", "Shawky", "Nasser", "Gamal"];

function rng(seed: number) {
    return () => {
        seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function slotTimes(s: ClinicSchedule, step: number): string[] {
    const [sh, sm] = s.start_time.split(":").map(Number);
    const [eh, em] = s.end_time.split(":").map(Number);
    const out: string[] = [];
    for (let m = sh * 60 + sm; m + step <= eh * 60 + em; m += step) {
        out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    }
    return out;
}

export interface DemoDb {
    version: number;
    seededFor: string;
    clinics: Clinic[];
    schedules: ClinicSchedule[];
    unavailable: UnavailableSlot[];
    patients: Patient[];
    appointments: Appointment[];
    staff: ClinicStaff[];
}

export const DEMO_DB_VERSION = 3;

export function buildSeed(today = new Date()): DemoDb {
    const rand = rng(20260109);
    const schedules = SEED_CLINICS.flatMap(scheduleFor);
    const appointments: Appointment[] = [];
    const todayStr = format(today, "yyyy-MM-dd");
    let n = 0;

    // Busy history and upcoming week for every clinic; the demo clinic gets the most.
    for (const clinic of SEED_CLINICS) {
        const step = clinic.slot_duration_minutes ?? 30;
        const fill = clinic.id === C(1) ? 0.55 : 0.25;
        for (let offset = -20; offset <= 10; offset++) {
            const day = addDays(today, offset);
            const sched = schedules.find((s) => s.clinic_id === clinic.id && s.day_of_week === day.getDay());
            if (!sched?.is_active) continue;
            const date = format(day, "yyyy-MM-dd");
            for (const time of slotTimes(sched, step)) {
                if (rand() > fill * (offset > 3 ? 0.5 : 1)) continue;
                const past = offset < 0 || (offset === 0 && time < format(today, "HH:mm"));
                const r = rand();
                let status: AppointmentStatus;
                if (past) status = r < 0.8 ? "completed" : r < 0.9 ? "no-show" : "cancelled";
                else status = r < 0.55 ? "confirmed" : r < 0.93 ? "pending" : "cancelled";
                const name = `${FIRST[Math.floor(rand() * FIRST.length)]} ${LAST[Math.floor(rand() * LAST.length)]}`;
                appointments.push({
                    id: `a-${++n}`, clinic_id: clinic.id, date, time, status,
                    patient_name: name,
                    patient_phone: `+20 10${Math.floor(rand() * 10)} ${String(Math.floor(rand() * 1e3)).padStart(3, "0")} ${String(Math.floor(rand() * 1e4)).padStart(4, "0")}`,
                    patient_id: null,
                    created_at: subDays(day, 2).toISOString(),
                });
            }
        }
    }

    // The demo patient's own history: two upcoming, three past.
    const mine: Array<[string, number, string, AppointmentStatus]> = [
        [C(1), 2, "11:30", "confirmed"],
        [C(6), 6, "12:20", "pending"],
        [C(7), -9, "18:40", "completed"],
        [C(4), -24, "14:00", "completed"],
        [C(2), -40, "16:30", "cancelled"],
    ];
    for (const [clinicId, offset, time, status] of mine) {
        // Slide forward to a day the clinic is actually open.
        let day = addDays(today, offset);
        for (let i = 0; i < 7 && !schedules.some((s) => s.clinic_id === clinicId && s.day_of_week === day.getDay() && s.is_active); i++) {
            day = addDays(day, 1);
        }
        const date = format(day, "yyyy-MM-dd");
        const clash = appointments.findIndex((a) => a.clinic_id === clinicId && a.date === date && a.time === time);
        if (clash >= 0) appointments.splice(clash, 1);
        appointments.push({
            id: `a-${++n}`, clinic_id: clinicId, date, time, status,
            patient_name: SEED_PATIENT.full_name, patient_phone: SEED_PATIENT.phone,
            patient_id: SEED_PATIENT.id, created_at: subDays(new Date(date), 3).toISOString(),
        });
    }

    const unavailable: UnavailableSlot[] = [{
        id: "u-1", clinic_id: C(1), date: format(addDays(today, 3), "yyyy-MM-dd"),
        start_time: "13:00:00", end_time: "15:00:00", reason: "Staff training",
    }];

    return {
        version: DEMO_DB_VERSION, seededFor: todayStr,
        clinics: SEED_CLINICS.map((c, i) => ({ ...c, created_at: subDays(today, 200 - i * 12).toISOString() })),
        schedules, unavailable, patients: [SEED_PATIENT], appointments,
        staff: SEED_STAFF.map((s) => ({ ...s })),
    };
}
