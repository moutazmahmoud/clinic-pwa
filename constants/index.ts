import type { Localized } from "@/types";
import {
    Baby, Bone, Brain, Ear, Eye, HeartPulse, type LucideIcon, Smile, Sparkles, Stethoscope,
} from "lucide-react";

export interface Option {
    key: string;
    label: Localized;
}

export const AREAS: Option[] = [
    { key: "maadi", label: { en: "Maadi", ar: "المعادي" } },
    { key: "zamalek", label: { en: "Zamalek", ar: "الزمالك" } },
    { key: "heliopolis", label: { en: "Heliopolis", ar: "مصر الجديدة" } },
    { key: "nasr-city", label: { en: "Nasr City", ar: "مدينة نصر" } },
    { key: "new-cairo", label: { en: "New Cairo", ar: "القاهرة الجديدة" } },
    { key: "dokki", label: { en: "Dokki", ar: "الدقي" } },
    { key: "sheikh-zayed", label: { en: "Sheikh Zayed", ar: "الشيخ زايد" } },
];

export interface Specialty extends Option {
    icon: LucideIcon;
}

export const SPECIALTIES: Specialty[] = [
    { key: "general", label: { en: "General Practice", ar: "باطنة" }, icon: Stethoscope },
    { key: "dentistry", label: { en: "Dentistry", ar: "أسنان" }, icon: Smile },
    { key: "dermatology", label: { en: "Dermatology", ar: "جلدية" }, icon: Sparkles },
    { key: "pediatrics", label: { en: "Pediatrics", ar: "أطفال" }, icon: Baby },
    { key: "cardiology", label: { en: "Cardiology", ar: "قلب" }, icon: HeartPulse },
    { key: "orthopedics", label: { en: "Orthopedics", ar: "عظام" }, icon: Bone },
    { key: "ophthalmology", label: { en: "Ophthalmology", ar: "رمد" }, icon: Eye },
    { key: "ent", label: { en: "ENT", ar: "أنف وأذن" }, icon: Ear },
    { key: "neurology", label: { en: "Neurology", ar: "مخ وأعصاب" }, icon: Brain },
];

/** Older rows stored English labels ("Dentist") instead of keys. */
const LEGACY_SPECIALTY: Record<string, string> = {
    "General Practitioner": "general",
    Dentist: "dentistry",
    Dermatologist: "dermatology",
    Pediatrician: "pediatrics",
    Cardiologist: "cardiology",
    Orthopedist: "orthopedics",
};

export function findSpecialty(key: string): Specialty {
    const k = LEGACY_SPECIALTY[key] ?? key;
    return SPECIALTIES.find((s) => s.key === k) ?? { key, label: { en: key, ar: key }, icon: Stethoscope };
}

export function findArea(key: string): Option {
    return AREAS.find((a) => a.key === key) ?? { key, label: { en: key, ar: key } };
}
