"use client";

import React from "react";
import { OfflineProvider } from "@/components/OfflineContext";
import { AppShell } from "@/components/AppShell";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <OfflineProvider>
      <AppShell>{children}</AppShell>
    </OfflineProvider>
  );
}
