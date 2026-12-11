"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { api, demoLogins, isDemo } from "@/lib/data";
import { dashboardPath } from "@/lib/session";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { DemoRoles } from "@/components/auth/DemoRoles";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";

export default function LoginPage() {
    const t = useTranslations("Auth");
    return (
        <AuthLayout title={t("loginTitle")} subtitle={demoLogins ? t("demoNote") : t("loginSub")}>
            <Suspense>
                <LoginBody />
            </Suspense>
        </AuthLayout>
    );
}

function LoginBody() {
    const t = useTranslations("Auth");
    const c = useTranslations("Common");
    const router = useRouter();
    const as = useSearchParams().get("as");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const u = await api.signIn(email, password);
            router.push(dashboardPath(u.role));
        } catch {
            setError(t("invalid"));
            setBusy(false);
        }
    };

    return (
        <div className="space-y-8">
            {demoLogins && <DemoRoles highlight={as} />}

            {demoLogins && (
                <div className="flex items-center gap-4 text-xs font-semibold uppercase text-muted">
                    <span className="h-px flex-1 bg-line" />{c("or")}<span className="h-px flex-1 bg-line" />
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <Field label={t("email")} htmlFor="email">
                    <Input id="email" type="email" required autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className="rtl:text-right" />
                </Field>
                <Field label={t("password")} htmlFor="password">
                    <Input id="password" type="password" required={!isDemo} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                </Field>
                {error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</p>}
                <Button type="submit" size="lg" className="w-full" loading={busy}>{t("login")}</Button>
            </form>

            <div className="space-y-2 text-center text-sm text-muted">
                <p>{t.rich("noAccount", { link: (ch) => <Link href="/register" className="font-semibold text-pine-700 underline underline-offset-2">{ch}</Link> })}</p>
                <p className="text-xs">{t("clinicNote")}</p>
            </div>
        </div>
    );
}
