import { updateProfileSchema, usernameQuerySchema } from "@blinq/shared";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import { searchUsers } from "../services/contact.service.js";
import { isUsernameAvailable, serializeUser, updateUserProfile } from "../services/user.service.js";

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get("/me", (req, res) => {
  if (!req.user) {
    throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  }
  res.json({
    user: serializeUser(req.user),
    needsOnboarding: req.user.username.startsWith("blinq_"),
  });
});

usersRouter.patch("/me", validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    }
    const updated = await updateUserProfile(req.user.id, req.body);
    res.json({
      user: updated,
      needsOnboarding: false,
    });
  } catch (err) {
    next(err);
  }
});

usersRouter.get("/check-username", async (req, res, next) => {
  try {
    const parsed = usernameQuerySchema.safeParse({ username: req.query.username });
    if (!parsed.success) {
      res.status(400).json({
        available: false,
        error: parsed.error.issues[0]?.message ?? "Invalid username",
      });
      return;
    }
    const available = await isUsernameAvailable(parsed.data.username, req.user?.id);
    res.json({ available });
  } catch (err) {
    next(err);
  }
});

usersRouter.get("/search", async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    }
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const users = await searchUsers(req.user.id, q);
    res.json({ users });
  } catch (err) {
    next(err);
  }
});
