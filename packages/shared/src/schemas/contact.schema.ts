import { z } from "zod";

export const sendContactRequestSchema = z.object({
  targetUserId: z.string().min(1, "Target user ID is required"),
});

export const respondContactRequestSchema = z.object({
  action: z.enum(["ACCEPT", "DECLINE"]),
});

export type SendContactRequestInput = z.infer<typeof sendContactRequestSchema>;
export type RespondContactRequestInput = z.infer<typeof respondContactRequestSchema>;
