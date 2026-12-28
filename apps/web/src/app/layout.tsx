import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#07070F",
};

export const metadata: Metadata = {
  title: {
    default: "Blinq — Real-Time Calling & Messaging",
    template: "%s | Blinq",
  },
  description:
    "Private real-time messaging, crystal-clear voice and video calls, and live camera filters in a futuristic dark glass workspace.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} dark`}>
      <body className="font-sans text-slate-100 antialiased">{children}</body>
    </html>
  );
}
