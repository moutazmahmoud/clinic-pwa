"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Menu, X, Languages, LayoutDashboard } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { useSession, dashboardPath } from "@/lib/session";
import { Logo } from "@/components/ui/brand";
import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function LocaleSwitch({ className }: { className?: string }) {
    const locale = useLocale();
    const pathname = usePathname();
    const t = useTranslations("Nav");
    return (
        <Link
            href={pathname}
            locale={locale === "ar" ? "en" : "ar"}
            className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ink-2 hover:bg-ink/5 hover:text-ink", className)}
        >
            <Languages className="size-4" />
            {t("language")}
        </Link>
    );
}

export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
    const t = useTranslations("Nav");
    const locale = useLocale();
    const { user, ready } = useSession();
    const [scrolled, setScrolled] = useState(false);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const on = () => setScrolled(window.scrollY > 8);
        on();
        window.addEventListener("scroll", on, { passive: true });
        return () => window.removeEventListener("scroll", on);
    }, []);

    const links = [
        { href: "/clinics", label: t("findDoctors") },
        { href: "/#how", label: t("how") },
        { href: "/#clinics", label: t("forClinics") },
    ];

    return (
        <header
            className={cn(
                "sticky top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300",
                scrolled || !overlay ? "border-b border-line/80 bg-paper/85 backdrop-blur-xl" : "border-b border-transparent",
            )}
        >
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
                <Link href="/" aria-label="Mawid home" onClick={() => setOpen(false)}>
                    <Logo locale={locale} />
                </Link>

                <nav className="hidden items-center gap-1 md:flex">
                    {links.map((l) => (
                        <Link key={l.href} href={l.href} className="rounded-full px-3.5 py-2 text-[15px] font-medium text-ink-2 hover:bg-ink/5 hover:text-ink">
                            {l.label}
                        </Link>
                    ))}
                </nav>

                <div className="hidden items-center gap-2 md:flex">
                    <LocaleSwitch />
                    {!ready ? (
                        <div className="h-9 w-36" />
                    ) : user ? (
                        <ButtonLink href={dashboardPath(user.role)} size="sm" variant="secondary">
                            <LayoutDashboard />
                            {t("dashboard")}
                        </ButtonLink>
                    ) : (
                        <>
                            <Link href="/login" className="rounded-full px-3.5 py-2 text-[15px] font-semibold text-ink hover:bg-ink/5">{t("login")}</Link>
                            <ButtonLink href="/clinics" size="sm">{t("findDoctors")}</ButtonLink>
                        </>
                    )}
                </div>

                <button className="grid size-10 place-items-center rounded-full hover:bg-ink/5 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
                    {open ? <X className="size-5" /> : <Menu className="size-5" />}
                </button>
            </div>

            {open && (
                <div className="animate-fade border-t border-line bg-paper px-4 pb-6 pt-3 md:hidden">
                    <nav className="flex flex-col">
                        {links.map((l) => (
                            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-line py-3.5 text-lg font-medium">
                                {l.label}
                            </Link>
                        ))}
                    </nav>
                    <div className="mt-5 flex flex-col gap-2">
                        {user ? (
                            <ButtonLink href={dashboardPath(user.role)} variant="secondary">{t("dashboard")}</ButtonLink>
                        ) : (
                            <>
                                <ButtonLink href="/clinics">{t("findDoctors")}</ButtonLink>
                                <ButtonLink href="/login" variant="outline">{t("login")}</ButtonLink>
                            </>
                        )}
                        <LocaleSwitch className="justify-center" />
                    </div>
                </div>
            )}
        </header>
    );
}
