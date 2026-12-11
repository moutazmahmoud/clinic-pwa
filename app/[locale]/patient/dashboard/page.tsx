"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { format } from "date-fns";
import { CalendarDays, CalendarX2, MapPin, MessageCircle, Navigation, RotateCcw } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Appointment, Clinic } from "@/types";
import { api } from "@/lib/data";
import { useSession } from "@/lib/session";
import { clinicAddress, clinicName, doctorName, pick } from "@/lib/localize";
import { findSpecialty } from "@/constants";
import { formatDate, formatTime } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { PageHeader, greetingKey } from "@/components/dashboard/Shell";
import PageLoading from "@/components/dashboard/PageLoading";
import { ClinicAvatar, StatusPill } from "@/components/ui/brand";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Loading";

export default function PatientBookings() {
    const t = useTranslations("Patient");
    const d = useTranslations("Dash");
    const s = useTranslations("Status");
    const locale = useLocale();
    const { user } = useSession();
    const [appts, setAppts] = useState<Appointment[] | null>(null);
    const [clinics, setClinics] = useState<Map<string, Clinic>>(new Map());
    const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

    const load = () => Promise.all([api.listMyAppointments(), api.listClinics({ includeInactive: true })])
        .then(([a, c]) => { setAppts(a); setClinics(new Map(c.map((x) => [x.id, x]))); })
        // Never leave the page on a skeleton: show the empty state if loading fails.
        .catch((e) => { console.error("Could not load bookings", e); setAppts((cur) => cur ?? []); });
    useEffect(() => { load(); }, []);

    const now = format(new Date(), "yyyy-MM-dd HH:mm");
    const { upcoming, past } = useMemo(() => {
        const key = (a: Appointment) => `${a.date} ${a.time}`;
        const all = [...(appts ?? [])].sort((a, b) => key(a).localeCompare(key(b)));
        return {
            upcoming: all.filter((a) => key(a) >= now && a.status !== "cancelled" && a.status !== "completed"),
            past: all.filter((a) => key(a) < now || a.status === "cancelled" || a.status === "completed").reverse(),
        };
    }, [appts, now]);

    if (!appts) return <PageLoading />;

    const cancel = async (id: string) => {
        await api.setAppointmentStatus(id, "cancelled");
        load();
    };

    const next = upcoming[0];
    const nextClinic = next && clinics.get(next.clinic_id);
    const first = user?.name.split(" ")[0] ?? "";

    return (
        <div className="animate-rise mx-auto max-w-4xl">
            <PageHeader title={d("greeting", { period: d(greetingKey()), name: first })} />

            {next && nextClinic ? (
                <NextVisit appt={next} clinic={nextClinic} onCancel={() => cancel(next.id)} />
            ) : (
                <EmptyState icon={CalendarDays} title={t("noUpcoming")} body={t("noUpcomingBody")}
                    action={<ButtonLink href="/clinics">{d("findDoctor")}</ButtonLink>} />
            )}

            <div className="mt-12 flex items-center gap-1 border-b border-line">
                {(["upcoming", "past"] as const).map((k) => (
                    <button key={k} onClick={() => setTab(k)}
                        className={cn("-mb-px border-b-2 px-4 py-3 text-[15px] font-semibold transition-colors",
                            tab === k ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}>
                        {t(k)} <span className="ms-1 text-muted">{(k === "upcoming" ? upcoming : past).length}</span>
                    </button>
                ))}
            </div>

            <ul className="mt-4 space-y-3">
                {(tab === "upcoming" ? upcoming.slice(1) : past).map((a) => {
                    const c = clinics.get(a.clinic_id);
                    if (!c) return null;
                    return (
                        <li key={a.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4">
                            <ClinicAvatar clinic={c} className="size-12 rounded-xl" iconClass="size-5" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold">{doctorName(c, locale) || clinicName(c, locale)}</p>
                                <p className="truncate text-sm text-muted">{pick(findSpecialty(c.specialty).label, locale)} · {clinicName(c, locale)}</p>
                            </div>
                            <div className="text-end text-sm">
                                <p className="font-semibold tabular-nums">{formatTime(a.time, locale)}</p>
                                <p className="text-muted">{formatDate(a.date, locale)}</p>
                            </div>
                            <StatusPill status={a.status} label={s(a.status)} />
                            {tab === "past" && (
                                <ButtonLink href={`/clinics/${c.id}`} variant="outline" size="sm"><RotateCcw />{t("rebook")}</ButtonLink>
                            )}
                        </li>
                    );
                })}
                {tab === "past" && past.length === 0 && <p className="py-10 text-center text-muted">{t("noPast")}</p>}
            </ul>
        </div>
    );
}

function NextVisit({ appt, clinic, onCancel }: { appt: Appointment; clinic: Clinic; onCancel: () => void }) {
    const t = useTranslations("Patient");
    const s = useTranslations("Status");
    const locale = useLocale();
    const [confirming, setConfirming] = useState(false);
    const wa = `https://wa.me/${clinic.phone.replace(/\D/g, "")}`;
    const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clinic.address ?? clinicAddress(clinic, locale))}`;

    return (
        <section className="overflow-hidden rounded-[1.75rem] bg-ink text-white shadow-[var(--shadow-lift)]">
            <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:p-8">
                <div>
                    <p className="text-sm font-semibold text-coral-500">{t("next")}</p>
                    <p className="mt-3 font-display text-5xl font-medium tabular-nums">{formatTime(appt.time, locale)}</p>
                    <p className="mt-1 text-xl text-white/80">{formatDate(appt.date, locale, { weekday: "long", day: "numeric", month: "long" })}</p>
                </div>
                <div className="self-start"><StatusPill status={appt.status} label={s(appt.status)} /></div>
            </div>
            <div className="flex flex-wrap items-center gap-4 border-t border-white/10 bg-white/[0.04] px-6 py-5 sm:px-8">
                <ClinicAvatar clinic={clinic} className="size-12 rounded-xl" iconClass="size-5" />
                <div className="min-w-0 flex-1">
                    <Link href={`/clinics/${clinic.id}`} className="font-semibold hover:underline">{doctorName(clinic, locale) || clinicName(clinic, locale)}</Link>
                    <p className="flex items-center gap-1.5 truncate text-sm text-white/60"><MapPin className="size-3.5 shrink-0" />{clinicAddress(clinic, locale)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <a href={maps} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-semibold hover:bg-white/20">
                        <Navigation className="size-4" />{t("directions")}
                    </a>
                    <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-semibold hover:bg-white/20">
                        <MessageCircle className="size-4" />WhatsApp
                    </a>
                    {confirming ? (
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1 pe-1 ps-4 text-sm">
                            {t("cancelConfirm")}
                            <Button size="sm" variant="danger" onClick={onCancel}>{t("cancel")}</Button>
                            <button className="px-2 text-white/70 hover:text-white" onClick={() => setConfirming(false)}>{t("keep")}</button>
                        </span>
                    ) : (
                        <button onClick={() => setConfirming(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">
                            <CalendarX2 className="size-4" />{t("cancel")}
                        </button>
                    )}
                </div>
            </div>
        </section>
    );
}
