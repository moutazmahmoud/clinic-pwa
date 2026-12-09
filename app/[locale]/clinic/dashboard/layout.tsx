"use client";

import { useTranslations } from "next-intl";
import { CalendarClock, LayoutGrid, ListChecks, Store } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/Shell";

export default function ClinicLayout({ children }: { children: React.ReactNode }) {
    const t = useTranslations("Dash");
    return (
        <DashboardShell role="clinic" nav={[
            { href: "/clinic/dashboard", label: t("overview"), icon: LayoutGrid, exact: true },
            { href: "/clinic/dashboard/bookings", label: t("bookings"), icon: ListChecks },
            { href: "/clinic/dashboard/availability", label: t("availability"), icon: CalendarClock },
            { href: "/clinic/dashboard/profile", label: t("profile"), icon: Store },
        ]}>
            {children}
        </DashboardShell>
    );
}
