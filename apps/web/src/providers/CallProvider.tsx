"use client";

import type { CallRecord, CallType } from "@blinq/shared";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { IncomingCallModal } from "@/components/call/IncomingCallModal";
import { apiClient } from "@/lib/api";
import { useAuth } from "./AuthProvider";
import { useSocket } from "./SocketProvider";

interface CallContextValue {
  incomingCall: CallRecord | null;
  callError: string | null;
  clearCallError: () => void;
  initiateCall: (conversationId: string, type: CallType) => Promise<void>;
}

const CallContext = createContext<CallContextValue>({
  incomingCall: null,
  callError: null,
  clearCallError: () => undefined,
  initiateCall: async () => undefined,
});

/** Manages incoming call rings, accept/decline actions, and outgoing call starts. */
export function CallProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [incomingCall, setIncomingCall] = useState<CallRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);

  useEffect(() => {
    if (!socket || !user) return;

    const handleIncoming = ({ call }: { call: CallRecord }) => {
      if (call.startedBy === user.id) return;
      setIncomingCall(call);
    };

    const handleEnded = ({ callId }: { callId: string }) => {
      setIncomingCall((prev) => (prev?.id === callId ? null : prev));
    };

    const handleDeclined = ({ callId }: { callId: string }) => {
      setIncomingCall((prev) => (prev?.id === callId ? null : prev));
    };

    socket.on("call:incoming", handleIncoming);
    socket.on("call:ended", handleEnded);
    socket.on("call:declined", handleDeclined);

    return () => {
      socket.off("call:incoming", handleIncoming);
      socket.off("call:ended", handleEnded);
      socket.off("call:declined", handleDeclined);
    };
  }, [socket, user]);

  const initiateCall = useCallback(
    async (conversationId: string, type: CallType) => {
      setCallError(null);
      try {
        const payload = await apiClient.startCall(conversationId, type);
        router.push(`/call/${payload.call.id}`);
      } catch (err) {
        setCallError(err instanceof Error ? err.message : "Could not start call");
      }
    },
    [router],
  );

  const handleAccept = useCallback(async () => {
    if (!incomingCall || busy) return;
    setBusy(true);
    try {
      const payload = await apiClient.acceptCall(incomingCall.id);
      setIncomingCall(null);
      router.push(`/call/${payload.call.id}`);
    } catch (err) {
      setCallError(err instanceof Error ? err.message : "Could not join call");
      setIncomingCall(null);
    } finally {
      setBusy(false);
    }
  }, [incomingCall, busy, router]);

  const handleDecline = useCallback(async () => {
    if (!incomingCall || busy) return;
    setBusy(true);
    try {
      await apiClient.declineCall(incomingCall.id);
    } catch {
      // Ignore transient decline error.
    } finally {
      setIncomingCall(null);
      setBusy(false);
    }
  }, [incomingCall, busy]);

  return (
    <CallContext.Provider
      value={{
        incomingCall,
        callError,
        clearCallError: () => setCallError(null),
        initiateCall,
      }}
    >
      {children}
      <IncomingCallModal
        call={incomingCall}
        busy={busy}
        onAccept={() => void handleAccept()}
        onDecline={() => void handleDecline()}
      />
    </CallContext.Provider>
  );
}

export function useCall() {
  return useContext(CallContext);
}
