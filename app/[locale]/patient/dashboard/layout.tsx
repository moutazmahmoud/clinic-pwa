"use client";

import { useTranslations } from "next-intl";
import { CalendarDays, Search, UserRound } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/Shell";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
    const t = useTranslations("Dash");
    return (
        <DashboardShell role="patient" nav={[
            { href: "/patient/dashboard", label: t("myBookings"), icon: CalendarDays, exact: true },
            { href: "/clinics", label: t("findDoctor"), icon: Search },
            { href: "/patient/dashboard/profile", label: t("account"), icon: UserRound },
        ]}>
            {children}
        </DashboardShell>
    );
}
