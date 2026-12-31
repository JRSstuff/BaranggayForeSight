"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileScan,
  FileText,
  Landmark,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Wallet,
} from "lucide-react";
import { useOffline } from "@/components/OfflineContext";
import {
  EmptyState,
  ErrorBanner,
  GaugeStatusPill,
  LoadingPanel,
  SeverityBadge,
  truncateHash,
} from "@/components/StatusPrimitives";
import type {
  AlertSeverity,
  ApiResponse,
  DashboardResponse,
  OfficialRole,
  RadarAlert,
  SemanticSearchResponse,
} from "@/lib/types";
import { formatPHP } from "@/lib/types";

const ROLE_PERSPECTIVE: Record<OfficialRole, { focus: string; ctaLabel: string; ctaHref: string }> = {
  "Punong Barangay": {
    focus: "Executive oversight of ordinance alignment, turnover continuity, and council-ready risk memos.",
    ctaLabel: "Open 1-Page Brief",
    ctaHref: "/brief",
  },
  "Barangay Treasurer": {
    focus: "Voucher-to-budget cross-checks, Year-5 BDRRMF reversion watch, and Annex 7 cash reconciliation.",
    ctaLabel: "Check Vouchers",
    ctaHref: "/vouchers",
  },
  "Barangay Secretary": {
    focus: "BFDP Q3/Q4 postings, ordinance version diffs, and formal memo drafting for Google Docs.",
    ctaLabel: "Draft Docs Memo",
    ctaHref: "/assistant?tab=draft",
  },
  "BAC Chair": {
    focus: "Canvass intake screening, Capital Outlay balance checks, and procurement compliance advisories.",
    ctaLabel: "Scan Canvass Sheet",
    ctaHref: "/intake",
  },
};

const SEVERITY_FILTERS: ("ALL" | AlertSeverity)[] = [
  "ALL",
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "INFO",
];

function getAlertBorderClass(severity: AlertSeverity): string {
  switch (severity) {
    case "CRITICAL":
      return "border-l-[var(--md-sys-color-error)]";
    case "HIGH":
      return "border-l-[var(--md-sys-color-tertiary)]";
    case "MEDIUM":
      return "border-l-[var(--md-sys-color-info)]";
    default:
      return "border-l-slate-300";
  }
}

export default function RadarOverviewPage() {
  const { refreshEpoch, setGeminiConfigured, offlineMode, activeRole } = useOffline();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<"ALL" | AlertSeverity>("ALL");
  const [officeFilter, setOfficeFilter] = useState<string>("ALL");
  const [quickQuery, setQuickQuery] = useState("");
  const [quickSearching, setQuickSearching] = useState(false);
  const [quickResults, setQuickResults] = useState<SemanticSearchResponse | null>(null);

  const handleQuickSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    setQuickSearching(true);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, offlineMode }),
      });
      const json = (await res.json()) as ApiResponse<SemanticSearchResponse>;
      if (res.ok && json.success && json.data) {
        setQuickResults(json.data);
      }
    } finally {
      setQuickSearching(false);
    }
  };

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const json = (await res.json()) as ApiResponse<DashboardResponse>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Failed to load radar overview.");
      }
      setData(json.data);
      setGeminiConfigured(json.data.geminiConfigured);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [setGeminiConfigured]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard, refreshEpoch]);

  const offices = useMemo(() => {
    if (!data) return [];
    const set = new Set<string>(data.alerts.map((a) => a.office));
    return Array.from(set).sort();
  }, [data]);

  const filteredAlerts = useMemo<RadarAlert[]>(() => {
    if (!data) return [];
    return data.alerts.filter((alert) => {
      const matchesSeverity =
        severityFilter === "ALL" || alert.severity === severityFilter;
      const matchesOffice =
        officeFilter === "ALL" || alert.office === officeFilter;
      return matchesSeverity && matchesOffice;
    });
  }, [data, severityFilter, officeFilter]);

  const spentPct = useMemo(() => {
    if (!data || data.kpis.totalBudget <= 0) return 0;
    return Math.min(100, Math.round((data.kpis.totalSpent / data.kpis.totalBudget) * 100));
  }, [data]);

  if (loading && !data) {
    return <LoadingPanel label="Scanning barangay appropriations, vouchers, and SHA-256 ledger…" />;
  }

  if (error && !data) {
    return <ErrorBanner message={error} onRetry={() => void fetchDashboard()} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="No radar snapshot available"
        description="Unable to load barangay dashboard records."
        action={
          <button
            type="button"
            onClick={() => void fetchDashboard()}
            className="rounded-lg bg-[var(--md-sys-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            Reload Radar
          </button>
        }
      />
    );
  }

  const { kpis } = data;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
        <div className="flex flex-col justify-between gap-4 p-5 sm:p-6 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                <Landmark className="h-3.5 w-3.5" />
                {data.ordinanceRef}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                CY {data.fiscalYear} Active
              </span>
              {offlineMode ? (
                <span className="inline-flex items-center rounded-full border border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-tertiary)]">
                  Offline-First Mode
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-[var(--md-sys-color-info)]/25 bg-[var(--md-sys-color-info-container)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-info)]">
                  {data.geminiConfigured
                    ? `${data.geminiModel ?? "Gemini 3.5 Flash-Lite"} Ready`
                    : "Local Rule Engine"}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
              {data.barangayName} — Early-Warning Radar
            </h1>
            <p className="max-w-2xl text-sm text-[var(--md-sys-color-on-surface-variant)]">
              Parallel financial health monitoring, stale-budget voucher detection, RA 10173 privacy guardrails, and cryptographic continuity across office handovers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/vouchers"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--md-sys-color-primary)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:opacity-90"
            >
              <Wallet className="h-3.5 w-3.5" />
              Check Vouchers
            </Link>
            <Link
              href="/intake"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-4 py-2.5 text-xs font-semibold text-[var(--md-sys-color-on-surface)] transition-colors hover:bg-[var(--md-sys-color-surface-container-low)]"
            >
              <FileScan className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
              Scan Document
            </Link>
            <Link
              href="/brief"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-4 py-2.5 text-xs font-semibold text-[var(--md-sys-color-on-surface)] transition-colors hover:bg-[var(--md-sys-color-surface-container-low)]"
            >
              <FileText className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
              1-Page Brief
            </Link>
            <button
              type="button"
              onClick={() => void fetchDashboard()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] transition-colors hover:bg-[var(--md-sys-color-surface-container-low)] hover:text-[var(--md-sys-color-on-surface)]"
              title="Refresh radar snapshot"
              aria-label="Refresh radar snapshot"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </section>

      {/* Role Perspective Strip + Quick Semantic Search */}
      <section className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 rounded-lg bg-[var(--md-sys-color-primary-container)] p-1.5 text-[var(--md-sys-color-primary)]">
              <UserCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-[var(--md-sys-color-on-surface)]">
                {activeRole} View —{" "}
                <Link
                  href={ROLE_PERSPECTIVE[activeRole].ctaHref}
                  className="text-[var(--md-sys-color-primary)] hover:underline"
                >
                  {ROLE_PERSPECTIVE[activeRole].ctaLabel} →
                </Link>
              </p>
              <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                {ROLE_PERSPECTIVE[activeRole].focus}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleQuickSearch}
            className="flex w-full items-center gap-2 lg:w-auto lg:min-w-[340px]"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--md-sys-color-on-surface-variant)]" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Semantic ledger search…"
                className="w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-low)] py-2 pl-8 pr-3 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:bg-[var(--md-sys-color-surface-container-lowest)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={quickSearching}
              className="shrink-0 rounded-xl bg-[var(--md-sys-color-primary)] px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {quickSearching ? "…" : "Search"}
            </button>
          </form>
        </div>

        {quickResults && (
          <div className="mt-3 border-t border-[var(--md-sys-color-outline-variant)]/60 pt-3">
            <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
              <span>
                Top matches for <strong className="text-[var(--md-sys-color-on-surface)]">&ldquo;{quickResults.query}&rdquo;</strong> ({quickResults.mode === "GEMINI_EMBEDDING" ? "gemini-embedding-001" : "Offline Lexical"})
              </span>
              <button
                type="button"
                onClick={() => setQuickResults(null)}
                className="font-medium text-[var(--md-sys-color-primary)] hover:underline"
              >
                Clear
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {quickResults.hits.slice(0, 3).map((hit) => (
                <Link
                  key={`${hit.kind}-${hit.id}`}
                  href={hit.href}
                  className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-2.5 text-xs transition-colors hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-lowest)]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                      {hit.kind}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[var(--md-sys-color-primary)]">
                      {Math.round(hit.score * 100)}%
                    </span>
                  </div>
                  <p className="mt-1 truncate font-bold text-[var(--md-sys-color-on-surface)]">{hit.title}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {error && <ErrorBanner message={error} onRetry={() => void fetchDashboard()} />}

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Annual Budget */}
        <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[var(--md-sys-color-on-surface-variant)]">
              Annual Budget
            </span>
            <span className="rounded-lg bg-[var(--md-sys-color-surface-container-high)] p-1.5 text-[var(--md-sys-color-primary)]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono tabular-nums mt-3 text-xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
            {formatPHP(kpis.totalBudget)}
          </p>
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
              <span>Spent: {formatPHP(kpis.totalSpent)}</span>
              <span className="font-mono tabular-nums font-semibold">{spentPct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-container-high)]">
              <div
                className="h-full rounded-full bg-[var(--md-sys-color-primary)] transition-all"
                style={{ width: `${spentPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Active Radar Alerts */}
        <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[var(--md-sys-color-on-surface-variant)]">
              Active Radar Alerts
            </span>
            <span
              className={`rounded-lg p-1.5 ${
                kpis.criticalAlerts > 0
                  ? "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-error)]"
                  : "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono tabular-nums mt-3 text-2xl font-bold text-[var(--md-sys-color-on-surface)]">
            {kpis.totalAlerts}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-error)]/25 bg-[var(--md-sys-color-error-container)] px-2 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-error)]">
              {kpis.criticalAlerts} Critical
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] px-2 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-tertiary)]">
              {kpis.highAlerts} High
            </span>
          </div>
        </div>

        {/* Ledger Chain Integrity */}
        <Link
          href="/ledger"
          className="group rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5 transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[var(--md-sys-color-on-surface-variant)]">
              Ledger Chain Integrity
            </span>
            <span
              className={`rounded-lg p-1.5 ${
                kpis.chainIntegrity
                  ? "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)]"
                  : "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-error)]"
              }`}
            >
              {kpis.chainIntegrity ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <ShieldAlert className="h-4 w-4" />
              )}
            </span>
          </div>
          <p
            className={`mt-3 text-xl font-bold tracking-tight ${
              kpis.chainIntegrity ? "text-[var(--md-sys-color-primary)]" : "text-[var(--md-sys-color-error)]"
            }`}
          >
            {kpis.chainIntegrity ? "CHAIN VERIFIED" : "TAMPER DETECTED"}
          </p>
          <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--md-sys-color-on-surface-variant)]">
            <span className="font-mono tabular-nums font-medium">
              Verified {kpis.verifiedDocs}/{kpis.totalDocs}
            </span>
            <span className="font-mono text-[11px] text-[var(--md-sys-color-on-surface-variant)] group-hover:text-[var(--md-sys-color-primary)]">
              {truncateHash(data.latestLedgerHash, 6, 4)}
            </span>
          </div>
        </Link>

        {/* BFDP Q3 Disclosure */}
        <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[var(--md-sys-color-on-surface-variant)]">
              BFDP Q3 Disclosure
            </span>
            <span className="rounded-lg bg-[var(--md-sys-color-primary-container)] p-1.5 text-[var(--md-sys-color-primary)]">
              <ClipboardCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono tabular-nums mt-3 text-2xl font-bold text-[var(--md-sys-color-on-surface)]">
            {kpis.bfdpPostedCount}/{kpis.bfdpTotalCount} Posted
          </p>
          <p className="mt-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
            {kpis.pendingVouchersCount} pending voucher
            {kpis.pendingVouchersCount === 1 ? "" : "s"} ({formatPHP(kpis.pendingVouchersAmount)})
          </p>
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Live Early-Warning Radar */}
        <section className="xl:col-span-8">
          <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
            <div className="flex flex-col gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                  Live Early-Warning Radar
                </h2>
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Deterministic statutory, budget-staleness, arithmetic, and privacy advisories.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="office-filter" className="sr-only">
                  Filter by office
                </label>
                <select
                  id="office-filter"
                  value={officeFilter}
                  onChange={(e) => setOfficeFilter(e.target.value)}
                  className="rounded-lg border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-3 py-1.5 text-xs font-medium text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                >
                  <option value="ALL">All Offices</option>
                  {offices.map((office) => (
                    <option key={office} value={office}>
                      {office}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Severity filter pills */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)]/60 px-5 py-3">
              {SEVERITY_FILTERS.map((sev) => {
                const active = severityFilter === sev;
                const count =
                  sev === "ALL"
                    ? data.alerts.length
                    : data.alerts.filter((a) => a.severity === sev).length;
                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverityFilter(sev)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary)] text-white"
                        : "border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] hover:border-slate-300 hover:text-[var(--md-sys-color-on-surface)]"
                    }`}
                  >
                    <span>{sev}</span>
                    <span
                      className={`font-mono tabular-nums rounded-full px-1.5 py-0.2 text-[10px] ${
                        active ? "bg-[var(--md-sys-color-surface-container-lowest)]/20 text-white" : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Alert cards */}
            <div className="space-y-3 p-5">
              {filteredAlerts.length === 0 ? (
                <EmptyState
                  title="No matching alerts"
                  description="No advisories match your current severity and office filters."
                  action={
                    <button
                      type="button"
                      onClick={() => {
                        setSeverityFilter("ALL");
                        setOfficeFilter("ALL");
                      }}
                      className="rounded-lg border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-1.5 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                    >
                      Clear Filters
                    </button>
                  }
                />
              ) : (
                filteredAlerts.map((alert) => {
                  const targetHref =
                    alert.href ??
                    (alert.affectedVoucherId
                      ? "/vouchers"
                      : alert.affectedDocId
                      ? "/ledger"
                      : "/brief");
                  return (
                    <article
                      key={alert.id}
                      className={`rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 border-l-4 ${getAlertBorderClass(
                        alert.severity
                      )} bg-[var(--md-sys-color-surface-container-lowest)] p-4 transition-shadow hover:`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <SeverityBadge severity={alert.severity} />
                          <span className="font-mono rounded border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-2 py-0.5 text-[11px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                            {alert.code}
                          </span>
                          {alert.statutoryRef && (
                            <span className="rounded-full border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--md-sys-color-primary)]">
                              {alert.statutoryRef}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                          {alert.office}
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                        {alert.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                        {alert.description}
                      </p>

                      <div className="mt-3 flex flex-col justify-between gap-3 rounded-lg bg-[var(--md-sys-color-surface-container-low)] px-3 py-2.5 sm:flex-row sm:items-center">
                        <p className="text-xs text-[var(--md-sys-color-on-surface)]">
                          <span className="font-semibold text-[var(--md-sys-color-primary)]">
                            Advisory action:
                          </span>{" "}
                          {alert.recommendation}
                        </p>
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <Link
                            href={`/assistant?tab=draft&alert=${encodeURIComponent(alert.id)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--md-sys-color-primary)] transition-colors hover:bg-emerald-100"
                          >
                            <FileText className="h-3 w-3" />
                            Draft Docs Memo
                          </Link>
                          <Link
                            href={targetHref}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-2.5 py-1.5 text-xs font-semibold text-[var(--md-sys-color-primary)] transition-colors hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-primary)] hover:text-white"
                          >
                            <span>Inspect</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Right column: Statutory Fund Health, BDRRMF Reversion Watch, Turnover Timeline */}
        <aside className="space-y-6 xl:col-span-4">
          {/* Statutory Fund Health */}
          <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                Statutory Fund Health
              </h2>
              <Link
                href="/vouchers"
                className="text-xs font-semibold text-[var(--md-sys-color-primary)] hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="mt-4 space-y-4">
              {data.statutoryGauges.map((gauge) => {
                const barColor =
                  gauge.status === "PASS"
                    ? "bg-[var(--md-sys-color-primary)]"
                    : gauge.status === "WARN"
                    ? "bg-[var(--md-sys-color-tertiary)]"
                    : "bg-[var(--md-sys-color-error)]";
                const pctWidth = Math.max(2, Math.min(100, gauge.actualPct));
                return (
                  <div key={gauge.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                        {gauge.label}
                      </span>
                      <GaugeStatusPill status={gauge.status} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                      <span>Rule: {gauge.targetRule}</span>
                      <span className="font-mono tabular-nums font-semibold text-[var(--md-sys-color-on-surface)]">
                        {gauge.actualPct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-container-high)]">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${pctWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* BDRRMF Reversion Watch */}
          <div className="rounded-2xl border border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[var(--md-sys-color-tertiary)]">
                <Clock className="h-4 w-4 shrink-0" />
                <h2 className="text-sm font-bold text-[var(--md-sys-color-on-tertiary-container)]">
                  BDRRMF Reversion Watch
                </h2>
              </div>
              <span className="font-mono tabular-nums rounded-full border border-[var(--md-sys-color-tertiary)]/40 bg-[var(--md-sys-color-surface-container-lowest)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--md-sys-color-tertiary)]">
                {data.bdrrmfSummary.utilizationPct.toFixed(1)}% used
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[var(--md-sys-color-tertiary)]/30/80 bg-[var(--md-sys-color-surface-container-lowest)] p-3">
                <p className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  STF Balance
                </p>
                <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  {formatPHP(data.bdrrmfSummary.stfBalance)}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--md-sys-color-error)]/25 bg-[var(--md-sys-color-error-container)] p-3">
                <p className="text-[10px] font-semibold tracking-wide text-[var(--md-sys-color-error)]">
                  Expiring ({data.bdrrmfSummary.year5Label})
                </p>
                <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[var(--md-sys-color-error)]">
                  {formatPHP(data.bdrrmfSummary.year5ExpiringAmount)}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <p className="text-[11px] font-semibold text-[var(--md-sys-color-on-tertiary-container)]">
                Pending Deliverables ({data.bdrrmfSummary.pendingDeliverables.length})
              </p>
              <ul className="mt-1.5 space-y-1.5">
                {data.bdrrmfSummary.pendingDeliverables.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-[var(--md-sys-color-surface-container-lowest)]/80 px-2.5 py-1.5 text-[11px] text-[var(--md-sys-color-on-surface)]"
                  >
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--md-sys-color-tertiary)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Treasurer Turnover Continuity Timeline */}
          <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
            <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
              Treasurer Turnover Continuity
            </h2>
            <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
              Custody handoffs tracked without resetting institutional memory.
            </p>
            <ol className="relative mt-4 space-y-4 border-l-2 border-[var(--md-sys-color-outline-variant)]/60 pl-5">
              {data.turnoverTimeline.map((event) => (
                <li key={event.id} className="relative">
                  <span
                    className={`absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white ${
                      event.highlight ? "bg-[var(--md-sys-color-primary)] ring-2 ring-emerald-200" : "bg-[var(--md-sys-color-primary)]"
                    }`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                      {event.date}
                    </span>
                    <span className="font-mono rounded border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                      {event.docCode}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[var(--md-sys-color-on-surface)]">
                    {event.role}
                  </p>
                  <p className="text-xs font-medium text-[var(--md-sys-color-primary)]">
                    {event.milestone}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                    {event.note}
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] px-3 py-2 text-[11px] font-medium text-[var(--md-sys-color-primary)]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>All turnover records anchored to the SHA-256 ledger.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
