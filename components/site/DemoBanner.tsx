"use client";

import { useTranslations } from "next-intl";
import { RotateCcw, FlaskConical } from "lucide-react";
import { demoLogins, isDemo } from "@/lib/data";
import { resetDemo } from "@/lib/data/demo";

export function DemoBanner() {
    const t = useTranslations("Demo");
    if (!demoLogins) return null;
    return (
        <div className="relative z-[60] bg-ink text-[13px] text-white/85">
            <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-2">
                <FlaskConical className="size-3.5 shrink-0 text-coral-500" />
                <span className="truncate">{t(isDemo ? "banner" : "bannerLive")}</span>
                {isDemo && <button
                    onClick={() => { resetDemo(); location.reload(); }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-white hover:bg-white/10"
                >
                    <RotateCcw className="size-3" />
                    {t("reset")}
                </button>}
            </div>
        </div>
    );
}
