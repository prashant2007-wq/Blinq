import type { ClientToServerEvents, ServerToClientEvents } from "@blinq/shared";
import { io, type Socket } from "socket.io-client";
import { getApiBaseUrl } from "./api";

export type BlinqSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function createSocketClient(token: string): BlinqSocket {
  return io(getApiBaseUrl(), {
    auth: { token },
    transports: ["websocket", "polling"],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
}
