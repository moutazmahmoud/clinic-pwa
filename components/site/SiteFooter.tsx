import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/ui/brand";
import { AREAS, SPECIALTIES } from "@/constants";
import { pick } from "@/lib/localize";

export function SiteFooter() {
    const t = useTranslations("Footer");
    const nav = useTranslations("Nav");
    const locale = useLocale();
    return (
        <footer className="border-t border-line bg-paper-2/60">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
                <div>
                    <Logo locale={locale} />
                    <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">{t("tagline")}</p>
                </div>
                <FooterCol title={t("patients")}>
                    {SPECIALTIES.slice(0, 5).map((s) => (
                        <Link key={s.key} href={{ pathname: "/clinics", query: { specialty: s.key } }}>{pick(s.label, locale)}</Link>
                    ))}
                </FooterCol>
                <FooterCol title={nav("findDoctors")}>
                    {AREAS.slice(0, 5).map((a) => (
                        <Link key={a.key} href={{ pathname: "/clinics", query: { area: a.key } }}>{pick(a.label, locale)}</Link>
                    ))}
                </FooterCol>
                <FooterCol title={t("clinics")}>
                    <Link href="/#clinics">{nav("forClinics")}</Link>
                    <Link href="/login">{nav("login")}</Link>
                    <Link href="/register">{nav("register")}</Link>
                </FooterCol>
            </div>
            <div className="border-t border-line">
                <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-muted sm:px-6">© {new Date().getFullYear()} Mawid · {t("rights")}</p>
            </div>
        </footer>
    );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div>
            <h4 className="text-sm font-semibold text-ink">{title}</h4>
            <div className="mt-4 flex flex-col gap-2.5 text-sm text-muted [&_a:hover]:text-ink">{children}</div>
        </div>
    );
}
