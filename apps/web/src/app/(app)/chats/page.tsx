import { MessageSquare } from "lucide-react";
import { GlassCard } from "@/components/ui";

export default function ChatsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-slate-950 dark:text-white">
          Messages
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
          Your 1:1 and group conversations appear here.
        </p>
      </div>

      <GlassCard className="p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B5CF6]/12 text-[#8B5CF6]">
          <MessageSquare className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-950 dark:text-white">
          Real-time messaging arrives in Phase 3
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-zinc-400">
          Add contacts, send Socket.IO messages, and sync read receipts across devices once Phase 3
          is wired up.
        </p>
      </GlassCard>
    </div>
  );
}
