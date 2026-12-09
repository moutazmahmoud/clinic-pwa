"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/data";
import { AREAS, SPECIALTIES } from "@/constants";
import { pick } from "@/lib/localize";
import { PageHeader } from "@/components/dashboard/Shell";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { Card } from "@/components/ui/Loading";

export default function NewClinic() {
    const t = useTranslations("Admin");
    const p = useTranslations("Profile");
    const c = useTranslations("Common");
    const locale = useLocale();
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [f, setF] = useState({
        name: "", name_ar: "", doctor_name: "", doctor_name_ar: "", email: "", phone: "",
        specialty: SPECIALTIES[0].key, area: AREAS[0].key, fee_egp: "", working_hours: "Sat–Thu, 10:00–18:00", address: "", bio: "",
    });
    const bind = (k: keyof typeof f) => ({
        value: f[k],
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }),
    });

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const clinic = await api.createClinic({
                ...f, email: f.email.trim().toLowerCase(), fee_egp: f.fee_egp ? Number(f.fee_egp) : null,
                is_active: true, slot_duration_minutes: 30, rating: null, reviews_count: 0,
            });
            router.push(`/clinics/${clinic.id}`);
        } catch (err) {
            setError((err as Error).message || c("error"));
            setBusy(false);
        }
    };

    return (
        <div className="animate-rise mx-auto max-w-3xl">
            <PageHeader title={t("newTitle")} subtitle={t("newSub")} />
            <Card className="p-5 sm:p-8">
                <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
                    <Field label={p("name")}><Input required {...bind("name")} /></Field>
                    <Field label={p("nameAr")}><Input dir="rtl" {...bind("name_ar")} /></Field>
                    <Field label={p("doctor")}><Input {...bind("doctor_name")} /></Field>
                    <Field label={p("doctorAr")}><Input dir="rtl" {...bind("doctor_name_ar")} /></Field>
                    <Field label={t("email")}><Input type="email" dir="ltr" required {...bind("email")} /></Field>
                    <Field label={p("phone")}><Input dir="ltr" required {...bind("phone")} /></Field>
                    <Field label={t("specialty")}>
                        <Select {...bind("specialty")}>{SPECIALTIES.map((s) => <option key={s.key} value={s.key}>{pick(s.label, locale)}</option>)}</Select>
                    </Field>
                    <Field label={t("area")}>
                        <Select {...bind("area")}>{AREAS.map((a) => <option key={a.key} value={a.key}>{pick(a.label, locale)}</option>)}</Select>
                    </Field>
                    <Field label={p("fee")}><Input type="number" min={0} step={10} {...bind("fee_egp")} /></Field>
                    <Field label={p("hours")}><Input {...bind("working_hours")} /></Field>
                    <Field label={p("address")} className="sm:col-span-2"><Input {...bind("address")} /></Field>
                    <Field label={p("bio")} className="sm:col-span-2"><Textarea {...bind("bio")} /></Field>
                    {error && <p className="text-sm text-rose-700 sm:col-span-2">{error}</p>}
                    <div className="sm:col-span-2">
                        <Button type="submit" loading={busy}>{t("create")}</Button>
                    </div>
                </form>
            </Card>
        </div>
    );
}
