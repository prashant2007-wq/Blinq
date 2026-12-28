import { z } from "zod";

export const uploadKindSchema = z.enum(["IMAGE", "VOICE", "FILE", "AVATAR"]);

export const signUploadSchema = z.object({
  kind: uploadKindSchema,
  mimeType: z.string().trim().min(1).max(120),
  fileSize: z.number().int().positive(),
  fileName: z.string().trim().min(1).max(255),
});

export type UploadKind = z.infer<typeof uploadKindSchema>;
export type SignUploadInput = z.infer<typeof signUploadSchema>;
