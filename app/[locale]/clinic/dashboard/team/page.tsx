"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Stethoscope, Trash2, UserPlus, UserRound } from "lucide-react";
import type { Clinic, ClinicStaff } from "@/types";
import { api } from "@/lib/data";
import { useSession } from "@/lib/session";
import { clinicName, doctorName } from "@/lib/localize";
import { PageHeader } from "@/components/dashboard/Shell";
import PageLoading from "@/components/dashboard/PageLoading";
import { DoctorOnly } from "@/components/dashboard/ClinicData";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Loading";

export default function ClinicTeam() {
    const t = useTranslations("Team");
    const locale = useLocale();
    const { user } = useSession();
    const clinicId = user?.profileId ?? "";
    const isDoctor = user?.clinicRole !== "assistant";

    const [clinic, setClinic] = useState<Clinic | null>(null);
    const [staff, setStaff] = useState<ClinicStaff[] | null>(null);
    const [form, setForm] = useState({ name: "", email: "" });
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);

    const load = () => api.listStaff(clinicId).then(setStaff).catch(() => setStaff([]));
    useEffect(() => {
        if (!clinicId || !isDoctor) return;
        api.getClinic(clinicId).then(setClinic);
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clinicId, isDoctor]);

    if (!isDoctor) return <DoctorOnly />;
    if (!staff || !clinic) return <PageLoading />;

    const add = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        try {
            const row = await api.addStaff({ clinic_id: clinicId, ...form });
            setMsg({ kind: "info", text: t("howToJoin", { name: row.name, email: row.email }) });
            setForm({ name: "", email: "" });
            load();
        } catch (err) {
            const m = (err as Error).message;
            setMsg({ kind: "error", text: m === "staff-taken" ? t("staffTaken") : m === "clinic-email" ? t("clinicEmail") : m });
        }
        setBusy(false);
    };

    const remove = async (id: string) => {
        setStaff(staff.filter((s) => s.id !== id));
        try { await api.removeStaff(id); } catch { load(); }
    };

    return (
        <div className="animate-rise mx-auto max-w-5xl">
            <PageHeader title={t("title")} subtitle={t("sub")} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <Card className="p-5 sm:p-7">
                    <ul className="divide-y divide-line">
                        <Member icon={Stethoscope} name={doctorName(clinic, locale) || clinicName(clinic, locale)} email={clinic.email}
                            badge={t("doctor")} note={user?.email === clinic.email ? t("you") : undefined} />
                        {staff.map((s) => (
                            <Member key={s.id} icon={UserRound} name={s.name} email={s.email} badge={t("assistant")}
                                action={
                                    <button onClick={() => remove(s.id)} className="grid size-9 place-items-center rounded-full text-muted hover:bg-rose-50 hover:text-rose-700"
                                        aria-label={t("remove", { name: s.name })} title={t("remove", { name: s.name })}>
                                        <Trash2 className="size-4" />
                                    </button>
                                } />
                        ))}
                    </ul>
                    {staff.length === 0 && <p className="mt-2 rounded-2xl bg-paper px-4 py-5 text-center text-sm text-muted">{t("empty")}</p>}
                </Card>

                <Card className="p-5 sm:p-7">
                    <h2 className="font-display text-2xl font-semibold">{t("add")}</h2>
                    <p className="mt-1 text-sm text-muted">{t("addSub")}</p>
                    <form onSubmit={add} className="mt-5 space-y-3">
                        <Field label={t("name")} htmlFor="staff-name">
                            <Input id="staff-name" required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                        </Field>
                        <Field label={t("email")} htmlFor="staff-email">
                            <Input id="staff-email" type="email" required dir="ltr" className="rtl:text-right" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                        </Field>
                        {msg && (
                            <p role={msg.kind === "error" ? "alert" : "status"}
                                className={msg.kind === "error" ? "rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" : "rounded-2xl bg-pine-50 px-4 py-3 text-sm font-medium text-pine-800"}>
                                {msg.text}
                            </p>
                        )}
                        <Button type="submit" variant="secondary" className="w-full" loading={busy}><UserPlus />{t("addButton")}</Button>
                    </form>
                </Card>
            </div>
        </div>
    );
}

function Member({ icon: Icon, name, email, badge, note, action }: {
    icon: typeof UserRound; name: string; email: string; badge: string; note?: string; action?: React.ReactNode;
}) {
    return (
        <li className="flex items-center gap-4 py-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pine-50 text-pine-600"><Icon className="size-5" /></span>
            <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{name}{note && <span className="ms-2 text-sm font-normal text-muted">({note})</span>}</p>
                <p className="truncate text-sm text-muted" dir="ltr">{email}</p>
            </div>
            <span className="rounded-full bg-paper px-3 py-1 text-xs font-semibold text-ink-2">{badge}</span>
            {action}
        </li>
    );
}
