"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarPlus, Check, MessageCircle } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import { LAST_BOOKING_KEY, type LastBooking } from "@/components/clinics/BookingPanel";
import { useSession } from "@/lib/session";
import { formatDate, formatTime } from "@/lib/slots";

const noop = () => () => {};

export default function Confirmation() {
    const t = useTranslations("Confirm");
    const locale = useLocale();
    const { user } = useSession();
    // undefined on the server, the stored string (or null) in the browser.
    const raw = useSyncExternalStore(noop, () => sessionStorage.getItem(LAST_BOOKING_KEY), () => undefined);
    const b = useMemo<LastBooking | null | undefined>(() => {
        if (raw === undefined) return undefined;
        try { return JSON.parse(raw ?? "null"); } catch { return null; }
    }, [raw]);

    if (b === undefined) return <SiteHeader />;
    if (!b) {
        return (
            <>
                <SiteHeader />
                <main className="mx-auto max-w-md px-4 py-24 text-center">
                    <ButtonLink href="/clinics">{t("home")}</ButtonLink>
                </main>
            </>
        );
    }

    const code = b.id.replace(/^a-/, "").slice(-6).toUpperCase();
    const date = formatDate(b.date, locale, { weekday: "long", day: "numeric", month: "long" });
    const time = formatTime(b.time, locale);
    const msg = t("whatsappMsg", { clinic: b.clinicName, name: b.name, date, time, code });
    const wa = `https://wa.me/${b.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;

    const start = b.date.replace(/-/g, "") + "T" + b.time.replace(":", "") + "00";
    const ics = `data:text/calendar;charset=utf-8,${encodeURIComponent(
        ["BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", `DTSTART:${start}`, `SUMMARY:${b.clinicName}`, `DESCRIPTION:Mawid ${code}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n"),
    )}`;

    return (
        <>
            <SiteHeader />
            <main className="mx-auto max-w-lg px-4 pb-24 pt-12">
                <div className="animate-rise text-center">
                    <div className="mx-auto grid size-16 place-items-center rounded-full bg-pine-600 text-white shadow-[0_12px_30px_-12px_rgb(15_110_95)]">
                        <Check className="size-8" strokeWidth={2.5} />
                    </div>
                    <h1 className="mt-6 font-display text-4xl font-medium">{t("title")}</h1>
                    <p className="mt-3 text-ink-2">{t("body", { clinic: b.clinicName })}</p>
                </div>

                {/* Ticket */}
                <div className="animate-rise relative mt-10 [animation-delay:120ms]">
                    <div className="rounded-t-[1.75rem] border border-b-0 border-line bg-surface px-7 pb-6 pt-7">
                        <p className="text-sm text-muted">{b.clinicName}</p>
                        <p className="mt-2 font-display text-3xl font-semibold">{time}</p>
                        <p className="text-lg text-ink-2">{date}</p>
                        <p className="mt-4 text-sm text-muted">{b.name}</p>
                    </div>
                    <div className="relative h-6 border-x border-line bg-surface">
                        <span className="absolute -start-3 top-0 size-6 rounded-full border border-line bg-paper [clip-path:inset(0_0_0_50%)] rtl:[clip-path:inset(0_50%_0_0)]" />
                        <span className="absolute -end-3 top-0 size-6 rounded-full border border-line bg-paper [clip-path:inset(0_50%_0_0)] rtl:[clip-path:inset(0_0_0_50%)]" />
                        <span className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-line" />
                    </div>
                    <div className="flex items-center justify-between rounded-b-[1.75rem] border border-t-0 border-line bg-surface px-7 pb-7 pt-4">
                        <span className="text-sm text-muted">{t("code")}</span>
                        <span className="font-mono text-xl font-semibold tracking-[0.2em]">{code}</span>
                    </div>
                </div>

                <div className="animate-rise mt-8 grid gap-3 [animation-delay:200ms]">
                    <a href={wa} target="_blank" rel="noreferrer"
                        className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-[#1fa855] font-semibold text-white transition-colors hover:bg-[#178a45]">
                        <MessageCircle className="size-5" />
                        {t("whatsapp")}
                    </a>
                    <a href={ics} download="mawid-appointment.ics"
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface font-semibold hover:bg-paper">
                        <CalendarPlus className="size-5" />
                        {t("addToCalendar")}
                    </a>
                    {user?.role === "patient" ? (
                        <ButtonLink href="/patient/dashboard" variant="ghost">{t("myBookings")}</ButtonLink>
                    ) : (
                        <ButtonLink href="/" variant="ghost">{t("home")}</ButtonLink>
                    )}
                </div>
            </main>
        </>
    );
}
