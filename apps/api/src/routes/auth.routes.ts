import { qrConfirmSchema, type QrConfirmInput } from "@blinq/shared";
import { Router } from "express";
import { requireAuth, requireFirebaseAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { authRateLimiter } from "../middleware/rateLimit.js";
import { validateBody } from "../middleware/validate.js";
import {
  confirmQrSession,
  createQrSession,
  getQrSessionStatus,
} from "../services/qrAuth.service.js";
import { syncUserSession } from "../services/user.service.js";

export const authRouter = Router();

/** Exchanges a verified Firebase ID token for a synced PostgreSQL user session. */
authRouter.post("/session", authRateLimiter, requireFirebaseAuth, async (req, res, next) => {
  try {
    if (!req.firebaseUser) {
      throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    }
    const session = await syncUserSession(req.firebaseUser);
    res.json(session);
  } catch (err) {
    next(err);
  }
});

/** Creates a short-lived QR pairing session for signing into a desktop browser. */
authRouter.post("/qr", authRateLimiter, async (_req, res, next) => {
  try {
    const session = await createQrSession();
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
});

/** Polls the approval state of a QR pairing session. */
authRouter.get("/qr/:sessionId", authRateLimiter, async (req, res, next) => {
  try {
    const sessionId = Array.isArray(req.params.sessionId)
      ? req.params.sessionId[0]
      : req.params.sessionId;
    if (!sessionId) {
      throw new HttpError(400, "Missing QR session ID", "INVALID_QR_SESSION");
    }
    const status = await getQrSessionStatus(sessionId);
    res.json(status);
  } catch (err) {
    next(err);
  }
});

/** Confirms a QR pairing session from an already signed-in mobile or trusted device. */
authRouter.post(
  "/qr/:sessionId/confirm",
  authRateLimiter,
  requireAuth,
  validateBody(qrConfirmSchema),
  async (req, res, next) => {
    try {
      if (!req.user) {
        throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
      }
      const sessionId = Array.isArray(req.params.sessionId)
        ? req.params.sessionId[0]
        : req.params.sessionId;
      if (!sessionId) {
        throw new HttpError(400, "Missing QR session ID", "INVALID_QR_SESSION");
      }
      const { secret } = req.body as QrConfirmInput;
      const result = await confirmQrSession(sessionId, secret, req.user);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
