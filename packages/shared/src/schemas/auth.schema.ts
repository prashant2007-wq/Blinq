import { z } from "zod";
import { USERNAME_REGEX } from "../constants/limits.js";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50, "Name is too long"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(USERNAME_REGEX, "Use 3-24 lowercase letters, numbers, or underscores"),
  bio: z.string().trim().max(160, "Bio must be 160 characters or fewer").nullable().optional(),
  avatar: z.string().url("Avatar must be a valid URL").nullable().optional(),
});

export const usernameQuerySchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(USERNAME_REGEX, "Use 3-24 lowercase letters, numbers, or underscores"),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UsernameQueryInput = z.infer<typeof usernameQuerySchema>;
