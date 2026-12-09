import { redirect } from "@/i18n/navigation";

/** Settings toggles were placeholders with no backend; the overview replaces them. */
export default async function AdminSettings({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    redirect({ href: "/admin/dashboard", locale });
}
