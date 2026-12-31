"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  ClipboardCopy,
  Cloud,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { useOffline } from "@/components/OfflineContext";
import {
  AiModeBadge,
  CacheBadge,
  ErrorBanner,
  LoadingPanel,
} from "@/components/StatusPrimitives";
import { trackCivicEvent } from "@/lib/firebase-client";
import type {
  ApiResponse,
  BriefLanguage,
  CalendarDeadline,
  CopilotResponse,
  DashboardResponse,
  DraftTemplateType,
  FirebaseServiceStatus,
  FirebaseSyncSummary,
  OfficialDraftResponse,
  OfficialRole,
  SemanticSearchResponse,
} from "@/lib/types";

type AssistantTab = "copilot" | "draft" | "workspace";

const LANG_OPTIONS: { code: BriefLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ceb", label: "Bisaya (CDO)" },
  { code: "tl", label: "Tagalog" },
];

const DRAFT_TEMPLATES: {
  id: DraftTemplateType;
  label: string;
  office: string;
  desc: string;
}[] = [
  {
    id: "SUPPLEMENTAL_ORDINANCE",
    label: "Supplemental Ordinance",
    office: "Sangguniang Barangay",
    desc: "Formal realignment ordinance addressing updated budget allocations.",
  },
  {
    id: "ANNEX7_CORRECTION",
    label: "Annex 7 Correction Memo",
    office: "Barangay Treasurer",
    desc: "Explains & reconciles blank Sec. D or stale BFR annex rows.",
  },
  {
    id: "BDRRMF_TRANSMITTAL",
    label: "BDRRMF Transmittal",
    office: "BDRRMC / CDRRMD",
    desc: "Transmits utilization report & Year-5 STF reversion action plan.",
  },
  {
    id: "DEV_FUND_CORRECTION",
    label: "20% Dev Fund Correction",
    office: "Barangay Secretary",
    desc: "Reconciles project naming & PGCA coding discrepancies.",
  },
  {
    id: "COA_PREAUDIT_MEMO",
    label: "COA Pre-Audit Advisory",
    office: "Punong Barangay",
    desc: "Documents parallel pre-signing checks & hash verification status.",
  },
];

function getStarterPrompts(role: OfficialRole, lang: BriefLanguage): string[] {
  if (lang === "ceb") {
    return [
      "Unsa ang pinakakritikal nga alerto sa badyet ug voucher karon?",
      "Check kon naa bay stale o overdraft nga disbursement voucher.",
      "Pila na lang ang BDRRMF ug unsa ang hapit na ma-revert?",
      "Verified ba ang SHA-256 ledger chain nato karon?",
    ];
  }
  if (lang === "tl") {
    return [
      "Ano ang pinakakritikal na alerto sa budget at voucher ngayon?",
      "Suriin kung may stale o overdraft na disbursement voucher.",
      "Kumusta ang BDRRMF utilization at Year-5 reversion risk?",
      "Buo ba at verified ang SHA-256 ledger chain natin?",
    ];
  }
  const byRole: Record<OfficialRole, string[]> = {
    "Punong Barangay": [
      "Summarize our highest-priority risks before the council session.",
      "Are any pending vouchers stale or causing overdrafts?",
      "What is our BDRRMF reversion exposure and BFDP compliance status?",
      "Verify the SHA-256 ledger chain integrity right now.",
    ],
    "Barangay Treasurer": [
      "List every pending voucher that fails budget version or balance checks.",
      "Which budget lines are closest to their statutory cap or overdraft?",
      "What is the exact BDRRMF Year-5 expiring balance?",
      "Verify SHA-256 ledger integrity for audit turnover readiness.",
    ],
    "Barangay Secretary": [
      "What BFDP postings and Annex 7 disclosures need immediate follow-up?",
      "Summarize recent ordinance amendments and impacted vouchers.",
      "Check BDRRMF pending deliverables for council minutes.",
      "Are all ledger records verified and free of tampering?",
    ],
    "BAC Chair": [
      "Which procurement vouchers or canvass lines are affected by budget drift?",
      "Show me remaining balances on Capital Outlay and laptop lines.",
      "Check if DV-2026-014 is aligned with the latest ordinance version.",
      "What procurement-related compliance alerts are active?",
    ],
  };
  return byRole[role];
}

async function copyRichHtmlToClipboard(html: string, plainText: string): Promise<boolean> {
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      const htmlBlob = new Blob([html], { type: "text/html" });
      const textBlob = new Blob([plainText], { type: "text/plain" });
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": htmlBlob,
          "text/plain": textBlob,
        }),
      ]);
      return true;
    }
  } catch {
    // Fallback to plain text below
  }
  try {
    await navigator.clipboard.writeText(plainText);
    return true;
  } catch {
    return false;
  }
}

function downloadBlob(content: string, mimeType: string, filename: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function AssistantHubContent() {
  const searchParams = useSearchParams();
  const {
    offlineMode,
    activeRole,
    briefLanguage,
    setBriefLanguage,
    refreshEpoch,
    notify,
  } = useOffline();

  const initialTab = useMemo<AssistantTab>(() => {
    const t = searchParams.get("tab");
    if (t === "draft" || t === "workspace" || t === "copilot") return t;
    return "copilot";
  }, [searchParams]);

  const initialAlertId = searchParams.get("alert") ?? "";

  const [tab, setTab] = useState<AssistantTab>(initialTab);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);

  // Tab 1: Copilot state
  const [question, setQuestion] = useState("");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotError, setCopilotError] = useState<string | null>(null);
  const [copilotResult, setCopilotResult] = useState<CopilotResponse | null>(null);

  // Tab 1: Semantic Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<SemanticSearchResponse | null>(null);

  // Tab 2: Google Docs Drafter state
  const [templateType, setTemplateType] = useState<DraftTemplateType>(
    "SUPPLEMENTAL_ORDINANCE"
  );
  const [selectedAlertId, setSelectedAlertId] = useState<string>(initialAlertId);
  const [customNotes, setCustomNotes] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [draftResult, setDraftResult] = useState<OfficialDraftResponse | null>(null);

  // Tab 3: Calendar Deadlines & Firebase Cloud state
  const [deadlines, setDeadlines] = useState<CalendarDeadline[]>([]);
  const [deadlinesLoading, setDeadlinesLoading] = useState(false);
  const [copyingTsv, setCopyingTsv] = useState(false);
  const [fbStatus, setFbStatus] = useState<FirebaseServiceStatus | null>(null);
  const [fbLoading, setFbLoading] = useState(false);
  const [fbSyncing, setFbSyncing] = useState(false);
  const [fbSyncResult, setFbSyncResult] = useState<FirebaseSyncSummary | null>(null);
  const [clearingCache, setClearingCache] = useState(false);

  const loadFirebaseStatus = useCallback(async () => {
    setFbLoading(true);
    try {
      const res = await fetch(
        `/api/firebase/status?offline=${offlineMode ? "true" : "false"}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as ApiResponse<FirebaseServiceStatus>;
      if (res.ok && json.success && json.data) {
        setFbStatus(json.data);
      }
    } catch {
      // Non-fatal
    } finally {
      setFbLoading(false);
    }
  }, [offlineMode]);

  useEffect(() => {
    if (tab === "workspace") {
      void loadFirebaseStatus();
    }
  }, [tab, loadFirebaseStatus, refreshEpoch]);

  const handleSyncFirestore = async () => {
    setFbSyncing(true);
    setFbSyncResult(null);
    trackCivicEvent("firebase_sync_attempted", { offlineMode });
    try {
      const res = await fetch("/api/firebase/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offlineMode }),
      });
      const json = (await res.json()) as ApiResponse<FirebaseSyncSummary>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Sync failed.");
      }
      setFbSyncResult(json.data);
      notify(json.data.message, json.data.destination === "FIRESTORE" ? "success" : "info");
      void loadFirebaseStatus();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not sync to Firestore.", "error");
    } finally {
      setFbSyncing(false);
    }
  };

  const handleClearAiCache = async () => {
    setClearingCache(true);
    try {
      const res = await fetch("/api/firebase/cache", { method: "DELETE" });
      const json = (await res.json()) as ApiResponse<{ cleared: number }>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Failed to clear cache.");
      }
      notify(
        `Cleared ${json.data.cleared} cached AI response(s) — next query will run fresh (Cache MISS).`,
        "info"
      );
      void loadFirebaseStatus();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not clear cache.", "error");
    } finally {
      setClearingCache(false);
    }
  };

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "draft" || t === "workspace" || t === "copilot") {
      setTab(t);
    }
    const a = searchParams.get("alert");
    if (a) {
      setSelectedAlertId(a);
    }
  }, [searchParams]);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const json = (await res.json()) as ApiResponse<DashboardResponse>;
      if (res.ok && json.success && json.data) {
        setDashboard(json.data);
      }
    } catch {
      // Non-fatal metadata load
    }
  }, []);

  const loadCalendar = useCallback(async () => {
    setDeadlinesLoading(true);
    try {
      const res = await fetch("/api/export/calendar?format=json", {
        cache: "no-store",
      });
      const json = (await res.json()) as ApiResponse<CalendarDeadline[]>;
      if (res.ok && json.success && json.data) {
        setDeadlines(json.data);
      }
    } catch {
      // Handled silently until user retries
    } finally {
      setDeadlinesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
    void loadCalendar();
  }, [loadDashboard, loadCalendar, refreshEpoch]);

  const starterPrompts = useMemo(
    () => getStarterPrompts(activeRole, briefLanguage),
    [activeRole, briefLanguage]
  );

  const handleAskCopilot = async (promptText?: string) => {
    const finalMsg = (promptText ?? question).trim();
    if (!finalMsg) {
      notify("Enter a question or pick one of the starter prompts.", "warning");
      return;
    }
    if (promptText) setQuestion(promptText);
    setCopilotLoading(true);
    setCopilotError(null);
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: finalMsg,
          role: activeRole,
          language: briefLanguage,
          offlineMode,
        }),
      });
      const json = (await res.json()) as ApiResponse<CopilotResponse>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Copilot query failed.");
      }
      setCopilotResult(json.data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not reach copilot.";
      setCopilotError(msg);
      notify(msg, "error");
    } finally {
      setCopilotLoading(false);
    }
  };

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchLoading(true);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, offlineMode }),
      });
      const json = (await res.json()) as ApiResponse<SemanticSearchResponse>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Semantic search failed.");
      }
      setSearchResult(json.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Search failed.", "error");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleGenerateDraft = async () => {
    setDraftLoading(true);
    setDraftError(null);
    try {
      const res = await fetch("/api/copilot/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateType,
          alertId: selectedAlertId || undefined,
          customNotes: customNotes.trim() || undefined,
          role: activeRole,
          language: briefLanguage,
          offlineMode,
        }),
      });
      const json = (await res.json()) as ApiResponse<OfficialDraftResponse>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Failed to draft document.");
      }
      setDraftResult(json.data);
      notify(`Drafted ${json.data.docCode} grounded in live ledger records.`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Draft generation failed.";
      setDraftError(msg);
      notify(msg, "error");
    } finally {
      setDraftLoading(false);
    }
  };

  const handleCopyDraftForDocs = async () => {
    if (!draftResult) return;
    const ok = await copyRichHtmlToClipboard(
      draftResult.htmlBody,
      draftResult.markdownBody
    );
    notify(
      ok
        ? "Formatted draft copied — paste directly into Google Docs (Ctrl+V)."
        : "Clipboard access denied. Use Download .doc instead.",
      ok ? "success" : "warning"
    );
  };

  const handleDownloadDoc = () => {
    if (!draftResult) return;
    const wrappedHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${draftResult.title}</title></head><body style="font-family:Roboto,Arial,sans-serif;color:#171D1B;line-height:1.5;max-width:720px;margin:0 auto;padding:24px;">${draftResult.htmlBody}</body></html>`;
    downloadBlob(
      wrappedHtml,
      "application/msword;charset=utf-8",
      `${draftResult.docCode.replace(/[^a-zA-Z0-9_-]/g, "_")}.doc`
    );
    notify("Downloaded Word / Google Docs compatible .doc file.", "success");
  };

  const handleCopySheetsTsv = async () => {
    setCopyingTsv(true);
    try {
      const res = await fetch("/api/export/sheets?type=budget");
      if (!res.ok) throw new Error("Could not fetch sheet data.");
      const csvText = await res.text();
      // Convert CSV rows (respecting quotes) to TSV for instant Ctrl+V into Google Sheets
      const cleanCsv = csvText.replace(/^\uFEFF/, "");
      const tsvLines = cleanCsv
        .split(/\r?\n/)
        .filter((l) => l.length > 0)
        .map((line) => {
          const cells: string[] = [];
          let current = "";
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
              if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
              } else {
                inQuotes = !inQuotes;
              }
            } else if (ch === "," && !inQuotes) {
              cells.push(current);
              current = "";
            } else {
              current += ch;
            }
          }
          cells.push(current);
          return cells.join("\t");
        })
        .join("\n");

      await navigator.clipboard.writeText(tsvLines);
      notify("Copied formula-ready TSV — open sheets.new and press Ctrl+V!", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to copy TSV.", "error");
    } finally {
      setCopyingTsv(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
              AI Copilot &amp; Google Workspace Hub
            </h1>
            <AiModeBadge
              mode={offlineMode ? "OFFLINE_DETERMINISTIC" : "GEMINI_FLASH"}
              modelLabel={offlineMode ? "Offline Tool Engine" : "Gemini 3.5 Flash-Lite"}
            />
          </div>
          <p className="mt-1 text-sm text-[var(--md-sys-color-on-surface-variant)]">
            Live SQLite Function Calling, <span className="font-mono text-xs">gemini-embedding-001</span> semantic search, and 1-click Google Docs, Sheets, Calendar &amp; Drive workflows tailored for <strong>{activeRole}</strong>.
          </p>
        </div>

        {/* Language Toggle */}
        <div
          className="inline-flex shrink-0 items-center self-start rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-1"
          role="group"
          aria-label="Response language"
        >
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => setBriefLanguage(opt.code)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60">
        <button
          type="button"
          onClick={() => setTab("copilot")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition-colors ${
            tab === "copilot"
              ? "border-[var(--md-sys-color-primary)] text-[var(--md-sys-color-primary)]"
              : "border-transparent text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Ask the Ledger (AI Copilot)
        </button>
        <button
          type="button"
          onClick={() => setTab("draft")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition-colors ${
            tab === "draft"
              ? "border-[var(--md-sys-color-primary)] text-[var(--md-sys-color-primary)]"
              : "border-transparent text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
          }`}
        >
          <FileText className="h-4 w-4" />
          Google Docs Drafter
        </button>
        <button
          type="button"
          onClick={() => setTab("workspace")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition-colors ${
            tab === "workspace"
              ? "border-[var(--md-sys-color-primary)] text-[var(--md-sys-color-primary)]"
              : "border-transparent text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          Google Workspace Sync
        </button>
      </div>

      {/* TAB 1: Ask the Ledger (AI Copilot) + Semantic Search */}
      {tab === "copilot" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Function-Calling Copilot */}
          <section className="space-y-4 xl:col-span-7">
            <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                    Ask the Ledger — Grounded AI Copilot
                  </h2>
                  <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    Queries live SQLite records via Gemini Function Calling. Advisory only — zero hallucinated balances.
                  </p>
                </div>
                <span className="rounded-full border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-2.5 py-1 text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                  {activeRole}
                </span>
              </div>

              {/* Starter chips */}
              <div className="mt-4 flex flex-wrap gap-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={copilotLoading}
                    onClick={() => void handleAskCopilot(prompt)}
                    className="rounded-full border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-3 py-1.5 text-left text-[11px] font-medium text-[var(--md-sys-color-primary)] transition-colors hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-info-container)] disabled:opacity-60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {/* Input form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAskCopilot();
                }}
                className="mt-4 flex flex-col gap-2.5 sm:flex-row"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={`Ask as ${activeRole} in ${
                    briefLanguage === "ceb"
                      ? "Bisaya (CDO)"
                      : briefLanguage === "tl"
                      ? "Tagalog"
                      : "English"
                  }…`}
                  className="flex-1 rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2.5 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:bg-[var(--md-sys-color-surface-container-lowest)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={copilotLoading}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--md-sys-color-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {copilotLoading ? "Querying Tools…" : "Ask Ledger"}
                </button>
              </form>
            </div>

            {copilotError && <ErrorBanner message={copilotError} />}

            {copilotResult && (
              <article className="space-y-4 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <AiModeBadge
                      mode={copilotResult.aiMode}
                      modelLabel={copilotResult.modelUsed}
                    />
                    <CacheBadge
                      status={copilotResult.cacheStatus}
                      latencyMs={copilotResult.latencyMs}
                    />
                    <span className="rounded-full border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                      {copilotResult.language}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-[var(--md-sys-color-primary)]">
                    Advisory Only · Grounded in SQLite
                  </span>
                </div>

                {/* Gemini Tool Calls Executed pills */}
                {copilotResult.toolsUsed.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                      <Wrench className="h-3 w-3 text-[var(--md-sys-color-primary)]" />
                      Gemini Tool Calls Executed ({copilotResult.toolsUsed.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {copilotResult.toolsUsed.map((tool, idx) => (
                        <span
                          key={`${tool.name}-${idx}`}
                          title={tool.summary}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--md-sys-color-primary)]"
                        >
                          <Database className="h-3 w-3" />
                          {tool.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Answer body (safe inline markdown rendering) */}
                <div className="space-y-1.5 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-4 text-[13px] leading-relaxed text-[var(--md-sys-color-on-surface)]">
                  {copilotResult.answer.split(/\r?\n/).map((line, lineIdx) => {
                    const trimmed = line.trim();
                    if (!trimmed) {
                      return <div key={lineIdx} className="h-1.5" />;
                    }
                    const isBullet = /^[-*•]\s+/.test(trimmed);
                    const content = isBullet
                      ? trimmed.replace(/^[-*•]\s+/, "")
                      : trimmed;
                    const parts = content.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g);
                    const rendered = parts.map((part, pIdx) => {
                      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
                        return (
                          <strong key={pIdx} className="font-semibold text-[var(--md-sys-color-primary)]">
                            {part.slice(2, -2)}
                          </strong>
                        );
                      }
                      if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
                        return (
                          <em key={pIdx} className="font-medium not-italic text-[var(--md-sys-color-primary)]">
                            {part.slice(1, -1)}
                          </em>
                        );
                      }
                      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
                        return (
                          <code
                            key={pIdx}
                            className="rounded bg-[var(--md-sys-color-surface-container-high)] px-1.5 py-0.5 font-mono text-xs text-[var(--md-sys-color-on-surface)]"
                          >
                            {part.slice(1, -1)}
                          </code>
                        );
                      }
                      return <React.Fragment key={pIdx}>{part}</React.Fragment>;
                    });
                    if (isBullet) {
                      const indented = /^\s{2,}[-*•]\s+/.test(line);
                      return (
                        <div
                          key={lineIdx}
                          className={`flex items-start gap-2 ${indented ? "pl-4" : ""}`}
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--md-sys-color-primary)]" />
                          <p className="min-w-0 flex-1">{rendered}</p>
                        </div>
                      );
                    }
                    return <p key={lineIdx}>{rendered}</p>;
                  })}
                </div>

                {/* Citations */}
                {copilotResult.citations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                      Citations:
                    </span>
                    {copilotResult.citations.map((cite, idx) => (
                      <span
                        key={idx}
                        className="font-mono rounded border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-2 py-0.5 text-[10px] font-medium text-[var(--md-sys-color-primary)]"
                      >
                        {cite}
                      </span>
                    ))}
                  </div>
                )}

                {/* Suggested Follow-Ups */}
                {copilotResult.suggestedFollowUps.length > 0 && (
                  <div className="border-t border-[var(--md-sys-color-outline-variant)]/60 pt-3">
                    <p className="mb-2 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                      Suggested Follow-Ups
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {copilotResult.suggestedFollowUps.map((f, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => void handleAskCopilot(f)}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-1 text-[11px] font-medium text-[var(--md-sys-color-primary)] hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                        >
                          <span>{f}</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            )}
          </section>

          {/* Right: Semantic Ledger Search */}
          <section className="space-y-4 xl:col-span-5">
            <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-[var(--md-sys-color-primary)]" />
                <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                  Semantic Ledger Search
                </h2>
              </div>
              <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Vector similarity powered by <span className="font-mono">gemini-embedding-001</span> (3072-dim) with instant offline lexical fallback.
              </p>

              <form onSubmit={handleSemanticSearch} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. expiring calamity fund, laptop voucher, blank annex…"
                  className="flex-1 rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-low)] px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:bg-[var(--md-sys-color-surface-container-lowest)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--md-sys-color-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  <Search className="h-3.5 w-3.5" />
                  {searchLoading ? "…" : "Search"}
                </button>
              </form>

              {searchResult && (
                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--md-sys-color-primary)]">
                      <Cpu className="h-3 w-3" />
                      {searchResult.mode === "GEMINI_EMBEDDING"
                        ? "gemini-embedding-001"
                        : "Offline Lexical"}
                    </span>
                    <span className="font-mono tabular-nums">
                      {searchResult.hits.length} hits · {searchResult.latencyMs}ms
                    </span>
                  </div>

                  <div className="space-y-2">
                    {searchResult.hits.map((hit) => (
                      <Link
                        key={`${hit.kind}-${hit.id}`}
                        href={hit.href}
                        className="block rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3 transition-colors hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-lowest)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--md-sys-color-primary)]">
                            {hit.kind}
                          </span>
                          <span className="font-mono tabular-nums rounded-full border border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] px-2 py-0.5 text-[10px] font-bold text-[var(--md-sys-color-primary)]">
                            {Math.round(hit.score * 100)}% match
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-bold text-[var(--md-sys-color-on-surface)]">
                          {hit.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                          {hit.subtitle}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Google Docs Drafter */}
      {tab === "draft" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Controls */}
          <section className="space-y-4 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5 lg:col-span-5">
            <div>
              <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                Official Document Drafter
              </h2>
              <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Generates formal Philippine Barangay memos grounded in verified ledger numbers for 1-click Google Docs editing.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                1. Choose Template
              </p>
              {DRAFT_TEMPLATES.map((tpl) => {
                const active = templateType === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateType(tpl.id)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-info-container)]/45"
                        : "border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--md-sys-color-on-surface)]">
                        {tpl.label}
                      </span>
                      <span className="text-[10px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                        {tpl.office}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">{tpl.desc}</p>
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="draft-alert-select"
                className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
              >
                2. Link Radar Alert Context (Optional)
              </label>
              <select
                id="draft-alert-select"
                value={selectedAlertId}
                onChange={(e) => setSelectedAlertId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              >
                <option value="">General Barangay Snapshot</option>
                {(dashboard?.alerts ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.severity}] {a.code} — {a.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="draft-custom-notes"
                className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
              >
                3. Additional Notes (Optional)
              </label>
              <textarea
                id="draft-custom-notes"
                rows={3}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="e.g. Request action before Friday regular council session…"
                className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={draftLoading}
              onClick={() => void handleGenerateDraft()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--md-sys-color-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {draftLoading ? "Drafting Official Document…" : "Generate Official Draft"}
            </button>

            {draftError && <ErrorBanner message={draftError} />}
          </section>

          {/* Preview Sheet */}
          <section className="space-y-4 lg:col-span-7">
            {draftResult ? (
              <div className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--md-sys-color-primary)]">
                      {draftResult.docCode}
                    </span>
                    <AiModeBadge
                      mode={draftResult.aiMode}
                      modelLabel={draftResult.modelUsed}
                    />
                    <CacheBadge
                      status={draftResult.cacheStatus}
                      latencyMs={draftResult.latencyMs}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyDraftForDocs()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--md-sys-color-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <ClipboardCopy className="h-3.5 w-3.5" />
                      Copy for Google Docs
                    </button>
                    <a
                      href="https://docs.new"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-1.5 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                    >
                      Open docs.new
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={handleDownloadDoc}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-1.5 text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download .doc
                    </button>
                  </div>
                </div>

                {/* Safe HTML Preview rendered as clean formatted paper */}
                <div className="p-6 sm:p-8">
                  <div
                    className="prose prose-sm max-w-none text-[var(--md-sys-color-on-surface)]"
                    dangerouslySetInnerHTML={{ __html: draftResult.htmlBody }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-8 text-center">
                <FileText className="h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  Ready to Draft Formal Barangay Documents
                </p>
                <p className="mt-1 max-w-md text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Pick a template and click <strong>Generate Official Draft</strong> to produce a Google-Docs-ready HTML memo grounded in your live SHA-256 verified ledger.
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: Google Workspace Sync & Firebase Cloud */}
      {tab === "workspace" && (
        <div className="space-y-6">
          {/* Firebase Cloud Sync, Hash-Keyed AI Cache & Evidence Vault */}
          <section className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
            <div className="flex flex-col justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)] ring-1 ring-amber-200">
                  <Cloud className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                      Firebase Cloud Mirror, Hash-Keyed AI Cache &amp; Scan Vault
                    </h2>
                    {fbStatus?.projectId && (
                      <span className="font-mono rounded-full border border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] px-2 py-0.5 text-[10px] font-semibold text-[var(--md-sys-color-tertiary)]">
                        {fbStatus.projectId}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    AI responses are cached under the active SHA-256 ledger hash (0 Gemini tokens on repeat reads) and auto-invalidate whenever a budget line changes.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={fbLoading}
                  onClick={() => void loadFirebaseStatus()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-2 text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${fbLoading ? "animate-spin" : ""}`} />
                  Probe Status
                </button>
                <button
                  type="button"
                  disabled={clearingCache}
                  onClick={() => void handleClearAiCache()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-2 text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-low)] disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear AI Cache
                </button>
                <button
                  type="button"
                  disabled={fbSyncing}
                  onClick={() => void handleSyncFirestore()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--md-sys-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  {fbSyncing ? "Syncing…" : "Sync Ledger to Firestore"}
                </button>
              </div>
            </div>

            {/* 4 Telemetry Tiles */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3">
                <p className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  Cached AI Entries
                </p>
                <p className="font-mono tabular-nums mt-1 text-xl font-bold text-[var(--md-sys-color-on-surface)]">
                  {fbStatus?.cacheStats.entries ?? 0}
                </p>
                <p className="text-[10px] text-[var(--md-sys-color-on-surface-variant)]">Keyed by ledger SHA-256</p>
              </div>
              <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3">
                <p className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  Cache Hits Served
                </p>
                <p className="font-mono tabular-nums mt-1 text-xl font-bold text-[var(--md-sys-color-info)]">
                  {fbStatus?.cacheStats.totalHits ?? 0}
                </p>
                <p className="text-[10px] text-[var(--md-sys-color-on-surface-variant)]">Instant (&lt;10ms local)</p>
              </div>
              <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3">
                <p className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  Est. Tokens Saved
                </p>
                <p className="font-mono tabular-nums mt-1 text-xl font-bold text-[var(--md-sys-color-primary)]">
                  {(fbStatus?.cacheStats.estimatedTokensSaved ?? 0).toLocaleString()}
                </p>
                <p className="text-[10px] text-[var(--md-sys-color-on-surface-variant)]">Zero-cost repeat briefs</p>
              </div>
              <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3">
                <p className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  Evidence Scans
                </p>
                <p className="font-mono tabular-nums mt-1 text-xl font-bold text-[var(--md-sys-color-on-surface)]">
                  {fbStatus?.evidenceCount ?? 0}
                </p>
                <p className="text-[10px] text-[var(--md-sys-color-on-surface-variant)]">RA 10173 gated</p>
              </div>
            </div>

            {/* Service Status Pills */}
            {fbStatus && (
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--md-sys-color-on-surface)]">Cloud Firestore Mirror</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        fbStatus.firestore === "CONNECTED"
                          ? "border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)]"
                          : "border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
                      }`}
                    >
                      {fbStatus.firestore === "CONNECTED"
                        ? "CONNECTED"
                        : fbStatus.firestore === "OFFLINE"
                        ? "OFFLINE"
                        : "LOCAL FALLBACK"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--md-sys-color-on-surface-variant)]">
                    {fbStatus.firestoreNote}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--md-sys-color-on-surface)]">Firebase Storage Vault</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        fbStatus.storage === "CONNECTED"
                          ? "border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)]"
                          : "border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
                      }`}
                    >
                      {fbStatus.storage === "CONNECTED"
                        ? "CONNECTED"
                        : fbStatus.storage === "OFFLINE"
                        ? "OFFLINE"
                        : "LOCAL VAULT"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--md-sys-color-on-surface-variant)]">
                    {fbStatus.storageNote}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--md-sys-color-on-surface)]">Firebase Analytics</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        fbStatus.analyticsConfigured
                          ? "border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)]"
                          : "border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                      }`}
                    >
                      {fbStatus.analyticsConfigured ? "READY" : "UNSET"}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                    {fbStatus.measurementId
                      ? `ID: ${fbStatus.measurementId} (non-PII events only)`
                      : "Set NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID"}
                  </p>
                </div>
              </div>
            )}

            {fbSyncResult && (
              <div
                className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                  fbSyncResult.destination === "FIRESTORE"
                    ? "border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
                    : "border-[var(--md-sys-color-info)]/25 bg-[var(--md-sys-color-info-container)] text-[var(--md-sys-color-on-info-container)]"
                }`}
              >
                <strong>{fbSyncResult.destination}:</strong> {fbSyncResult.message}
              </div>
            )}

            {fbStatus &&
              (fbStatus.firestore === "RULES_OR_SETUP_NEEDED" ||
                fbStatus.storage === "RULES_OR_SETUP_NEEDED") && (
                <details className="mt-3 rounded-xl border border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] px-3.5 py-2.5 text-xs text-[var(--md-sys-color-on-tertiary-container)]">
                  <summary className="cursor-pointer font-semibold">
                    Enable Live Cloud Firestore &amp; Storage (30-second Console Setup)
                  </summary>
                  <p className="mt-1.5 leading-relaxed">
                    In Firebase Console for <strong>{fbStatus.projectId}</strong>: (1) click{" "}
                    <strong>Firestore Database → Create database</strong> and paste{" "}
                    <code className="font-mono">firebase/firestore.rules</code>; (2) click{" "}
                    <strong>Storage → Get started</strong> and paste{" "}
                    <code className="font-mono">firebase/storage.rules</code>. Until then,
                    everything keeps running seamlessly via your local SQLite AI cache and local
                    Evidence Vault.
                  </p>
                </details>
              )}
          </section>

          {/* Google Sheets & Google Drive row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Google Sheets Card */}
            <section className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)]">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                      Google Sheets Export (with Live Formulas)
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      UTF-8 BOM CSV exports with native <span className="font-mono">=C2-D2</span> &amp; <span className="font-mono">=SUM()</span> formulas ready for Treasurer reconciliation.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <a
                  href="/api/export/sheets?type=budget"
                  download
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-3 py-2.5 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-lowest)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Budget CSV
                </a>
                <a
                  href="/api/export/sheets?type=vouchers"
                  download
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-3 py-2.5 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-lowest)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Vouchers CSV
                </a>
                <a
                  href="/api/export/sheets?type=reconciliation"
                  download
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-3 py-2.5 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-lowest)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Reconciliation CSV
                </a>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={copyingTsv}
                  onClick={() => void handleCopySheetsTsv()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--md-sys-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  {copyingTsv ? "Copying…" : "Copy TSV for Sheets"}
                </button>
                <a
                  href="https://sheets.new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-4 py-2 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                >
                  Open sheets.new
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </section>

            {/* Google Drive Archive Card */}
            <section className="flex flex-col justify-between rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--md-sys-color-info-container)] text-[var(--md-sys-color-info)]">
                  <FolderArchive className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                    Google Drive Verified Archive
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    Download a SHA-256 verified manifest JSON of all ordinances, annex reports, and turnover hashes for your shared barangay Google Drive backup folder.
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                <div className="flex items-center gap-2 font-semibold text-[var(--md-sys-color-primary)]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {dashboard
                      ? `${dashboard.kpis.verifiedDocs}/${dashboard.kpis.totalDocs} ledger records ready for archival`
                      : "Verified archive manifest ready"}
                  </span>
                </div>
              </div>

              <div className="mt-3">
                <a
                  href="/api/export/drive-manifest"
                  download
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--md-sys-color-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Verified Archive Manifest (.json)
                </a>
              </div>
            </section>
          </div>

          {/* Google Calendar Statutory Deadlines */}
          <section className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <CalendarPlus className="h-5 w-5 text-[var(--md-sys-color-primary)]" />
                <div>
                  <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                    Google Calendar — Statutory Compliance Deadlines
                  </h2>
                  <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    Add individual reminders straight to Google Calendar or import all CY 2026 milestones via RFC 5545 <span className="font-mono">.ics</span>.
                  </p>
                </div>
              </div>
              <a
                href="/api/export/calendar?format=ics"
                download
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--md-sys-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" />
                Download All (.ics)
              </a>
            </div>

            {deadlinesLoading && deadlines.length === 0 ? (
              <div className="p-5">
                <LoadingPanel label="Loading statutory calendar deadlines…" />
              </div>
            ) : (
              <div className="divide-y divide-[var(--md-sys-color-outline-variant)]/50">
                {deadlines.map((dl) => (
                  <div
                    key={dl.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-5"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold  ${
                            dl.priority === "URGENT"
                              ? "border-[var(--md-sys-color-error)]/25 bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-error)]"
                              : dl.priority === "SOON"
                              ? "border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
                              : "border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                          }`}
                        >
                          {dl.priority}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                          Due {dl.dueDate}
                        </span>
                        <span className="rounded border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                          {dl.statutoryRef}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">{dl.title}</p>
                      <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                        <span className="font-semibold text-[var(--md-sys-color-primary)]">{dl.office}:</span>{" "}
                        {dl.details}
                      </p>
                    </div>
                    <a
                      href={dl.googleCalendarUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3.5 py-2 text-xs font-semibold text-[var(--md-sys-color-primary)] transition-colors hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-primary)] hover:text-white"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Add to Google Calendar
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default function AssistantPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading AI Copilot & Google Workspace Hub…" />}>
      <AssistantHubContent />
    </Suspense>
  );
}
