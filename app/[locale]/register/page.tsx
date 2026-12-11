"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/data";
import { dashboardPath } from "@/lib/session";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";

export default function RegisterPage() {
    const t = useTranslations("Auth");
    const c = useTranslations("Common");
    const router = useRouter();
    const [form, setForm] = useState({ full_name: "", phone: "", email: "", password: "" });
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);
    const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        try {
            // An assistant the doctor added signs up here too, and goes to the clinic.
            const u = await api.registerPatient(form);
            router.push(dashboardPath(u.role));
        } catch (err) {
            const m = (err as Error).message;
            setMsg(m === "email-taken" ? { kind: "error", text: t("emailTaken") }
                : m === "check-email" ? { kind: "info", text: t("checkEmail") }
                    : { kind: "error", text: c("error") });
            setBusy(false);
        }
    };

    return (
        <AuthLayout title={t("registerTitle")} subtitle={t("registerSub")}>
            <form onSubmit={submit} className="space-y-4">
                <Field label={t("name")} htmlFor="name">
                    <Input id="name" required minLength={3} autoComplete="name" value={form.full_name} onChange={set("full_name")} />
                </Field>
                <Field label={t("phone")} htmlFor="phone">
                    <Input id="phone" type="tel" required dir="ltr" pattern="[+0-9 ]{8,}" autoComplete="tel" value={form.phone} onChange={set("phone")} className="rtl:text-right" />
                </Field>
                <Field label={t("email")} htmlFor="email">
                    <Input id="email" type="email" required dir="ltr" autoComplete="email" value={form.email} onChange={set("email")} className="rtl:text-right" />
                </Field>
                <Field label={t("password")} htmlFor="password">
                    <Input id="password" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set("password")} />
                </Field>
                {msg && (
                    <p role="alert" className={msg.kind === "error" ? "rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" : "rounded-2xl bg-pine-50 px-4 py-3 text-sm font-medium text-pine-700"}>
                        {msg.text}
                    </p>
                )}
                <Button type="submit" size="lg" className="w-full" loading={busy}>{t("register")}</Button>
                <p className="pt-2 text-center text-sm text-muted">
                    {t.rich("haveAccount", { link: (ch) => <Link href="/login" className="font-semibold text-pine-700 underline underline-offset-2">{ch}</Link> })}
                </p>
            </form>
        </AuthLayout>
    );
}
