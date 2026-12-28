import { prisma } from "../config/prisma.js";

let timer: NodeJS.Timeout | null = null;

async function purgeExpiredMessages(): Promise<void> {
  try {
    await prisma.message.deleteMany({
      where: {
        expiresAt: {
          lte: new Date(),
        },
      },
    });
  } catch (err) {
    console.warn("Disappearing message cleanup error:", err);
  }
}

/** Starts a lightweight 30-second interval worker that purges expired messages. */
export function startExpiryWorker(): void {
  if (timer) return;
  timer = setInterval(() => {
    void purgeExpiredMessages();
  }, 30_000);
  timer.unref();
}

export function stopExpiryWorker(): void {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
}
