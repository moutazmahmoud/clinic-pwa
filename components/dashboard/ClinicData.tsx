"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, CheckCheck, LockKeyhole, Phone, UserX, X } from "lucide-react";
import type { Appointment, AppointmentStatus, Clinic } from "@/types";
import { api } from "@/lib/data";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/Button";

/** Shown to an assistant on a page only the doctor may use. */
export function DoctorOnly() {
    const t = useTranslations("Team");
    const d = useTranslations("Dash");
    return (
        <div className="animate-rise mx-auto max-w-xl rounded-[1.75rem] border border-line bg-surface p-8 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-paper text-ink-2"><LockKeyhole className="size-5" /></span>
            <h1 className="mt-4 font-display text-2xl font-semibold">{t("doctorOnly")}</h1>
            <p className="mt-2 text-ink-2">{t("doctorOnlyBody")}</p>
            <ButtonLink href="/clinic/dashboard" variant="outline" className="mt-6">{d("overview")}</ButtonLink>
        </div>
    );
}

/** The signed-in clinic plus its appointments, with an optimistic status setter. */
export function useClinicData() {
    const { user } = useSession();
    const [clinic, setClinic] = useState<Clinic | null>(null);
    const [appts, setAppts] = useState<Appointment[] | null>(null);
    const id = user?.role === "clinic" ? user.profileId : null;

    const reload = useCallback(async () => {
        if (!id) return;
        const [c, a] = await Promise.all([api.getClinic(id), api.listClinicAppointments(id)]);
        setClinic(c);
        setAppts(a);
    }, [id]);

    useEffect(() => {
        if (!id) return;
        let alive = true;
        Promise.all([api.getClinic(id), api.listClinicAppointments(id)]).then(([c, a]) => {
            if (!alive) return;
            setClinic(c);
            setAppts(a);
        });
        return () => { alive = false; };
    }, [id]);

    const setStatus = async (apptId: string, status: AppointmentStatus) => {
        setAppts((list) => list?.map((a) => (a.id === apptId ? { ...a, status } : a)) ?? null);
        try { await api.setAppointmentStatus(apptId, status); } catch { reload(); }
    };

    return { clinic, appts, setStatus, reload };
}

/** Contextual actions: pending -> confirm/cancel, confirmed -> done/no-show. */
export function ApptActions({ appt, onStatus, compact }: { appt: Appointment; onStatus: (s: AppointmentStatus) => void; compact?: boolean }) {
    const t = useTranslations("ClinicDash");
    const btn = "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors";
    return (
        <div className="flex items-center gap-1.5">
            {appt.status === "pending" && (
                <>
                    <button onClick={() => onStatus("confirmed")} className={cn(btn, "bg-pine-600 text-white hover:bg-pine-700")}>
                        <Check className="size-3.5" />{t("confirm")}
                    </button>
                    <button onClick={() => onStatus("cancelled")} className={cn(btn, "text-muted hover:bg-rose-50 hover:text-rose-700")} title={t("cancel")}>
                        <X className="size-3.5" />{!compact && t("cancel")}
                    </button>
                </>
            )}
            {appt.status === "confirmed" && (
                <>
                    <button onClick={() => onStatus("completed")} className={cn(btn, "bg-ink text-white hover:bg-pine-900")}>
                        <CheckCheck className="size-3.5" />{t("complete")}
                    </button>
                    <button onClick={() => onStatus("no-show")} className={cn(btn, "text-muted hover:bg-plum-50 hover:text-plum-700")} title={t("noShow")}>
                        <UserX className="size-3.5" />{!compact && t("noShow")}
                    </button>
                </>
            )}
            <a href={`tel:${appt.patient_phone.replace(/\s/g, "")}`} className={cn(btn, "w-8 justify-center px-0 text-muted hover:bg-ink/5 hover:text-ink")} title={t("call")} aria-label={t("call")}>
                <Phone className="size-3.5" />
            </a>
        </div>
    );
}
