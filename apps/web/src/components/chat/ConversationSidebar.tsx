"use client";

import type { ContactRecord, ConversationSummary, PublicUser } from "@blinq/shared";
import { MessageSquarePlus, Search, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Avatar, Badge, GlassInput, GlowButton, Modal, Skeleton } from "@/components/ui";
import { apiClient } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useAuth } from "@/providers/AuthProvider";
import { useSocket } from "@/providers/SocketProvider";

interface ConversationSidebarProps {
  activeConversationId?: string;
}

function getConversationDisplay(
  conv: ConversationSummary,
  currentUserId: string,
  onlineUsers: Set<string>,
): {
  title: string;
  subtitle: string;
  avatar: string | null;
  online: boolean;
} {
  if (conv.type === "GROUP") {
    return {
      title: conv.title || "Group chat",
      subtitle: `${conv.members.length} members`,
      avatar: conv.avatarUrl,
      online: false,
    };
  }
  const peer = conv.members.find((m) => m.userId !== currentUserId)?.user;
  return {
    title: peer?.name ?? "Direct chat",
    subtitle: peer ? `@${peer.username}` : "",
    avatar: peer?.avatar ?? null,
    online: peer ? onlineUsers.has(peer.id) || Boolean(peer.isOnline) : false,
  };
}

function formatMessagePreview(conv: ConversationSummary): string {
  const msg = conv.lastMessage;
  if (!msg) return "No messages yet";
  if (msg.deletedAt) return "Message deleted";
  if (msg.body) return msg.body;
  if (msg.type === "IMAGE") return "Sent an image";
  if (msg.type === "VOICE") return "Sent a voice note";
  if (msg.type === "FILE") return msg.fileName ?? "Sent a file";
  return "New activity";
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Live-updating sidebar listing 1:1 and group conversations with group creation modal. */
export function ConversationSidebar({ activeConversationId }: ConversationSidebarProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { socket, onlineUsers, typingByConversation } = useSocket();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [contacts, setContacts] = useState<PublicUser[]>([]);
  const [groupTitle, setGroupTitle] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupError, setGroupError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await apiClient.listConversations();
      setConversations(res.conversations);
    } catch {
      // Handled gracefully with empty state.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadConversations();
  }, [user, loadConversations]);

  useEffect(() => {
    if (!socket || !user) return;

    const handleNew = () => {
      void loadConversations();
    };
    const handleUpdated = () => {
      void loadConversations();
    };
    const handleDeleted = () => {
      void loadConversations();
    };
    const handleRead = ({
      conversationId,
      userId: readerId,
    }: {
      conversationId: string;
      userId: string;
    }) => {
      if (readerId !== user.id) return;
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)),
      );
    };

    socket.on("message:new", handleNew);
    socket.on("message:updated", handleUpdated);
    socket.on("message:deleted", handleDeleted);
    socket.on("conversation:read", handleRead);

    return () => {
      socket.off("message:new", handleNew);
      socket.off("message:updated", handleUpdated);
      socket.off("message:deleted", handleDeleted);
      socket.off("conversation:read", handleRead);
    };
  }, [socket, user, loadConversations]);

  async function openGroupModal() {
    setGroupModalOpen(true);
    setGroupError(null);
    setGroupTitle("");
    setSelectedIds([]);
    try {
      const overview = await apiClient.getContacts();
      const peers: PublicUser[] = [];
      for (const row of overview.accepted as ContactRecord[]) {
        const peer = row.userId === user?.id ? row.contact : row.user;
        if (peer) peers.push(peer);
      }
      setContacts(peers);
    } catch {
      setContacts([]);
    }
  }

  async function handleCreateGroup() {
    if (selectedIds.length === 0) {
      setGroupError("Select at least one accepted contact.");
      return;
    }
    setCreatingGroup(true);
    setGroupError(null);
    try {
      const { conversation } = await apiClient.createConversation({
        type: "GROUP",
        title: groupTitle.trim() || "New Group",
        memberIds: selectedIds,
      });
      setGroupModalOpen(false);
      await loadConversations();
      router.push(`/chats/${conversation.id}`);
    } catch (err) {
      setGroupError(err instanceof Error ? err.message : "Could not create group");
    } finally {
      setCreatingGroup(false);
    }
  }

  const filtered = useMemo(() => {
    if (!user) return [];
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => {
      const info = getConversationDisplay(conv, user.id, onlineUsers);
      return (
        info.title.toLowerCase().includes(q) ||
        info.subtitle.toLowerCase().includes(q) ||
        formatMessagePreview(conv).toLowerCase().includes(q)
      );
    });
  }, [conversations, search, user, onlineUsers]);

  if (!user) return null;

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-900/[0.08] bg-white/70 dark:border-white/[0.07] dark:bg-[#090912]/80 md:w-80 lg:w-96 md:shrink-0">
      <div className="flex items-center justify-between gap-3 border-b border-slate-900/[0.08] px-4 py-4 dark:border-white/[0.07]">
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">
            Messages
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            {conversations.length} active {conversations.length === 1 ? "thread" : "threads"}
          </p>
        </div>
        <GlowButton
          size="sm"
          variant="secondary"
          onClick={() => void openGroupModal()}
          aria-label="New group chat"
        >
          <MessageSquarePlus className="h-4 w-4 text-[#8B5CF6]" />
          Group
        </GlowButton>
      </div>

      <div className="p-3">
        <GlassInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search chats..."
          icon={<Search className="h-4 w-4" />}
        />
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        {loading ? (
          <div className="space-y-2 px-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
              {search ? "No matching chats" : "No conversations yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              Add a contact first, then click Message to start chatting.
            </p>
            <Link
              href="/contacts"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#8B5CF6] hover:text-[#7C3AED]"
            >
              <Users className="h-3.5 w-3.5" />
              Go to Contacts
            </Link>
          </div>
        ) : (
          filtered.map((conv) => {
            const info = getConversationDisplay(conv, user.id, onlineUsers);
            const isActive = conv.id === activeConversationId;
            const isTyping = (typingByConversation[conv.id] ?? []).length > 0;
            const preview = isTyping ? "typing..." : formatMessagePreview(conv);
            const timestamp = conv.lastMessage?.createdAt ?? conv.updatedAt;

            return (
              <Link
                key={conv.id}
                href={`/chats/${conv.id}`}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors",
                  isActive
                    ? "bg-[#8B5CF6]/12 dark:bg-[#8B5CF6]/15"
                    : "hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.04]",
                )}
              >
                <Avatar src={info.avatar} name={info.title} size="md" online={info.online} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                      {info.title}
                    </p>
                    <span className="shrink-0 text-[11px] text-slate-400 dark:text-zinc-500">
                      {formatShortTime(timestamp)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p
                      className={cn(
                        "truncate text-xs",
                        isTyping
                          ? "font-medium text-[#8B5CF6]"
                          : "text-slate-500 dark:text-zinc-400",
                      )}
                    >
                      {preview}
                    </p>
                    {conv.unreadCount > 0 && !isActive && (
                      <Badge tone="violet" className="px-1.5 py-0.5 text-[10px]">
                        {conv.unreadCount}
                      </Badge>
                    )}
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>

      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title="New group chat"
        description="Pick accepted contacts to start a group conversation."
      >
        <div className="space-y-4">
          <GlassInput
            label="Group title"
            value={groupTitle}
            onChange={(e) => setGroupTitle(e.target.value)}
            placeholder="e.g. Design Sync"
          />

          <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
            {contacts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                No accepted contacts yet. Add contacts first to create a group.
              </p>
            ) : (
              contacts.map((c) => {
                const checked = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setSelectedIds((prev) =>
                        prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id],
                      )
                    }
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors",
                      checked
                        ? "border-[#8B5CF6]/50 bg-[#8B5CF6]/10"
                        : "border-slate-900/10 hover:bg-slate-900/[0.03] dark:border-white/[0.08] dark:hover:bg-white/[0.04]",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar src={c.avatar} name={c.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-950 dark:text-white">
                          {c.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                          @{c.username}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "h-4 w-4 rounded-full border",
                        checked
                          ? "border-[#8B5CF6] bg-[#8B5CF6]"
                          : "border-slate-400 dark:border-zinc-600",
                      )}
                    />
                  </button>
                );
              })
            )}
          </div>

          {groupError && <p className="text-xs text-rose-500 dark:text-rose-300">{groupError}</p>}

          <div className="flex justify-end gap-2">
            <GlowButton variant="secondary" size="sm" onClick={() => setGroupModalOpen(false)}>
              Cancel
            </GlowButton>
            <GlowButton
              variant="primary"
              size="sm"
              loading={creatingGroup}
              onClick={() => void handleCreateGroup()}
            >
              Create group
            </GlowButton>
          </div>
        </div>
      </Modal>
    </aside>
  );
}
