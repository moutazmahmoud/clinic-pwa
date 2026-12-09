"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { addDays, format, subDays } from "date-fns";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { clinicName } from "@/lib/localize";
import { formatDate, formatNumber, formatTime } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { PageHeader, StatCard, greetingKey } from "@/components/dashboard/Shell";
import PageLoading from "@/components/dashboard/PageLoading";
import { ApptActions, useClinicData } from "@/components/dashboard/ClinicData";
import { StatusPill } from "@/components/ui/brand";
import { Card, EmptyState } from "@/components/ui/Loading";

export default function ClinicOverview() {
    const t = useTranslations("ClinicDash");
    const d = useTranslations("Dash");
    const s = useTranslations("Status");
    const locale = useLocale();
    const { clinic, appts, setStatus } = useClinicData();

    const now = new Date();
    const today = format(now, "yyyy-MM-dd");
    const nowHM = format(now, "HH:mm");

    const stats = useMemo(() => {
        if (!appts) return null;
        const live = appts.filter((a) => a.status !== "cancelled");
        const todayList = live.filter((a) => a.date === today).sort((a, b) => a.time.localeCompare(b.time));
        const weekEnd = format(addDays(now, 6), "yyyy-MM-dd");
        const week = live.filter((a) => a.date >= today && a.date <= weekEnd);
        const from30 = format(subDays(now, 30), "yyyy-MM-dd");
        const past30 = appts.filter((a) => a.date >= from30 && a.date < today && (a.status === "completed" || a.status === "no-show"));
        const noShow = past30.length ? past30.filter((a) => a.status === "no-show").length / past30.length : 0;
        const days = Array.from({ length: 7 }, (_, i) => {
            const ds = format(addDays(now, i), "yyyy-MM-dd");
            return { date: ds, count: live.filter((a) => a.date === ds).length };
        });
        return {
            todayList, week: week.length, noShow,
            pending: appts.filter((a) => a.status === "pending" && a.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
            days,
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appts, today]);

    if (!clinic || !stats) return <PageLoading />;

    // The first visit that hasn't started yet is "now / next".
    const nextIdx = stats.todayList.findIndex((a) => a.time >= nowHM && (a.status === "confirmed" || a.status === "pending"));
    const pct = formatNumber(stats.noShow, locale, { style: "percent", maximumFractionDigits: 0 });

    return (
        <div className="animate-rise mx-auto max-w-6xl">
            <PageHeader
                title={d("greeting", { period: d(greetingKey()), name: clinicName(clinic, locale) })}
                subtitle={formatDate(today, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            />

            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <StatCard accent label={t("today")} value={formatNumber(stats.todayList.length, locale)} hint={t("todayCount", { n: stats.todayList.length, count: formatNumber(stats.todayList.length, locale) })} />
                <StatCard label={t("week")} value={formatNumber(stats.week, locale)} />
                <StatCard label={t("pending")} value={formatNumber(stats.pending.length, locale)} />
                <StatCard label={t("noShowRate")} value={pct} hint={t("last30")} />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.45fr_1fr]">
                <Card className="p-5 sm:p-6">
                    <div className="flex items-center justify-between">
                        <h2 className="font-display text-2xl font-semibold">{t("schedule")}</h2>
                        <Link href="/clinic/dashboard/bookings" className="inline-flex items-center gap-1 text-sm font-semibold text-pine-700 hover:underline">
                            {t("all")}<ArrowRight className="size-4 rtl:-scale-x-100" />
                        </Link>
                    </div>
                    {stats.todayList.length === 0 ? (
                        <EmptyState icon={CalendarDays} title={t("emptyToday")} className="mt-5 py-10" />
                    ) : (
                        <ol className="relative mt-5 space-y-2 before:absolute before:inset-y-3 before:start-[6.3rem] before:w-px before:bg-line">
                            {stats.todayList.map((a, i) => {
                                const isNext = i === nextIdx;
                                const done = a.status === "completed" || a.status === "no-show";
                                return (
                                    <li key={a.id} className={cn("relative flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-3 py-3 sm:flex-nowrap",
                                        isNext ? "bg-pine-50 ring-1 ring-pine-200" : "hover:bg-paper")}>
                                        <span className={cn("w-[4.6rem] shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums", done ? "text-muted" : "text-ink")}>{formatTime(a.time, locale)}</span>
                                        <span className={cn("relative z-10 size-2.5 shrink-0 rounded-full ring-4",
                                            isNext ? "bg-pine-600 ring-pine-50" : done ? "bg-line-strong ring-surface" : "bg-coral-500 ring-surface")} />
                                        <div className="min-w-0 flex-1">
                                            <p className={cn("truncate font-semibold", done && "text-muted")}>{a.patient_name}</p>
                                            <p className="truncate text-xs text-muted" dir="ltr">{a.patient_phone}</p>
                                        </div>
                                        {isNext && <span className="rounded-full bg-pine-600 px-2 py-0.5 text-[11px] font-bold uppercase text-white">{t("now")}</span>}
                                        <StatusPill status={a.status} label={s(a.status)} />
                                        <ApptActions appt={a} onStatus={(st) => setStatus(a.id, st)} compact />
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </Card>

                <div className="space-y-6">
                    <Card className="p-5 sm:p-6">
                        <h2 className="font-display text-xl font-semibold">{t("chartTitle")}</h2>
                        <WeekBars days={stats.days} locale={locale} />
                    </Card>

                    <Card className="p-5 sm:p-6">
                        <h2 className="font-display text-xl font-semibold">{t("pending")}</h2>
                        <ul className="mt-4 divide-y divide-line">
                            {stats.pending.slice(0, 5).map((a) => (
                                <li key={a.id} className="flex items-center gap-3 py-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold">{a.patient_name}</p>
                                        <p className="text-xs text-muted">{formatDate(a.date, locale)} · {formatTime(a.time, locale)}</p>
                                    </div>
                                    <ApptActions appt={a} onStatus={(st) => setStatus(a.id, st)} compact />
                                </li>
                            ))}
                            {stats.pending.length === 0 && <li className="py-6 text-center text-sm text-muted">—</li>}
                        </ul>
                    </Card>
                </div>
            </div>
        </div>
    );
}

/** Single-series bar chart: one hue, value labels on top, hover shows the date. */
function WeekBars({ days, locale }: { days: { date: string; count: number }[]; locale: string }) {
    const max = Math.max(4, ...days.map((d) => d.count));
    return (
        <div className="mt-6">
            <div className="flex h-44 items-end gap-2.5" role="img" aria-label={days.map((d) => `${d.date}: ${d.count}`).join(", ")}>
                {days.map((d, i) => (
                    <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
                        <span className="mb-1.5 text-center text-xs font-semibold tabular-nums text-ink-2">{formatNumber(d.count, locale)}</span>
                        <div className={cn("rounded-t-[4px] transition-colors", i === 0 ? "bg-pine-600" : "bg-pine-200 group-hover:bg-pine-500")}
                            style={{ height: `${Math.max(3, (d.count / max) * 100)}%` }} />
                        <span className="pointer-events-none absolute -top-9 start-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100 rtl:translate-x-1/2">
                            {formatDate(d.date, locale, { weekday: "long", day: "numeric", month: "short" })}
                        </span>
                    </div>
                ))}
            </div>
            <div className="mt-2 flex gap-2.5 border-t border-line pt-2">
                {days.map((d) => (
                    <span key={d.date} className="flex-1 text-center text-[11px] font-semibold text-muted">{formatDate(d.date, locale, { weekday: "short" })}</span>
                ))}
            </div>
        </div>
    );
}
