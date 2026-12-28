import {
  ALLOWED_MIME_TYPES,
  FILE_LIMITS,
  type UploadedFileResult,
  type UploadKind,
} from "@blinq/shared";
import { apiClient, getApiBaseUrl } from "./api";
import { getFirebaseAuth, isFirebaseConfigured } from "./firebase";

function normalizeMime(raw: string): string {
  return (raw.split(";")[0] ?? raw).trim().toLowerCase();
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateFileBeforeUpload(file: Blob, kind: UploadKind, fileName: string): string {
  const mime = normalizeMime(file.type || "application/octet-stream");
  const maxBytes =
    kind === "IMAGE"
      ? FILE_LIMITS.IMAGE_MAX_BYTES
      : kind === "VOICE"
        ? FILE_LIMITS.VOICE_MAX_BYTES
        : kind === "AVATAR"
          ? FILE_LIMITS.AVATAR_MAX_BYTES
          : FILE_LIMITS.FILE_MAX_BYTES;

  if (file.size <= 0 || file.size > maxBytes) {
    throw new Error(`${fileName} exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit.`);
  }

  const allowed: readonly string[] =
    kind === "IMAGE" || kind === "AVATAR"
      ? ALLOWED_MIME_TYPES.IMAGE
      : kind === "VOICE"
        ? ALLOWED_MIME_TYPES.VOICE
        : [...ALLOWED_MIME_TYPES.FILE, ...ALLOWED_MIME_TYPES.IMAGE];

  if (!allowed.includes(mime)) {
    throw new Error(`Unsupported file type (${mime}) for ${kind.toLowerCase()}.`);
  }

  return mime;
}

/** Uploads an image, voice recording, avatar, or document via Cloudinary or local API fallback. */
export async function uploadMediaFile(
  file: Blob,
  kind: UploadKind,
  fileName: string,
): Promise<UploadedFileResult> {
  const mimeType = validateFileBeforeUpload(file, kind, fileName);

  const signed = await apiClient.signUpload({
    kind,
    mimeType,
    fileSize: file.size,
    fileName,
  });

  if (signed.mode === "cloudinary") {
    const form = new FormData();
    form.append("file", file, fileName);
    form.append("api_key", signed.apiKey ?? "");
    form.append("timestamp", String(signed.timestamp ?? ""));
    form.append("signature", signed.signature ?? "");
    form.append("folder", signed.folder);
    form.append("public_id", signed.publicId);

    const res = await fetch(signed.uploadUrl, {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      throw new Error("Cloudinary upload failed. Please try again.");
    }
    const payload = (await res.json()) as { secure_url?: string; bytes?: number };
    if (!payload.secure_url) {
      throw new Error("Upload succeeded without a file URL.");
    }
    return {
      fileUrl: payload.secure_url,
      fileName,
      fileSize: payload.bytes ?? file.size,
      mimeType,
    };
  }

  if (!isFirebaseConfigured()) {
    throw new Error("Sign in first to upload files.");
  }
  const fbUser = getFirebaseAuth().currentUser;
  if (!fbUser) {
    throw new Error("Sign in first to upload files.");
  }
  const token = await fbUser.getIdToken();

  const localRes = await fetch(`${getApiBaseUrl()}${signed.uploadUrl}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": mimeType,
      "x-upload-kind": kind,
      "x-file-name": encodeURIComponent(fileName),
    },
    body: file,
  });

  if (!localRes.ok) {
    let errText = `Upload failed (${localRes.status})`;
    try {
      const errJson = (await localRes.json()) as { error?: string };
      if (errJson.error) errText = errJson.error;
    } catch {
      // Non-JSON response
    }
    throw new Error(errText);
  }

  return (await localRes.json()) as UploadedFileResult;
}
