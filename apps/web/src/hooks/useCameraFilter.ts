"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_FILTER_CONFIG,
  hasActiveFilter,
  renderFilterFrame,
  type FilterConfig,
} from "@/lib/filters/canvasFilterPipeline";

/**
 * Applies real-time color, background, and face effects to a local camera stream.
 * Returns the raw stream untouched when no filters are active for zero overhead.
 */
export function useCameraFilter(rawStream: MediaStream | null, enabled: boolean) {
  const [config, setConfig] = useState<FilterConfig>(DEFAULT_FILTER_CONFIG);
  const [filteredStream, setFilteredStream] = useState<MediaStream | null>(null);
  const configRef = useRef<FilterConfig>(config);
  configRef.current = config;

  const isFiltered = enabled && Boolean(rawStream) && hasActiveFilter(config);

  useEffect(() => {
    if (!isFiltered || !rawStream) {
      setFilteredStream(null);
      return;
    }

    const videoTrack = rawStream.getVideoTracks()[0];
    if (!videoTrack) {
      setFilteredStream(null);
      return;
    }

    const video = document.createElement("video");
    video.srcObject = new MediaStream([videoTrack]);
    video.muted = true;
    video.playsInline = true;

    const canvas = document.createElement("canvas");
    const settings = videoTrack.getSettings();
    canvas.width = settings.width ?? 1280;
    canvas.height = settings.height ?? 720;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let stopped = false;

    const drawLoop = (now: number) => {
      if (stopped) return;
      if (video.readyState >= 2) {
        if (video.videoWidth && video.videoHeight) {
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }
        }
        renderFilterFrame(ctx, video, canvas.width, canvas.height, configRef.current, now);
      }
      rafId = requestAnimationFrame(drawLoop);
    };

    void video.play().catch(() => undefined);
    rafId = requestAnimationFrame(drawLoop);

    const stream = canvas.captureStream(30);
    setFilteredStream(stream);

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    };
  }, [isFiltered, rawStream]);

  return {
    config,
    setConfig,
    resetFilters: () => setConfig(DEFAULT_FILTER_CONFIG),
    isFiltered,
    outputStream: isFiltered ? (filteredStream ?? rawStream) : rawStream,
  };
}
