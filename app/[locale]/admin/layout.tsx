"use client";

import { useTranslations } from "next-intl";
import { LayoutGrid, PlusCircle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/Shell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const t = useTranslations("Dash");
    return (
        <DashboardShell role="admin" nav={[
            { href: "/admin/dashboard", label: t("overview"), icon: LayoutGrid },
            { href: "/admin/clinics/new", label: t("addClinic"), icon: PlusCircle },
        ]}>
            {children}
        </DashboardShell>
    );
}
