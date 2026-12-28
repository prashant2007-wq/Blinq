"use client";

import { USERNAME_REGEX, updateProfileSchema } from "@blinq/shared";
import { AtSign, Check, Loader2, User, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Avatar, GlassCard, GlassInput, GlowButton } from "@/components/ui";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";

/** Profile completion wizard for claiming a unique Blinq @username. */
export function OnboardingWizard() {
  const router = useRouter();
  const { user, loading, firebaseReady, setSessionUser } = useAuth();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [availability, setAvailability] = useState<"idle" | "checking" | "available" | "taken">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    if (!user.username.startsWith("blinq_")) {
      setUsername(user.username);
    }
    setBio(user.bio ?? "");
    setAvatar(user.avatar ?? "");
  }, [user]);

  useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (!clean || !USERNAME_REGEX.test(clean) || !user) {
      setAvailability("idle");
      return;
    }

    setAvailability("checking");
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiClient.checkUsername(clean);
        setAvailability(res.available ? "available" : "taken");
      } catch {
        setAvailability("idle");
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [username, user]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = updateProfileSchema.safeParse({
      name,
      username,
      bio: bio.trim() ? bio.trim() : null,
      avatar: avatar.trim() ? avatar.trim() : null,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your profile details");
      return;
    }

    if (availability === "taken") {
      setError("That username is already taken");
      return;
    }

    setSaving(true);
    try {
      const updated = await apiClient.updateProfile(parsed.data);
      setSessionUser(updated.user, false);
      router.replace("/chats");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <GlassCard className="p-8 text-center text-sm text-slate-500 dark:text-zinc-400">
        Loading your session...
      </GlassCard>
    );
  }

  if (!user) {
    return (
      <GlassCard className="p-8 text-center">
        <h1 className="text-xl font-semibold text-slate-950 dark:text-white">Sign in required</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
          {firebaseReady
            ? "Sign in with Google or your phone number first to claim your username."
            : "Configure Firebase credentials in apps/web/.env.local and sign in first."}
        </p>
        <div className="mt-6">
          <GlowButton variant="primary" size="md" onClick={() => router.push("/login")}>
            Go to sign in
          </GlowButton>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-6 sm:p-8">
      <div className="flex items-center gap-4">
        <Avatar src={avatar || null} name={name || "Blinq"} size="lg" />
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-slate-950 dark:text-white">
            Finish setting up
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400">
            Choose how friends find you on Blinq.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <GlassInput
          label="Display name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          icon={<User className="h-4 w-4" />}
          required
        />

        <div>
          <GlassInput
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
            placeholder="lowercase_handle"
            icon={<AtSign className="h-4 w-4" />}
            required
          />
          <div className="mt-1.5 flex items-center gap-1.5 text-xs">
            {availability === "checking" && (
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-zinc-400">
                <Loader2 className="h-3 w-3 animate-spin" />
                Checking availability...
              </span>
            )}
            {availability === "available" && (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Check className="h-3 w-3" />@{username} is available
              </span>
            )}
            {availability === "taken" && (
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                <X className="h-3 w-3" />@{username} is already taken
              </span>
            )}
          </div>
        </div>

        <GlassInput
          label="Bio (optional)"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Short note about you"
          maxLength={160}
        />

        <GlassInput
          label="Avatar URL (optional)"
          type="url"
          value={avatar}
          onChange={(e) => setAvatar(e.target.value)}
          placeholder="https://..."
        />

        <GlowButton type="submit" variant="primary" size="lg" loading={saving} className="w-full">
          Continue to Blinq
        </GlowButton>
      </form>
    </GlassCard>
  );
}
