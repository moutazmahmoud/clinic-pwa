import { addMinutes, format, isBefore, parse } from "date-fns";
import type { Clinic } from "@/types";
import { api } from "./data";

export interface DaySlots {
    open: boolean;
    slots: { time: string; taken: boolean }[];
}

/** All slots for a clinic on a date, marking taken, blocked and past ones as unavailable. */
export async function getDaySlots(clinic: Clinic, date: string, now = new Date()): Promise<DaySlots> {
    const day = new Date(`${date}T12:00:00`).getDay();
    const [schedules, blocked, booked] = await Promise.all([
        api.getSchedules(clinic.id),
        api.listUnavailable(clinic.id, date),
        api.getBookedTimes(clinic.id, date),
    ]);
    const sched = schedules.find((s) => s.day_of_week === day && s.is_active);
    if (!sched) return { open: false, slots: [] };

    const blockedToday = blocked.filter((b) => b.date === date);
    const step = clinic.slot_duration_minutes || 30;
    const isToday = date === format(now, "yyyy-MM-dd");
    const nowHM = format(now, "HH:mm");
    const end = parse(sched.end_time.slice(0, 5), "HH:mm", now);
    const slots: DaySlots["slots"] = [];

    for (let t = parse(sched.start_time.slice(0, 5), "HH:mm", now); !isBefore(end, addMinutes(t, step)); t = addMinutes(t, step)) {
        const time = format(t, "HH:mm");
        if (isToday && time <= nowHM) continue;
        const isBlocked = blockedToday.some((b) => time >= b.start_time.slice(0, 5) && time < b.end_time.slice(0, 5));
        if (isBlocked) continue;
        slots.push({ time, taken: booked.includes(time) });
    }
    return { open: true, slots };
}

/** "14:30" -> "2:30 PM" / "٢:٣٠ م" */
export function formatTime(time: string, locale: string) {
    const [h, m] = time.split(":").map(Number);
    const d = new Date(2000, 0, 1, h, m);
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", { hour: "numeric", minute: "2-digit" }).format(d);
}

export function formatDate(date: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", opts).format(new Date(`${date}T12:00:00`));
}

export function formatNumber(n: number, locale: string, opts?: Intl.NumberFormatOptions) {
    return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", opts).format(n);
}
