import {
  respondContactRequestSchema,
  sendContactRequestSchema,
  type RespondContactRequestInput,
  type SendContactRequestInput,
} from "@blinq/shared";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import {
  blockUser,
  listContacts,
  removeContact,
  respondContactRequest,
  sendContactRequest,
  unblockUser,
} from "../services/contact.service.js";
import {
  acceptContactInvite,
  createContactInvite,
  getContactInvite,
} from "../services/invite.service.js";

export const contactsRouter = Router();

contactsRouter.get("/invite/:code", async (req, res, next) => {
  try {
    const code = Array.isArray(req.params.code) ? req.params.code[0] : req.params.code;
    if (!code) throw new HttpError(400, "Missing invite code", "INVALID_INVITE");
    const preview = await getContactInvite(code);
    res.json(preview);
  } catch (err) {
    next(err);
  }
});

contactsRouter.use(requireAuth);

contactsRouter.post("/invite", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const invite = await createContactInvite(req.user);
    res.status(201).json(invite);
  } catch (err) {
    next(err);
  }
});

contactsRouter.post("/invite/:code/accept", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const code = Array.isArray(req.params.code) ? req.params.code[0] : req.params.code;
    if (!code) throw new HttpError(400, "Missing invite code", "INVALID_INVITE");
    const result = await acceptContactInvite(req.user.id, code);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

contactsRouter.get("/", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const overview = await listContacts(req.user.id);
    res.json(overview);
  } catch (err) {
    next(err);
  }
});

contactsRouter.post("/request", validateBody(sendContactRequestSchema), async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const { targetUserId } = req.body as SendContactRequestInput;
    const contact = await sendContactRequest(req.user.id, targetUserId);
    res.status(201).json({ contact });
  } catch (err) {
    next(err);
  }
});

contactsRouter.patch("/:id", validateBody(respondContactRequestSchema), async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const requestId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!requestId) throw new HttpError(400, "Missing contact request ID", "INVALID_ID");
    const { action } = req.body as RespondContactRequestInput;
    const result = await respondContactRequest(req.user.id, requestId, action);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

contactsRouter.post("/:targetUserId/block", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const targetUserId = Array.isArray(req.params.targetUserId)
      ? req.params.targetUserId[0]
      : req.params.targetUserId;
    if (!targetUserId) throw new HttpError(400, "Missing target user ID", "INVALID_ID");
    const contact = await blockUser(req.user.id, targetUserId);
    res.json({ contact });
  } catch (err) {
    next(err);
  }
});

contactsRouter.delete("/:targetUserId/block", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const targetUserId = Array.isArray(req.params.targetUserId)
      ? req.params.targetUserId[0]
      : req.params.targetUserId;
    if (!targetUserId) throw new HttpError(400, "Missing target user ID", "INVALID_ID");
    await unblockUser(req.user.id, targetUserId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

contactsRouter.delete("/:targetUserId", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const targetUserId = Array.isArray(req.params.targetUserId)
      ? req.params.targetUserId[0]
      : req.params.targetUserId;
    if (!targetUserId) throw new HttpError(400, "Missing target user ID", "INVALID_ID");
    await removeContact(req.user.id, targetUserId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
