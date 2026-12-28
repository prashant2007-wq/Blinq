const onlineSockets = new Map<string, Set<string>>();

/** Registers a connected socket for a user and reports if they just came online. */
export function markSocketConnected(userId: string, socketId: string): { isNowOnline: boolean } {
  let sockets = onlineSockets.get(userId);
  const wasOffline = !sockets || sockets.size === 0;
  if (!sockets) {
    sockets = new Set();
    onlineSockets.set(userId, sockets);
  }
  sockets.add(socketId);
  return { isNowOnline: wasOffline };
}

/** Removes a disconnected socket for a user and reports if they have no remaining sockets. */
export function markSocketDisconnected(
  userId: string,
  socketId: string,
): { isNowOffline: boolean } {
  const sockets = onlineSockets.get(userId);
  if (!sockets) return { isNowOffline: false };
  sockets.delete(socketId);
  if (sockets.size === 0) {
    onlineSockets.delete(userId);
    return { isNowOffline: true };
  }
  return { isNowOffline: false };
}

export function isUserOnline(userId: string): boolean {
  const sockets = onlineSockets.get(userId);
  return Boolean(sockets && sockets.size > 0);
}

export function getOnlineUserIds(): string[] {
  return Array.from(onlineSockets.keys());
}
