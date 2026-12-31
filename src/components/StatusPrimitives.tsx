"use client";

import React, { useEffect } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type {
  AlertSeverity,
  BudgetCategory,
  CacheStatus,
  VoucherCheckStatus,
} from "@/lib/types";

export function truncateHash(hash: string | null | undefined, head = 8, tail = 6): string {
  if (!hash) return "—";
  if (hash.length <= head + tail + 3) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const styles: Record<AlertSeverity, string> = {
    CRITICAL: "border-red-200 bg-[#FEF2F2] text-[#B91C1C]",
    HIGH: "border-amber-200 bg-[#FFFBEB] text-[#B45309]",
    MEDIUM: "border-sky-200 bg-[#EFF6FF] text-[#1D4ED8]",
    INFO: "border-slate-200 bg-slate-100 text-[#475569]",
  };
  const icons: Record<AlertSeverity, React.ReactNode> = {
    CRITICAL: <ShieldAlert className="h-3.5 w-3.5" />,
    HIGH: <AlertTriangle className="h-3.5 w-3.5" />,
    MEDIUM: <AlertCircle className="h-3.5 w-3.5" />,
    INFO: <Info className="h-3.5 w-3.5" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${styles[severity]}`}
    >
      {icons[severity]}
      {severity}
    </span>
  );
}

export function VoucherStatusPill({ status }: { status?: VoucherCheckStatus }) {
  const resolved: VoucherCheckStatus = status ?? "PASS";
  const config: Record<VoucherCheckStatus, { label: string; cls: string; icon: React.ReactNode }> = {
    PASS: {
      label: "PASS",
      cls: "border-emerald-200 bg-[#ECFDF5] text-[#0F766E]",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    STALE: {
      label: "STALE BUDGET",
      cls: "border-amber-200 bg-[#FFFBEB] text-[#B45309]",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
    },
    OVERDRAFT: {
      label: "OVERDRAFT",
      cls: "border-red-200 bg-[#FEF2F2] text-[#B91C1C]",
      icon: <ShieldAlert className="h-3.5 w-3.5" />,
    },
    STALE_AND_OVERDRAFT: {
      label: "STALE & OVERDRAFT",
      cls: "border-red-300 bg-[#FEF2F2] text-[#B91C1C] ring-1 ring-red-200",
      icon: <ShieldAlert className="h-3.5 w-3.5" />,
    },
  };

  const item = config[resolved];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${item.cls}`}
    >
      {item.icon}
      {item.label}
    </span>
  );
}

export function GaugeStatusPill({ status }: { status: "PASS" | "WARN" | "FAIL" }) {
  const cls: Record<"PASS" | "WARN" | "FAIL", string> = {
    PASS: "border-emerald-200 bg-[#ECFDF5] text-[#0F766E]",
    WARN: "border-amber-200 bg-[#FFFBEB] text-[#B45309]",
    FAIL: "border-red-200 bg-[#FEF2F2] text-[#B91C1C]",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${cls[status]}`}
    >
      {status}
    </span>
  );
}

export function CategoryTag({ category }: { category: BudgetCategory }) {
  const map: Record<BudgetCategory, { label: string; cls: string }> = {
    PS: { label: "PS", cls: "bg-slate-100 text-slate-700 border-slate-200" },
    MOOE: { label: "MOOE", cls: "bg-sky-50 text-sky-700 border-sky-200" },
    CO: { label: "CO", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
    SPA_CALAMITY: { label: "BDRRMF 5%", cls: "bg-amber-50 text-amber-800 border-amber-200" },
    SPA_DEV: { label: "Dev Fund 20%", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
    SPA_SK: { label: "SK Fund 10%", cls: "bg-cyan-50 text-cyan-800 border-cyan-200" },
  };
  const item = map[category];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${item.cls}`}
    >
      {item.label}
    </span>
  );
}

export function ChainStatusBadge({ valid }: { valid: boolean }) {
  if (valid) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
        <ShieldCheck className="h-3.5 w-3.5" />
        Verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
      <ShieldAlert className="h-3.5 w-3.5" />
      Tampered
    </span>
  );
}

export function AiModeBadge({
  mode,
  modelLabel,
}: {
  mode: "GEMINI_FLASH" | "OFFLINE_DETERMINISTIC" | "OFFLINE_FALLBACK" | "NONE";
  modelLabel?: string;
}) {
  if (mode === "GEMINI_FLASH") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[#0F766E]">
        <Sparkles className="h-3.5 w-3.5" />
        {modelLabel ?? "Gemini 3.5 Flash-Lite"}
      </span>
    );
  }
  if (mode === "NONE") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-slate-600">
        Manual Entry
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-[#FFFBEB] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[#B45309]">
      <Cpu className="h-3.5 w-3.5" />
      {modelLabel ?? "Offline Deterministic Engine"}
    </span>
  );
}

export function CacheBadge({
  status,
  latencyMs,
}: {
  status?: CacheStatus;
  latencyMs?: number;
}) {
  if (!status) return null;
  const isHit = status === "HIT_LOCAL" || status === "HIT_FIRESTORE";
  if (isHit) {
    return (
      <span
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-200 bg-[#EFF6FF] px-2.5 py-1 font-mono text-[11px] font-semibold whitespace-nowrap text-[#1D4ED8]"
        title="Served from SHA-256 hash-keyed AI cache — zero Gemini tokens burned"
      >
        {status === "HIT_FIRESTORE" ? "Firestore HIT" : "Cache HIT"}
        {latencyMs !== undefined ? ` · ${latencyMs}ms` : ""}
        {" · 0 tokens"}
      </span>
    );
  }
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium whitespace-nowrap text-[#475569]"
      title="Fresh generation stored under current ledger SHA-256 hash"
    >
      Cache MISS
      {latencyMs !== undefined ? ` · ${latencyMs}ms` : ""}
    </span>
  );
}

export function HighlightedRedactedText({ text }: { text: string }) {
  const parts = text.split(/(\[REDACTED_[A-Z_]+\])/g);
  return (
    <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[#0F172A]">
      {parts.map((part, idx) => {
        if (/^\[REDACTED_[A-Z_]+\]$/.test(part)) {
          return (
            <span
              key={idx}
              className="mx-0.5 inline-block rounded border border-emerald-300 bg-[#ECFDF5] px-1.5 py-0 text-[11px] font-semibold text-[#0F766E]"
            >
              {part}
            </span>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </pre>
  );
}

export function LoadingPanel({ label = "Loading civic radar data…" }: { label?: string }) {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="h-4 w-48 rounded bg-slate-200" />
        <div className="mt-3 h-3 w-80 max-w-full rounded bg-slate-100" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5"
          >
            <div className="h-3 w-28 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-36 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <p className="text-center text-xs font-medium text-[#64748B]">{label}</p>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
      <div className="flex items-center gap-2.5">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-red-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-[#475569]">
        <Info className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#0F172A]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#64748B]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = "max-w-xl",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={`relative max-h-[90vh] w-full ${maxWidthClass} overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-5 py-4 backdrop-blur-sm">
          <div>
            <h2 id="modal-title" className="text-base font-bold text-[#0F172A]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
