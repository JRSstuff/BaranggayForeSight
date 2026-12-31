"use client";

import React, { useEffect, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";

const SPLASH_SESSION_KEY = "bf_splash_shown_v1";

export function SplashLoader() {
  const [phase, setPhase] = useState<"hidden" | "showing" | "fading">("hidden");

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SPLASH_SESSION_KEY) === "1") {
        return;
      }
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
    } catch {
      // Proceed cleanly if sessionStorage is restricted
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) return;

    setPhase("showing");
    const fadeTimer = setTimeout(() => setPhase("fading"), 950);
    const hideTimer = setTimeout(() => setPhase("hidden"), 1280);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      className={`no-print fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--md-sys-color-surface)] transition-opacity duration-300 ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      aria-label="Loading BarangayForesight"
    >
      <div className="flex flex-col items-center gap-4">
        <BrandLogo size={96} animateBuild pulse />
        <div className="text-center">
          <p className="text-xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
            Barangay<span className="text-[var(--md-sys-color-primary)]">Foresight</span>
          </p>
          <p className="mt-0.5 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
            Barangay 1, 2026
          </p>
        </div>
        <div className="mt-1 h-1 w-44 overflow-hidden rounded-full bg-[var(--md-sys-color-primary-container)]">
          <div className="bf-indeterminate-bar h-full w-1/2 rounded-full bg-[var(--md-sys-color-primary)]" />
        </div>
      </div>
    </div>
  );
}
