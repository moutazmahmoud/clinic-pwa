"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarCheck, MessageCircle, Phone, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { formatDate, formatTime } from "@/lib/slots";
import { cn } from "@/lib/utils";
import type { Booking, Contact, Memo } from "@/lib/assistant/tools";

type Msg = {
    role: "user" | "assistant";
    content: string;
    booking?: Booking | null;
    contact?: Contact | null;
    tone?: "error" | "urgent";
    memo?: Memo;
};

const KEY = "mawid-assistant";
// Dashboards have their own navigation (and a bottom tab bar on phones).
const HIDDEN = ["/clinic", "/admin", "/patient", "/login", "/register"];

/** The AI receptionist: a chat window that books through /api/chat. */
export function ChatWidget() {
    const t = useTranslations("Assistant");
    const locale = useLocale();
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [msgs, setMsgs] = useState<Msg[]>([]);
    const [input, setInput] = useState("");
    const [busy, setBusy] = useState(false);
    const list = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLTextAreaElement>(null);

    // Keep the conversation for this tab, so it survives moving between pages.
    useEffect(() => {
        try {
            const saved = sessionStorage.getItem(KEY);
            // eslint-disable-next-line react-hooks/set-state-in-effect
            if (saved) setMsgs(JSON.parse(saved));
        } catch { /* ignore broken storage */ }
    }, []);
    useEffect(() => {
        sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-30)));
        list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
    }, [msgs, busy]);
    useEffect(() => { if (open) field.current?.focus(); }, [open]);

    // Whole segments only: "/clinic" is the dashboard, "/clinics" is the public list.
    if (HIDDEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

    const send = async (text: string) => {
        const content = text.trim().slice(0, 500);
        if (!content || busy) return;
        const next: Msg[] = [...msgs, { role: "user", content }];
        setMsgs(next);
        setInput("");
        setBusy(true);
        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    locale,
                    memo: [...msgs].reverse().find((m) => m.memo)?.memo,
                    // Only real turns go back to the model, not error notes.
                    messages: next.filter((m) => !m.tone || m.tone === "urgent").map(({ role, content }) => ({ role, content })),
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                const key = data.error === "limit" ? "limit" : data.error === "offline" ? "offline" : "busy";
                setMsgs([...next, { role: "assistant", content: t(key), tone: "error" }]);
            } else {
                setMsgs([...next, { role: "assistant", content: data.reply, booking: data.booking, contact: data.contact, memo: data.memo, tone: data.guard ? "urgent" : undefined }]);
            }
        } catch {
            setMsgs([...next, { role: "assistant", content: t("busy"), tone: "error" }]);
        }
        setBusy(false);
    };

    return (
        <>
            {!open && (
                <button onClick={() => setOpen(true)}
                    className="fixed bottom-5 end-5 z-50 flex items-center gap-2 rounded-full bg-ink py-3 pe-5 ps-4 font-semibold text-white shadow-[var(--shadow-lift)] transition-transform hover:-translate-y-0.5">
                    <MessageCircle className="size-5" />{t("open")}
                </button>
            )}

            {open && (
                <section role="dialog" aria-label={t("title")}
                    className="fixed inset-x-3 bottom-3 z-50 flex h-[min(620px,calc(100dvh-5rem))] flex-col overflow-hidden rounded-[1.6rem] border border-line bg-surface shadow-[var(--shadow-lift)] sm:inset-x-auto sm:end-5 sm:bottom-5 sm:w-[400px]">
                    <header className="flex items-center gap-3 bg-ink px-4 py-3.5 text-white">
                        <span className="grid size-9 place-items-center rounded-full bg-coral-500"><Sparkles className="size-4" /></span>
                        <div className="min-w-0 flex-1">
                            <p className="font-semibold leading-tight">{t("title")}</p>
                            <p className="truncate text-xs text-white/70">{t("subtitle")}</p>
                        </div>
                        {msgs.length > 0 && (
                            <button onClick={() => setMsgs([])} className="grid size-9 place-items-center rounded-full text-white/75 hover:bg-white/10" aria-label={t("restart")} title={t("restart")}>
                                <RotateCcw className="size-4" />
                            </button>
                        )}
                        <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full text-white/75 hover:bg-white/10" aria-label={t("close")}>
                            <X className="size-4" />
                        </button>
                    </header>

                    <div ref={list} className="flex-1 space-y-3 overflow-y-auto bg-paper px-4 py-4" aria-live="polite">
                        <Bubble role="assistant">{t("hello")}</Bubble>
                        {msgs.length === 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                                {(["s1", "s2", "s3"] as const).map((k) => (
                                    <button key={k} onClick={() => send(t(k))}
                                        className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:border-pine-500 hover:text-ink">
                                        {t(k)}
                                    </button>
                                ))}
                            </div>
                        )}
                        {msgs.map((m, i) => (
                            <div key={i} className="space-y-2">
                                <Bubble role={m.role} tone={m.tone}>{m.content}</Bubble>
                                {m.booking && <BookingCard b={m.booking} />}
                                {m.contact && <ContactCard c={m.contact} />}
                            </div>
                        ))}
                        {busy && (
                            <div className="flex w-16 items-center justify-center gap-1 rounded-2xl rounded-es-md bg-surface px-3 py-3" aria-label={t("typing")}>
                                {[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d * 120}ms` }} />)}
                            </div>
                        )}
                    </div>

                    <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t border-line bg-surface p-3">
                        <div className="flex items-end gap-2">
                            <textarea ref={field} rows={1} value={input} maxLength={500} placeholder={t("placeholder")}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                                className="max-h-28 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-paper px-4 py-2.5 text-[15px] outline-none focus:border-pine-500" />
                            <button type="submit" disabled={busy || !input.trim()} aria-label={t("send")}
                                className="grid size-11 shrink-0 place-items-center rounded-full bg-pine-600 text-white transition-colors hover:bg-pine-700 disabled:opacity-40">
                                <Send className="size-4 rtl:-scale-x-100" />
                            </button>
                        </div>
                        <p className="mt-2 text-center text-[11px] text-muted">{t("disclaimer")}</p>
                    </form>
                </section>
            )}
        </>
    );
}

function Bubble({ role, tone, children }: { role: Msg["role"]; tone?: Msg["tone"]; children: React.ReactNode }) {
    return (
        <div className={cn("flex", role === "user" ? "justify-end" : "justify-start")}>
            <p className={cn("max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed",
                role === "user" ? "rounded-ee-md bg-pine-600 text-white"
                    : tone === "urgent" ? "rounded-es-md border border-rose-200 bg-rose-50 font-medium text-rose-800"
                        : tone === "error" ? "rounded-es-md bg-surface text-muted"
                            : "rounded-es-md bg-surface text-ink")}>
                {children}
            </p>
        </div>
    );
}

function BookingCard({ b }: { b: Booking }) {
    const t = useTranslations("Assistant");
    const locale = useLocale();
    return (
        <div className="rounded-2xl border border-pine-200 bg-pine-50 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-pine-800"><CalendarCheck className="size-4" />{t("booked")}</p>
            <p className="mt-2 font-semibold">{locale === "ar" ? b.clinicNameAr : b.clinicName}</p>
            <p className="text-sm text-ink-2">{formatDate(b.date, locale, { weekday: "long", day: "numeric", month: "long" })} · {formatTime(b.time, locale)}</p>
            <p className="mt-2 text-sm">{t("code")} <span className="font-mono font-semibold tracking-wider" dir="ltr">{b.code}</span></p>
            <Link href={`/clinics/${b.clinicId}`} className="mt-2 inline-block text-sm font-semibold text-pine-700 underline underline-offset-2">{t("viewClinic")}</Link>
        </div>
    );
}

function ContactCard({ c }: { c: Contact }) {
    const t = useTranslations("Assistant");
    const locale = useLocale();
    return (
        <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-sm font-semibold">{locale === "ar" ? c.clinicNameAr : c.clinicName}</p>
            <div className="mt-3 flex gap-2">
                <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white"><Phone className="size-3.5" />{t("call")}</a>
                <a href={c.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-semibold"><MessageCircle className="size-3.5" />WhatsApp</a>
            </div>
        </div>
    );
}
