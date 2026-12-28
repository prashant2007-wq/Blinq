import crypto from "node:crypto";
import type {
  ContactInviteAcceptResponse,
  ContactInviteCreateResponse,
  ContactInvitePreviewResponse,
} from "@blinq/shared";
import type { User } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { getRedis } from "../config/redis.js";
import { HttpError } from "../middleware/errorHandler.js";
import { isBlockedBetween, serializePublicUser } from "./contact.service.js";
import { getOrCreateConversation } from "./conversation.service.js";

const INVITE_TTL_SECONDS = 24 * 60 * 60; // 24 hours
const REDIS_PREFIX = "blinq:invite:";

interface InviteRecord {
  code: string;
  inviterId: string;
  expiresAtMs: number;
}

const memoryInvites = new Map<string, InviteRecord>();

async function getReadyRedis() {
  const redis = getRedis();
  if (!redis) return null;
  try {
    if (redis.status === "ready") return redis;
    if (redis.status === "wait") {
      await Promise.race([
        redis.connect(),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Redis timeout")), 300)),
      ]);
      await redis.ping();
      return redis;
    }
    return null;
  } catch {
    return null;
  }
}

async function saveInvite(record: InviteRecord): Promise<void> {
  const ttl = Math.max(1, Math.ceil((record.expiresAtMs - Date.now()) / 1000));
  const redis = await getReadyRedis();
  if (redis) {
    try {
      await redis.set(`${REDIS_PREFIX}${record.code}`, JSON.stringify(record), "EX", ttl);
      return;
    } catch {
      // Fall back to memory
    }
  }
  memoryInvites.set(record.code, record);
}

async function loadInvite(code: string): Promise<InviteRecord | null> {
  const redis = await getReadyRedis();
  if (redis) {
    try {
      const raw = await redis.get(`${REDIS_PREFIX}${code}`);
      if (raw) return JSON.parse(raw) as InviteRecord;
    } catch {
      // Fall back to memory
    }
  }
  return memoryInvites.get(code) ?? null;
}

/** Creates a 24-hour shareable contact invite link for the signed-in user. */
export async function createContactInvite(user: User): Promise<ContactInviteCreateResponse> {
  const code = crypto.randomBytes(8).toString("hex");
  const expiresAtMs = Date.now() + INVITE_TTL_SECONDS * 1000;

  await saveInvite({
    code,
    inviterId: user.id,
    expiresAtMs,
  });

  return {
    code,
    expiresAt: new Date(expiresAtMs).toISOString(),
    inviter: serializePublicUser(user),
  };
}

/** Public preview of a shareable invite link so recipients see who invited them. */
export async function getContactInvite(code: string): Promise<ContactInvitePreviewResponse> {
  const record = await loadInvite(code);
  if (!record || record.expiresAtMs <= Date.now()) {
    throw new HttpError(404, "This invite link is invalid or has expired", "INVITE_EXPIRED");
  }

  const inviter = await prisma.user.findUnique({ where: { id: record.inviterId } });
  if (!inviter) {
    throw new HttpError(404, "Inviter account no longer exists", "USER_NOT_FOUND");
  }

  return {
    code: record.code,
    expiresAt: new Date(record.expiresAtMs).toISOString(),
    inviter: serializePublicUser(inviter),
  };
}

/** Accepts a shareable invite link, creates an ACCEPTED contact link, and opens their 1:1 chat. */
export async function acceptContactInvite(
  currentUserId: string,
  code: string,
): Promise<ContactInviteAcceptResponse> {
  const record = await loadInvite(code);
  if (!record || record.expiresAtMs <= Date.now()) {
    throw new HttpError(404, "This invite link is invalid or has expired", "INVITE_EXPIRED");
  }

  if (record.inviterId === currentUserId) {
    throw new HttpError(400, "You cannot accept your own invite link", "SELF_INVITE");
  }

  if (await isBlockedBetween(currentUserId, record.inviterId)) {
    throw new HttpError(403, "Cannot connect with a blocked user", "CONTACT_BLOCKED");
  }

  const inviter = await prisma.user.findUnique({ where: { id: record.inviterId } });
  if (!inviter) {
    throw new HttpError(404, "Inviter account no longer exists", "USER_NOT_FOUND");
  }

  const existing = await prisma.contact.findFirst({
    where: {
      OR: [
        { userId: record.inviterId, contactId: currentUserId },
        { userId: currentUserId, contactId: record.inviterId },
      ],
    },
  });

  if (existing) {
    if (existing.status !== "ACCEPTED") {
      await prisma.contact.update({
        where: { id: existing.id },
        data: { status: "ACCEPTED" },
      });
    }
  } else {
    await prisma.contact.create({
      data: {
        userId: record.inviterId,
        contactId: currentUserId,
        status: "ACCEPTED",
      },
    });
  }

  const conversation = await getOrCreateConversation(currentUserId, {
    type: "DIRECT",
    memberIds: [record.inviterId],
  });

  return {
    conversationId: conversation.id,
    inviter: serializePublicUser(inviter),
  };
}
