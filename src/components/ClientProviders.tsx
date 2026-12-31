"use client";

import React, { useEffect } from "react";
import { OfflineProvider } from "@/components/OfflineContext";
import { AppShell } from "@/components/AppShell";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    try {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          for (const registration of registrations) {
            void registration.unregister();
          }
        })
        .catch(() => {});
    } catch {
      // Ignore restricted browser contexts where service worker access throws
    }
  }, []);

  return (
    <OfflineProvider>
      <AppShell>{children}</AppShell>
    </OfflineProvider>
  );
}
