"use client";

import { MicOff } from "lucide-react";
import { useEffect, useRef } from "react";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/cn";

export interface VideoTileProps {
  name: string;
  avatar?: string | null;
  videoStream?: MediaStream | null;
  audioStream?: MediaStream | null;
  isLocal?: boolean;
  isMuted?: boolean;
  isCameraOff?: boolean;
  isSpeaking?: boolean;
}

/** Dual-theme call participant tile with zero watermarks and clean avatar fallback. */
export function VideoTile({
  name,
  avatar,
  videoStream,
  audioStream,
  isLocal = false,
  isMuted = false,
  isCameraOff = true,
  isSpeaking = false,
}: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = videoStream ?? null;
    if (videoStream && !isCameraOff) {
      void el.play().catch(() => undefined);
    }
  }, [videoStream, isCameraOff]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || isLocal) return;
    el.srcObject = audioStream ?? null;
  }, [audioStream, isLocal]);

  return (
    <div
      className={cn(
        "relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-3xl border bg-slate-950/90 transition-colors dark:bg-[#0D0D1A]",
        isSpeaking
          ? "border-[#8B5CF6] ring-2 ring-[#8B5CF6]/35"
          : "border-slate-900/15 dark:border-white/[0.08]",
      )}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        className={cn(
          "h-full w-full object-cover",
          isLocal && "-scale-x-100",
          (isCameraOff || !videoStream) && "hidden",
        )}
      />

      {!isLocal && <audio ref={audioRef} autoPlay playsInline />}

      {(isCameraOff || !videoStream) && (
        <div className="flex flex-col items-center gap-3">
          <Avatar src={avatar} name={name} size="xl" />
          <span className="text-xs font-medium text-zinc-400">Camera off</span>
        </div>
      )}

      <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
        <span>{isLocal ? `${name} (You)` : name}</span>
        {isMuted && <MicOff className="h-3.5 w-3.5 text-rose-400" />}
      </div>
    </div>
  );
}
