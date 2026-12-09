"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { SessionUser } from "@/types";
import { api } from "./data";

interface SessionState {
    user: SessionUser | null;
    ready: boolean;
}

const SessionContext = createContext<SessionState>({ user: null, ready: false });

export function SessionProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<SessionState>({ user: null, ready: false });

    useEffect(() => {
        let alive = true;
        api.getSession().then((user) => alive && setState({ user, ready: true }));
        const off = api.onSessionChange((user) => setState({ user, ready: true }));
        return () => { alive = false; off(); };
    }, []);

    return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);

export function dashboardPath(role: SessionUser["role"]) {
    return role === "admin" ? "/admin/dashboard" : role === "clinic" ? "/clinic/dashboard" : "/patient/dashboard";
}
