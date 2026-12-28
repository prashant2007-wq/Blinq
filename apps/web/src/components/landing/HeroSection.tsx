import Link from "next/link";
import { GlowButton } from "@/components/ui";

/** Clean minimal hero section with Geist two-line headline on near-black background. */
export function HeroSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-36 sm:px-6 lg:pt-44">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-5xl lg:text-[3.5rem]">
          Calls and chat,
          <br />
          built without the noise.
        </h1>
        <p className="mt-5 max-w-lg text-base leading-relaxed text-zinc-400">
          Direct messages, group rooms, and voice or video calls for the people you choose to stay
          in touch with.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/login">
            <GlowButton size="lg" variant="primary">
              Start messaging
            </GlowButton>
          </Link>
          <Link href="/login">
            <GlowButton size="lg" variant="secondary">
              Sign in
            </GlowButton>
          </Link>
        </div>
      </div>
    </section>
  );
}
