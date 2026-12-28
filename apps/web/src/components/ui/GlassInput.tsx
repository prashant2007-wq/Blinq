import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
}

/** Frosted dark input field with optional leading icon, label, and error message. */
export function GlassInput({ label, error, icon, className, id, ...props }: GlassInputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium tracking-wide text-slate-300">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 text-slate-400" aria-hidden="true">
            {icon}
          </span>
        )}
        <input
          id={inputId}
          className={cn(
            "h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-slate-500",
            "backdrop-blur-md transition-colors duration-200",
            "focus:border-cyan-400/60 focus:bg-white/[0.07] focus:outline-none focus:ring-2 focus:ring-cyan-400/20",
            icon && "pl-10",
            error && "border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20",
            className,
          )}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
