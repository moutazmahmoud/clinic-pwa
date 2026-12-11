"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ExternalLink, LogOut, type LucideIcon } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useSession } from "@/lib/session";
import { api } from "@/lib/data";
import type { UserRole } from "@/types";
import { Logo } from "@/components/ui/brand";
import { LocaleSwitch } from "@/components/site/SiteHeader";
import { cn } from "@/lib/utils";

export interface NavItem {
    href: string;
    label: string;
    icon: LucideIcon;
    exact?: boolean;
}

interface ShellProps {
    role: UserRole;
    nav: NavItem[];
    children: React.ReactNode;
}

/** Sidebar on desktop, bottom tab bar on phones. Redirects to login if the role doesn't match. */
export function DashboardShell({ role, nav, children }: ShellProps) {
    const t = useTranslations("Nav");
    const d = useTranslations("Dash");
    const team = useTranslations("Team");
    const locale = useLocale();
    const pathname = usePathname();
    const router = useRouter();
    const { user, ready } = useSession();

    useEffect(() => {
        if (ready && (!user || (user.role !== role && user.role !== "admin"))) router.replace("/login");
    }, [ready, user, role, router]);

    const isActive = (n: NavItem) => (n.exact ? pathname === n.href : pathname.startsWith(n.href));
    const signOut = async () => { await api.signOut(); router.push("/"); };

    return (
        <div className="min-h-[calc(100dvh-36px)] lg:grid lg:grid-cols-[264px_1fr]">
            <aside className="hidden border-e border-line bg-surface/60 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-4 lg:py-6">
                <Link href="/" className="px-3"><Logo locale={locale} /></Link>
                <nav className="mt-10 flex flex-col gap-1">
                    {nav.map((n) => (
                        <Link key={n.href} href={n.href}
                            className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors",
                                isActive(n) ? "bg-ink text-white" : "text-ink-2 hover:bg-ink/5 hover:text-ink")}>
                            <n.icon className="size-[18px]" strokeWidth={1.9} />
                            {n.label}
                        </Link>
                    ))}
                    <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink-2 hover:bg-ink/5 hover:text-ink">
                        <ExternalLink className="size-[18px]" strokeWidth={1.9} />
                        {d("viewSite")}
                    </Link>
                </nav>

                <div className="mt-auto space-y-3">
                    <LocaleSwitch />
                    {user && (
                        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
                            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-coral-100 font-semibold text-coral-600">
                                {user.name.trim().charAt(0).toUpperCase()}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold">{user.name}</span>
                                <span className="block truncate text-xs text-muted" dir="ltr">{user.email}</span>
                                {user.clinicRole && <span className="block text-xs font-semibold text-pine-700">{team(user.clinicRole)}</span>}
                            </span>
                            <button onClick={signOut} className="grid size-9 place-items-center rounded-full text-muted hover:bg-rose-50 hover:text-rose-700" aria-label={t("signOut")} title={t("signOut")}>
                                <LogOut className="size-4 rtl:-scale-x-100" />
                            </button>
                        </div>
                    )}
                </div>
            </aside>

            {/* Mobile top bar */}
            <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur lg:hidden">
                <Link href="/"><Logo locale={locale} /></Link>
                <div className="flex items-center">
                    <LocaleSwitch />
                    <button onClick={signOut} className="grid size-9 place-items-center rounded-full text-muted" aria-label={t("signOut")}>
                        <LogOut className="size-4 rtl:-scale-x-100" />
                    </button>
                </div>
            </header>

            <main className="min-w-0 px-4 pb-28 pt-6 sm:px-8 lg:px-10 lg:pb-12 lg:pt-10">
                {ready && user ? children : <div className="h-96" />}
            </main>

            {/* Mobile tab bar */}
            <nav className="fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-[1.4rem] border border-line bg-surface/95 p-1.5 shadow-[var(--shadow-lift)] backdrop-blur lg:hidden">
                {nav.map((n) => (
                    <Link key={n.href} href={n.href}
                        className={cn("flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold",
                            isActive(n) ? "bg-ink text-white" : "text-muted")}>
                        <n.icon className="size-5" strokeWidth={1.9} />
                        <span className="max-w-full truncate px-1">{n.label}</span>
                    </Link>
                ))}
            </nav>
        </div>
    );
}

export function PageHeader({ title, subtitle, action }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode }) {
    return (
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <h1 className="font-display text-3xl font-medium sm:text-4xl">{title}</h1>
                {subtitle && <p className="mt-1.5 text-ink-2">{subtitle}</p>}
            </div>
            {action}
        </div>
    );
}

export function StatCard({ label, value, hint, accent }: { label: string; value: React.ReactNode; hint?: React.ReactNode; accent?: boolean }) {
    return (
        <div className={cn("rounded-[1.4rem] border p-5", accent ? "border-transparent bg-pine-600 text-white" : "border-line bg-surface")}>
            <p className={cn("text-sm font-medium", accent ? "text-white/75" : "text-muted")}>{label}</p>
            <p className="mt-2 font-display text-4xl font-medium tabular-nums">{value}</p>
            {hint && <p className={cn("mt-1 text-xs", accent ? "text-white/70" : "text-muted")}>{hint}</p>}
        </div>
    );
}

export function greetingKey(d = new Date()) {
    const h = d.getHours();
    return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}
