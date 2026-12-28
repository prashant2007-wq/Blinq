import "dotenv/config";
import { createServer } from "node:http";
import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { closeRedis } from "./config/redis.js";

const env = loadEnv();
const app = createApp(env.CORS_ORIGIN);
const server = createServer(app);

server.listen(env.PORT, () => {
  console.warn(`Blinq API listening on http://localhost:${env.PORT}`);
});

async function shutdown(signal: string) {
  console.warn(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await Promise.all([prisma.$disconnect().catch(() => undefined), closeRedis()]);
    process.exit(0);
  });
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
