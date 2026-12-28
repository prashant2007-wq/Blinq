"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/providers/ThemeProvider";
import { cn } from "@/lib/cn";

/** Segmented Dark / Light theme switch with accessible labels. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "inline-flex items-center rounded-xl border border-slate-900/10 bg-slate-900/[0.04] p-0.5 dark:border-white/[0.09] dark:bg-white/[0.04]",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-label="Switch to light mode"
        aria-pressed={theme === "light"}
        className={cn(
          "inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
          theme === "light"
            ? "bg-[#8B5CF6] text-white shadow-sm"
            : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white",
        )}
      >
        <Sun className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-label="Switch to dark mode"
        aria-pressed={theme === "dark"}
        className={cn(
          "inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
          theme === "dark"
            ? "bg-[#8B5CF6] text-white shadow-sm"
            : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white",
        )}
      >
        <Moon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
