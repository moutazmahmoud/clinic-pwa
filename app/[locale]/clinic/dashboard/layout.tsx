"use client";

import { useTranslations } from "next-intl";
import { CalendarClock, LayoutGrid, ListChecks, Store, UsersRound } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/Shell";
import { useSession } from "@/lib/session";

export default function ClinicLayout({ children }: { children: React.ReactNode }) {
    const t = useTranslations("Dash");
    // Assistants run bookings and time off; the profile and team are the doctor's.
    const isDoctor = useSession().user?.clinicRole !== "assistant";
    return (
        <DashboardShell role="clinic" nav={[
            { href: "/clinic/dashboard", label: t("overview"), icon: LayoutGrid, exact: true },
            { href: "/clinic/dashboard/bookings", label: t("bookings"), icon: ListChecks },
            { href: "/clinic/dashboard/availability", label: t("availability"), icon: CalendarClock },
            ...(isDoctor ? [
                { href: "/clinic/dashboard/profile", label: t("profile"), icon: Store },
                { href: "/clinic/dashboard/team", label: t("team"), icon: UsersRound },
            ] : []),
        ]}>
            {children}
        </DashboardShell>
    );
}
