import { cn } from "@/lib/cn";

export interface SkeletonProps {
  className?: string;
}

/** Subtle dark glass shimmer placeholder while data loads. */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-xl border border-white/5 bg-white/[0.06]", className)}
    />
  );
}
