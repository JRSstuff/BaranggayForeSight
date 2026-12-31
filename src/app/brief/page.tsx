"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Compass,
  Download,
  Printer,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useOffline } from "@/components/OfflineContext";
import {
  CacheBadge,
  EmptyState,
  ErrorBanner,
  GaugeStatusPill,
  InlineLoadingCard,
  LoadingPanel,
  VoucherStatusPill,
  formatDateTime,
} from "@/components/StatusPrimitives";
import type {
  ApiResponse,
  BriefLanguage,
  DashboardResponse,
  ExecutiveBrief,
  ExecutiveBriefAction,
  Voucher,
} from "@/lib/types";
import { formatPHP } from "@/lib/types";

const BRIEF_LANGS: { code: BriefLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ceb", label: "Bisaya" },
  { code: "tl", label: "Tagalog" },
];

interface VouchersSlice {
  vouchers: Voucher[];
}

function PriorityBadge({ priority }: { priority: ExecutiveBriefAction["priority"] }) {
  const styles: Record<ExecutiveBriefAction["priority"], string> = {
    URGENT: "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-error)]",
    SOON: "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]",
    ROUTINE:
      "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]",
  };
  const labels: Record<ExecutiveBriefAction["priority"], string> = {
    URGENT: "Urgent",
    SOON: "Soon",
    ROUTINE: "Regular",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${styles[priority]}`}
    >
      {labels[priority]}
    </span>
  );
}

export default function BriefPage() {
  const {
    offlineMode,
    activeRole,
    briefLanguage,
    setBriefLanguage,
    refreshEpoch,
    notify,
  } = useOffline();
  const [brief, setBrief] = useState<ExecutiveBrief | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef<number>(0);
  const sheetRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const SAFE_A4_PRINT_HEIGHT_PX = 1020;

    const fitSheetToA4 = () => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      sheet.style.setProperty("--print-scale", "1");
      sheet.style.minHeight = "0px";
      const naturalHeight = sheet.scrollHeight;
      sheet.style.removeProperty("min-height");
      if (naturalHeight > SAFE_A4_PRINT_HEIGHT_PX) {
        const computed = Math.max(
          0.72,
          Math.floor((SAFE_A4_PRINT_HEIGHT_PX / naturalHeight) * 100) / 100
        );
        sheet.style.setProperty("--print-scale", String(computed));
      }
    };

    const resetSheetScale = () => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      sheet.style.removeProperty("--print-scale");
      sheet.style.removeProperty("min-height");
    };

    window.addEventListener("beforeprint", fitSheetToA4);
    window.addEventListener("afterprint", resetSheetScale);
    return () => {
      window.removeEventListener("beforeprint", fitSheetToA4);
      window.removeEventListener("afterprint", resetSheetScale);
      resetSheetScale();
    };
  }, []);

  const generateBrief = useCallback(
    async (showToast = false) => {
      const requestId = ++requestIdRef.current;
      setLoading(true);
      setError(null);
      try {
        const [briefRes, dashRes, vouchRes] = await Promise.all([
          fetch("/api/brief", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              offlineMode,
              language: briefLanguage,
              role: activeRole,
            }),
          }),
          fetch("/api/dashboard", { cache: "no-store" }),
          fetch("/api/vouchers", { cache: "no-store" }),
        ]);

        const briefJson = (await briefRes.json()) as ApiResponse<ExecutiveBrief>;
        if (!briefRes.ok || !briefJson.success || !briefJson.data) {
          throw new Error(briefJson.error ?? "Could not prepare brief.");
        }
        if (requestId !== requestIdRef.current) return;
        setBrief(briefJson.data);

        if (dashRes.ok) {
          const dashJson = (await dashRes.json()) as ApiResponse<DashboardResponse>;
          if (dashJson.success && dashJson.data) {
            setDashboard(dashJson.data);
          }
        }

        if (vouchRes.ok) {
          const vouchJson = (await vouchRes.json()) as ApiResponse<VouchersSlice>;
          if (vouchJson.success && vouchJson.data) {
            setVouchers(vouchJson.data.vouchers);
          }
        }

        if (showToast) {
          notify("Brief updated.", "success");
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : "Could not prepare brief.");
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [offlineMode, briefLanguage, activeRole, notify]
  );

  useEffect(() => {
    void generateBrief(false);
  }, [generateBrief, refreshEpoch]);

  const spentPct = useMemo(() => {
    if (!dashboard || dashboard.kpis.totalBudget <= 0) return 0;
    return Math.min(
      100,
      Math.round((dashboard.kpis.totalSpent / dashboard.kpis.totalBudget) * 100)
    );
  }, [dashboard]);

  const handleCopy = async () => {
    if (!brief) return;
    const html = `
      <div style="font-family:Roboto,Arial,sans-serif;color:#171D1B;line-height:1.5;">
        <h2 style="margin:0;color:#0D5C54;">${brief.barangayName}, Council Meeting Brief (${brief.fiscalYear})</h2>
        <p style="font-size:12px;color:#3F4946;margin-top:4px;">Prepared for ${activeRole}, ${formatDateTime(brief.generatedAt)}</p>
        <hr />
        <h3>1. What is happening?</h3>
        <ul>${brief.whatIsHappening.map((i) => `<li>${i}</li>`).join("")}</ul>
        <h3>2. What might happen next?</h3>
        <ul>${brief.whatMightHappenNext.map((i) => `<li>${i}</li>`).join("")}</ul>
        <h3>3. What should we do now?</h3>
        <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:12px;">
          <thead><tr style="background:#F1F5F9;"><th>Office</th><th>Priority</th><th>Action</th></tr></thead>
          <tbody>${brief.whatShouldWeDoNow
            .map(
              (r) =>
                `<tr><td><b>${r.office}</b></td><td>${r.priority}</td><td>${r.action}</td></tr>`
            )
            .join("")}</tbody>
        </table>
      </div>
    `;
    const text = [
      `${brief.barangayName}, Council Meeting Brief (${brief.fiscalYear})`,
      `Prepared for ${activeRole}, ${formatDateTime(brief.generatedAt)}`,
      "",
      "1. What is happening?",
      ...brief.whatIsHappening.map((i) => `- ${i}`),
      "",
      "2. What might happen next?",
      ...brief.whatMightHappenNext.map((i) => `- ${i}`),
      "",
      "3. What should we do now?",
      ...brief.whatShouldWeDoNow.map((r) => `- [${r.priority}] ${r.office}: ${r.action}`),
    ].join("\n");

    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([text], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(text);
      }
      notify("Copied. Paste into Google Docs or Word.", "success");
    } catch {
      notify("Could not copy. Use Save PDF instead.", "warning");
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const params = new URLSearchParams({
        offline: offlineMode ? "true" : "false",
        lang: briefLanguage,
        role: activeRole,
      });
      const res = await fetch(`/api/brief/pdf?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Could not save PDF.");
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `BarangayForesight-Brief-${brief?.fiscalYear ?? 2026}-${briefLanguage}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
      notify("PDF saved.", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save PDF.", "error");
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading && !brief) {
    return <LoadingPanel label="Preparing meeting brief..." />;
  }

  if (error && !brief) {
    return <ErrorBanner message={error} onRetry={() => void generateBrief(true)} />;
  }

  if (!brief) {
    return (
      <EmptyState
        title="No brief ready"
        description="Select Refresh to prepare the one-page summary."
        action={
          <button
            type="button"
            onClick={() => void generateBrief(true)}
            className="rounded-full bg-[var(--md-sys-color-primary)] px-4 py-2 text-xs font-medium text-white"
          >
            Refresh
          </button>
        }
      />
    );
  }

  const chainHealthy =
    brief.kpiSummary.verifiedDocs === brief.kpiSummary.totalDocs;
  const visibleVouchers = vouchers.slice(0, 5);

  return (
    <div className="print-page-wrapper space-y-5">
      {/* Header + 1-row action bar */}
      <div className="no-print space-y-3 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-[var(--md-sys-color-on-surface)]">
              Meeting brief
            </h1>
            <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
              One-page A4 summary ready for printing or sharing.
            </p>
          </div>
          <div
            className="inline-flex shrink-0 items-center self-start rounded-full bg-[var(--md-sys-color-surface-container-high)] p-0.5 sm:self-auto"
            role="group"
            aria-label="Language"
          >
            {BRIEF_LANGS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setBriefLanguage(opt.code)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  briefLanguage === opt.code
                    ? "bg-[var(--md-sys-color-primary)] text-white"
                    : "text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--md-sys-color-outline-variant)]/50 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
            <span>Updated {formatDateTime(brief.generatedAt)}</span>
            <CacheBadge status={brief.cacheStatus} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void generateBrief(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-low)]"
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              Copy
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-low)] hover:text-[var(--md-sys-color-on-surface)]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>

            <button
              type="button"
              disabled={downloadingPdf}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium whitespace-nowrap text-white hover:opacity-90 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              {downloadingPdf ? "Saving..." : "Save PDF"}
            </button>
          </div>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void generateBrief(true)} />}
      {loading && <InlineLoadingCard message="Updating meeting brief..." />}

      {/* Full A4 Council Sheet */}
      {!loading && (
        <article
          ref={sheetRef}
          className="print-sheet mx-auto flex max-w-[820px] flex-col justify-between overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 border-t-4 border-t-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-surface-container-lowest)] p-6 sm:p-8"
        >
          <div className="print-body-stack space-y-5">
            {/* Letterhead */}
            <header className="border-b border-[var(--md-sys-color-outline-variant)] pb-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--md-sys-color-primary)] text-white">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold tracking-wide text-[var(--md-sys-color-primary)]">
                      City of Cagayan de Oro
                    </p>
                    <h2 className="text-lg font-bold leading-tight tracking-tight text-[var(--md-sys-color-on-surface)]">
                      {brief.barangayName}, Council Meeting Brief
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      {brief.fiscalYear}. {dashboard?.ordinanceRef ? `${dashboard.ordinanceRef}. ` : ""}Prepared for {activeRole}.
                    </p>
                  </div>
                </div>

                <div className="text-right text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                  <p className="font-semibold text-[var(--md-sys-color-on-surface)]">
                    Session copy
                  </p>
                  <p className="mt-0.5">{formatDateTime(brief.generatedAt)}</p>
                </div>
              </div>
            </header>

            {/* 4 Key Figures */}
            <section className="print-kpis grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] p-3">
                <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                  Annual budget
                </p>
                <p className="font-mono tabular-nums mt-0.5 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  {formatPHP(brief.kpiSummary.totalBudget)}
                </p>
                <p className="mt-0.5 text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                  {dashboard
                    ? `Spent ${formatPHP(dashboard.kpis.totalSpent)} (${spentPct}%)`
                    : "Approved appropriation"}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] p-3">
                <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                  Items to review
                </p>
                <p
                  className={`font-mono tabular-nums mt-0.5 text-sm font-bold ${
                    brief.kpiSummary.criticalAlerts > 0
                      ? "text-[var(--md-sys-color-error)]"
                      : "text-[var(--md-sys-color-primary)]"
                  }`}
                >
                  {dashboard?.kpis.totalAlerts ?? brief.kpiSummary.criticalAlerts} flagged
                </p>
                <p className="mt-0.5 text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                  {brief.kpiSummary.criticalAlerts} urgent, {dashboard?.kpis.highAlerts ?? 0} high
                </p>
              </div>
              <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] p-3">
                <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                  Pending vouchers
                </p>
                <p className="font-mono tabular-nums mt-0.5 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  {dashboard?.kpis.pendingVouchersCount ?? vouchers.length} items
                </p>
                <p className="mt-0.5 font-mono tabular-nums text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                  {formatPHP(dashboard?.kpis.pendingVouchersAmount ?? 0)}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] p-3">
                <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                  Saved records
                </p>
                <p
                  className={`font-mono tabular-nums mt-0.5 inline-flex items-center gap-1 text-sm font-bold ${
                    chainHealthy
                      ? "text-[var(--md-sys-color-primary)]"
                      : "text-[var(--md-sys-color-error)]"
                  }`}
                >
                  {chainHealthy ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  )}
                  {brief.kpiSummary.verifiedDocs}/{brief.kpiSummary.totalDocs}{" "}
                  {chainHealthy ? "intact" : "check"}
                </p>
                <p className="mt-0.5 text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                  Disclosure {dashboard?.kpis.bfdpPostedCount ?? 0}/
                  {dashboard?.kpis.bfdpTotalCount ?? 0}
                </p>
              </div>
            </section>

            {/* The 3 Core Questions */}
            <div className="print-sections space-y-4">
              <section>
                <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-[11px] font-bold text-white">
                    1
                  </span>
                  <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                    What is happening?
                  </h3>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {brief.whatIsHappening.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs leading-relaxed text-[var(--md-sys-color-on-surface)]"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--md-sys-color-primary)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-tertiary)] text-[11px] font-bold text-white">
                    2
                  </span>
                  <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                    What might happen next?
                  </h3>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {brief.whatMightHappenNext.map((item, idx) => (
                    <li
                      key={idx}
                      className="print-callout-item flex items-start gap-2 rounded-lg bg-[var(--md-sys-color-tertiary-container)]/45 px-3 py-1.5 text-xs leading-snug text-[var(--md-sys-color-on-surface)]"
                    >
                      <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--md-sys-color-tertiary)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-[11px] font-bold text-white">
                    3
                  </span>
                  <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                    What should we do now?
                  </h3>
                </div>

                <div className="mt-2 overflow-hidden rounded-xl border border-[var(--md-sys-color-outline-variant)]/60">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                        <th className="px-3 py-2">Office</th>
                        <th className="px-3 py-2">Priority</th>
                        <th className="px-3 py-2">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--md-sys-color-outline-variant)]/50">
                      {brief.whatShouldWeDoNow.map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-1.5 font-semibold whitespace-nowrap text-[var(--md-sys-color-primary)]">
                            {row.office}
                          </td>
                          <td className="px-3 py-1.5 whitespace-nowrap">
                            <PriorityBadge priority={row.priority} />
                          </td>
                          <td className="px-3 py-1.5 leading-snug text-[var(--md-sys-color-on-surface)]">
                            {row.action}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            {/* Section 4: Fund limits & Disaster fund watch */}
            {dashboard && (
              <section className="print-two-col grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-3.5">
                  <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/50 pb-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-secondary)] text-[10px] font-bold text-white">
                      4
                    </span>
                    <h3 className="text-xs font-bold text-[var(--md-sys-color-on-surface)]">
                      Fund limits
                    </h3>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {dashboard.statutoryGauges.map((gauge) => {
                      const barColor =
                        gauge.status === "PASS"
                          ? "bg-[var(--md-sys-color-primary)]"
                          : gauge.status === "WARN"
                          ? "bg-[var(--md-sys-color-tertiary)]"
                          : "bg-[var(--md-sys-color-error)]";
                      const pctWidth = Math.max(3, Math.min(100, gauge.actualPct));
                      return (
                        <div key={gauge.id} className="space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="truncate font-medium text-[var(--md-sys-color-on-surface)]">
                              {gauge.label}
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="font-mono tabular-nums font-semibold text-[var(--md-sys-color-on-surface)]">
                                {gauge.actualPct.toFixed(1)}%
                              </span>
                              <GaugeStatusPill status={gauge.status} />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                            <span>{gauge.targetRule}</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-container-high)]">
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

                <div className="rounded-xl border border-[var(--md-sys-color-tertiary)]/35 bg-[var(--md-sys-color-tertiary-container)]/40 p-3.5">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--md-sys-color-tertiary)]/25 pb-1.5">
                    <h3 className="text-xs font-bold text-[var(--md-sys-color-on-tertiary-container)]">
                      Disaster fund watch
                    </h3>
                    <span className="font-mono tabular-nums rounded-full bg-[var(--md-sys-color-surface-container-lowest)] px-2 py-0.5 text-[10px] font-semibold text-[var(--md-sys-color-tertiary)]">
                      {dashboard.bdrrmfSummary.utilizationPct.toFixed(1)}% used
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-[var(--md-sys-color-surface-container-lowest)] p-2">
                      <p className="text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                        Remaining
                      </p>
                      <p className="font-mono tabular-nums mt-0.5 text-xs font-bold text-[var(--md-sys-color-on-surface)]">
                        {formatPHP(dashboard.bdrrmfSummary.stfBalance)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[var(--md-sys-color-error-container)] p-2">
                      <p className="text-[10px] text-[var(--md-sys-color-error)]">
                        Expiring ({dashboard.bdrrmfSummary.year5Label})
                      </p>
                      <p className="font-mono tabular-nums mt-0.5 text-xs font-bold text-[var(--md-sys-color-error)]">
                        {formatPHP(dashboard.bdrrmfSummary.year5ExpiringAmount)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[10px] font-semibold text-[var(--md-sys-color-on-tertiary-container)]">
                    Pending items ({dashboard.bdrrmfSummary.pendingDeliverables.length})
                  </p>
                  <ul className="mt-1 space-y-1">
                    {dashboard.bdrrmfSummary.pendingDeliverables.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-1.5 text-[10.5px] leading-snug text-[var(--md-sys-color-on-surface)]"
                      >
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--md-sys-color-tertiary)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* Section 5: Pending vouchers for review */}
            {visibleVouchers.length > 0 && (
              <section className="print-vouchers">
                <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-secondary)] text-[10px] font-bold text-white">
                    5
                  </span>
                  <h3 className="text-xs font-bold text-[var(--md-sys-color-on-surface)]">
                    Pending vouchers for review
                  </h3>
                </div>
                <div className="mt-2 overflow-hidden rounded-xl border border-[var(--md-sys-color-outline-variant)]/60">
                  <table className="w-full text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                        <th className="px-2.5 py-1.5">Ref</th>
                        <th className="px-2.5 py-1.5">Item</th>
                        <th className="px-2.5 py-1.5 text-right">Amount</th>
                        <th className="px-2.5 py-1.5 text-right">Left</th>
                        <th className="px-2.5 py-1.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--md-sys-color-outline-variant)]/50">
                      {visibleVouchers.map((voucher) => {
                        const remaining = voucher.remainingAfter ?? 0;
                        return (
                          <tr key={voucher.id}>
                            <td className="px-2.5 py-1.5 font-mono text-[10.5px] font-semibold whitespace-nowrap text-[var(--md-sys-color-primary)]">
                              {voucher.refNo}
                            </td>
                            <td className="px-2.5 py-1.5 text-[var(--md-sys-color-on-surface)]">
                              {voucher.title}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-mono tabular-nums whitespace-nowrap text-[var(--md-sys-color-on-surface)]">
                              {formatPHP(voucher.amount)}
                            </td>
                            <td
                              className={`px-2.5 py-1.5 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                                remaining < 0
                                  ? "text-[var(--md-sys-color-error)]"
                                  : "text-[var(--md-sys-color-primary)]"
                              }`}
                            >
                              {formatPHP(remaining)}
                            </td>
                            <td className="px-2.5 py-1.5 whitespace-nowrap">
                              <VoucherStatusPill status={voucher.checkStatus} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>

          {/* Section 6: Council sign-off & advisory footer */}
          <footer className="mt-6 space-y-3 border-t border-[var(--md-sys-color-outline-variant)]/60 pt-4">
            <div className="print-signoff grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  Prepared by
                </p>
                <div className="mt-6 border-b border-[var(--md-sys-color-outline)]" />
                <p className="mt-1 text-[11px] font-semibold text-[var(--md-sys-color-on-surface)]">
                  Barangay Secretary
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  Verified by
                </p>
                <div className="mt-6 border-b border-[var(--md-sys-color-outline)]" />
                <p className="mt-1 text-[11px] font-semibold text-[var(--md-sys-color-on-surface)]">
                  Barangay Treasurer
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  Noted by
                </p>
                <div className="mt-6 border-b border-[var(--md-sys-color-outline)]" />
                <p className="mt-1 text-[11px] font-semibold text-[var(--md-sys-color-on-surface)]">
                  Punong Barangay
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--md-sys-color-outline-variant)]/40 pt-2 text-[10.5px] text-[var(--md-sys-color-on-surface-variant)]">
              <span>For guidance only. Does not block signing.</span>
              <span>
                BarangayForesight Meeting Brief, {formatDateTime(brief.generatedAt)}
              </span>
            </div>
          </footer>
        </article>
      )}
    </div>
  );
}
