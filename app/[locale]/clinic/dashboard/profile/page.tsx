"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ExternalLink } from "lucide-react";
import type { Clinic } from "@/types";
import { api } from "@/lib/data";
import { useSession } from "@/lib/session";
import { PageHeader } from "@/components/dashboard/Shell";
import PageLoading from "@/components/dashboard/PageLoading";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { Card } from "@/components/ui/Loading";
import { DoctorOnly } from "@/components/dashboard/ClinicData";

const FIELDS = ["name", "name_ar", "doctor_name", "doctor_name_ar", "phone", "fee_egp", "working_hours", "address", "address_ar", "bio", "bio_ar"] as const;
type Form = Record<(typeof FIELDS)[number], string>;

export default function ClinicProfile() {
    const t = useTranslations("Profile");
    const c = useTranslations("Common");
    const { user } = useSession();
    const id = user?.profileId ?? "";
    const isDoctor = user?.clinicRole !== "assistant";
    const [form, setForm] = useState<Form | null>(null);
    const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

    useEffect(() => {
        if (!id || !isDoctor) return;
        api.getClinic(id).then((cl) => cl && setForm(Object.fromEntries(FIELDS.map((k) => [k, String(cl[k as keyof Clinic] ?? "")])) as Form));
    }, [id, isDoctor]);

    if (!isDoctor) return <DoctorOnly />;
    if (!form) return <PageLoading />;

    const bind = (k: keyof Form) => ({
        value: form[k],
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setForm({ ...form, [k]: e.target.value }); setState("idle"); },
    });

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        setState("saving");
        try {
            await api.updateClinic(id, { ...form, fee_egp: form.fee_egp ? Number(form.fee_egp) : null });
            setState("saved");
        } catch { setState("error"); }
    };

    return (
        <div className="animate-rise mx-auto max-w-4xl">
            <PageHeader title={t("title")} subtitle={t("sub")}
                action={<ButtonLink href={`/clinics/${id}`} variant="outline" size="sm"><ExternalLink />{t("preview")}</ButtonLink>} />
            <Card className="p-5 sm:p-8">
                <form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
                    <Field label={t("name")}><Input required {...bind("name")} /></Field>
                    <Field label={t("nameAr")}><Input dir="rtl" {...bind("name_ar")} /></Field>
                    <Field label={t("doctor")}><Input {...bind("doctor_name")} /></Field>
                    <Field label={t("doctorAr")}><Input dir="rtl" {...bind("doctor_name_ar")} /></Field>
                    <Field label={t("phone")}><Input dir="ltr" required {...bind("phone")} /></Field>
                    <Field label={t("fee")}><Input type="number" min={0} step={10} {...bind("fee_egp")} /></Field>
                    <Field label={t("hours")} className="sm:col-span-2"><Input {...bind("working_hours")} /></Field>
                    <Field label={t("address")}><Input {...bind("address")} /></Field>
                    <Field label={t("addressAr")}><Input dir="rtl" {...bind("address_ar")} /></Field>
                    <Field label={t("bio")}><Textarea {...bind("bio")} /></Field>
                    <Field label={t("bioAr")}><Textarea dir="rtl" {...bind("bio_ar")} /></Field>
                    <div className="flex items-center gap-3 sm:col-span-2">
                        <Button type="submit" loading={state === "saving"}>{c("save")}</Button>
                        {state === "saved" && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-pine-700"><Check className="size-4" />{c("saved")}</span>}
                        {state === "error" && <span className="text-sm text-rose-700">{c("error")}</span>}
                    </div>
                </form>
            </Card>
        </div>
    );
}
