"use client";

import { COLOR_FILTERS, VIRTUAL_BACKGROUNDS, type FaceEffectId } from "@blinq/shared";
import { RotateCcw, Sparkles } from "lucide-react";
import { GlassCard } from "@/components/ui";
import { cn } from "@/lib/cn";
import { hasActiveFilter, type FilterConfig } from "@/lib/filters/canvasFilterPipeline";

const FACE_EFFECTS: Array<{ id: FaceEffectId; label: string }> = [
  { id: "none", label: "None" },
  { id: "halo-glow", label: "Halo Glow" },
  { id: "cyber-visor", label: "Cyber Visor" },
  { id: "soft-sparkle", label: "Soft Sparkle" },
];

interface FilterToolbarProps {
  config: FilterConfig;
  onChange: (next: FilterConfig) => void;
  onReset: () => void;
}

/** Real-time camera filter controls for color grading, backgrounds, and face effects. */
export function FilterToolbar({ config, onChange, onReset }: FilterToolbarProps) {
  const active = hasActiveFilter(config);

  return (
    <GlassCard className="mx-auto w-full max-w-3xl p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">
          <Sparkles className="h-3.5 w-3.5" />
          Camera Filters
        </div>
        {active && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Color Grade
          </p>
          <div className="flex flex-wrap gap-1.5">
            {COLOR_FILTERS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ ...config, colorFilter: preset.id })}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
                  config.colorFilter === preset.id
                    ? "border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#8B5CF6]"
                    : "border-slate-900/10 text-slate-700 hover:bg-slate-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.05]",
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Background
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onChange({ ...config, backgroundMode: "none" })}
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
                config.backgroundMode === "none"
                  ? "border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#8B5CF6]"
                  : "border-slate-900/10 text-slate-700 hover:bg-slate-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.05]",
              )}
            >
              Off
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...config, backgroundMode: "blur" })}
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
                config.backgroundMode === "blur"
                  ? "border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#8B5CF6]"
                  : "border-slate-900/10 text-slate-700 hover:bg-slate-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.05]",
              )}
            >
              Blur
            </button>
            {VIRTUAL_BACKGROUNDS.map((bg) => {
              const selected = config.backgroundMode === "virtual" && config.virtualBgId === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() =>
                    onChange({ ...config, backgroundMode: "virtual", virtualBgId: bg.id })
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
                    selected
                      ? "border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#8B5CF6]"
                      : "border-slate-900/10 text-slate-700 hover:bg-slate-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.05]",
                  )}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-white/20"
                    style={{ background: bg.gradient }}
                  />
                  {bg.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Face Effects
          </p>
          <div className="flex flex-wrap gap-1.5">
            {FACE_EFFECTS.map((effect) => (
              <button
                key={effect.id}
                type="button"
                onClick={() => onChange({ ...config, faceEffect: effect.id })}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
                  config.faceEffect === effect.id
                    ? "border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#8B5CF6]"
                    : "border-slate-900/10 text-slate-700 hover:bg-slate-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.05]",
                )}
              >
                {effect.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
