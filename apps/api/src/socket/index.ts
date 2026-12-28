import type { ClientToServerEvents, ServerToClientEvents } from "@blinq/shared";
import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { verifyFirebaseToken } from "../config/firebase.js";
import { prisma } from "../config/prisma.js";
import { markSocketConnected, markSocketDisconnected } from "../services/presence.service.js";
import { setSocketServer } from "./emitter.js";

const PRIVATE_LAN_ORIGIN =
  /^http:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/;

interface SocketData {
  userId: string;
}

/** Initializes Socket.IO on the HTTP server with Firebase auth, room joins, typing, and presence. */
export function initSocketServer(httpServer: HttpServer, corsOrigin: string) {
  const allowLanInDev =
    corsOrigin.startsWith("http://localhost") || corsOrigin.startsWith("http://127.0.0.1");

  const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
  >(httpServer, {
    cors: {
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
    },
  });

  setSocketServer(io);

  io.use(async (socket, next) => {
    try {
      const authToken =
        typeof socket.handshake.auth?.token === "string" ? socket.handshake.auth.token : undefined;
      const headerToken =
        typeof socket.handshake.headers.authorization === "string" &&
        socket.handshake.headers.authorization.startsWith("Bearer ")
          ? socket.handshake.headers.authorization.slice("Bearer ".length).trim()
          : undefined;

      const token = authToken || headerToken;
      if (!token) {
        next(new Error("UNAUTHORIZED"));
        return;
      }

      const decoded = await verifyFirebaseToken(token);
      const user = await prisma.user.findUnique({
        where: { firebaseUid: decoded.uid },
        select: { id: true },
      });

      if (!user) {
        next(new Error("USER_NOT_SYNCED"));
        return;
      }

      socket.data.userId = user.id;
      next();
    } catch {
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.data.userId;
    if (!userId) {
      socket.disconnect(true);
      return;
    }

    await socket.join(`user:${userId}`);

    const memberships = await prisma.member.findMany({
      where: { userId },
      select: { conversationId: true },
    });
    for (const m of memberships) {
      await socket.join(`conversation:${m.conversationId}`);
    }

    const { isNowOnline } = markSocketConnected(userId, socket.id);
    if (isNowOnline) {
      const nowIso = new Date().toISOString();
      io.emit("presence:update", { userId, isOnline: true, lastSeen: nowIso });
    }

    socket.on("conversation:join", async (conversationId) => {
      if (!conversationId) return;
      const member = await prisma.member.findUnique({
        where: { conversationId_userId: { conversationId, userId } },
        select: { id: true },
      });
      if (member) {
        await socket.join(`conversation:${conversationId}`);
      }
    });

    socket.on("conversation:leave", async (conversationId) => {
      if (!conversationId) return;
      await socket.leave(`conversation:${conversationId}`);
    });

    socket.on("typing:start", (conversationId) => {
      if (!conversationId) return;
      socket
        .to(`conversation:${conversationId}`)
        .emit("typing:update", { conversationId, userId, isTyping: true });
    });

    socket.on("typing:stop", (conversationId) => {
      if (!conversationId) return;
      socket
        .to(`conversation:${conversationId}`)
        .emit("typing:update", { conversationId, userId, isTyping: false });
    });

    socket.on("presence:ping", () => {
      void prisma.user
        .update({ where: { id: userId }, data: { lastSeen: new Date() } })
        .catch(() => undefined);
    });

    socket.on("disconnect", async () => {
      const { isNowOffline } = markSocketDisconnected(userId, socket.id);
      if (isNowOffline) {
        const now = new Date();
        await prisma.user
          .update({ where: { id: userId }, data: { lastSeen: now } })
          .catch(() => undefined);
        io.emit("presence:update", {
          userId,
          isOnline: false,
          lastSeen: now.toISOString(),
        });
      }
    });
  });

  return io;
}
