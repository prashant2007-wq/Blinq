"use client";

import { ArrowLeft, QrCode } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { PhoneOtpForm } from "@/components/auth/PhoneOtpForm";
import { BlinqLogo, GlassCard, ThemeToggle } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { user, needsOnboarding, loading, firebaseReady, error: sessionError } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !user) return;
    if (needsOnboarding) {
      router.replace("/onboarding");
      return;
    }
    const nextParam =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("next")
        : null;
    const safeNext =
      nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/chats";
    router.replace(safeNext);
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
          <BlinqLogo size="md" />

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

            <Link
              href="/qr"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-900/12 bg-slate-900/[0.03] px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#8B5CF6]/40 hover:text-slate-950 dark:border-white/[0.1] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:text-white"
            >
              <QrCode className="h-4 w-4 text-[#8B5CF6]" />
              Link browser by scanning QR code
            </Link>
          </div>
        </GlassCard>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-zinc-500">
        English only • Contacts-only calling
      </p>
    </main>
  );
}
