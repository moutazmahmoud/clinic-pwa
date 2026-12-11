import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata, Viewport } from "next";
// Self-hosted fonts (no request to Google at build or run time).
import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/fraunces/opsz-italic.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-500.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/navigation";
import { SessionProvider } from "@/lib/session";
import { DemoBanner } from "@/components/site/DemoBanner";
import { ChatWidget } from "@/components/assistant/ChatWidget";
import "../globals.css";

export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "Meta" });
    return {
        title: { default: t("title"), template: `%s · ${locale === "ar" ? "موعد" : "Mawid"}` },
        description: t("description"),
        manifest: "/manifest.webmanifest",
        icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
        appleWebApp: { capable: true, title: locale === "ar" ? "موعد" : "Mawid", statusBarStyle: "default" },
    };
}

export const viewport: Viewport = {
    themeColor: "#f6f3ec",
    width: "device-width",
    initialScale: 1,
};

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    if (!routing.locales.includes(locale as "en" | "ar")) notFound();
    setRequestLocale(locale);
    const messages = await getMessages();

    return (
        <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
            <body className="min-h-dvh">
                <NextIntlClientProvider messages={messages}>
                    <SessionProvider>
                        <DemoBanner />
                        {children}
                        <ChatWidget />
                    </SessionProvider>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
