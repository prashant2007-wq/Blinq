import type { ConversationType } from "./chat.js";
import type { PublicUser } from "./user.js";

export type CallType = "VOICE" | "VIDEO";
export type CallStatus = "RINGING" | "ACTIVE" | "ENDED" | "MISSED" | "DECLINED";

export interface CallRecord {
  id: string;
  conversationId: string;
  conversationType?: ConversationType;
  conversationTitle?: string | null;
  startedBy: string;
  starter?: PublicUser;
  type: CallType;
  status: CallStatus;
  roomName: string;
  startedAt: string;
  endedAt: string | null;
}

export interface CallJoinPayload {
  call: CallRecord;
  token: string;
  livekitUrl: string;
}
