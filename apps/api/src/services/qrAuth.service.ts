import crypto from "node:crypto";
import os from "node:os";
import type {
  PublicUser,
  QrSessionConfirmResponse,
  QrSessionCreateResponse,
  QrSessionStatusResponse,
} from "@blinq/shared";
import type { User } from "@prisma/client";
import { createFirebaseCustomToken } from "../config/firebase.js";
import { getRedis } from "../config/redis.js";
import { HttpError } from "../middleware/errorHandler.js";

const QR_TTL_SECONDS = 120;
const REDIS_PREFIX = "blinq:qr:";

interface QrSessionRecord {
  sessionId: string;
  secret: string;
  status: "pending" | "approved";
  expiresAtMs: number;
  customToken?: string;
  confirmedBy?: Pick<PublicUser, "name" | "username" | "avatar">;
}

// Local fallback when Redis is not running (e.g. local dev without Docker).
const memoryStore = new Map<string, QrSessionRecord>();

function pruneExpiredMemory(): void {
  const now = Date.now();
  for (const [key, entry] of memoryStore.entries()) {
    if (entry.expiresAtMs <= now) {
      memoryStore.delete(key);
    }
  }
}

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

async function saveRecord(record: QrSessionRecord): Promise<void> {
  const ttlSeconds = Math.max(1, Math.ceil((record.expiresAtMs - Date.now()) / 1000));
  const redis = await getReadyRedis();
  if (redis) {
    try {
      await redis.set(
        `${REDIS_PREFIX}${record.sessionId}`,
        JSON.stringify(record),
        "EX",
        ttlSeconds,
      );
      return;
    } catch {
      // Fall through to in-memory store.
    }
  }
  pruneExpiredMemory();
  memoryStore.set(record.sessionId, record);
}

async function loadRecord(sessionId: string): Promise<QrSessionRecord | null> {
  const redis = await getReadyRedis();
  if (redis) {
    try {
      const raw = await redis.get(`${REDIS_PREFIX}${sessionId}`);
      if (raw) {
        return JSON.parse(raw) as QrSessionRecord;
      }
    } catch {
      // Fall through to in-memory store.
    }
  }
  pruneExpiredMemory();
  return memoryStore.get(sessionId) ?? null;
}

async function deleteRecord(sessionId: string): Promise<void> {
  memoryStore.delete(sessionId);
  const redis = await getReadyRedis();
  if (redis) {
    await redis.del(`${REDIS_PREFIX}${sessionId}`).catch(() => undefined);
  }
}

function secretsMatch(expected: string, provided: string): boolean {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getLanIpv4(): string | undefined {
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family === "IPv4" && !entry.internal) {
        return entry.address;
      }
    }
  }
  return undefined;
}

/** Creates a short-lived QR pairing session for linking a desktop browser from mobile. */
export async function createQrSession(): Promise<QrSessionCreateResponse> {
  const sessionId = crypto.randomUUID();
  const secret = crypto.randomBytes(24).toString("hex");
  const expiresAtMs = Date.now() + QR_TTL_SECONDS * 1000;

  await saveRecord({
    sessionId,
    secret,
    status: "pending",
    expiresAtMs,
  });

  return {
    sessionId,
    secret,
    expiresAt: new Date(expiresAtMs).toISOString(),
    ttlSeconds: QR_TTL_SECONDS,
    lanHost: getLanIpv4(),
  };
}

/** Polls a QR pairing session. Once approved, delivers the one-time custom token and deletes it. */
export async function getQrSessionStatus(sessionId: string): Promise<QrSessionStatusResponse> {
  const record = await loadRecord(sessionId);
  if (!record || record.expiresAtMs <= Date.now()) {
    await deleteRecord(sessionId);
    return {
      status: "expired",
      expiresAt: new Date(record?.expiresAtMs ?? Date.now()).toISOString(),
    };
  }

  if (record.status === "approved" && record.customToken) {
    const response: QrSessionStatusResponse = {
      status: "approved",
      expiresAt: new Date(record.expiresAtMs).toISOString(),
      customToken: record.customToken,
      confirmedBy: record.confirmedBy,
    };
    await deleteRecord(sessionId);
    return response;
  }

  return {
    status: "pending",
    expiresAt: new Date(record.expiresAtMs).toISOString(),
  };
}

/** Approves a pending QR pairing session on behalf of the authenticated mobile user. */
export async function confirmQrSession(
  sessionId: string,
  secret: string,
  user: User,
): Promise<QrSessionConfirmResponse> {
  const record = await loadRecord(sessionId);
  if (!record || record.expiresAtMs <= Date.now()) {
    await deleteRecord(sessionId);
    throw new HttpError(
      410,
      "QR code expired. Generate a fresh code on your desktop browser.",
      "QR_EXPIRED",
    );
  }

  if (!secretsMatch(record.secret, secret)) {
    throw new HttpError(403, "Invalid QR pairing code.", "INVALID_QR_SECRET");
  }

  if (record.status === "approved") {
    return { ok: true, status: "approved" };
  }

  const customToken = await createFirebaseCustomToken(user.firebaseUid);

  await saveRecord({
    ...record,
    status: "approved",
    expiresAtMs: Math.max(record.expiresAtMs, Date.now() + 30_000),
    customToken,
    confirmedBy: {
      name: user.name,
      username: user.username,
      avatar: user.avatar,
    },
  });

  return { ok: true, status: "approved" };
}
