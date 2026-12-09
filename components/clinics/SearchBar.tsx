"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MapPin, Search, Stethoscope } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { AREAS, SPECIALTIES } from "@/constants";
import { pick } from "@/lib/localize";
import { cn } from "@/lib/utils";

interface Props {
    initial?: { q?: string; area?: string; specialty?: string };
    onSearch?: (v: { q: string; area: string; specialty: string }) => void;
    className?: string;
}

/** Three-part search used in the hero and on the results page. */
export function SearchBar({ initial = {}, onSearch, className }: Props) {
    const t = useTranslations("Hero");
    const locale = useLocale();
    const router = useRouter();
    const [q, setQ] = useState(initial.q ?? "");
    const [area, setArea] = useState(initial.area ?? "");
    const [specialty, setSpecialty] = useState(initial.specialty ?? "");

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (onSearch) return onSearch({ q, area, specialty });
        const query: Record<string, string> = {};
        if (q.trim()) query.q = q.trim();
        if (area) query.area = area;
        if (specialty) query.specialty = specialty;
        router.push({ pathname: "/clinics", query });
    };

    const cell = "relative flex items-center gap-2.5 px-4 sm:px-5";
    const control = "h-14 w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-muted/80";

    return (
        <form
            onSubmit={submit}
            className={cn(
                "grid rounded-[1.6rem] border border-line bg-surface p-1.5 shadow-[var(--shadow-lift)]",
                "sm:grid-cols-[1fr_1fr_auto]",
                className,
            )}
        >
            <label className={cn(cell, "border-b border-line sm:col-span-3")}>
                <Search className="size-[18px] shrink-0 text-muted" />
                <span className="sr-only">{t("searchPlaceholder")}</span>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} className={control} />
            </label>
            <label className={cn(cell, "border-b border-line sm:border-b-0 sm:border-e")}>
                <MapPin className="size-[18px] shrink-0 text-muted" />
                <span className="sr-only">{t("anyArea")}</span>
                <select value={area} onChange={(e) => setArea(e.target.value)} className={cn(control, "cursor-pointer appearance-none", !area && "text-muted")}>
                    <option value="">{t("anyArea")}</option>
                    {AREAS.map((a) => <option key={a.key} value={a.key}>{pick(a.label, locale)}</option>)}
                </select>
            </label>
            <label className={cell}>
                <Stethoscope className="size-[18px] shrink-0 text-muted" />
                <span className="sr-only">{t("anySpecialty")}</span>
                <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className={cn(control, "cursor-pointer appearance-none", !specialty && "text-muted")}>
                    <option value="">{t("anySpecialty")}</option>
                    {SPECIALTIES.map((s) => <option key={s.key} value={s.key}>{pick(s.label, locale)}</option>)}
                </select>
            </label>
            <div className="p-1">
                <button type="submit" className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[1.25rem] bg-pine-600 px-7 font-semibold text-white transition-colors hover:bg-pine-700">
                    <Search className="size-[18px]" />
                    {t("search")}
                </button>
            </div>
        </form>
    );
}
