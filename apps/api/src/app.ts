import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { apiRateLimiter } from "./middleware/rateLimit.js";
import { authRouter } from "./routes/auth.routes.js";
import { callsRouter } from "./routes/calls.routes.js";
import { contactsRouter } from "./routes/contacts.routes.js";
import { conversationsRouter } from "./routes/conversations.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { messagesRouter } from "./routes/messages.routes.js";
import { uploadsRouter } from "./routes/uploads.routes.js";
import { usersRouter } from "./routes/users.routes.js";

const PRIVATE_LAN_ORIGIN =
  /^http:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/;

export function createApp(corsOrigin: string) {
  const app = express();
  const allowLanInDev =
    corsOrigin.startsWith("http://localhost") || corsOrigin.startsWith("http://127.0.0.1");

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || origin === corsOrigin) {
          callback(null, true);
          return;
        }
        if (allowLanInDev && PRIVATE_LAN_ORIGIN.test(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(apiRateLimiter);

  app.use("/health", healthRouter);
  app.use("/auth", authRouter);
  app.use("/users", usersRouter);
  app.use("/contacts", contactsRouter);
  app.use("/conversations", conversationsRouter);
  app.use("/messages", messagesRouter);
  app.use("/uploads", uploadsRouter);
  app.use("/calls", callsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
