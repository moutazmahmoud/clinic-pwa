import type { Clinic, Localized } from "@/types";

export const pick = (l: Localized, locale: string) => (locale === "ar" ? l.ar : l.en);

/** Read a bilingual column pair, falling back to whichever language exists. */
function both(en: string | null | undefined, ar: string | null | undefined, locale: string) {
    return (locale === "ar" ? ar || en : en || ar) ?? "";
}

export const clinicName = (c: Clinic, l: string) => both(c.name, c.name_ar, l);
export const doctorName = (c: Clinic, l: string) => both(c.doctor_name, c.doctor_name_ar, l);
export const clinicBio = (c: Clinic, l: string) => both(c.bio, c.bio_ar, l);
export const clinicAddress = (c: Clinic, l: string) => both(c.address, c.address_ar, l);
