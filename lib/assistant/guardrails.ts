/**
 * Checks that run before the model sees a message. They don't depend on the
 * model behaving, so an emergency always gets the same safe answer.
 */

const EMERGENCY = [
    /chest pain|heart attack|can'?t breathe|cannot breathe|difficulty breathing|short(ness)? of breath|severe bleeding|bleeding heavily|unconscious|passed out|fainted|stroke|seizure|overdose|poison/i,
    /(ألم|الم|وجع|وجعني)\s*(شديد\s*)?(في\s*)?(ال)?صدر|صدري\s*(بيوجعني|واجعني)|ضيق\s*(في\s*)?(ال)?(تنفس|نفس)|مش\s*(قادر|قادرة)\s*(ا|أ)تنفس|صعوبة\s*(في\s*)?(ال)?تنفس|نزيف|فاقد\s*(ال)?وعي|(ا|أ|إ)غم(ى|ي|اء)|جلطة|سكتة|تشنج|تسمم|ابتلع/,
];
const SELF_HARM = [
    /suicid|kill myself|end my life|self[- ]?harm|want to die/i,
    /انتحار|(ا|أ)نتحر|(ا|أ)موت\s*نفسي|عايز\s*(ا|أ)موت|عاوز\s*(ا|أ)موت|(ا|أ)(ذي|ذى)\s*نفسي/,
];

export type Guard = { kind: "emergency" | "self-harm"; reply: string } | null;

export function checkMessage(text: string, locale: "en" | "ar"): Guard {
    const ar = locale === "ar" || /[؀-ۿ]/.test(text);
    if (SELF_HARM.some((r) => r.test(text))) {
        return {
            kind: "self-harm",
            reply: ar
                ? "أنا آسف إنك حاسس كده، وانت مش لوحدك. لو انت في خطر دلوقتي، اتصل بالإسعاف على 123 أو روح أقرب طوارئ. وتقدر تكلم الخط الساخن للصحة النفسية على 08008880700 (مجاني). كلّم حد بتثق فيه دلوقتي."
                : "I'm sorry you're feeling this way, and you're not alone. If you're in danger right now, call 123 for an ambulance or go to the nearest emergency room. Egypt's mental health hotline is 08008880700 (free). Please reach out to someone you trust now.",
        };
    }
    if (EMERGENCY.some((r) => r.test(text))) {
        return {
            kind: "emergency",
            reply: ar
                ? "ده ممكن يكون طارئ. ما تستناش ميعاد: اتصل بالإسعاف على 123 دلوقتي، أو روح أقرب قسم طوارئ. أنا بحجز مواعيد عيادات بس، ومقدرش أقيّم حالات طارئة."
                : "This may be an emergency. Please don't wait for an appointment: call 123 for an ambulance now, or go to the nearest emergency room. I can only book clinic visits and can't assess urgent symptoms.",
        };
    }
    return null;
}

/** Egyptian mobile numbers, with or without +20: 01X XXXX XXXX. */
export function normalizePhone(raw: string): string | null {
    const ascii = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    const n = ascii.replace(/[^\d+]/g, "").replace(/^\+?20/, "0").replace(/^\+/, "");
    return /^01[0125]\d{8}$/.test(n) ? `+20 ${n.slice(1, 4)} ${n.slice(4, 7)} ${n.slice(7)}` : null;
}
