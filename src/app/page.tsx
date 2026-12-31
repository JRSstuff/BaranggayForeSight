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
      return "border-l-[#B91C1C]";
    case "HIGH":
      return "border-l-[#B45309]";
    case "MEDIUM":
      return "border-l-[#1D4ED8]";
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
            className="rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5C]"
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
      <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="flex flex-col justify-between gap-4 p-5 sm:p-6 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F2942]">
                <Landmark className="h-3.5 w-3.5" />
                {data.ordinanceRef}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                CY {data.fiscalYear} Active
              </span>
              {offlineMode ? (
                <span className="inline-flex items-center rounded-full border border-amber-200 bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
                  Offline-First Mode
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-sky-200 bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                  {data.geminiConfigured
                    ? `${data.geminiModel ?? "Gemini 3.5 Flash-Lite"} Ready`
                    : "Local Rule Engine"}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              {data.barangayName} — Early-Warning Radar
            </h1>
            <p className="max-w-2xl text-sm text-[#475569]">
              Parallel financial health monitoring, stale-budget voucher detection, RA 10173 privacy guardrails, and cryptographic continuity across office handovers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/vouchers"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2942] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1B3B5C]"
            >
              <Wallet className="h-3.5 w-3.5" />
              Check Vouchers
            </Link>
            <Link
              href="/intake"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
            >
              <FileScan className="h-3.5 w-3.5 text-[#0F766E]" />
              Scan Document
            </Link>
            <Link
              href="/brief"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
            >
              <FileText className="h-3.5 w-3.5 text-[#0F2942]" />
              1-Page Brief
            </Link>
            <button
              type="button"
              onClick={() => void fetchDashboard()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
              title="Refresh radar snapshot"
              aria-label="Refresh radar snapshot"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </section>

      {/* Role Perspective Strip + Quick Semantic Search */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 rounded-lg bg-[#ECFDF5] p-1.5 text-[#0F766E]">
              <UserCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#0F172A]">
                {activeRole} View —{" "}
                <Link
                  href={ROLE_PERSPECTIVE[activeRole].ctaHref}
                  className="text-[#0F766E] hover:underline"
                >
                  {ROLE_PERSPECTIVE[activeRole].ctaLabel} →
                </Link>
              </p>
              <p className="text-[11px] text-[#475569]">
                {ROLE_PERSPECTIVE[activeRole].focus}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleQuickSearch}
            className="flex w-full items-center gap-2 lg:w-auto lg:min-w-[340px]"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Semantic ledger search…"
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] py-2 pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#0F2942] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={quickSearching}
              className="shrink-0 rounded-xl bg-[#0F2942] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5C] disabled:opacity-60"
            >
              {quickSearching ? "…" : "Search"}
            </button>
          </form>
        </div>

        {quickResults && (
          <div className="mt-3 border-t border-[#E2E8F0] pt-3">
            <div className="mb-2 flex items-center justify-between text-[11px] text-[#64748B]">
              <span>
                Top matches for <strong className="text-[#0F172A]">&ldquo;{quickResults.query}&rdquo;</strong> ({quickResults.mode === "GEMINI_EMBEDDING" ? "gemini-embedding-001" : "Offline Lexical"})
              </span>
              <button
                type="button"
                onClick={() => setQuickResults(null)}
                className="font-medium text-[#0F2942] hover:underline"
              >
                Clear
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {quickResults.hits.slice(0, 3).map((hit) => (
                <Link
                  key={`${hit.kind}-${hit.id}`}
                  href={hit.href}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs transition-colors hover:border-[#0F2942] hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-semibold text-[#64748B]">
                      {hit.kind}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[#0F766E]">
                      {Math.round(hit.score * 100)}%
                    </span>
                  </div>
                  <p className="mt-1 truncate font-bold text-[#0F172A]">{hit.title}</p>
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
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
              Annual Budget
            </span>
            <span className="rounded-lg bg-slate-100 p-1.5 text-[#0F2942]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono tabular-nums mt-3 text-xl font-bold tracking-tight text-[#0F172A]">
            {formatPHP(kpis.totalBudget)}
          </p>
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] text-[#475569]">
              <span>Spent: {formatPHP(kpis.totalSpent)}</span>
              <span className="font-mono tabular-nums font-semibold">{spentPct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#0F2942] transition-all"
                style={{ width: `${spentPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Active Radar Alerts */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
              Active Radar Alerts
            </span>
            <span
              className={`rounded-lg p-1.5 ${
                kpis.criticalAlerts > 0
                  ? "bg-[#FEF2F2] text-[#B91C1C]"
                  : "bg-[#FFFBEB] text-[#B45309]"
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono tabular-nums mt-3 text-2xl font-bold text-[#0F172A]">
            {kpis.totalAlerts}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
              {kpis.criticalAlerts} Critical
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
              {kpis.highAlerts} High
            </span>
          </div>
        </div>

        {/* Ledger Chain Integrity */}
        <Link
          href="/ledger"
          className="group rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
              Ledger Chain Integrity
            </span>
            <span
              className={`rounded-lg p-1.5 ${
                kpis.chainIntegrity
                  ? "bg-[#ECFDF5] text-[#0F766E]"
                  : "bg-[#FEF2F2] text-[#B91C1C]"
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
              kpis.chainIntegrity ? "text-[#0F766E]" : "text-[#B91C1C]"
            }`}
          >
            {kpis.chainIntegrity ? "CHAIN VERIFIED" : "TAMPER DETECTED"}
          </p>
          <div className="mt-2.5 flex items-center justify-between text-xs text-[#475569]">
            <span className="font-mono tabular-nums font-medium">
              Verified {kpis.verifiedDocs}/{kpis.totalDocs}
            </span>
            <span className="font-mono text-[11px] text-[#64748B] group-hover:text-[#0F2942]">
              {truncateHash(data.latestLedgerHash, 6, 4)}
            </span>
          </div>
        </Link>

        {/* BFDP Q3 Disclosure */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
              BFDP Q3 Disclosure
            </span>
            <span className="rounded-lg bg-[#ECFDF5] p-1.5 text-[#0F766E]">
              <ClipboardCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono tabular-nums mt-3 text-2xl font-bold text-[#0F172A]">
            {kpis.bfdpPostedCount}/{kpis.bfdpTotalCount} Posted
          </p>
          <p className="mt-2 text-xs text-[#475569]">
            {kpis.pendingVouchersCount} pending voucher
            {kpis.pendingVouchersCount === 1 ? "" : "s"} ({formatPHP(kpis.pendingVouchersAmount)})
          </p>
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Live Early-Warning Radar */}
        <section className="xl:col-span-8">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
            <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Live Early-Warning Radar
                </h2>
                <p className="text-xs text-[#64748B]">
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
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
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
            <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC]/60 px-5 py-3">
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
                        ? "border-[#0F2942] bg-[#0F2942] text-white"
                        : "border-[#E2E8F0] bg-white text-[#475569] hover:border-slate-300 hover:text-[#0F172A]"
                    }`}
                  >
                    <span>{sev}</span>
                    <span
                      className={`font-mono tabular-nums rounded-full px-1.5 py-0.2 text-[10px] ${
                        active ? "bg-white/20 text-white" : "bg-slate-100 text-[#475569]"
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
                      className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50"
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
                      className={`rounded-xl border border-[#E2E8F0] border-l-4 ${getAlertBorderClass(
                        alert.severity
                      )} bg-white p-4 transition-shadow hover:shadow-xs`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <SeverityBadge severity={alert.severity} />
                          <span className="font-mono rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                            {alert.code}
                          </span>
                          {alert.statutoryRef && (
                            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-[#0F2942]">
                              {alert.statutoryRef}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-[#64748B]">
                          {alert.office}
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-sm font-bold text-[#0F172A]">
                        {alert.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                        {alert.description}
                      </p>

                      <div className="mt-3 flex flex-col justify-between gap-3 rounded-lg bg-[#F8FAFC] px-3 py-2.5 sm:flex-row sm:items-center">
                        <p className="text-xs text-[#0F172A]">
                          <span className="font-semibold text-[#0F766E]">
                            Advisory action:
                          </span>{" "}
                          {alert.recommendation}
                        </p>
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <Link
                            href={`/assistant?tab=draft&alert=${encodeURIComponent(alert.id)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-[#ECFDF5] px-2.5 py-1.5 text-[11px] font-semibold text-[#0F766E] transition-colors hover:bg-emerald-100"
                          >
                            <FileText className="h-3 w-3" />
                            Draft Docs Memo
                          </Link>
                          <Link
                            href={targetHref}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2942] transition-colors hover:border-[#0F2942] hover:bg-[#0F2942] hover:text-white"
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
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Statutory Fund Health
              </h2>
              <Link
                href="/vouchers"
                className="text-xs font-semibold text-[#0F766E] hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="mt-4 space-y-4">
              {data.statutoryGauges.map((gauge) => {
                const barColor =
                  gauge.status === "PASS"
                    ? "bg-[#0F766E]"
                    : gauge.status === "WARN"
                    ? "bg-[#B45309]"
                    : "bg-[#B91C1C]";
                const pctWidth = Math.max(2, Math.min(100, gauge.actualPct));
                return (
                  <div key={gauge.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#0F172A]">
                        {gauge.label}
                      </span>
                      <GaugeStatusPill status={gauge.status} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>Rule: {gauge.targetRule}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#0F172A]">
                        {gauge.actualPct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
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
          <div className="rounded-2xl border border-amber-200 bg-[#FFFBEB] p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#B45309]">
                <Clock className="h-4 w-4 shrink-0" />
                <h2 className="font-display text-sm font-bold text-[#78350F]">
                  BDRRMF Reversion Watch
                </h2>
              </div>
              <span className="font-mono tabular-nums rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
                {data.bdrrmfSummary.utilizationPct.toFixed(1)}% used
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-amber-200/80 bg-white p-3">
                <p className="text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
                  STF Balance
                </p>
                <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[#0F172A]">
                  {formatPHP(data.bdrrmfSummary.stfBalance)}
                </p>
              </div>
              <div className="rounded-xl border border-red-200 bg-[#FEF2F2] p-3">
                <p className="text-[10px] font-semibold tracking-wide text-[#B91C1C] uppercase">
                  Expiring ({data.bdrrmfSummary.year5Label})
                </p>
                <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[#B91C1C]">
                  {formatPHP(data.bdrrmfSummary.year5ExpiringAmount)}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <p className="text-[11px] font-semibold text-[#78350F]">
                Pending Deliverables ({data.bdrrmfSummary.pendingDeliverables.length})
              </p>
              <ul className="mt-1.5 space-y-1.5">
                {data.bdrrmfSummary.pendingDeliverables.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] text-[#0F172A]"
                  >
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B45309]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Treasurer Turnover Continuity Timeline */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Treasurer Turnover Continuity
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Custody handoffs tracked without resetting institutional memory.
            </p>
            <ol className="relative mt-4 space-y-4 border-l-2 border-[#E2E8F0] pl-5">
              {data.turnoverTimeline.map((event) => (
                <li key={event.id} className="relative">
                  <span
                    className={`absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white ${
                      event.highlight ? "bg-[#0F766E] ring-2 ring-emerald-200" : "bg-[#0F2942]"
                    }`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-semibold text-[#64748B]">
                      {event.date}
                    </span>
                    <span className="font-mono rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-medium text-[#475569]">
                      {event.docCode}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#0F172A]">
                    {event.role}
                  </p>
                  <p className="text-xs font-medium text-[#0F766E]">
                    {event.milestone}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#475569]">
                    {event.note}
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-3 py-2 text-[11px] font-medium text-[#0F766E]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>All turnover records anchored to the SHA-256 ledger.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
