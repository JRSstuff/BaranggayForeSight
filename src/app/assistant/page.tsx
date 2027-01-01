"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  ClipboardCopy,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  MessageSquarePlus,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  KubaiCloud,
  KubaiCopy,
  KubaiDownload,
  KubaiFolder,
  KubaiSend,
  KubaiSparkles,
  KubaiTable,
  KubaiTrash,
} from "@/components/CivicIcons";
import { useOffline } from "@/components/OfflineContext";
import {
  AiModeBadge,
  CacheBadge,
  ErrorBanner,
  InlineLoadingCard,
  LoadingPanel,
} from "@/components/StatusPrimitives";
import { trackCivicEvent } from "@/lib/firebase-client";
import type {
  ApiResponse,
  BriefLanguage,
  CalendarDeadline,
  CopilotHighlight,
  CopilotResponse,
  DashboardResponse,
  DraftTemplateType,
  FirebaseServiceStatus,
  FirebaseSyncSummary,
  OfficialDraftResponse,
  OfficialRole,
  SemanticSearchResponse,
} from "@/lib/types";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  response?: CopilotResponse;
  timestamp: string;
}

const HIGHLIGHT_TOKEN_RE =
  /(\*\*[^*]+\*\*|`[^`\n]+`|STALE_AND_OVERDRAFT|OUTDATED AND OVER|Outdated and over|Over budget|OVERDRAFT|CRITICAL|TAMPER DETECTED|Outdated version|STALE|All intact|VERIFIED|DV-2026-\d+|BL-[A-Z]+-\d+)/gi;

function renderHighlightedText(text: string): React.ReactNode[] {
  const tokens = text.split(HIGHLIGHT_TOKEN_RE);
  return tokens.map((part, idx) => {
    if (!part) return <React.Fragment key={idx} />;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      const inner = part.slice(2, -2);
      const isCode = /^(DV-2026-\d+|BL-[A-Z]+-\d+)$/i.test(inner.trim());
      if (isCode) {
        return (
          <span
            key={idx}
            className="whitespace-nowrap rounded bg-[var(--md-sys-color-secondary-container)]/75 px-1.5 py-0.5 font-mono text-[12px] font-semibold text-[var(--md-sys-color-primary)]"
          >
            {inner}
          </span>
        );
      }
      return (
        <strong
          key={idx}
          className="font-semibold text-[var(--md-sys-color-on-surface)]"
        >
          {inner}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-[var(--md-sys-color-surface-container-high)] px-1.5 py-0.5 font-mono text-[12px] font-medium text-[var(--md-sys-color-on-surface)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const upper = part.toUpperCase();
    if (
      upper === "STALE_AND_OVERDRAFT" ||
      upper === "OUTDATED AND OVER" ||
      upper === "OVER BUDGET" ||
      upper === "OVERDRAFT" ||
      upper === "CRITICAL" ||
      upper === "TAMPER DETECTED"
    ) {
      const label =
        upper === "STALE_AND_OVERDRAFT"
          ? "Outdated and over"
          : upper === "OVERDRAFT"
            ? "Over budget"
            : part;
      return (
        <span
          key={idx}
          className="inline-flex items-center rounded-full bg-[var(--md-sys-color-error-container)] px-2 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-error)]"
        >
          {label}
        </span>
      );
    }
    if (upper === "OUTDATED VERSION" || upper === "STALE") {
      return (
        <span
          key={idx}
          className="inline-flex items-center rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-tertiary)]"
        >
          Outdated version
        </span>
      );
    }
    if (upper === "ALL INTACT" || upper === "VERIFIED") {
      return (
        <span
          key={idx}
          className="inline-flex items-center rounded-full bg-[var(--md-sys-color-primary-container)] px-2 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-on-primary-container)]"
        >
          {part}
        </span>
      );
    }
    if (/^(DV-2026-\d+|BL-[A-Z]+-\d+)$/i.test(part)) {
      return (
        <span
          key={idx}
          className="whitespace-nowrap rounded bg-[var(--md-sys-color-secondary-container)]/75 px-1.5 py-0.5 font-mono text-[12px] font-semibold text-[var(--md-sys-color-primary)]"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function getHighlightToneClasses(tone: CopilotHighlight["tone"]): {
  card: string;
  value: string;
} {
  switch (tone) {
    case "error":
      return {
        card: "border-[var(--md-sys-color-error)]/30 bg-[var(--md-sys-color-error-container)]/55",
        value: "text-[var(--md-sys-color-error)]",
      };
    case "warning":
      return {
        card: "border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)]/60",
        value: "text-[var(--md-sys-color-tertiary)]",
      };
    case "ok":
      return {
        card: "border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)]/60",
        value: "text-[var(--md-sys-color-primary)]",
      };
    default:
      return {
        card: "border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)]",
        value: "text-[var(--md-sys-color-on-surface)]",
      };
  }
}

function getStarterCards(role: OfficialRole, lang: BriefLanguage) {
  const prompts = getStarterPrompts(role, lang);
  const titles =
    lang === "ceb"
      ? ["Mga prayoridad", "Vouchers", "Disaster fund", "Saved records"]
      : lang === "tl"
        ? ["Mga prayoridad", "Mga voucher", "Disaster fund", "Saved records"]
        : ["Meeting priorities", "Flagged vouchers", "Disaster fund", "Record safety"];
  const icons = [AlertTriangle, Wallet, FileText, ShieldCheck];
  return prompts.slice(0, 4).map((prompt, idx) => ({
    title: titles[idx] ?? "Quick check",
    prompt,
    Icon: icons[idx] ?? AlertTriangle,
  }));
}

type AssistantTab = "copilot" | "draft" | "workspace";

const LANG_OPTIONS: { code: BriefLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ceb", label: "Bisaya" },
  { code: "tl", label: "Tagalog" },
];

const TOOL_LABELS: Record<string, string> = {
  get_voucher_checks: "Checked vouchers",
  get_budget_summary: "Checked budget",
  get_active_alerts: "Checked alerts",
  verify_ledger_integrity: "Checked records",
  get_bdrrmf_and_bfdp_status: "Checked disaster fund",
};

function formatToolLabel(name: string): string {
  return TOOL_LABELS[name] ?? "Checked records";
}

const DRAFT_TEMPLATES: {
  id: DraftTemplateType;
  label: string;
  office: string;
  desc: string;
}[] = [
  {
    id: "SUPPLEMENTAL_ORDINANCE",
    label: "Budget update ordinance",
    office: "Council",
    desc: "Records changes to an approved budget line.",
  },
  {
    id: "ANNEX7_CORRECTION",
    label: "Quarterly report correction",
    office: "Treasurer",
    desc: "Fixes blank spending lines in the quarterly report.",
  },
  {
    id: "BDRRMF_TRANSMITTAL",
    label: "Disaster fund letter",
    office: "Disaster desk",
    desc: "Shares fund usage and expiring balance plans.",
  },
  {
    id: "DEV_FUND_CORRECTION",
    label: "Development fund fix",
    office: "Secretary",
    desc: "Fixes duplicate project names or account codes.",
  },
  {
    id: "COA_PREAUDIT_MEMO",
    label: "Pre-audit note",
    office: "Captain",
    desc: "Notes review checks made before signing.",
  },
];

function getStarterPrompts(role: OfficialRole, lang: BriefLanguage): string[] {
  if (lang === "ceb") {
    return [
      "Unsa ang pinakakritikal nga alerto sa badyet ug voucher karon?",
      "Naa bay outdated o sobra nga voucher?",
      "Pila na lang ang pundo sa disaster fund?",
      "Intact ba ang atong saved records?",
    ];
  }
  if (lang === "tl") {
    return [
      "Ano ang pinakamahalagang alerto sa budget ngayon?",
      "May outdated o lagpas na voucher ba?",
      "Kumusta ang natitirang disaster fund?",
      "Kumpleto ba ang saved records natin?",
    ];
  }
  const byRole: Record<OfficialRole, string[]> = {
    "Punong Barangay": [
      "What are the top items to discuss in the meeting?",
      "Are any vouchers over budget or outdated?",
      "How much disaster fund is left or expiring?",
      "Are all saved records intact?",
    ],
    "Barangay Treasurer": [
      "Which vouchers fail budget checks?",
      "Which budget lines are nearly used up?",
      "What disaster fund amount is expiring?",
      "Are all saved records intact?",
    ],
    "Barangay Secretary": [
      "Which public reports need follow-up?",
      "Summarize recent budget changes.",
      "What disaster fund items are still pending?",
      "Are all saved records intact?",
    ],
    "BAC Chair": [
      "Which purchase vouchers are affected by budget changes?",
      "How much is left for office laptops?",
      "Is DV-2026-014 still within budget?",
      "What buying alerts are active?",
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

  const [question, setQuestion] = useState("");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotError, setCopilotError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<SemanticSearchResponse | null>(null);

  const [templateType, setTemplateType] = useState<DraftTemplateType>(
    "SUPPLEMENTAL_ORDINANCE"
  );
  const [selectedAlertId, setSelectedAlertId] = useState<string>(initialAlertId);
  const [customNotes, setCustomNotes] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [draftResult, setDraftResult] = useState<OfficialDraftResponse | null>(null);

  const [deadlines, setDeadlines] = useState<CalendarDeadline[]>([]);
  const [deadlinesLoading, setDeadlinesLoading] = useState(false);
  const [copyingTable, setCopyingTable] = useState(false);
  const [fbStatus, setFbStatus] = useState<FirebaseServiceStatus | null>(null);
  const [fbLoading, setFbLoading] = useState(false);
  const [fbSyncing, setFbSyncing] = useState(false);
  const [fbSyncResult, setFbSyncResult] = useState<FirebaseSyncSummary | null>(null);
  const [clearingCache, setClearingCache] = useState(false);

  const loadBackupStatus = useCallback(async () => {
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
      void loadBackupStatus();
    }
  }, [tab, loadBackupStatus, refreshEpoch]);

  const handleBackUp = async () => {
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
        throw new Error(json.error ?? "Backup could not finish.");
      }
      setFbSyncResult(json.data);
      notify(
        json.data.destination === "FIRESTORE"
          ? "Backed up to cloud."
          : "Saved on this PC.",
        json.data.destination === "FIRESTORE" ? "success" : "info"
      );
      void loadBackupStatus();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not back up records.", "error");
    } finally {
      setFbSyncing(false);
    }
  };

  const handleClearCache = async () => {
    setClearingCache(true);
    try {
      const res = await fetch("/api/firebase/cache", { method: "DELETE" });
      const json = (await res.json()) as ApiResponse<{ cleared: number }>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Could not clear saved answers.");
      }
      notify(`Cleared ${json.data.cleared} saved answer(s).`, "info");
      void loadBackupStatus();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not clear saved answers.", "error");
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
      // Non-fatal
    } finally {
      setDeadlinesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
    void loadCalendar();
  }, [loadDashboard, loadCalendar, refreshEpoch]);

  const starterCards = useMemo(
    () => getStarterCards(activeRole, briefLanguage),
    [activeRole, briefLanguage]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, copilotLoading]);

  const handleAsk = async (promptText?: string) => {
    const finalMsg = (promptText ?? question).trim();
    if (!finalMsg) {
      notify("Type a question or pick one below.", "warning");
      return;
    }
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: finalMsg,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
    };
    const historyPayload = messages.slice(-4).map((m) => ({
      role: m.role,
      text: m.text.slice(0, 600),
    }));
    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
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
          history: historyPayload,
        }),
      });
      const json = (await res.json()) as ApiResponse<CopilotResponse>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Could not get an answer.");
      }
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: json.data.answer,
        response: json.data,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not get an answer.";
      setCopilotError(msg);
      notify(msg, "error");
    } finally {
      setCopilotLoading(false);
    }
  };

  const handleCopyReport = async (resp: CopilotResponse) => {
    const highlightLines = (resp.highlights ?? []).map(
      (h) => `- ${h.label}: ${h.value}. ${h.detail}`
    );
    const fullText = [
      "BarangayForesight Assistant Report",
      ...(highlightLines.length > 0 ? ["", "Key highlights:", ...highlightLines] : []),
      "",
      resp.answer.replace(/###\s*/g, "").replace(/\*\*/g, ""),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(fullText);
      notify("Report copied.", "success");
    } catch {
      notify("Could not copy report.", "warning");
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setCopilotError(null);
    setQuestion("");
  };

  const handleQuickSearch = async (e: React.FormEvent) => {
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
        throw new Error(json.error ?? "Search could not finish.");
      }
      setSearchResult(json.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not search records.", "error");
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
        throw new Error(json.error ?? "Could not write memo.");
      }
      setDraftResult(json.data);
      notify("Memo draft ready.", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not write memo.";
      setDraftError(msg);
      notify(msg, "error");
    } finally {
      setDraftLoading(false);
    }
  };

  const handleCopyDraft = async () => {
    if (!draftResult) return;
    const ok = await copyRichHtmlToClipboard(
      draftResult.htmlBody,
      draftResult.markdownBody
    );
    notify(
      ok
        ? "Copied. Paste into Google Docs or Word."
        : "Could not copy. Select Download instead.",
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
    notify("Memo downloaded.", "success");
  };

  const handleCopyTable = async () => {
    setCopyingTable(true);
    try {
      const res = await fetch("/api/export/sheets?type=budget");
      if (!res.ok) throw new Error("Could not load spreadsheet.");
      const csvText = await res.text();
      const cleanCsv = csvText.replace(/^\uFEFF/, "");
      const tableLines = cleanCsv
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

      await navigator.clipboard.writeText(tableLines);
      notify("Table copied. Paste into any spreadsheet.", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not copy table.", "error");
    } finally {
      setCopyingTable(false);
    }
  };

  const isCloudReady =
    fbStatus?.firestore === "CONNECTED" || fbStatus?.storage === "CONNECTED";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
            Assistant
          </h1>
          <p className="mt-0.5 text-sm text-[var(--md-sys-color-on-surface-variant)]">
            Ask questions, draft memos, and back up your barangay files.
          </p>
        </div>

        <div
          className="inline-flex shrink-0 items-center self-start rounded-full bg-[var(--md-sys-color-surface-container-high)] p-0.5"
          role="group"
          aria-label="Language"
        >
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => setBriefLanguage(opt.code)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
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
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === "copilot"
              ? "border-[var(--md-sys-color-primary)] text-[var(--md-sys-color-primary)]"
              : "border-transparent text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
          }`}
        >
          <KubaiSparkles size={16} />
          Ask
        </button>
        <button
          type="button"
          onClick={() => setTab("draft")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === "draft"
              ? "border-[var(--md-sys-color-primary)] text-[var(--md-sys-color-primary)]"
              : "border-transparent text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Write memo</span>
          <span className="rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2 py-0.5 text-[10px] font-semibold text-[var(--md-sys-color-tertiary)]">
            Beta
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab("workspace")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === "workspace"
              ? "border-[var(--md-sys-color-primary)] text-[var(--md-sys-color-primary)]"
              : "border-transparent text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
          }`}
        >
          <KubaiTable size={16} />
          Backups
        </button>
      </div>

      {/* TAB 1: ChatGPT-style Ask Assistant */}
      {tab === "copilot" && (
        <section className="mx-auto flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/70 bg-[var(--md-sys-color-surface-container-lowest)] shadow-xs">
          {/* Chat Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)]/70 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <BrandLogo size={28} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  <span className="sm:hidden">Assistant</span>
                  <span className="hidden sm:inline">BarangayForesight Assistant</span>
                </p>
              </div>
              <AiModeBadge
                mode={offlineMode ? "OFFLINE_DETERMINISTIC" : "GEMINI_FLASH"}
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  searchOpen
                    ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
                    : "border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                <span>Search files</span>
              </button>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleNewChat}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container)]"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span>New chat</span>
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Find Records Drawer */}
          {searchOpen && (
            <div className="border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-4 py-3.5 sm:px-5">
              <form
                onSubmit={handleQuickSearch}
                className="flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[var(--md-sys-color-on-surface-variant)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find budgets, vouchers, or papers (ex: disaster fund, laptop)"
                    className="h-9 w-full rounded-full border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] pl-9 pr-4 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="inline-flex h-9 shrink-0 items-center rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
                >
                  {searchLoading ? "..." : "Find"}
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-highest)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>

              {searchLoading && (
                <div className="mt-3">
                  <InlineLoadingCard message="Searching saved files..." />
                </div>
              )}

              {!searchLoading && searchResult && (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {searchResult.hits.slice(0, 6).map((hit) => (
                    <Link
                      key={`${hit.kind}-${hit.id}`}
                      href={hit.href}
                      className="block rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-2.5 text-xs transition-colors hover:border-[var(--md-sys-color-primary)]"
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
            </div>
          )}

          {/* Scrollable Chat Thread Canvas */}
          <div className="min-h-[360px] max-h-[480px] flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {messages.length === 0 && !copilotLoading ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
                <BrandLogo size={54} pulse />
                <h2 className="mt-4 text-xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
                  How can I help your office today?
                </h2>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                  Prepared for {activeRole}. Every answer reads your live 2026 budget, pending vouchers, and saved records.
                </p>

                <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {starterCards.map(({ title, prompt, Icon }) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleAsk(prompt)}
                      className="group flex items-start gap-3 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/70 bg-[var(--md-sys-color-surface-container-low)]/75 p-3.5 text-left transition-colors hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-secondary-container)]/50"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-primary)]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--md-sys-color-on-surface)]">
                          {title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                          {prompt}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((msg, msgIdx) => {
                  const isLatestAssistant =
                    msg.role === "assistant" && msgIdx === messages.length - 1;

                  if (msg.role === "user") {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[var(--md-sys-color-primary)] px-4 py-2.5 text-sm leading-relaxed text-white sm:max-w-[75%]">
                          <p>{msg.text}</p>
                        </div>
                      </div>
                    );
                  }

                  const resp = msg.response;
                  const checkedLabels = resp
                    ? Array.from(
                        new Set(resp.toolsUsed.map((t) => formatToolLabel(t.name)))
                      )
                    : [];

                  return (
                    <div key={msg.id} className="flex items-start gap-3">
                      <div className="mt-0.5 shrink-0">
                        <BrandLogo size={30} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-3">
                        {/* Meta & checked badges */}
                        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                          <span className="text-xs font-bold text-[var(--md-sys-color-on-surface)]">
                            BarangayForesight
                          </span>
                          {resp && <CacheBadge status={resp.cacheStatus} />}
                          {checkedLabels.map((label) => (
                            <span
                              key={label}
                              className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--md-sys-color-on-primary-container)]"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {label}
                            </span>
                          ))}
                        </div>

                        {/* Report highlights strip */}
                        {resp?.highlights && resp.highlights.length > 0 && (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {resp.highlights.map((item) => {
                              const toneCls = getHighlightToneClasses(item.tone);
                              return (
                                <div
                                  key={item.id}
                                  className={`rounded-xl border px-3.5 py-2.5 ${toneCls.card}`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-[11px] font-semibold text-[var(--md-sys-color-on-surface)]">
                                      {item.label}
                                    </span>
                                    {item.href && (
                                      <Link
                                        href={item.href}
                                        className="text-[11px] font-medium text-[var(--md-sys-color-primary)] hover:underline"
                                      >
                                        Open
                                      </Link>
                                    )}
                                  </div>
                                  <p className={`mt-0.5 text-sm font-bold ${toneCls.value}`}>
                                    {item.value}
                                  </p>
                                  <p className="mt-0.5 text-xs leading-snug text-[var(--md-sys-color-on-surface-variant)]">
                                    {item.detail}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Structured reply text */}
                        <div className="space-y-2 text-[13.5px] leading-6 text-[var(--md-sys-color-on-surface)]">
                          {msg.text.split(/\r?\n/).map((line, lineIdx) => {
                            const trimmed = line.trim();
                            if (!trimmed) {
                              return <div key={lineIdx} className="h-1" />;
                            }
                            if (/^#{1,4}\s+/.test(trimmed)) {
                              const heading = trimmed.replace(/^#{1,4}\s+/, "");
                              return (
                                <h3
                                  key={lineIdx}
                                  className="mt-3 flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/50 pb-1 text-xs font-bold uppercase tracking-wide text-[var(--md-sys-color-primary)] first:mt-0"
                                >
                                  {heading}
                                </h3>
                              );
                            }
                            const isBullet = /^[-*•]\s+/.test(trimmed);
                            const content = isBullet
                              ? trimmed.replace(/^[-*•]\s+/, "")
                              : trimmed;
                            if (isBullet) {
                              const indented = /^\s{2,}[-*•]\s+/.test(line);
                              return (
                                <div
                                  key={lineIdx}
                                  className={`flex items-start gap-2.5 ${indented ? "pl-4" : ""}`}
                                >
                                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--md-sys-color-primary)]" />
                                  <p className="min-w-0 flex-1">
                                    {renderHighlightedText(content)}
                                  </p>
                                </div>
                              );
                            }
                            return (
                              <p key={lineIdx}>{renderHighlightedText(content)}</p>
                            );
                          })}
                        </div>

                        {/* Action bar */}
                        {resp && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => void handleCopyReport(resp)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-3 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy report</span>
                            </button>
                            <Link
                              href="/brief"
                              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-secondary-container)]/50"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>Open brief</span>
                            </Link>
                          </div>
                        )}

                        {/* Follow-up suggestions on latest reply */}
                        {isLatestAssistant && resp && resp.suggestedFollowUps.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {resp.suggestedFollowUps.map((followUp, fIdx) => (
                              <button
                                key={fIdx}
                                type="button"
                                disabled={copilotLoading}
                                onClick={() => void handleAsk(followUp)}
                                className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-1 text-xs font-medium text-[var(--md-sys-color-primary)] transition-colors hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-secondary-container)]/50 disabled:opacity-60"
                              >
                                <span>{followUp}</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {copilotLoading && (
                  <div className="flex items-start gap-3">
                    <BrandLogo size={30} pulse />
                    <div className="min-w-0 flex-1 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-4 py-3">
                      <p className="text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                        Checking your live budget, vouchers, and saved records...
                      </p>
                      <div className="mt-2 h-1 w-full max-w-[220px] overflow-hidden rounded-full bg-[var(--md-sys-color-primary-container)]">
                        <div className="bf-indeterminate-bar h-full w-1/2 rounded-full bg-[var(--md-sys-color-primary)]" />
                      </div>
                    </div>
                  </div>
                )}

                {copilotError && <ErrorBanner message={copilotError} />}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Sticky ChatGPT-style Bottom Composer */}
          <div className="border-t border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-3 sm:p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAsk();
              }}
              className="flex items-end gap-2 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2 transition-colors focus-within:border-[var(--md-sys-color-primary)] focus-within:bg-[var(--md-sys-color-surface-container-lowest)]"
            >
              <textarea
                rows={1}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleAsk();
                  }
                }}
                placeholder="Ask about budgets or vouchers..."
                className="max-h-24 min-h-[38px] w-full flex-1 resize-none overflow-y-hidden bg-transparent py-2 text-sm leading-snug text-[var(--md-sys-color-on-surface)] placeholder:text-[var(--md-sys-color-on-surface-variant)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={copilotLoading || !question.trim()}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <KubaiSend size={15} />
                <span>{copilotLoading ? "..." : "Send"}</span>
              </button>
            </form>
            <p className="mt-2 text-center text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
              For guidance only. Answers read live barangay records and never block signing.
            </p>
          </div>
        </section>
      )}

      {/* TAB 2: Write memo (Beta testing) */}
      {tab === "draft" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 rounded-2xl border border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)]/60 px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
            <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary)] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              <FlaskConical className="h-3 w-3" />
              Beta testing
            </span>
            <p className="text-xs leading-relaxed text-[var(--md-sys-color-on-tertiary-container)]">
              <strong>Memo drafting is not final yet.</strong> Templates are still being tested with barangay offices. Review every figure and wording before printing or submitting. Custom barangay letterheads, council numbering, and approval sign-off blocks are upcoming.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5 lg:col-span-5">
            <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
              Pick a memo
            </h2>

            <div className="space-y-2">
              {DRAFT_TEMPLATES.map((tpl) => {
                const active = templateType === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateType(tpl.id)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-secondary-container)]/60"
                        : "border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                        {tpl.label}
                      </span>
                      <span className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        {tpl.office}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                      {tpl.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="draft-alert-select"
                className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
              >
                Related item (optional)
              </label>
              <select
                id="draft-alert-select"
                value={selectedAlertId}
                onChange={(e) => setSelectedAlertId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              >
                <option value="">General summary</option>
                {(dashboard?.alerts ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="draft-custom-notes"
                className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
              >
                Notes (optional)
              </label>
              <textarea
                id="draft-custom-notes"
                rows={3}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Add any extra details for this memo..."
                className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={draftLoading}
              onClick={() => void handleGenerateDraft()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--md-sys-color-primary)] px-5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              <KubaiSparkles size={16} />
              {draftLoading ? "Writing..." : "Draft"}
            </button>

            {draftError && <ErrorBanner message={draftError} />}
          </section>

          <section className="space-y-4 lg:col-span-7">
            {draftLoading ? (
              <InlineLoadingCard message="Writing memo from your saved records..." />
            ) : draftResult ? (
              <div className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-5 py-3">
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                    <span className="font-mono text-xs font-semibold text-[var(--md-sys-color-primary)]">
                      {draftResult.docCode}
                    </span>
                    <CacheBadge status={draftResult.cacheStatus} />
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                    <button
                      type="button"
                      onClick={() => void handleCopyDraft()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-3.5 text-xs font-medium text-white hover:opacity-90"
                    >
                      <KubaiCopy size={14} />
                      Copy
                    </button>
                    <a
                      href="https://docs.new"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3.5 text-xs font-medium text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                    >
                      Google Docs
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={handleDownloadDoc}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3.5 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                    >
                      <KubaiDownload size={14} />
                      Download
                    </button>
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  <div
                    className="prose prose-sm max-w-none text-[var(--md-sys-color-on-surface)]"
                    dangerouslySetInnerHTML={{ __html: draftResult.htmlBody }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-8 text-center">
                <FileText className="h-9 w-9 text-[var(--md-sys-color-outline)]" />
                <p className="mt-3 text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
                  No draft yet
                </p>
                <p className="mt-1 max-w-sm text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Choose a memo type on the left and select Draft.
                </p>
              </div>
            )}
          </section>
        </div>
        </div>
      )}

      {/* TAB 3: Backups */}
      {tab === "workspace" && (
        <div className="space-y-6">
          {/* Card 1: Cloud backup */}
          <section className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
            <div className="flex flex-col justify-between gap-4 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
                  <KubaiCloud size={20} />
                </div>
                <div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                    <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                      Cloud backup
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2 py-0.5 text-[10px] font-semibold text-[var(--md-sys-color-tertiary)]">
                      <FlaskConical className="h-3 w-3" />
                      Beta
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        isCloudReady
                          ? "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
                          : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                      }`}
                    >
                      {isCloudReady ? "Cloud ready" : "Saved on this PC"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    {isCloudReady
                      ? "Saves a backup copy of your records and keeps common answers fast."
                      : "Cloud sync is in beta testing and not final yet. Your files save safely on this PC today while automatic multi-office cloud sync is upcoming."}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                <button
                  type="button"
                  disabled={fbLoading}
                  onClick={() => void loadBackupStatus()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-low)] disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${fbLoading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  disabled={clearingCache}
                  onClick={() => void handleClearCache()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-low)] hover:text-[var(--md-sys-color-on-surface)] disabled:opacity-60"
                >
                  <KubaiTrash size={15} />
                  Clear cache
                </button>
                <button
                  type="button"
                  disabled={fbSyncing}
                  onClick={() => void handleBackUp()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium whitespace-nowrap text-white hover:opacity-90 disabled:opacity-60"
                >
                  <KubaiCloud size={15} />
                  {fbSyncing ? "Backing up..." : "Back up"}
                </button>
              </div>
            </div>

            {fbSyncing && (
              <div className="mt-4">
                <InlineLoadingCard message="Backing up your records..." />
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3.5">
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Saved answers
                </p>
                <p className="font-mono tabular-nums mt-1 text-xl font-bold text-[var(--md-sys-color-on-surface)]">
                  {fbStatus?.cacheStats.entries ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3.5">
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Quick replies
                </p>
                <p className="font-mono tabular-nums mt-1 text-xl font-bold text-[var(--md-sys-color-primary)]">
                  {fbStatus?.cacheStats.totalHits ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3.5">
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Saved photos
                </p>
                <p className="font-mono tabular-nums mt-1 text-xl font-bold text-[var(--md-sys-color-on-surface)]">
                  {fbStatus?.evidenceCount ?? 0}
                </p>
              </div>
            </div>

            {fbSyncResult && (
              <div className="mt-3 rounded-xl bg-[var(--md-sys-color-primary-container)] px-4 py-2.5 text-xs font-medium text-[var(--md-sys-color-on-primary-container)]">
                {fbSyncResult.destination === "FIRESTORE"
                  ? "Backup saved to cloud."
                  : "Backup kept on this PC. Cloud storage is not turned on yet."}
              </div>
            )}

            <details className="mt-3 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 px-3.5 py-2.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
              <summary className="cursor-pointer font-medium text-[var(--md-sys-color-on-surface)]">
                IT setup
              </summary>
              <p className="mt-1.5 leading-relaxed">
                For office IT staff only. To turn on cloud sync, enable Database and Storage in your cloud console and paste <code className="font-mono">firebase/firestore.rules</code> and <code className="font-mono">firebase/storage.rules</code>. Until then, everything saves safely on this PC.
              </p>
            </details>
          </section>

          {/* Card 2: Spreadsheets and files */}
          <section className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)]">
                <KubaiTable size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                  Spreadsheets and files
                </h2>
                <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Download ready-to-open files for Excel, Google Sheets, or archiving.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href="/api/export/sheets?type=budget"
                download
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 text-xs font-medium text-[var(--md-sys-color-primary)] hover:border-[var(--md-sys-color-primary)]"
              >
                <Download className="h-3.5 w-3.5" />
                Budget CSV
              </a>
              <a
                href="/api/export/sheets?type=vouchers"
                download
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 text-xs font-medium text-[var(--md-sys-color-primary)] hover:border-[var(--md-sys-color-primary)]"
              >
                <Download className="h-3.5 w-3.5" />
                Vouchers CSV
              </a>
              <a
                href="/api/export/sheets?type=reconciliation"
                download
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 text-xs font-medium text-[var(--md-sys-color-primary)] hover:border-[var(--md-sys-color-primary)]"
              >
                <Download className="h-3.5 w-3.5" />
                Audit CSV
              </a>
              <button
                type="button"
                disabled={copyingTable}
                onClick={() => void handleCopyTable()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                <ClipboardCopy className="h-3.5 w-3.5" />
                {copyingTable ? "Copying..." : "Copy table"}
              </button>
              <a
                href="/api/export/drive-manifest"
                download
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-4 text-xs font-medium text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-low)]"
              >
                <KubaiFolder size={15} />
                Backup JSON
              </a>
            </div>
          </section>

          {/* Card 3: Upcoming deadlines */}
          <section className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <CalendarPlus className="h-5 w-5 text-[var(--md-sys-color-primary)]" />
                <div>
                  <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                    Upcoming deadlines
                  </h2>
                  <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    Add filing dates to your calendar.
                  </p>
                </div>
              </div>
              <a
                href="/api/export/calendar?format=ics"
                download
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-white hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" />
                Download (.ics)
              </a>
            </div>

            {deadlinesLoading && deadlines.length === 0 ? (
              <div className="p-5">
                <InlineLoadingCard message="Loading deadlines..." />
              </div>
            ) : (
              <div className="divide-y divide-[var(--md-sys-color-outline-variant)]/50">
                {deadlines.map((dl) => (
                  <div
                    key={dl.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-5"
                  >
                    <div className="space-y-1">
                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            dl.priority === "URGENT"
                              ? "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-error)]"
                              : dl.priority === "SOON"
                              ? "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
                              : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                          }`}
                        >
                          {dl.priority === "URGENT"
                            ? "Urgent"
                            : dl.priority === "SOON"
                            ? "Soon"
                            : "Regular"}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[var(--md-sys-color-primary)]">
                          {dl.dueDate}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
                        {dl.title}
                      </p>
                      <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                        {dl.office}: {dl.details}
                      </p>
                    </div>
                    <a
                      href={dl.googleCalendarUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-4 text-xs font-medium text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-primary)] hover:text-white"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Add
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
    <Suspense fallback={<LoadingPanel label="Loading assistant..." />}>
      <AssistantHubContent />
    </Suspense>
  );
}
