import type { SessionResponse, UpdateProfileInput, UserProfile } from "@blinq/shared";
import { Prisma, type User } from "@prisma/client";
import type { FirebaseClaims } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { prisma } from "../config/prisma.js";

const TEMP_USERNAME_PREFIX = "blinq_";

export function serializeUser(user: User): UserProfile {
  return {
    id: user.id,
    firebaseUid: user.firebaseUid,
    name: user.name,
    username: user.username,
    phone: user.phone,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    lastSeen: user.lastSeen.toISOString(),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

function buildTempUsername(uid: string): string {
  const clean =
    uid
      .replace(/[^a-z0-9]/gi, "")
      .toLowerCase()
      .slice(0, 12) || "member";
  return `${TEMP_USERNAME_PREFIX}${clean}`;
}

/** Finds or creates a user record from verified Firebase claims. */
export async function syncUserSession(claims: FirebaseClaims): Promise<SessionResponse> {
  let user = await prisma.user.findUnique({
    where: { firebaseUid: claims.uid },
  });

  if (!user) {
    const baseUsername = buildTempUsername(claims.uid);
    const displayName =
      claims.name?.trim() || claims.email?.split("@")[0] || claims.phoneNumber || "Blinq User";

    try {
      user = await prisma.user.create({
        data: {
          firebaseUid: claims.uid,
          name: displayName.slice(0, 50),
          username: baseUsername,
          email: claims.email ?? null,
          phone: claims.phoneNumber ?? null,
          avatar: claims.picture ?? null,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        user = await prisma.user.create({
          data: {
            firebaseUid: claims.uid,
            name: displayName.slice(0, 50),
            username: `${baseUsername.slice(0, 16)}_${Date.now().toString(36).slice(-4)}`,
            email: claims.email ?? null,
            phone: claims.phoneNumber ?? null,
            avatar: claims.picture ?? null,
          },
        });
      } else {
        throw err;
      }
    }
  } else {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { lastSeen: new Date() },
    });
  }

  return {
    user: serializeUser(user),
    needsOnboarding: user.username.startsWith(TEMP_USERNAME_PREFIX),
  };
}

/** Checks whether a username is free to claim (excluding the requesting user). */
export async function isUsernameAvailable(
  username: string,
  excludeUserId?: string,
): Promise<boolean> {
  const existing = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: { id: true },
  });

  if (!existing) return true;
  return existing.id === excludeUserId;
}

/** Updates a user's profile fields and verifies username uniqueness. */
export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<UserProfile> {
  const normalizedUsername = input.username.toLowerCase();
  if (normalizedUsername.startsWith(TEMP_USERNAME_PREFIX)) {
    throw new HttpError(
      400,
      "Choose a personal username without the blinq_ prefix",
      "INVALID_USERNAME",
    );
  }

  const available = await isUsernameAvailable(normalizedUsername, userId);
  if (!available) {
    throw new HttpError(409, "That username is already taken", "USERNAME_TAKEN");
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name,
        username: normalizedUsername,
        bio: input.bio ?? null,
        avatar: input.avatar ?? null,
        lastSeen: new Date(),
      },
    });
    return serializeUser(updated);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "That username is already taken", "USERNAME_TAKEN");
    }
    throw err;
  }
}
