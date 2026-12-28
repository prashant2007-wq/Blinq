"use client";

import type { CallRecord } from "@blinq/shared";
import { Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, Video } from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar, Badge, GlassCard, GlowButton, Skeleton } from "@/components/ui";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { useCall } from "@/providers/CallProvider";

function formatCallTime(iso: string): string {
  return new Date(iso).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCallStatusTone(status: CallRecord["status"]): "violet" | "neutral" {
  return status === "ACTIVE" || status === "RINGING" ? "violet" : "neutral";
}

/** Recent audio and video call log with quick redial for accepted contacts and groups. */
export function CallHistoryList() {
  const { user } = useAuth();
  const { initiateCall, callError } = useCall();

  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void apiClient
      .listCalls()
      .then((res) => setCalls(res.calls))
      .catch(() => setCalls([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return null;

  return (
    <div className="space-y-4">
      {callError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-200"
        >
          {callError}
        </div>
      )}

      <GlassCard className="p-5 sm:p-6">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : calls.length === 0 ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B5CF6]/12 text-[#8B5CF6]">
              <Phone className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-950 dark:text-white">
              No calls yet
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              Open any accepted contact chat and tap Voice or Video to start a call.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {calls.map((call) => {
              const isOutgoing = call.startedBy === user.id;
              const isMissed = call.status === "MISSED" || call.status === "DECLINED";
              const title =
                call.conversationType === "GROUP"
                  ? call.conversationTitle || "Group call"
                  : call.starter?.name || "Contact";

              return (
                <div
                  key={call.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900/8 bg-slate-900/[0.02] p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar src={call.starter?.avatar} name={title} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                          {title}
                        </p>
                        <Badge tone={formatCallStatusTone(call.status)}>{call.status}</Badge>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
                        {isMissed ? (
                          <PhoneMissed className="h-3.5 w-3.5 text-rose-500" />
                        ) : isOutgoing ? (
                          <PhoneOutgoing className="h-3.5 w-3.5 text-[#8B5CF6]" />
                        ) : (
                          <PhoneIncoming className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                        <span>{call.type === "VIDEO" ? "Video call" : "Voice call"}</span>
                        <span>•</span>
                        <span>{formatCallTime(call.startedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <GlowButton
                    size="sm"
                    variant="secondary"
                    loading={startingId === call.id}
                    onClick={() => {
                      setStartingId(call.id);
                      void initiateCall(call.conversationId, call.type).finally(() =>
                        setStartingId(null),
                      );
                    }}
                  >
                    {call.type === "VIDEO" ? (
                      <Video className="h-3.5 w-3.5 text-[#8B5CF6]" />
                    ) : (
                      <Phone className="h-3.5 w-3.5 text-[#8B5CF6]" />
                    )}
                    Call back
                  </GlowButton>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
