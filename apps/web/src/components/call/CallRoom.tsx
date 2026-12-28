"use client";

import type { CallJoinPayload } from "@blinq/shared";
import {
  LocalVideoTrack,
  Room,
  RoomEvent,
  Track,
  type RemoteParticipant,
  type RemoteTrack,
} from "livekit-client";
import { ArrowLeft, Mic, MicOff, PhoneOff, Sparkles, Video, VideoOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { GlowButton, Skeleton } from "@/components/ui";
import { useCameraFilter } from "@/hooks/useCameraFilter";
import { apiClient } from "@/lib/api";
import { cn } from "@/lib/cn";
import { hasActiveFilter } from "@/lib/filters/canvasFilterPipeline";
import { useAuth } from "@/providers/AuthProvider";
import { useSocket } from "@/providers/SocketProvider";
import { FilterToolbar } from "./FilterToolbar";
import { VideoTile } from "./VideoTile";

interface RemoteTileState {
  identity: string;
  name: string;
  videoStream: MediaStream | null;
  audioStream: MediaStream | null;
  isMuted: boolean;
  isCameraOff: boolean;
  isSpeaking: boolean;
}

function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

/** LiveKit audio/video call room with real-time camera filters, zero watermarks, and no screen share. */
export function CallRoom({ callId }: { callId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [payload, setPayload] = useState<CallJoinPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [rawLocalStream, setRawLocalStream] = useState<MediaStream | null>(null);
  const [remotes, setRemotes] = useState<RemoteTileState[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [ending, setEnding] = useState(false);

  const roomRef = useRef<Room | null>(null);
  const rawLocalStreamRef = useRef<MediaStream | null>(null);
  const publishedVideoRef = useRef<LocalVideoTrack | null>(null);

  const cameraFilter = useCameraFilter(rawLocalStream, cameraEnabled);

  const stopLocalMedia = useCallback(() => {
    rawLocalStreamRef.current?.getTracks().forEach((t) => t.stop());
    rawLocalStreamRef.current = null;
    setRawLocalStream(null);
  }, []);

  const acquireCameraStream = useCallback(
    async (withAudio: boolean): Promise<MediaStream | null> => {
      if (!navigator.mediaDevices?.getUserMedia) return null;
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: withAudio,
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: "user",
          },
        });
      } catch {
        return null;
      }
    },
    [],
  );

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function initCall() {
      setLoading(true);
      setError(null);
      try {
        const data = await apiClient.getCall(callId);
        if (cancelled) return;
        setPayload(data);
        const wantVideo = data.call.type === "VIDEO";
        setCameraEnabled(wantVideo);

        let initialStream: MediaStream | null = null;
        if (navigator.mediaDevices?.getUserMedia) {
          try {
            initialStream = await navigator.mediaDevices.getUserMedia({
              audio: true,
              video: wantVideo
                ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" }
                : false,
            });
          } catch {
            setNotice("Allow camera & microphone permissions in your browser to see yourself.");
          }
        }

        if (cancelled) {
          initialStream?.getTracks().forEach((t) => t.stop());
          return;
        }

        if (initialStream) {
          rawLocalStreamRef.current = initialStream;
          setRawLocalStream(initialStream);
        }

        if (data.token && data.livekitUrl) {
          const room = new Room({ adaptiveStream: true, dynacast: true });
          roomRef.current = room;

          const syncRemotes = () => {
            const list: RemoteTileState[] = [];
            room.remoteParticipants.forEach((participant: RemoteParticipant) => {
              let videoStream: MediaStream | null = null;
              let audioStream: MediaStream | null = null;
              let isCameraOff = true;
              let isMuted = true;

              participant.trackPublications.forEach((pub) => {
                if (pub.kind === Track.Kind.Video && pub.track && !pub.isMuted) {
                  videoStream = new MediaStream([pub.track.mediaStreamTrack]);
                  isCameraOff = false;
                }
                if (pub.kind === Track.Kind.Audio && pub.track) {
                  if (!pub.isMuted) isMuted = false;
                  audioStream = new MediaStream([pub.track.mediaStreamTrack]);
                }
              });

              list.push({
                identity: participant.identity,
                name: participant.name || "Participant",
                videoStream,
                audioStream,
                isMuted,
                isCameraOff,
                isSpeaking: participant.isSpeaking,
              });
            });
            setRemotes(list);
          };

          room
            .on(RoomEvent.ParticipantConnected, syncRemotes)
            .on(RoomEvent.ParticipantDisconnected, syncRemotes)
            .on(RoomEvent.TrackSubscribed, (_track: RemoteTrack) => syncRemotes())
            .on(RoomEvent.TrackUnsubscribed, syncRemotes)
            .on(RoomEvent.TrackMuted, syncRemotes)
            .on(RoomEvent.TrackUnmuted, syncRemotes)
            .on(RoomEvent.ActiveSpeakersChanged, syncRemotes);

          await room.connect(data.livekitUrl, data.token);
          await room.localParticipant.setMicrophoneEnabled(true);

          const rawVideo = initialStream?.getVideoTracks()[0];
          if (wantVideo && rawVideo) {
            const track = new LocalVideoTrack(rawVideo);
            publishedVideoRef.current = track;
            await room.localParticipant.publishTrack(track);
          }

          syncRemotes();
        } else {
          setNotice(
            "LiveKit keys are not configured in apps/api/.env yet — showing local camera & filter preview.",
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not connect to call");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void initCall();

    return () => {
      cancelled = true;
      void roomRef.current?.disconnect();
      roomRef.current = null;
      publishedVideoRef.current = null;
      stopLocalMedia();
    };
  }, [user, callId, stopLocalMedia]);

  // Sync filtered or raw video track to LiveKit whenever filter state or camera stream updates.
  useEffect(() => {
    const room = roomRef.current;
    if (!room || room.state !== "connected" || !cameraEnabled) return;

    const nextTrack = cameraFilter.outputStream?.getVideoTracks()[0];
    if (!nextTrack) return;

    if (publishedVideoRef.current?.mediaStreamTrack === nextTrack) return;

    const prev = publishedVideoRef.current;
    const replacement = new LocalVideoTrack(nextTrack);
    publishedVideoRef.current = replacement;

    void (async () => {
      if (prev) {
        await room.localParticipant.unpublishTrack(prev, false).catch(() => undefined);
      }
      await room.localParticipant.publishTrack(replacement).catch(() => undefined);
    })();
  }, [cameraFilter.outputStream, cameraEnabled]);

  useEffect(() => {
    if (loading || error) return;
    const timer = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [loading, error]);

  useEffect(() => {
    if (!socket || !payload) return;

    const handleEnded = ({ callId: endedId }: { callId: string }) => {
      if (endedId !== callId) return;
      void roomRef.current?.disconnect();
      stopLocalMedia();
      router.replace(`/chats/${payload.call.conversationId}`);
    };

    socket.on("call:ended", handleEnded);
    socket.on("call:declined", handleEnded);
    return () => {
      socket.off("call:ended", handleEnded);
      socket.off("call:declined", handleEnded);
    };
  }, [socket, payload, callId, router, stopLocalMedia]);

  async function toggleMic() {
    const next = !micEnabled;
    setMicEnabled(next);
    if (roomRef.current) {
      await roomRef.current.localParticipant.setMicrophoneEnabled(next);
    }
    rawLocalStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
  }

  async function toggleCamera() {
    const next = !cameraEnabled;
    setCameraEnabled(next);

    if (
      next &&
      (!rawLocalStreamRef.current || rawLocalStreamRef.current.getVideoTracks().length === 0)
    ) {
      const videoStream = await acquireCameraStream(false);
      const videoTrack = videoStream?.getVideoTracks()[0];
      if (videoTrack) {
        const audioTracks = rawLocalStreamRef.current?.getAudioTracks() ?? [];
        const combined = new MediaStream([...audioTracks, videoTrack]);
        rawLocalStreamRef.current = combined;
        setRawLocalStream(combined);
      }
      return;
    }

    rawLocalStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    if (roomRef.current && publishedVideoRef.current) {
      if (next) {
        await publishedVideoRef.current.unmute();
      } else {
        await publishedVideoRef.current.mute();
      }
    }
  }

  async function handleHangUp() {
    setEnding(true);
    try {
      await apiClient.endCall(callId);
    } catch {
      // Ignore if already ended.
    } finally {
      await roomRef.current?.disconnect();
      stopLocalMedia();
      const target = payload?.call.conversationId
        ? `/chats/${payload.call.conversationId}`
        : "/chats";
      router.replace(target);
    }
  }

  if (!user) return null;

  const filtersActive = hasActiveFilter(cameraFilter.config);

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col justify-between bg-slate-100 p-4 dark:bg-[#07070F] md:min-h-screen sm:p-6">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <Link
          href={payload ? `/chats/${payload.call.conversationId}` : "/chats"}
          className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to chat
        </Link>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-white/80 px-3 py-1 font-mono text-xs text-slate-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            {formatCallDuration(elapsedSeconds)}
          </span>
        </div>
      </header>

      {/* Main Stage */}
      <main className="mx-auto my-6 flex w-full max-w-5xl flex-1 flex-col justify-center gap-4">
        {notice && (
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-center text-xs text-amber-800 dark:text-amber-200">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="aspect-video w-full rounded-3xl" />
            <Skeleton className="aspect-video w-full rounded-3xl" />
          </div>
        ) : error ? (
          <div className="mx-auto max-w-md rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
            <p className="text-sm font-medium text-rose-600 dark:text-rose-200">{error}</p>
            <GlowButton
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => router.push("/chats")}
            >
              Return to chats
            </GlowButton>
          </div>
        ) : (
          <div
            className={cn(
              "grid gap-4",
              remotes.length === 0 ? "mx-auto w-full max-w-2xl grid-cols-1" : "sm:grid-cols-2",
            )}
          >
            <VideoTile
              name={user.name}
              avatar={user.avatar}
              videoStream={cameraFilter.outputStream}
              isLocal
              isMuted={!micEnabled}
              isCameraOff={!cameraEnabled}
            />

            {remotes.map((remote) => (
              <VideoTile
                key={remote.identity}
                name={remote.name}
                videoStream={remote.videoStream}
                audioStream={remote.audioStream}
                isMuted={remote.isMuted}
                isCameraOff={remote.isCameraOff}
                isSpeaking={remote.isSpeaking}
              />
            ))}
          </div>
        )}

        {filtersOpen && !loading && !error && (
          <FilterToolbar
            config={cameraFilter.config}
            onChange={cameraFilter.setConfig}
            onReset={cameraFilter.resetFilters}
          />
        )}
      </main>

      {/* Call Controls (No screen share) */}
      <footer className="mx-auto flex items-center justify-center gap-3 pb-2">
        <button
          type="button"
          onClick={() => void toggleMic()}
          aria-label={micEnabled ? "Mute microphone" : "Unmute microphone"}
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-full border transition-colors",
            micEnabled
              ? "border-slate-900/10 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.07] dark:text-white"
              : "border-rose-500/40 bg-rose-500/15 text-rose-500",
          )}
        >
          {micEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
        </button>

        <button
          type="button"
          onClick={() => void toggleCamera()}
          aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-full border transition-colors",
            cameraEnabled
              ? "border-slate-900/10 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.07] dark:text-white"
              : "border-rose-500/40 bg-rose-500/15 text-rose-500",
          )}
        >
          {cameraEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
        </button>

        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-label="Toggle camera filters"
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-full border transition-colors",
            filtersOpen || filtersActive
              ? "border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#8B5CF6]"
              : "border-slate-900/10 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.07] dark:text-white",
          )}
        >
          <Sparkles className="h-5 w-5" />
        </button>

        <GlowButton
          variant="danger"
          size="lg"
          loading={ending}
          onClick={() => void handleHangUp()}
          className="rounded-full px-6"
          aria-label="End call"
        >
          <PhoneOff className="h-5 w-5" />
          End
        </GlowButton>
      </footer>
    </div>
  );
}
