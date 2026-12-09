import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "coral";
type Size = "sm" | "md" | "lg";

const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap select-none " +
    "transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] " +
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.1em] [&_svg]:shrink-0";

const variants: Record<Variant, string> = {
    primary: "bg-pine-600 text-white shadow-[0_8px_20px_-10px_rgb(15_110_95/0.8)] hover:bg-pine-700",
    coral: "bg-coral-500 text-white shadow-[0_8px_20px_-10px_rgb(239_106_76/0.9)] hover:bg-coral-600",
    secondary: "bg-ink text-white hover:bg-pine-900",
    outline: "border border-line-strong bg-surface text-ink hover:border-ink/30 hover:bg-paper",
    ghost: "text-ink-2 hover:bg-ink/5 hover:text-ink",
    danger: "bg-rose-50 text-rose-700 hover:bg-rose-700 hover:text-white",
};

const sizes: Record<Size, string> = {
    sm: "h-9 px-4 text-sm",
    md: "h-11 px-5 text-[15px]",
    lg: "h-14 px-7 text-base",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
    return cn(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ComponentProps<"button"> {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
}

export function Button({ variant, size, loading, className, children, disabled, ...props }: ButtonProps) {
    return (
        <button className={buttonClass(variant, size, className)} disabled={disabled || loading} {...props}>
            {loading && <Loader2 className="animate-spin" />}
            {children}
        </button>
    );
}

interface ButtonLinkProps extends Omit<ComponentProps<typeof Link>, "className"> {
    variant?: Variant;
    size?: Size;
    className?: string;
    children: ReactNode;
}

export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
    return <Link className={buttonClass(variant, size, className)} {...props} />;
}
