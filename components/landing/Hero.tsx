"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, CheckCheck, Clock3, MapPin, MessageCircle, ShieldCheck, Wallet } from "lucide-react";
import { SearchBar } from "@/components/clinics/SearchBar";
import { ClinicAvatar, Rating } from "@/components/ui/brand";
import { SEED_CLINICS } from "@/lib/data/seed";
import { clinicName, doctorName, pick } from "@/lib/localize";
import { findArea, findSpecialty } from "@/constants";
import { formatNumber, formatTime } from "@/lib/slots";
import { cn } from "@/lib/utils";

const PREVIEW = SEED_CLINICS[0];
const TODAY = ["16:30", "17:00", "17:30"];
const TOMORROW = ["10:00", "10:30", "11:30", "12:00"];

export function Hero() {
    const t = useTranslations("Hero");
    const locale = useLocale();

    return (
        <section className="relative overflow-hidden">
            <div className="paper-texture pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
            <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28 lg:pt-16">
                <div>
                    <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-semibold text-ink-2">
                        <span className="size-1.5 rounded-full bg-coral-500" />
                        {t("eyebrow")}
                    </p>
                    <h1 className="animate-rise mt-6 font-display text-[2.75rem] font-medium leading-[1.02] [animation-delay:80ms] sm:text-6xl lg:text-[4.6rem] rtl:leading-[1.2]">
                        {t.rich("title", {
                            em: (c) => <em className="font-display italic text-pine-600 rtl:not-italic">{c}</em>,
                        })}
                    </h1>
                    <p className="animate-rise mt-6 max-w-xl text-lg leading-relaxed text-ink-2 [animation-delay:160ms]">{t("subtitle")}</p>

                    <div className="animate-rise mt-9 [animation-delay:240ms]">
                        <SearchBar />
                    </div>

                    <ul className="animate-rise mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink-2 [animation-delay:320ms]">
                        <li className="flex items-center gap-2"><BadgeCheck className="size-4 text-pine-600" />{t("trust1")}</li>
                        <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-pine-600" />{t("trust2")}</li>
                        <li className="flex items-center gap-2"><MessageCircle className="size-4 text-pine-600" />{t("trust3")}</li>
                    </ul>
                </div>

                <BookingPreview locale={locale} />
            </div>
        </section>
    );
}

/** A working mini booking card: pick a slot and it "books". Shows the product, not a stock photo. */
function BookingPreview({ locale }: { locale: string }) {
    const t = useTranslations("Hero");
    const c = useTranslations("Common");
    const [day, setDay] = useState<"today" | "tomorrow">("tomorrow");
    const [picked, setPicked] = useState<string | null>(null);
    const times = day === "today" ? TODAY : TOMORROW;

    return (
        <div className="animate-rise relative mx-auto w-full max-w-md [animation-delay:200ms] lg:max-w-none">
            {/* Back card for depth */}
            <div className="absolute inset-x-8 -bottom-4 top-8 rotate-[-3deg] rounded-[2rem] bg-pine-100 rtl:rotate-[3deg]" />

            <div className="relative rounded-[2rem] border border-line bg-surface p-6 shadow-[var(--shadow-lift)] sm:p-7">
                <div className="flex items-start gap-4">
                    <ClinicAvatar clinic={PREVIEW} className="size-16 rounded-[1.25rem]" iconClass="size-7" />
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-pine-600">{pick(findSpecialty(PREVIEW.specialty).label, locale)}</p>
                        <h3 className="mt-0.5 truncate font-display text-xl font-semibold">{doctorName(PREVIEW, locale)}</h3>
                        <p className="truncate text-sm text-muted">{clinicName(PREVIEW, locale)}</p>
                    </div>
                    <Rating value={PREVIEW.rating} locale={locale} />
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 text-[13px]">
                    <Fact icon={MapPin} text={pick(findArea(PREVIEW.area).label, locale)} />
                    <Fact icon={Wallet} text={`${formatNumber(PREVIEW.fee_egp!, locale)} ${c("egp")}`} />
                    <Fact icon={Clock3} text={c("minutes", { n: formatNumber(30, locale) })} />
                </div>

                <div className="mt-6 flex items-center justify-between">
                    <p className="text-sm font-semibold">{t("previewTitle")}</p>
                    <div className="flex rounded-full bg-paper p-1 text-xs font-semibold">
                        {(["today", "tomorrow"] as const).map((d) => (
                            <button key={d} onClick={() => { setDay(d); setPicked(null); }}
                                className={cn("rounded-full px-3 py-1.5 transition-colors", day === d ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>
                                {d === "today" ? t("previewToday") : t("previewTomorrow")}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-2">
                    {times.map((time) => (
                        <button key={time} onClick={() => setPicked(time)}
                            className={cn(
                                "h-11 rounded-xl border text-sm font-semibold tabular-nums transition-all",
                                picked === time
                                    ? "border-pine-600 bg-pine-600 text-white shadow-[0_8px_18px_-10px_rgb(15_110_95)]"
                                    : "border-line bg-surface text-ink hover:border-pine-500 hover:text-pine-700",
                            )}>
                            {formatTime(time, locale)}
                        </button>
                    ))}
                </div>

                <div className={cn("mt-5 flex items-center gap-3 rounded-2xl p-3.5 text-sm transition-colors",
                    picked ? "bg-pine-50 text-pine-700" : "bg-paper text-muted")}>
                    <CheckCheck className={cn("size-5 shrink-0", !picked && "opacity-40")} />
                    <span className="font-medium">
                        {picked ? t("previewBooked", { time: formatTime(picked, locale) }) : t("trust3")}
                    </span>
                </div>
            </div>

            {/* Floating WhatsApp bubble */}
            <div className={cn(
                "absolute -bottom-6 end-4 flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3 shadow-[var(--shadow-lift)] transition-all duration-500 sm:-end-6",
                picked ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
            )}>
                <div className="grid size-8 place-items-center rounded-full bg-[#25d366] text-white"><MessageCircle className="size-4" /></div>
                <div className="text-xs leading-tight">
                    <p className="font-semibold">WhatsApp</p>
                    <p className="text-muted">{clinicName(PREVIEW, locale)} ✓✓</p>
                </div>
            </div>
        </div>
    );
}

function Fact({ icon: Icon, text }: { icon: typeof MapPin; text: string }) {
    return (
        <div className="flex items-center gap-1.5 truncate rounded-xl bg-paper px-2.5 py-2 font-medium text-ink-2">
            <Icon className="size-3.5 shrink-0 text-muted" />
            <span className="truncate">{text}</span>
        </div>
    );
}
