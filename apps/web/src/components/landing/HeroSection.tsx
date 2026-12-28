"use client";

import { motion } from "framer-motion";
import { ArrowRight, Lock, PhoneCall, ShieldCheck, Video } from "lucide-react";
import Link from "next/link";
import { Avatar, Badge, GlassCard, GlowButton } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { HeroSceneWrapper } from "./HeroSceneWrapper";

/** Above-the-fold landing hero with 3D glass scene and interactive call/chat preview. */
export function HeroSection() {
  const reducedMotion = useReducedMotion();

  return (
    <section className="relative flex min-h-screen items-center overflow-hidden px-4 pb-20 pt-28 sm:px-6 lg:pt-32">
      <HeroSceneWrapper />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-12">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.55, ease: "easeOut" }}
          className="space-y-7 lg:col-span-7"
        >
          <Badge tone="cyan" className="px-3 py-1 text-xs">
            <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE]" />
            Contacts-only calling • Zero clutter
          </Badge>

          <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
            Instant calls &amp; <span className="text-gradient">glass-clear</span> messaging.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Connect face-to-face or drop voice notes, media, and disappearing messages in a fast
            dark-glass workspace built purely for real human conversation.
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <Link href="/login">
              <GlowButton size="lg" variant="primary">
                Launch Blinq
                <ArrowRight className="h-4 w-4" />
              </GlowButton>
            </Link>
            <a href="#features">
              <GlowButton size="lg" variant="secondary">
                See how it works
              </GlowButton>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-slate-400 sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-violet-400" />
              Verified contact calls only
            </span>
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4 text-cyan-400" />
              Screen sharing turned off
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.65, delay: reducedMotion ? 0 : 0.1 }}
          className="lg:col-span-5"
        >
          <GlassCard glow="violet" className="p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <Avatar name="Maya Lin" online size="md" />
                <div>
                  <p className="font-display text-sm font-semibold text-white">Maya Lin</p>
                  <p className="text-xs text-cyan-300">@mayalin • Online now</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200">
                  <PhoneCall className="h-4 w-4" />
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/15 text-cyan-300">
                  <Video className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="max-w-[82%] rounded-2xl rounded-tl-md border border-white/10 bg-white/[0.06] px-4 py-2.5 text-slate-200">
                Ready for the studio check-in? Trying the Cyber Violet look on video.
                <span className="mt-1 block text-[11px] text-slate-400">10:21 AM</span>
              </div>

              <div className="ml-auto max-w-[82%] rounded-2xl rounded-tr-md bg-gradient-to-r from-[#8B5CF6]/85 to-[#22D3EE]/75 px-4 py-2.5 font-medium text-[#07070F]">
                Joining now — voice note and photos came through cleanly.
                <span className="mt-1 block text-[11px] text-[#07070F]/75">10:22 AM • Read</span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-violet-400/25 bg-violet-500/10 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                  <span className="text-xs font-medium text-violet-100">
                    Incoming HD Video Call
                  </span>
                </div>
                <Badge tone="cyan">Watermark On</Badge>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </section>
  );
}
