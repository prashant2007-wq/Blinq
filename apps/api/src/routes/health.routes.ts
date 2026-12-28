import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { getRedis } from "../config/redis.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  let database: "connected" | "unavailable" = "unavailable";
  let redisStatus: "connected" | "unavailable" = "unavailable";

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = "connected";
  } catch {
    database = "unavailable";
  }

  try {
    const redis = getRedis();
    if (redis) {
      if (redis.status === "wait") {
        await redis.connect();
      }
      await redis.ping();
      redisStatus = "connected";
    }
  } catch {
    redisStatus = "unavailable";
  }

  res.json({
    ok: true,
    service: "blinq-api",
    database,
    redis: redisStatus,
    timestamp: new Date().toISOString(),
  });
});
