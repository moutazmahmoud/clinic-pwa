import { redirect } from "@/i18n/navigation";

/** Search now lives at /clinics for everyone. */
export default async function PatientClinics({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    redirect({ href: "/clinics", locale });
}
