import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { OnboardingWizard } from "@/components/auth/OnboardingWizard";
import { ThemeToggle } from "@/components/ui";

export default function OnboardingPage() {
  return (
    <main className="flex min-h-screen flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blinq
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto my-12 w-full max-w-md">
        <OnboardingWizard />
      </div>

      <div />
    </main>
  );
}
