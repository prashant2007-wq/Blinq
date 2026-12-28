import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  blurred?: boolean;
  interactive?: boolean;
}

/** Dual-theme elevated card with thin hairline border and optional backdrop blur. */
export function GlassCard({
  children,
  className,
  blurred = false,
  interactive = false,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-slate-900/10 shadow-[0_12px_36px_rgba(15,23,42,0.06)] dark:border-white/[0.08] dark:shadow-[0_18px_48px_rgba(0,0,0,0.45)]",
        blurred
          ? "bg-white/85 backdrop-blur-md dark:bg-[#0D0D16]/85"
          : "bg-white dark:bg-[#0D0D16]",
        interactive &&
          "transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-slate-900/20 dark:hover:border-white/15",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
