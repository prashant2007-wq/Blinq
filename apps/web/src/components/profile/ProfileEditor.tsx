"use client";

import { USERNAME_REGEX, updateProfileSchema } from "@blinq/shared";
import { AtSign, Camera, Check, Loader2, User, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Avatar, GlassCard, GlassInput, GlowButton } from "@/components/ui";
import { apiClient } from "@/lib/api";
import { uploadMediaFile } from "@/lib/uploads";
import { useAuth } from "@/providers/AuthProvider";

/** Editable user profile form backed by `PATCH /users/me`. */
export function ProfileEditor() {
  const { user, setSessionUser } = useAuth();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [availability, setAvailability] = useState<"idle" | "checking" | "available" | "taken">(
    "idle",
  );
  const [statusMessage, setStatusMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setUsername(user.username);
    setBio(user.bio ?? "");
    setAvatar(user.avatar ?? "");
  }, [user]);

  useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (!user || !clean || clean === user.username || !USERNAME_REGEX.test(clean)) {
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

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setStatusMessage(null);

    if (!user) {
      setStatusMessage({
        type: "err",
        text: "Sign in with Firebase first to save profile changes.",
      });
      return;
    }

    const parsed = updateProfileSchema.safeParse({
      name,
      username,
      bio: bio.trim() ? bio.trim() : null,
      avatar: avatar.trim() ? avatar.trim() : null,
    });

    if (!parsed.success) {
      setStatusMessage({
        type: "err",
        text: parsed.error.issues[0]?.message ?? "Check your profile fields",
      });
      return;
    }

    if (availability === "taken") {
      setStatusMessage({ type: "err", text: "That username is already taken" });
      return;
    }

    setSaving(true);
    try {
      const res = await apiClient.updateProfile(parsed.data);
      setSessionUser(res.user, false);
      setStatusMessage({ type: "ok", text: "Profile updated" });
    } catch (err) {
      setStatusMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save profile",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingAvatar(true);
    setStatusMessage(null);
    try {
      const uploaded = await uploadMediaFile(file, "AVATAR", file.name);
      setAvatar(uploaded.fileUrl);
      setStatusMessage({ type: "ok", text: "Photo uploaded. Click Save changes to apply." });
    } catch (err) {
      setStatusMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to upload avatar",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <GlassCard className="p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900/[0.08] pb-6 dark:border-white/[0.07]">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar src={avatar || null} name={name || "Blinq User"} size="xl" online />
          <div>
            <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
              {name || "Your Profile"}
            </h2>
            <p className="text-sm text-slate-500 dark:text-zinc-400">
              @{username || "username"}
              {user?.email ? ` • ${user.email}` : user?.phone ? ` • ${user.phone}` : ""}
            </p>
          </div>
        </div>

        <div>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => void handleAvatarUpload(e)}
            className="hidden"
          />
          <GlowButton
            type="button"
            variant="secondary"
            size="sm"
            loading={uploadingAvatar}
            onClick={() => avatarInputRef.current?.click()}
          >
            <Camera className="h-4 w-4 text-[#8B5CF6]" />
            Upload photo
          </GlowButton>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={
            statusMessage.type === "ok"
              ? "mt-5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-200"
              : "mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-200"
          }
        >
          {statusMessage.text}
        </div>
      )}

      <form onSubmit={handleSave} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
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
              placeholder="username"
              icon={<AtSign className="h-4 w-4" />}
              required
            />
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              {availability === "checking" && (
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-zinc-400">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Checking...
                </span>
              )}
              {availability === "available" && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3 w-3" />
                  Available
                </span>
              )}
              {availability === "taken" && (
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <X className="h-3 w-3" />
                  Taken
                </span>
              )}
            </div>
          </div>
        </div>

        <GlassInput
          label="Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell contacts a little about you"
          maxLength={160}
        />

        <GlassInput
          label="Avatar URL"
          type="url"
          value={avatar}
          onChange={(e) => setAvatar(e.target.value)}
          placeholder="https://..."
        />

        <div className="pt-2">
          <GlowButton type="submit" variant="primary" size="md" loading={saving}>
            Save changes
          </GlowButton>
        </div>
      </form>
    </GlassCard>
  );
}
