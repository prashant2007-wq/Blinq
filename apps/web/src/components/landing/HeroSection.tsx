import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { GlowButton } from "@/components/ui";
import { HeroPreview } from "./HeroPreview";

/** Redesigned minimal hero with Geist two-line headline and cursor-tilting product preview. */
export function HeroSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-28 pt-32 sm:px-6 sm:pt-40">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-5xl lg:text-[3.5rem]">
          Calls and messaging,
          <br />
          kept simple and direct.
        </h1>

        <p className="mt-6 max-w-lg text-base leading-relaxed text-zinc-400 sm:text-lg">
          1:1 and group chats, voice notes, and voice or video calls with the contacts you choose.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/login">
            <GlowButton size="lg" variant="primary">
              Start messaging
              <ArrowRight className="h-4 w-4" />
            </GlowButton>
          </Link>
          <Link href="/login">
            <GlowButton size="lg" variant="secondary">
              Sign in
            </GlowButton>
          </Link>
        </div>
      </div>

      <div className="mt-16 sm:mt-20">
        <HeroPreview />
      </div>
    </section>
  );
}
