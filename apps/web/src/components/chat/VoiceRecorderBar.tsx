"use client";

import { SendHorizontal, Trash2 } from "lucide-react";
import { GlowButton } from "@/components/ui";

interface VoiceRecorderBarProps {
  seconds: number;
  sending: boolean;
  onCancel: () => void;
  onSend: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/** Compact inline voice recording bar replacing the text composer while recording. */
export function VoiceRecorderBar({ seconds, sending, onCancel, onSend }: VoiceRecorderBarProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-4 py-2.5">
      <div className="flex items-center gap-3">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
        <span className="text-sm font-medium text-slate-900 dark:text-white">Recording voice</span>
        <span className="font-mono text-xs text-[#8B5CF6]">{formatDuration(seconds)}</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={sending}
          aria-label="Discard voice recording"
          className="rounded-xl p-2 text-rose-500 transition-colors hover:bg-rose-500/15"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <GlowButton
          type="button"
          variant="primary"
          size="sm"
          loading={sending}
          onClick={onSend}
          aria-label="Send voice note"
        >
          <SendHorizontal className="h-4 w-4" />
          Send
        </GlowButton>
      </div>
    </div>
  );
}
