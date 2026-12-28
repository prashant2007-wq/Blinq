import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  ALLOWED_MIME_TYPES,
  FILE_LIMITS,
  type SignedUploadResponse,
  type SignUploadInput,
  type UploadedFileResult,
  type UploadKind,
} from "@blinq/shared";
import { HttpError } from "../middleware/errorHandler.js";

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");

const MIME_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "audio/webm": ".webm",
  "audio/ogg": ".ogg",
  "audio/mp4": ".m4a",
  "audio/mpeg": ".mp3",
  "audio/wav": ".wav",
  "application/pdf": ".pdf",
  "text/plain": ".txt",
  "application/zip": ".zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
};

function normalizeMimeType(raw: string): string {
  return (raw.split(";")[0] ?? raw).trim().toLowerCase();
}

export function getMaxBytesForKind(kind: UploadKind): number {
  switch (kind) {
    case "IMAGE":
      return FILE_LIMITS.IMAGE_MAX_BYTES;
    case "VOICE":
      return FILE_LIMITS.VOICE_MAX_BYTES;
    case "AVATAR":
      return FILE_LIMITS.AVATAR_MAX_BYTES;
    case "FILE":
      return FILE_LIMITS.FILE_MAX_BYTES;
  }
}

export function validateUploadMetadata(
  kind: UploadKind,
  mimeType: string,
  fileSize: number,
): string {
  const normalizedMime = normalizeMimeType(mimeType);
  const maxBytes = getMaxBytesForKind(kind);

  if (fileSize <= 0 || fileSize > maxBytes) {
    throw new HttpError(
      400,
      `File exceeds ${Math.round(maxBytes / (1024 * 1024))} MB limit for ${kind}`,
      "FILE_TOO_LARGE",
    );
  }

  const allowed: readonly string[] =
    kind === "IMAGE" || kind === "AVATAR"
      ? ALLOWED_MIME_TYPES.IMAGE
      : kind === "VOICE"
        ? ALLOWED_MIME_TYPES.VOICE
        : [...ALLOWED_MIME_TYPES.FILE, ...ALLOWED_MIME_TYPES.IMAGE];

  if (!allowed.includes(normalizedMime)) {
    throw new HttpError(
      400,
      `Unsupported file type (${normalizedMime}) for ${kind}`,
      "UNSUPPORTED_MEDIA_TYPE",
    );
  }

  return normalizedMime;
}

/** Issues either a Cloudinary signed upload payload or a local upload endpoint target. */
export function createUploadSignature(
  userId: string,
  input: SignUploadInput,
): SignedUploadResponse {
  validateUploadMetadata(input.kind, input.mimeType, input.fileSize);
  const maxBytes = getMaxBytesForKind(input.kind);
  const folder = `blinq/${input.kind.toLowerCase()}/${userId}`;
  const publicId = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000);
    const resourceType: "image" | "video" | "raw" =
      input.kind === "IMAGE" || input.kind === "AVATAR"
        ? "image"
        : input.kind === "VOICE"
          ? "video"
          : "raw";

    const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    return {
      mode: "cloudinary",
      kind: input.kind,
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      folder,
      publicId,
      maxBytes,
      apiKey,
      timestamp,
      signature,
      resourceType,
    };
  }

  return {
    mode: "local",
    kind: input.kind,
    uploadUrl: "/uploads/local",
    folder,
    publicId,
    maxBytes,
  };
}

/** Saves a validated upload buffer to local disk when Cloudinary keys are not configured. */
export async function saveLocalUpload(
  kind: UploadKind,
  rawMimeType: string,
  originalFileName: string,
  buffer: Buffer,
  publicBaseUrl: string,
): Promise<UploadedFileResult> {
  const normalizedMime = validateUploadMetadata(kind, rawMimeType, buffer.byteLength);
  await fs.mkdir(UPLOAD_DIR, { recursive: true });

  const ext = MIME_EXT[normalizedMime] ?? (path.extname(originalFileName).slice(0, 10) || ".bin");
  const safeId = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
  const targetPath = path.join(UPLOAD_DIR, safeId);
  await fs.writeFile(targetPath, buffer);

  const safeDisplayName =
    path.basename(originalFileName || `upload${ext}`).replace(/[^\w.\-()\s]/g, "_") || `file${ext}`;

  return {
    fileUrl: `${publicBaseUrl.replace(/\/$/, "")}/uploads/files/${encodeURIComponent(safeId)}`,
    fileName: safeDisplayName.slice(0, 255),
    fileSize: buffer.byteLength,
    mimeType: normalizedMime,
  };
}

/** Resolves a safe local upload path for serving, rejecting directory traversal. */
export async function resolveLocalUploadFile(fileName: string): Promise<string> {
  const baseName = path.basename(fileName);
  if (!baseName || baseName !== fileName || baseName.includes("..")) {
    throw new HttpError(400, "Invalid file path", "INVALID_FILE_NAME");
  }
  const fullPath = path.join(UPLOAD_DIR, baseName);
  try {
    await fs.access(fullPath);
    return fullPath;
  } catch {
    throw new HttpError(404, "Uploaded file not found", "FILE_NOT_FOUND");
  }
}
