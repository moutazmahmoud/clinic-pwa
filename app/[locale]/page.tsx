import { setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Hero } from "@/components/landing/Hero";
import { FAQ, FinalCTA, ForClinics, HowItWorks, SpecialtyGrid, Testimonials } from "@/components/landing/Sections";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    setRequestLocale(locale);
    return (
        <>
            <SiteHeader overlay />
            <main>
                <Hero />
                <SpecialtyGrid />
                <HowItWorks />
                <ForClinics />
                <Testimonials />
                <FAQ />
                <FinalCTA />
            </main>
            <SiteFooter />
        </>
    );
}
