import { ContactsWorkspace } from "@/components/contacts/ContactsWorkspace";

export default function ContactsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-slate-950 dark:text-white">
          Contacts
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
          Search people by @username, accept invites, and start 1:1 chats.
        </p>
      </div>

      <ContactsWorkspace />
    </div>
  );
}
