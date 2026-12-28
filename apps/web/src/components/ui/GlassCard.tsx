import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  glow?: "none" | "violet" | "cyan";
  interactive?: boolean;
}

const glowClasses: Record<NonNullable<GlassCardProps["glow"]>, string> = {
  none: "",
  violet: "shadow-glow-violet border-violet-500/25",
  cyan: "shadow-glow-cyan border-cyan-400/25",
};

/** Blurred translucent glass panel with subtle specular rim lighting. */
export function GlassCard({
  children,
  className,
  glow = "none",
  interactive = false,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/10 bg-[#101122]/68 shadow-glass backdrop-blur-xl",
        interactive &&
          "transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-[#15172e]/80",
        glowClasses[glow],
        className,
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
      />
      {children}
    </div>
  );
}
