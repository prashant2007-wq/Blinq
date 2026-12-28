import type { PublicUser } from "./user.js";

export type ConversationType = "DIRECT" | "GROUP";
export type MemberRole = "ADMIN" | "MEMBER";
export type MessageType = "TEXT" | "IMAGE" | "FILE" | "VOICE" | "SYSTEM";

export interface ReactionSummary {
  id: string;
  messageId: string;
  userId: string;
  emoji: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  sender?: PublicUser;
  type: MessageType;
  body: string | null;
  fileUrl: string | null;
  fileName: string | null;
  fileSize: number | null;
  mimeType: string | null;
  replyToId: string | null;
  replyTo?: Pick<ChatMessage, "id" | "senderId" | "type" | "body" | "deletedAt"> | null;
  reactions: ReactionSummary[];
  editedAt: string | null;
  deletedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface ConversationMember {
  id: string;
  conversationId: string;
  userId: string;
  role: MemberRole;
  lastReadAt: string | null;
  joinedAt: string;
  user: PublicUser;
}

export interface ConversationSummary {
  id: string;
  type: ConversationType;
  title: string | null;
  avatarUrl: string | null;
  disappearAfter: number | null;
  members: ConversationMember[];
  lastMessage: ChatMessage | null;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MessagesPageResponse {
  messages: ChatMessage[];
  nextCursor: string | null;
}
