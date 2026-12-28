import { cn } from "@/lib/cn";

interface BlinqLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}

const iconSizes: Record<NonNullable<BlinqLogoProps["size"]>, string> = {
  sm: "h-6 w-6",
  md: "h-7 w-7",
  lg: "h-9 w-9",
};

/** Open-geometry Blinq emblem combining dual interlocking signal lenses and a pulse spark. */
export function BlinqLogo({ size = "md", showWordmark = true, className }: BlinqLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn("shrink-0", iconSizes[size])}
      >
        {/* Outer rounded chat-lens ring */}
        <path
          d="M16 3C9.37258 3 4 8.02944 4 14.2336C4 17.5152 5.50236 20.4688 7.8992 22.5236L6.6 28.2L12.1645 25.4982C13.3853 25.8266 14.6716 26.0021 16 26.0021C22.6274 26.0021 28 20.9727 28 14.7685C28 8.56436 22.6274 3 16 3Z"
          fill="#8B5CF6"
        />
        {/* Inner optical aperture */}
        <path
          d="M16 8.6L17.95 12.65L22 14.6L17.95 16.55L16 20.6L14.05 16.55L10 14.6L14.05 12.65L16 8.6Z"
          fill="#FFFFFF"
        />
        {/* Live signal dot */}
        <circle cx="24.5" cy="7.5" r="2.75" className="fill-emerald-400" />
      </svg>
      {showWordmark && (
        <span className="text-[16px] font-semibold tracking-[-0.03em] text-slate-950 dark:text-white">
          Blinq
        </span>
      )}
    </span>
  );
}
