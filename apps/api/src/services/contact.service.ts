import type {
  ContactRecord,
  ContactRelationship,
  ContactsOverview,
  PublicUser,
  UserSearchResult,
} from "@blinq/shared";
import type { Contact, User } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../middleware/errorHandler.js";

export function serializePublicUser(user: User, isOnline = false): PublicUser {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    avatar: user.avatar,
    bio: user.bio,
    lastSeen: user.lastSeen.toISOString(),
    isOnline,
  };
}

function serializeContact(row: Contact & { user?: User; contact?: User }): ContactRecord {
  return {
    id: row.id,
    userId: row.userId,
    contactId: row.contactId,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ...(row.user ? { user: serializePublicUser(row.user) } : {}),
    ...(row.contact ? { contact: serializePublicUser(row.contact) } : {}),
  };
}

/** Checks whether two users have an ACCEPTED contact relationship in either direction. */
export async function areContactsAccepted(userA: string, userB: string): Promise<boolean> {
  if (userA === userB) return false;
  const match = await prisma.contact.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { userId: userA, contactId: userB },
        { userId: userB, contactId: userA },
      ],
    },
    select: { id: true },
  });
  return Boolean(match);
}

/** Checks whether either user has blocked the other. */
export async function isBlockedBetween(userA: string, userB: string): Promise<boolean> {
  if (userA === userB) return false;
  const blocked = await prisma.contact.findFirst({
    where: {
      status: "BLOCKED",
      OR: [
        { userId: userA, contactId: userB },
        { userId: userB, contactId: userA },
      ],
    },
    select: { id: true },
  });
  return Boolean(blocked);
}

/** Searches users by @username or display name, annotated with contact relationship state. */
export async function searchUsers(
  currentUserId: string,
  rawQuery: string,
): Promise<UserSearchResult[]> {
  const cleaned = rawQuery.trim().replace(/^@+/, "");
  if (cleaned.length < 2) return [];

  const isEmailQuery = cleaned.includes("@");
  const users = await prisma.user.findMany({
    where: {
      id: { not: currentUserId },
      NOT: { username: { startsWith: "blinq_" } },
      OR: isEmailQuery
        ? [{ email: { equals: cleaned, mode: "insensitive" } }]
        : [
            { username: { contains: cleaned, mode: "insensitive" } },
            { name: { contains: cleaned, mode: "insensitive" } },
          ],
    },
    orderBy: [{ username: "asc" }],
    take: 20,
  });

  if (users.length === 0) return [];

  const candidateIds = users.map((u) => u.id);
  const relations = await prisma.contact.findMany({
    where: {
      OR: [
        { userId: currentUserId, contactId: { in: candidateIds } },
        { userId: { in: candidateIds }, contactId: currentUserId },
      ],
    },
  });

  const results: UserSearchResult[] = [];
  for (const candidate of users) {
    const outgoing = relations.find(
      (r) => r.userId === currentUserId && r.contactId === candidate.id,
    );
    const incoming = relations.find(
      (r) => r.userId === candidate.id && r.contactId === currentUserId,
    );

    if (incoming?.status === "BLOCKED") {
      continue;
    }

    let relationship: ContactRelationship = "NONE";
    let contactRecordId: string | null = null;

    if (outgoing?.status === "BLOCKED") {
      relationship = "BLOCKED";
      contactRecordId = outgoing.id;
    } else if (outgoing?.status === "ACCEPTED" || incoming?.status === "ACCEPTED") {
      relationship = "ACCEPTED";
      contactRecordId = outgoing?.id ?? incoming?.id ?? null;
    } else if (outgoing?.status === "PENDING") {
      relationship = "PENDING_SENT";
      contactRecordId = outgoing.id;
    } else if (incoming?.status === "PENDING") {
      relationship = "PENDING_RECEIVED";
      contactRecordId = incoming.id;
    }

    results.push({
      ...serializePublicUser(candidate),
      relationship,
      contactRecordId,
    });
  }

  return results;
}

/** Lists accepted contacts, incoming/outgoing invites, and blocked users for the signed-in user. */
export async function listContacts(currentUserId: string): Promise<ContactsOverview> {
  const rows = await prisma.contact.findMany({
    where: {
      OR: [{ userId: currentUserId }, { contactId: currentUserId }],
    },
    include: {
      user: true,
      contact: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  const accepted: ContactRecord[] = [];
  const incoming: ContactRecord[] = [];
  const outgoing: ContactRecord[] = [];
  const blocked: ContactRecord[] = [];

  for (const row of rows) {
    const serialized = serializeContact(row);
    if (row.status === "ACCEPTED") {
      accepted.push(serialized);
    } else if (row.status === "PENDING") {
      if (row.contactId === currentUserId) {
        incoming.push(serialized);
      } else {
        outgoing.push(serialized);
      }
    } else if (row.status === "BLOCKED" && row.userId === currentUserId) {
      blocked.push(serialized);
    }
  }

  return { accepted, incoming, outgoing, blocked };
}

/** Sends a contact invite (or auto-accepts if a reciprocal pending invite already exists). */
export async function sendContactRequest(
  currentUserId: string,
  targetUserId: string,
): Promise<ContactRecord> {
  if (currentUserId === targetUserId) {
    throw new HttpError(400, "You cannot add yourself as a contact", "INVALID_CONTACT_TARGET");
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) {
    throw new HttpError(404, "User not found", "USER_NOT_FOUND");
  }

  const existing = await prisma.contact.findMany({
    where: {
      OR: [
        { userId: currentUserId, contactId: targetUserId },
        { userId: targetUserId, contactId: currentUserId },
      ],
    },
    include: { user: true, contact: true },
  });

  const blocked = existing.find((r) => r.status === "BLOCKED");
  if (blocked) {
    throw new HttpError(403, "Cannot send a request to a blocked user", "CONTACT_BLOCKED");
  }

  const accepted = existing.find((r) => r.status === "ACCEPTED");
  if (accepted) {
    return serializeContact(accepted);
  }

  const outgoingPending = existing.find(
    (r) => r.userId === currentUserId && r.status === "PENDING",
  );
  if (outgoingPending) {
    return serializeContact(outgoingPending);
  }

  const incomingPending = existing.find((r) => r.userId === targetUserId && r.status === "PENDING");
  if (incomingPending) {
    const updated = await prisma.contact.update({
      where: { id: incomingPending.id },
      data: { status: "ACCEPTED" },
      include: { user: true, contact: true },
    });
    return serializeContact(updated);
  }

  const created = await prisma.contact.create({
    data: {
      userId: currentUserId,
      contactId: targetUserId,
      status: "PENDING",
    },
    include: { user: true, contact: true },
  });

  return serializeContact(created);
}

/** Accepts or declines an incoming pending contact request. */
export async function respondContactRequest(
  currentUserId: string,
  requestId: string,
  action: "ACCEPT" | "DECLINE",
): Promise<{ status: "ACCEPTED" | "DECLINED"; contact?: ContactRecord }> {
  const row = await prisma.contact.findUnique({ where: { id: requestId } });
  if (!row) {
    throw new HttpError(404, "Contact request not found", "CONTACT_REQUEST_NOT_FOUND");
  }

  if (row.contactId !== currentUserId) {
    throw new HttpError(403, "You can only respond to incoming requests", "FORBIDDEN");
  }

  if (row.status !== "PENDING") {
    throw new HttpError(400, "Contact request has already been handled", "INVALID_REQUEST_STATE");
  }

  if (action === "DECLINE") {
    await prisma.contact.delete({ where: { id: requestId } });
    return { status: "DECLINED" };
  }

  const updated = await prisma.contact.update({
    where: { id: requestId },
    data: { status: "ACCEPTED" },
    include: { user: true, contact: true },
  });

  return { status: "ACCEPTED", contact: serializeContact(updated) };
}

/** Blocks a user and removes any existing accepted or pending contact link between them. */
export async function blockUser(
  currentUserId: string,
  targetUserId: string,
): Promise<ContactRecord> {
  if (currentUserId === targetUserId) {
    throw new HttpError(400, "You cannot block yourself", "INVALID_BLOCK_TARGET");
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) {
    throw new HttpError(404, "User not found", "USER_NOT_FOUND");
  }

  await prisma.contact.deleteMany({
    where: {
      OR: [
        { userId: currentUserId, contactId: targetUserId },
        { userId: targetUserId, contactId: currentUserId },
      ],
    },
  });

  const blocked = await prisma.contact.create({
    data: {
      userId: currentUserId,
      contactId: targetUserId,
      status: "BLOCKED",
    },
    include: { user: true, contact: true },
  });

  return serializeContact(blocked);
}

/** Unblocks a previously blocked user. */
export async function unblockUser(currentUserId: string, targetUserId: string): Promise<void> {
  await prisma.contact.deleteMany({
    where: {
      userId: currentUserId,
      contactId: targetUserId,
      status: "BLOCKED",
    },
  });
}

/** Removes an accepted contact connection in either direction. */
export async function removeContact(currentUserId: string, targetUserId: string): Promise<void> {
  await prisma.contact.deleteMany({
    where: {
      status: "ACCEPTED",
      OR: [
        { userId: currentUserId, contactId: targetUserId },
        { userId: targetUserId, contactId: currentUserId },
      ],
    },
  });
}
