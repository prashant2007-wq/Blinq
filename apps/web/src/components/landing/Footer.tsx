import Link from "next/link";

/** Dual-theme minimal footer with navigation links across Blinq routes. */
export function Footer() {
  return (
    <footer className="border-t border-slate-900/[0.07] px-4 py-10 dark:border-white/[0.06] sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-slate-500 dark:text-zinc-500 sm:flex-row">
        <p className="font-medium text-slate-800 dark:text-zinc-300">
          Blinq{" "}
          <span className="font-normal text-slate-500 dark:text-zinc-500">
            — Calling &amp; Messaging
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-6">
          <Link
            href="/login"
            className="transition-colors hover:text-slate-950 dark:hover:text-white"
          >
            Login
          </Link>
          <Link
            href="/chats"
            className="transition-colors hover:text-slate-950 dark:hover:text-white"
          >
            Chats
          </Link>
          <Link
            href="/contacts"
            className="transition-colors hover:text-slate-950 dark:hover:text-white"
          >
            Contacts
          </Link>
          <Link
            href="/settings"
            className="transition-colors hover:text-slate-950 dark:hover:text-white"
          >
            Settings
          </Link>
        </div>
      </div>
    </footer>
  );
}
