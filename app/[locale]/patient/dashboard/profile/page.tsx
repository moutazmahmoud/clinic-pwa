"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { api } from "@/lib/data";
import { useSession } from "@/lib/session";
import { PageHeader } from "@/components/dashboard/Shell";
import PageLoading from "@/components/dashboard/PageLoading";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Loading";

export default function PatientProfile() {
    const t = useTranslations("Patient");
    const a = useTranslations("Auth");
    const c = useTranslations("Common");
    const { user } = useSession();
    const [form, setForm] = useState<{ full_name: string; phone: string } | null>(null);
    const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

    useEffect(() => {
        api.getMyPatient().then((p) => setForm({ full_name: p?.full_name ?? "", phone: p?.phone ?? "" }));
    }, []);

    if (!form) return <PageLoading />;

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        setState("saving");
        try { await api.updateMyPatient(form); setState("saved"); } catch { setState("error"); }
    };

    return (
        <div className="animate-rise mx-auto max-w-2xl">
            <PageHeader title={t("profileTitle")} subtitle={t("profileSub")} />
            <Card className="p-6 sm:p-8">
                <form onSubmit={save} className="space-y-5">
                    <Field label={a("name")} htmlFor="name">
                        <Input id="name" required value={form.full_name} onChange={(e) => { setForm({ ...form, full_name: e.target.value }); setState("idle"); }} />
                    </Field>
                    <Field label={a("phone")} htmlFor="phone">
                        <Input id="phone" type="tel" dir="ltr" required value={form.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); setState("idle"); }} className="rtl:text-right" />
                    </Field>
                    <Field label={a("email")} htmlFor="email">
                        <Input id="email" dir="ltr" value={user?.email ?? ""} disabled className="bg-paper rtl:text-right" />
                    </Field>
                    {state === "error" && <p className="text-sm text-rose-700">{c("error")}</p>}
                    <div className="flex items-center gap-3 pt-2">
                        <Button type="submit" loading={state === "saving"}>{c("save")}</Button>
                        {state === "saved" && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-pine-700"><Check className="size-4" />{c("saved")}</span>}
                    </div>
                </form>
            </Card>
        </div>
    );
}
