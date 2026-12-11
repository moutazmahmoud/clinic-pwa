import { NextResponse } from "next/server";
import { askModel, ProviderError, type ChatMessage } from "@/lib/assistant/llm";
import { checkMessage } from "@/lib/assistant/guardrails";
import { cleanMemo } from "@/lib/assistant/tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Room for a short wait when the free tier is rate limited.
export const maxDuration = 60;

const PER_VISITOR = Number(process.env.AI_DAILY_LIMIT_PER_VISITOR ?? 30);
const PER_DAY = Number(process.env.AI_DAILY_LIMIT ?? 800);

// Best-effort limits kept in memory. Serverless instances don't share them, so
// the provider's free-tier limit is the hard cap; these stop casual abuse.
const usage = { day: "", total: 0, visitors: new Map<string, number>() };
function takeQuota(visitor: string) {
    const today = new Date().toISOString().slice(0, 10);
    if (usage.day !== today) { usage.day = today; usage.total = 0; usage.visitors.clear(); }
    const used = usage.visitors.get(visitor) ?? 0;
    if (used >= PER_VISITOR || usage.total >= PER_DAY) return false;
    usage.visitors.set(visitor, used + 1);
    usage.total += 1;
    return true;
}

function cleanHistory(input: unknown): ChatMessage[] | null {
    if (!Array.isArray(input) || input.length === 0) return null;
    const messages = input.slice(-14)
        .filter((m): m is ChatMessage => (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string")
        .map((m) => ({ role: m.role, content: m.content.slice(0, 500) }));
    return messages.at(-1)?.role === "user" ? messages : null;
}

export async function POST(req: Request) {
    const body = await req.json().catch(() => null);
    const locale: "en" | "ar" = body?.locale === "ar" ? "ar" : "en";
    const history = cleanHistory(body?.messages);
    if (!history) return NextResponse.json({ error: "bad-request" }, { status: 400 });

    // Safety first: urgent messages get a fixed answer, no model involved.
    const guard = checkMessage(history.at(-1)!.content, locale);
    if (guard) return NextResponse.json({ reply: guard.reply, guard: guard.kind });

    const visitor = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!takeQuota(visitor)) return NextResponse.json({ error: "limit" }, { status: 429 });

    try {
        const { text, trace, model } = await askModel(history, cleanMemo(body?.memo));
        console.info("[assistant] reply", { model, tools: trace.tools, booked: !!trace.booking });
        return NextResponse.json({ reply: text, booking: trace.booking ?? null, contact: trace.contact ?? null, memo: trace.memo });
    } catch (err) {
        const status = err instanceof ProviderError ? err.status : 500;
        console.error("[assistant] failed", status, (err as Error).message);
        return NextResponse.json({ error: status === 0 ? "offline" : "busy" }, { status: 503 });
    }
}
