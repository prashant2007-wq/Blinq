"use client";

import { CheckCheck, Clock, Paperclip, Pause, Play, Reply, Send, Smile, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";
import { gsap, useGSAP } from "@/lib/gsap";

interface ChatItem {
  id: string;
  sender: "them" | "me";
  author: string;
  text?: string;
  replyTo?: string;
  voice?: { duration: string; seconds: number };
  file?: { name: string; size: string };
  time: string;
  read?: boolean;
  reaction?: { emoji: string; count: number; reacted: boolean };
}

interface ConversationData {
  id: string;
  name: string;
  subtitle: string;
  online: boolean;
  disappear: "Off" | "30s" | "5m" | "24h";
  items: ChatItem[];
}

const INITIAL_CONVERSATIONS: ConversationData[] = [
  {
    id: "maya",
    name: "Maya Lin",
    subtitle: "Online • Typing indicator ready",
    online: true,
    disappear: "5m",
    items: [
      {
        id: "m1",
        sender: "them",
        author: "Maya Lin",
        text: "Sent over the studio deck PDF and a quick voice summary.",
        time: "10:12 AM",
        reaction: { emoji: "💜", count: 1, reacted: true },
      },
      {
        id: "m2",
        sender: "them",
        author: "Maya Lin",
        file: { name: "Blinq-Pitch-v4.pdf", size: "2.4 MB" },
        time: "10:12 AM",
      },
      {
        id: "m3",
        sender: "them",
        author: "Maya Lin",
        voice: { duration: "0:18", seconds: 18 },
        time: "10:13 AM",
      },
      {
        id: "m4",
        sender: "me",
        author: "You",
        replyTo: "Sent over the studio deck PDF and a quick voice summary.",
        text: "Listening now — looks crisp in light mode too.",
        time: "10:14 AM",
        read: true,
      },
    ],
  },
  {
    id: "trip",
    name: "Weekend Group",
    subtitle: "5 members • Group chat",
    online: true,
    disappear: "24h",
    items: [
      {
        id: "g1",
        sender: "them",
        author: "Samir",
        text: "Flight lands at 6:30 PM. Drop pins when you reach the terminal.",
        time: "09:40 AM",
        reaction: { emoji: "👍", count: 3, reacted: true },
      },
      {
        id: "g2",
        sender: "me",
        author: "You",
        text: "Already near Gate 4 — ping me on voice if traffic slows you down.",
        time: "09:44 AM",
        read: true,
      },
    ],
  },
];

const TIMER_OPTIONS: Array<ConversationData["disappear"]> = ["Off", "30s", "5m", "24h"];

/** Interactive product screen showcasing 1:1/group messaging, voice notes, replies, and timers. */
export function MessagingShowcase() {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const [conversations, setConversations] = useState<ConversationData[]>(INITIAL_CONVERSATIONS);
  const [activeId, setActiveId] = useState<string>("maya");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [draft, setDraft] = useState<string>("");
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [voiceProgress, setVoiceProgress] = useState<number>(0);

  const active = conversations.find((c) => c.id === activeId) ?? conversations[0]!;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-gsap-copy]", {
          y: 22,
          opacity: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 82%",
            once: true,
          },
        });
        gsap.from("[data-gsap-card]", {
          y: 34,
          scale: 0.985,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
            once: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  useEffect(() => {
    if (!playingVoiceId) {
      setVoiceProgress(0);
      return;
    }

    let isVisible = true;
    const section = sectionRef.current;
    const observer = section
      ? new IntersectionObserver(
          (entries) => {
            isVisible = entries[0]?.isIntersecting ?? false;
            if (!isVisible) setPlayingVoiceId(null);
          },
          { threshold: 0.05 },
        )
      : null;

    if (section && observer) observer.observe(section);

    const interval = window.setInterval(() => {
      if (!isVisible) return;
      setVoiceProgress((prev) => {
        if (prev >= 1) {
          setPlayingVoiceId(null);
          return 0;
        }
        return prev + (reducedMotion ? 0.25 : 0.05);
      });
    }, 150);

    return () => {
      observer?.disconnect();
      window.clearInterval(interval);
    };
  }, [playingVoiceId, reducedMotion]);

  const setDisappearTimer = (timer: ConversationData["disappear"]) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === active.id ? { ...c, disappear: timer } : c)),
    );
  };

  const toggleReaction = (msgId: string) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === active.id
          ? {
              ...c,
              items: c.items.map((item) => {
                if (item.id !== msgId) return item;
                if (!item.reaction) {
                  return { ...item, reaction: { emoji: "💜", count: 1, reacted: true } };
                }
                const next = !item.reaction.reacted;
                return {
                  ...item,
                  reaction: {
                    ...item.reaction,
                    reacted: next,
                    count: next ? item.reaction.count + 1 : Math.max(0, item.reaction.count - 1),
                  },
                };
              }),
            }
          : c,
      ),
    );
  };

  const handleSend = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    setConversations((prev) =>
      prev.map((c) =>
        c.id === active.id
          ? {
              ...c,
              items: [
                ...c.items,
                {
                  id: `msg-${Date.now()}`,
                  sender: "me",
                  author: "You",
                  text: trimmed,
                  replyTo: replyingTo ?? undefined,
                  time: "Just now",
                  read: true,
                },
              ],
            }
          : c,
      ),
    );
    setDraft("");
    setReplyingTo(null);
  };

  return (
    <section
      id="messaging"
      ref={sectionRef}
      className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="grid items-center gap-12 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <p
            data-gsap-copy
            className="text-xs font-semibold uppercase tracking-widest text-[#8B5CF6]"
          >
            Messaging
          </p>
          <h2
            data-gsap-copy
            className="text-3xl font-semibold leading-tight tracking-[-0.03em] text-slate-950 dark:text-white sm:text-4xl"
          >
            Every thread stays fast and structured.
          </h2>
          <p
            data-gsap-copy
            className="text-sm leading-relaxed text-slate-600 dark:text-zinc-400 sm:text-base"
          >
            Switch between 1:1 chats and groups, reply inline, play voice notes, attach files, and
            set disappearing timers per conversation.
          </p>

          <div data-gsap-copy className="space-y-2 pt-2">
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-500">
              Disappearing timer in this thread
            </p>
            <div className="inline-flex rounded-xl border border-slate-900/10 bg-white p-1 dark:border-white/[0.08] dark:bg-[#0D0D16]">
              {TIMER_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setDisappearTimer(option)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                    active.disappear === option
                      ? "bg-[#8B5CF6] text-white"
                      : "text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div data-gsap-card className="lg:col-span-8">
          <div className="overflow-hidden rounded-3xl border border-slate-900/10 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.08)] dark:border-white/[0.08] dark:bg-[#0D0D16] dark:shadow-[0_24px_70px_rgba(0,0,0,0.5)]">
            <div className="grid sm:grid-cols-12">
              {/* Conversation list */}
              <div className="border-b border-slate-900/[0.07] bg-slate-50/70 p-3 dark:border-white/[0.06] dark:bg-[#090910] sm:col-span-4 sm:border-b-0 sm:border-r">
                <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Conversations
                </p>
                <div className="space-y-1">
                  {conversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        setActiveId(conv.id);
                        setReplyingTo(null);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors",
                        conv.id === active.id
                          ? "bg-white shadow-sm dark:bg-white/[0.07]"
                          : "hover:bg-white/60 dark:hover:bg-white/[0.03]",
                      )}
                    >
                      <Avatar name={conv.name} size="sm" online={conv.online} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-950 dark:text-white">
                          {conv.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                          Timer: {conv.disappear}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Message thread */}
              <div className="flex flex-col justify-between sm:col-span-8">
                <div className="flex items-center justify-between border-b border-slate-900/[0.07] px-4 py-3.5 dark:border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={active.name} size="sm" online={active.online} />
                    <div>
                      <p className="text-sm font-semibold text-slate-950 dark:text-white">
                        {active.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {active.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 px-2.5 py-1 text-[11px] font-medium text-[#8B5CF6]">
                    <Clock className="h-3 w-3" />
                    {active.disappear === "Off" ? "Timer Off" : `Expires ${active.disappear}`}
                  </span>
                </div>

                <div className="max-h-[340px] space-y-3 overflow-y-auto p-4">
                  {active.items.map((item) => {
                    const isMe = item.sender === "me";
                    const isPlaying = playingVoiceId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={cn("flex flex-col", isMe ? "items-end" : "items-start")}
                      >
                        <div className="group max-w-[85%]">
                          {item.replyTo && (
                            <div className="mb-1 rounded-lg border-l-2 border-[#8B5CF6] bg-slate-100 px-2.5 py-1 text-[11px] text-slate-500 dark:bg-white/[0.04] dark:text-zinc-400">
                              {item.replyTo}
                            </div>
                          )}

                          <div
                            className={cn(
                              "rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                              isMe
                                ? "rounded-br-sm bg-[#8B5CF6] text-white"
                                : "rounded-bl-sm border border-slate-900/[0.08] bg-slate-50 text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-200",
                            )}
                          >
                            {item.file && (
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#8B5CF6]/15 text-[#8B5CF6]">
                                  <Paperclip className="h-4 w-4" />
                                </span>
                                <div>
                                  <p className="font-medium">{item.file.name}</p>
                                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                                    {item.file.size}
                                  </p>
                                </div>
                              </div>
                            )}

                            {item.voice && (
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPlayingVoiceId((prev) => (prev === item.id ? null : item.id))
                                  }
                                  aria-label={isPlaying ? "Pause voice note" : "Play voice note"}
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8B5CF6] text-white"
                                >
                                  {isPlaying ? (
                                    <Pause className="h-3.5 w-3.5" />
                                  ) : (
                                    <Play className="h-3.5 w-3.5" />
                                  )}
                                </button>
                                <div className="relative h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                                  <div
                                    className="h-full origin-left bg-[#8B5CF6] transition-transform duration-150"
                                    style={{
                                      transform: `scaleX(${isPlaying ? Math.max(0.12, voiceProgress) : 0.08})`,
                                    }}
                                  />
                                </div>
                                <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                                  {item.voice.duration}
                                </span>
                              </div>
                            )}

                            {item.text && <p>{item.text}</p>}
                          </div>

                          <div
                            className={cn(
                              "mt-1 flex items-center gap-2 text-[10px]",
                              isMe ? "justify-end" : "justify-start",
                            )}
                          >
                            <span className="text-slate-400 dark:text-zinc-500">{item.time}</span>
                            {isMe && item.read && (
                              <CheckCheck className="h-3 w-3 text-[#8B5CF6]" aria-label="Read" />
                            )}
                            {item.text && (
                              <button
                                type="button"
                                onClick={() => setReplyingTo(item.text ?? null)}
                                className="inline-flex items-center gap-0.5 text-slate-400 opacity-0 transition-opacity hover:text-slate-900 group-hover:opacity-100 dark:text-zinc-500 dark:hover:text-white"
                              >
                                <Reply className="h-3 w-3" />
                                Reply
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleReaction(item.id)}
                              aria-label="Toggle reaction"
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 transition-colors",
                                item.reaction && item.reaction.count > 0
                                  ? "border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#8B5CF6]"
                                  : "border-transparent text-slate-400 opacity-0 group-hover:opacity-100 dark:text-zinc-500",
                              )}
                            >
                              {item.reaction && item.reaction.count > 0 ? (
                                <>
                                  <span>{item.reaction.emoji}</span>
                                  <span>{item.reaction.count}</span>
                                </>
                              ) : (
                                <Smile className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-900/[0.07] p-3 dark:border-white/[0.06]">
                  {replyingTo && (
                    <div className="mb-2 flex items-center justify-between rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] text-slate-600 dark:bg-white/[0.05] dark:text-zinc-300">
                      <span className="truncate">Replying to: {replyingTo}</span>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        aria-label="Cancel reply"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  <form onSubmit={handleSend} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Message ${active.name}...`}
                      aria-label={`Message ${active.name}`}
                      className="h-10 flex-1 rounded-xl border border-slate-900/10 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none dark:border-white/[0.08] dark:bg-[#07070F] dark:text-white dark:placeholder:text-zinc-500"
                    />
                    <button
                      type="submit"
                      aria-label="Send message"
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6] text-white transition-colors hover:bg-[#7C3AED]"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
