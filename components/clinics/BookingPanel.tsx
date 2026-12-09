"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { addDays, format } from "date-fns";
import { CalendarCheck2, Info } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import type { Clinic, ClinicSchedule } from "@/types";
import { api, SlotTakenError } from "@/lib/data";
import { useSession } from "@/lib/session";
import { formatDate, formatNumber, formatTime, getDaySlots, type DaySlots } from "@/lib/slots";
import { clinicName } from "@/lib/localize";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";

export const LAST_BOOKING_KEY = "mawid-last-booking";

export interface LastBooking {
    id: string;
    clinicId: string;
    clinicName: string;
    phone: string;
    name: string;
    date: string;
    time: string;
}

interface Props {
    clinic: Clinic;
    schedules: ClinicSchedule[];
    initialDate?: string;
    initialTime?: string;
}

export function BookingPanel({ clinic, schedules, initialDate, initialTime }: Props) {
    const t = useTranslations("Booking");
    const c = useTranslations("Common");
    const h = useTranslations("Hero");
    const locale = useLocale();
    const router = useRouter();
    const { user } = useSession();

    const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(new Date(), i)), []);
    const openDays = new Set(schedules.filter((s) => s.is_active).map((s) => s.day_of_week));
    const firstOpen = days.find((d) => openDays.has(d.getDay()));
    const [date, setDate] = useState(initialDate ?? (firstOpen ? format(firstOpen, "yyyy-MM-dd") : format(days[0], "yyyy-MM-dd")));
    const [time, setTime] = useState<string | null>(initialTime ?? null);
    // Slots are tagged with their date, so a stale day's slots never show while the next loads.
    const [loaded, setLoaded] = useState<{ date: string; data: DaySlots } | null>(null);
    const slots = loaded?.date === date ? loaded.data : null;
    const refresh = (d: string) => getDaySlots(clinic, d)
        .then((data) => setLoaded({ date: d, data }))
        .catch(() => setLoaded({ date: d, data: { open: false, slots: [] } }));
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (user?.role !== "patient") return;
        api.getMyPatient().then((p) => {
            if (!p) return;
            setName((n) => n || p.full_name);
            setPhone((v) => v || p.phone);
        });
    }, [user]);

    useEffect(() => {
        refresh(date);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clinic, date]);

    const pickDay = (d: string) => {
        if (d === date) return;
        setDate(d);
        setTime(null);
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!time) return;
        setBusy(true);
        setError(null);
        try {
            const appt = await api.book({ clinic_id: clinic.id, date, time, patient_name: name.trim(), patient_phone: phone.trim() });
            const last: LastBooking = {
                id: appt.id, clinicId: clinic.id, clinicName: clinicName(clinic, locale), phone: clinic.phone, name: appt.patient_name, date, time,
            };
            sessionStorage.setItem(LAST_BOOKING_KEY, JSON.stringify(last));
            router.push("/book/confirmation");
        } catch (err) {
            if (err instanceof SlotTakenError) {
                setError(t("taken"));
                setTime(null);
                refresh(date);
            } else setError(c("error"));
            setBusy(false);
        }
    };

    const free = slots?.slots.filter((s) => !s.taken).length ?? 0;
    const today = format(new Date(), "yyyy-MM-dd");

    return (
        <form onSubmit={submit} id="book" className="scroll-mt-24 overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-[var(--shadow-lift)]">
            <div className="border-b border-line px-6 pb-5 pt-6">
                <h2 className="font-display text-2xl font-semibold">{t("title")}</h2>
                {clinic.fee_egp ? (
                    <p className="mt-1 text-sm text-muted">{formatNumber(clinic.fee_egp, locale)} {c("egp")} · {t("free")}</p>
                ) : null}
            </div>

            <div className="space-y-6 p-6">
                <section>
                    <h3 className="text-sm font-semibold text-ink-2">{t("pickDay")}</h3>
                    <div className="scrollbar-none -mx-6 mt-3 flex snap-x scroll-px-6 gap-2 overflow-x-auto px-6 pb-1">
                        {days.map((d) => {
                            const ds = format(d, "yyyy-MM-dd");
                            const open = openDays.has(d.getDay());
                            const active = ds === date;
                            return (
                                <button type="button" key={ds} disabled={!open} onClick={() => pickDay(ds)}
                                    aria-pressed={active}
                                    className={cn(
                                        "flex w-[4.25rem] shrink-0 snap-start flex-col items-center rounded-2xl border py-2.5 transition-all",
                                        active ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-pine-500",
                                        !open && "cursor-not-allowed border-dashed opacity-40 hover:border-line",
                                    )}>
                                    <span className={cn("text-[11px] font-semibold uppercase", active ? "text-white/70" : "text-muted")}>
                                        {ds === today ? h("previewToday") : formatDate(ds, locale, { weekday: "short" })}
                                    </span>
                                    <span className="font-display text-xl font-semibold leading-tight">{formatDate(ds, locale, { day: "numeric" })}</span>
                                    <span className={cn("text-[11px]", active ? "text-white/70" : "text-muted")}>{formatDate(ds, locale, { month: "short" })}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section>
                    <h3 className="text-sm font-semibold text-ink-2">{t("pickTime")}</h3>
                    <div className="mt-3 min-h-24">
                        {!slots ? (
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-11 animate-pulse rounded-xl bg-ink/5" />)}
                            </div>
                        ) : !slots.open ? (
                            <Notice>{t("closedDay")}</Notice>
                        ) : free === 0 ? (
                            <Notice>{t("fullDay")}</Notice>
                        ) : (
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                {slots.slots.map((s) => (
                                    <button type="button" key={s.time} disabled={s.taken} onClick={() => setTime(s.time)} aria-pressed={time === s.time}
                                        className={cn(
                                            "h-11 rounded-xl border text-sm font-semibold tabular-nums transition-all",
                                            time === s.time
                                                ? "border-pine-600 bg-pine-600 text-white shadow-[0_8px_18px_-10px_rgb(15_110_95)]"
                                                : "border-line hover:border-pine-500 hover:text-pine-700",
                                            s.taken && "cursor-not-allowed border-transparent bg-paper text-muted/60 line-through hover:border-transparent hover:text-muted/60",
                                        )}>
                                        {formatTime(s.time, locale)}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                <section className={cn("space-y-4 transition-opacity", !time && "pointer-events-none opacity-40")}>
                    <h3 className="text-sm font-semibold text-ink-2">{t("yourDetails")}</h3>
                    <Field label={t("name")} htmlFor="b-name">
                        <Input id="b-name" required minLength={3} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                    </Field>
                    <Field label={t("phone")} hint={t("phoneHint")} htmlFor="b-phone">
                        <Input id="b-phone" required type="tel" inputMode="tel" autoComplete="tel" dir="ltr" pattern="[+0-9 ]{8,}"
                            value={phone} onChange={(e) => setPhone(e.target.value)} className="rtl:text-right" />
                    </Field>
                </section>

                {error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</p>}

                <div>
                    <Button type="submit" size="lg" className="w-full" disabled={!time} loading={busy}>
                        <CalendarCheck2 />
                        {time ? `${t("confirm")} · ${t("summary", { date: formatDate(date, locale), time: formatTime(time, locale) })}` : t("confirm")}
                    </Button>
                    {!user && (
                        <p className="mt-3 text-center text-sm text-muted">
                            {t.rich("loginNudge", { link: (ch) => <Link href="/login" className="font-semibold text-pine-700 underline underline-offset-2">{ch}</Link> })}
                        </p>
                    )}
                </div>
            </div>
        </form>
    );
}

function Notice({ children }: { children: React.ReactNode }) {
    return (
        <p className="flex items-center gap-2.5 rounded-2xl bg-paper px-4 py-4 text-sm text-ink-2">
            <Info className="size-4 shrink-0 text-muted" />
            {children}
        </p>
    );
}
