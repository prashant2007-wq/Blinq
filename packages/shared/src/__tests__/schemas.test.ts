import { describe, expect, it } from "vitest";
import {
  createConversationSchema,
  editMessageSchema,
  qrConfirmSchema,
  respondContactRequestSchema,
  sendContactRequestSchema,
  sendMessageSchema,
  signUploadSchema,
  startCallSchema,
  toggleReactionSchema,
  updateDisappearTimerSchema,
  updateProfileSchema,
} from "../index.js";

describe("@blinq/shared schemas", () => {
  it("validates profile updates and normalizes usernames", () => {
    const ok = updateProfileSchema.parse({
      name: "Prashant",
      username: "Prax_06",
      bio: "Building Blinq",
    });
    expect(ok.username).toBe("prax_06");

    expect(() => updateProfileSchema.parse({ name: "Prashant", username: "ab" })).toThrow();
    expect(() =>
      updateProfileSchema.parse({ name: "Prashant", username: "invalid name!" }),
    ).toThrow();
  });

  it("validates QR confirmation secret length", () => {
    expect(qrConfirmSchema.safeParse({ secret: "0123456789abcdef" }).success).toBe(true);
    expect(qrConfirmSchema.safeParse({ secret: "short" }).success).toBe(false);
  });

  it("validates contact request and response schemas", () => {
    expect(sendContactRequestSchema.safeParse({ targetUserId: "user_1" }).success).toBe(true);
    expect(sendContactRequestSchema.safeParse({ targetUserId: "" }).success).toBe(false);
    expect(respondContactRequestSchema.safeParse({ action: "ACCEPT" }).success).toBe(true);
    expect(respondContactRequestSchema.safeParse({ action: "IGNORE" }).success).toBe(false);
  });

  it("validates conversation, message, reaction, and disappear timer schemas", () => {
    expect(createConversationSchema.safeParse({ type: "DIRECT", memberIds: ["u2"] }).success).toBe(
      true,
    );
    expect(
      sendMessageSchema.safeParse({ conversationId: "c1", type: "TEXT", body: "Hello" }).success,
    ).toBe(true);
    expect(editMessageSchema.safeParse({ body: "   " }).success).toBe(false);
    expect(toggleReactionSchema.safeParse({ emoji: "🔥" }).success).toBe(true);
    expect(updateDisappearTimerSchema.safeParse({ disappearAfter: 10 }).success).toBe(true);
    expect(updateDisappearTimerSchema.safeParse({ disappearAfter: 5 }).success).toBe(false);
    expect(updateDisappearTimerSchema.safeParse({ disappearAfter: null }).success).toBe(true);
  });

  it("validates call and upload schemas", () => {
    expect(startCallSchema.safeParse({ conversationId: "c1", type: "VIDEO" }).success).toBe(true);
    expect(startCallSchema.safeParse({ conversationId: "c1", type: "SCREEN" }).success).toBe(false);
    expect(
      signUploadSchema.safeParse({
        kind: "IMAGE",
        mimeType: "image/png",
        fileSize: 1024,
        fileName: "photo.png",
      }).success,
    ).toBe(true);
  });
});
