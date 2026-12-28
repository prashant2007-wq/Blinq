import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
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
  description: "Real-time calling and messaging in a fast, private workspace.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${geistSans.className} dark`}
    >
      <body className="bg-[#07070F] font-sans text-white antialiased">{children}</body>
    </html>
  );
}
