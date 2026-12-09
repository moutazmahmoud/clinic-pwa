import { redirect } from "@/i18n/navigation";

/** Old booking URL. Booking now lives on the clinic page. */
export default async function BookRedirect({ params }: { params: Promise<{ locale: string; clinicId: string }> }) {
    const { locale, clinicId } = await params;
    redirect({ href: `/clinics/${clinicId}#book`, locale });
}
