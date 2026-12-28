import { Router } from "express";
import { requireFirebaseAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { authRateLimiter } from "../middleware/rateLimit.js";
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
