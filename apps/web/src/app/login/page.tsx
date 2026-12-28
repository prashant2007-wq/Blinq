"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { PhoneOtpForm } from "@/components/auth/PhoneOtpForm";
import { GlassCard, ThemeToggle } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { user, needsOnboarding, loading, firebaseReady, error: sessionError } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !user) return;
    router.replace(needsOnboarding ? "/onboarding" : "/chats");
  }, [loading, user, needsOnboarding, router]);

  const activeError = formError || sessionError;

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
        <ThemeToggle />
      </div>

      <div className="mx-auto my-12 w-full max-w-md">
        <GlassCard className="p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#8B5CF6] text-xs font-bold text-white">
              B
            </span>
            <span className="text-base font-semibold tracking-tight text-slate-950 dark:text-white">
              Blinq
            </span>
          </div>

          <h1 className="mt-6 text-2xl font-semibold tracking-[-0.025em] text-slate-950 dark:text-white">
            Sign in to your account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
            Continue with Google or verify your phone number.
          </p>

          {!firebaseReady && (
            <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
              Firebase client keys are not configured yet. Add{" "}
              <code className="font-mono">NEXT_PUBLIC_FIREBASE_*</code> in{" "}
              <code className="font-mono">apps/web/.env.local</code> to enable live sign-in.
            </div>
          )}

          {activeError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-200"
            >
              {activeError}
            </div>
          )}

          <div className="mt-6 space-y-5">
            <GoogleSignInButton onError={(msg) => setFormError(msg || null)} />

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-900/10 dark:border-white/[0.08]" />
              <span className="mx-3 text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                or phone number
              </span>
              <div className="flex-grow border-t border-slate-900/10 dark:border-white/[0.08]" />
            </div>

            <PhoneOtpForm onError={(msg) => setFormError(msg || null)} />
          </div>
        </GlassCard>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-zinc-500">
        English only • Contacts-only calling
      </p>
    </main>
  );
}
