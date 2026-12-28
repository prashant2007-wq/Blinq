import type { ReactNode } from "react";
import { AppShell } from "@/components/app/AppShell";
import { CallProvider } from "@/providers/CallProvider";
import { SocketProvider } from "@/providers/SocketProvider";

export default function AuthenticatedAppLayout({ children }: { children: ReactNode }) {
  return (
    <SocketProvider>
      <CallProvider>
        <AppShell>{children}</AppShell>
      </CallProvider>
    </SocketProvider>
  );
}
