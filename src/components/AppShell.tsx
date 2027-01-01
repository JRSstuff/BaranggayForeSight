"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, RotateCcw } from "lucide-react";
import {
  KubaiClose,
  KubaiCompass,
  KubaiContrast,
  KubaiFileText,
  KubaiLock,
  KubaiMenu,
  KubaiPlus,
  KubaiRadar,
  KubaiScan,
  KubaiSparkles,
  KubaiTag,
  KubaiUserCheck,
  KubaiWallet,
  KubaiWifi,
  KubaiWifiOff,
} from "@/components/CivicIcons";
import { BrandLogo } from "@/components/BrandLogo";
import { NavigationProgress } from "@/components/NavigationProgress";
import { SplashLoader } from "@/components/SplashLoader";
import { useOffline } from "@/components/OfflineContext";
import { Modal } from "@/components/StatusPrimitives";
import { trackCivicEvent } from "@/lib/firebase-client";
import {
  APP_STAGE,
  APP_VERSION,
  RELEASE_HISTORY,
  UPCOMING_ROADMAP,
} from "@/lib/version";
import type { ApiResponse, OfficialRole } from "@/lib/types";

const OFFICIAL_ROLES: OfficialRole[] = [
  "Punong Barangay",
  "Barangay Treasurer",
  "Barangay Secretary",
  "BAC Chair",
];

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: KubaiRadar },
  { href: "/vouchers", label: "Budget", icon: KubaiWallet },
  { href: "/intake", label: "Add paper", icon: KubaiScan },
  { href: "/ledger", label: "Records", icon: KubaiLock },
  { href: "/assistant", label: "Assistant", icon: KubaiSparkles },
  { href: "/brief", label: "Brief", icon: KubaiFileText },
];

const MOBILE_SHORT_LABELS: Record<string, string> = {
  "/": "Home",
  "/vouchers": "Budget",
  "/intake": "Add",
  "/ledger": "Records",
  "/assistant": "Ask",
  "/brief": "Brief",
};

const DEMO_STEPS = [
  {
    step: 1,
    title: "Edit the laptop budget",
    route: "/vouchers",
    cta: "Open",
    detail:
      "Cut the laptop budget from PHP 80,000 to PHP 65,000. Pending voucher DV-2026-014 changes to Outdated and over.",
  },
  {
    step: 2,
    title: "Add a paper and hide personal details",
    route: "/intake",
    cta: "Open",
    detail:
      "Load the court notice sample or spreadsheet paste sample. The privacy guard hides names, phone numbers, and case numbers before saving.",
  },
  {
    step: 3,
    title: "Check saved records for changes",
    route: "/ledger",
    cta: "Open",
    detail:
      "Select Test tamper to simulate an unlogged edit, check all records, then restore the original file.",
  },
  {
    step: 4,
    title: "Ask a question or write a memo",
    route: "/assistant",
    cta: "Open",
    detail:
      "Ask a budget question in English, Bisaya, or Tagalog. Draft a ready-to-print memo or back up records.",
  },
  {
    step: 5,
    title: "Print the meeting brief",
    route: "/brief",
    cta: "Open",
    detail:
      "Switch between English, Bisaya, and Tagalog, then copy, print, or save a one-page PDF.",
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    offlineMode,
    setOfflineMode,
    activeRole,
    setActiveRole,
    highContrast,
    toggleHighContrast,
    triggerRefresh,
    notify,
  } = useOffline();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleResetDemo = async () => {
    if (resetting) return;
    setResetting(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const json = (await res.json()) as ApiResponse<{ reset: boolean; timestamp: string }>;
      if (!res.ok || !json.success) {
        throw new Error(json.error ?? "Could not reset sample data.");
      }
      triggerRefresh();
      trackCivicEvent("demo_reset");
      notify("Sample data restored to the starting records.", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not reset sample data.";
      notify(msg, "error");
    } finally {
      setResetting(false);
    }
  };

  const renderRailContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col border-r border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]">
      <div className="px-5 pt-5 pb-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="group flex items-center gap-3 rounded-[var(--md-sys-shape-corner-medium)] transition-opacity hover:opacity-95"
        >
          <BrandLogo size={42} className="transition-transform duration-200 group-hover:scale-105" />
          <div className="min-w-0">
            <p className="truncate text-[16px] font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
              Barangay<span className="text-[var(--md-sys-color-primary)]">Foresight</span>
            </p>
            <p className="truncate text-xs text-[var(--md-sys-color-on-surface-variant)]">
              Barangay 1
            </p>
          </div>
        </Link>

        <Link
          href="/intake"
          onClick={onNavigate}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-primary-container)] px-4 text-sm font-medium text-[var(--md-sys-color-on-primary-container)] transition-opacity duration-[var(--md-sys-motion-duration)] hover:opacity-90"
        >
          <KubaiPlus size={18} />
          <span>Add paper</span>
        </Link>
      </div>

      <nav
        className="flex-1 space-y-1 overflow-y-auto px-3 py-2"
        aria-label="Main menu"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex h-12 items-center gap-3 rounded-full px-4 text-sm transition-colors duration-[var(--md-sys-motion-duration)] ${
                isActive
                  ? "bg-[var(--md-sys-color-secondary-container)] font-semibold text-[var(--md-sys-color-on-secondary-container)]"
                  : "font-medium text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-highest)] hover:text-[var(--md-sys-color-on-surface)]"
              }`}
            >
              <Icon size={18} className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[var(--md-sys-color-outline-variant)]/50 px-4 py-3 space-y-2">
        <p className="px-1 text-xs leading-snug text-[var(--md-sys-color-on-surface-variant)]">
          For guidance only. Never blocks signing.
        </p>

        <button
          type="button"
          onClick={() => {
            toggleHighContrast();
            notify(
              highContrast ? "Standard contrast on." : "High contrast on.",
              "info"
            );
          }}
          aria-pressed={highContrast}
          className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors sm:hidden ${
            highContrast
              ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
              : "border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)]"
          }`}
        >
          <KubaiContrast size={14} />
          <span>{highContrast ? "Standard contrast" : "High contrast"}</span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => {
              if (onNavigate) onNavigate();
              setGuideOpen(true);
            }}
            className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-primary)] transition-colors hover:bg-[var(--md-sys-color-secondary-container)]"
          >
            <KubaiCompass size={14} className="shrink-0" />
            <span>Demo guide</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onNavigate) onNavigate();
              setVersionOpen(true);
            }}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2.5 text-[11px] font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface-variant)] transition-colors hover:bg-[var(--md-sys-color-secondary-container)] hover:text-[var(--md-sys-color-on-secondary-container)]"
            title="View updates"
          >
            <KubaiTag size={12} className="shrink-0" />
            <span className="font-mono">{APP_VERSION}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]">
      <SplashLoader />
      <NavigationProgress />

      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {renderRailContent()}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative flex h-full w-64 flex-col shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-full p-2 text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-highest)]"
              aria-label="Close menu"
            >
              <KubaiClose size={16} />
            </button>
            {renderRailContent(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      <div className="print-only-expand flex min-h-screen flex-col overflow-x-clip lg:pl-64">
        <header className="no-print sticky top-0 z-20 border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface)]/95 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 px-3 py-2 sm:px-6 sm:py-2.5">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-high)] lg:hidden"
                aria-label="Open menu"
              >
                <KubaiMenu size={20} />
              </button>

              <Link
                href="/"
                className="flex shrink-0 items-center gap-2 lg:hidden"
                aria-label="BarangayForesight home"
              >
                <BrandLogo size={30} />
                <span className="hidden text-sm font-bold tracking-tight text-[var(--md-sys-color-on-surface)] sm:inline">
                  Barangay<span className="text-[var(--md-sys-color-primary)]">Foresight</span>
                </span>
              </Link>

              <span className="hidden text-sm font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface)] lg:inline">
                Barangay 1, 2026
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-2.5 sm:gap-1.5 sm:px-3">
                <KubaiUserCheck size={14} className="shrink-0 text-[var(--md-sys-color-primary)]" />
                <label htmlFor="topbar-role-select" className="sr-only">
                  Your role
                </label>
                <select
                  id="topbar-role-select"
                  value={activeRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as OfficialRole;
                    setActiveRole(nextRole);
                    trackCivicEvent("role_switched", { role: nextRole });
                    notify(`Switched view to ${nextRole}.`, "info");
                  }}
                  className="max-w-[118px] truncate bg-transparent text-xs font-medium text-[var(--md-sys-color-on-surface)] focus:outline-none sm:max-w-none"
                >
                  {OFFICIAL_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <div
                className="inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full bg-[var(--md-sys-color-surface-container-high)] p-0.5"
                role="group"
                aria-label="Connection mode"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOfflineMode(false);
                    notify("Online mode on.", "info");
                  }}
                  aria-label="Online mode"
                  title="Online"
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 ${
                    !offlineMode
                      ? "bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]"
                      : "text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                  }`}
                >
                  <KubaiWifi size={14} />
                  <span className="hidden sm:inline">Online</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfflineMode(true);
                    notify("Offline mode on. Your saved records still work.", "warning");
                  }}
                  aria-label="Offline mode"
                  title="Offline"
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 ${
                    offlineMode
                      ? "bg-[var(--md-sys-color-tertiary)] text-[var(--md-sys-color-on-tertiary)]"
                      : "text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                  }`}
                >
                  <KubaiWifiOff size={14} />
                  <span className="hidden sm:inline">Offline</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  toggleHighContrast();
                  notify(
                    highContrast ? "Standard contrast on." : "High contrast on.",
                    "info"
                  );
                }}
                aria-pressed={highContrast}
                title="High contrast"
                className={`hidden h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors sm:inline-flex ${
                  highContrast
                    ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
                    : "border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                }`}
              >
                <KubaiContrast size={15} />
                <span className="hidden md:inline">Contrast</span>
              </button>

              <button
                type="button"
                onClick={handleResetDemo}
                disabled={resetting}
                aria-label="Reset sample data"
                title="Reset"
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-2.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface-variant)] transition-colors hover:bg-[var(--md-sys-color-surface-container)] hover:text-[var(--md-sys-color-on-surface)] disabled:opacity-60 sm:px-3"
              >
                <RotateCcw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">{resetting ? "Resetting" : "Reset"}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="print-only-expand mx-auto w-full max-w-[1320px] flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-6">
          <div key={pathname} className="bf-page-enter">
            {children}
          </div>
        </main>

        <nav
          aria-label="Bottom navigation"
          className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[var(--md-sys-color-outline-variant)]/70 bg-[var(--md-sys-color-surface-container)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-6 px-1 py-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[10px] font-medium transition-colors"
                >
                  <span
                    className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                      isActive
                        ? "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
                        : "text-[var(--md-sys-color-on-surface-variant)]"
                    }`}
                  >
                    <Icon size={17} />
                  </span>
                  <span
                    className={`truncate ${
                      isActive
                        ? "font-semibold text-[var(--md-sys-color-on-surface)]"
                        : "text-[var(--md-sys-color-on-surface-variant)]"
                    }`}
                  >
                    {MOBILE_SHORT_LABELS[item.href] ?? item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="Quick demo guide"
        subtitle="Five short steps to test how this app helps your barangay office."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-3">
          {DEMO_STEPS.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between gap-3 rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-surface-container-low)] p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-xs font-bold text-[var(--md-sys-color-on-primary)]">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                    {item.detail}
                  </p>
                </div>
              </div>
              <Link
                href={item.route}
                onClick={() => setGuideOpen(false)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-[var(--md-sys-color-on-primary)] hover:opacity-90"
              >
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-primary-container)] px-4 py-3 text-xs text-[var(--md-sys-color-on-primary-container)]">
          <span>
            Switch to <strong>Offline</strong> in the top bar anytime to work without internet.
          </span>
          <button
            type="button"
            onClick={() => {
              setGuideOpen(false);
              void handleResetDemo();
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-primary)] hover:opacity-90"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </Modal>

      <Modal
        open={versionOpen}
        onClose={() => setVersionOpen(false)}
        title={`Updates for ${APP_VERSION}`}
        subtitle={`${APP_STAGE} using anonymized 2026 sample records.`}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-tertiary-container)] px-4 py-3 text-xs text-[var(--md-sys-color-on-tertiary-container)]">
            <strong>Sample data notice.</strong> Names, phone numbers, and case numbers in this test build are placeholders.
          </div>

          <div className="space-y-3">
            {RELEASE_HISTORY.map((rel, idx) => (
              <div
                key={rel.version}
                className={`rounded-[var(--md-sys-shape-corner-large)] p-4 ${
                  idx === 0
                    ? "border border-[var(--md-sys-color-primary)]/30 bg-[var(--md-sys-color-surface-container-low)]"
                    : "border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono rounded-full bg-[var(--md-sys-color-primary)] px-2.5 py-0.5 text-xs font-medium text-[var(--md-sys-color-on-primary)]">
                      {rel.version}
                    </span>
                    <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--md-sys-color-on-secondary-container)]">
                      {rel.stage}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    {rel.date}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                  {rel.title}
                </h3>
                <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                  {rel.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--md-sys-color-primary)]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-[var(--md-sys-color-outline-variant)]/60 pt-4">
            <h3 className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
              Next steps
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {UPCOMING_ROADMAP.map((item) => (
                <div
                  key={item.version}
                  className="rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-surface-container-low)] p-3"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-xs font-semibold text-[var(--md-sys-color-primary)]">
                      {item.version}
                    </span>
                    <span className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                      {item.target}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--md-sys-color-on-surface-variant)]">
                    {item.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
