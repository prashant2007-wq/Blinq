"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Menu, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { GlowButton } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const navLinks = [
  { href: "#features", label: "Messaging" },
  { href: "#calls", label: "Calls & Filters" },
  { href: "#security", label: "Privacy" },
];

/** Floating dark-glass top navigation bar with responsive mobile drawer. */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-6">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between rounded-2xl border border-white/10 bg-[#0c0d1a]/75 px-4 shadow-glass backdrop-blur-xl sm:px-6"
      >
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-[#8B5CF6]/30 to-[#22D3EE]/30 shadow-glow-violet">
            <Sparkles className="h-4 w-4 text-cyan-300 transition-transform duration-300 group-hover:scale-110" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">Blinq</span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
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
              Get Started
            </GlowButton>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            className="mx-auto mt-2 max-w-6xl rounded-2xl border border-white/10 bg-[#0c0d1a]/95 p-4 shadow-glass backdrop-blur-2xl md:hidden"
          >
            <div className="flex flex-col gap-2">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <GlowButton variant="secondary" size="sm" className="w-full">
                    Sign in
                  </GlowButton>
                </Link>
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <GlowButton variant="primary" size="sm" className="w-full">
                    Get Started
                  </GlowButton>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
