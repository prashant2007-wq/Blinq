export type ColorFilterId = "none" | "cyber-violet" | "neon-cyan" | "warm-cinema" | "monochrome";
export type BackgroundMode = "none" | "blur" | "virtual";
export type FaceEffectId = "none" | "halo-glow" | "cyber-visor" | "soft-sparkle";

export interface FilterPreset {
  id: ColorFilterId;
  label: string;
  cssFilter: string;
}

export const COLOR_FILTERS: readonly FilterPreset[] = [
  { id: "none", label: "Natural", cssFilter: "none" },
  {
    id: "cyber-violet",
    label: "Cyber Violet",
    cssFilter: "contrast(1.1) saturate(1.25) hue-rotate(-14deg)",
  },
  {
    id: "neon-cyan",
    label: "Neon Cyan",
    cssFilter: "contrast(1.08) saturate(1.2) hue-rotate(12deg) brightness(1.03)",
  },
  {
    id: "warm-cinema",
    label: "Warm Cinema",
    cssFilter: "sepia(0.22) contrast(1.08) saturate(1.15)",
  },
  {
    id: "monochrome",
    label: "Noir Mono",
    cssFilter: "grayscale(1) contrast(1.2)",
  },
] as const;

export interface VirtualBackgroundOption {
  id: string;
  label: string;
  gradient: string;
}

export const VIRTUAL_BACKGROUNDS: readonly VirtualBackgroundOption[] = [
  {
    id: "obsidian-aurora",
    label: "Obsidian Aurora",
    gradient: "linear-gradient(135deg, #07070F 0%, #24134D 50%, #093545 100%)",
  },
  {
    id: "violet-nebula",
    label: "Violet Nebula",
    gradient: "radial-gradient(circle at 30% 25%, #8B5CF6 0%, #1C1338 55%, #07070F 100%)",
  },
  {
    id: "cyan-horizon",
    label: "Cyan Horizon",
    gradient: "linear-gradient(160deg, #07070F 0%, #0D2C3A 60%, #22D3EE 100%)",
  },
] as const;
