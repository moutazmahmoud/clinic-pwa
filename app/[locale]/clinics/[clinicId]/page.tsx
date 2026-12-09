"use client";

import { Suspense, use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Award, Clock3, MapPin, Navigation, Phone, Stethoscope, Wallet } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Clinic, ClinicSchedule } from "@/types";
import { api } from "@/lib/data";
import { findArea, findSpecialty } from "@/constants";
import { clinicAddress, clinicBio, clinicName, doctorName, pick } from "@/lib/localize";
import { formatNumber, formatTime } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ClinicAvatar, Rating } from "@/components/ui/brand";
import { BookingPanel } from "@/components/clinics/BookingPanel";
import { EmptyState, Skeleton } from "@/components/ui/Loading";
import { ButtonLink } from "@/components/ui/Button";

export default function ClinicPage({ params }: { params: Promise<{ clinicId: string }> }) {
    const { clinicId } = use(params);
    return (
        <>
            <SiteHeader />
            <Suspense>
                <ClinicDetail id={clinicId} />
            </Suspense>
            <SiteFooter />
        </>
    );
}

function ClinicDetail({ id }: { id: string }) {
    const t = useTranslations("Clinic");
    const c = useTranslations("Common");
    const days = useTranslations("Days");
    const locale = useLocale();
    const search = useSearchParams();
    const [data, setData] = useState<{ clinic: Clinic | null; schedules: ClinicSchedule[] } | null>(null);

    useEffect(() => {
        Promise.all([api.getClinic(id), api.getSchedules(id)])
            .then(([clinic, schedules]) => setData({ clinic, schedules }))
            .catch(() => setData({ clinic: null, schedules: [] }));
    }, [id]);

    if (!data) return <DetailSkeleton />;
    const { clinic, schedules } = data;
    if (!clinic) {
        return (
            <main className="mx-auto max-w-3xl px-4 py-20">
                <EmptyState icon={Stethoscope} title={t("notFound")} action={<ButtonLink href="/clinics" variant="outline">{t("backToSearch")}</ButtonLink>} />
            </main>
        );
    }

    const spec = findSpecialty(clinic.specialty);
    const address = clinicAddress(clinic, locale);
    const order = [6, 0, 1, 2, 3, 4, 5]; // Saturday-first week, as in Egypt
    const todayDow = new Date().getDay();

    return (
        <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6">
            <Link href="/clinics" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink">
                <ArrowLeft className="size-4 rtl:-scale-x-100" />
                {t("backToSearch")}
            </Link>

            <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_440px]">
                <div className="animate-rise min-w-0">
                    <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
                        <ClinicAvatar clinic={clinic} className="size-28 rounded-[1.75rem]" iconClass="size-12" />
                        <div>
                            <p className="inline-flex items-center gap-2 text-sm font-semibold text-pine-600">
                                <spec.icon className="size-4" />{pick(spec.label, locale)}
                            </p>
                            <h1 className="mt-1 font-display text-4xl font-medium leading-tight sm:text-5xl">{doctorName(clinic, locale) || clinicName(clinic, locale)}</h1>
                            <p className="mt-1 text-lg text-ink-2">{clinicName(clinic, locale)}</p>
                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                                <Rating value={clinic.rating} count={clinic.reviews_count} locale={locale} />
                                <span className="inline-flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-4" />{pick(findArea(clinic.area).label, locale)}</span>
                            </div>
                        </div>
                    </header>

                    <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {clinic.fee_egp ? <Fact icon={Wallet} label={t("fee")} value={`${formatNumber(clinic.fee_egp, locale)} ${c("egp")}`} /> : null}
                        <Fact icon={Clock3} label={t("visit")} value={c("minutes", { n: formatNumber(clinic.slot_duration_minutes ?? 30, locale) })} />
                        {clinic.years_experience ? <Fact icon={Award} label={t("experience")} value={c("years", { n: formatNumber(clinic.years_experience, locale) })} /> : null}
                    </dl>

                    {!clinic.is_active && (
                        <p className="mt-6 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">{t("closed")}</p>
                    )}

                    <Section title={t("about")}>
                        <p className="max-w-2xl text-lg leading-relaxed text-ink-2">{clinicBio(clinic, locale)}</p>
                    </Section>

                    <div className="mt-10 grid gap-5 md:grid-cols-2">
                        <div className="rounded-[1.5rem] border border-line bg-surface p-6">
                            <h2 className="font-display text-xl font-semibold">{t("hours")}</h2>
                            <ul className="mt-4 divide-y divide-line text-[15px]">
                                {order.map((d) => {
                                    const s = schedules.find((x) => x.day_of_week === d);
                                    return (
                                        <li key={d} className={cn("flex justify-between py-2.5", d === todayDow && "font-semibold text-ink")}>
                                            <span className={cn(d !== todayDow && "text-ink-2")}>{days(String(d) as "0")}</span>
                                            <span className="tabular-nums">
                                                {s?.is_active ? `${formatTime(s.start_time.slice(0, 5), locale)} – ${formatTime(s.end_time.slice(0, 5), locale)}` : <span className="text-muted">—</span>}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                        <div className="flex flex-col rounded-[1.5rem] border border-line bg-surface p-6">
                            <h2 className="font-display text-xl font-semibold">{t("address")}</h2>
                            <p className="mt-4 text-[15px] text-ink-2">{address}</p>
                            <MapSketch />
                            <div className="mt-4 flex flex-wrap gap-2">
                                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clinic.address || address)}`} target="_blank" rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm font-semibold hover:bg-paper">
                                    <Navigation className="size-4" />{locale === "ar" ? "الاتجاهات" : "Directions"}
                                </a>
                                <a href={`tel:${clinic.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm font-semibold hover:bg-paper">
                                    <Phone className="size-4" /><span dir="ltr">{clinic.phone}</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <aside className="min-w-0 animate-rise [animation-delay:120ms] lg:sticky lg:top-24 lg:self-start">
                    {clinic.is_active && (
                        <BookingPanel clinic={clinic} schedules={schedules}
                            initialDate={search.get("date") ?? undefined} initialTime={search.get("time") ?? undefined} />
                    )}
                </aside>
            </div>
        </main>
    );
}

function Fact({ icon: Icon, label, value }: { icon: typeof Wallet; label: string; value: string }) {
    return (
        <div className="rounded-2xl border border-line bg-surface p-4">
            <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Icon className="size-3.5" />{label}</dt>
            <dd className="mt-1.5 font-display text-xl font-semibold">{value}</dd>
        </div>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="mt-10">
            <h2 className="font-display text-2xl font-semibold">{title}</h2>
            <div className="mt-3">{children}</div>
        </section>
    );
}

/** Decorative street-map tile so the address card isn't just text. */
function MapSketch() {
    return (
        <div className="relative mt-4 h-28 overflow-hidden rounded-2xl bg-pine-50">
            <svg className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 300 110" aria-hidden>
                <path d="M-10 80 C60 60 90 95 160 70 S260 30 320 45" stroke="#fff" strokeWidth="10" fill="none" />
                <path d="M70 -10 L95 120 M200 -10 L180 120 M-10 30 L320 20" stroke="#fff" strokeWidth="5" fill="none" />
                <path d="M-10 80 C60 60 90 95 160 70 S260 30 320 45" stroke="var(--color-pine-200)" strokeWidth="1.5" fill="none" strokeDasharray="4 5" />
            </svg>
            <div className="absolute start-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-coral-500 text-white shadow-lg ring-4 ring-white rtl:translate-x-1/2">
                <MapPin className="size-5" />
            </div>
        </div>
    );
}

function DetailSkeleton() {
    return (
        <main className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_440px]">
            <div className="space-y-6">
                <div className="flex gap-6"><Skeleton className="size-28 rounded-[1.75rem]" /><div className="flex-1 space-y-3"><Skeleton className="h-4 w-32" /><Skeleton className="h-10 w-80" /><Skeleton className="h-5 w-48" /></div></div>
                <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
                <Skeleton className="h-24" />
            </div>
            <Skeleton className="h-[560px] rounded-[1.75rem]" />
        </main>
    );
}
