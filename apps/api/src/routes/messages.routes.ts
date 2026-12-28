import {
  editMessageSchema,
  sendMessageSchema,
  toggleReactionSchema,
  type EditMessageInput,
  type SendMessageInput,
  type ToggleReactionInput,
} from "@blinq/shared";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import {
  deleteMessage,
  editMessage,
  sendMessage,
  toggleReaction,
} from "../services/message.service.js";

export const messagesRouter = Router();

messagesRouter.use(requireAuth);

messagesRouter.post("/", validateBody(sendMessageSchema), async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const message = await sendMessage(req.user.id, req.body as SendMessageInput);
    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
});

messagesRouter.patch("/:id", validateBody(editMessageSchema), async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new HttpError(400, "Missing message ID", "INVALID_ID");
    const { body } = req.body as EditMessageInput;
    const message = await editMessage(req.user.id, id, body);
    res.json({ message });
  } catch (err) {
    next(err);
  }
});

messagesRouter.delete("/:id", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new HttpError(400, "Missing message ID", "INVALID_ID");
    const result = await deleteMessage(req.user.id, id);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

messagesRouter.post(
  "/:id/reactions",
  validateBody(toggleReactionSchema),
  async (req, res, next) => {
    try {
      if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!id) throw new HttpError(400, "Missing message ID", "INVALID_ID");
      const { emoji } = req.body as ToggleReactionInput;
      const result = await toggleReaction(req.user.id, id, emoji);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
