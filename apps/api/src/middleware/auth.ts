import type { User } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { verifyFirebaseToken } from "../config/firebase.js";
import { prisma } from "../config/prisma.js";
import { HttpError } from "./errorHandler.js";

export interface FirebaseClaims {
  uid: string;
  email?: string;
  phoneNumber?: string;
  name?: string;
  picture?: string;
}

declare module "express-serve-static-core" {
  interface Request {
    firebaseUser?: FirebaseClaims;
    user?: User;
  }
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new HttpError(401, "Missing Bearer authentication token", "UNAUTHORIZED");
  }
  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw new HttpError(401, "Empty Bearer authentication token", "UNAUTHORIZED");
  }
  return token;
}

/** Verifies the Firebase ID token and attaches decoded claims to `req.firebaseUser`. */
export async function requireFirebaseAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req);
    const decoded = await verifyFirebaseToken(token);
    req.firebaseUser = {
      uid: decoded.uid,
      email: decoded.email,
      phoneNumber: decoded.phone_number,
      name: typeof decoded.name === "string" ? decoded.name : undefined,
      picture: typeof decoded.picture === "string" ? decoded.picture : undefined,
    };
    next();
  } catch (err) {
    next(err);
  }
}

/** Verifies the Firebase ID token and loads the corresponding PostgreSQL user into `req.user`. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  requireFirebaseAuth(req, res, async (err?: unknown) => {
    if (err) {
      next(err);
      return;
    }
    try {
      const uid = req.firebaseUser?.uid;
      if (!uid) {
        next(new HttpError(401, "Unauthorized", "UNAUTHORIZED"));
        return;
      }
      const user = await prisma.user.findUnique({ where: { firebaseUid: uid } });
      if (!user) {
        next(new HttpError(401, "User session not initialized", "SESSION_REQUIRED"));
        return;
      }
      req.user = user;
      next();
    } catch (dbErr) {
      next(dbErr);
    }
  });
}
