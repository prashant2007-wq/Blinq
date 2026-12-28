import {
  createConversationSchema,
  updateDisappearTimerSchema,
  type CreateConversationInput,
  type UpdateDisappearTimerInput,
} from "@blinq/shared";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import {
  getConversationById,
  getOrCreateConversation,
  listConversations,
  markConversationRead,
  updateDisappearTimer,
} from "../services/conversation.service.js";
import { listMessages } from "../services/message.service.js";

export const conversationsRouter = Router();

conversationsRouter.use(requireAuth);

conversationsRouter.get("/", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const conversations = await listConversations(req.user.id);
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

conversationsRouter.post("/", validateBody(createConversationSchema), async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const conversation = await getOrCreateConversation(
      req.user.id,
      req.body as CreateConversationInput,
    );
    res.status(201).json({ conversation });
  } catch (err) {
    next(err);
  }
});

conversationsRouter.get("/:id", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new HttpError(400, "Missing conversation ID", "INVALID_ID");
    const conversation = await getConversationById(req.user.id, id);
    res.json({ conversation });
  } catch (err) {
    next(err);
  }
});

conversationsRouter.get("/:id/messages", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new HttpError(400, "Missing conversation ID", "INVALID_ID");
    const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined;
    const limitRaw = typeof req.query.limit === "string" ? Number(req.query.limit) : undefined;
    const page = await listMessages(
      req.user.id,
      id,
      cursor,
      Number.isFinite(limitRaw) ? limitRaw : 40,
    );
    res.json(page);
  } catch (err) {
    next(err);
  }
});

conversationsRouter.post("/:id/read", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new HttpError(400, "Missing conversation ID", "INVALID_ID");
    const result = await markConversationRead(req.user.id, id);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

conversationsRouter.patch(
  "/:id/disappear",
  validateBody(updateDisappearTimerSchema),
  async (req, res, next) => {
    try {
      if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!id) throw new HttpError(400, "Missing conversation ID", "INVALID_ID");
      const { disappearAfter } = req.body as UpdateDisappearTimerInput;
      const conversation = await updateDisappearTimer(req.user.id, id, disappearAfter);
      res.json({ conversation });
    } catch (err) {
      next(err);
    }
  },
);
