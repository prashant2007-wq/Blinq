import { ArrowRight, KeyRound, LockKeyhole, ShieldCheck, Smartphone } from "lucide-react";
import Link from "next/link";
import { Badge, GlassCard, GlowButton } from "@/components/ui";

const pillars = [
  {
    icon: KeyRound,
    title: "Server-verified auth",
    detail:
      "Sign in with Google or phone OTP. Every HTTP request and Socket.IO handshake verifies your Firebase ID token server-side.",
  },
  {
    icon: LockKeyhole,
    title: "Strict membership checks",
    detail:
      "Every message, reaction, file attachment, and call token validates chat membership and contact acceptance before dispatch.",
  },
  {
    icon: Smartphone,
    title: "Shared API for web & mobile",
    detail:
      "Built on a shared TypeScript contract so Android & iOS apps join the same rooms with native FLAG_SECURE call protection.",
  },
];

/** Privacy & architecture overview section paired with a final launch CTA card. */
export function SecuritySection() {
  return (
    <section id="security" className="relative px-4 py-24 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-12">
        <div data-reveal className="max-w-2xl space-y-3">
          <Badge tone="violet">Privacy First</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Every layer engineered around trust.
          </h2>
          <p className="text-base text-slate-400 sm:text-lg">
            No bots, no AI assistants reading your threads, and no uninvited callers.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <GlassCard key={pillar.title} data-reveal interactive className="p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/15 text-violet-200">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold text-white">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{pillar.detail}</p>
              </GlassCard>
            );
          })}
        </div>

        <GlassCard data-reveal glow="violet" className="p-8 sm:p-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                <ShieldCheck className="h-4 w-4" />
                Ready when you are
              </div>
              <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Claim your username and start your first room.
              </h3>
              <p className="text-sm text-slate-300 sm:text-base">
                Free for English conversations worldwide with Google or phone number sign-in.
              </p>
            </div>
            <Link href="/login">
              <GlowButton size="lg" variant="primary">
                Create account
                <ArrowRight className="h-4 w-4" />
              </GlowButton>
            </Link>
          </div>
        </GlassCard>
      </div>
    </section>
  );
}
