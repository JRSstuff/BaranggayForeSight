"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Compass,
  Download,
  LockKeyhole,
  Printer,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useOffline } from "@/components/OfflineContext";
import {
  AiModeBadge,
  CacheBadge,
  EmptyState,
  ErrorBanner,
  LoadingPanel,
  formatDateTime,
} from "@/components/StatusPrimitives";
import type {
  ApiResponse,
  BriefLanguage,
  ExecutiveBrief,
  ExecutiveBriefAction,
} from "@/lib/types";
import { formatPHP } from "@/lib/types";

const BRIEF_LANGS: { code: BriefLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ceb", label: "Bisaya (CDO)" },
  { code: "tl", label: "Tagalog" },
];

function PriorityBadge({ priority }: { priority: ExecutiveBriefAction["priority"] }) {
  const styles: Record<ExecutiveBriefAction["priority"], string> = {
    URGENT: "border-[var(--md-sys-color-error)]/25 bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-error)]",
    SOON: "border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]",
    ROUTINE: "border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wide  ${styles[priority]}`}
    >
      {priority}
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
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef<number>(0);

  const generateBrief = useCallback(
    async (showToast = false) => {
      const requestId = ++requestIdRef.current;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            offlineMode,
            language: briefLanguage,
            role: activeRole,
          }),
        });
        const json = (await res.json()) as ApiResponse<ExecutiveBrief>;
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.error ?? "Failed to generate executive brief.");
        }
        if (requestId !== requestIdRef.current) return;
        setBrief(json.data);
        if (showToast) {
          notify(
            `Session brief regenerated via ${
              json.data.modelUsed ??
              (json.data.aiMode === "GEMINI_FLASH"
                ? "Gemini 3.5 Flash-Lite"
                : "Offline Deterministic Engine")
            }.`,
            "success"
          );
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : "Could not generate brief.");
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

  const handleCopyForGoogleDocs = async () => {
    if (!brief) return;
    const html = `
      <div style="font-family:Roboto,Arial,sans-serif;color:#171D1B;line-height:1.5;">
        <h2 style="margin:0;color:#0D5C54;">${brief.barangayName}, Session Financial Brief (CY ${brief.fiscalYear})</h2>
        <p style="font-size:12px;color:#3F4946;margin-top:4px;">Prepared for ${activeRole} · Generated ${formatDateTime(brief.generatedAt)} · Advisory Only</p>
        <hr />
        <h3>1. What is happening?</h3>
        <ul>${brief.whatIsHappening.map((i) => `<li>${i}</li>`).join("")}</ul>
        <h3>2. What might happen next?</h3>
        <ul>${brief.whatMightHappenNext.map((i) => `<li>${i}</li>`).join("")}</ul>
        <h3>3. What should we do now?</h3>
        <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:12px;">
          <thead><tr style="background:#F1F5F9;"><th>Office</th><th>Priority</th><th>Recommended Action</th></tr></thead>
          <tbody>${brief.whatShouldWeDoNow
            .map(
              (r) =>
                `<tr><td><b>${r.office}</b></td><td>${r.priority}</td><td>${r.action}</td></tr>`
            )
            .join("")}</tbody>
        </table>
        <p style="font-size:11px;color:#3F4946;margin-top:16px;">SHA-256 Ledger Snapshot: ${brief.ledgerHashSnapshot}</p>
      </div>
    `;
    const text = [
      `${brief.barangayName}, Session Financial Brief (CY ${brief.fiscalYear})`,
      `Prepared for ${activeRole} | ${formatDateTime(brief.generatedAt)}`,
      "",
      "1. What is happening?",
      ...brief.whatIsHappening.map((i) => `- ${i}`),
      "",
      "2. What might happen next?",
      ...brief.whatMightHappenNext.map((i) => `- ${i}`),
      "",
      "3. What should we do now?",
      ...brief.whatShouldWeDoNow.map((r) => `- [${r.priority}] ${r.office}: ${r.action}`),
      "",
      `Ledger Snapshot: ${brief.ledgerHashSnapshot}`,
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
      notify("Brief copied, paste straight into Google Docs (Ctrl+V).", "success");
    } catch {
      notify("Clipboard access denied. Use Download 1-Page PDF instead.", "warning");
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
      const url = `/api/brief/pdf?${params.toString()}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error("PDF generation failed.");
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `BarangayForesight-Session-Brief-CY${brief?.fiscalYear ?? 2026}-${briefLanguage}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
      notify("Downloaded 1-page executive PDF brief.", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not download PDF.", "error");
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading && !brief) {
    return <LoadingPanel label="Synthesizing 1-page council session brief from verified ledger…" />;
  }

  if (error && !brief) {
    return <ErrorBanner message={error} onRetry={() => void generateBrief(true)} />;
  }

  if (!brief) {
    return (
      <EmptyState
        title="No executive brief generated"
        description="Click regenerate to build a 1-page council briefing."
        action={
          <button
            type="button"
            onClick={() => void generateBrief(true)}
            className="rounded-xl bg-[var(--md-sys-color-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Generate Brief
          </button>
        }
      />
    );
  }

  const chainHealthy =
    brief.kpiSummary.verifiedDocs === brief.kpiSummary.totalDocs;

  return (
    <div className="space-y-5">
      {/* Action Toolbar (hidden in print) */}
      <div className="no-print space-y-3 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-lg font-bold text-[var(--md-sys-color-on-surface)]">
              One-page session brief
            </h1>
            <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
              A4 council summary built from the verified SHA-256 ledger snapshot.
            </p>
          </div>
          <div
            className="inline-flex shrink-0 items-center self-start rounded-full bg-[var(--md-sys-color-surface-container-high)] p-0.5 sm:self-auto"
            role="group"
            aria-label="Brief language"
          >
            {BRIEF_LANGS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setBriefLanguage(opt.code)}
                className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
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
          <div className="flex flex-wrap items-center gap-2">
            <AiModeBadge mode={brief.aiMode} modelLabel={brief.modelUsed} />
            <CacheBadge status={brief.cacheStatus} latencyMs={brief.latencyMs} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void generateBrief(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Loading" : "Regenerate"}
            </button>

            <button
              type="button"
              onClick={() => void handleCopyForGoogleDocs()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-3.5 text-xs font-medium whitespace-nowrap text-white hover:opacity-90"
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              Copy for Google Docs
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
              {downloadingPdf ? "Preparing" : "Download PDF"}
            </button>
          </div>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void generateBrief(true)} />}

      {/* A4 Proportioned Executive Memo Card */}
      <article className="print-sheet mx-auto max-w-[820px] rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-10">
        {/* Letterhead */}
        <header className="border-b-2 border-[var(--md-sys-color-primary)] pb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--md-sys-color-primary)] text-emerald-300">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--md-sys-color-primary)]">
                  Republic of the Philippines · City of Cagayan de Oro
                </p>
                <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-[var(--md-sys-color-on-surface)]">
                  {brief.barangayName}, Session Financial Brief
                </h2>
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Prepared by BarangayForesight Civic Radar · CY {brief.fiscalYear} · Advisory Only
                </p>
              </div>
            </div>

            <div className="text-left text-[11px] text-[var(--md-sys-color-on-surface-variant)] sm:text-right">
              <p className="font-semibold text-[var(--md-sys-color-on-surface)]">
                Generated: {formatDateTime(brief.generatedAt)}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                Engine:{" "}
                {brief.modelUsed ??
                  (brief.aiMode === "GEMINI_FLASH"
                    ? "Gemini 3.5 Flash-Lite"
                    : "Offline Deterministic")}
              </p>
            </div>
          </div>
        </header>

        {/* 4 Compact KPI Blocks */}
        <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3">
            <p className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
              Total Budget
            </p>
            <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
              {formatPHP(brief.kpiSummary.totalBudget)}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3">
            <p className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
              Critical Alerts
            </p>
            <p
              className={`font-mono tabular-nums mt-1 text-sm font-bold ${
                brief.kpiSummary.criticalAlerts > 0 ? "text-[var(--md-sys-color-error)]" : "text-[var(--md-sys-color-primary)]"
              }`}
            >
              {brief.kpiSummary.criticalAlerts}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3">
            <p className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
              Ledger Verified
            </p>
            <p
              className={`font-mono tabular-nums mt-1 text-sm font-bold ${
                chainHealthy ? "text-[var(--md-sys-color-primary)]" : "text-[var(--md-sys-color-error)]"
              }`}
            >
              {brief.kpiSummary.verifiedDocs}/{brief.kpiSummary.totalDocs} Docs
            </p>
          </div>
          <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3">
            <p className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
              Chain Status
            </p>
            <p
              className={`mt-1 inline-flex items-center gap-1 text-xs font-bold ${
                chainHealthy ? "text-[var(--md-sys-color-primary)]" : "text-[var(--md-sys-color-error)]"
              }`}
            >
              {chainHealthy ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Intact
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Alert
                </>
              )}
            </p>
          </div>
        </section>

        {/* Core 3 Questions */}
        <div className="mt-6 space-y-6">
          {/* 1. What is happening? */}
          <section>
            <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-[10px] font-bold text-white">
                1
              </span>
              <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                What is happening?
              </h3>
            </div>
            <ul className="mt-3 space-y-2">
              {brief.whatIsHappening.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[var(--md-sys-color-on-surface)]"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--md-sys-color-primary)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 2. What might happen next? */}
          <section>
            <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-tertiary)] text-[10px] font-bold text-white">
                2
              </span>
              <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                What might happen next?
              </h3>
            </div>
            <ul className="mt-3 space-y-2">
              {brief.whatMightHappenNext.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg border border-[var(--md-sys-color-tertiary)]/25 bg-[var(--md-sys-color-tertiary-container)]/45 px-3 py-2 text-[13px] leading-relaxed text-[var(--md-sys-color-on-surface)]"
                >
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[var(--md-sys-color-tertiary)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 3. What should we do now? */}
          <section>
            <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-[10px] font-bold text-white">
                3
              </span>
              <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                What should we do now?
              </h3>
            </div>

            <div className="mt-3 overflow-hidden rounded-xl border border-[var(--md-sys-color-outline-variant)]/60">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                    <th className="px-3.5 py-2.5">Office</th>
                    <th className="px-3.5 py-2.5">Priority</th>
                    <th className="px-3.5 py-2.5">Recommended Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--md-sys-color-outline-variant)]/50">
                  {brief.whatShouldWeDoNow.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-3.5 py-2.5 font-semibold whitespace-nowrap text-[var(--md-sys-color-primary)]">
                        {row.office}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <PriorityBadge priority={row.priority} />
                      </td>
                      <td className="px-3.5 py-2.5 leading-relaxed text-[var(--md-sys-color-on-surface)]">
                        {row.action}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Verified Ledger Snapshot Footer */}
        <footer className="mt-8 border-t border-[var(--md-sys-color-outline-variant)]/60 pt-4">
          <div className="flex flex-col justify-between gap-2 text-[10px] text-[var(--md-sys-color-on-surface-variant)] sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5">
              <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-[var(--md-sys-color-primary)]" />
              <span className="font-semibold text-[var(--md-sys-color-on-surface)]">Ledger Snapshot:</span>
              <span className="font-mono break-all text-[var(--md-sys-color-on-surface-variant)]">
                {brief.ledgerHashSnapshot}
              </span>
            </div>
            <span className="shrink-0 font-medium text-[var(--md-sys-color-primary)]">
              Advisory Only · Never blocks desk signing
            </span>
          </div>
        </footer>
      </article>
    </div>
  );
}
