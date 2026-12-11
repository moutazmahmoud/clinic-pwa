"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, ClipboardList, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/data";
import { dashboardPath } from "@/lib/session";
import type { DemoAccount } from "@/lib/data/demo-users";
import { cn } from "@/lib/utils";

const ROLES: { role: DemoAccount; icon: typeof UserRound }[] = [
    { role: "patient", icon: UserRound },
    { role: "clinic", icon: Stethoscope },
    { role: "assistant", icon: ClipboardList },
    { role: "admin", icon: ShieldCheck },
];

/** One-click sign-in as each demo role. Only rendered in demo mode. */
export function DemoRoles({ highlight }: { highlight?: string | null }) {
    const t = useTranslations("Demo");
    const router = useRouter();
    const [busy, setBusy] = useState<DemoAccount | null>(null);

    const go = async (role: DemoAccount) => {
        setBusy(role);
        const u = await api.signInAs!(role);
        router.push(dashboardPath(u.role));
    };

    return (
        <div>
            <p className="text-sm font-semibold text-ink-2">{t("tryAs")}</p>
            <div className="mt-3 grid gap-2.5">
                {ROLES.map(({ role, icon: Icon }) => (
                    <button key={role} onClick={() => go(role)} disabled={busy !== null}
                        className={cn(
                            "group flex items-center gap-4 rounded-2xl border bg-surface p-4 text-start transition-all hover:border-pine-500 hover:shadow-[var(--shadow-card)] disabled:opacity-60",
                            highlight === role ? "border-pine-500 ring-4 ring-pine-500/10" : "border-line",
                        )}>
                        <span className="grid size-11 place-items-center rounded-xl bg-pine-50 text-pine-600 transition-colors group-hover:bg-pine-600 group-hover:text-white">
                            <Icon className="size-5" />
                        </span>
                        <span className="flex-1">
                            <span className="block font-semibold">{t(role)}</span>
                            <span className="block text-sm text-muted">{t(`${role}Hint` as "patientHint")}</span>
                        </span>
                        <ArrowRight className={cn("size-4 text-muted transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5", busy === role && "animate-pulse")} />
                    </button>
                ))}
            </div>
        </div>
    );
}
