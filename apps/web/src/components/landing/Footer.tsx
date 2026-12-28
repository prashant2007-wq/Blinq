import Link from "next/link";

/** Minimal footer with navigation links across the Blinq application routes. */
export function Footer() {
  return (
    <footer className="border-t border-white/10 px-4 py-10 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-slate-400 sm:flex-row">
        <p className="font-display text-sm font-semibold text-white">
          Blinq{" "}
          <span className="font-sans font-normal text-slate-500">
            • Real-Time Calling &amp; Messaging
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-6">
          <Link href="/login" className="transition-colors hover:text-white">
            Login
          </Link>
          <Link href="/chats" className="transition-colors hover:text-white">
            Chats
          </Link>
          <Link href="/contacts" className="transition-colors hover:text-white">
            Contacts
          </Link>
          <Link href="/settings" className="transition-colors hover:text-white">
            Settings
          </Link>
        </div>
      </div>
    </footer>
  );
}
