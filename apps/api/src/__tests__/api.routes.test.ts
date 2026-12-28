import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";

const app = createApp("http://localhost:3000");

describe("Blinq API routes", () => {
  it("serves GET /health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.service).toBe("blinq-api");
  });

  it("creates and polls QR pairing sessions and allows dev LAN CORS", async () => {
    const created = await request(app).post("/auth/qr").set("Origin", "http://10.177.81.224:3000");

    expect(created.status).toBe(201);
    expect(created.headers["access-control-allow-origin"]).toBe("http://10.177.81.224:3000");
    expect(created.body.sessionId).toBeTypeOf("string");

    const polled = await request(app).get(`/auth/qr/${created.body.sessionId}`);
    expect(polled.status).toBe(200);
    expect(polled.body.status).toBe("pending");
  });

  it("enforces authentication across protected Phase 2-6 endpoints", async () => {
    const endpoints: Array<{ method: "get" | "post"; path: string }> = [
      { method: "get", path: "/users/me" },
      { method: "get", path: "/users/search?q=alex" },
      { method: "get", path: "/contacts" },
      { method: "post", path: "/contacts/invite" },
      { method: "get", path: "/conversations" },
      { method: "post", path: "/messages" },
      { method: "post", path: "/uploads/sign" },
      { method: "get", path: "/calls" },
      { method: "post", path: "/calls" },
    ];

    for (const ep of endpoints) {
      const res = await request(app)[ep.method](ep.path).send({});
      expect(res.status).toBe(401);
      expect(res.body.code).toBe("UNAUTHORIZED");
    }
  });

  it("returns 404 for expired/unknown invite links and unknown routes", async () => {
    const inviteRes = await request(app).get("/contacts/invite/invalid-code");
    expect(inviteRes.status).toBe(404);
    expect(inviteRes.body.code).toBe("INVITE_EXPIRED");

    const missing = await request(app).get("/definitely-not-a-route");
    expect(missing.status).toBe(404);
  });
});
