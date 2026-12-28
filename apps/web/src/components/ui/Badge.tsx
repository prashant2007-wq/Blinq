import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  tone?: "neutral" | "violet" | "cyan" | "emerald" | "rose";
}

const toneClasses: Record<NonNullable<BadgeProps["tone"]>, string> = {
  neutral: "border-white/15 bg-white/5 text-slate-300",
  violet: "border-violet-400/30 bg-violet-500/15 text-violet-200",
  cyan: "border-cyan-400/30 bg-cyan-400/15 text-cyan-200",
  emerald: "border-emerald-400/30 bg-emerald-400/15 text-emerald-200",
  rose: "border-rose-400/30 bg-rose-500/15 text-rose-200",
};

/** Translucent pill badge for status indicators and metadata labels. */
export function Badge({ children, className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-md",
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
