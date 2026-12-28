import { afterEach, describe, expect, it } from "vitest";
import { createUploadSignature, validateUploadMetadata } from "../services/upload.service.js";

describe("upload.service", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("normalizes audio codec parameters and validates allowed MIME types", () => {
    expect(validateUploadMetadata("VOICE", "audio/webm;codecs=opus", 50_000)).toBe("audio/webm");
    expect(validateUploadMetadata("IMAGE", "image/png", 1024)).toBe("image/png");
    expect(() => validateUploadMetadata("FILE", "application/x-msdownload", 1024)).toThrow(
      /Unsupported file type/,
    );
  });

  it("enforces per-kind file size limits", () => {
    expect(() => validateUploadMetadata("AVATAR", "image/jpeg", 6 * 1024 * 1024)).toThrow(
      /5 MB limit/,
    );
  });

  it("returns local fallback mode when Cloudinary env vars are absent", () => {
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;

    const res = createUploadSignature("user_123", {
      kind: "IMAGE",
      mimeType: "image/webp",
      fileSize: 2048,
      fileName: "pic.webp",
    });

    expect(res.mode).toBe("local");
    expect(res.uploadUrl).toBe("/uploads/local");
  });

  it("signs Cloudinary upload requests when Cloudinary env vars are set", () => {
    process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";
    process.env.CLOUDINARY_API_KEY = "key-123";
    process.env.CLOUDINARY_API_SECRET = "secret-456";

    const res = createUploadSignature("user_123", {
      kind: "IMAGE",
      mimeType: "image/png",
      fileSize: 2048,
      fileName: "pic.png",
    });

    expect(res.mode).toBe("cloudinary");
    expect(res.uploadUrl).toBe("https://api.cloudinary.com/v1_1/demo-cloud/image/upload");
    expect(res.signature).toMatch(/^[a-f0-9]{40}$/);
  });
});
