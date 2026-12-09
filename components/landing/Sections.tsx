"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, CalendarCheck2, CalendarClock, Check, Plus, Quote, Search, UserCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { SPECIALTIES } from "@/constants";
import { api } from "@/lib/data";
import { pick } from "@/lib/localize";
import { formatNumber } from "@/lib/slots";
import { cn } from "@/lib/utils";

const wrap = "mx-auto max-w-7xl px-4 sm:px-6";

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
    return <p className={cn("text-[13px] font-semibold uppercase tracking-[0.14em] text-coral-600 rtl:tracking-normal", className)}>{children}</p>;
}

export function SpecialtyGrid() {
    const t = useTranslations("Specialties");
    const locale = useLocale();
    const [counts, setCounts] = useState<Record<string, number> | null>(null);

    useEffect(() => {
        api.listClinics().then((cs) => {
            const m: Record<string, number> = {};
            cs.forEach((c) => (m[c.specialty] = (m[c.specialty] ?? 0) + 1));
            setCounts(m);
        }).catch(() => setCounts({}));
    }, []);

    return (
        <section className={cn(wrap, "py-16")}>
            <div className="flex items-end justify-between gap-4">
                <h2 className="font-display text-3xl font-medium sm:text-4xl">{t("title")}</h2>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {SPECIALTIES.slice(0, 10).map((s) => (
                    <Link key={s.key} href={{ pathname: "/clinics", query: { specialty: s.key } }}
                        className="group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-pine-200 hover:shadow-[var(--shadow-card)]">
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pine-50 text-pine-600 transition-colors group-hover:bg-pine-600 group-hover:text-white">
                            <s.icon className="size-5" strokeWidth={1.75} />
                        </span>
                        <span className="min-w-0">
                            <span className="block truncate font-semibold">{pick(s.label, locale)}</span>
                            <span className="block text-xs text-muted">
                                {counts ? t("count", { n: counts[s.key] ?? 0, count: formatNumber(counts[s.key] ?? 0, locale) }) : " "}
                            </span>
                        </span>
                    </Link>
                ))}
            </div>
        </section>
    );
}

export function HowItWorks() {
    const t = useTranslations("How");
    const steps = [
        { icon: Search, title: t("s1"), body: t("s1b") },
        { icon: CalendarClock, title: t("s2"), body: t("s2b") },
        { icon: CalendarCheck2, title: t("s3"), body: t("s3b") },
    ];
    return (
        <section id="how" className={cn(wrap, "scroll-mt-20 py-20")}>
            <div className="max-w-2xl">
                <Eyebrow>{t("eyebrow")}</Eyebrow>
                <h2 className="mt-3 font-display text-4xl font-medium sm:text-5xl">{t("title")}</h2>
            </div>
            <ol className="mt-12 grid gap-px overflow-hidden rounded-[1.75rem] border border-line bg-line md:grid-cols-3">
                {steps.map((s, i) => (
                    <li key={i} className="relative bg-surface p-8">
                        <span className="font-display text-7xl font-light leading-none text-pine-100">{i + 1}</span>
                        <s.icon className="absolute end-8 top-8 size-6 text-pine-600" strokeWidth={1.75} />
                        <h3 className="mt-6 text-xl font-semibold">{s.title}</h3>
                        <p className="mt-2.5 leading-relaxed text-ink-2">{s.body}</p>
                    </li>
                ))}
            </ol>
        </section>
    );
}

export function ForClinics() {
    const t = useTranslations("ForClinics");
    const s = useTranslations("Status");
    const locale = useLocale();
    const rows = [
        { time: "10:00", name: locale === "ar" ? "أحمد حسن" : "Ahmed Hassan", status: "completed" as const },
        { time: "10:30", name: locale === "ar" ? "مريم سعيد" : "Mariam Saeed", status: "confirmed" as const, now: true },
        { time: "11:00", name: locale === "ar" ? "يوسف فوزي" : "Youssef Fawzy", status: "pending" as const },
        { time: "11:30", name: locale === "ar" ? "نور عزت" : "Nour Ezzat", status: "confirmed" as const },
    ];
    const dot = { completed: "bg-white/30", confirmed: "bg-pine-200", pending: "bg-coral-500" };

    return (
        <section id="clinics" className="scroll-mt-16 px-3 py-6 sm:px-6">
            <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.25rem] bg-ink px-6 py-16 text-white sm:px-12 lg:py-20">
                <div className="pointer-events-none absolute -end-40 -top-40 size-[520px] rounded-full bg-pine-600/30 blur-3xl" />
                <div className="relative grid items-center gap-14 lg:grid-cols-2">
                    <div>
                        <Eyebrow className="text-coral-500">{t("eyebrow")}</Eyebrow>
                        <h2 className="mt-3 font-display text-4xl font-medium leading-tight sm:text-5xl">{t("title")}</h2>
                        <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/70">{t("body")}</p>
                        <ul className="mt-8 space-y-3.5">
                            {[t("p1"), t("p2"), t("p3")].map((p) => (
                                <li key={p} className="flex items-center gap-3 text-white/90">
                                    <span className="grid size-6 place-items-center rounded-full bg-pine-500/30 text-pine-200"><Check className="size-3.5" /></span>
                                    {p}
                                </li>
                            ))}
                        </ul>
                        <ButtonLink href={{ pathname: "/login", query: { as: "clinic" } }} variant="coral" size="lg" className="mt-10">
                            {t("cta")}
                            <ArrowUpRight className="rtl:-scale-x-100" />
                        </ButtonLink>
                    </div>

                    {/* Static dashboard sketch */}
                    <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5 backdrop-blur sm:p-6">
                        <div className="grid grid-cols-3 gap-3">
                            {[["12", "today"], ["3", "pending"], ["4%", "noShowRate"]].map(([v, k]) => (
                                <div key={k} className="rounded-2xl bg-white/[0.06] p-4">
                                    <p className="font-display text-3xl">{locale === "ar" ? formatNumber(parseInt(v), "ar") + (v.endsWith("%") ? "٪" : "") : v}</p>
                                    <ClinicStatLabel k={k} />
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 space-y-2">
                            {rows.map((r) => (
                                <div key={r.time} className={cn("flex items-center gap-4 rounded-2xl px-4 py-3", r.now ? "bg-white text-ink" : "bg-white/[0.05]")}>
                                    <span className={cn("w-12 font-semibold tabular-nums", r.now ? "text-pine-700" : "text-white/60")}>{r.time}</span>
                                    <span className="flex-1 truncate font-medium">{r.name}</span>
                                    <span className={cn("flex items-center gap-1.5 text-xs font-semibold", r.now ? "text-pine-700" : "text-white/70")}>
                                        <span className={cn("size-1.5 rounded-full", r.now ? "bg-pine-600" : dot[r.status])} />
                                        {s(r.status)}
                                    </span>
                                    {r.status === "pending" && (
                                        <span className="grid size-7 place-items-center rounded-full bg-pine-500 text-white"><UserCheck className="size-3.5" /></span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

function ClinicStatLabel({ k }: { k: string }) {
    const t = useTranslations("ClinicDash");
    return <p className="mt-1 text-xs text-white/55">{t(k as "today")}</p>;
}

export function Testimonials() {
    const t = useTranslations("Testimonials");
    const items = [1, 2, 3].map((i) => ({ q: t(`q${i}` as "q1"), a: t(`a${i}` as "a1") }));
    return (
        <section className={cn(wrap, "py-20")}>
            <h2 className="max-w-xl font-display text-4xl font-medium sm:text-5xl">{t("title")}</h2>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
                {items.map((it, i) => (
                    <figure key={i} className={cn("flex flex-col rounded-[1.75rem] border border-line p-7", i === 1 ? "bg-pine-600 text-white" : "bg-surface")}>
                        <Quote className={cn("size-7 rtl:-scale-x-100", i === 1 ? "text-pine-200" : "text-coral-500")} />
                        <blockquote className="mt-5 flex-1 font-display text-xl leading-snug">{it.q}</blockquote>
                        <figcaption className={cn("mt-6 text-sm font-semibold", i === 1 ? "text-white/75" : "text-muted")}>{it.a}</figcaption>
                    </figure>
                ))}
            </div>
        </section>
    );
}

export function FAQ() {
    const t = useTranslations("FAQ");
    return (
        <section className={cn(wrap, "grid gap-10 py-20 lg:grid-cols-[0.8fr_1.2fr]")}>
            <h2 className="font-display text-4xl font-medium sm:text-5xl">{t("title")}</h2>
            <div className="divide-y divide-line border-y border-line">
                {[1, 2, 3, 4].map((i) => (
                    <details key={i} className="group py-5" open={i === 1}>
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                            {t(`q${i}` as "q1")}
                            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line transition-transform group-open:rotate-45">
                                <Plus className="size-4" />
                            </span>
                        </summary>
                        <p className="mt-3 max-w-2xl leading-relaxed text-ink-2">{t(`a${i}` as "a1")}</p>
                    </details>
                ))}
            </div>
        </section>
    );
}

export function FinalCTA() {
    const t = useTranslations("CTA");
    return (
        <section className="px-3 pb-20 sm:px-6">
            <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 overflow-hidden rounded-[2.25rem] bg-coral-500 px-8 py-14 text-white sm:flex-row sm:items-center sm:px-14">
                <div className="pointer-events-none absolute -bottom-24 -start-10 size-72 rounded-full bg-white/10" />
                <h2 className="relative max-w-2xl font-display text-4xl font-medium leading-tight sm:text-5xl">{t("title")}</h2>
                <ButtonLink href="/clinics" variant="secondary" size="lg" className="relative shrink-0">
                    {t("button")}
                    <ArrowUpRight className="rtl:-scale-x-100" />
                </ButtonLink>
            </div>
        </section>
    );
}
