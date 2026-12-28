import { signUploadSchema, uploadKindSchema, type SignUploadInput } from "@blinq/shared";
import express, { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import {
  createUploadSignature,
  resolveLocalUploadFile,
  saveLocalUpload,
} from "../services/upload.service.js";

export const uploadsRouter = Router();

uploadsRouter.post("/sign", requireAuth, validateBody(signUploadSchema), (req, res, next) => {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
    const signed = createUploadSignature(req.user.id, req.body as SignUploadInput);
    res.json(signed);
  } catch (err) {
    next(err);
  }
});

uploadsRouter.post(
  "/local",
  requireAuth,
  express.raw({ type: "*/*", limit: "26mb" }),
  async (req, res, next) => {
    try {
      if (!req.user) throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");

      const rawKind = req.headers["x-upload-kind"];
      const parsedKind = uploadKindSchema.safeParse(typeof rawKind === "string" ? rawKind : "");
      if (!parsedKind.success) {
        throw new HttpError(400, "Missing or invalid x-upload-kind header", "INVALID_UPLOAD_KIND");
      }

      const contentType = req.headers["content-type"] ?? "application/octet-stream";
      const encodedName = req.headers["x-file-name"];
      const fileName =
        typeof encodedName === "string" ? decodeURIComponent(encodedName) : "attachment";

      if (!Buffer.isBuffer(req.body) || req.body.byteLength === 0) {
        throw new HttpError(400, "Empty upload body", "EMPTY_UPLOAD");
      }

      const protocol = req.protocol;
      const host = req.get("host") ?? "localhost:4000";
      const publicBaseUrl = `${protocol}://${host}`;

      const result = await saveLocalUpload(
        parsedKind.data,
        contentType,
        fileName,
        req.body,
        publicBaseUrl,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);

uploadsRouter.get("/files/:fileName", async (req, res, next) => {
  try {
    const fileName = Array.isArray(req.params.fileName)
      ? req.params.fileName[0]
      : req.params.fileName;
    if (!fileName) throw new HttpError(400, "Missing file name", "INVALID_FILE_NAME");

    const filePath = await resolveLocalUploadFile(fileName);
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
});
