"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { format, subDays } from "date-fns";
import { Plus, Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Appointment, Clinic } from "@/types";
import { api } from "@/lib/data";
import { AREAS, SPECIALTIES, findArea, findSpecialty } from "@/constants";
import { clinicName, doctorName, pick } from "@/lib/localize";
import { formatNumber } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { PageHeader, StatCard } from "@/components/dashboard/Shell";
import PageLoading from "@/components/dashboard/PageLoading";
import { ButtonLink } from "@/components/ui/Button";
import { ClinicAvatar, Rating } from "@/components/ui/brand";
import { Card } from "@/components/ui/Loading";

export default function AdminOverview() {
    const t = useTranslations("Admin");
    const locale = useLocale();
    const [clinics, setClinics] = useState<Clinic[] | null>(null);
    const [appts, setAppts] = useState<Appointment[]>([]);
    const [patients, setPatients] = useState(0);
    const [q, setQ] = useState("");
    const [area, setArea] = useState("");

    useEffect(() => {
        Promise.all([api.listClinics({ includeInactive: true }), api.listAllAppointments(), api.countPatients()])
            .then(([c, a, p]) => { setClinics(c); setAppts(a); setPatients(p); });
    }, []);

    const stats = useMemo(() => {
        const from = format(subDays(new Date(), 30), "yyyy-MM-dd");
        const recent = appts.filter((a) => a.date >= from && a.status !== "cancelled");
        const closed = recent.filter((a) => a.status === "completed" || a.status === "no-show");
        const byClinic = new Map(clinics?.map((c) => [c.id, c.specialty]) ?? []);
        const bySpec = SPECIALTIES.map((s) => ({ spec: s, n: recent.filter((a) => byClinic.get(a.clinic_id) === s.key).length }))
            .filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
        return {
            recent: recent.length,
            completion: closed.length ? closed.filter((a) => a.status === "completed").length / closed.length : 0,
            bySpec,
            perClinic: new Map(clinics?.map((c) => [c.id, recent.filter((a) => a.clinic_id === c.id).length]) ?? []),
        };
    }, [appts, clinics]);

    if (!clinics) return <PageLoading />;

    const toggle = async (c: Clinic) => {
        setClinics(clinics.map((x) => (x.id === c.id ? { ...x, is_active: !x.is_active } : x)));
        await api.updateClinic(c.id, { is_active: !c.is_active });
    };

    const needle = q.trim().toLowerCase();
    const shown = clinics.filter((c) => (!area || c.area === area) &&
        (!needle || [c.name, c.name_ar, c.doctor_name, c.doctor_name_ar, c.email].some((s) => s?.toLowerCase().includes(needle))));
    const maxSpec = Math.max(1, ...stats.bySpec.map((x) => x.n));
    const active = clinics.filter((c) => c.is_active).length;

    return (
        <div className="animate-rise mx-auto max-w-6xl">
            <PageHeader title={t("title")} action={<ButtonLink href="/admin/clinics/new" size="sm"><Plus />{t("newTitle")}</ButtonLink>} />

            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <StatCard accent label={t("clinics")} value={formatNumber(clinics.length, locale)} hint={`${formatNumber(active, locale)} ${t("active")}`} />
                <StatCard label={t("bookings30")} value={formatNumber(stats.recent, locale)} />
                <StatCard label={t("patients")} value={formatNumber(patients, locale)} />
                <StatCard label={t("completion")} value={formatNumber(stats.completion, locale, { style: "percent", maximumFractionDigits: 0 })} />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
                <Card className="p-5 sm:p-6">
                    <h2 className="font-display text-xl font-semibold">{t("bySpecialty")}</h2>
                    <ul className="mt-5 space-y-3.5">
                        {stats.bySpec.map(({ spec, n }) => (
                            <li key={spec.key}>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="flex items-center gap-2 font-medium"><spec.icon className="size-4 text-muted" />{pick(spec.label, locale)}</span>
                                    <span className="font-semibold tabular-nums">{formatNumber(n, locale)}</span>
                                </div>
                                <div className="mt-1.5 h-2 rounded-full bg-paper">
                                    <div className="h-2 rounded-full bg-pine-500" style={{ width: `${(n / maxSpec) * 100}%` }} />
                                </div>
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card className="overflow-hidden">
                    <div className="flex flex-wrap items-center gap-3 border-b border-line p-5">
                        <h2 className="me-auto font-display text-xl font-semibold">{t("allClinics")}</h2>
                        <select value={area} onChange={(e) => setArea(e.target.value)} className="h-9 rounded-full border border-line bg-surface px-3 text-sm outline-none">
                            <option value="">{pick({ en: "All areas", ar: "كل المناطق" }, locale)}</option>
                            {AREAS.map((a) => <option key={a.key} value={a.key}>{pick(a.label, locale)}</option>)}
                        </select>
                        <label className="relative">
                            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")}
                                className="h-9 w-52 rounded-full border border-line bg-surface pe-3 ps-9 text-sm outline-none focus:border-pine-500" />
                        </label>
                    </div>
                    <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
                        {shown.map((c) => (
                            <li key={c.id} className={cn("flex items-center gap-4 px-5 py-3.5", !c.is_active && "bg-paper/60")}>
                                <ClinicAvatar clinic={c} className="size-11 rounded-xl" iconClass="size-5" />
                                <div className="min-w-0 flex-1">
                                    <Link href={`/clinics/${c.id}`} className="block truncate font-semibold hover:underline">{clinicName(c, locale)}</Link>
                                    <p className="truncate text-xs text-muted">
                                        {doctorName(c, locale)} · {pick(findSpecialty(c.specialty).label, locale)} · {pick(findArea(c.area).label, locale)}
                                    </p>
                                </div>
                                <div className="hidden text-end sm:block">
                                    <Rating value={c.rating} locale={locale} />
                                    <p className="text-xs text-muted">{formatNumber(stats.perClinic.get(c.id) ?? 0, locale)} / 30d</p>
                                </div>
                                <button onClick={() => toggle(c)} role="switch" aria-checked={c.is_active}
                                    className={cn("rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition-colors",
                                        c.is_active ? "bg-pine-50 text-pine-700 ring-pine-700/15 hover:bg-pine-100" : "bg-surface text-muted ring-line hover:text-ink")}>
                                    {c.is_active ? t("active") : t("hidden")}
                                </button>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
        </div>
    );
}
