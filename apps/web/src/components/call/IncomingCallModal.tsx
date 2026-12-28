"use client";

import type { CallRecord } from "@blinq/shared";
import { Phone, PhoneOff, Video } from "lucide-react";
import { Avatar, GlowButton, Modal } from "@/components/ui";

interface IncomingCallModalProps {
  call: CallRecord | null;
  busy: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

/** Displays an incoming 1:1 or group audio/video call prompt with Accept/Decline controls. */
export function IncomingCallModal({ call, busy, onAccept, onDecline }: IncomingCallModalProps) {
  if (!call) return null;

  const callerName = call.starter?.name ?? "Contact";
  const isVideo = call.type === "VIDEO";

  return (
    <Modal open={Boolean(call)} onClose={onDecline} className="max-w-sm">
      <div className="flex flex-col items-center py-2 text-center">
        <div className="relative">
          <Avatar src={call.starter?.avatar} name={callerName} size="xl" online />
          <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#8B5CF6] text-white shadow">
            {isVideo ? <Video className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
          </span>
        </div>

        <h2 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">{callerName}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
          Incoming {isVideo ? "video" : "voice"} call
          {call.conversationType === "GROUP" && call.conversationTitle
            ? ` • ${call.conversationTitle}`
            : ""}
        </p>

        <div className="mt-6 flex w-full gap-3">
          <GlowButton
            variant="danger"
            size="lg"
            className="flex-1"
            disabled={busy}
            onClick={onDecline}
          >
            <PhoneOff className="h-4 w-4" />
            Decline
          </GlowButton>
          <GlowButton
            variant="primary"
            size="lg"
            className="flex-1"
            loading={busy}
            onClick={onAccept}
          >
            {isVideo ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
            Accept
          </GlowButton>
        </div>
      </div>
    </Modal>
  );
}
