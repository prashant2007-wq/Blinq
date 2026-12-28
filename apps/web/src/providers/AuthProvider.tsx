"use client";

import type { UserProfile } from "@blinq/shared";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { apiClient } from "@/lib/api";
import { isFirebaseConfigured } from "@/lib/firebase";

interface AuthContextValue {
  user: UserProfile | null;
  needsOnboarding: boolean;
  loading: boolean;
  firebaseReady: boolean;
  error: string | null;
  refreshSession: () => Promise<void>;
  setSessionUser: (user: UserProfile, needsOnboarding?: boolean) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Manages Firebase auth state and PostgreSQL user session without bloating the landing route. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const firebaseReady = isFirebaseConfigured();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(pathname !== "/");
  const [error, setError] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    if (!firebaseReady) {
      setLoading(false);
      return;
    }

    try {
      const [{ getFirebaseAuth }] = await Promise.all([import("@/lib/firebase")]);
      const fbUser = getFirebaseAuth().currentUser;
      if (!fbUser) {
        setUser(null);
        setNeedsOnboarding(false);
        setLoading(false);
        return;
      }

      const idToken = await fbUser.getIdToken();
      const session = await apiClient.syncSession(idToken);
      setUser(session.user);
      setNeedsOnboarding(session.needsOnboarding);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to verify session");
    } finally {
      setLoading(false);
    }
  }, [firebaseReady]);

  useEffect(() => {
    if (pathname === "/") {
      setLoading(false);
      return;
    }

    if (!firebaseReady) {
      setLoading(false);
      return;
    }

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    async function subscribe() {
      const [{ getRedirectResult, onAuthStateChanged }, { getFirebaseAuth }] = await Promise.all([
        import("firebase/auth"),
        import("@/lib/firebase"),
      ]);
      if (cancelled) return;

      const auth = getFirebaseAuth();
      await getRedirectResult(auth).catch(() => undefined);

      unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          setUser(null);
          setNeedsOnboarding(false);
          setLoading(false);
          return;
        }
        await refreshSession();
      });
    }

    void subscribe();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [pathname, firebaseReady, refreshSession]);

  const setSessionUser = useCallback((nextUser: UserProfile, onboarding = false) => {
    setUser(nextUser);
    setNeedsOnboarding(onboarding);
  }, []);

  const signOut = useCallback(async () => {
    if (firebaseReady) {
      const [{ signOut: fbSignOut }, { getFirebaseAuth }] = await Promise.all([
        import("firebase/auth"),
        import("@/lib/firebase"),
      ]);
      await fbSignOut(getFirebaseAuth());
    }
    setUser(null);
    setNeedsOnboarding(false);
  }, [firebaseReady]);

  return (
    <AuthContext.Provider
      value={{
        user,
        needsOnboarding,
        loading,
        firebaseReady,
        error,
        refreshSession,
        setSessionUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/** Reads the authenticated Blinq user session and auth actions. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
