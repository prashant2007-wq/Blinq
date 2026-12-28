import type {
  ChatMessage,
  ConversationSummary,
  CreateConversationInput,
  ReactionSummary,
} from "@blinq/shared";
import type { Conversation, Member, Message, Reaction, User } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../middleware/errorHandler.js";
import { emitToUsers } from "../socket/emitter.js";
import { areContactsAccepted, isBlockedBetween, serializePublicUser } from "./contact.service.js";
import { isUserOnline } from "./presence.service.js";

export type FullMessageRow = Message & {
  sender: User;
  replyTo: Pick<Message, "id" | "senderId" | "type" | "body" | "deletedAt"> | null;
  reactions: Reaction[];
};

export function serializeReaction(reaction: Reaction): ReactionSummary {
  return {
    id: reaction.id,
    messageId: reaction.messageId,
    userId: reaction.userId,
    emoji: reaction.emoji,
    createdAt: reaction.createdAt.toISOString(),
  };
}

export function serializeMessage(msg: FullMessageRow): ChatMessage {
  return {
    id: msg.id,
    conversationId: msg.conversationId,
    senderId: msg.senderId,
    sender: serializePublicUser(msg.sender, isUserOnline(msg.senderId)),
    type: msg.type,
    body: msg.deletedAt ? null : msg.body,
    fileUrl: msg.deletedAt ? null : msg.fileUrl,
    fileName: msg.deletedAt ? null : msg.fileName,
    fileSize: msg.deletedAt ? null : msg.fileSize,
    mimeType: msg.deletedAt ? null : msg.mimeType,
    replyToId: msg.replyToId,
    replyTo: msg.replyTo
      ? {
          id: msg.replyTo.id,
          senderId: msg.replyTo.senderId,
          type: msg.replyTo.type,
          body: msg.replyTo.deletedAt ? null : msg.replyTo.body,
          deletedAt: msg.replyTo.deletedAt?.toISOString() ?? null,
        }
      : null,
    reactions: msg.reactions.map(serializeReaction),
    editedAt: msg.editedAt?.toISOString() ?? null,
    deletedAt: msg.deletedAt?.toISOString() ?? null,
    expiresAt: msg.expiresAt?.toISOString() ?? null,
    createdAt: msg.createdAt.toISOString(),
  };
}

type FullConversationRow = Conversation & {
  members: Array<Member & { user: User }>;
  messages: FullMessageRow[];
};

function serializeConversation(row: FullConversationRow, unreadCount: number): ConversationSummary {
  const lastMsg = row.messages[0] ? serializeMessage(row.messages[0]) : null;
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    avatarUrl: row.avatarUrl,
    disappearAfter: row.disappearAfter,
    members: row.members.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      userId: m.userId,
      role: m.role,
      lastReadAt: m.lastReadAt?.toISOString() ?? null,
      joinedAt: m.joinedAt.toISOString(),
      user: serializePublicUser(m.user, isUserOnline(m.userId)),
    })),
    lastMessage: lastMsg,
    unreadCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const CONVERSATION_INCLUDE = {
  members: {
    include: { user: true },
    orderBy: { joinedAt: "asc" as const },
  },
  messages: {
    where: {
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: { createdAt: "desc" as const },
    take: 1,
    include: {
      sender: true,
      replyTo: {
        select: { id: true, senderId: true, type: true, body: true, deletedAt: true },
      },
      reactions: true,
    },
  },
};

/** Ensures the user is a member of the conversation and returns member IDs. */
export async function requireConversationMember(
  userId: string,
  conversationId: string,
): Promise<{ conversation: Conversation; memberIds: string[] }> {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: { members: { select: { userId: true } } },
  });

  if (!conversation) {
    throw new HttpError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
  }

  const memberIds = conversation.members.map((m) => m.userId);
  if (!memberIds.includes(userId)) {
    throw new HttpError(403, "You are not a member of this conversation", "FORBIDDEN");
  }

  return { conversation, memberIds };
}

/** Lists all conversations for the signed-in user with latest message and unread count. */
export async function listConversations(userId: string): Promise<ConversationSummary[]> {
  const rows = await prisma.conversation.findMany({
    where: { members: { some: { userId } } },
    include: {
      ...CONVERSATION_INCLUDE,
      messages: {
        ...CONVERSATION_INCLUDE.messages,
        where: {
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const summaries: ConversationSummary[] = [];
  for (const row of rows) {
    const myMembership = row.members.find((m) => m.userId === userId);
    const lastReadAt = myMembership?.lastReadAt ?? null;

    const unreadCount = await prisma.message.count({
      where: {
        conversationId: row.id,
        senderId: { not: userId },
        deletedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        ...(lastReadAt ? { createdAt: { gt: lastReadAt } } : {}),
      },
    });

    summaries.push(serializeConversation(row, unreadCount));
  }

  return summaries;
}

/** Fetches a single conversation if the signed-in user is a member. */
export async function getConversationById(
  userId: string,
  conversationId: string,
): Promise<ConversationSummary> {
  await requireConversationMember(userId, conversationId);

  const row = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      ...CONVERSATION_INCLUDE,
      messages: {
        ...CONVERSATION_INCLUDE.messages,
        where: {
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      },
    },
  });

  if (!row) {
    throw new HttpError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
  }

  const myMembership = row.members.find((m) => m.userId === userId);
  const unreadCount = await prisma.message.count({
    where: {
      conversationId: row.id,
      senderId: { not: userId },
      deletedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      ...(myMembership?.lastReadAt ? { createdAt: { gt: myMembership.lastReadAt } } : {}),
    },
  });

  return serializeConversation(row, unreadCount);
}

/** Creates a 1:1 or group conversation, or reuses an existing 1:1 thread between two contacts. */
export async function getOrCreateConversation(
  userId: string,
  input: CreateConversationInput,
): Promise<ConversationSummary> {
  const otherMemberIds = Array.from(new Set(input.memberIds.filter((id) => id !== userId)));
  if (otherMemberIds.length === 0) {
    throw new HttpError(400, "Select at least one other person", "INVALID_MEMBERS");
  }

  if (input.type === "DIRECT") {
    if (otherMemberIds.length !== 1) {
      throw new HttpError(
        400,
        "Direct conversations must include exactly one contact",
        "INVALID_DIRECT_MEMBERS",
      );
    }

    const targetId = otherMemberIds[0] as string;
    if (await isBlockedBetween(userId, targetId)) {
      throw new HttpError(403, "Cannot message a blocked user", "CONTACT_BLOCKED");
    }
    if (!(await areContactsAccepted(userId, targetId))) {
      throw new HttpError(
        403,
        "You must be accepted contacts before starting a direct chat",
        "CONTACT_REQUIRED",
      );
    }

    const existing = await prisma.conversation.findFirst({
      where: {
        type: "DIRECT",
        AND: [{ members: { some: { userId } } }, { members: { some: { userId: targetId } } }],
      },
      include: CONVERSATION_INCLUDE,
    });

    if (existing) {
      return serializeConversation(existing, 0);
    }

    const created = await prisma.conversation.create({
      data: {
        type: "DIRECT",
        members: {
          create: [
            { userId, role: "ADMIN" },
            { userId: targetId, role: "MEMBER" },
          ],
        },
      },
      include: CONVERSATION_INCLUDE,
    });

    return serializeConversation(created, 0);
  }

  // GROUP conversation
  for (const memberId of otherMemberIds) {
    if (await isBlockedBetween(userId, memberId)) {
      throw new HttpError(403, "Cannot add a blocked user to a group", "CONTACT_BLOCKED");
    }
  }

  const usersCount = await prisma.user.count({ where: { id: { in: otherMemberIds } } });
  if (usersCount !== otherMemberIds.length) {
    throw new HttpError(404, "One or more selected members were not found", "USER_NOT_FOUND");
  }

  const created = await prisma.conversation.create({
    data: {
      type: "GROUP",
      title: input.title?.trim() || "New Group",
      members: {
        create: [
          { userId, role: "ADMIN" },
          ...otherMemberIds.map((memberId) => ({ userId: memberId, role: "MEMBER" as const })),
        ],
      },
    },
    include: CONVERSATION_INCLUDE,
  });

  return serializeConversation(created, 0);
}

/** Updates the signed-in user's read cursor and broadcasts a read receipt event. */
export async function markConversationRead(
  userId: string,
  conversationId: string,
): Promise<{ lastReadAt: string }> {
  const { memberIds } = await requireConversationMember(userId, conversationId);
  const now = new Date();

  await prisma.member.update({
    where: {
      conversationId_userId: {
        conversationId,
        userId,
      },
    },
    data: { lastReadAt: now },
  });

  const lastReadAt = now.toISOString();
  emitToUsers(memberIds, "conversation:read", {
    conversationId,
    userId,
    lastReadAt,
  });

  return { lastReadAt };
}

/** Updates the disappearing messages timer (in seconds, or null to disable) on a conversation. */
export async function updateDisappearTimer(
  userId: string,
  conversationId: string,
  disappearAfter: number | null,
): Promise<ConversationSummary> {
  await requireConversationMember(userId, conversationId);

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { disappearAfter },
  });

  return getConversationById(userId, conversationId);
}
