import type {
  ChatMessage,
  MessagesPageResponse,
  ReactionSummary,
  SendMessageInput,
} from "@blinq/shared";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../middleware/errorHandler.js";
import { emitToUsers } from "../socket/emitter.js";
import {
  requireConversationMember,
  serializeMessage,
  serializeReaction,
} from "./conversation.service.js";

const MESSAGE_INCLUDE = {
  sender: true,
  replyTo: {
    select: { id: true, senderId: true, type: true, body: true, deletedAt: true },
  },
  reactions: true,
};

/** Lists non-expired messages in chronological order with cursor pagination. */
export async function listMessages(
  userId: string,
  conversationId: string,
  cursor?: string,
  limit = 40,
): Promise<MessagesPageResponse> {
  await requireConversationMember(userId, conversationId);
  const safeLimit = Math.min(Math.max(1, limit), 100);

  const rows = await prisma.message.findMany({
    where: {
      conversationId,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: safeLimit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: MESSAGE_INCLUDE,
  });

  const hasMore = rows.length > safeLimit;
  const pageRows = hasMore ? rows.slice(0, safeLimit) : rows;
  const nextCursor = hasMore ? (pageRows[pageRows.length - 1]?.id ?? null) : null;

  return {
    messages: pageRows.reverse().map(serializeMessage),
    nextCursor,
  };
}

/** Sends a new message and emits `message:new` to all conversation members. */
export async function sendMessage(userId: string, input: SendMessageInput): Promise<ChatMessage> {
  const { conversation, memberIds } = await requireConversationMember(userId, input.conversationId);

  const hasBody = Boolean(input.body && input.body.trim().length > 0);
  const hasFile = Boolean(input.fileUrl);
  if (!hasBody && !hasFile) {
    throw new HttpError(400, "Message body or file attachment is required", "EMPTY_MESSAGE");
  }

  if (input.replyToId) {
    const parent = await prisma.message.findUnique({
      where: { id: input.replyToId },
      select: { id: true, conversationId: true },
    });
    if (!parent || parent.conversationId !== input.conversationId) {
      throw new HttpError(400, "Reply target message not found in conversation", "INVALID_REPLY");
    }
  }

  const now = new Date();
  const expiresAt = conversation.disappearAfter
    ? new Date(now.getTime() + conversation.disappearAfter * 1000)
    : null;

  const [created] = await prisma.$transaction([
    prisma.message.create({
      data: {
        conversationId: input.conversationId,
        senderId: userId,
        type: input.type,
        body: input.body?.trim() ?? null,
        fileUrl: input.fileUrl ?? null,
        fileName: input.fileName ?? null,
        fileSize: input.fileSize ?? null,
        mimeType: input.mimeType ?? null,
        replyToId: input.replyToId ?? null,
        expiresAt,
      },
      include: MESSAGE_INCLUDE,
    }),
    prisma.conversation.update({
      where: { id: input.conversationId },
      data: { updatedAt: now },
    }),
    prisma.member.update({
      where: {
        conversationId_userId: {
          conversationId: input.conversationId,
          userId,
        },
      },
      data: { lastReadAt: now },
    }),
  ]);

  const serialized = serializeMessage(created);
  emitToUsers(memberIds, "message:new", serialized);
  return serialized;
}

/** Edits a text message authored by the signed-in user. */
export async function editMessage(
  userId: string,
  messageId: string,
  body: string,
): Promise<ChatMessage> {
  const existing = await prisma.message.findUnique({
    where: { id: messageId },
    select: { id: true, senderId: true, conversationId: true, deletedAt: true },
  });

  if (!existing) {
    throw new HttpError(404, "Message not found", "MESSAGE_NOT_FOUND");
  }
  if (existing.senderId !== userId) {
    throw new HttpError(403, "You can only edit your own messages", "FORBIDDEN");
  }
  if (existing.deletedAt) {
    throw new HttpError(400, "Cannot edit a deleted message", "MESSAGE_DELETED");
  }

  const { memberIds } = await requireConversationMember(userId, existing.conversationId);

  const updated = await prisma.message.update({
    where: { id: messageId },
    data: {
      body: body.trim(),
      editedAt: new Date(),
    },
    include: MESSAGE_INCLUDE,
  });

  const serialized = serializeMessage(updated);
  emitToUsers(memberIds, "message:updated", serialized);
  return serialized;
}

/** Soft-deletes a message authored by the signed-in user. */
export async function deleteMessage(
  userId: string,
  messageId: string,
): Promise<{ messageId: string; conversationId: string }> {
  const existing = await prisma.message.findUnique({
    where: { id: messageId },
    select: { id: true, senderId: true, conversationId: true },
  });

  if (!existing) {
    throw new HttpError(404, "Message not found", "MESSAGE_NOT_FOUND");
  }
  if (existing.senderId !== userId) {
    throw new HttpError(403, "You can only delete your own messages", "FORBIDDEN");
  }

  const { memberIds } = await requireConversationMember(userId, existing.conversationId);

  await prisma.message.update({
    where: { id: messageId },
    data: {
      deletedAt: new Date(),
      body: null,
      fileUrl: null,
      fileName: null,
      fileSize: null,
      mimeType: null,
    },
  });

  const payload = { messageId, conversationId: existing.conversationId };
  emitToUsers(memberIds, "message:deleted", payload);
  return payload;
}

/** Toggles an emoji reaction on a message and broadcasts the updated reaction list. */
export async function toggleReaction(
  userId: string,
  messageId: string,
  emoji: string,
): Promise<{ messageId: string; conversationId: string; reactions: ReactionSummary[] }> {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    select: { id: true, conversationId: true, deletedAt: true },
  });

  if (!message || message.deletedAt) {
    throw new HttpError(404, "Message not found", "MESSAGE_NOT_FOUND");
  }

  const { memberIds } = await requireConversationMember(userId, message.conversationId);

  const existing = await prisma.reaction.findUnique({
    where: {
      messageId_userId_emoji: {
        messageId,
        userId,
        emoji,
      },
    },
  });

  if (existing) {
    await prisma.reaction.delete({ where: { id: existing.id } });
  } else {
    await prisma.reaction.create({
      data: { messageId, userId, emoji },
    });
  }

  const rows = await prisma.reaction.findMany({
    where: { messageId },
    orderBy: { createdAt: "asc" },
  });

  const reactions = rows.map(serializeReaction);
  const payload = {
    conversationId: message.conversationId,
    messageId,
    reactions,
  };
  emitToUsers(memberIds, "message:reaction", payload);

  return payload;
}
