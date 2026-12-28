import { z } from "zod";

export const createConversationSchema = z.object({
  type: z.enum(["DIRECT", "GROUP"]),
  title: z.string().trim().min(1).max(80).optional(),
  memberIds: z.array(z.string().min(1)).min(1, "At least one member is required").max(50),
});

export const sendMessageSchema = z.object({
  conversationId: z.string().min(1),
  type: z.enum(["TEXT", "IMAGE", "FILE", "VOICE"]).default("TEXT"),
  body: z.string().trim().max(4000).nullable().optional(),
  fileUrl: z.string().url().nullable().optional(),
  fileName: z.string().max(255).nullable().optional(),
  fileSize: z.number().int().positive().nullable().optional(),
  mimeType: z.string().max(120).nullable().optional(),
  replyToId: z.string().min(1).nullable().optional(),
});

export const editMessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty").max(4000),
});

export const toggleReactionSchema = z.object({
  emoji: z.string().trim().min(1).max(16),
});

export const updateDisappearTimerSchema = z.object({
  disappearAfter: z.number().int().min(10).max(604800).nullable(),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type EditMessageInput = z.infer<typeof editMessageSchema>;
export type ToggleReactionInput = z.infer<typeof toggleReactionSchema>;
export type UpdateDisappearTimerInput = z.infer<typeof updateDisappearTimerSchema>;
