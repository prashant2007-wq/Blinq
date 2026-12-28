import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
}

/** Dark minimal input field with thin border, optional icon, and error message. */
export function GlassInput({ label, error, icon, className, id, ...props }: GlassInputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-zinc-300">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 text-zinc-400" aria-hidden="true">
            {icon}
          </span>
        )}
        <input
          id={inputId}
          className={cn(
            "h-10 w-full rounded-xl border border-white/10 bg-[#0B0B14] px-3.5 text-sm text-white placeholder:text-zinc-500",
            "transition-colors duration-150",
            "focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/20",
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
