import { CallHistoryList } from "@/components/call/CallHistoryList";

export default function CallsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-slate-950 dark:text-white">
          Calls
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
          Contacts-only 1:1 and group voice or video calls.
        </p>
      </div>

      <CallHistoryList />
    </div>
  );
}
