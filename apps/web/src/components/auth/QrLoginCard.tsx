"use client";

import type { QrSessionCreateResponse } from "@blinq/shared";
import {
  Check,
  CheckCircle2,
  Copy,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useState } from "react";
import { GlassCard, GlowButton } from "@/components/ui";
import { ApiError, apiClient } from "@/lib/api";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";

function formatCountdown(secondsLeft: number): string {
  const clamped = Math.max(0, secondsLeft);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/** Displays a live scannable QR code that pairs this browser with a signed-in mobile session. */
export function QrLoginCard() {
  const router = useRouter();
  const { firebaseReady, refreshSession } = useAuth();

  const [session, setSession] = useState<QrSessionCreateResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(120);
  const [status, setStatus] = useState<"loading" | "pending" | "approved" | "expired" | "error">(
    "loading",
  );
  const [approvedName, setApprovedName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const pairOrigin = useMemo(() => {
    if (!session || typeof window === "undefined") return "";
    const configuredPublic = process.env.NEXT_PUBLIC_PUBLIC_URL?.trim();
    if (configuredPublic) return configuredPublic.replace(/\/$/, "");

    const { hostname, port, protocol, origin } = window.location;
    if ((hostname === "localhost" || hostname === "127.0.0.1") && session.lanHost) {
      return `${protocol}//${session.lanHost}${port ? `:${port}` : ""}`;
    }
    return origin;
  }, [session]);

  const pairUrl = useMemo(() => {
    if (!session || !pairOrigin) return "";
    const url = new URL("/qr/confirm", pairOrigin);
    url.searchParams.set("session", session.sessionId);
    url.searchParams.set("secret", session.secret);
    return url.toString();
  }, [session, pairOrigin]);

  const handleCopyPairUrl = async () => {
    if (!pairUrl || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(pairUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard write unavailable.
    }
  };

  const startNewSession = useCallback(async () => {
    setStatus("loading");
    setErrorMsg(null);
    setQrDataUrl(null);
    setApprovedName(null);

    try {
      const created = await apiClient.createQrSession();
      setSession(created);
      setSecondsLeft(created.ttlSeconds);
      setStatus("pending");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Could not generate a QR pairing session.");
    }
  }, []);

  useEffect(() => {
    void startNewSession();
  }, [startNewSession]);

  // Render QR matrix into a crisp crisp data URL once the pairing URL is ready.
  useEffect(() => {
    if (!pairUrl) return;
    let cancelled = false;

    void QRCode.toDataURL(pairUrl, {
      width: 440,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#09090B",
        light: "#FFFFFF",
      },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
          setErrorMsg("Failed to render QR code image.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pairUrl]);

  // Countdown timer synced to server expiration.
  useEffect(() => {
    if (status !== "pending" || !session) return;

    const updateTimer = () => {
      const remaining = Math.ceil((new Date(session.expiresAt).getTime() - Date.now()) / 1000);
      if (remaining <= 0) {
        setSecondsLeft(0);
        setStatus("expired");
        return;
      }
      setSecondsLeft(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [status, session]);

  // Poll the API for approval and exchange the one-time Firebase custom token.
  useEffect(() => {
    if (status !== "pending" || !session) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await apiClient.getQrSessionStatus(session.sessionId);
        if (cancelled) return;

        if (res.status === "expired") {
          setStatus("expired");
          return;
        }

        if (res.status === "approved" && res.customToken) {
          setStatus("approved");
          setApprovedName(res.confirmedBy?.name ?? "your phone");

          if (!firebaseReady || !isFirebaseConfigured()) {
            setStatus("error");
            setErrorMsg("Firebase client keys are missing in apps/web/.env.local.");
            return;
          }

          const { signInWithCustomToken } = await import("firebase/auth");
          await signInWithCustomToken(getFirebaseAuth(), res.customToken);
          await refreshSession();
          router.replace("/chats");
        }
      } catch (err) {
        if (cancelled) return;
        if (
          err instanceof ApiError &&
          err.status >= 400 &&
          err.status < 500 &&
          err.status !== 429
        ) {
          setStatus("error");
          setErrorMsg(err.message);
        }
      }
    };

    const interval = setInterval(() => {
      void poll();
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [status, session, firebaseReady, refreshSession, router]);

  return (
    <GlassCard className="p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 px-3 py-1 text-xs font-medium text-[#7C3AED] dark:text-[#C4B5FD]">
          <QrCode className="h-3.5 w-3.5" />
          Live Pairing Code
        </span>
        {status === "pending" && (
          <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
            Expires in {formatCountdown(secondsLeft)}
          </span>
        )}
      </div>

      <div className="mt-6 flex flex-col items-center">
        <div className="relative flex h-60 w-60 items-center justify-center rounded-2xl border border-slate-900/10 bg-white p-3 shadow-sm dark:border-white/15">
          {/* Subtle violet corner brackets */}
          <span className="pointer-events-none absolute -left-1.5 -top-1.5 h-4 w-4 rounded-tl-lg border-l-2 border-t-2 border-[#8B5CF6]" />
          <span className="pointer-events-none absolute -right-1.5 -top-1.5 h-4 w-4 rounded-tr-lg border-r-2 border-t-2 border-[#8B5CF6]" />
          <span className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-4 w-4 rounded-bl-lg border-b-2 border-l-2 border-[#8B5CF6]" />
          <span className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-4 w-4 rounded-br-lg border-b-2 border-r-2 border-[#8B5CF6]" />

          {status === "loading" && (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <RefreshCw className="h-6 w-6 animate-spin text-[#8B5CF6]" />
              <span className="text-xs font-medium">Generating QR code...</span>
            </div>
          )}

          {status === "pending" && qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="Scan with your signed-in phone to log in to Blinq Web"
              width={216}
              height={216}
              className="h-54 w-54 rounded-lg select-none"
            />
          )}

          {status === "approved" && (
            <div className="flex flex-col items-center gap-2 px-4 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              <p className="text-sm font-semibold text-slate-900">Approved by {approvedName}</p>
              <p className="text-xs text-slate-500">Opening your chats and calls...</p>
            </div>
          )}

          {(status === "expired" || status === "error") && (
            <div className="flex flex-col items-center gap-3 px-4 text-center">
              <p className="text-sm font-semibold text-slate-900">
                {status === "expired" ? "QR code expired" : "Pairing unavailable"}
              </p>
              <GlowButton
                type="button"
                variant="primary"
                size="sm"
                onClick={() => void startNewSession()}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh QR
              </GlowButton>
            </div>
          )}
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center text-xs text-rose-600 dark:text-rose-200"
          >
            {errorMsg}
          </p>
        )}

        <div className="mt-5 flex w-full items-center justify-between gap-2 border-t border-slate-900/10 pt-4 text-xs text-slate-500 dark:border-white/[0.08] dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#8B5CF6]" />
            One-time cryptographic session
          </span>
          <button
            type="button"
            onClick={() => void startNewSession()}
            className="inline-flex items-center gap-1 font-medium text-[#8B5CF6] transition-colors hover:text-[#7C3AED]"
          >
            <RefreshCw className="h-3 w-3" />
            New code
          </button>
        </div>

        <div className="mt-4 flex w-full items-start justify-between gap-3 rounded-xl border border-slate-900/8 bg-slate-900/[0.03] px-3 py-2.5 text-xs text-slate-600 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-zinc-400">
          <div className="flex items-start gap-2">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
            <div className="space-y-1">
              <p>
                Point your phone camera at the code above on the same Wi-Fi to open Blinq chats and
                calls here.
              </p>
              {pairOrigin && (
                <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-500">
                  Target: {pairOrigin}
                </p>
              )}
            </div>
          </div>
          {pairUrl && (
            <button
              type="button"
              onClick={() => void handleCopyPairUrl()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-900/10 bg-white/70 px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-[#8B5CF6]/40 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3 w-3 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy link
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </GlassCard>
  );
}
