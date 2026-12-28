"use client";

import { Mic, MicOff, Phone, PhoneOff, Send, Smile, Video, VideoOff, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";

interface PreviewMessage {
  id: string;
  sender: "them" | "me";
  author?: string;
  text?: string;
  voiceDuration?: string;
  time: string;
  reaction?: { emoji: string; count: number; reacted: boolean };
}

interface PreviewThread {
  id: string;
  name: string;
  handle: string;
  online: boolean;
  isGroup?: boolean;
  messages: PreviewMessage[];
}

const INITIAL_THREADS: PreviewThread[] = [
  {
    id: "maya",
    name: "Maya Lin",
    handle: "@mayalin",
    online: true,
    messages: [
      {
        id: "m1",
        sender: "them",
        text: "Pushed the updated call layout. Want to test audio levels before 12?",
        time: "10:18 AM",
        reaction: { emoji: "👍", count: 1, reacted: true },
      },
      {
        id: "m2",
        sender: "me",
        text: "Sounds good — hopping in now.",
        time: "10:19 AM",
      },
      {
        id: "m3",
        sender: "them",
        voiceDuration: "0:14",
        time: "10:20 AM",
      },
    ],
  },
  {
    id: "design",
    name: "Design Sync",
    handle: "4 members",
    online: true,
    isGroup: true,
    messages: [
      {
        id: "d1",
        sender: "them",
        author: "Liam",
        text: "Uploaded the dark mode spacing specs to the shared folder.",
        time: "09:42 AM",
      },
      {
        id: "d2",
        sender: "me",
        text: "Got it, reviewing the typography scale right now.",
        time: "09:45 AM",
        reaction: { emoji: "🔥", count: 2, reacted: false },
      },
    ],
  },
  {
    id: "liam",
    name: "Liam Patel",
    handle: "@liamp",
    online: false,
    messages: [
      {
        id: "l1",
        sender: "them",
        text: "Catch you on the evening call once the build finishes.",
        time: "Yesterday",
      },
    ],
  },
];

const CALL_LOOKS = [
  { id: "natural", label: "Natural", filter: "none" },
  { id: "violet", label: "Violet", filter: "contrast(1.06) saturate(1.18) hue-rotate(-14deg)" },
  { id: "mono", label: "Mono", filter: "grayscale(1) contrast(1.12)" },
] as const;

/** Interactive Blinq desktop preview with smooth 3D cursor tilt (transform-only, paused off-screen). */
export function HeroPreview() {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const [threads, setThreads] = useState<PreviewThread[]>(INITIAL_THREADS);
  const [activeId, setActiveId] = useState<string>("maya");
  const [draft, setDraft] = useState("");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [inCall, setInCall] = useState(true);
  const [callLookId, setCallLookId] = useState<(typeof CALL_LOOKS)[number]["id"]>("natural");

  const activeThread = threads.find((t) => t.id === activeId) ?? threads[0]!;
  const activeLook = CALL_LOOKS.find((l) => l.id === callLookId) ?? CALL_LOOKS[0];

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const card = cardRef.current;
    if (!wrapper || !card || reducedMotion) return;

    let isVisible = true;
    let rafId: number | null = null;
    let targetRx = 0;
    let targetRy = 0;
    let currentRx = 0;
    let currentRy = 0;

    const applyTransform = () => {
      rafId = null;
      if (!isVisible) return;
      currentRx += (targetRx - currentRx) * 0.12;
      currentRy += (targetRy - currentRy) * 0.12;
      card.style.transform = `perspective(1200px) rotateX(${currentRx.toFixed(2)}deg) rotateY(${currentRy.toFixed(2)}deg)`;

      if (Math.abs(targetRx - currentRx) > 0.02 || Math.abs(targetRy - currentRy) > 0.02) {
        rafId = requestAnimationFrame(applyTransform);
      }
    };

    const scheduleFrame = () => {
      if (rafId === null && isVisible) {
        rafId = requestAnimationFrame(applyTransform);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
        if (!isVisible && rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(wrapper);

    const handlePointerMove = (event: PointerEvent) => {
      if (!isVisible || event.pointerType !== "mouse") return;
      const rect = wrapper.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      targetRy = nx * 6;
      targetRx = -ny * 5;
      scheduleFrame();
    };

    const handlePointerLeave = () => {
      targetRx = 0;
      targetRy = 0;
      scheduleFrame();
    };

    wrapper.addEventListener("pointermove", handlePointerMove, { passive: true });
    wrapper.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      observer.disconnect();
      wrapper.removeEventListener("pointermove", handlePointerMove);
      wrapper.removeEventListener("pointerleave", handlePointerLeave);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const handleSendMessage = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    setThreads((prev) =>
      prev.map((thread) =>
        thread.id === activeThread.id
          ? {
              ...thread,
              messages: [
                ...thread.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: "me",
                  text: trimmed,
                  time: "Just now",
                },
              ],
            }
          : thread,
      ),
    );
    setDraft("");
  };

  const toggleReaction = (messageId: string) => {
    setThreads((prev) =>
      prev.map((thread) =>
        thread.id === activeThread.id
          ? {
              ...thread,
              messages: thread.messages.map((msg) => {
                if (msg.id !== messageId) return msg;
                if (!msg.reaction) {
                  return { ...msg, reaction: { emoji: "👍", count: 1, reacted: true } };
                }
                const nextReacted = !msg.reaction.reacted;
                return {
                  ...msg,
                  reaction: {
                    ...msg.reaction,
                    reacted: nextReacted,
                    count: nextReacted
                      ? msg.reaction.count + 1
                      : Math.max(0, msg.reaction.count - 1),
                  },
                };
              }),
            }
          : thread,
      ),
    );
  };

  return (
    <div ref={wrapperRef} className="w-full py-2">
      <div
        ref={cardRef}
        className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0B0B14]/90 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-md will-change-transform"
      >
        {/* Top window chrome */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="ml-2 font-mono text-[11px] text-zinc-500">blinq.app</span>
          </div>
          <span className="text-[11px] text-zinc-500">Interactive preview</span>
        </div>

        <div className="grid min-h-[400px] md:grid-cols-12">
          {/* Conversations sidebar */}
          <aside className="hidden border-r border-white/[0.07] bg-[#090910] p-3 md:col-span-3 md:block">
            <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Chats
            </p>
            <div className="space-y-1">
              {threads.map((thread) => {
                const isActive = thread.id === activeThread.id;
                const last = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => setActiveId(thread.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                      isActive
                        ? "bg-white/[0.07] text-white"
                        : "text-zinc-400 hover:bg-white/[0.03]",
                    )}
                  >
                    <Avatar name={thread.name} size="sm" online={thread.online} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-white">{thread.name}</p>
                      <p className="truncate text-[11px] text-zinc-500">
                        {last?.text ??
                          (last?.voiceDuration ? `Voice note (${last.voiceDuration})` : "")}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active chat thread */}
          <div className="flex flex-col justify-between md:col-span-5">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Avatar name={activeThread.name} size="sm" online={activeThread.online} />
                <div>
                  <p className="text-sm font-medium text-white">{activeThread.name}</p>
                  <p className="text-[11px] text-zinc-500">
                    {activeThread.online ? "Online" : "Offline"} • {activeThread.handle}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setInCall(true)}
                  aria-label="Start voice call"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <Phone className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setInCall((prev) => !prev)}
                  aria-label="Toggle video call preview"
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg border transition-colors",
                    inCall
                      ? "border-[#8B5CF6]/50 bg-[#8B5CF6]/20 text-violet-200"
                      : "border-white/10 text-zinc-300 hover:bg-white/[0.06]",
                  )}
                >
                  <Video className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 p-4">
              {activeThread.messages.map((msg) => {
                const isMe = msg.sender === "me";
                return (
                  <div
                    key={msg.id}
                    className={cn("flex flex-col", isMe ? "items-end" : "items-start")}
                  >
                    {msg.author && !isMe && (
                      <span className="mb-1 text-[11px] text-zinc-500">{msg.author}</span>
                    )}
                    <div className="group relative max-w-[85%]">
                      <div
                        className={cn(
                          "rounded-2xl px-3.5 py-2 text-xs leading-relaxed",
                          isMe
                            ? "rounded-br-sm bg-[#8B5CF6] text-white"
                            : "rounded-bl-sm border border-white/[0.08] bg-white/[0.04] text-zinc-200",
                        )}
                      >
                        {msg.voiceDuration ? (
                          <div className="flex items-center gap-2.5 py-0.5">
                            <Volume2 className="h-3.5 w-3.5 text-violet-300" />
                            <div className="flex items-center gap-0.5">
                              {[8, 14, 10, 16, 12, 7, 13, 9, 11].map((h, idx) => (
                                <span
                                  key={idx}
                                  className="w-0.5 rounded-full bg-zinc-400"
                                  style={{ height: `${h}px` }}
                                />
                              ))}
                            </div>
                            <span className="font-mono text-[11px] text-zinc-400">
                              {msg.voiceDuration}
                            </span>
                          </div>
                        ) : (
                          msg.text
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleReaction(msg.id)}
                        aria-label="Toggle message reaction"
                        className={cn(
                          "mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] transition-colors",
                          msg.reaction && msg.reaction.count > 0
                            ? "border-violet-500/35 bg-violet-500/15 text-violet-200"
                            : "border-transparent text-zinc-600 opacity-0 hover:border-white/10 hover:text-zinc-300 group-hover:opacity-100",
                        )}
                      >
                        {msg.reaction && msg.reaction.count > 0 ? (
                          <>
                            <span>{msg.reaction.emoji}</span>
                            <span>{msg.reaction.count}</span>
                          </>
                        ) : (
                          <Smile className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex items-center gap-2 border-t border-white/[0.07] p-3"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Message ${activeThread.name}...`}
                aria-label={`Message ${activeThread.name}`}
                className="h-9 flex-1 rounded-xl border border-white/[0.08] bg-[#07070F] px-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#8B5CF6] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send preview message"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5CF6] text-white transition-colors hover:bg-[#7C3AED]"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          {/* Docked video call pane */}
          <div className="flex flex-col justify-between border-t border-white/[0.07] bg-[#080810] p-4 md:col-span-4 md:border-l md:border-t-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={cn("h-2 w-2 rounded-full", inCall ? "bg-emerald-400" : "bg-zinc-600")}
                />
                <span className="text-xs font-medium text-white">
                  {inCall ? "Call active" : "Call paused"}
                </span>
              </div>
              <span className="font-mono text-[11px] text-zinc-500">
                {inCall ? "04:18" : "00:00"}
              </span>
            </div>

            <div
              className="relative my-3 flex aspect-[4/3] flex-col items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-[#11111D]"
              style={{ filter: activeLook.filter }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex select-none items-center justify-center -rotate-12 font-mono text-xs tracking-widest text-white/[0.08]"
              >
                @prashant
              </span>
              {inCall && camOn ? (
                <>
                  <Avatar name={activeThread.name} size="lg" online={activeThread.online} />
                  <p className="mt-2.5 text-xs font-medium text-white">{activeThread.name}</p>
                  <p className="text-[11px] text-zinc-400">{activeLook.label} look</p>
                </>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-zinc-500">
                  <VideoOff className="h-5 w-5" />
                  <span className="text-xs">{inCall ? "Camera off" : "Rejoin call"}</span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-1">
                {CALL_LOOKS.map((look) => (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => setCallLookId(look.id)}
                    className={cn(
                      "flex-1 rounded-lg border py-1 text-[11px] font-medium transition-colors",
                      callLookId === look.id
                        ? "border-[#8B5CF6]/60 bg-[#8B5CF6]/15 text-violet-200"
                        : "border-white/[0.08] text-zinc-400 hover:text-white",
                    )}
                  >
                    {look.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setMicOn((prev) => !prev)}
                  aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
                    micOn
                      ? "border-white/10 bg-white/[0.04] text-white"
                      : "border-rose-500/40 bg-rose-500/15 text-rose-200",
                  )}
                >
                  {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOn((prev) => !prev)}
                  aria-label={camOn ? "Turn camera off" : "Turn camera on"}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
                    camOn
                      ? "border-white/10 bg-white/[0.04] text-white"
                      : "border-rose-500/40 bg-rose-500/15 text-rose-200",
                  )}
                >
                  {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setInCall((prev) => !prev)}
                  aria-label={inCall ? "End preview call" : "Start preview call"}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
                    inCall
                      ? "bg-rose-500/85 text-white hover:bg-rose-500"
                      : "bg-[#8B5CF6] text-white hover:bg-[#7C3AED]",
                  )}
                >
                  {inCall ? <PhoneOff className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
