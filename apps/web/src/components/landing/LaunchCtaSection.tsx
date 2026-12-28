"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { GlowButton } from "@/components/ui";
import { gsap, useGSAP } from "@/lib/gsap";

/** Closing dual-theme CTA section with GSAP scroll settle. */
export function LaunchCtaSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-gsap-cta-card]", {
          y: 26,
          scale: 0.98,
          opacity: 0,
          duration: 0.75,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 86%",
            once: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="mx-auto max-w-6xl border-t border-slate-900/[0.07] px-4 py-20 dark:border-white/[0.06] sm:px-6 sm:py-24"
    >
      <div
        data-gsap-cta-card
        className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-slate-900/10 bg-white p-8 dark:border-white/[0.08] dark:bg-[#0D0D16] sm:flex-row sm:items-center sm:p-12"
      >
        <div className="max-w-lg space-y-2">
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-slate-950 dark:text-white sm:text-3xl">
            Ready to try Blinq?
          </h2>
          <p className="text-sm text-slate-600 dark:text-zinc-400 sm:text-base">
            Sign in with Google or your phone number and start a room in seconds.
          </p>
        </div>
        <Link href="/login">
          <GlowButton size="lg" variant="primary">
            Get started
            <ArrowRight className="h-4 w-4" />
          </GlowButton>
        </Link>
      </div>
    </section>
  );
}
