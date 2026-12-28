import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { AuthProvider } from "@/providers/AuthProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";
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
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#07070F" },
    { media: "(prefers-color-scheme: light)", color: "#F5F6FA" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "Blinq — Real-Time Calling & Messaging",
    template: "%s | Blinq",
  },
  description: "Real-time calling and messaging in a fast, private workspace.",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('blinq-theme');var m=(t==='light'||t==='dark')?t:'dark';document.documentElement.classList.remove('dark','light');document.documentElement.classList.add(m);document.documentElement.style.colorScheme=m;}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${geistSans.className} dark`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
