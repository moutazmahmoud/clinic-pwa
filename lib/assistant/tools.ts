import type { Appointment, Clinic } from "@/types";
import { AREAS, SPECIALTIES, findArea, findSpecialty } from "@/constants";
import { addDaysTo, cairoNow, freeTimes, store, weekday } from "./data";

/** "16:30" -> "4:30 PM", so the model never has to convert. */
const label = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const offer = (times: string[], n: number) => times.slice(0, n).map((t) => ({ time: t, label: label(t) }));

const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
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
            description: "Free appointment times for one clinic (Cairo time). Give a date for that day only; leave it out to get the next days that have free times. Show patients the label; pass the 24h time to book_appointment.",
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

/**
 * Facts from earlier tool calls. The browser keeps it between turns and sends
 * it back, so the model doesn't search again each message or lose real ids.
 * It is checked on the way in (see cleanMemo) and the tools re-check every id.
 */
export interface Memo {
    clinics: { id: string; name: string; doctor: string }[];
    offered: { clinic_id: string; date: string; times: string[] }[];
}

export function cleanMemo(input: unknown): Memo {
    const m = (input ?? {}) as Partial<Memo>;
    const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
    const id = /^[\w-]{1,40}$/, date = /^\d{4}-\d{2}-\d{2}$/, time = /^\d{2}:\d{2}$/;
    return {
        clinics: (Array.isArray(m.clinics) ? m.clinics : []).filter((c) => id.test(c?.id)).slice(-6)
            .map((c) => ({ id: c.id, name: str(c.name, 60), doctor: str(c.doctor, 60) })),
        offered: (Array.isArray(m.offered) ? m.offered : []).filter((o) => id.test(o?.clinic_id) && date.test(o?.date)).slice(-3)
            .map((o) => ({ clinic_id: o.clinic_id, date: o.date, times: (Array.isArray(o.times) ? o.times : []).filter((t) => time.test(t)).slice(0, 8) })),
    };
}

// A short yes, in English or Arabic, with no new details in it.
const YES = /\b(yes|yeah|yep|yup|sure|ok|okay|confirm(ed)?|book it|go ahead|correct|right|please do)\b|(^|\s)(أيوه|ايوه|أيوة|ايوة|أيوا|ايوا|اه|آه|تمام|ماشي|أكد|اكد|أكّد|احجز|موافق|نعم|اوكي|أوكي|صح|يلا|ياريت)(\s|$|[.!،,])/i;
export const isConfirmation = (text: string) => text.length <= 80 && !/\d{6,}/.test(text.replace(/\s/g, "")) && YES.test(text);

/** What happened during a turn, for the cards under the reply. */
export interface Trace {
    clinicIds: string[];
    booking?: Booking;
    contact?: Contact;
    tools: string[];
    memo: Memo;
    /** The patient's latest message, to check a booking was really confirmed. */
    lastUser: string;
}

function remember(trace: Trace, clinic_id: string, date: string, times: string[]) {
    trace.memo.offered = [...trace.memo.offered.filter((o) => !(o.clinic_id === clinic_id && o.date === date)), { clinic_id, date, times: times.slice(0, 8) }].slice(-3);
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
            const known = trace.memo.clinics.filter((c) => !found.some((f) => f.id === c.id));
            trace.memo.clinics = [...known, ...found.map((c) => ({ id: c.id, name: c.name, doctor: c.doctor_name ?? "" }))].slice(-6);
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
                remember(trace, clinic.id, args.date, r.times);
                return { date: args.date, weekday: DAY[weekday(args.date)], open: r.open, free_times: offer(r.times, 5), more: Math.max(0, r.times.length - 5) };
            }
            const days: { date: string; weekday: string; free_times: ReturnType<typeof offer> }[] = [];
            for (let i = 0; i < 14 && days.length < 2; i++) {
                const date = addDaysTo(today, i);
                const r = await freeTimes(clinic, date);
                if (r.times.length) {
                    days.push({ date, weekday: DAY[weekday(date)], free_times: offer(r.times, 4) });
                    remember(trace, clinic.id, date, r.times);
                }
            }
            return days.length ? { days } : { days: [], note: "No free times in the next two weeks." };
        }

        case "book_appointment": {
            // Checked here, not left to the model: the patient's own last message must be a yes.
            if (args.patient_confirmed !== true || !isConfirmation(trace.lastUser)) {
                return { error: "Not booked: the patient hasn't confirmed yet. Show the one-line summary and ask them to confirm." };
            }
            const clinic = await clinicById(args.clinic_id);
            if (!clinic) return { error: "Unknown clinic_id." };
            const name = typeof args.patient_name === "string" ? args.patient_name.trim().slice(0, 80) : "";
            if (name.length < 2) return { error: "Ask for the patient's full name." };
            const phone = normalizePhone(String(args.patient_phone ?? ""));
            if (!phone) return { error: "That isn't a valid Egyptian mobile number (01X XXXX XXXX). Ask again." };
            const date = String(args.date ?? ""), time = String(args.time ?? "").slice(0, 5);
            const free = await freeTimes(clinic, date);
            if (!free.times.includes(time)) return { error: "That time isn't free any more.", free_times: offer(free.times, 5) };

            const row: Appointment = {
                id: crypto.randomUUID(), clinic_id: clinic.id, date, time, status: "pending",
                patient_name: name, patient_phone: phone, patient_id: null, created_at: new Date().toISOString(),
            };
            if ((await store.insert(row)) === "taken") return { error: "Someone just took that time.", free_times: offer(free.times.filter((t) => t !== time), 5) };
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
