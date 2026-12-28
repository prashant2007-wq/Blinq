"use client";

import { COLOR_FILTERS, VIRTUAL_BACKGROUNDS, type ColorFilterId } from "@blinq/shared";
import { Mic, PhoneOff, Sparkles, Video, Wallpaper } from "lucide-react";
import { useState } from "react";
import { Avatar, Badge, GlassCard } from "@/components/ui";
import { cn } from "@/lib/cn";

/** Interactive preview of LiveKit video calls, MediaPipe filters, and watermark overlay. */
export function CallsShowcase() {
  const [selectedFilter, setSelectedFilter] = useState<ColorFilterId>("cyber-violet");
  const [blurEnabled, setBlurEnabled] = useState(true);
  const [selectedBgId, setSelectedBgId] = useState<string>("obsidian-aurora");

  const activeFilter = COLOR_FILTERS.find((item) => item.id === selectedFilter) ?? COLOR_FILTERS[0];
  const activeBg =
    VIRTUAL_BACKGROUNDS.find((bg) => bg.id === selectedBgId) ?? VIRTUAL_BACKGROUNDS[0];

  return (
    <section id="calls" className="relative px-4 py-24 sm:px-6">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
        <div data-reveal className="space-y-6 lg:col-span-5">
          <Badge tone="cyan">LiveKit + MediaPipe</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Studio-grade calls with live camera looks.
          </h2>
          <p className="text-base leading-relaxed text-slate-400">
            Process colour grading, background blur, virtual backdrops, and face effects directly in
            your browser canvas before publishing to LiveKit. Screen sharing stays off by design.
          </p>

          <div className="space-y-4 pt-2">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
                Try a colour look
              </p>
              <div className="flex flex-wrap gap-2">
                {COLOR_FILTERS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedFilter(preset.id)}
                    className={cn(
                      "rounded-xl border px-3 py-1.5 text-xs font-medium transition-all",
                      selectedFilter === preset.id
                        ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200 shadow-glow-cyan"
                        : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25",
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
                Backdrop mode
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setBlurEnabled((prev) => !prev)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all",
                    blurEnabled
                      ? "border-violet-400/60 bg-violet-500/20 text-violet-100"
                      : "border-white/10 bg-white/5 text-slate-300",
                  )}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Background Blur {blurEnabled ? "On" : "Off"}
                </button>
                {VIRTUAL_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setSelectedBgId(bg.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all",
                      selectedBgId === bg.id
                        ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200"
                        : "border-white/10 bg-white/5 text-slate-300",
                    )}
                  >
                    <Wallpaper className="h-3.5 w-3.5" />
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div data-reveal className="lg:col-span-7">
          <GlassCard glow="cyan" className="p-4 sm:p-6">
            <div
              className="relative flex aspect-video flex-col justify-between overflow-hidden rounded-xl border border-white/10 p-5"
              style={{
                background: activeBg?.gradient,
                filter: activeFilter?.cssFilter,
              }}
            >
              {blurEnabled && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 backdrop-blur-[2px]"
                />
              )}

              {/* Faint deterrent username watermark */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex select-none items-center justify-center opacity-15"
              >
                <span className="-rotate-12 font-display text-2xl font-bold tracking-widest text-white sm:text-3xl">
                  @arjun_dev • BLINQ
                </span>
              </div>

              <div className="relative z-10 flex items-center justify-between">
                <Badge tone="emerald">HD 1080p • 00:42</Badge>
                <Badge tone="neutral">Screen Share Disabled</Badge>
              </div>

              <div className="relative z-10 flex flex-col items-center justify-center py-6 text-center">
                <Avatar name="Maya Lin" size="xl" online />
                <p className="mt-3 font-display text-lg font-semibold text-white">Maya Lin</p>
                <p className="text-xs text-slate-300">
                  {activeFilter?.label} • {blurEnabled ? "Soft Blur" : "Crisp Edge"}
                </p>
              </div>

              <div className="relative z-10 mx-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-[#07070F]/75 px-4 py-2 backdrop-blur-xl">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white">
                  <Mic className="h-4 w-4" />
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/20 text-cyan-200">
                  <Video className="h-4 w-4" />
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/80 text-white">
                  <PhoneOff className="h-4 w-4" />
                </span>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </section>
  );
}
