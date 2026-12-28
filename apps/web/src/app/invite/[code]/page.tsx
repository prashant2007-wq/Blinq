"use client";

import type { ContactInvitePreviewResponse } from "@blinq/shared";
import { ArrowLeft, MessageSquare, UserPlus } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, BlinqLogo, GlassCard, GlowButton, ThemeToggle } from "@/components/ui";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";

export default function InviteAcceptPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const code = params.code ?? "";
  const [preview, setPreview] = useState<ContactInvitePreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    void apiClient
      .getContactInvite(code)
      .then((res) => {
        setPreview(res);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Invite link is invalid or expired");
      })
      .finally(() => setLoading(false));
  }, [code]);

  async function handleAccept() {
    if (!code) return;
    setAccepting(true);
    setError(null);
    try {
      const res = await apiClient.acceptContactInvite(code);
      router.replace(`/chats/${res.conversationId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not accept invite");
      setAccepting(false);
    }
  }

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

          {loading ? (
            <div className="mt-6 space-y-3">
              <div className="h-14 animate-pulse rounded-2xl bg-slate-900/10 dark:bg-white/10" />
              <div className="h-10 animate-pulse rounded-xl bg-slate-900/10 dark:bg-white/10" />
            </div>
          ) : error && !preview ? (
            <div className="mt-6 space-y-4">
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-600 dark:text-rose-200">
                {error}
              </p>
              <GlowButton variant="secondary" size="md" onClick={() => router.push("/contacts")}>
                Go to Contacts
              </GlowButton>
            </div>
          ) : preview ? (
            <div className="mt-6 space-y-5">
              <div className="flex items-center gap-3.5 rounded-2xl border border-slate-900/10 bg-slate-900/[0.03] p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <Avatar src={preview.inviter.avatar} name={preview.inviter.name} size="lg" online />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-950 dark:text-white">
                    {preview.inviter.name}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
                    @{preview.inviter.username} invited you to chat &amp; call on Blinq
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-200"
                >
                  {error}
                </div>
              )}

              {authLoading ? (
                <div className="h-11 animate-pulse rounded-xl bg-slate-900/10 dark:bg-white/10" />
              ) : !user ? (
                <GlowButton
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() =>
                    router.push(`/login?next=${encodeURIComponent(`/invite/${code}`)}`)
                  }
                >
                  <UserPlus className="h-4 w-4" />
                  Sign in with Google or Phone to connect
                </GlowButton>
              ) : user.id === preview.inviter.id ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    This is your own invite link. Share it with a friend so they can connect with
                    you.
                  </p>
                  <GlowButton
                    variant="secondary"
                    size="md"
                    className="w-full"
                    onClick={() => router.push("/contacts")}
                  >
                    Return to Contacts
                  </GlowButton>
                </div>
              ) : (
                <GlowButton
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={accepting}
                  onClick={() => void handleAccept()}
                >
                  <MessageSquare className="h-4 w-4" />
                  Accept &amp; open chat
                </GlowButton>
              )}
            </div>
          ) : null}
        </GlassCard>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-zinc-500">
        Contacts-only calling • 24-hour invite link
      </p>
    </main>
  );
}
