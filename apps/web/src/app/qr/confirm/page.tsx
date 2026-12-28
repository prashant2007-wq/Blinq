"use client";

import { ArrowLeft, CheckCircle2, Laptop, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Avatar, BlinqLogo, GlassCard, GlowButton, ThemeToggle } from "@/components/ui";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";

function QrConfirmContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();

  const sessionId = searchParams.get("session") ?? "";
  const secret = searchParams.get("secret") ?? "";

  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasValidParams = Boolean(sessionId && secret);
  const loginReturnUrl = hasValidParams
    ? `/login?next=${encodeURIComponent(`/qr/confirm?session=${sessionId}&secret=${secret}`)}`
    : "/login";

  async function handleApprove() {
    if (!hasValidParams) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.confirmQrSession(sessionId, secret);
      setConfirmed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve QR pairing.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <GlassCard className="p-6 sm:p-8">
      <BlinqLogo size="md" />

      {!hasValidParams ? (
        <div className="mt-6 space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" />
            <span>
              This QR pairing link is incomplete or invalid. Open <strong>/qr</strong> on your
              desktop browser and scan the code again.
            </span>
          </div>
          <GlowButton variant="primary" size="md" onClick={() => router.push("/qr")}>
            Open QR code page
          </GlowButton>
        </div>
      ) : loading ? (
        <div className="mt-6 space-y-3">
          <div className="h-6 w-2/3 animate-pulse rounded-lg bg-slate-900/10 dark:bg-white/10" />
          <div className="h-16 w-full animate-pulse rounded-xl bg-slate-900/10 dark:bg-white/10" />
        </div>
      ) : !user ? (
        <div className="mt-6 space-y-4">
          <h1 className="text-xl font-semibold text-slate-950 dark:text-white">
            Sign in first to link your browser
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400">
            Sign in to Blinq on this phone, then confirm linking so your desktop browser can access
            chats and calls.
          </p>
          <GlowButton
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => router.push(loginReturnUrl)}
          >
            Sign in to continue
          </GlowButton>
        </div>
      ) : confirmed ? (
        <div className="mt-6 space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" />
            <div>
              <p className="text-sm font-semibold text-slate-950 dark:text-white">
                Desktop browser linked!
              </p>
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                Your desktop screen is now signing in as @{user.username}.
              </p>
            </div>
          </div>
          <GlowButton
            variant="secondary"
            size="md"
            className="w-full"
            onClick={() => router.push("/chats")}
          >
            Return to Chats
          </GlowButton>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">
              Approve web device login?
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
              A browser requested instant access to chat and call from your Blinq account.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-900/10 bg-slate-900/[0.03] p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <Avatar name={user.name} src={user.avatar} size="md" online />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                {user.name}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-zinc-400">@{user.username}</p>
            </div>
            <Laptop className="h-5 w-5 text-[#8B5CF6]" />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <GlowButton
              variant="primary"
              size="lg"
              className="flex-1"
              loading={submitting}
              onClick={() => void handleApprove()}
            >
              Approve login
            </GlowButton>
            <GlowButton
              variant="secondary"
              size="lg"
              onClick={() => router.push("/chats")}
              disabled={submitting}
            >
              Cancel
            </GlowButton>
          </div>
        </div>
      )}
    </GlassCard>
  );
}

export default function QrConfirmPage() {
  return (
    <main className="flex min-h-screen flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/qr"
          className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          QR login
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto my-12 w-full max-w-md">
        <Suspense
          fallback={
            <GlassCard className="p-8">
              <div className="h-40 animate-pulse rounded-2xl bg-slate-900/10 dark:bg-white/10" />
            </GlassCard>
          }
        >
          <QrConfirmContent />
        </Suspense>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-zinc-500">
        Only approve devices you control directly
      </p>
    </main>
  );
}
