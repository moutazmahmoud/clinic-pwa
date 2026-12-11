/**
 * The demo accounts. On the live site they sign in from the "Try it as" buttons,
 * so this password is public on purpose: the accounts only hold invented data,
 * and the database resets them every night (supabase/migrations/*_demo_reset.sql).
 * Never reuse it for a real account.
 */
export const DEMO_USERS = {
    patient: { email: "salma@demo.mawid.app", name: "Salma Adel" },
    clinic: { email: "clinic@demo.mawid.app", name: "Nile Smile Dental" },
    assistant: { email: "assistant@demo.mawid.app", name: "Hoda Samir" },
    admin: { email: "admin@demo.mawid.app", name: "Mawid Admin" },
} as const;

/** A one-click demo login: a role, plus the clinic assistant. */
export type DemoAccount = keyof typeof DEMO_USERS;

export const DEMO_PASSWORD = "mawid-demo-2026";
