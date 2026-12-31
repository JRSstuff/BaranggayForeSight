"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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
  InlineLoadingCard,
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
  { code: "ceb", label: "Bisaya" },
  { code: "tl", label: "Tagalog" },
];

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
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[priority]}`}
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
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef<number>(0);
  const sheetRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const SAFE_A4_PRINT_HEIGHT_PX = 960;

    const fitSheetToA4 = () => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      sheet.style.setProperty("--print-scale", "1");
      const naturalHeight = sheet.scrollHeight;
      if (naturalHeight > SAFE_A4_PRINT_HEIGHT_PX) {
        const computed = Math.max(
          0.7,
          Math.floor((SAFE_A4_PRINT_HEIGHT_PX / naturalHeight) * 100) / 100
        );
        sheet.style.setProperty("--print-scale", String(computed));
      }
    };

    const resetSheetScale = () => {
      sheetRef.current?.style.removeProperty("--print-scale");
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
          throw new Error(json.error ?? "Could not prepare brief.");
        }
        if (requestId !== requestIdRef.current) return;
        setBrief(json.data);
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

  const handleCopy = async () => {
    if (!brief) return;
    const html = `
      <div style="font-family:Roboto,Arial,sans-serif;color:#171D1B;line-height:1.5;">
        <h2 style="margin:0;color:#0D5C54;">${brief.barangayName}, Meeting Brief (${brief.fiscalYear})</h2>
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
      `${brief.barangayName}, Meeting Brief (${brief.fiscalYear})`,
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
              One-page summary ready for printing or sharing.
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

      {/* A4 Summary Sheet */}
      {!loading && (
        <article
          ref={sheetRef}
          className="print-sheet mx-auto max-w-[820px] rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-7 sm:p-10"
        >
          <header className="border-b-2 border-[var(--md-sys-color-primary)] pb-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--md-sys-color-primary)] text-white">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[var(--md-sys-color-primary)]">
                    City of Cagayan de Oro
                  </p>
                  <h2 className="mt-0.5 text-xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
                    {brief.barangayName}, Meeting Brief
                  </h2>
                  <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    {brief.fiscalYear}. Prepared for {activeRole}.
                  </p>
                </div>
              </div>

              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {formatDateTime(brief.generatedAt)}
              </p>
            </div>
          </header>

          {/* 4 Summary Tiles */}
          <section className="print-kpis mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3">
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">Budget</p>
              <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                {formatPHP(brief.kpiSummary.totalBudget)}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3">
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">Urgent</p>
              <p
                className={`font-mono tabular-nums mt-1 text-sm font-bold ${
                  brief.kpiSummary.criticalAlerts > 0
                    ? "text-[var(--md-sys-color-error)]"
                    : "text-[var(--md-sys-color-primary)]"
                }`}
              >
                {brief.kpiSummary.criticalAlerts}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3">
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">Records</p>
              <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[var(--md-sys-color-primary)]">
                {brief.kpiSummary.verifiedDocs}/{brief.kpiSummary.totalDocs}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3">
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">Status</p>
              <p
                className={`mt-1 inline-flex items-center gap-1 text-xs font-bold ${
                  chainHealthy
                    ? "text-[var(--md-sys-color-primary)]"
                    : "text-[var(--md-sys-color-error)]"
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
                    Check
                  </>
                )}
              </p>
            </div>
          </section>

          {/* 3 Questions */}
          <div className="print-sections mt-6 space-y-6">
            <section>
              <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-[11px] font-bold text-white">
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

            <section>
              <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-tertiary)] text-[11px] font-bold text-white">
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
                    className="print-callout-item flex items-start gap-2.5 rounded-xl bg-[var(--md-sys-color-tertiary-container)]/45 px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--md-sys-color-on-surface)]"
                  >
                    <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[var(--md-sys-color-tertiary)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-[11px] font-bold text-white">
                  3
                </span>
                <h3 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  What should we do now?
                </h3>
              </div>

              <div className="mt-3 overflow-hidden rounded-xl border border-[var(--md-sys-color-outline-variant)]/60">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                      <th className="px-3.5 py-2.5">Office</th>
                      <th className="px-3.5 py-2.5">Priority</th>
                      <th className="px-3.5 py-2.5">Action</th>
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

          <footer className="mt-8 border-t border-[var(--md-sys-color-outline-variant)]/60 pt-4 text-xs text-[var(--md-sys-color-on-surface-variant)]">
            For guidance only. Does not block signing.
          </footer>
        </article>
      )}
    </div>
  );
}
