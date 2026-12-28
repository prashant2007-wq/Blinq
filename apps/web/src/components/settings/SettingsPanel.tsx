"use client";

import { LogOut, QrCode, ShieldCheck, SunMoon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge, GlassCard, GlowButton, ThemeToggle } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAuth } from "@/providers/AuthProvider";
import { useTheme } from "@/providers/ThemeProvider";

/** Application preferences, privacy summary, and session controls. */
export function SettingsPanel() {
  const router = useRouter();
  const { theme } = useTheme();
  const { user, signOut } = useAuth();
  const reducedMotion = useReducedMotion();

  return (
    <div className="space-y-5">
      <GlassCard className="p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/12 text-[#8B5CF6]">
              <SunMoon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">Appearance</h2>
              <p className="text-sm text-slate-600 dark:text-zinc-400">
                Current theme: <span className="font-medium capitalize">{theme}</span> • Reduced
                motion:{" "}
                <span className="font-medium">{reducedMotion ? "On" : "System default"}</span>
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/12 text-[#8B5CF6]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="flex-1 space-y-3">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                Calling &amp; Privacy Rules
              </h2>
              <p className="text-sm text-slate-600 dark:text-zinc-400">
                Default safety policies enforced across web and API.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="violet">Contacts-only calling</Badge>
              <Badge tone="neutral">Screen sharing off</Badge>
              <Badge tone="neutral">English only</Badge>
            </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/12 text-[#8B5CF6]">
              <QrCode className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                Linked Web Device (QR)
              </h2>
              <p className="text-sm text-slate-600 dark:text-zinc-400">
                Scan a Blinq QR code on any desktop browser to chat and call directly on web.
              </p>
            </div>
          </div>
          <GlowButton variant="secondary" size="md" onClick={() => router.push("/qr")}>
            <QrCode className="h-4 w-4" />
            Open QR page
          </GlowButton>
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Account</h2>
            <p className="text-sm text-slate-600 dark:text-zinc-400">
              {user
                ? `Signed in as @${user.username}`
                : "Not currently signed in to a live session."}
            </p>
          </div>
          {user ? (
            <GlowButton
              variant="danger"
              size="md"
              onClick={() => void signOut().then(() => router.push("/login"))}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </GlowButton>
          ) : (
            <GlowButton variant="primary" size="md" onClick={() => router.push("/login")}>
              Sign in
            </GlowButton>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
