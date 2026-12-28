import crypto from "node:crypto";
import type { CallJoinPayload, CallRecord, StartCallInput } from "@blinq/shared";
import type { Call, Conversation, User } from "@prisma/client";
import { AccessToken } from "livekit-server-sdk";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../middleware/errorHandler.js";
import { emitToUsers } from "../socket/emitter.js";
import { areContactsAccepted, isBlockedBetween, serializePublicUser } from "./contact.service.js";
import { requireConversationMember } from "./conversation.service.js";
import { isUserOnline } from "./presence.service.js";

type CallRow = Call & {
  starter: User;
  conversation: Pick<Conversation, "id" | "type" | "title">;
};

function serializeCall(row: CallRow): CallRecord {
  return {
    id: row.id,
    conversationId: row.conversationId,
    conversationType: row.conversation.type,
    conversationTitle: row.conversation.title,
    startedBy: row.startedBy,
    starter: serializePublicUser(row.starter, isUserOnline(row.startedBy)),
    type: row.type,
    status: row.status,
    roomName: row.roomName,
    startedAt: row.startedAt.toISOString(),
    endedAt: row.endedAt?.toISOString() ?? null,
  };
}

async function createLiveKitToken(
  roomName: string,
  user: User,
): Promise<{
  token: string;
  livekitUrl: string;
}> {
  const apiKey = process.env.LIVEKIT_API_KEY?.trim();
  const apiSecret = process.env.LIVEKIT_API_SECRET?.trim();
  const livekitUrl = process.env.LIVEKIT_URL?.trim();

  if (!apiKey || !apiSecret || !livekitUrl) {
    return { token: "", livekitUrl: "" };
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity: user.id,
    name: user.name,
    ttl: "2h",
  });

  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await at.toJwt();
  return { token, livekitUrl };
}

/** Starts a contacts-only 1:1 or group call and notifies other members via Socket.IO. */
export async function startCall(user: User, input: StartCallInput): Promise<CallJoinPayload> {
  const { conversation, memberIds } = await requireConversationMember(
    user.id,
    input.conversationId,
  );

  if (conversation.type === "DIRECT") {
    const peerId = memberIds.find((id) => id !== user.id);
    if (!peerId) {
      throw new HttpError(400, "Invalid direct conversation", "INVALID_CALL_TARGET");
    }
    if (await isBlockedBetween(user.id, peerId)) {
      throw new HttpError(403, "Cannot call a blocked user", "CALL_BLOCKED");
    }
    if (!(await areContactsAccepted(user.id, peerId))) {
      throw new HttpError(
        403,
        "Contacts-only calling: add and accept this user as a contact first",
        "CONTACTS_ONLY_CALLING",
      );
    }
  }

  const roomName = `blinq-${conversation.id.slice(-6)}-${crypto.randomBytes(4).toString("hex")}`;
  const created = await prisma.call.create({
    data: {
      conversationId: conversation.id,
      startedBy: user.id,
      type: input.type,
      status: "RINGING",
      roomName,
    },
    include: {
      starter: true,
      conversation: { select: { id: true, type: true, title: true } },
    },
  });

  const call = serializeCall(created);
  const recipients = memberIds.filter((id) => id !== user.id);
  emitToUsers(recipients, "call:incoming", { call });

  const { token, livekitUrl } = await createLiveKitToken(roomName, user);
  return { call, token, livekitUrl };
}

/** Accepts a ringing call, marks it ACTIVE, and returns a LiveKit join token. */
export async function acceptCall(user: User, callId: string): Promise<CallJoinPayload> {
  const existing = await prisma.call.findUnique({
    where: { id: callId },
    include: {
      starter: true,
      conversation: { select: { id: true, type: true, title: true } },
    },
  });

  if (!existing) {
    throw new HttpError(404, "Call not found", "CALL_NOT_FOUND");
  }

  const { memberIds } = await requireConversationMember(user.id, existing.conversationId);

  if (
    existing.status === "ENDED" ||
    existing.status === "DECLINED" ||
    existing.status === "MISSED"
  ) {
    throw new HttpError(410, "This call has already ended", "CALL_ENDED");
  }

  const updated =
    existing.status === "RINGING"
      ? await prisma.call.update({
          where: { id: callId },
          data: { status: "ACTIVE" },
          include: {
            starter: true,
            conversation: { select: { id: true, type: true, title: true } },
          },
        })
      : existing;

  emitToUsers(memberIds, "call:accepted", { callId, userId: user.id });

  const { token, livekitUrl } = await createLiveKitToken(updated.roomName, user);
  return { call: serializeCall(updated), token, livekitUrl };
}

/** Declines an incoming ringing call and notifies conversation members. */
export async function declineCall(user: User, callId: string): Promise<CallRecord> {
  const existing = await prisma.call.findUnique({ where: { id: callId } });
  if (!existing) {
    throw new HttpError(404, "Call not found", "CALL_NOT_FOUND");
  }

  const { memberIds } = await requireConversationMember(user.id, existing.conversationId);

  const updated = await prisma.call.update({
    where: { id: callId },
    data: {
      status: "DECLINED",
      endedAt: existing.endedAt ?? new Date(),
    },
    include: {
      starter: true,
      conversation: { select: { id: true, type: true, title: true } },
    },
  });

  emitToUsers(memberIds, "call:declined", { callId, userId: user.id });
  return serializeCall(updated);
}

/** Ends an active or ringing call and notifies all participants. */
export async function endCall(user: User, callId: string): Promise<CallRecord> {
  const existing = await prisma.call.findUnique({ where: { id: callId } });
  if (!existing) {
    throw new HttpError(404, "Call not found", "CALL_NOT_FOUND");
  }

  const { memberIds } = await requireConversationMember(user.id, existing.conversationId);

  const now = new Date();
  const nextStatus = existing.status === "RINGING" ? "MISSED" : "ENDED";

  const updated = await prisma.call.update({
    where: { id: callId },
    data: {
      status: existing.endedAt ? existing.status : nextStatus,
      endedAt: existing.endedAt ?? now,
    },
    include: {
      starter: true,
      conversation: { select: { id: true, type: true, title: true } },
    },
  });

  const endedAt = (updated.endedAt ?? now).toISOString();
  emitToUsers(memberIds, "call:ended", { callId, endedAt });
  return serializeCall(updated);
}

/** Fetches a call and mints a LiveKit join token for an authorized member. */
export async function getCallById(user: User, callId: string): Promise<CallJoinPayload> {
  const existing = await prisma.call.findUnique({
    where: { id: callId },
    include: {
      starter: true,
      conversation: { select: { id: true, type: true, title: true } },
    },
  });

  if (!existing) {
    throw new HttpError(404, "Call not found", "CALL_NOT_FOUND");
  }

  await requireConversationMember(user.id, existing.conversationId);
  const { token, livekitUrl } = await createLiveKitToken(existing.roomName, user);
  return { call: serializeCall(existing), token, livekitUrl };
}

/** Lists recent calls across all conversations the signed-in user belongs to. */
export async function listCallHistory(userId: string): Promise<CallRecord[]> {
  const rows = await prisma.call.findMany({
    where: {
      conversation: {
        members: {
          some: { userId },
        },
      },
    },
    include: {
      starter: true,
      conversation: { select: { id: true, type: true, title: true } },
    },
    orderBy: { startedAt: "desc" },
    take: 40,
  });

  return rows.map(serializeCall);
}
