"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { GlowButton, ThemeToggle } from "@/components/ui";

const navLinks = [
  { href: "#messaging", label: "Messaging" },
  { href: "#calls", label: "Calls & Filters" },
];

/** Dual-theme translucent top navigation bar with responsive mobile drawer. */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-900/[0.07] bg-[#F5F6FA]/85 backdrop-blur-md dark:border-white/[0.06] dark:bg-[#07070F]/80">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#8B5CF6] text-xs font-bold text-white">
            B
          </span>
          <span className="text-base font-semibold tracking-tight text-slate-950 dark:text-white">
            Blinq
          </span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-slate-600 transition-colors hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          <Link href="/login">
            <GlowButton variant="ghost" size="sm">
              Sign in
            </GlowButton>
          </Link>
          <Link href="/login">
            <GlowButton variant="primary" size="sm">
              Get started
            </GlowButton>
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/10 text-slate-800 dark:border-white/10 dark:text-zinc-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="border-t border-slate-900/[0.07] bg-white px-4 py-4 dark:border-white/[0.06] dark:bg-[#07070F] md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-900/5 hover:text-slate-950 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-white"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-900/10 pt-3 dark:border-white/[0.08]">
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                <GlowButton variant="secondary" size="sm" className="w-full">
                  Sign in
                </GlowButton>
              </Link>
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                <GlowButton variant="primary" size="sm" className="w-full">
                  Get started
                </GlowButton>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
