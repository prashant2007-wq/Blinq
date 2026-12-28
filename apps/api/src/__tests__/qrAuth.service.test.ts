import { describe, expect, it } from "vitest";
import { createQrSession, getQrSessionStatus } from "../services/qrAuth.service.js";

describe("qrAuth.service", () => {
  it("creates a 120s QR session and polls pending status", async () => {
    const created = await createQrSession();
    expect(created.sessionId).toBeTruthy();
    expect(created.secret.length).toBeGreaterThanOrEqual(32);
    expect(created.ttlSeconds).toBe(120);

    const status = await getQrSessionStatus(created.sessionId);
    expect(status.status).toBe("pending");
  });

  it("returns expired for unknown QR session IDs", async () => {
    const status = await getQrSessionStatus("non-existent-session");
    expect(status.status).toBe("expired");
  });
});
