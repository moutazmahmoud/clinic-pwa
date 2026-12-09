import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { forwardRef, type ComponentProps, type ReactNode } from "react";

export const fieldClass =
    "w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink placeholder:text-muted/70 " +
    "transition-[border-color,box-shadow] outline-none hover:border-line-strong " +
    "focus:border-pine-500 focus:ring-4 focus:ring-pine-500/12 aria-[invalid=true]:border-rose-700";

interface FieldProps {
    label: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
    children: ReactNode;
    className?: string;
    htmlFor?: string;
}

export function Field({ label, hint, error, children, className, htmlFor }: FieldProps) {
    return (
        <div className={cn("space-y-1.5", className)}>
            <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink-2">{label}</label>
            {children}
            {error ? <p className="text-sm text-rose-700">{error}</p> : hint ? <p className="text-xs text-muted">{hint}</p> : null}
        </div>
    );
}

export const Input = forwardRef<HTMLInputElement, ComponentProps<"input">>(function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(fieldClass, "h-12", className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, ComponentProps<"textarea">>(function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(fieldClass, "min-h-28 py-3 leading-relaxed", className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, ComponentProps<"select">>(function Select({ className, children, ...props }, ref) {
    return (
        <div className="relative">
            <select ref={ref} className={cn(fieldClass, "h-12 appearance-none pe-10", className)} {...props}>
                {children}
            </select>
            <ChevronDown className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
        </div>
    );
});
