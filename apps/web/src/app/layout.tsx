import type { ReactNode } from "react";

export const metadata = {
  title: "Blinq — Real-Time Calling & Messaging",
  description: "Dark glassmorphic real-time messaging and video calling.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
