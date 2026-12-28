import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface GlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

const variantClasses: Record<NonNullable<GlowButtonProps["variant"]>, string> = {
  primary: "bg-[#8B5CF6] text-white font-medium hover:bg-[#7C3AED]",
  secondary:
    "border border-slate-900/12 bg-white text-slate-900 hover:bg-slate-50 dark:border-white/[0.12] dark:bg-white/[0.03] dark:text-white dark:hover:border-white/25 dark:hover:bg-white/[0.07]",
  ghost:
    "text-slate-600 hover:bg-slate-900/5 hover:text-slate-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white",
  danger:
    "border border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-200",
};

const sizeClasses: Record<NonNullable<GlowButtonProps["size"]>, string> = {
  sm: "h-9 px-3.5 text-xs rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-11 px-5 text-sm rounded-xl gap-2",
};

/** Dual-theme action button using transform/opacity transitions and a single violet accent. */
export function GlowButton({
  children,
  className,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  type = "button",
  ...props
}: GlowButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap font-medium transition-[background-color,border-color,transform,opacity] duration-150 active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#07070F]",
        "disabled:pointer-events-none disabled:opacity-50",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
