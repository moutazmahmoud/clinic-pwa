"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { addDays, format } from "date-fns";
import { ArrowRight, Clock3, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Clinic } from "@/types";
import { ClinicAvatar, Rating } from "@/components/ui/brand";
import { findArea, findSpecialty } from "@/constants";
import { clinicName, doctorName, pick } from "@/lib/localize";
import { formatDate, formatNumber, formatTime, getDaySlots } from "@/lib/slots";

/** First free slot in the next 4 days, for the "Next open" hint. */
function useNextOpen(clinic: Clinic) {
    const [next, setNext] = useState<{ date: string; times: string[] } | null | undefined>(undefined);
    useEffect(() => {
        let alive = true;
        (async () => {
            for (let i = 0; i < 4; i++) {
                const date = format(addDays(new Date(), i), "yyyy-MM-dd");
                const day = await getDaySlots(clinic, date).catch(() => null);
                const free = day?.slots.filter((s) => !s.taken).map((s) => s.time) ?? [];
                if (free.length) { if (alive) setNext({ date, times: free.slice(0, 3) }); return; }
            }
            if (alive) setNext(null);
        })();
        return () => { alive = false; };
    }, [clinic]);
    return next;
}

export function ClinicCard({ clinic }: { clinic: Clinic }) {
    const t = useTranslations("Search");
    const c = useTranslations("Common");
    const h = useTranslations("Hero");
    const locale = useLocale();
    const next = useNextOpen(clinic);
    const today = format(new Date(), "yyyy-MM-dd");
    const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");
    const dayLabel = (d: string) => d === today ? h("previewToday") : d === tomorrow ? h("previewTomorrow") : formatDate(d, locale, { weekday: "long" });

    return (
        <article className="group relative grid gap-5 rounded-[1.6rem] border border-line bg-surface p-5 transition-[box-shadow,border-color] hover:border-line-strong hover:shadow-[var(--shadow-card)] sm:grid-cols-[auto_1fr_auto] sm:p-6">
            <ClinicAvatar clinic={clinic} className="size-[4.5rem] rounded-[1.25rem]" iconClass="size-8" />

            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-pine-600 rtl:tracking-normal">{pick(findSpecialty(clinic.specialty).label, locale)}</span>
                    <Rating value={clinic.rating} count={clinic.reviews_count} locale={locale} />
                </div>
                <h3 className="mt-1 font-display text-2xl font-semibold leading-tight">
                    <Link href={`/clinics/${clinic.id}`} className="after:absolute after:inset-0 after:rounded-[1.6rem]">
                        {doctorName(clinic, locale) || clinicName(clinic, locale)}
                    </Link>
                </h3>
                {clinic.doctor_name && <p className="text-ink-2">{clinicName(clinic, locale)}</p>}
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" />{pick(findArea(clinic.area).label, locale)}</span>
                    {clinic.slot_duration_minutes && (
                        <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" />{c("minutes", { n: formatNumber(clinic.slot_duration_minutes, locale) })}</span>
                    )}
                </p>

                <div className="mt-4 min-h-9">
                    {next === undefined ? (
                        <div className="flex gap-2">{[0, 1, 2].map((i) => <div key={i} className="h-9 w-20 animate-pulse rounded-xl bg-ink/5" />)}</div>
                    ) : next ? (
                        <div className="relative z-10 flex flex-wrap items-center gap-2">
                            <span className="me-1 text-xs font-semibold text-muted">{t("nextOpen")} · {dayLabel(next.date)}</span>
                            {next.times.map((time) => (
                                <Link key={time} href={{ pathname: `/clinics/${clinic.id}`, query: { date: next.date, time }, hash: "book" }}
                                    className="rounded-xl border border-pine-200 bg-pine-50 px-3 py-1.5 text-sm font-semibold tabular-nums text-pine-700 transition-colors hover:bg-pine-600 hover:text-white">
                                    {formatTime(time, locale)}
                                </Link>
                            ))}
                        </div>
                    ) : null}
                </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-line pt-4 sm:flex-col sm:items-end sm:justify-between sm:border-0 sm:pt-0">
                {clinic.fee_egp ? (
                    <div className="sm:text-end">
                        <p className="text-xs text-muted">{t("from")}</p>
                        <p className="font-display text-2xl font-semibold">{formatNumber(clinic.fee_egp, locale)} <span className="text-sm font-normal text-muted">{c("egp")}</span></p>
                    </div>
                ) : <span />}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition-colors group-hover:bg-pine-600">
                    {t("book")}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                </span>
            </div>
        </article>
    );
}

export function ClinicCardSkeleton() {
    return (
        <div className="grid gap-5 rounded-[1.6rem] border border-line bg-surface p-6 sm:grid-cols-[auto_1fr_auto]">
            <div className="size-[4.5rem] animate-pulse rounded-[1.25rem] bg-ink/5" />
            <div className="space-y-3">
                <div className="h-3 w-24 animate-pulse rounded bg-ink/5" />
                <div className="h-6 w-56 animate-pulse rounded bg-ink/5" />
                <div className="h-4 w-40 animate-pulse rounded bg-ink/5" />
                <div className="flex gap-2 pt-2">{[0, 1, 2].map((i) => <div key={i} className="h-9 w-20 animate-pulse rounded-xl bg-ink/5" />)}</div>
            </div>
        </div>
    );
}
