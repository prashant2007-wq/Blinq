import { Users } from "lucide-react";
import { GlassCard } from "@/components/ui";

export default function ContactsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-slate-950 dark:text-white">
          Contacts
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
          Manage contact requests, accepted connections, and blocked users.
        </p>
      </div>

      <GlassCard className="p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B5CF6]/12 text-[#8B5CF6]">
          <Users className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-950 dark:text-white">
          Contact requests arrive in Phase 3
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-zinc-400">
          Search people by @username, accept incoming invites, and block unwanted accounts in Phase
          3.
        </p>
      </GlassCard>
    </div>
  );
}
