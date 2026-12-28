export const FILE_LIMITS = {
  IMAGE_MAX_BYTES: 10 * 1024 * 1024, // 10 MB
  FILE_MAX_BYTES: 25 * 1024 * 1024, // 25 MB
  VOICE_MAX_BYTES: 10 * 1024 * 1024, // 10 MB
  AVATAR_MAX_BYTES: 5 * 1024 * 1024, // 5 MB
} as const;

export const ALLOWED_MIME_TYPES = {
  IMAGE: ["image/jpeg", "image/png", "image/webp", "image/gif"] as const,
  VOICE: ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav"] as const,
  FILE: [
    "application/pdf",
    "text/plain",
    "application/zip",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ] as const,
} as const;

export const DISAPPEAR_PRESETS = [
  { label: "Off", seconds: null },
  { label: "30 seconds", seconds: 30 },
  { label: "5 minutes", seconds: 300 },
  { label: "1 hour", seconds: 3600 },
  { label: "24 hours", seconds: 86400 },
  { label: "7 days", seconds: 604800 },
] as const;

export const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;
