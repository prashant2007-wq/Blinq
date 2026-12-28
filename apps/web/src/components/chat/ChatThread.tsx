"use client";

import type { ChatMessage, ConversationSummary, ReactionSummary } from "@blinq/shared";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Pencil,
  Phone,
  Reply,
  SendHorizontal,
  Smile,
  Trash2,
  Video,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Avatar, GlowButton, Skeleton } from "@/components/ui";
import { apiClient } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useAuth } from "@/providers/AuthProvider";
import { useSocket } from "@/providers/SocketProvider";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "🔥"];
const PICKER_EMOJIS = ["😀", "😂", "❤️", "🔥", "👍", "🎉", "🙌", "✨", "🚀", "💯"];
const DISAPPEAR_OPTIONS: Array<{ label: string; seconds: number | null }> = [
  { label: "Off", seconds: null },
  { label: "10 seconds", seconds: 10 },
  { label: "1 minute", seconds: 60 },
  { label: "1 hour", seconds: 3600 },
  { label: "24 hours", seconds: 86400 },
  { label: "7 days", seconds: 604800 },
];

interface ChatThreadProps {
  conversationId: string;
}

function groupReactions(reactions: ReactionSummary[], currentUserId: string) {
  const map = new Map<string, { emoji: string; count: number; mine: boolean }>();
  for (const r of reactions) {
    const existing = map.get(r.emoji);
    if (existing) {
      existing.count += 1;
      if (r.userId === currentUserId) existing.mine = true;
    } else {
      map.set(r.emoji, {
        emoji: r.emoji,
        count: 1,
        mine: r.userId === currentUserId,
      });
    }
  }
  return Array.from(map.values());
}

function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Real-time 1:1 and group chat view with reactions, replies, edits, and read receipts. */
export function ChatThread({ conversationId }: ChatThreadProps) {
  const { user } = useAuth();
  const {
    socket,
    onlineUsers,
    typingByConversation,
    joinConversation,
    leaveConversation,
    startTyping,
    stopTyping,
  } = useSocket();

  const [conversation, setConversation] = useState<ConversationSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [emojiMenuOpen, setEmojiMenuOpen] = useState(false);
  const [disappearMenuOpen, setDisappearMenuOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadThread = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [convRes, msgRes] = await Promise.all([
        apiClient.getConversation(conversationId),
        apiClient.listMessages(conversationId),
      ]);
      setConversation(convRes.conversation);
      setMessages(msgRes.messages);
      setNextCursor(msgRes.nextCursor);
      void apiClient.markConversationRead(conversationId).catch(() => undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load conversation");
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    if (!user) return;
    void loadThread();
    joinConversation(conversationId);
    return () => {
      leaveConversation(conversationId);
      stopTyping(conversationId);
    };
  }, [user, conversationId, loadThread, joinConversation, leaveConversation, stopTyping]);

  useEffect(() => {
    if (!loading) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, loading]);

  useEffect(() => {
    if (!socket || !user) return;

    const handleNew = (msg: ChatMessage) => {
      if (msg.conversationId !== conversationId) return;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      if (msg.senderId !== user.id) {
        void apiClient.markConversationRead(conversationId).catch(() => undefined);
      }
    };

    const handleUpdated = (msg: ChatMessage) => {
      if (msg.conversationId !== conversationId) return;
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
    };

    const handleDeleted = (payload: { messageId: string; conversationId: string }) => {
      if (payload.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === payload.messageId
            ? { ...m, body: null, fileUrl: null, deletedAt: new Date().toISOString() }
            : m,
        ),
      );
    };

    const handleReaction = (payload: {
      conversationId: string;
      messageId: string;
      reactions: ReactionSummary[];
    }) => {
      if (payload.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === payload.messageId ? { ...m, reactions: payload.reactions } : m)),
      );
    };

    const handleRead = (payload: {
      conversationId: string;
      userId: string;
      lastReadAt: string;
    }) => {
      if (payload.conversationId !== conversationId) return;
      setConversation((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.map((m) =>
                m.userId === payload.userId ? { ...m, lastReadAt: payload.lastReadAt } : m,
              ),
            }
          : prev,
      );
    };

    socket.on("message:new", handleNew);
    socket.on("message:updated", handleUpdated);
    socket.on("message:deleted", handleDeleted);
    socket.on("message:reaction", handleReaction);
    socket.on("conversation:read", handleRead);

    return () => {
      socket.off("message:new", handleNew);
      socket.off("message:updated", handleUpdated);
      socket.off("message:deleted", handleDeleted);
      socket.off("message:reaction", handleReaction);
      socket.off("conversation:read", handleRead);
    };
  }, [socket, user, conversationId]);

  const headerInfo = useMemo(() => {
    if (!conversation || !user) {
      return { title: "Conversation", subtitle: "", avatar: null as string | null, online: false };
    }
    if (conversation.type === "GROUP") {
      return {
        title: conversation.title || "Group chat",
        subtitle: `${conversation.members.length} members`,
        avatar: conversation.avatarUrl,
        online: false,
      };
    }
    const peer = conversation.members.find((m) => m.userId !== user.id)?.user;
    const online = peer ? onlineUsers.has(peer.id) || Boolean(peer.isOnline) : false;
    return {
      title: peer?.name ?? "Direct chat",
      subtitle: online ? "Online" : peer ? `@${peer.username}` : "",
      avatar: peer?.avatar ?? null,
      online,
    };
  }, [conversation, user, onlineUsers]);

  const otherMembersLastRead = useMemo(() => {
    if (!conversation || !user) return [];
    return conversation.members
      .filter((m) => m.userId !== user.id && m.lastReadAt)
      .map((m) => new Date(m.lastReadAt as string).getTime());
  }, [conversation, user]);

  function handleDraftChange(value: string) {
    setDraft(value);
    if (!value.trim()) {
      stopTyping(conversationId);
      return;
    }
    startTyping(conversationId);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      stopTyping(conversationId);
    }, 2000);
  }

  async function handleSubmit() {
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError(null);
    stopTyping(conversationId);

    try {
      if (editingMsg) {
        const { message } = await apiClient.editMessage(editingMsg.id, trimmed);
        setMessages((prev) => prev.map((m) => (m.id === message.id ? message : m)));
        setEditingMsg(null);
      } else {
        const { message } = await apiClient.sendMessage({
          conversationId,
          type: "TEXT",
          body: trimmed,
          replyToId: replyTo?.id ?? null,
        });
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
        setReplyTo(null);
      }
      setDraft("");
      setEmojiMenuOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSubmit();
    }
  }

  async function handleLoadOlder() {
    if (!nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await apiClient.listMessages(conversationId, nextCursor);
      setMessages((prev) => [...res.messages, ...prev]);
      setNextCursor(res.nextCursor);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function handleToggleReaction(messageId: string, emoji: string) {
    try {
      const res = await apiClient.toggleReaction(messageId, emoji);
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, reactions: res.reactions } : m)),
      );
    } catch {
      // Ignore transient reaction failure.
    }
  }

  async function handleDelete(messageId: string) {
    try {
      await apiClient.deleteMessage(messageId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, body: null, fileUrl: null, deletedAt: new Date().toISOString() }
            : m,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete message");
    }
  }

  async function handleDisappearChange(seconds: number | null) {
    setDisappearMenuOpen(false);
    try {
      const res = await apiClient.updateDisappearTimer(conversationId, seconds);
      setConversation(res.conversation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update timer");
    }
  }

  if (!user) return null;

  const isSomeoneTyping = (typingByConversation[conversationId] ?? []).length > 0;

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-1 flex-col md:h-screen">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 border-b border-slate-900/[0.08] bg-white/80 px-4 py-3 backdrop-blur-md dark:border-white/[0.07] dark:bg-[#0B0B14]/85 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/chats"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-900/5 hover:text-slate-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white md:hidden"
            aria-label="Back to chats"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <Avatar
            src={headerInfo.avatar}
            name={headerInfo.title}
            size="md"
            online={headerInfo.online}
          />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-slate-950 dark:text-white">
              {headerInfo.title}
            </h2>
            <p
              className={cn(
                "truncate text-xs",
                isSomeoneTyping
                  ? "font-medium text-[#8B5CF6]"
                  : "text-slate-500 dark:text-zinc-400",
              )}
            >
              {isSomeoneTyping ? "typing..." : headerInfo.subtitle}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDisappearMenuOpen((v) => !v)}
            title="Disappearing messages timer"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors",
              conversation?.disappearAfter
                ? "border-[#8B5CF6]/40 bg-[#8B5CF6]/10 text-[#8B5CF6]"
                : "border-slate-900/10 text-slate-600 hover:bg-slate-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.05]",
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {conversation?.disappearAfter ? `${conversation.disappearAfter}s` : "Timer"}
            </span>
          </button>

          {disappearMenuOpen && (
            <div className="absolute right-0 top-11 z-30 w-44 rounded-2xl border border-slate-900/10 bg-white p-1.5 shadow-lg dark:border-white/10 dark:bg-[#131322]">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Disappearing messages
              </p>
              {DISAPPEAR_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => void handleDisappearChange(opt.seconds)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition-colors",
                    conversation?.disappearAfter === opt.seconds
                      ? "bg-[#8B5CF6]/15 font-medium text-[#8B5CF6]"
                      : "text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/[0.05]",
                  )}
                >
                  {opt.label}
                  {conversation?.disappearAfter === opt.seconds && <Check className="h-3 w-3" />}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled
            title="Voice calls arrive in Phase 5"
            className="rounded-xl border border-slate-900/10 p-2 text-slate-400 opacity-60 dark:border-white/10 dark:text-zinc-500"
          >
            <Phone className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled
            title="Video calls arrive in Phase 5"
            className="rounded-xl border border-slate-900/10 p-2 text-slate-400 opacity-60 dark:border-white/10 dark:text-zinc-500"
          >
            <Video className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="ml-auto h-12 w-1/2" />
            <Skeleton className="h-12 w-3/5" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-200"
          >
            {error}
          </div>
        ) : (
          <>
            {nextCursor && (
              <div className="flex justify-center pb-2">
                <GlowButton
                  variant="secondary"
                  size="sm"
                  loading={loadingOlder}
                  onClick={() => void handleLoadOlder()}
                >
                  Load older messages
                </GlowButton>
              </div>
            )}

            {messages.length === 0 ? (
              <div className="flex h-full min-h-[240px] items-center justify-center text-center">
                <p className="text-sm text-slate-500 dark:text-zinc-400">
                  No messages yet. Say hello below!
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.senderId === user.id;
                const msgTime = new Date(msg.createdAt).getTime();
                const isReadByPeer =
                  isOwn && otherMembersLastRead.some((readTime) => readTime >= msgTime);
                const grouped = groupReactions(msg.reactions, user.id);

                return (
                  <div
                    key={msg.id}
                    className={cn("group flex flex-col", isOwn ? "items-end" : "items-start")}
                  >
                    {!isOwn && conversation?.type === "GROUP" && msg.sender && (
                      <span className="mb-1 px-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        {msg.sender.name}
                      </span>
                    )}

                    <div
                      className={cn(
                        "relative max-w-[82%] rounded-2xl px-3.5 py-2.5 sm:max-w-[70%]",
                        isOwn
                          ? "bg-[#8B5CF6] text-white"
                          : "border border-slate-900/8 bg-white text-slate-900 dark:border-white/[0.08] dark:bg-[#131322] dark:text-zinc-100",
                      )}
                    >
                      {msg.replyTo && (
                        <div
                          className={cn(
                            "mb-2 rounded-xl border-l-2 px-2.5 py-1.5 text-xs",
                            isOwn
                              ? "border-white/60 bg-white/15 text-white/90"
                              : "border-[#8B5CF6] bg-slate-900/[0.04] text-slate-600 dark:bg-white/[0.04] dark:text-zinc-300",
                          )}
                        >
                          {msg.replyTo.deletedAt
                            ? "Deleted message"
                            : (msg.replyTo.body ?? "Attachment")}
                        </div>
                      )}

                      {msg.deletedAt ? (
                        <p className="italic opacity-75 text-sm">This message was deleted</p>
                      ) : (
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                          {msg.body}
                        </p>
                      )}

                      <div
                        className={cn(
                          "mt-1 flex items-center justify-end gap-1.5 text-[10px]",
                          isOwn ? "text-white/75" : "text-slate-400 dark:text-zinc-500",
                        )}
                      >
                        {msg.editedAt && !msg.deletedAt && <span>edited</span>}
                        <span>{formatMessageTime(msg.createdAt)}</span>
                        {isOwn &&
                          (isReadByPeer ? (
                            <CheckCheck className="h-3.5 w-3.5" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          ))}
                      </div>
                    </div>

                    {/* Reaction pills */}
                    {grouped.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1 px-1">
                        {grouped.map((r) => (
                          <button
                            key={r.emoji}
                            type="button"
                            onClick={() => void handleToggleReaction(msg.id, r.emoji)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                              r.mine
                                ? "border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#8B5CF6]"
                                : "border-slate-900/10 bg-white text-slate-700 dark:border-white/10 dark:bg-[#131322] dark:text-zinc-300",
                            )}
                          >
                            <span>{r.emoji}</span>
                            <span>{r.count}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Hover action strip */}
                    {!msg.deletedAt && (
                      <div className="mt-1 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        {QUICK_REACTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => void handleToggleReaction(msg.id, emoji)}
                            className="rounded-lg px-1.5 py-0.5 text-xs hover:bg-slate-900/5 dark:hover:bg-white/10"
                          >
                            {emoji}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsg(null);
                            setReplyTo(msg);
                          }}
                          aria-label="Reply"
                          className="rounded-lg p-1 text-slate-500 hover:bg-slate-900/5 dark:text-zinc-400 dark:hover:bg-white/10"
                        >
                          <Reply className="h-3.5 w-3.5" />
                        </button>
                        {isOwn && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyTo(null);
                                setEditingMsg(msg);
                                setDraft(msg.body ?? "");
                              }}
                              aria-label="Edit message"
                              className="rounded-lg p-1 text-slate-500 hover:bg-slate-900/5 dark:text-zinc-400 dark:hover:bg-white/10"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(msg.id)}
                              aria-label="Delete message"
                              className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Composer */}
      <footer className="border-t border-slate-900/[0.08] bg-white/80 px-4 py-3 dark:border-white/[0.07] dark:bg-[#0B0B14]/85 sm:px-6">
        {(replyTo || editingMsg) && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/8 px-3 py-2 text-xs">
            <div className="min-w-0">
              <span className="font-semibold text-[#8B5CF6]">
                {editingMsg
                  ? "Editing message"
                  : `Replying to ${replyTo?.sender?.name ?? "message"}`}
              </span>
              <p className="truncate text-slate-600 dark:text-zinc-400">
                {(editingMsg ?? replyTo)?.body}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setReplyTo(null);
                setEditingMsg(null);
                if (editingMsg) setDraft("");
              }}
              aria-label="Cancel reply or edit"
              className="rounded-lg p-1 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="relative flex items-end gap-2">
          <button
            type="button"
            onClick={() => setEmojiMenuOpen((v) => !v)}
            aria-label="Insert emoji"
            className="rounded-xl border border-slate-900/10 p-2.5 text-slate-500 transition-colors hover:bg-slate-900/5 dark:border-white/10 dark:text-zinc-400 dark:hover:bg-white/[0.06]"
          >
            <Smile className="h-4 w-4" />
          </button>

          {emojiMenuOpen && (
            <div className="absolute bottom-14 left-0 z-30 flex flex-wrap gap-1 rounded-2xl border border-slate-900/10 bg-white p-2 shadow-lg dark:border-white/10 dark:bg-[#131322]">
              {PICKER_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setDraft((prev) => `${prev}${emoji}`)}
                  className="rounded-lg p-1.5 text-base hover:bg-slate-900/5 dark:hover:bg-white/10"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          <textarea
            rows={1}
            value={draft}
            onChange={(e) => handleDraftChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write a message..."
            className="max-h-36 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-900/10 bg-slate-900/[0.03] px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#8B5CF6]/50 focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-zinc-500"
          />

          <GlowButton
            type="button"
            variant="primary"
            size="md"
            loading={sending}
            disabled={!draft.trim()}
            onClick={() => void handleSubmit()}
            aria-label="Send message"
          >
            <SendHorizontal className="h-4 w-4" />
          </GlowButton>
        </div>
      </footer>
    </div>
  );
}
