import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function Skeleton({ className }: { className?: string }) {
    return <div className={cn("animate-pulse rounded-xl bg-ink/[0.06]", className)} />;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
    return <div className={cn("rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)]", className)}>{children}</div>;
}

export function EmptyState({ icon: Icon, title, body, action, className }: {
    icon: LucideIcon; title: ReactNode; body?: ReactNode; action?: ReactNode; className?: string;
}) {
    return (
        <div className={cn("paper-texture flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line-strong px-6 py-14 text-center", className)}>
            <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-surface text-pine-600 shadow-[var(--shadow-card)]">
                <Icon className="size-6" />
            </div>
            <h3 className="font-display text-xl font-semibold">{title}</h3>
            {body && <p className="mt-2 max-w-sm text-sm text-muted">{body}</p>}
            {action && <div className="mt-6">{action}</div>}
        </div>
    );
}
