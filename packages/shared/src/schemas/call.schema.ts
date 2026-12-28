import { z } from "zod";

export const startCallSchema = z.object({
  conversationId: z.string().min(1, "Conversation ID is required"),
  type: z.enum(["VOICE", "VIDEO"]),
});

export type StartCallInput = z.infer<typeof startCallSchema>;
