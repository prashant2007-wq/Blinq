import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#07070F",
        surface: {
          DEFAULT: "rgba(18, 19, 34, 0.62)",
          strong: "rgba(22, 24, 44, 0.82)",
          subtle: "rgba(255, 255, 255, 0.04)",
        },
        violet: {
          glow: "#8B5CF6",
        },
        cyan: {
          glow: "#22D3EE",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glass: "0 20px 60px -15px rgba(0, 0, 0, 0.7), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)",
        "glow-violet": "0 0 36px -6px rgba(139, 92, 246, 0.55)",
        "glow-cyan": "0 0 36px -6px rgba(34, 211, 238, 0.5)",
      },
      backgroundImage: {
        "blinq-radial":
          "radial-gradient(60% 50% at 50% 0%, rgba(139, 92, 246, 0.16) 0%, rgba(34, 211, 238, 0.06) 45%, transparent 100%)",
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
