import type { ReactNode } from "react";
import { AppShell } from "@/components/app/AppShell";
import { SocketProvider } from "@/providers/SocketProvider";

export default function AuthenticatedAppLayout({ children }: { children: ReactNode }) {
  return (
    <SocketProvider>
      <AppShell>{children}</AppShell>
    </SocketProvider>
  );
}
