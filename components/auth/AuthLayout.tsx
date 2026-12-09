"use client";

import { useLocale, useTranslations } from "next-intl";
import { Quote } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/ui/brand";
import { LocaleSwitch } from "@/components/site/SiteHeader";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
    const t = useTranslations("Auth");
    const locale = useLocale();
    return (
        <div className="grid min-h-[calc(100dvh-36px)] lg:grid-cols-[1fr_1.05fr]">
            <div className="flex flex-col px-5 py-6 sm:px-10">
                <div className="flex items-center justify-between">
                    <Link href="/"><Logo locale={locale} /></Link>
                    <LocaleSwitch />
                </div>
                <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
                    <h1 className="animate-rise font-display text-4xl font-medium">{title}</h1>
                    <p className="animate-rise mt-2 text-ink-2 [animation-delay:60ms]">{subtitle}</p>
                    <div className="animate-rise mt-8 [animation-delay:120ms]">{children}</div>
                </main>
            </div>

            <aside className="relative hidden overflow-hidden bg-pine-600 p-12 text-white lg:flex lg:flex-col lg:justify-end">
                <div className="paper-texture absolute inset-0 opacity-30 invert" />
                <div className="absolute -end-32 -top-32 size-[30rem] rounded-full bg-pine-500/60 blur-2xl" />
                <div className="absolute -start-20 top-1/3 size-56 rounded-full bg-coral-500/90" />
                <WeekCard />
                <figure className="relative max-w-md">
                    <Quote className="size-8 text-pine-200 rtl:-scale-x-100" />
                    <blockquote className="mt-4 font-display text-4xl font-medium leading-tight">{t("side1")}</blockquote>
                    <figcaption className="mt-4 text-white/70">{t("side2")}</figcaption>
                </figure>
            </aside>
        </div>
    );
}

/** Decorative calendar card on the auth side panel. */
function WeekCard() {
    const locale = useLocale();
    const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return d;
    });
    const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { weekday: "narrow" });
    const num = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US");
    return (
        <div className="absolute end-12 top-16 w-80 rotate-[4deg] rounded-[1.75rem] bg-white p-5 text-ink shadow-2xl rtl:-rotate-[4deg]">
            <div className="grid grid-cols-7 gap-1.5 text-center">
                {days.map((d, i) => (
                    <div key={i} className={i === 2 ? "rounded-xl bg-pine-600 py-2 text-white" : "py-2"}>
                        <p className="text-[11px] font-semibold opacity-60">{fmt.format(d)}</p>
                        <p className="font-display text-lg font-semibold">{num.format(d.getDate())}</p>
                    </div>
                ))}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
                {["10:00", "10:30", "11:00", "11:30", "12:00", "12:30"].map((t, i) => (
                    <div key={t} className={`rounded-lg py-2 text-center text-xs font-semibold ${i === 1 ? "bg-coral-500 text-white" : i === 3 ? "bg-paper text-muted line-through" : "border border-line"}`}>{t}</div>
                ))}
            </div>
        </div>
    );
}
