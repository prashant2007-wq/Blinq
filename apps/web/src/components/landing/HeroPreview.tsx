"use client";

import {
  Hand,
  Home,
  LayoutGrid,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Pin,
  Rows3,
  Send,
  Settings,
  Smile,
  Sparkles,
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";

interface ParticipantItem {
  id: string;
  name: string;
  role?: string;
  speaking: boolean;
  micOn: boolean;
  camOn: boolean;
  backdrop: string;
}

interface RoomChatMessage {
  id: string;
  author: string;
  isMe: boolean;
  text: string;
  time: string;
  reaction?: { emoji: string; count: number; reacted: boolean };
}

const INITIAL_PARTICIPANTS: ParticipantItem[] = [
  {
    id: "david",
    name: "David Chen",
    speaking: true,
    micOn: true,
    camOn: true,
    backdrop: "from-violet-600/30 via-slate-800 to-slate-950",
  },
  {
    id: "you",
    name: "Prashant (You)",
    role: "Host",
    speaking: true,
    micOn: true,
    camOn: true,
    backdrop: "from-indigo-600/25 via-slate-800 to-slate-950",
  },
  {
    id: "liam",
    name: "Liam Patel",
    speaking: false,
    micOn: false,
    camOn: true,
    backdrop: "from-slate-700/40 via-slate-800 to-slate-950",
  },
  {
    id: "grace",
    name: "Grace Kim",
    speaking: false,
    micOn: false,
    camOn: false,
    backdrop: "from-zinc-700/40 via-slate-900 to-slate-950",
  },
];

const INITIAL_CHAT: RoomChatMessage[] = [
  {
    id: "c1",
    author: "Prashant (You)",
    isMe: true,
    text: "Morning everyone — sharing the updated sprint scope.",
    time: "4m",
  },
  {
    id: "c2",
    author: "Grace Kim",
    isMe: false,
    text: "Audio is crystal clear today.",
    time: "2m",
    reaction: { emoji: "💜", count: 2, reacted: true },
  },
  {
    id: "c3",
    author: "Liam Patel",
    isMe: false,
    text: "Ready whenever you want to switch to grid view.",
    time: "1m",
    reaction: { emoji: "👍", count: 1, reacted: false },
  },
];

const VIDEO_LOOKS = [
  { id: "natural", label: "Natural", filter: "none" },
  { id: "violet", label: "Violet", filter: "contrast(1.06) saturate(1.18) hue-rotate(-14deg)" },
  { id: "warm", label: "Warm", filter: "sepia(0.18) contrast(1.05) saturate(1.1)" },
  { id: "mono", label: "Mono", filter: "grayscale(1) contrast(1.12)" },
] as const;

function VoiceBars({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      <span
        className={cn(
          "h-2.5 w-0.5 rounded-full transition-transform",
          active ? "bg-violet-400" : "bg-slate-400/50 dark:bg-zinc-600",
        )}
      />
      <span
        className={cn(
          "h-3.5 w-0.5 rounded-full transition-transform",
          active ? "bg-violet-400" : "bg-slate-400/50 dark:bg-zinc-600",
        )}
      />
      <span
        className={cn(
          "h-2 w-0.5 rounded-full transition-transform",
          active ? "bg-violet-400" : "bg-slate-400/50 dark:bg-zinc-600",
        )}
      />
    </span>
  );
}

/** Interactive dual-theme Blinq call and chat workspace preview with 3D cursor tilt. */
export function HeroPreview() {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const [participants, setParticipants] = useState<ParticipantItem[]>(INITIAL_PARTICIPANTS);
  const [pinnedId, setPinnedId] = useState<string>("david");
  const [layoutMode, setLayoutMode] = useState<"speaker" | "grid">("speaker");
  const [lookIndex, setLookIndex] = useState<number>(0);
  const [handRaised, setHandRaised] = useState<boolean>(false);
  const [callActive, setCallActive] = useState<boolean>(true);
  const [messages, setMessages] = useState<RoomChatMessage[]>(INITIAL_CHAT);
  const [draft, setDraft] = useState<string>("");

  const self = participants.find((p) => p.id === "you") ?? participants[1]!;
  const pinned = participants.find((p) => p.id === pinnedId) ?? participants[0]!;
  const secondary = participants.filter((p) => p.id !== pinned.id);
  const activeLook = VIDEO_LOOKS[lookIndex] ?? VIDEO_LOOKS[0];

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
      card.style.transform = `perspective(1400px) rotateX(${currentRx.toFixed(2)}deg) rotateY(${currentRy.toFixed(2)}deg)`;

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
      targetRy = nx * 5.5;
      targetRx = -ny * 4.5;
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

  const toggleSelfMic = () => {
    setParticipants((prev) =>
      prev.map((p) => (p.id === "you" ? { ...p, micOn: !p.micOn, speaking: !p.micOn } : p)),
    );
  };

  const toggleSelfCam = () => {
    setParticipants((prev) => prev.map((p) => (p.id === "you" ? { ...p, camOn: !p.camOn } : p)));
  };

  const cycleLook = () => {
    setLookIndex((prev) => (prev + 1) % VIDEO_LOOKS.length);
  };

  const handleSendMessage = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        author: "Prashant (You)",
        isMe: true,
        text: trimmed,
        time: "now",
      },
    ]);
    setDraft("");
  };

  const toggleReaction = (messageId: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId) return msg;
        if (!msg.reaction) {
          return { ...msg, reaction: { emoji: "💜", count: 1, reacted: true } };
        }
        const nextReacted = !msg.reaction.reacted;
        return {
          ...msg,
          reaction: {
            ...msg.reaction,
            reacted: nextReacted,
            count: nextReacted ? msg.reaction.count + 1 : Math.max(0, msg.reaction.count - 1),
          },
        };
      }),
    );
  };

  return (
    <div ref={wrapperRef} className="w-full py-2">
      <div
        ref={cardRef}
        className="overflow-hidden rounded-3xl border border-slate-900/10 bg-white/95 shadow-[0_24px_70px_rgba(15,23,42,0.12)] backdrop-blur-md will-change-transform dark:border-white/[0.08] dark:bg-[#0B0B14]/90 dark:shadow-[0_28px_80px_rgba(0,0,0,0.65)]"
      >
        <div className="grid lg:grid-cols-12">
          {/* Left vertical navigation rail */}
          <div className="hidden flex-col items-center justify-between border-r border-slate-900/[0.07] bg-slate-50/70 py-5 dark:border-white/[0.06] dark:bg-[#090910] lg:col-span-1 lg:flex">
            <div className="flex flex-col items-center gap-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5CF6] text-xs font-bold text-white">
                B
              </span>
              <div className="flex flex-col items-center gap-2">
                {[
                  { icon: Home, label: "Home", active: false },
                  { icon: Video, label: "Call room", active: true },
                  { icon: MessageSquare, label: "Messages", active: false },
                  { icon: Users, label: "Contacts", active: false },
                  { icon: Settings, label: "Settings", active: false },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <span
                      key={item.label}
                      title={item.label}
                      className={cn(
                        "relative flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
                        item.active
                          ? "bg-[#8B5CF6]/15 text-[#8B5CF6]"
                          : "text-slate-400 dark:text-zinc-500",
                      )}
                    >
                      {item.active && (
                        <span className="absolute -right-[19px] h-5 w-1 rounded-l-full bg-[#8B5CF6]" />
                      )}
                      <Icon className="h-4 w-4" />
                    </span>
                  );
                })}
              </div>
            </div>
            <Avatar name="Prashant" size="sm" online />
          </div>

          {/* Center call stage */}
          <div className="flex flex-col justify-between p-4 sm:p-5 lg:col-span-7">
            {/* Stage header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/[0.07] pb-3.5 dark:border-white/[0.06]">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-semibold tracking-tight text-slate-950 dark:text-white">
                    Design Sync
                  </h2>
                  <span className="rounded-full bg-[#8B5CF6]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#8B5CF6]">
                    Group Call
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                  {participants.length} participants • {activeLook.label} filter
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
                  {callActive ? "00:24:18" : "Paused"}
                </span>
                <div className="inline-flex rounded-xl border border-slate-900/10 bg-slate-100/80 p-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
                  <button
                    type="button"
                    onClick={() => setLayoutMode("speaker")}
                    aria-label="Speaker spotlight layout"
                    aria-pressed={layoutMode === "speaker"}
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
                      layoutMode === "speaker"
                        ? "bg-[#8B5CF6] text-white"
                        : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white",
                    )}
                  >
                    <Rows3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutMode("grid")}
                    aria-label="Grid layout"
                    aria-pressed={layoutMode === "grid"}
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
                      layoutMode === "grid"
                        ? "bg-[#8B5CF6] text-white"
                        : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white",
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Video tiles stage (no watermarks) */}
            {callActive ? (
              layoutMode === "speaker" ? (
                <div className="my-4 space-y-3">
                  {/* Featured speaker tile */}
                  <div
                    className={cn(
                      "relative flex aspect-[16/9] items-center justify-center overflow-hidden rounded-2xl border border-slate-900/10 bg-gradient-to-br dark:border-white/[0.08]",
                      pinned.backdrop,
                    )}
                    style={{ filter: activeLook.filter }}
                  >
                    {pinned.camOn ? (
                      <div className="flex flex-col items-center">
                        <Avatar name={pinned.name} size="xl" online />
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-zinc-400">
                        <VideoOff className="h-6 w-6" />
                        <span className="text-xs">Camera off</span>
                      </div>
                    )}

                    <div className="absolute right-3 top-3 flex items-center gap-1.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white">
                        <Pin className="h-3.5 w-3.5" />
                      </span>
                      <span
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-full text-white",
                          pinned.micOn ? "bg-[#8B5CF6]" : "bg-black/50",
                        )}
                      >
                        {pinned.micOn ? (
                          <Mic className="h-3.5 w-3.5" />
                        ) : (
                          <MicOff className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white">
                      <span>{pinned.name}</span>
                      {pinned.id === "you" && handRaised && (
                        <Hand className="h-3.5 w-3.5 text-amber-300" />
                      )}
                      <VoiceBars active={pinned.speaking && pinned.micOn} />
                    </div>
                  </div>

                  {/* Secondary participant strip */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {secondary.map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => setPinnedId(person.id)}
                        className={cn(
                          "group relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-slate-900/10 bg-gradient-to-br pb-5 text-left transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-[#8B5CF6]/60 dark:border-white/[0.08] sm:aspect-[16/10] sm:pb-0",
                          person.backdrop,
                        )}
                        style={{ filter: activeLook.filter }}
                      >
                        {person.camOn ? (
                          <Avatar name={person.name} size="sm" className="sm:scale-110" />
                        ) : (
                          <VideoOff className="h-4 w-4 text-zinc-400" />
                        )}
                        <span
                          className={cn(
                            "absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-white",
                            person.micOn ? "bg-[#8B5CF6]" : "bg-black/55",
                          )}
                        >
                          {person.micOn ? (
                            <Mic className="h-2.5 w-2.5" />
                          ) : (
                            <MicOff className="h-2.5 w-2.5" />
                          )}
                        </span>
                        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white">
                          <span className="max-w-[78px] truncate">{person.name.split(" ")[0]}</span>
                          {person.id === "you" && handRaised && (
                            <Hand className="h-3 w-3 text-amber-300" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="my-4 grid grid-cols-2 gap-3">
                  {participants.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => {
                        setPinnedId(person.id);
                        setLayoutMode("speaker");
                      }}
                      className={cn(
                        "relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-slate-900/10 bg-gradient-to-br transition-[border-color] hover:border-[#8B5CF6]/60 dark:border-white/[0.08]",
                        person.backdrop,
                      )}
                      style={{ filter: activeLook.filter }}
                    >
                      {person.camOn ? (
                        <Avatar name={person.name} size="lg" />
                      ) : (
                        <VideoOff className="h-5 w-5 text-zinc-400" />
                      )}
                      <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] text-white">
                        <span>{person.name.split(" ")[0]}</span>
                        <VoiceBars active={person.speaking && person.micOn} />
                      </div>
                    </button>
                  ))}
                </div>
              )
            ) : (
              <div className="my-4 flex aspect-[16/10] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-900/15 bg-slate-50 text-center dark:border-white/10 dark:bg-[#080810]">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  You left the preview call
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                  Click Rejoin below to jump back in.
                </p>
              </div>
            )}

            {/* Call controls bar (no screen share) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleSelfMic}
                  aria-label={self.micOn ? "Mute microphone" : "Unmute microphone"}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
                    self.micOn
                      ? "border-slate-900/10 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-white/10 dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/10"
                      : "border-rose-500/30 bg-rose-500/15 text-rose-500 dark:text-rose-200",
                  )}
                >
                  {self.micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleSelfCam}
                  aria-label={self.camOn ? "Turn camera off" : "Turn camera on"}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
                    self.camOn
                      ? "border-slate-900/10 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-white/10 dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/10"
                      : "border-rose-500/30 bg-rose-500/15 text-rose-500 dark:text-rose-200",
                  )}
                >
                  {self.camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={cycleLook}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-900/10 bg-slate-100 px-3 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-200 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:bg-white/10"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  {activeLook.label}
                </button>
                <button
                  type="button"
                  onClick={() => setHandRaised((prev) => !prev)}
                  aria-label="Toggle raise hand"
                  aria-pressed={handRaised}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
                    handRaised
                      ? "border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#8B5CF6]"
                      : "border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300 dark:hover:bg-white/10",
                  )}
                >
                  <Hand className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setCallActive((prev) => !prev)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-medium text-white transition-colors",
                  callActive ? "bg-rose-500 hover:bg-rose-600" : "bg-[#8B5CF6] hover:bg-[#7C3AED]",
                )}
              >
                <PhoneOff className="h-3.5 w-3.5" />
                {callActive ? "End call" : "Rejoin"}
              </button>
            </div>
          </div>

          {/* Right stacked column: Participants + Live Chat */}
          <div className="flex flex-col gap-3 border-t border-slate-900/[0.07] bg-slate-50/60 p-4 dark:border-white/[0.06] dark:bg-[#090910] lg:col-span-4 lg:border-l lg:border-t-0">
            {/* Participants panel */}
            <div className="rounded-2xl border border-slate-900/[0.08] bg-white p-3.5 dark:border-white/[0.07] dark:bg-[#0E0E18]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-950 dark:text-white">
                    Participants
                  </span>
                  <span className="rounded-full bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[#8B5CF6]">
                    0{participants.length}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-500">Click to pin</span>
              </div>

              <div className="mt-3 space-y-2">
                {participants.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => setPinnedId(person.id)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-left transition-colors",
                      pinned.id === person.id
                        ? "bg-slate-100 dark:bg-white/[0.06]"
                        : "hover:bg-slate-50 dark:hover:bg-white/[0.03]",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={person.name} size="sm" />
                      <span className="truncate text-xs font-medium text-slate-900 dark:text-zinc-100">
                        {person.name}
                      </span>
                      <VoiceBars active={person.speaking && person.micOn} />
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-400 dark:text-zinc-500">
                      {person.micOn ? (
                        <Mic className="h-3.5 w-3.5 text-[#8B5CF6]" />
                      ) : (
                        <MicOff className="h-3.5 w-3.5" />
                      )}
                      {person.camOn ? (
                        <Video className="h-3.5 w-3.5 text-[#8B5CF6]" />
                      ) : (
                        <VideoOff className="h-3.5 w-3.5" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Chat panel */}
            <div className="flex flex-1 flex-col justify-between rounded-2xl border border-slate-900/[0.08] bg-white p-3.5 dark:border-white/[0.07] dark:bg-[#0E0E18]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-950 dark:text-white">Chat</span>
                  <span className="rounded-full bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[#8B5CF6]">
                    {messages.length}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-500">Live</span>
              </div>

              <div className="my-3 max-h-[220px] space-y-2.5 overflow-y-auto pr-1">
                {messages.map((msg) => (
                  <div key={msg.id} className="group flex items-start gap-2">
                    <Avatar name={msg.author} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-medium text-slate-900 dark:text-zinc-200">
                          {msg.author}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">
                          {msg.time}
                        </span>
                      </div>
                      <p className="mt-0.5 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs text-slate-700 dark:bg-white/[0.05] dark:text-zinc-200">
                        {msg.text}
                      </p>
                      <button
                        type="button"
                        onClick={() => toggleReaction(msg.id)}
                        aria-label="Toggle message reaction"
                        className={cn(
                          "mt-1 inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] transition-colors",
                          msg.reaction && msg.reaction.count > 0
                            ? "border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#8B5CF6]"
                            : "border-transparent text-slate-400 opacity-0 hover:border-slate-900/10 group-hover:opacity-100 dark:text-zinc-500 dark:hover:border-white/10",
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
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type something..."
                  aria-label="Type a preview chat message"
                  className="h-9 flex-1 rounded-xl border border-slate-900/10 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#8B5CF6] focus:outline-none dark:border-white/[0.08] dark:bg-[#07070F] dark:text-white dark:placeholder:text-zinc-500"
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
          </div>
        </div>
      </div>
    </div>
  );
}
