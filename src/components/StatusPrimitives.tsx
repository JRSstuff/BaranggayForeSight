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
import { BrandLogo } from "@/components/BrandLogo";
import type {
  AlertSeverity,
  BudgetCategory,
  CacheStatus,
  VoucherCheckStatus,
} from "@/lib/types";

export function truncateHash(hash: string | null | undefined, head = 8, tail = 6): string {
  if (!hash) return "-";
  if (hash.length <= head + tail + 3) return hash;
  return `${hash.slice(0, head)}...${hash.slice(-tail)}`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const styles: Record<AlertSeverity, string> = {
    CRITICAL:
      "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]",
    HIGH:
      "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]",
    MEDIUM:
      "bg-[var(--md-sys-color-info-container)] text-[var(--md-sys-color-on-info-container)]",
    INFO:
      "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]",
  };
  const labels: Record<AlertSeverity, string> = {
    CRITICAL: "Urgent",
    HIGH: "High",
    MEDIUM: "Medium",
    INFO: "Note",
  };
  const icons: Record<AlertSeverity, React.ReactNode> = {
    CRITICAL: <AlertCircle className="h-3.5 w-3.5 shrink-0" />,
    HIGH: <AlertTriangle className="h-3.5 w-3.5 shrink-0" />,
    MEDIUM: <Info className="h-3.5 w-3.5 shrink-0" />,
    INFO: <Info className="h-3.5 w-3.5 shrink-0" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles[severity]}`}
    >
      {icons[severity]}
      {labels[severity]}
    </span>
  );
}

export function VoucherStatusPill({ status }: { status?: VoucherCheckStatus }) {
  if (!status || status === "PASS") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-primary-container)]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        OK
      </span>
    );
  }
  if (status === "STALE") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-tertiary-container)]">
        <AlertTriangle className="h-3.5 w-3.5" />
        Outdated
      </span>
    );
  }
  if (status === "OVERDRAFT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-error-container)] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-error-container)]">
        <AlertCircle className="h-3.5 w-3.5" />
        Over budget
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-error)] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-error)]">
      <ShieldAlert className="h-3.5 w-3.5" />
      Outdated &amp; over
    </span>
  );
}

export function GaugeStatusPill({ status }: { status: "PASS" | "WARN" | "FAIL" }) {
  const map = {
    PASS: {
      label: "OK",
      cls: "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]",
    },
    WARN: {
      label: "Check",
      cls: "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]",
    },
    FAIL: {
      label: "Fix",
      cls: "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]",
    },
  };
  const item = map[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${item.cls}`}
    >
      {item.label}
    </span>
  );
}

export function CategoryTag({ category }: { category: BudgetCategory }) {
  const labels: Record<BudgetCategory, string> = {
    PS: "Salaries",
    MOOE: "Operations",
    CO: "Equipment",
    SPA_CALAMITY: "Disaster 5%",
    SPA_DEV: "Dev 20%",
    SPA_SK: "SK 10%",
  };
  return (
    <span className="inline-flex items-center rounded-[var(--md-sys-shape-corner-small)] bg-[var(--md-sys-color-surface-container-high)] px-2 py-0.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface-variant)]">
      {labels[category]}
    </span>
  );
}

export function ChainStatusBadge({ valid }: { valid: boolean }) {
  if (valid) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-primary-container)]">
        <ShieldCheck className="h-3.5 w-3.5" />
        Intact
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-error-container)] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-error-container)]">
      <ShieldAlert className="h-3.5 w-3.5" />
      Changed
    </span>
  );
}

export function AiModeBadge({
  mode,
}: {
  mode: "GEMINI_FLASH" | "OFFLINE_DETERMINISTIC" | "OFFLINE_FALLBACK" | "NONE";
  modelLabel?: string;
}) {
  if (mode === "GEMINI_FLASH") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary-container)] px-3 py-1 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-primary-container)]">
        <Sparkles className="h-3.5 w-3.5" />
        Live assistant
      </span>
    );
  }
  if (mode === "NONE") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full bg-[var(--md-sys-color-surface-container-high)] px-3 py-1 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface-variant)]">
        Manual
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary-container)] px-3 py-1 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-tertiary-container)]">
      <Cpu className="h-3.5 w-3.5" />
      Offline mode
    </span>
  );
}

export function CacheBadge({
  status,
}: {
  status?: CacheStatus;
  latencyMs?: number;
}) {
  if (!status) return null;
  const isHit = status === "HIT_LOCAL" || status === "HIT_FIRESTORE";
  if (isHit) {
    return (
      <span
        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--md-sys-color-info-container)] px-3 py-1 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-info-container)]"
        title="Loaded quickly from a saved copy matching your current records"
      >
        Fast saved copy
      </span>
    );
  }
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-3 py-1 text-xs font-medium whitespace-nowrap text-[var(--md-sys-color-on-surface-variant)]"
      title="Updated from your latest records"
    >
      Fresh update
    </span>
  );
}

function formatPlainToken(token: string): string {
  switch (token) {
    case "[REDACTED_NAME]":
    case "[REDACTED_PERSON]":
      return "[Name hidden]";
    case "[REDACTED_PHONE]":
      return "[Phone hidden]";
    case "[REDACTED_EMAIL]":
      return "[Email hidden]";
    case "[REDACTED_CASE_ID]":
      return "[Case no. hidden]";
    case "[REDACTED_ADDRESS]":
      return "[Address hidden]";
    case "[REDACTED_ID]":
      return "[ID hidden]";
    default:
      return token
        .replace(/^\[REDACTED_/, "[")
        .replace(/_/g, " ")
        .replace(/\]$/, " hidden]")
        .toLowerCase();
  }
}

export function HighlightedRedactedText({ text }: { text: string }) {
  const parts = text.split(/(\[REDACTED_[A-Z_]+\])/g);
  return (
    <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--md-sys-color-on-surface)]">
      {parts.map((part, idx) => {
        if (/^\[REDACTED_[A-Z_]+\]$/.test(part)) {
          return (
            <span
              key={idx}
              className="mx-0.5 inline-block rounded bg-[var(--md-sys-color-primary-container)] px-1.5 py-0 font-sans text-xs font-medium text-[var(--md-sys-color-on-primary-container)]"
            >
              {formatPlainToken(part)}
            </span>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </pre>
  );
}

export function InlineLoadingCard({ message = "Working..." }: { message?: string }) {
  return (
    <div
      className="overflow-hidden rounded-[var(--md-sys-shape-corner-large)] border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]"
      role="status"
      aria-live="polite"
    >
      <div className="h-1 w-full overflow-hidden bg-[var(--md-sys-color-primary-container)]">
        <div className="bf-indeterminate-bar h-full w-2/5 rounded-full bg-[var(--md-sys-color-primary)]" />
      </div>
      <div className="space-y-3 p-5">
        <div className="flex items-center gap-3 text-sm font-medium text-[var(--md-sys-color-primary)]">
          <BrandLogo size={28} pulse />
          <span>{message}</span>
        </div>
        <div className="space-y-2">
          <div className="h-3 w-4/5 animate-pulse rounded-full bg-[var(--md-sys-color-surface-container-high)]" />
          <div className="h-3 w-full animate-pulse rounded-full bg-[var(--md-sys-color-surface-container-low)]" />
          <div className="h-3 w-3/5 animate-pulse rounded-full bg-[var(--md-sys-color-surface-container-high)]" />
        </div>
      </div>
    </div>
  );
}

export function LoadingPanel({ label = "Loading records..." }: { label?: string }) {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-[var(--md-sys-shape-corner-large)] border border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-lowest)]">
        <div className="h-1 w-full overflow-hidden bg-[var(--md-sys-color-primary-container)]">
          <div className="bf-indeterminate-bar h-full w-2/5 rounded-full bg-[var(--md-sys-color-primary)]" />
        </div>
        <div className="flex items-center gap-4 p-5">
          <BrandLogo size={46} animateBuild pulse />
          <div className="flex-1 space-y-2.5">
            <p className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
              {label}
            </p>
            <div className="h-2.5 w-60 animate-pulse rounded-full bg-[var(--md-sys-color-surface-container-high)]" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-surface-container-low)] p-5"
          />
        ))}
      </div>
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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--md-sys-shape-corner-large)] bg-[var(--md-sys-color-error-container)] px-4 py-3 text-sm text-[var(--md-sys-color-on-error-container)]">
      <div className="flex items-center gap-2.5">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-error)] hover:opacity-90"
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
    <div className="flex flex-col items-center justify-center rounded-[var(--md-sys-shape-corner-large)] border border-dashed border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]">
        <Info className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-medium text-[var(--md-sys-color-on-surface)]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
        {description}
      </p>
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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`relative w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-[var(--md-sys-shape-corner-extra-large)] bg-[var(--md-sys-color-surface-container-lowest)] p-6 shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-4">
          <div className="min-w-0">
            <h2 className="text-lg font-medium text-[var(--md-sys-color-on-surface)]">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-[var(--md-sys-color-on-surface-variant)]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[var(--md-sys-color-on-surface-variant)] transition-colors hover:bg-[var(--md-sys-color-surface-container-high)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
