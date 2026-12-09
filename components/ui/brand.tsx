import { cn } from "@/lib/utils";
import { findSpecialty } from "@/constants";
import type { AppointmentStatus, Clinic } from "@/types";
import { Star } from "lucide-react";

/** Calendar tile with a plus cut into it. */
export function LogoMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
            <rect x="2" y="5" width="28" height="25" rx="8" fill="var(--color-pine-600)" />
            <rect x="9" y="2" width="3" height="7" rx="1.5" fill="var(--color-ink)" />
            <rect x="20" y="2" width="3" height="7" rx="1.5" fill="var(--color-ink)" />
            <path d="M16 12.5v11M10.5 18h11" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="25" cy="25" r="3" fill="var(--color-coral-500)" />
        </svg>
    );
}

export function Logo({ locale, className }: { locale: string; className?: string }) {
    return (
        <span className={cn("inline-flex items-center gap-2.5", className)}>
            <LogoMark />
            <span className="font-display text-[1.35rem] font-semibold tracking-tight text-ink">
                {locale === "ar" ? "موعد" : "Mawid"}
            </span>
        </span>
    );
}

/** Six warm/cool tints, picked by specialty so the same specialty always looks the same. */
const TINTS = [
    "bg-pine-100 text-pine-700",
    "bg-coral-100 text-coral-600",
    "bg-amber-50 text-amber-700",
    "bg-plum-50 text-plum-700",
    "bg-[#e3eef7] text-[#285a85]",
    "bg-paper-2 text-ink-2",
];

export function ClinicAvatar({ clinic, className, iconClass }: { clinic: Clinic; className?: string; iconClass?: string }) {
    const spec = findSpecialty(clinic.specialty);
    const tint = TINTS[[...spec.key].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
    if (clinic.image_url) {
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={clinic.image_url} alt="" className={cn("size-14 rounded-2xl object-cover", className)} />;
    }
    const Icon = spec.icon;
    return (
        <div className={cn("grid size-14 shrink-0 place-items-center rounded-2xl", tint, className)}>
            <Icon className={cn("size-6", iconClass)} strokeWidth={1.75} />
        </div>
    );
}

const STATUS_STYLE: Record<AppointmentStatus, string> = {
    pending: "bg-amber-50 text-amber-700 ring-amber-700/15",
    confirmed: "bg-pine-50 text-pine-700 ring-pine-700/15",
    completed: "bg-paper-2 text-ink-2 ring-ink/10",
    "no-show": "bg-plum-50 text-plum-700 ring-plum-700/15",
    cancelled: "bg-rose-50 text-rose-700 ring-rose-700/15",
};

export function StatusPill({ status, label }: { status: AppointmentStatus; label: string }) {
    return (
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", STATUS_STYLE[status])}>
            <span className="size-1.5 rounded-full bg-current" />
            {label}
        </span>
    );
}

export function Rating({ value, count, locale, className }: { value?: number | null; count?: number | null; locale: string; className?: string }) {
    if (!value) return null;
    const nf = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
    const cf = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US");
    return (
        <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
            <Star className="size-4 fill-coral-500 text-coral-500" />
            <span className="font-semibold text-ink">{nf.format(value)}</span>
            {count ? <span className="text-muted">({cf.format(count)})</span> : null}
        </span>
    );
}
