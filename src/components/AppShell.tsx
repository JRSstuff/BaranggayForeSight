"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Compass,
  FileScan,
  FileText,
  LockKeyhole,
  Menu,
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
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Radar Overview", icon: Radar },
  { href: "/vouchers", label: "Budget & Vouchers", icon: Wallet },
  { href: "/intake", label: "Document Intake (AI)", icon: FileScan },
  { href: "/ledger", label: "Tamper-Evident Ledger", icon: LockKeyhole },
  { href: "/assistant", label: "AI Copilot & Workspace", icon: Sparkles },
  { href: "/brief", label: "1-Page Session Brief", icon: FileText },
];

const DEMO_STEPS = [
  {
    step: 1,
    title: "Amend Laptop Budget & Catch Overdraft",
    route: "/vouchers",
    cta: "Open Budget & Vouchers",
    detail:
      "Amend BL-CO-01 (Laptop) from ₱80,000 down to ₱65,000. Watch pending voucher DV-2026-014 instantly flip to STALE BUDGET & OVERDRAFT with zero delay.",
  },
  {
    step: 2,
    title: "Scan Field Document & Guard Citizen PII",
    route: "/intake",
    cta: "Open Document Intake",
    detail:
      "Load the 'Bulletin Board Photo w/ Citizen PII' or 'Google Sheets TSV' sample (works online with Gemini 3.5 Flash-Lite or offline locally). Inspect RA 10173 redaction chips before registering.",
  },
  {
    step: 3,
    title: "Verify SHA-256 Ledger & Simulate Tamper",
    route: "/ledger",
    cta: "Open Ledger",
    detail:
      "Click 'Simulate Unlogged Tamper' to alter a record payload outside the app workflow. Run verification to watch the broken SHA-256 link turn crimson, then restore it.",
  },
  {
    step: 4,
    title: "Ask Copilot & Draft Google Workspace Docs",
    route: "/assistant",
    cta: "Open AI Copilot",
    detail:
      "Ask the Ledger Copilot in English or Bisaya to inspect live SQLite tools via Gemini Function Calling, run semantic search, draft a Google Docs memo, or export Sheets & Calendar.",
  },
  {
    step: 5,
    title: "Generate 1-Page Multilingual Session Brief",
    route: "/brief",
    cta: "Open 1-Page Brief",
    detail:
      "Switch between English, Bisaya (CDO), and Tagalog for the A4 council brief — then copy to Google Docs, print, or download the verified PDF.",
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { offlineMode, setOfflineMode, activeRole, setActiveRole, triggerRefresh, notify } =
    useOffline();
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

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-[#0F2942] text-white">
      {/* Brand header */}
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
          <ShieldCheck className="h-5 w-5 text-emerald-300" />
          <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="font-display truncate text-[15px] font-bold tracking-tight text-white">
              BarangayForesight
            </p>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5">
            <p className="truncate text-[11px] font-medium text-sky-200/80">
              {APP_CODENAME} · SDG 16
            </p>
            <button
              type="button"
              onClick={() => setVersionOpen(true)}
              className="inline-flex shrink-0 items-center rounded-full border border-amber-300/40 bg-amber-400/15 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wide text-amber-200 transition-colors hover:bg-amber-400/25"
              title="View beta prototype release notes"
            >
              {APP_VERSION}
            </button>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-widest text-sky-200/50 uppercase">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-white/15 text-white shadow-sm ring-1 ring-white/15"
                  : "text-sky-100/75 hover:bg-white/8 hover:text-white"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive ? "text-emerald-300" : "text-sky-200/60 group-hover:text-sky-100"
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Non-Blocking Rule badge */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl border border-emerald-400/25 bg-[#0B1F33] p-3.5">
          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="text-[11px] font-semibold tracking-wide uppercase">
              Non-Blocking Rule
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-sky-100/75">
            Parallel advisory radar — never stops desk signing or blocks disbursement workflows.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVersionOpen(true)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg py-1 text-[10px] font-medium text-sky-200/60 transition-colors hover:bg-white/5 hover:text-sky-100"
        >
          <Tag className="h-3 w-3" />
          <span>{APP_STAGE} · {APP_VERSION}</span>
        </button>
        <p className="mt-1 text-center text-[10px] text-sky-200/45">
          COA · DBM · DILG · RA 10173 Aligned
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Desktop fixed sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative flex h-full w-64 flex-col shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-sky-100/80 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="print-only-expand flex min-h-screen flex-col lg:pl-64">
        {/* Top bar */}
        <header className="no-print sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#0F2942]" />
                <span>Brgy. Poblacion Uno · CY 2026</span>
              </div>

              <span className="hidden items-center gap-1 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-[#0F766E] xl:inline-flex">
                <ShieldCheck className="h-3 w-3" />
                Advisory Only
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
              {/* Role Switcher */}
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1">
                <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                <label htmlFor="topbar-role-select" className="sr-only">
                  Active Official Role
                </label>
                <select
                  id="topbar-role-select"
                  value={activeRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as OfficialRole;
                    setActiveRole(nextRole);
                    trackCivicEvent("role_switched", { role: nextRole });
                    notify(`Viewing civic radar as ${nextRole}.`, "info");
                  }}
                  className="bg-transparent text-xs font-semibold text-[#0F2942] focus:outline-none"
                >
                  {OFFICIAL_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              {/* Online / Offline-First segmented toggle */}
              <div
                className="inline-flex shrink-0 items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5"
                role="group"
                aria-label="AI Engine Connectivity Mode"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOfflineMode(false);
                    notify("Switched to Online mode (Gemini 3.5 Flash-Lite).", "info");
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    !offlineMode
                      ? "bg-[#0F2942] text-white shadow-xs"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <Wifi className="h-3 w-3" />
                  <span className="hidden sm:inline">Online</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfflineMode(true);
                    notify("Switched to Offline-First local deterministic engine.", "warning");
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    offlineMode
                      ? "bg-[#B45309] text-white shadow-xs"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <WifiOff className="h-3 w-3" />
                  <span className="hidden sm:inline">Offline</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#0F2942] transition-colors hover:bg-slate-50"
              >
                <Compass className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>Demo Guide</span>
              </button>

              <button
                type="button"
                onClick={handleResetDemo}
                disabled={resetting}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#475569] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F172A] disabled:opacity-60"
              >
                <RotateCcw className={`h-3 w-3 ${resetting ? "animate-spin" : ""}`} />
                <span>{resetting ? "Resetting…" : "Reset"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="print-only-expand mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Live Demo Guide Modal */}
      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="Live Demo Guide — 5-Step Judge Walkthrough"
        subtitle="BarangayForesight runs parallel to existing LGU workflows without blocking signatories."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-3">
          {DEMO_STEPS.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0F2942] text-xs font-bold text-white">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    {item.detail}
                  </p>
                </div>
              </div>
              <Link
                href={item.route}
                onClick={() => setGuideOpen(false)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0F2942] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3B5C]"
              >
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-4 py-3 text-xs text-[#0F766E]">
          <span>
            Tip: Toggle <strong>Offline-First</strong> in the top bar anytime to demonstrate full functionality with zero cloud dependency.
          </span>
          <button
            type="button"
            onClick={() => {
              setGuideOpen(false);
              void handleResetDemo();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F766E] hover:bg-emerald-50"
          >
            <RotateCcw className="h-3 w-3" />
            Reset to Clean State
          </button>
        </div>
      </Modal>

      {/* Prototype Release Notes & Version History Modal */}
      <Modal
        open={versionOpen}
        onClose={() => setVersionOpen(false)}
        title={`Prototype Release Notes — ${APP_VERSION}`}
        subtitle={`${APP_STAGE} · Active hackathon testing build using anonymized CY 2026 sample data.`}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
            <strong>Beta Testing Notice:</strong> BarangayForesight is an advisory-only prototype built for INNOVATEHACK+ 2.0. All figures mirror real CY 2026 barangay budget structures, but names, phone numbers, and case IDs are fully anonymized under <strong>RA 10173</strong>.
          </div>

          <div className="space-y-3">
            {RELEASE_HISTORY.map((rel, idx) => (
              <div
                key={rel.version}
                className={`rounded-xl border p-4 ${
                  idx === 0
                    ? "border-[#0F2942]/20 bg-[#F8FAFC]"
                    : "border-[#E2E8F0] bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono rounded-full bg-[#0F2942] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {rel.version}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        rel.stage === "Beta"
                          ? "border-amber-200 bg-[#FFFBEB] text-[#B45309]"
                          : "border-slate-200 bg-slate-100 text-[#475569]"
                      }`}
                    >
                      {rel.stage}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B]">{rel.date}</span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-[#0F172A]">{rel.title}</h3>
                <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[#475569]">
                  {rel.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E2E8F0] pt-4">
            <h3 className="text-xs font-bold tracking-wide text-[#0F2942] uppercase">
              Upcoming Roadmap
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {UPCOMING_ROADMAP.map((item) => (
                <div
                  key={item.version}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[11px] font-bold text-[#0F2942]">
                      {item.version}
                    </span>
                    <span className="text-[10px] font-medium text-[#64748B]">
                      {item.target}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#0F172A]">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-snug text-[#64748B]">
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
