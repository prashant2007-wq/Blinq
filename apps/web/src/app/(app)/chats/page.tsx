import { MessageSquare, Users } from "lucide-react";
import Link from "next/link";
import { ConversationSidebar } from "@/components/chat/ConversationSidebar";

export default function ChatsPage() {
  return (
    <div className="flex h-[calc(100vh-3.5rem)] md:h-screen">
      <ConversationSidebar />

      <div className="hidden flex-1 items-center justify-center p-8 text-center md:flex">
        <div className="max-w-sm space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B5CF6]/12 text-[#8B5CF6]">
            <MessageSquare className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-950 dark:text-white">
            Select a conversation
          </h2>
          <p className="text-sm text-slate-600 dark:text-zinc-400">
            Choose a thread from the left or add a contact to start messaging in real time.
          </p>
          <Link
            href="/contacts"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B5CF6] hover:text-[#7C3AED]"
          >
            <Users className="h-3.5 w-3.5" />
            Browse contacts
          </Link>
        </div>
      </div>
    </div>
  );
}
