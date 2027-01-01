"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  KubaiFileText,
  KubaiSearch,
  KubaiWallet,
} from "@/components/CivicIcons";
import { useOffline } from "@/components/OfflineContext";
import {
  EmptyState,
  ErrorBanner,
  GaugeStatusPill,
  InlineLoadingCard,
  LoadingPanel,
  SeverityBadge,
} from "@/components/StatusPrimitives";
import type {
  AlertSeverity,
  ApiResponse,
  DashboardResponse,
  RadarAlert,
  SemanticSearchResponse,
} from "@/lib/types";
import { formatPHP } from "@/lib/types";

const SEVERITY_FILTERS: { id: "ALL" | AlertSeverity; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "CRITICAL", label: "Urgent" },
  { id: "HIGH", label: "High" },
  { id: "MEDIUM", label: "Medium" },
  { id: "INFO", label: "Note" },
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
      return "border-l-[var(--md-sys-color-outline-variant)]";
  }
}

export default function RadarOverviewPage() {
  const { refreshEpoch, setGeminiConfigured, offlineMode, activeRole, notify } = useOffline();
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
    if (!q) {
      notify("Type a word to search your records.", "warning");
      return;
    }
    setQuickSearching(true);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, offlineMode }),
      });
      const json = (await res.json()) as ApiResponse<SemanticSearchResponse>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Search could not finish.");
      }
      setQuickResults(json.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not search right now.", "error");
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
        throw new Error(json.error ?? "Could not load summary.");
      }
      setData(json.data);
      setGeminiConfigured(json.data.geminiConfigured);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load summary.");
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
    return <LoadingPanel label="Loading barangay summary..." />;
  }

  if (error && !data) {
    return <ErrorBanner message={error} onRetry={() => void fetchDashboard()} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="No summary available"
        description="Try loading the page again to see your latest budget and record totals."
        action={
          <button
            type="button"
            onClick={() => void fetchDashboard()}
            className="rounded-full bg-[var(--md-sys-color-primary)] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
          >
            Reload
          </button>
        }
      />
    );
  }

  const { kpis } = data;

  return (
    <div className="space-y-5">
      {/* Compact Greeting + Search Bar */}
      <section className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
            Good day, {activeRole}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--md-sys-color-on-surface-variant)]">
            {data.barangayName}, {data.fiscalYear}. {offlineMode ? "Offline mode." : "Ready."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <form
            onSubmit={handleQuickSearch}
            className="flex w-full items-center gap-2 sm:w-auto sm:min-w-[300px] lg:min-w-[340px]"
          >
            <div className="relative flex-1">
              <KubaiSearch
                size={15}
                className="pointer-events-none absolute left-3.5 top-2.5 text-[var(--md-sys-color-on-surface-variant)]"
              />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search budgets, vouchers, or records"
                className="h-10 w-full rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] pl-9 pr-4 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={quickSearching}
              className="inline-flex h-10 shrink-0 items-center rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-4 text-xs font-medium text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-secondary-container)] disabled:opacity-60"
            >
              {quickSearching ? "..." : "Find"}
            </button>
          </form>

          <Link
            href="/vouchers"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-white transition-opacity hover:opacity-90"
          >
            <KubaiWallet size={15} />
            <span>Budget</span>
          </Link>

          <button
            type="button"
            onClick={() => void fetchDashboard()}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-low)] hover:text-[var(--md-sys-color-on-surface)]"
            title="Refresh"
            aria-label="Refresh"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </section>

      {quickSearching && <InlineLoadingCard message="Searching saved records..." />}

      {!quickSearching && quickResults && (
        <section className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4">
          <div className="mb-2.5 flex items-center justify-between text-xs text-[var(--md-sys-color-on-surface-variant)]">
            <span>
              Matches for{" "}
              <strong className="text-[var(--md-sys-color-on-surface)]">
                &quot;{quickResults.query}&quot;
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setQuickResults(null)}
              className="font-medium text-[var(--md-sys-color-primary)] hover:underline"
            >
              Clear
            </button>
          </div>
          {quickResults.hits.length === 0 ? (
            <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
              No matching records found. Try another word.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {quickResults.hits.slice(0, 3).map((hit) => (
                <Link
                  key={`${hit.kind}-${hit.id}`}
                  href={hit.href}
                  className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3 text-xs transition-colors hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-lowest)]"
                >
                  <p className="truncate font-semibold text-[var(--md-sys-color-on-surface)]">
                    {hit.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                    {hit.subtitle}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void fetchDashboard()} />}

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="min-w-0 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
              Annual budget
            </span>
            <span className="shrink-0 rounded-lg bg-[var(--md-sys-color-surface-container-high)] p-1.5 text-[var(--md-sys-color-primary)]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono tabular-nums mt-3 text-[15px] font-bold tracking-tight whitespace-nowrap text-[var(--md-sys-color-on-surface)] sm:text-xl">
            {formatPHP(kpis.totalBudget)}
          </p>
          <div className="mt-3">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
              <span className="truncate">Spent {formatPHP(kpis.totalSpent)}</span>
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

        <div className="min-w-0 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
              Needs attention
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
            <span className="inline-flex items-center rounded-full bg-[var(--md-sys-color-error-container)] px-2 py-0.5 text-[11px] font-medium text-[var(--md-sys-color-error)]">
              {kpis.criticalAlerts} urgent
            </span>
            <span className="inline-flex items-center rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2 py-0.5 text-[11px] font-medium text-[var(--md-sys-color-tertiary)]">
              {kpis.highAlerts} high
            </span>
          </div>
        </div>

        <Link
          href="/ledger"
          className="group min-w-0 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4 transition-colors hover:border-[var(--md-sys-color-primary)]/40 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
              Records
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
            {kpis.chainIntegrity ? "All intact" : "Change found"}
          </p>
          <p className="mt-2.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
            {kpis.verifiedDocs} of {kpis.totalDocs} files unchanged
          </p>
        </Link>

        <div className="min-w-0 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
              Full disclosure
            </span>
            <span className="rounded-lg bg-[var(--md-sys-color-primary-container)] p-1.5 text-[var(--md-sys-color-primary)]">
              <ClipboardCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="font-mono tabular-nums mt-3 text-2xl font-bold text-[var(--md-sys-color-on-surface)]">
            {kpis.bfdpPostedCount}/{kpis.bfdpTotalCount}
          </p>
          <p className="mt-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
            {kpis.pendingVouchersCount} pending voucher
            {kpis.pendingVouchersCount === 1 ? "" : "s"} ({formatPHP(kpis.pendingVouchersAmount)})
          </p>
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="xl:col-span-8">
          <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
            <div className="flex flex-col gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                  Items to review
                </h2>
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Flags found across your budgets, vouchers, and posted reports.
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
                  className="rounded-lg border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-3 py-1.5 text-xs font-medium leading-normal text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                >
                  <option value="ALL">All offices</option>
                  {offices.map((office) => (
                    <option key={office} value={office}>
                      {office}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)]/60 px-5 py-3">
              {SEVERITY_FILTERS.map((sev) => {
                const active = severityFilter === sev.id;
                const count =
                  sev.id === "ALL"
                    ? data.alerts.length
                    : data.alerts.filter((a) => a.severity === sev.id).length;
                return (
                  <button
                    key={sev.id}
                    type="button"
                    onClick={() => setSeverityFilter(sev.id)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                      active
                        ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary)] text-white"
                        : "border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                    }`}
                  >
                    <span>{sev.label}</span>
                    <span
                      className={`font-mono tabular-nums rounded-full px-1.5 text-[10px] ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 p-5">
              {filteredAlerts.length === 0 ? (
                <EmptyState
                  title="No matching items"
                  description="Clear the filters to see every flagged item."
                  action={
                    <button
                      type="button"
                      onClick={() => {
                        setSeverityFilter("ALL");
                        setOfficeFilter("ALL");
                      }}
                      className="rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-4 py-1.5 text-xs font-medium text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                    >
                      Clear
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
                      )} bg-[var(--md-sys-color-surface-container-lowest)] p-4`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <SeverityBadge severity={alert.severity} />
                          <span className="text-[11px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                            {alert.office}
                          </span>
                        </div>
                        {alert.statutoryRef && (
                          <span className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                            {alert.statutoryRef}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
                        {alert.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                        {alert.description}
                      </p>

                      <div className="mt-3 flex flex-col justify-between gap-3 rounded-xl bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2.5 sm:flex-row sm:items-center">
                        <p className="text-xs text-[var(--md-sys-color-on-surface)]">
                          <span className="font-semibold text-[var(--md-sys-color-primary)]">
                            Next step.
                          </span>{" "}
                          {alert.recommendation}
                        </p>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Link
                            href={`/assistant?tab=draft&alert=${encodeURIComponent(alert.id)}`}
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-3 text-xs font-medium text-[var(--md-sys-color-on-primary-container)] hover:opacity-90"
                          >
                            <KubaiFileText size={13} />
                            Memo
                          </Link>
                          <Link
                            href={targetHref}
                            className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-primary)] hover:text-white"
                          >
                            <span>Open</span>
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

        <aside className="space-y-6 xl:col-span-4">
          {/* Fund limits */}
          <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                Fund limits
              </h2>
              <Link
                href="/vouchers"
                className="text-xs font-medium text-[var(--md-sys-color-primary)] hover:underline"
              >
                Open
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
                      <span className="truncate text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                        {gauge.label}
                      </span>
                      <GaugeStatusPill status={gauge.status} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                      <span>{gauge.targetRule}</span>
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

          {/* Disaster fund */}
          <div className="rounded-2xl border border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[var(--md-sys-color-tertiary)]">
                <Clock className="h-4 w-4 shrink-0" />
                <h2 className="text-sm font-bold text-[var(--md-sys-color-on-tertiary-container)]">
                  Disaster fund
                </h2>
              </div>
              <span className="font-mono tabular-nums rounded-full bg-[var(--md-sys-color-surface-container-lowest)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-tertiary)]">
                {data.bdrrmfSummary.utilizationPct.toFixed(1)}% used
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[var(--md-sys-color-surface-container-lowest)] p-3">
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Remaining
                </p>
                <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  {formatPHP(data.bdrrmfSummary.stfBalance)}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--md-sys-color-error-container)] p-3">
                <p className="text-xs text-[var(--md-sys-color-error)]">
                  Expiring ({data.bdrrmfSummary.year5Label})
                </p>
                <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[var(--md-sys-color-error)]">
                  {formatPHP(data.bdrrmfSummary.year5ExpiringAmount)}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <p className="text-xs font-medium text-[var(--md-sys-color-on-tertiary-container)]">
                Pending items ({data.bdrrmfSummary.pendingDeliverables.length})
              </p>
              <ul className="mt-1.5 space-y-1.5">
                {data.bdrrmfSummary.pendingDeliverables.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-[var(--md-sys-color-surface-container-lowest)]/85 px-2.5 py-1.5 text-xs text-[var(--md-sys-color-on-surface)]"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--md-sys-color-tertiary)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Handover log */}
          <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
            <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
              Handover log
            </h2>
            <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
              Treasurer transitions kept in one timeline.
            </p>
            <ol className="relative mt-4 space-y-4 border-l-2 border-[var(--md-sys-color-outline-variant)]/60 pl-5">
              {data.turnoverTimeline.map((event) => (
                <li key={event.id} className="relative">
                  <span className="absolute -left-[27px] top-1 flex h-3.5 w-3.5 rounded-full border-2 border-white bg-[var(--md-sys-color-primary)]" />
                  <span className="font-mono text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                    {event.date}
                  </span>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                    {event.role}
                  </p>
                  <p className="text-xs font-medium text-[var(--md-sys-color-primary)]">
                    {event.milestone}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                    {event.note}
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--md-sys-color-primary-container)] px-3 py-2 text-xs font-medium text-[var(--md-sys-color-on-primary-container)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>All handover files are saved.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
