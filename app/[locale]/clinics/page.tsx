"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { SearchX } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import type { Clinic } from "@/types";
import { formatNumber } from "@/lib/slots";
import { api } from "@/lib/data";
import { SPECIALTIES } from "@/constants";
import { pick } from "@/lib/localize";
import { cn } from "@/lib/utils";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SearchBar } from "@/components/clinics/SearchBar";
import { ClinicCard, ClinicCardSkeleton } from "@/components/clinics/ClinicCard";
import { EmptyState } from "@/components/ui/Loading";
import { Button } from "@/components/ui/Button";

export default function ClinicsPage() {
    return (
        <>
            <SiteHeader />
            <Suspense>
                <Results />
            </Suspense>
            <SiteFooter />
        </>
    );
}

function Results() {
    const t = useTranslations("Search");
    const h = useTranslations("Hero");
    const locale = useLocale();
    const router = useRouter();
    const params = useSearchParams();
    const filter = { q: params.get("q") ?? "", area: params.get("area") ?? "", specialty: params.get("specialty") ?? "" };
    const key = `${filter.q}|${filter.area}|${filter.specialty}`;
    const [clinics, setClinics] = useState<Clinic[] | null>(null);
    const [sort, setSort] = useState<"rating" | "fee">("rating");

    useEffect(() => {
        setClinics(null);
        api.listClinics({ q: filter.q || undefined, area: filter.area || undefined, specialty: filter.specialty || undefined })
            .then(setClinics).catch(() => setClinics([]));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    const sorted = useMemo(() => clinics && [...clinics].sort((a, b) =>
        sort === "fee" ? (a.fee_egp ?? 1e9) - (b.fee_egp ?? 1e9) : (b.rating ?? 0) - (a.rating ?? 0)), [clinics, sort]);

    const go = (next: Partial<typeof filter>) => {
        const merged = { ...filter, ...next };
        const query = Object.fromEntries(Object.entries(merged).filter(([, v]) => v));
        router.replace({ pathname: "/clinics", query });
    };

    return (
        <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6">
            <h1 className="font-display text-4xl font-medium sm:text-5xl">{t("title")}</h1>
            <SearchBar key={key} initial={filter} onSearch={go} className="mt-7" />

            <div className="scrollbar-none -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
                <Chip active={!filter.specialty} onClick={() => go({ specialty: "" })}>{h("anySpecialty")}</Chip>
                {SPECIALTIES.map((s) => (
                    <Chip key={s.key} active={filter.specialty === s.key} onClick={() => go({ specialty: s.key })}>
                        <s.icon className="size-4" strokeWidth={1.75} />
                        {pick(s.label, locale)}
                    </Chip>
                ))}
            </div>

            <div className="mt-8 flex items-center justify-between gap-4 border-b border-line pb-4">
                <p className="font-semibold" aria-live="polite">{sorted ? t("results", { n: sorted.length, count: formatNumber(sorted.length, locale) }) : " "}</p>
                <div className="flex items-center gap-1 rounded-full bg-surface p-1 text-sm ring-1 ring-line">
                    {(["rating", "fee"] as const).map((s) => (
                        <button key={s} onClick={() => setSort(s)}
                            className={cn("rounded-full px-3.5 py-1.5 font-semibold transition-colors", sort === s ? "bg-ink text-white" : "text-ink-2 hover:text-ink")}>
                            {s === "rating" ? t("sortRating") : t("sortFee")}
                        </button>
                    ))}
                </div>
            </div>

            <div className="mt-6 space-y-4">
                {!sorted ? (
                    [0, 1, 2].map((i) => <ClinicCardSkeleton key={i} />)
                ) : sorted.length === 0 ? (
                    <EmptyState icon={SearchX} title={t("emptyTitle")} body={t("emptyBody")}
                        action={<Button variant="outline" onClick={() => router.replace("/clinics")}>{t("clear")}</Button>} />
                ) : (
                    sorted.map((c, i) => (
                        <div key={c.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}>
                            <ClinicCard clinic={c} />
                        </div>
                    ))
                )}
            </div>
        </main>
    );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button onClick={onClick}
            className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink")}>
            {children}
        </button>
    );
}
