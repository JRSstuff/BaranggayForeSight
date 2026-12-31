"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Compass,
  Contrast,
  FileScan,
  FileText,
  LockKeyhole,
  Menu,
  Plus,
  Radar,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  UserCheck,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useOffline } from "@/components/OfflineContext";
import { Modal } from "@/components/StatusPrimitives";
import { trackCivicEvent } from "@/lib/firebase-client";
import {
  APP_CODENAME,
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
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: Radar },
  { href: "/vouchers", label: "Budget & vouchers", icon: Wallet },
  { href: "/intake", label: "Document intake", icon: FileScan },
  { href: "/ledger", label: "Version ledger", icon: LockKeyhole },
  { href: "/assistant", label: "AI & Workspace", icon: Sparkles },
  { href: "/brief", label: "Session brief", icon: FileText },
];

const DEMO_STEPS = [
  {
    step: 1,
    title: "Amend laptop budget & catch overdraft",
    route: "/vouchers",
    cta: "Open vouchers",
    detail:
      "Amend BL-CO-01 (Laptop) from ₱80,000 down to ₱65,000. Pending voucher DV-2026-014 flips immediately to Stale & Overdraft.",
  },
  {
    step: 2,
    title: "Scan field document & guard citizen PII",
    route: "/intake",
    cta: "Open intake",
    detail:
      "Load the bulletin board photo sample or Google Sheets TSV sample. Citizen names, phones, and case IDs are redacted before ledger hashing or cloud upload.",
  },
  {
    step: 3,
    title: "Verify SHA-256 ledger & simulate tamper",
    route: "/ledger",
    cta: "Open ledger",
    detail:
      "Run unlogged tamper simulation to watch the broken SHA-256 hash turn error-red, then restore the verified original record.",
  },
  {
    step: 4,
    title: "Ask Copilot, cache briefs & sync Firebase",
    route: "/assistant",
    cta: "Open AI & Workspace",
    detail:
      "Query live SQLite tools in English or Bisaya, draft Google Docs memos, inspect SHA-256 hash-keyed AI cache hits, and export Sheets or Calendar.",
  },
  {
    step: 5,
    title: "Export 1-page multilingual session brief",
    route: "/brief",
    cta: "Open brief",
    detail:
      "Toggle English, Bisaya (CDO), or Tagalog. Repeat reads return from the hash-keyed cache in milliseconds with zero tokens burned.",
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
        throw new Error(json.error ?? "Failed to reset demo data");
      }
      triggerRefresh();
      trackCivicEvent("demo_reset");
      notify("Demo data restored to baseline CY 2026 records.", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not reset demo database.";
      notify(msg, "error");
    } finally {
      setResetting(false);
    }
  };

  // MD3 Expanded Navigation Rail on tonal surface-container
  const renderRailContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col border-r border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]">
      {/* Brand mark */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--md-sys-shape-corner-medium)] bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[16px] font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
              BarangayForesight
            </p>
            <p className="truncate text-xs text-[var(--md-sys-color-on-surface-variant)]">
              {APP_CODENAME}
            </p>
          </div>
        </div>

        {/* MD3 Extended FAB primary action */}
        <Link
          href="/intake"
          onClick={onNavigate}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-primary-container)] px-4 text-sm font-medium text-[var(--md-sys-color-on-primary-container)] transition-opacity duration-[var(--md-sys-motion-duration)] hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          <span>Scan document</span>
        </Link>
      </div>

      {/* Navigation items — MD3 pill active indicator & 48px touch height */}
      <nav
        className="flex-1 space-y-1 overflow-y-auto px-3 py-2"
        aria-label="Primary navigation"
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
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom advisory notice + clickable version pill */}
      <div className="border-t border-[var(--md-sys-color-outline-variant)]/50 p-4">
        <div className="rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-surface-container-low)] p-3.5">
          <p className="text-xs font-semibold text-[var(--md-sys-color-primary)]">
            Advisory only
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
            Runs alongside desk paperwork and never blocks signing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setVersionOpen(true)}
          className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-3 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)] transition-colors hover:bg-[var(--md-sys-color-secondary-container)] hover:text-[var(--md-sys-color-on-secondary-container)]"
          title="View prototype release notes"
        >
          <Tag className="h-3.5 w-3.5" />
          <span>{APP_STAGE}</span>
          <span className="font-mono text-[11px] font-semibold">{APP_VERSION}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]">
      {/* Desktop Expanded Navigation Rail */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {renderRailContent()}
      </aside>

      {/* Mobile slide-over drawer */}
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
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
            {renderRailContent(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      {/* Main pane */}
      <div className="print-only-expand flex min-h-screen flex-col lg:pl-64">
        {/* MD3 Top App Bar */}
        <header className="no-print sticky top-0 z-20 border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface)]/95 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-high)] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <span className="text-sm font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface)]">
                Brgy. Poblacion Uno · CY 2026
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              {/* Role Selector */}
              <div className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3">
                <UserCheck className="h-3.5 w-3.5 shrink-0 text-[var(--md-sys-color-primary)]" />
                <label htmlFor="topbar-role-select" className="sr-only">
                  Active official role
                </label>
                <select
                  id="topbar-role-select"
                  value={activeRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as OfficialRole;
                    setActiveRole(nextRole);
                    trackCivicEvent("role_switched", { role: nextRole });
                    notify(`Viewing as ${nextRole}.`, "info");
                  }}
                  className="bg-transparent text-xs font-medium text-[var(--md-sys-color-on-surface)] focus:outline-none"
                >
                  {OFFICIAL_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              {/* MD3 Connected Button Group — Online / Offline */}
              <div
                className="inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full bg-[var(--md-sys-color-surface-container-high)] p-0.5"
                role="group"
                aria-label="Connectivity mode"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOfflineMode(false);
                    notify("Online mode enabled (Gemini 3.5 Flash-Lite).", "info");
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    !offlineMode
                      ? "bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]"
                      : "text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                  }`}
                >
                  <Wifi className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Online</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfflineMode(true);
                    notify("Offline-first mode enabled (local engine).", "warning");
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    offlineMode
                      ? "bg-[var(--md-sys-color-tertiary)] text-[var(--md-sys-color-on-tertiary)]"
                      : "text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                  }`}
                >
                  <WifiOff className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Offline</span>
                </button>
              </div>

              {/* High-Contrast Accessibility Toggle */}
              <button
                type="button"
                onClick={() => {
                  toggleHighContrast();
                  notify(
                    highContrast ? "Standard contrast enabled." : "High-contrast mode enabled.",
                    "info"
                  );
                }}
                aria-pressed={highContrast}
                title="Toggle high-contrast mode for readability"
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  highContrast
                    ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
                    : "border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                }`}
              >
                <Contrast className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Contrast</span>
              </button>

              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface)] transition-colors hover:bg-[var(--md-sys-color-surface-container)]"
              >
                <Compass className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
                <span>Demo guide</span>
              </button>

              <button
                type="button"
                onClick={handleResetDemo}
                disabled={resetting}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface-variant)] transition-colors hover:bg-[var(--md-sys-color-surface-container)] hover:text-[var(--md-sys-color-on-surface)] disabled:opacity-60"
              >
                <RotateCcw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
                <span>{resetting ? "Resetting…" : "Reset"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="print-only-expand mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* MD3 Dialog — Demo Guide */}
      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="5-step live demo guide"
        subtitle="BarangayForesight runs in parallel with daily paperwork and never blocks signing."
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
            Switch to <strong>Offline</strong> in the top bar anytime to demonstrate full functionality without internet.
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
            Reset demo data
          </button>
        </div>
      </Modal>

      {/* MD3 Dialog — Release Notes & Version History */}
      <Modal
        open={versionOpen}
        onClose={() => setVersionOpen(false)}
        title={`Prototype release notes · ${APP_VERSION}`}
        subtitle={`${APP_STAGE} · Anonymized CY 2026 sample data modeled on CDO disclosures.`}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-tertiary-container)] px-4 py-3 text-xs text-[var(--md-sys-color-on-tertiary-container)]">
            <strong>Beta notice:</strong> BarangayForesight is an advisory-only prototype. Names, phone numbers, and case IDs are anonymized under <strong>RA 10173</strong>.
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
              Upcoming roadmap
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
