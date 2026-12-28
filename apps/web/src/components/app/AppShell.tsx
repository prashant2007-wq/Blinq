"use client";

import { LogOut, MessageSquare, Settings, User, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Avatar, GlowButton, ThemeToggle } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useAuth } from "@/providers/AuthProvider";

const navItems = [
  { href: "/chats", label: "Chats", icon: MessageSquare },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** Responsive dual-theme workspace shell for authenticated Blinq routes. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, needsOnboarding, loading, firebaseReady, signOut } = useAuth();

  useEffect(() => {
    if (loading || !firebaseReady) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [loading, firebaseReady, user, needsOnboarding, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500 dark:text-zinc-400">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Desktop sidebar rail */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-900/[0.08] bg-white p-4 dark:border-white/[0.07] dark:bg-[#0B0B14] md:flex">
        <div>
          <div className="flex items-center justify-between px-2 py-1">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#8B5CF6] text-xs font-bold text-white">
                B
              </span>
              <span className="text-base font-semibold tracking-tight text-slate-950 dark:text-white">
                Blinq
              </span>
            </Link>
            <ThemeToggle />
          </div>

          <nav aria-label="Workspace" className="mt-8 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-[#8B5CF6]/12 text-[#8B5CF6]"
                      : "text-slate-600 hover:bg-slate-900/5 hover:text-slate-950 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-white",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-900/[0.08] pt-4 dark:border-white/[0.07]">
          {user ? (
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar src={user.avatar} name={user.name} size="sm" online />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-950 dark:text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                    @{user.username}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void signOut().then(() => router.push("/login"))}
                aria-label="Sign out"
                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-900/5 hover:text-slate-950 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link href="/login" className="block">
              <GlowButton variant="primary" size="sm" className="w-full">
                Sign in
              </GlowButton>
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="flex items-center justify-between border-b border-slate-900/[0.08] bg-white px-4 py-3 dark:border-white/[0.07] dark:bg-[#0B0B14] md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#8B5CF6] text-xs font-bold text-white">
            B
          </span>
          <span className="text-sm font-semibold text-slate-950 dark:text-white">Blinq</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 pb-20 md:pb-0">
        {!firebaseReady && (
          <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-800 dark:text-amber-200">
            Preview mode: add Firebase credentials in <code className="font-mono">.env.local</code>{" "}
            to enable live authentication.
          </div>
        )}
        {children}
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile workspace"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-900/[0.08] bg-white/95 backdrop-blur-md dark:border-white/[0.07] dark:bg-[#0B0B14]/95 md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium",
                active ? "text-[#8B5CF6]" : "text-slate-500 dark:text-zinc-400",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
