"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { format } from "date-fns";
import { Check, CalendarOff, LockKeyhole, Trash2 } from "lucide-react";
import type { ClinicSchedule, UnavailableSlot } from "@/types";
import { api } from "@/lib/data";
import { useSession } from "@/lib/session";
import { formatDate, formatNumber, formatTime } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/Shell";
import PageLoading from "@/components/dashboard/PageLoading";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Input";
import { Card } from "@/components/ui/Loading";

type Row = Omit<ClinicSchedule, "id">;
const ORDER = [6, 0, 1, 2, 3, 4, 5];
const DURATIONS = [15, 20, 30, 40, 45, 60];

export default function Availability() {
    const t = useTranslations("Availability");
    const team = useTranslations("Team");
    const days = useTranslations("Days");
    const c = useTranslations("Common");
    const d = useTranslations("Dash");
    const locale = useLocale();
    const { user } = useSession();
    const clinicId = user?.profileId ?? "";
    // Assistants see the weekly hours but only the doctor changes them.
    const canEditHours = user?.clinicRole !== "assistant";

    const [rows, setRows] = useState<Row[] | null>(null);
    const [duration, setDuration] = useState(30);
    const [off, setOff] = useState<UnavailableSlot[]>([]);
    const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
    const [error, setError] = useState<string | null>(null);
    const [block, setBlock] = useState({ date: format(new Date(), "yyyy-MM-dd"), start_time: "13:00", end_time: "15:00", reason: "" });

    const loadOff = () => api.listUnavailable(clinicId, format(new Date(), "yyyy-MM-dd")).then(setOff);

    useEffect(() => {
        if (!clinicId) return;
        Promise.all([api.getSchedules(clinicId), api.getClinic(clinicId)]).then(([s, clinic]) => {
            setRows([0, 1, 2, 3, 4, 5, 6].map((dow) => {
                const r = s.find((x) => x.day_of_week === dow);
                return { clinic_id: clinicId, day_of_week: dow, start_time: r?.start_time ?? "10:00:00", end_time: r?.end_time ?? "18:00:00", is_active: r?.is_active ?? false };
            }));
            setDuration(clinic?.slot_duration_minutes ?? 30);
        });
        loadOff();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clinicId]);

    if (!rows) return <PageLoading />;

    const update = (dow: number, patch: Partial<Row>) => {
        setRows(rows.map((r) => (r.day_of_week === dow ? { ...r, ...patch } : r)));
        setSaving("idle");
    };

    const save = async () => {
        if (rows.some((r) => r.is_active && r.end_time.slice(0, 5) <= r.start_time.slice(0, 5))) { setError(t("invalid")); return; }
        setError(null);
        setSaving("saving");
        await Promise.all([api.saveSchedules(clinicId, rows), api.updateClinic(clinicId, { slot_duration_minutes: duration })]);
        setSaving("saved");
    };

    const addBlock = async (e: React.FormEvent) => {
        e.preventDefault();
        if (block.end_time <= block.start_time) { setError(t("invalid")); return; }
        setError(null);
        await api.addUnavailable({ clinic_id: clinicId, date: block.date, start_time: `${block.start_time}:00`, end_time: `${block.end_time}:00`, reason: block.reason || null });
        setBlock({ ...block, reason: "" });
        loadOff();
    };

    return (
        <div className="animate-rise mx-auto max-w-5xl">
            <PageHeader title={d("availability")} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <Card className="p-5 sm:p-7">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <h2 className="font-display text-2xl font-semibold">{t("title")}</h2>
                            <p className="mt-1 text-sm text-muted">{t("sub")}</p>
                        </div>
                        <Field label={t("slot")} className="w-36">
                            <Select value={duration} disabled={!canEditHours} onChange={(e) => { setDuration(Number(e.target.value)); setSaving("idle"); }} className="h-10">
                                {DURATIONS.map((m) => <option key={m} value={m}>{c("minutes", { n: formatNumber(m, locale) })}</option>)}
                            </Select>
                        </Field>
                    </div>

                    <ul className="mt-6 divide-y divide-line">
                        {ORDER.map((dow) => {
                            const r = rows.find((x) => x.day_of_week === dow)!;
                            return (
                                <li key={dow} className="flex flex-wrap items-center gap-4 py-3.5">
                                    <button type="button" role="switch" aria-checked={r.is_active} disabled={!canEditHours} onClick={() => update(dow, { is_active: !r.is_active })}
                                        className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60", r.is_active ? "bg-pine-600" : "bg-line-strong")}>
                                        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[inset-inline-start]", r.is_active ? "start-[1.375rem]" : "start-0.5")} />
                                    </button>
                                    <span className={cn("w-24 font-semibold", !r.is_active && "text-muted")}>{days(String(dow) as "0")}</span>
                                    {r.is_active ? (
                                        <div className="flex items-center gap-2">
                                            <Input type="time" step={900} disabled={!canEditHours} aria-label={t("from")} value={r.start_time.slice(0, 5)} onChange={(e) => update(dow, { start_time: `${e.target.value}:00` })} className="h-10 w-[8.5rem]" />
                                            <span className="text-muted">–</span>
                                            <Input type="time" step={900} disabled={!canEditHours} aria-label={t("to")} value={r.end_time.slice(0, 5)} onChange={(e) => update(dow, { end_time: `${e.target.value}:00` })} className="h-10 w-[8.5rem]" />
                                        </div>
                                    ) : (
                                        <span className="text-sm text-muted">{t("closed")}</span>
                                    )}
                                </li>
                            );
                        })}
                    </ul>

                    {error && <p className="mt-4 text-sm text-rose-700">{error}</p>}
                    {canEditHours ? (
                        <div className="mt-6 flex items-center gap-3">
                            <Button onClick={save} loading={saving === "saving"}>{c("save")}</Button>
                            {saving === "saved" && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-pine-700"><Check className="size-4" />{c("saved")}</span>}
                        </div>
                    ) : (
                        <p className="mt-6 flex items-center gap-2 rounded-2xl bg-paper px-4 py-3 text-sm text-ink-2">
                            <LockKeyhole className="size-4 shrink-0" />{team("hoursReadOnly")}
                        </p>
                    )}
                </Card>

                <Card className="p-5 sm:p-7">
                    <h2 className="font-display text-2xl font-semibold">{t("timeOff")}</h2>
                    <p className="mt-1 text-sm text-muted">{t("timeOffSub")}</p>
                    <form onSubmit={addBlock} className="mt-5 space-y-3">
                        <Field label={t("date")}>
                            <Input type="date" required min={format(new Date(), "yyyy-MM-dd")} value={block.date} onChange={(e) => setBlock({ ...block, date: e.target.value })} />
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label={t("from")}><Input type="time" required value={block.start_time} onChange={(e) => setBlock({ ...block, start_time: e.target.value })} /></Field>
                            <Field label={t("to")}><Input type="time" required value={block.end_time} onChange={(e) => setBlock({ ...block, end_time: e.target.value })} /></Field>
                        </div>
                        <Field label={t("reason")}><Input value={block.reason} onChange={(e) => setBlock({ ...block, reason: e.target.value })} /></Field>
                        <Button type="submit" variant="secondary" className="w-full"><CalendarOff />{t("add")}</Button>
                    </form>

                    <ul className="mt-6 space-y-2">
                        {off.length === 0 && <li className="rounded-2xl bg-paper px-4 py-5 text-center text-sm text-muted">{t("noTimeOff")}</li>}
                        {off.map((o) => (
                            <li key={o.id} className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3">
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold">{formatDate(o.date, locale, { weekday: "short", day: "numeric", month: "short" })}</p>
                                    <p className="truncate text-xs text-muted">
                                        {formatTime(o.start_time.slice(0, 5), locale)} – {formatTime(o.end_time.slice(0, 5), locale)}{o.reason ? ` · ${o.reason}` : ""}
                                    </p>
                                </div>
                                <button onClick={async () => { await api.removeUnavailable(o.id); loadOff(); }} className="grid size-8 place-items-center rounded-full text-muted hover:bg-rose-50 hover:text-rose-700" aria-label={t("remove")}>
                                    <Trash2 className="size-4" />
                                </button>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
        </div>
    );
}
