"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { format } from "date-fns";
import { Search } from "lucide-react";
import type { AppointmentStatus } from "@/types";
import { formatDate, formatTime } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/Shell";
import PageLoading from "@/components/dashboard/PageLoading";
import { ApptActions, useClinicData } from "@/components/dashboard/ClinicData";
import { StatusPill } from "@/components/ui/brand";
import { Card } from "@/components/ui/Loading";

const STATUSES: AppointmentStatus[] = ["pending", "confirmed", "completed", "no-show", "cancelled"];

export default function ClinicBookings() {
    const t = useTranslations("ClinicDash");
    const d = useTranslations("Dash");
    const s = useTranslations("Status");
    const c = useTranslations("Common");
    const locale = useLocale();
    const { appts, setStatus } = useClinicData();
    const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
    const [status, setStatusFilter] = useState<AppointmentStatus | "">("");
    const [q, setQ] = useState("");

    const today = format(new Date(), "yyyy-MM-dd");
    const rows = useMemo(() => {
        if (!appts) return [];
        const needle = q.trim().toLowerCase();
        return appts
            .filter((a) => (when === "upcoming" ? a.date >= today : a.date < today))
            .filter((a) => !status || a.status === status)
            .filter((a) => !needle || a.patient_name.toLowerCase().includes(needle) || a.patient_phone.replace(/\s/g, "").includes(needle.replace(/\s/g, "")))
            .sort((a, b) => (when === "upcoming" ? 1 : -1) * (a.date + a.time).localeCompare(b.date + b.time));
    }, [appts, when, status, q, today]);

    if (!appts) return <PageLoading />;

    return (
        <div className="animate-rise mx-auto max-w-6xl">
            <PageHeader title={d("bookings")} />

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="flex rounded-full bg-surface p-1 ring-1 ring-line">
                    {(["upcoming", "past"] as const).map((w) => (
                        <button key={w} onClick={() => setWhen(w)}
                            className={cn("rounded-full px-4 py-2 text-sm font-semibold", when === w ? "bg-ink text-white" : "text-ink-2 hover:text-ink")}>
                            {w === "upcoming" ? t("filterUpcoming") : t("filterPast")}
                        </button>
                    ))}
                </div>
                <div className="scrollbar-none flex gap-1.5 overflow-x-auto">
                    <FilterChip active={!status} onClick={() => setStatusFilter("")}>{c("all")}</FilterChip>
                    {STATUSES.map((st) => (
                        <FilterChip key={st} active={status === st} onClick={() => setStatusFilter(st)}>{s(st)}</FilterChip>
                    ))}
                </div>
                <label className="relative lg:ms-auto lg:w-72">
                    <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")}
                        className="h-10 w-full rounded-full border border-line bg-surface pe-4 ps-10 text-sm outline-none focus:border-pine-500 focus:ring-4 focus:ring-pine-500/10" />
                </label>
            </div>

            <Card className="mt-5 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-sm">
                        <thead>
                            <tr className="border-b border-line bg-paper/60 text-start text-xs font-semibold uppercase tracking-wide text-muted rtl:tracking-normal">
                                <th className="px-5 py-3 text-start">{t("when")}</th>
                                <th className="px-5 py-3 text-start">{t("patient")}</th>
                                <th className="px-5 py-3 text-start">{t("status")}</th>
                                <th className="px-5 py-3 text-end">{t("actions")}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {rows.slice(0, 80).map((a) => (
                                <tr key={a.id} className="hover:bg-paper/50">
                                    <td className="px-5 py-3.5">
                                        <p className="font-semibold tabular-nums">{formatTime(a.time, locale)}</p>
                                        <p className="text-xs text-muted">{a.date === today ? <span className="font-semibold text-pine-700">{t("today")}</span> : formatDate(a.date, locale)}</p>
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <p className="font-semibold">{a.patient_name}</p>
                                        <p className="text-xs text-muted" dir="ltr">{a.patient_phone}</p>
                                    </td>
                                    <td className="px-5 py-3.5"><StatusPill status={a.status} label={s(a.status)} /></td>
                                    <td className="px-5 py-3.5"><div className="flex justify-end"><ApptActions appt={a} onStatus={(st) => setStatus(a.id, st)} /></div></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {rows.length === 0 && <p className="py-14 text-center text-muted">{t("noResults")}</p>}
            </Card>
        </div>
    );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button onClick={onClick}
            className={cn("shrink-0 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors",
                active ? "border-pine-600 bg-pine-50 text-pine-700" : "border-line bg-surface text-ink-2 hover:text-ink")}>
            {children}
        </button>
    );
}
