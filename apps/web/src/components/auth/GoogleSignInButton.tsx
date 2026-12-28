"use client";

import { useState } from "react";
import { GlowButton } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";

interface GoogleSignInButtonProps {
  onSuccess?: () => void;
  onError?: (message: string) => void;
}

/** Triggers Firebase Google OAuth sign-in (with redirect fallback if popups are blocked). */
export function GoogleSignInButton({ onSuccess, onError }: GoogleSignInButtonProps) {
  const { firebaseReady, refreshSession } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    if (!firebaseReady) {
      onError?.("Add NEXT_PUBLIC_FIREBASE_* keys to apps/web/.env.local to sign in.");
      return;
    }

    setSubmitting(true);
    try {
      const [{ signInWithPopup, signInWithRedirect }, { createGoogleProvider, getFirebaseAuth }] =
        await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);
      const auth = getFirebaseAuth();
      const provider = createGoogleProvider();

      try {
        await signInWithPopup(auth, provider);
        await refreshSession();
        onSuccess?.();
      } catch (popupErr) {
        const code = (popupErr as { code?: string }).code;
        if (code === "auth/popup-blocked") {
          await signInWithRedirect(auth, provider);
          return;
        }
        throw popupErr;
      }
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code !== "auth/popup-closed-by-user") {
        onError?.(err instanceof Error ? err.message : "Google sign-in failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GlowButton
      type="button"
      variant="secondary"
      size="lg"
      loading={submitting}
      onClick={handleGoogleSignIn}
      className="w-full"
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.84Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.93-2.89l-3.88-3.01c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.3 14.3A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.57.38-2.3V6.6H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.4l4.01-3.1Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4.01 3.1C6.24 6.86 8.88 4.75 12 4.75Z"
        />
      </svg>
      Continue with Google
    </GlowButton>
  );
}
