"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { GlowButton } from "@/components/ui";

const navLinks = [
  { href: "#messaging", label: "Messaging" },
  { href: "#calls", label: "Calls" },
  { href: "#filters", label: "Filters" },
];

/** Minimal translucent top navigation bar with responsive mobile drawer. */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] bg-[#07070F]/80 backdrop-blur-md">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#8B5CF6] text-xs font-bold text-white">
            B
          </span>
          <span className="text-base font-semibold tracking-tight text-white">Blinq</span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-zinc-400 transition-colors hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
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

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-200 md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </nav>

      {mobileOpen && (
        <div className="border-t border-white/[0.06] bg-[#07070F] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-white/[0.05] hover:text-white"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-3">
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
