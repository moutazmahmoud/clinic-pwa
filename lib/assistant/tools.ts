import type { Appointment, Clinic } from "@/types";
import { AREAS, SPECIALTIES, findArea, findSpecialty } from "@/constants";
import { addDaysTo, cairoNow, freeTimes, store } from "./data";
import { normalizePhone } from "./guardrails";

/** Tool definitions in the OpenAI-compatible format every provider here accepts. */
export const TOOLS = [
    {
        type: "function",
        function: {
            name: "search_clinics",
            description: "Find active clinics. Filter by specialty and/or area, or by a doctor or clinic name. Returns up to 6 clinics, best rated first.",
            parameters: {
                type: "object",
                properties: {
                    specialty: { type: "string", enum: SPECIALTIES.map((s) => s.key) },
                    area: { type: "string", enum: AREAS.map((a) => a.key) },
                    name: { type: "string", description: "Part of a doctor's or clinic's name, in English or Arabic" },
                },
            },
        },
    },
    {
        type: "function",
        function: {
            name: "get_available_times",
            description: "Free appointment times for one clinic. Give a date for that day only; leave it out to get the next days that have free times. Times are 24h Cairo time.",
            parameters: {
                type: "object",
                properties: {
                    clinic_id: { type: "string" },
                    date: { type: "string", description: "yyyy-MM-dd" },
                },
                required: ["clinic_id"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "book_appointment",
            description: "Book a time for the patient. Only call it after you showed the patient a summary (clinic, day, time, name, phone) and they clearly said yes in their last message.",
            parameters: {
                type: "object",
                properties: {
                    clinic_id: { type: "string" },
                    date: { type: "string", description: "yyyy-MM-dd" },
                    time: { type: "string", description: "HH:mm, 24h, one of the free times" },
                    patient_name: { type: "string" },
                    patient_phone: { type: "string", description: "Egyptian mobile number" },
                    patient_confirmed: { type: "boolean", description: "true only if the patient's last message confirmed this exact summary" },
                },
                required: ["clinic_id", "date", "time", "patient_name", "patient_phone", "patient_confirmed"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "contact_clinic",
            description: "The clinic's phone and WhatsApp, for when the patient wants a person, has a question you can't answer, or wants to change or cancel a booking.",
            parameters: { type: "object", properties: { clinic_id: { type: "string" } }, required: ["clinic_id"] },
        },
    },
] as const;

export interface Booking {
    code: string;
    clinicId: string;
    clinicName: string;
    clinicNameAr: string;
    date: string;
    time: string;
    patientName: string;
}

export interface Contact {
    clinicName: string;
    clinicNameAr: string;
    phone: string;
    whatsapp: string;
}

/** What happened during a turn, for the cards under the reply. */
export interface Trace {
    clinicIds: string[];
    booking?: Booking;
    contact?: Contact;
    tools: string[];
}

const brief = (c: Clinic) => ({
    id: c.id,
    clinic: c.name, clinic_ar: c.name_ar,
    doctor: c.doctor_name, doctor_ar: c.doctor_name_ar,
    specialty: findSpecialty(c.specialty).label.en,
    area: findArea(c.area).label.en,
    address: c.address, fee_egp: c.fee_egp, rating: c.rating,
});

async function clinicById(id: unknown) {
    return (await store.clinics()).find((c) => c.id === id) ?? null;
}

export async function runTool(name: string, args: Record<string, unknown>, trace: Trace): Promise<unknown> {
    trace.tools.push(name);
    switch (name) {
        case "search_clinics": {
            const q = typeof args.name === "string" ? args.name.trim().toLowerCase() : "";
            const found = (await store.clinics())
                .filter((c) => (!args.specialty || c.specialty === args.specialty) && (!args.area || c.area === args.area))
                .filter((c) => !q || [c.name, c.name_ar, c.doctor_name, c.doctor_name_ar].some((s) => s?.toLowerCase().includes(q)))
                .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
                .slice(0, 6);
            trace.clinicIds.push(...found.map((c) => c.id));
            return found.length ? found.map(brief) : { clinics: [], note: "No match. Try without the area, or another specialty." };
        }

        case "get_available_times": {
            const clinic = await clinicById(args.clinic_id);
            if (!clinic) return { error: "Unknown clinic_id. Search first." };
            const today = cairoNow().date;
            if (typeof args.date === "string") {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(args.date)) return { error: "date must be yyyy-MM-dd" };
                if (args.date < today) return { error: "That date has passed." };
                const r = await freeTimes(clinic, args.date);
                return { date: args.date, open: r.open, free_times: r.times.slice(0, 16), more: Math.max(0, r.times.length - 16) };
            }
            const days: { date: string; free_times: string[] }[] = [];
            for (let i = 0; i < 14 && days.length < 3; i++) {
                const date = addDaysTo(today, i);
                const r = await freeTimes(clinic, date);
                if (r.times.length) days.push({ date, free_times: r.times.slice(0, 8) });
            }
            return days.length ? { days } : { days: [], note: "No free times in the next two weeks." };
        }

        case "book_appointment": {
            if (args.patient_confirmed !== true) return { error: "Not booked. Show the summary and wait for the patient to say yes." };
            const clinic = await clinicById(args.clinic_id);
            if (!clinic) return { error: "Unknown clinic_id." };
            const name = typeof args.patient_name === "string" ? args.patient_name.trim().slice(0, 80) : "";
            if (name.length < 2) return { error: "Ask for the patient's full name." };
            const phone = normalizePhone(String(args.patient_phone ?? ""));
            if (!phone) return { error: "That isn't a valid Egyptian mobile number (01X XXXX XXXX). Ask again." };
            const date = String(args.date ?? ""), time = String(args.time ?? "").slice(0, 5);
            const free = await freeTimes(clinic, date);
            if (!free.times.includes(time)) return { error: "That time isn't free any more.", free_times: free.times.slice(0, 8) };

            const row: Appointment = {
                id: crypto.randomUUID(), clinic_id: clinic.id, date, time, status: "pending",
                patient_name: name, patient_phone: phone, patient_id: null, created_at: new Date().toISOString(),
            };
            if ((await store.insert(row)) === "taken") return { error: "Someone just took that time.", free_times: free.times.filter((t) => t !== time).slice(0, 8) };
            const code = row.id.slice(-6).toUpperCase();
            trace.booking = { code, clinicId: clinic.id, clinicName: clinic.name, clinicNameAr: clinic.name_ar ?? clinic.name, date, time, patientName: name };
            return { booked: true, code, status: "pending", note: "The clinic confirms by phone or WhatsApp." };
        }

        case "contact_clinic": {
            const clinic = await clinicById(args.clinic_id);
            if (!clinic) return { error: "Unknown clinic_id." };
            trace.contact = {
                clinicName: clinic.name, clinicNameAr: clinic.name_ar ?? clinic.name,
                phone: clinic.phone, whatsapp: `https://wa.me/${clinic.phone.replace(/\D/g, "")}`,
            };
            return { phone: clinic.phone, whatsapp: true, note: "The site shows call and WhatsApp buttons under your reply." };
        }
    }
    return { error: `Unknown tool ${name}` };
}
