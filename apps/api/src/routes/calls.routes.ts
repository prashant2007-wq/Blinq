import { startCallSchema, type StartCallInput } from "@blinq/shared";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import {
  acceptCall,
  declineCall,
  endCall,
  getCallById,
  listCallHistory,
  startCall,
} from "../services/call.service.js";

export const callsRouter = Router();

callsRouter.use(requireAuth);

callsRouter.get("/", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const calls = await listCallHistory(req.user.id);
    res.json({ calls });
  } catch (err) {
    next(err);
  }
});

callsRouter.post("/", validateBody(startCallSchema), async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const payload = await startCall(req.user, req.body as StartCallInput);
    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
});

callsRouter.get("/:id", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new HttpError(400, "Missing call ID", "INVALID_ID");
    const payload = await getCallById(req.user, id);
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

callsRouter.post("/:id/accept", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new HttpError(400, "Missing call ID", "INVALID_ID");
    const payload = await acceptCall(req.user, id);
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

callsRouter.post("/:id/decline", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new HttpError(400, "Missing call ID", "INVALID_ID");
    const call = await declineCall(req.user, id);
    res.json({ call });
  } catch (err) {
    next(err);
  }
});

callsRouter.post("/:id/end", async (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) throw new HttpError(400, "Missing call ID", "INVALID_ID");
    const call = await endCall(req.user, id);
    res.json({ call });
  } catch (err) {
    next(err);
  }
});
