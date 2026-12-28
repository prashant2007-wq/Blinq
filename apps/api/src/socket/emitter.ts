import type { ClientToServerEvents, ServerToClientEvents } from "@blinq/shared";
import type { Server } from "socket.io";

type BlinqSocketServer = Server<ClientToServerEvents, ServerToClientEvents>;

let ioInstance: BlinqSocketServer | null = null;

export function setSocketServer(io: BlinqSocketServer): void {
  ioInstance = io;
}

export function getSocketServer(): BlinqSocketServer | null {
  return ioInstance;
}

/** Broadcasts an event to every connected socket belonging to the listed user IDs. */
export function emitToUsers<K extends keyof ServerToClientEvents>(
  userIds: string[],
  event: K,
  ...args: Parameters<ServerToClientEvents[K]>
): void {
  if (!ioInstance || userIds.length === 0) return;
  for (const userId of userIds) {
    ioInstance.to(`user:${userId}`).emit(event, ...args);
  }
}

/** Broadcasts an event to sockets currently joined to a conversation room. */
export function emitToConversation<K extends keyof ServerToClientEvents>(
  conversationId: string,
  event: K,
  ...args: Parameters<ServerToClientEvents[K]>
): void {
  if (!ioInstance) return;
  ioInstance.to(`conversation:${conversationId}`).emit(event, ...args);
}
