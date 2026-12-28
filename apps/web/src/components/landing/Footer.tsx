import Link from "next/link";

/** Minimal footer with navigation links across the Blinq application routes. */
export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] px-4 py-10 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-zinc-500 sm:flex-row">
        <p className="font-medium text-zinc-300">
          Blinq <span className="font-normal text-zinc-500">— Calling &amp; Messaging</span>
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
