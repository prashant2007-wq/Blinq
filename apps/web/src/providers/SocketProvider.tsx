"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { createSocketClient, type BlinqSocket } from "@/lib/socket";
import { useAuth } from "./AuthProvider";

interface SocketContextValue {
  socket: BlinqSocket | null;
  connected: boolean;
  onlineUsers: Set<string>;
  typingByConversation: Record<string, string[]>;
  joinConversation: (conversationId: string) => void;
  leaveConversation: (conversationId: string) => void;
  startTyping: (conversationId: string) => void;
  stopTyping: (conversationId: string) => void;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  connected: false,
  onlineUsers: new Set(),
  typingByConversation: {},
  joinConversation: () => undefined,
  leaveConversation: () => undefined,
  startTyping: () => undefined,
  stopTyping: () => undefined,
});

/** Maintains an authenticated Socket.IO connection for real-time messaging and presence. */
export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<BlinqSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(() => new Set());
  const [typingByConversation, setTypingByConversation] = useState<Record<string, string[]>>({});
  const socketRef = useRef<BlinqSocket | null>(null);

  useEffect(() => {
    if (!user || !isFirebaseConfigured()) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
      return;
    }

    let cancelled = false;
    let heartbeat: ReturnType<typeof setInterval> | undefined;

    async function connect() {
      const fbUser = getFirebaseAuth().currentUser;
      if (!fbUser || cancelled) return;
      const token = await fbUser.getIdToken();
      if (cancelled) return;

      const client = createSocketClient(token);
      socketRef.current = client;
      setSocket(client);

      client.on("connect", () => {
        setConnected(true);
      });

      client.on("disconnect", () => {
        setConnected(false);
      });

      client.on("presence:update", ({ userId, isOnline }) => {
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          if (isOnline) {
            next.add(userId);
          } else {
            next.delete(userId);
          }
          return next;
        });
      });

      client.on("typing:update", ({ conversationId, userId: typerId, isTyping }) => {
        if (typerId === user?.id) return;
        setTypingByConversation((prev) => {
          const current = prev[conversationId] ?? [];
          const nextList = isTyping
            ? Array.from(new Set([...current, typerId]))
            : current.filter((id) => id !== typerId);
          return { ...prev, [conversationId]: nextList };
        });
      });

      heartbeat = setInterval(() => {
        if (client.connected) {
          client.emit("presence:ping");
        }
      }, 30_000);
    }

    void connect();

    return () => {
      cancelled = true;
      if (heartbeat) clearInterval(heartbeat);
      socketRef.current?.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [user]);

  const joinConversation = useCallback((conversationId: string) => {
    socketRef.current?.emit("conversation:join", conversationId);
  }, []);

  const leaveConversation = useCallback((conversationId: string) => {
    socketRef.current?.emit("conversation:leave", conversationId);
  }, []);

  const startTyping = useCallback((conversationId: string) => {
    socketRef.current?.emit("typing:start", conversationId);
  }, []);

  const stopTyping = useCallback((conversationId: string) => {
    socketRef.current?.emit("typing:stop", conversationId);
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        onlineUsers,
        typingByConversation,
        joinConversation,
        leaveConversation,
        startTyping,
        stopTyping,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
