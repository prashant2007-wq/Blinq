import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Badge, GlassCard, GlowButton } from "@/components/ui";

interface RoutePlaceholderProps {
  title: string;
  phase: string;
  description: string;
}

/** Temporary placeholder shell for upcoming authenticated routes. */
export function RoutePlaceholder({ title, phase, description }: RoutePlaceholderProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-16">
      <GlassCard className="w-full max-w-lg p-8 text-center">
        <Badge tone="violet">{phase}</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
          {description}
        </p>
        <div className="mt-6 flex justify-center">
          <Link href="/">
            <GlowButton variant="secondary" size="md">
              <ArrowLeft className="h-4 w-4" />
              Back to landing
            </GlowButton>
          </Link>
        </div>
      </GlassCard>
    </main>
  );
}
