"use client";

import {
  Check,
  Mic,
  Phone,
  PhoneIncoming,
  PhoneOff,
  ShieldBan,
  Sparkles,
  UserPlus,
  Video,
} from "lucide-react";
import { useRef, useState } from "react";
import { Avatar, GlowButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { gsap, useGSAP } from "@/lib/gsap";

const FILTER_LOOKS = [
  { id: "natural", label: "Natural", css: "none" },
  { id: "violet", label: "Cyber Violet", css: "contrast(1.08) saturate(1.22) hue-rotate(-14deg)" },
  { id: "warm", label: "Warm Cinema", css: "sepia(0.2) contrast(1.06) saturate(1.14)" },
  { id: "mono", label: "Noir Mono", css: "grayscale(1) contrast(1.16)" },
] as const;

const BACKDROP_MODES = [
  { id: "studio", label: "Studio", bg: "from-slate-800 via-slate-900 to-black", blur: false },
  { id: "blur", label: "Soft Blur", bg: "from-violet-950/60 via-slate-900 to-black", blur: true },
  {
    id: "violet",
    label: "Violet Backdrop",
    bg: "from-[#2D1B69] via-[#120E24] to-[#07070F]",
    blur: false,
  },
] as const;

const FACE_EFFECTS = [
  { id: "none", label: "None" },
  { id: "rim", label: "Violet Rim" },
  { id: "frame", label: "Studio Frame" },
] as const;

/** Interactive screen showcasing live camera filters and contacts-only calling. */
export function CallsAndFiltersShowcase() {
  const [lookId, setLookId] = useState<(typeof FILTER_LOOKS)[number]["id"]>("violet");
  const [backdropId, setBackdropId] = useState<(typeof BACKDROP_MODES)[number]["id"]>("blur");
  const [faceEffect, setFaceEffect] = useState<(typeof FACE_EFFECTS)[number]["id"]>("rim");

  const [contactState, setContactState] = useState<"PENDING" | "ACCEPTED" | "BLOCKED">("PENDING");
  const [ringing, setRinging] = useState<boolean>(false);

  const sectionRef = useRef<HTMLElement>(null);
  const activeLook = FILTER_LOOKS.find((f) => f.id === lookId) ?? FILTER_LOOKS[0];
  const activeBackdrop = BACKDROP_MODES.find((b) => b.id === backdropId) ?? BACKDROP_MODES[0];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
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
        gsap.from("[data-gsap-copy]", {
          y: 22,
          opacity: 0,
          duration: 0.7,
          stagger: 0.08,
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

  return (
    <section
      id="calls"
      ref={sectionRef}
      className="mx-auto max-w-6xl border-t border-slate-900/[0.07] px-4 py-20 dark:border-white/[0.06] sm:px-6 sm:py-28"
    >
      <div className="grid items-center gap-12 lg:grid-cols-12">
        {/* Interactive Camera Filter Preview */}
        <div data-gsap-card className="order-2 lg:order-1 lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-slate-900/10 bg-white p-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)] dark:border-white/[0.08] dark:bg-[#0D0D16] dark:shadow-[0_24px_70px_rgba(0,0,0,0.5)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
              <div>
                <p className="text-sm font-semibold text-slate-950 dark:text-white">
                  Camera &amp; Filter Pipeline
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Preview looks before joining any call
                </p>
              </div>
              <span className="rounded-full bg-[#8B5CF6]/10 px-2.5 py-1 text-[11px] font-medium text-[#8B5CF6]">
                {activeLook.label} • {activeBackdrop.label}
              </span>
            </div>

            {/* Simulated camera stage (no watermarks) */}
            <div
              className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-slate-900/10 dark:border-white/[0.08]"
              style={{ filter: activeLook.css }}
            >
              <div
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 bg-gradient-to-br transition-[filter] duration-200",
                  activeBackdrop.bg,
                  activeBackdrop.blur && "scale-105 blur-md",
                )}
              />

              {faceEffect === "frame" && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 rounded-xl border border-white/20"
                />
              )}

              <div className="relative z-10 flex flex-col items-center">
                <div
                  className={cn(
                    "rounded-full p-1 transition-colors",
                    faceEffect === "rim" ? "ring-2 ring-[#8B5CF6]" : "ring-1 ring-white/15",
                  )}
                >
                  <Avatar name="Maya Lin" size="xl" online />
                </div>
                <p className="mt-3 text-sm font-medium text-white">Maya Lin</p>
                <p className="text-xs text-zinc-300">
                  {faceEffect === "none"
                    ? "Clean feed"
                    : `${faceEffect === "rim" ? "Violet Rim" : "Studio Frame"} active`}
                </p>
              </div>

              <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] text-white">
                <Mic className="h-3 w-3 text-[#8B5CF6]" />
                <span>Ready</span>
              </div>
            </div>

            {/* Filter controls */}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-500">
                  Colour look
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FILTER_LOOKS.map((look) => (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => setLookId(look.id)}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        lookId === look.id
                          ? "border-[#8B5CF6] bg-[#8B5CF6] text-white"
                          : "border-slate-900/10 text-slate-600 hover:border-slate-900/20 dark:border-white/[0.08] dark:text-zinc-400 dark:hover:text-white",
                      )}
                    >
                      {look.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-500">
                  Background
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BACKDROP_MODES.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setBackdropId(bg.id)}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        backdropId === bg.id
                          ? "border-[#8B5CF6] bg-[#8B5CF6] text-white"
                          : "border-slate-900/10 text-slate-600 hover:border-slate-900/20 dark:border-white/[0.08] dark:text-zinc-400 dark:hover:text-white",
                      )}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-500">
                  Face effect
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FACE_EFFECTS.map((fx) => (
                    <button
                      key={fx.id}
                      type="button"
                      onClick={() => setFaceEffect(fx.id)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        faceEffect === fx.id
                          ? "border-[#8B5CF6] bg-[#8B5CF6] text-white"
                          : "border-slate-900/10 text-slate-600 hover:border-slate-900/20 dark:border-white/[0.08] dark:text-zinc-400 dark:hover:text-white",
                      )}
                    >
                      <Sparkles className="h-3 w-3" />
                      {fx.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Editorial + Interactive Contact Calling Gate */}
        <div className="order-1 space-y-6 lg:order-2 lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8B5CF6]">
            Calls &amp; Filters
          </p>
          <h2
            data-gsap-copy
            className="text-3xl font-semibold leading-tight tracking-[-0.03em] text-slate-950 dark:text-white sm:text-4xl"
          >
            Live camera looks, with contacts-only calling.
          </h2>
          <p
            data-gsap-copy
            className="text-sm leading-relaxed text-slate-600 dark:text-zinc-400 sm:text-base"
          >
            Apply colour looks, background blur, virtual backdrops, and subtle face effects right in
            the browser. Only accepted contacts can start a call.
          </p>

          {/* Interactive Contact Request -> Call Unlock card */}
          <div
            data-gsap-copy
            className="rounded-2xl border border-slate-900/10 bg-white p-4 dark:border-white/[0.08] dark:bg-[#0D0D16]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name="Noah Reed" size="md" online={contactState === "ACCEPTED"} />
                <div>
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">Noah Reed</p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    @noahr •{" "}
                    {contactState === "PENDING"
                      ? "Pending request"
                      : contactState === "ACCEPTED"
                        ? "Accepted contact"
                        : "Blocked"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {contactState !== "ACCEPTED" ? (
                  <GlowButton
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setContactState("ACCEPTED");
                      setRinging(false);
                    }}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Accept
                  </GlowButton>
                ) : (
                  <GlowButton
                    size="sm"
                    variant="primary"
                    onClick={() => setRinging((prev) => !prev)}
                  >
                    <Video className="h-3.5 w-3.5" />
                    {ringing ? "Cancel" : "Call"}
                  </GlowButton>
                )}
                <GlowButton
                  size="sm"
                  variant={contactState === "BLOCKED" ? "danger" : "secondary"}
                  onClick={() => {
                    setRinging(false);
                    setContactState((prev) => (prev === "BLOCKED" ? "PENDING" : "BLOCKED"));
                  }}
                >
                  <ShieldBan className="h-3.5 w-3.5" />
                  {contactState === "BLOCKED" ? "Unblock" : "Block"}
                </GlowButton>
              </div>
            </div>

            {ringing && contactState === "ACCEPTED" && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <PhoneIncoming className="h-4 w-4 text-[#8B5CF6]" />
                  <span className="text-xs font-medium text-slate-900 dark:text-white">
                    Ringing Noah Reed...
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRinging(false)}
                    aria-label="Accept simulated call"
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRinging(false)}
                    aria-label="Decline simulated call"
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500 text-white"
                  >
                    <PhoneOff className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {contactState === "BLOCKED" && (
              <p className="mt-3 flex items-center gap-1.5 text-xs text-rose-500 dark:text-rose-300">
                <Phone className="h-3.5 w-3.5" />
                Calls and messages from blocked users are disabled.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
