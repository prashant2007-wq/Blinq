"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { GlowButton } from "@/components/ui";
import { gsap, useGSAP } from "@/lib/gsap";
import { HeroPreview } from "./HeroPreview";

/** Minimal dual-theme hero with Geist two-line masked reveal, magnetic CTA, and 3D preview. */
export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const primaryCtaRef = useRef<HTMLAnchorElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

        tl.from("[data-hero-line]", {
          yPercent: 112,
          opacity: 0,
          duration: 0.82,
          stagger: 0.09,
          clearProps: "transform",
        })
          .from(
            "[data-hero-sub]",
            {
              y: 16,
              opacity: 0,
              duration: 0.65,
              ease: "power3.out",
              clearProps: "transform",
            },
            "-=0.48",
          )
          .from(
            "[data-hero-cta]",
            {
              y: 14,
              opacity: 0,
              duration: 0.55,
              stagger: 0.07,
              ease: "power3.out",
              clearProps: "transform",
            },
            "-=0.45",
          )
          .from(
            "[data-hero-preview]",
            {
              y: 28,
              scale: 0.985,
              opacity: 0,
              duration: 0.85,
              ease: "power3.out",
              clearProps: "transform",
            },
            "-=0.48",
          );

        if (copyRef.current && sectionRef.current) {
          gsap.to(copyRef.current, {
            y: -22,
            opacity: 0.82,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          });
        }
      });

      mm.add("(prefers-reduced-motion: no-preference) and (pointer: fine)", () => {
        const cta = primaryCtaRef.current;
        if (!cta) return;
        const xTo = gsap.quickTo(cta, "x", { duration: 0.35, ease: "power3.out" });
        const yTo = gsap.quickTo(cta, "y", { duration: 0.35, ease: "power3.out" });

        const onMove = (e: MouseEvent) => {
          const rect = cta.getBoundingClientRect();
          const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
          const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
          xTo(dx);
          yTo(dy);
        };
        const onLeave = () => {
          xTo(0);
          yTo(0);
        };

        cta.addEventListener("mousemove", onMove);
        cta.addEventListener("mouseleave", onLeave);
        return () => {
          cta.removeEventListener("mousemove", onMove);
          cta.removeEventListener("mouseleave", onLeave);
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="mx-auto max-w-6xl px-4 pb-24 pt-32 sm:px-6 sm:pt-40"
    >
      <div ref={copyRef} className="max-w-2xl">
        <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-slate-950 dark:text-white sm:text-5xl lg:text-[3.5rem]">
          <span className="block overflow-hidden">
            <span data-hero-line className="block">
              Calls and messaging,
            </span>
          </span>
          <span className="block overflow-hidden">
            <span data-hero-line className="block">
              kept simple and direct.
            </span>
          </span>
        </h1>

        <p
          data-hero-sub
          className="mt-6 max-w-lg text-base leading-relaxed text-slate-600 dark:text-zinc-400 sm:text-lg"
        >
          1:1 and group chats, voice notes, and voice or video calls with the contacts you choose.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link ref={primaryCtaRef} href="/login" data-hero-cta className="inline-block">
            <GlowButton size="lg" variant="primary">
              Start messaging
              <ArrowRight className="h-4 w-4" />
            </GlowButton>
          </Link>
          <Link href="/login" data-hero-cta className="inline-block">
            <GlowButton size="lg" variant="secondary">
              Sign in
            </GlowButton>
          </Link>
        </div>
      </div>

      <div data-hero-preview className="mt-14 sm:mt-16">
        <HeroPreview />
      </div>
    </section>
  );
}
