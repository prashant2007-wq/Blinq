import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  blurred?: boolean;
  interactive?: boolean;
}

/** Crisp dark surface panel with thin 1px border and optional backdrop blur. */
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
        "relative overflow-hidden rounded-2xl border border-white/[0.08]",
        blurred ? "bg-[#0E0E18]/80 backdrop-blur-md" : "bg-[#0E0E18]",
        interactive &&
          "transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-white/15 hover:bg-[#131320]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
