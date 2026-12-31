"use client";

import type { FirebaseApp } from "firebase/app";
import type { Analytics } from "firebase/analytics";

let clientApp: FirebaseApp | null = null;
let analyticsInstance: Analytics | null = null;
let logEventFn: ((analytics: Analytics, eventName: string, params?: Record<string, string | number | boolean>) => void) | null = null;
let analyticsInitAttempted = false;

function getPublicConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  if (!apiKey || !projectId || !appId) return null;

  return {
    apiKey,
    authDomain:
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
      `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket:
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
      `${projectId}.firebasestorage.app`,
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
    appId,
    measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || undefined,
  };
}

async function ensureAnalytics(): Promise<{
  analytics: Analytics;
  logEvent: NonNullable<typeof logEventFn>;
} | null> {
  if (typeof window === "undefined") return null;
  if (analyticsInstance && logEventFn) {
    return { analytics: analyticsInstance, logEvent: logEventFn };
  }
  if (analyticsInitAttempted) return null;
  analyticsInitAttempted = true;

  const cfg = getPublicConfig();
  if (!cfg || !cfg.measurementId) return null;

  try {
    const [{ getApps, initializeApp }, { getAnalytics, isSupported, logEvent }] =
      await Promise.all([
        import("firebase/app"),
        import("firebase/analytics"),
      ]);
    const supported = await isSupported();
    if (!supported) return null;
    if (!clientApp) {
      clientApp = getApps()[0] ?? initializeApp(cfg);
    }
    analyticsInstance = getAnalytics(clientApp);
    logEventFn = logEvent as NonNullable<typeof logEventFn>;
    return { analytics: analyticsInstance, logEvent: logEventFn };
  } catch {
    return null;
  }
}

export function trackCivicEvent(
  eventName:
    | "ai_cache_hit"
    | "ai_cache_miss"
    | "budget_amended"
    | "ledger_verified"
    | "document_registered"
    | "role_switched"
    | "firebase_sync_attempted"
    | "demo_reset",
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;
  void ensureAnalytics().then((ready) => {
    if (!ready) return;
    try {
      ready.logEvent(ready.analytics, eventName, params);
    } catch {
      // Analytics is strictly best-effort and never interrupts civic workflows
    }
  });
}
