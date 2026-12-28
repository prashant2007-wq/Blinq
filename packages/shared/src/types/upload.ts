import type { UploadKind } from "../schemas/upload.schema.js";

export interface SignedUploadResponse {
  mode: "cloudinary" | "local";
  kind: UploadKind;
  uploadUrl: string;
  folder: string;
  publicId: string;
  maxBytes: number;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  resourceType?: "image" | "video" | "raw";
}

export interface UploadedFileResult {
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}
