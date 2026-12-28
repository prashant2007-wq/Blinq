"use client";

import type { ConfirmationResult, RecaptchaVerifier } from "firebase/auth";
import { Phone, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { GlassInput, GlowButton } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";

interface PhoneOtpFormProps {
  onSuccess?: () => void;
  onError?: (message: string) => void;
}

function formatPhoneAuthError(err: unknown, fallback: string): string {
  const code = (err as { code?: string }).code;
  switch (code) {
    case "auth/operation-not-allowed":
      return "Phone sign-in is not enabled in Firebase Console yet. Enable the Phone provider under Authentication → Sign-in method.";
    case "auth/billing-not-enabled":
      return "Real SMS OTP requires Blaze billing linked in Firebase Console, or add a test phone number for local dev.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Console (Authentication → Settings → Authorized domains).";
    case "auth/captcha-check-failed":
      return "reCAPTCHA verification failed. Check that localhost is in Firebase Authorized domains and try again.";
    case "auth/quota-exceeded":
      return "Daily SMS quota exceeded for this Firebase project. Try again later or check Identity Platform quotas.";
    case "auth/invalid-phone-number":
      return "Enter a valid phone number in international format, e.g. +15550101234.";
    case "auth/too-many-requests":
      return "Too many verification attempts. Please wait a bit before trying again.";
    case "auth/invalid-verification-code":
      return "That 6-digit verification code is incorrect.";
    case "auth/code-expired":
      return "Verification code expired. Request a new code.";
    default:
      return err instanceof Error ? err.message : fallback;
  }
}

/** Two-step Firebase Phone OTP verification form using an invisible reCAPTCHA container. */
export function PhoneOtpForm({ onSuccess, onError }: PhoneOtpFormProps) {
  const { firebaseReady, refreshSession } = useAuth();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [submitting, setSubmitting] = useState(false);

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const confirmationRef = useRef<ConfirmationResult | null>(null);

  useEffect(() => {
    return () => {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    };
  }, []);

  const handleSendOtp = async (event: FormEvent) => {
    event.preventDefault();
    const cleaned = phone.replace(/[\s()-]/g, "");
    if (!/^\+[1-9]\d{6,14}$/.test(cleaned)) {
      onError?.("Enter a valid phone number in international format, e.g. +15550101234.");
      return;
    }

    if (!firebaseReady) {
      onError?.("Add NEXT_PUBLIC_FIREBASE_* keys to apps/web/.env.local to send OTP codes.");
      return;
    }

    setSubmitting(true);
    try {
      const [{ RecaptchaVerifier: Verifier, signInWithPhoneNumber }, { getFirebaseAuth }] =
        await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);

      const auth = getFirebaseAuth();
      if (!recaptchaRef.current) {
        recaptchaRef.current = new Verifier(auth, "blinq-recaptcha-container", {
          size: "invisible",
        });
      }

      confirmationRef.current = await signInWithPhoneNumber(auth, cleaned, recaptchaRef.current);
      setStep("code");
      onError?.("");
    } catch (err) {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
      onError?.(formatPhoneAuthError(err, "Failed to send verification code"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (event: FormEvent) => {
    event.preventDefault();
    if (!confirmationRef.current) return;
    if (!/^\d{6}$/.test(otp.trim())) {
      onError?.("Enter the 6-digit verification code.");
      return;
    }

    setSubmitting(true);
    try {
      await confirmationRef.current.confirm(otp.trim());
      await refreshSession();
      onSuccess?.();
    } catch (err) {
      onError?.(formatPhoneAuthError(err, "Invalid verification code"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div id="blinq-recaptcha-container" />

      {step === "phone" ? (
        <form onSubmit={handleSendOtp} className="space-y-3">
          <GlassInput
            label="Phone number"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 555 010 1234"
            autoComplete="tel"
            icon={<Phone className="h-4 w-4" />}
          />
          <GlowButton
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full"
          >
            Send verification code
          </GlowButton>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-3">
          <GlassInput
            label={`Verification code sent to ${phone}`}
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            placeholder="6-digit code"
            icon={<ShieldCheck className="h-4 w-4" />}
          />
          <GlowButton
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full"
          >
            Verify &amp; continue
          </GlowButton>
          <button
            type="button"
            onClick={() => {
              recaptchaRef.current?.clear();
              recaptchaRef.current = null;
              confirmationRef.current = null;
              onError?.("");
              setStep("phone");
              setOtp("");
            }}
            className="w-full text-center text-xs text-slate-500 transition-colors hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
          >
            Use a different phone number
          </button>
        </form>
      )}
    </div>
  );
}
