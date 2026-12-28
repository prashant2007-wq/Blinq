"use client";

import { ArrowLeft, KeyRound, MessageSquare, PhoneCall, Smartphone } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { QrLoginCard } from "@/components/auth/QrLoginCard";
import { BlinqLogo, ThemeToggle } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";

const steps = [
  {
    icon: Smartphone,
    title: "Open Blinq on your phone",
    detail: "Make sure you are signed in to your Google or phone account on mobile.",
  },
  {
    icon: MessageSquare,
    title: "Scan this QR code",
    detail: "Use your phone camera or open Settings -> Link Web Device to scan the code.",
  },
  {
    icon: PhoneCall,
    title: "Chat & call on desktop",
    detail: "Approve once to sync conversations, contacts, and HD video calls directly in web.",
  },
];

export default function QrLoginPage() {
  const router = useRouter();
  const { user, needsOnboarding, loading } = useAuth();

  useEffect(() => {
    if (loading || !user) return;
    router.replace(needsOnboarding ? "/onboarding" : "/chats");
  }, [loading, user, needsOnboarding, router]);

  return (
    <main className="flex min-h-screen flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blinq
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-xs font-medium text-slate-600 transition-colors hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
          >
            Sign in with Google or Phone
          </Link>
          <ThemeToggle />
        </div>
      </div>

      <section className="mx-auto my-12 grid w-full max-w-5xl items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-6">
          <BlinqLogo size="md" />

          <div className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-4xl dark:text-white">
              Log in, chat, and call directly on web.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-slate-600 sm:text-base dark:text-zinc-400">
              Skip typing passwords on a shared or desktop screen. Scan once from your signed-in
              phone to start messaging and calling on Blinq Web.
            </p>
          </div>

          <ol className="space-y-3.5 pt-2">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-900/8 bg-white/60 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#8B5CF6]/12 text-xs font-semibold text-[#8B5CF6]">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
                      <Icon className="h-3.5 w-3.5 text-[#8B5CF6]" />
                      {step.title}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                      {step.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="pt-1">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#8B5CF6] transition-colors hover:text-[#7C3AED]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Prefer Google or SMS sign-in instead?
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <QrLoginCard />
        </div>
      </section>

      <p className="text-center text-xs text-slate-500 dark:text-zinc-500">
        Encrypted QR session • 2-minute expiration • Contacts-only calling
      </p>
    </main>
  );
}
