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
    URGENT: "border-red-200 bg-[#FEF2F2] text-[#B91C1C]",
    SOON: "border-amber-200 bg-[#FFFBEB] text-[#B45309]",
    ROUTINE: "border-slate-200 bg-slate-100 text-[#475569]",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${styles[priority]}`}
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
      <div style="font-family:Arial,sans-serif;color:#0F172A;line-height:1.5;">
        <h2 style="margin:0;color:#0F2942;">${brief.barangayName} — Session Financial Brief (CY ${brief.fiscalYear})</h2>
        <p style="font-size:12px;color:#475569;margin-top:4px;">Prepared for ${activeRole} · Generated ${formatDateTime(brief.generatedAt)} · Advisory Only</p>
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
        <p style="font-size:11px;color:#64748B;margin-top:16px;">SHA-256 Ledger Snapshot: ${brief.ledgerHashSnapshot}</p>
      </div>
    `;
    const text = [
      `${brief.barangayName} — Session Financial Brief (CY ${brief.fiscalYear})`,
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
      notify("Brief copied — paste straight into Google Docs (Ctrl+V).", "success");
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
            className="rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white"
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
      <div className="no-print flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="font-display text-lg font-bold text-[#0F172A]">
              1-Page Executive Session Brief
            </h1>
            <p className="text-xs text-[#64748B]">
              A4 council-ready summary grounded in the live SHA-256 ledger snapshot.
            </p>
          </div>
          <AiModeBadge
            mode={brief.aiMode}
            modelLabel={brief.modelUsed}
          />
          <CacheBadge
            status={brief.cacheStatus}
            latencyMs={brief.latencyMs}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Language toggle */}
          <div
            className="inline-flex items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0.5"
            role="group"
            aria-label="Brief Language"
          >
            {BRIEF_LANGS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setBriefLanguage(opt.code)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  briefLanguage === opt.code
                    ? "bg-[#0F2942] text-white"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void generateBrief(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "…" : "Regenerate"}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyForGoogleDocs()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0D655E]"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            Copy for Google Docs
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>

          <button
            type="button"
            disabled={downloadingPdf}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1B3B5C] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingPdf ? "PDF…" : "1-Page PDF"}
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void generateBrief(true)} />}

      {/* A4 Proportioned Executive Memo Card */}
      <article className="print-sheet mx-auto max-w-[820px] rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-sm sm:p-10">
        {/* Letterhead */}
        <header className="border-b-2 border-[#0F2942] pb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F2942] text-emerald-300">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] text-[#0F766E] uppercase">
                  Republic of the Philippines · City of Cagayan de Oro
                </p>
                <h2 className="font-display mt-0.5 text-xl font-extrabold tracking-tight text-[#0F172A]">
                  {brief.barangayName} — Session Financial Brief
                </h2>
                <p className="text-xs text-[#475569]">
                  Prepared by BarangayForesight Civic Radar · CY {brief.fiscalYear} · Advisory Only
                </p>
              </div>
            </div>

            <div className="text-left text-[11px] text-[#475569] sm:text-right">
              <p className="font-semibold text-[#0F172A]">
                Generated: {formatDateTime(brief.generatedAt)}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[#64748B]">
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
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
              Total Budget
            </p>
            <p className="font-mono tabular-nums mt-1 text-sm font-bold text-[#0F172A]">
              {formatPHP(brief.kpiSummary.totalBudget)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
              Critical Alerts
            </p>
            <p
              className={`font-mono tabular-nums mt-1 text-sm font-bold ${
                brief.kpiSummary.criticalAlerts > 0 ? "text-[#B91C1C]" : "text-[#0F766E]"
              }`}
            >
              {brief.kpiSummary.criticalAlerts}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
              Ledger Verified
            </p>
            <p
              className={`font-mono tabular-nums mt-1 text-sm font-bold ${
                chainHealthy ? "text-[#0F766E]" : "text-[#B91C1C]"
              }`}
            >
              {brief.kpiSummary.verifiedDocs}/{brief.kpiSummary.totalDocs} Docs
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
              Chain Status
            </p>
            <p
              className={`mt-1 inline-flex items-center gap-1 text-xs font-bold ${
                chainHealthy ? "text-[#0F766E]" : "text-[#B91C1C]"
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
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F2942] text-[10px] font-bold text-white">
                1
              </span>
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                What is happening?
              </h3>
            </div>
            <ul className="mt-3 space-y-2">
              {brief.whatIsHappening.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#1E293B]"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F2942]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 2. What might happen next? */}
          <section>
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#B45309] text-[10px] font-bold text-white">
                2
              </span>
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                What might happen next?
              </h3>
            </div>
            <ul className="mt-3 space-y-2">
              {brief.whatMightHappenNext.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg border border-amber-200/70 bg-[#FFFBEB]/60 px-3 py-2 text-[13px] leading-relaxed text-[#1E293B]"
                >
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 3. What should we do now? */}
          <section>
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F766E] text-[10px] font-bold text-white">
                3
              </span>
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                What should we do now?
              </h3>
            </div>

            <div className="mt-3 overflow-hidden rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-bold tracking-wide text-[#64748B] uppercase">
                    <th className="px-3.5 py-2.5">Office</th>
                    <th className="px-3.5 py-2.5">Priority</th>
                    <th className="px-3.5 py-2.5">Recommended Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {brief.whatShouldWeDoNow.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-3.5 py-2.5 font-semibold whitespace-nowrap text-[#0F2942]">
                        {row.office}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <PriorityBadge priority={row.priority} />
                      </td>
                      <td className="px-3.5 py-2.5 leading-relaxed text-[#1E293B]">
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
        <footer className="mt-8 border-t border-[#E2E8F0] pt-4">
          <div className="flex flex-col justify-between gap-2 text-[10px] text-[#64748B] sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5">
              <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
              <span className="font-semibold text-[#0F172A]">Ledger Snapshot:</span>
              <span className="font-mono break-all text-[#475569]">
                {brief.ledgerHashSnapshot}
              </span>
            </div>
            <span className="shrink-0 font-medium text-[#0F766E]">
              Advisory Only · Never blocks desk signing
            </span>
          </div>
        </footer>
      </article>
    </div>
  );
}
