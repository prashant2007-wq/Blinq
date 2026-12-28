import type { CallRecord } from "./call.js";
import type { ChatMessage, ReactionSummary } from "./chat.js";

export interface ServerToClientEvents {
  "message:new": (message: ChatMessage) => void;
  "message:updated": (message: ChatMessage) => void;
  "message:deleted": (payload: { messageId: string; conversationId: string }) => void;
  "message:reaction": (payload: {
    conversationId: string;
    messageId: string;
    reactions: ReactionSummary[];
  }) => void;
  "conversation:read": (payload: {
    conversationId: string;
    userId: string;
    lastReadAt: string;
  }) => void;
  "typing:update": (payload: { conversationId: string; userId: string; isTyping: boolean }) => void;
  "presence:update": (payload: { userId: string; isOnline: boolean; lastSeen: string }) => void;
  "call:incoming": (payload: { call: CallRecord }) => void;
  "call:accepted": (payload: { callId: string; userId: string }) => void;
  "call:declined": (payload: { callId: string; userId: string }) => void;
  "call:ended": (payload: { callId: string; endedAt: string }) => void;
}

export interface ClientToServerEvents {
  "conversation:join": (conversationId: string) => void;
  "conversation:leave": (conversationId: string) => void;
  "typing:start": (conversationId: string) => void;
  "typing:stop": (conversationId: string) => void;
  "presence:ping": () => void;
}
