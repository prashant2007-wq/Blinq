"use client";

import type { ContactRecord, ContactsOverview, PublicUser, UserSearchResult } from "@blinq/shared";
import {
  Ban,
  Check,
  Copy,
  Link2,
  MessageSquare,
  Search,
  ShieldOff,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Avatar, Badge, GlassCard, GlassInput, GlowButton, Skeleton } from "@/components/ui";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { useSocket } from "@/providers/SocketProvider";

function getPeerFromContact(record: ContactRecord, currentUserId: string): PublicUser | undefined {
  return record.userId === currentUserId ? record.contact : record.user;
}

/** Interactive contacts manager: live @username search, invites, accepted list, and blocks. */
export function ContactsWorkspace() {
  const router = useRouter();
  const { user } = useAuth();
  const { onlineUsers } = useSocket();

  const [overview, setOverview] = useState<ContactsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const loadContacts = useCallback(async () => {
    try {
      const data = await apiClient.getContacts();
      setOverview(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load contacts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadContacts();
  }, [user, loadContacts]);

  useEffect(() => {
    const trimmed = query.trim().replace(/^@+/, "");
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const timer = setTimeout(() => {
      void apiClient
        .searchUsers(trimmed)
        .then((res) => {
          setSearchResults(res.users);
        })
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  async function refreshAll() {
    await loadContacts();
    const trimmed = query.trim().replace(/^@+/, "");
    if (trimmed.length >= 2) {
      const res = await apiClient.searchUsers(trimmed).catch(() => ({ users: [] }));
      setSearchResults(res.users);
    }
  }

  async function handleSendRequest(targetUserId: string) {
    setBusyId(targetUserId);
    setError(null);
    try {
      await apiClient.sendContactRequest(targetUserId);
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send request");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRespond(requestId: string, action: "ACCEPT" | "DECLINE") {
    setBusyId(requestId);
    setError(null);
    try {
      await apiClient.respondContactRequest(requestId, action);
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update request");
    } finally {
      setBusyId(null);
    }
  }

  async function handleStartChat(targetUserId: string) {
    setBusyId(targetUserId);
    setError(null);
    try {
      const { conversation } = await apiClient.createConversation({
        type: "DIRECT",
        memberIds: [targetUserId],
      });
      router.push(`/chats/${conversation.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open chat");
      setBusyId(null);
    }
  }

  async function handleBlock(targetUserId: string) {
    setBusyId(targetUserId);
    setError(null);
    try {
      await apiClient.blockUser(targetUserId);
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not block user");
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnblock(targetUserId: string) {
    setBusyId(targetUserId);
    setError(null);
    try {
      await apiClient.unblockUser(targetUserId);
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unblock user");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(targetUserId: string) {
    setBusyId(targetUserId);
    setError(null);
    try {
      await apiClient.removeContact(targetUserId);
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove contact");
    } finally {
      setBusyId(null);
    }
  }

  async function handleGenerateInvite() {
    setCreatingInvite(true);
    setError(null);
    setCopiedInvite(false);
    try {
      const res = await apiClient.createContactInvite();
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const url = `${origin}/invite/${res.code}`;
      setInviteUrl(url);
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url).catch(() => undefined);
        setCopiedInvite(true);
        setTimeout(() => setCopiedInvite(false), 2500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate invite link");
    } finally {
      setCreatingInvite(false);
    }
  }

  if (!user) return null;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Shareable invite link */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8B5CF6]/12 text-[#8B5CF6]">
              <Link2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                Invite a friend with a link
              </h2>
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                Anyone who opens this 24-hour link and signs in with Google or Phone is added to
                your contacts automatically.
              </p>
            </div>
          </div>

          <GlowButton
            size="sm"
            variant="secondary"
            loading={creatingInvite}
            onClick={() => void handleGenerateInvite()}
          >
            {copiedInvite ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                Link copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#8B5CF6]" />
                Generate invite link
              </>
            )}
          </GlowButton>
        </div>

        {inviteUrl && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-900/10 bg-slate-900/[0.03] px-3 py-2 font-mono text-xs text-slate-700 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300">
            <span className="truncate">{inviteUrl}</span>
            <button
              type="button"
              onClick={() => {
                if (navigator.clipboard) {
                  void navigator.clipboard.writeText(inviteUrl);
                  setCopiedInvite(true);
                  setTimeout(() => setCopiedInvite(false), 2000);
                }
              }}
              className="shrink-0 font-sans text-xs font-medium text-[#8B5CF6] hover:text-[#7C3AED]"
            >
              Copy
            </button>
          </div>
        )}
      </GlassCard>

      {/* Search by @username, name, or Google email */}
      <GlassCard className="p-5 sm:p-6">
        <div className="space-y-4">
          <GlassInput
            label="Find people on Blinq"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by @username, name, or Google email"
            icon={<Search className="h-4 w-4" />}
          />

          {searching && (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}

          {!searching && query.trim().replace(/^@+/, "").length >= 2 && (
            <div className="space-y-2">
              {searchResults.length === 0 ? (
                <p className="py-2 text-xs text-slate-500 dark:text-zinc-400">
                  No matching users found for &ldquo;{query.trim()}&rdquo;.
                </p>
              ) : (
                searchResults.map((candidate) => {
                  const isOnline = onlineUsers.has(candidate.id) || candidate.isOnline;
                  return (
                    <div
                      key={candidate.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900/8 bg-slate-900/[0.02] p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          src={candidate.avatar}
                          name={candidate.name}
                          size="md"
                          online={isOnline}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                            {candidate.name}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
                            @{candidate.username}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {candidate.relationship === "NONE" && (
                          <GlowButton
                            size="sm"
                            variant="primary"
                            loading={busyId === candidate.id}
                            onClick={() => void handleSendRequest(candidate.id)}
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            Add contact
                          </GlowButton>
                        )}
                        {candidate.relationship === "PENDING_SENT" && (
                          <Badge tone="neutral">Requested</Badge>
                        )}
                        {candidate.relationship === "PENDING_RECEIVED" &&
                          candidate.contactRecordId && (
                            <>
                              <GlowButton
                                size="sm"
                                variant="primary"
                                loading={busyId === candidate.contactRecordId}
                                onClick={() =>
                                  void handleRespond(candidate.contactRecordId as string, "ACCEPT")
                                }
                              >
                                <Check className="h-3.5 w-3.5" />
                                Accept
                              </GlowButton>
                              <GlowButton
                                size="sm"
                                variant="secondary"
                                loading={busyId === candidate.contactRecordId}
                                onClick={() =>
                                  void handleRespond(candidate.contactRecordId as string, "DECLINE")
                                }
                              >
                                <X className="h-3.5 w-3.5" />
                              </GlowButton>
                            </>
                          )}
                        {candidate.relationship === "ACCEPTED" && (
                          <GlowButton
                            size="sm"
                            variant="secondary"
                            loading={busyId === candidate.id}
                            onClick={() => void handleStartChat(candidate.id)}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Message
                          </GlowButton>
                        )}
                        {candidate.relationship === "BLOCKED" && (
                          <GlowButton
                            size="sm"
                            variant="secondary"
                            loading={busyId === candidate.id}
                            onClick={() => void handleUnblock(candidate.id)}
                          >
                            <ShieldOff className="h-3.5 w-3.5" />
                            Unblock
                          </GlowButton>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </GlassCard>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : (
        <>
          {/* Incoming requests */}
          {overview && overview.incoming.length > 0 && (
            <GlassCard className="p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                  Incoming invites
                </h2>
                <Badge tone="violet">{overview.incoming.length} pending</Badge>
              </div>
              <div className="space-y-2.5">
                {overview.incoming.map((req) => {
                  const sender = getPeerFromContact(req, user.id);
                  if (!sender) return null;
                  return (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900/8 bg-slate-900/[0.02] p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar src={sender.avatar} name={sender.name} size="md" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                            {sender.name}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
                            @{sender.username}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <GlowButton
                          size="sm"
                          variant="primary"
                          loading={busyId === req.id}
                          onClick={() => void handleRespond(req.id, "ACCEPT")}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accept
                        </GlowButton>
                        <GlowButton
                          size="sm"
                          variant="secondary"
                          loading={busyId === req.id}
                          onClick={() => void handleRespond(req.id, "DECLINE")}
                        >
                          <X className="h-3.5 w-3.5" />
                          Decline
                        </GlowButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          )}

          {/* Accepted contacts */}
          <GlassCard className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#8B5CF6]" />
                <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                  Accepted contacts
                </h2>
              </div>
              <Badge tone="neutral">{overview?.accepted.length ?? 0}</Badge>
            </div>

            {!overview || overview.accepted.length === 0 ? (
              <p className="py-4 text-sm text-slate-500 dark:text-zinc-400">
                No accepted contacts yet. Search for a friend&apos;s @username above to send an
                invite.
              </p>
            ) : (
              <div className="space-y-2.5">
                {overview.accepted.map((row) => {
                  const peer = getPeerFromContact(row, user.id);
                  if (!peer) return null;
                  const isOnline = onlineUsers.has(peer.id) || peer.isOnline;
                  return (
                    <div
                      key={row.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900/8 bg-slate-900/[0.02] p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar src={peer.avatar} name={peer.name} size="md" online={isOnline} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                            {peer.name}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
                            @{peer.username} • {isOnline ? "Online" : "Offline"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <GlowButton
                          size="sm"
                          variant="primary"
                          loading={busyId === peer.id}
                          onClick={() => void handleStartChat(peer.id)}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Message
                        </GlowButton>
                        <GlowButton
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${peer.name}`}
                          loading={busyId === peer.id}
                          onClick={() => void handleRemove(peer.id)}
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                        </GlowButton>
                        <GlowButton
                          size="sm"
                          variant="ghost"
                          aria-label={`Block ${peer.name}`}
                          loading={busyId === peer.id}
                          onClick={() => void handleBlock(peer.id)}
                        >
                          <Ban className="h-3.5 w-3.5 text-rose-500" />
                        </GlowButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>

          {/* Outgoing & Blocked */}
          {overview && (overview.outgoing.length > 0 || overview.blocked.length > 0) && (
            <div className="grid gap-5 md:grid-cols-2">
              {overview.outgoing.length > 0 && (
                <GlassCard className="p-5">
                  <h2 className="mb-3 text-sm font-semibold text-slate-950 dark:text-white">
                    Sent invites ({overview.outgoing.length})
                  </h2>
                  <div className="space-y-2">
                    {overview.outgoing.map((req) => {
                      const target = getPeerFromContact(req, user.id);
                      if (!target) return null;
                      return (
                        <div
                          key={req.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/8 px-3 py-2 dark:border-white/[0.07]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar src={target.avatar} name={target.name} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-slate-950 dark:text-white">
                                {target.name}
                              </p>
                              <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                                @{target.username}
                              </p>
                            </div>
                          </div>
                          <Badge tone="neutral">Pending</Badge>
                        </div>
                      );
                    })}
                  </div>
                </GlassCard>
              )}

              {overview.blocked.length > 0 && (
                <GlassCard className="p-5">
                  <h2 className="mb-3 text-sm font-semibold text-slate-950 dark:text-white">
                    Blocked ({overview.blocked.length})
                  </h2>
                  <div className="space-y-2">
                    {overview.blocked.map((row) => {
                      const target = getPeerFromContact(row, user.id);
                      if (!target) return null;
                      return (
                        <div
                          key={row.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/8 px-3 py-2 dark:border-white/[0.07]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar src={target.avatar} name={target.name} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-slate-950 dark:text-white">
                                {target.name}
                              </p>
                              <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                                @{target.username}
                              </p>
                            </div>
                          </div>
                          <GlowButton
                            size="sm"
                            variant="secondary"
                            loading={busyId === target.id}
                            onClick={() => void handleUnblock(target.id)}
                          >
                            Unblock
                          </GlowButton>
                        </div>
                      );
                    })}
                  </div>
                </GlassCard>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
