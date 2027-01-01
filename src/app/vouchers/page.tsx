"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Edit3,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useOffline } from "@/components/OfflineContext";
import {
  CategoryTag,
  EmptyState,
  ErrorBanner,
  GaugeStatusPill,
  LoadingPanel,
  Modal,
  VoucherStatusPill,
  truncateHash,
} from "@/components/StatusPrimitives";
import type {
  ApiResponse,
  BudgetLine,
  LedgerDocument,
  StatutoryGauge,
  Voucher,
} from "@/lib/types";
import { formatPHP } from "@/lib/types";

interface VouchersPayload {
  budgetLines: BudgetLine[];
  vouchers: Voucher[];
  statutoryGauges: StatutoryGauge[];
}

interface AmendResponse {
  budgetLine: BudgetLine;
  amendmentDoc: LedgerDocument;
  impactedVouchers: Voucher[];
}

export default function VouchersPage() {
  const { refreshEpoch, notify } = useOffline();
  const [data, setData] = useState<VouchersPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedVoucherId, setExpandedVoucherId] = useState<string | null>(null);

  const [impactBanner, setImpactBanner] = useState<{
    lineName: string;
    oldAmount: number;
    newAmount: number;
    ordinanceRef: string;
    impactedVouchers: Voucher[];
  } | null>(null);

  const [amendTarget, setAmendTarget] = useState<BudgetLine | null>(null);
  const [amendAmount, setAmendAmount] = useState<string>("");
  const [amendOrdinance, setAmendOrdinance] = useState<string>("Supp. Ord. No. 02 S. 2026");
  const [amendReason, setAmendReason] = useState<string>("");
  const [amendRole, setAmendRole] = useState<string>("Sangguniang Barangay");
  const [amending, setAmending] = useState(false);

  const [newVoucherOpen, setNewVoucherOpen] = useState(false);
  const [vRefNo, setVRefNo] = useState("DV-2026-019");
  const [vTitle, setVTitle] = useState("");
  const [vPayee, setVPayee] = useState("");
  const [vLineId, setVLineId] = useState("");
  const [vAmount, setVAmount] = useState("");
  const [vRole, setVRole] = useState("Barangay Treasurer");
  const [creatingVoucher, setCreatingVoucher] = useState(false);

  const fetchVouchers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/vouchers", { cache: "no-store" });
      const json = (await res.json()) as ApiResponse<VouchersPayload>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Could not load budget and vouchers.");
      }
      setData(json.data);
      if (json.data.budgetLines.length > 0 && !vLineId) {
        setVLineId(json.data.budgetLines[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load vouchers.");
    } finally {
      setLoading(false);
    }
  }, [vLineId]);

  useEffect(() => {
    void fetchVouchers();
  }, [fetchVouchers, refreshEpoch]);

  const flaggedVoucherCount = useMemo(() => {
    if (!data) return 0;
    return data.vouchers.filter((v) => v.checkStatus && v.checkStatus !== "PASS").length;
  }, [data]);

  const openAmendModal = (line: BudgetLine) => {
    setAmendTarget(line);
    const isLaptopLine = line.id === "BL-CO-01" || line.code === "BL-CO-01";
    const suggested =
      isLaptopLine && line.allocatedAmount > 65000
        ? 65000
        : Math.max(0, Math.round(line.allocatedAmount * 0.85));
    setAmendAmount(String(suggested));
    setAmendOrdinance("Supp. Ord. No. 02 S. 2026");
    setAmendReason(
      isLaptopLine
        ? "Moved part of the laptop budget to emergency health and disaster supplies"
        : "Budget update approved during the council meeting"
    );
    setAmendRole("Sangguniang Barangay");
  };

  const handleSubmitAmend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amendTarget) return;
    const numericAmount = Number(amendAmount);
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      notify("Enter a valid peso amount.", "error");
      return;
    }

    setAmending(true);
    try {
      const oldAmount = amendTarget.allocatedAmount;
      const res = await fetch(`/api/budgets/${encodeURIComponent(amendTarget.id)}/amend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newAllocatedAmount: numericAmount,
          ordinanceRef: amendOrdinance.trim(),
          reason: amendReason.trim(),
          updatedByRole: amendRole.trim(),
        }),
      });
      const json = (await res.json()) as ApiResponse<AmendResponse>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Could not save budget change.");
      }

      setImpactBanner({
        lineName: amendTarget.name,
        oldAmount,
        newAmount: numericAmount,
        ordinanceRef: amendOrdinance.trim(),
        impactedVouchers: json.data.impactedVouchers,
      });

      if (json.data.impactedVouchers.length > 0) {
        setExpandedVoucherId(json.data.impactedVouchers[0].id);
        notify(
          `Saved. ${json.data.impactedVouchers.length} voucher(s) need review.`,
          "warning"
        );
      } else {
        notify("Budget updated and saved.", "success");
      }

      setAmendTarget(null);
      await fetchVouchers();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save budget change.", "error");
    } finally {
      setAmending(false);
    }
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(vAmount);
    if (!vRefNo.trim() || !vTitle.trim() || !vPayee.trim() || !vLineId) {
      notify("Fill in every required field.", "error");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      notify("Amount must be greater than zero.", "error");
      return;
    }

    setCreatingVoucher(true);
    try {
      const res = await fetch("/api/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refNo: vRefNo.trim(),
          title: vTitle.trim(),
          payeeLabel: vPayee.trim(),
          budgetLineId: vLineId,
          amount: numericAmount,
          submittedByRole: vRole.trim(),
        }),
      });
      const json = (await res.json()) as ApiResponse<Voucher>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Could not add voucher.");
      }

      notify(
        json.data.checkStatus === "PASS"
          ? `Added ${json.data.refNo}. Within budget.`
          : `Added ${json.data.refNo}. Please check the amount.`,
        json.data.checkStatus === "PASS" ? "success" : "warning"
      );
      setNewVoucherOpen(false);
      setVTitle("");
      setVPayee("");
      setVAmount("");
      setVRefNo(`DV-2026-0${Math.floor(20 + Math.random() * 70)}`);
      await fetchVouchers();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not add voucher.", "error");
    } finally {
      setCreatingVoucher(false);
    }
  };

  if (loading && !data) {
    return <LoadingPanel label="Loading budget and vouchers..." />;
  }

  if (error && !data) {
    return <ErrorBanner message={error} onRetry={() => void fetchVouchers()} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="No budget records found"
        description="Use Reset in the top bar or reload this page."
      />
    );
  }

  const laptopLine = data.budgetLines.find(
    (b) => b.id === "BL-CO-01" || b.code === "BL-CO-01"
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
            Budget and vouchers
          </h1>
          <p className="mt-0.5 text-sm text-[var(--md-sys-color-on-surface-variant)]">
            Checks every voucher against your current approved budget.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchVouchers()}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-low)]"
            title="Refresh"
            aria-label="Refresh"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => setNewVoucherOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-white hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            New voucher
          </button>
        </div>
      </div>

      {/* Slim 1-row Fund limits strip */}
      <section className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-4 py-3">
        <span className="mr-1 text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)]">
          Fund limits:
        </span>
        {data.statutoryGauges.map((gauge) => (
          <div
            key={gauge.id}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--md-sys-color-surface-container-low)] px-3 py-1 text-xs"
            title={gauge.note}
          >
            <span className="font-medium text-[var(--md-sys-color-on-surface)]">{gauge.label}</span>
            <span className="font-mono tabular-nums font-semibold text-[var(--md-sys-color-primary)]">
              {gauge.actualPct.toFixed(1)}%
            </span>
            <GaugeStatusPill status={gauge.status} />
          </div>
        ))}
      </section>

      {/* Compact 1-line demo tip */}
      {laptopLine && (
        <div className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-info-container)]/40 px-4 py-2.5 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-xs text-[var(--md-sys-color-on-surface)]">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--md-sys-color-info)]" />
            <span>
              Try cutting the laptop budget from PHP 80,000 to PHP 65,000 to see voucher DV-2026-014 flag automatically.
            </span>
          </p>
          <button
            type="button"
            onClick={() => openAmendModal(laptopLine)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-3.5 text-xs font-medium text-white hover:opacity-90"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit laptop budget
          </button>
        </div>
      )}

      {/* Post-update banner */}
      {impactBanner && (
        <div className="rounded-2xl border border-[var(--md-sys-color-error)]/25 bg-[var(--md-sys-color-error-container)] p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--md-sys-color-error)]">
                <AlertTriangle className="h-4 w-4" />
                <span>Budget updated: {impactBanner.lineName}</span>
              </div>
              <p className="text-xs text-[var(--md-sys-color-on-error-container)]">
                Changed from {formatPHP(impactBanner.oldAmount)} to{" "}
                {formatPHP(impactBanner.newAmount)} ({impactBanner.ordinanceRef}).{" "}
                {impactBanner.impactedVouchers.length > 0
                  ? `${impactBanner.impactedVouchers.length} voucher(s) flagged below.`
                  : "No pending vouchers affected."}
              </p>
            </div>
            <Link
              href="/ledger"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] px-4 text-xs font-medium text-[var(--md-sys-color-error)] hover:opacity-90"
            >
              See changes
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void fetchVouchers()} />}

      {/* Pending vouchers table (above the fold) */}
      <section className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
              Pending vouchers
            </h2>
            <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
              Select a row to see why it passed or was flagged.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 font-medium text-[var(--md-sys-color-on-primary-container)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {data.vouchers.length - flaggedVoucherCount} OK
            </span>
            {flaggedVoucherCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-error-container)] px-2.5 py-0.5 font-medium text-[var(--md-sys-color-on-error-container)]">
                <AlertTriangle className="h-3.5 w-3.5" />
                {flaggedVoucherCount} flagged
              </span>
            )}
          </div>
        </div>

        <div className="divide-y divide-[var(--md-sys-color-outline-variant)]/50 md:hidden">
          {data.vouchers.map((voucher) => {
            const isExpanded = expandedVoucherId === voucher.id;
            const isFlagged = voucher.checkStatus && voucher.checkStatus !== "PASS";
            const isStale =
              voucher.currentBudgetVersion !== undefined &&
              voucher.citedBudgetVersion !== voucher.currentBudgetVersion;
            const remaining = voucher.remainingAfter ?? 0;

            return (
              <div
                key={voucher.id}
                className={`p-4 ${
                  isFlagged ? "bg-[var(--md-sys-color-error-container)]/30" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedVoucherId(isExpanded ? null : voucher.id)}
                  className="w-full text-left"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                        {voucher.refNo}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold leading-snug text-[var(--md-sys-color-on-surface)]">
                        {voucher.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                        {voucher.payeeLabel}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <VoucherStatusPill status={voucher.checkStatus} />
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[var(--md-sys-color-surface-container-low)] px-3 py-2 text-xs">
                    <div>
                      <p className="text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                        Amount
                      </p>
                      <p className="font-mono tabular-nums font-semibold text-[var(--md-sys-color-on-surface)]">
                        {formatPHP(voucher.amount)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                        Left
                      </p>
                      <p
                        className={`font-mono tabular-nums font-semibold ${
                          remaining < 0
                            ? "text-[var(--md-sys-color-error)]"
                            : "text-[var(--md-sys-color-primary)]"
                        }`}
                      >
                        {formatPHP(remaining)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                    <span className="truncate">
                      {voucher.budgetLineName ?? voucher.budgetLineCode}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          isStale
                            ? "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
                            : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                        }`}
                      >
                        v{voucher.citedBudgetVersion} to v
                        {voucher.currentBudgetVersion ?? voucher.citedBudgetVersion}
                      </span>
                      <span className="font-medium text-[var(--md-sys-color-primary)]">
                        {isExpanded ? "Hide" : "View"}
                      </span>
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="mt-3 space-y-2 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-3 text-xs">
                    <p className="font-semibold text-[var(--md-sys-color-on-surface)]">
                      Why this voucher got this status
                    </p>
                    <ul className="space-y-1 text-[var(--md-sys-color-on-surface-variant)]">
                      {(
                        voucher.checkReasons ?? [
                          "This voucher matches the current approved budget.",
                        ]
                      ).map((reason, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span
                            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                              isFlagged
                                ? "bg-[var(--md-sys-color-error)]"
                                : "bg-[var(--md-sys-color-primary)]"
                            }`}
                          />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[var(--md-sys-color-on-surface-variant)]">
                      Submitted by{" "}
                      <strong className="text-[var(--md-sys-color-on-surface)]">
                        {voucher.submittedByRole}
                      </strong>
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                <th className="px-4 py-2.5">Ref</th>
                <th className="px-4 py-2.5">Item</th>
                <th className="px-4 py-2.5">Budget line</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5">Version</th>
                <th className="px-4 py-2.5 text-right">Left</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--md-sys-color-outline-variant)]/50">
              {data.vouchers.map((voucher) => {
                const isExpanded = expandedVoucherId === voucher.id;
                const isFlagged = voucher.checkStatus && voucher.checkStatus !== "PASS";
                const isStale =
                  voucher.currentBudgetVersion !== undefined &&
                  voucher.citedBudgetVersion !== voucher.currentBudgetVersion;
                const remaining = voucher.remainingAfter ?? 0;

                return (
                  <React.Fragment key={voucher.id}>
                    <tr
                      onClick={() =>
                        setExpandedVoucherId(isExpanded ? null : voucher.id)
                      }
                      className={`cursor-pointer transition-colors ${
                        isFlagged
                          ? "bg-[var(--md-sys-color-error-container)]/35 hover:bg-[var(--md-sys-color-error-container)]/55"
                          : "hover:bg-[var(--md-sys-color-surface-container-low)]"
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[var(--md-sys-color-primary)]">
                        {voucher.refNo}
                      </td>
                      <td className="max-w-[220px] px-4 py-2.5">
                        <p className="font-semibold text-[var(--md-sys-color-on-surface)]">
                          {voucher.title}
                        </p>
                        <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                          {voucher.payeeLabel}
                        </p>
                      </td>
                      <td className="max-w-[180px] px-4 py-2.5">
                        <p className="truncate font-medium text-[var(--md-sys-color-on-surface)]">
                          {voucher.budgetLineName ?? voucher.budgetLineCode}
                        </p>
                        <span className="font-mono text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                          {voucher.budgetLineCode ?? voucher.budgetLineId}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[11px] font-semibold whitespace-nowrap text-[var(--md-sys-color-on-surface)]">
                        {formatPHP(voucher.amount)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            isStale
                              ? "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
                              : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                          }`}
                        >
                          v{voucher.citedBudgetVersion} to v
                          {voucher.currentBudgetVersion ?? voucher.citedBudgetVersion}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono tabular-nums text-[11px] font-semibold whitespace-nowrap ${
                          remaining < 0
                            ? "text-[var(--md-sys-color-error)]"
                            : "text-[var(--md-sys-color-primary)]"
                        }`}
                      >
                        {formatPHP(remaining)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <VoucherStatusPill status={voucher.checkStatus} />
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedVoucherId(isExpanded ? null : voucher.id);
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                        >
                          {isExpanded ? (
                            <>
                              Hide <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              View <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr
                        className={
                          isFlagged
                            ? "bg-[var(--md-sys-color-error-container)]/45"
                            : "bg-[var(--md-sys-color-surface-container-low)]"
                        }
                      >
                        <td colSpan={8} className="px-5 py-4">
                          <div className="space-y-2.5">
                            <p className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                              Why this voucher got this status
                            </p>
                            <ul className="space-y-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                              {(
                                voucher.checkReasons ?? [
                                  "This voucher matches the current approved budget.",
                                ]
                              ).map((reason, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span
                                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                      isFlagged
                                        ? "bg-[var(--md-sys-color-error)]"
                                        : "bg-[var(--md-sys-color-primary)]"
                                    }`}
                                  />
                                  <span>{reason}</span>
                                </li>
                              ))}
                            </ul>
                            <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                              Submitted by:{" "}
                              <strong className="text-[var(--md-sys-color-on-surface)]">
                                {voucher.submittedByRole}
                              </strong>
                            </p>
                            <details className="pt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                              <summary className="cursor-pointer font-medium text-[var(--md-sys-color-primary)]">
                                Technical details
                              </summary>
                              <div className="mt-2 rounded-xl bg-[var(--md-sys-color-surface-container-lowest)] p-3 font-mono text-[11px] space-y-1">
                                <p>
                                  Cited stamp: {truncateHash(voucher.citedBudgetHash, 10, 8)}
                                </p>
                                <p>
                                  Live stamp: {truncateHash(voucher.currentBudgetHash, 10, 8)}
                                </p>
                              </div>
                            </details>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Budget lines table */}
      <section className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
        <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 px-5 py-3.5">
          <Wallet className="h-4 w-4 text-[var(--md-sys-color-primary)]" />
          <div>
            <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
              Budget lines (2026)
            </h2>
            <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
              Editing a line saves a new version and re-checks pending vouchers.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[var(--md-sys-color-outline-variant)]/50 md:hidden">
          {data.budgetLines.map((line) => {
            const changed = line.allocatedAmount !== line.originalAmount;
            const usedPct =
              line.allocatedAmount > 0
                ? Math.min(100, Math.round((line.spentAmount / line.allocatedAmount) * 100))
                : 0;
            return (
              <div
                key={line.id}
                className={`space-y-2.5 p-4 ${
                  line.id === "BL-CO-01" || line.code === "BL-CO-01"
                    ? "bg-[var(--md-sys-color-info-container)]/25"
                    : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                        {line.code}
                      </span>
                      <CategoryTag category={line.category} />
                      <span className="rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                        v{line.version}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold leading-snug text-[var(--md-sys-color-on-surface)]">
                      {line.name}
                    </p>
                    <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                      {line.ordinanceRef}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAmendModal(line)}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-primary)]"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                      Budget
                    </span>
                    <p
                      className={`font-mono tabular-nums font-bold ${
                        changed
                          ? "text-[var(--md-sys-color-tertiary)]"
                          : "text-[var(--md-sys-color-on-surface)]"
                      }`}
                    >
                      {formatPHP(line.allocatedAmount)}
                    </p>
                    {changed && (
                      <p className="font-mono text-[10px] text-[var(--md-sys-color-on-surface-variant)] line-through">
                        {formatPHP(line.originalAmount)}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                      Spent ({usedPct}%)
                    </span>
                    <p className="font-mono tabular-nums font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                      {formatPHP(line.spentAmount)}
                    </p>
                  </div>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-container-high)]">
                  <div
                    className="h-full rounded-full bg-[var(--md-sys-color-primary)]"
                    style={{ width: `${usedPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Group</th>
                <th className="px-4 py-2.5">Item</th>
                <th className="px-4 py-2.5 text-right">Budget</th>
                <th className="px-4 py-2.5 text-right">Spent</th>
                <th className="px-4 py-2.5">Ver.</th>
                <th className="px-4 py-2.5 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--md-sys-color-outline-variant)]/50">
              {data.budgetLines.map((line) => {
                const changed = line.allocatedAmount !== line.originalAmount;
                return (
                  <tr
                    key={line.id}
                    className={`transition-colors hover:bg-[var(--md-sys-color-surface-container-low)] ${
                      line.id === "BL-CO-01" || line.code === "BL-CO-01"
                        ? "bg-[var(--md-sys-color-info-container)]/25"
                        : ""
                    }`}
                  >
                    <td className="px-4 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[var(--md-sys-color-primary)]">
                      {line.code}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <CategoryTag category={line.category} />
                    </td>
                    <td className="max-w-[280px] px-4 py-2.5">
                      <p className="font-medium leading-snug text-[var(--md-sys-color-on-surface)]">
                        {line.name}
                      </p>
                      <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        {line.ordinanceRef}
                      </p>
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono tabular-nums whitespace-nowrap ${
                        changed
                          ? "text-[var(--md-sys-color-tertiary)]"
                          : "text-[var(--md-sys-color-on-surface)]"
                      }`}
                    >
                      <span className="font-bold">{formatPHP(line.allocatedAmount)}</span>
                      {changed && (
                        <p className="text-[10px] font-normal text-[var(--md-sys-color-on-surface-variant)] line-through">
                          {formatPHP(line.originalAmount)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums whitespace-nowrap text-[var(--md-sys-color-on-surface-variant)]">
                      {formatPHP(line.spentAmount)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                          line.version > 1
                            ? "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
                            : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                        }`}
                      >
                        v{line.version}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openAmendModal(line)}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-primary)] hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-primary)] hover:text-white"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Edit budget modal */}
      <Modal
        open={Boolean(amendTarget)}
        onClose={() => setAmendTarget(null)}
        title="Edit budget"
        subtitle={amendTarget?.name}
      >
        {amendTarget && (
          <form onSubmit={handleSubmitAmend} className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3.5 text-xs">
              <div>
                <p className="text-[var(--md-sys-color-on-surface-variant)]">
                  Current (v{amendTarget.version})
                </p>
                <p className="font-mono tabular-nums mt-0.5 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                  {formatPHP(amendTarget.allocatedAmount)}
                </p>
              </div>
              <div>
                <p className="text-[var(--md-sys-color-on-surface-variant)]">Already spent</p>
                <p className="font-mono tabular-nums mt-0.5 text-sm font-bold text-[var(--md-sys-color-on-surface-variant)]">
                  {formatPHP(amendTarget.spentAmount)}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="amend-amount"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  New amount (PHP)
                </label>
                {(amendTarget.id === "BL-CO-01" || amendTarget.code === "BL-CO-01") && (
                  <button
                    type="button"
                    onClick={() => setAmendAmount("65000")}
                    className="rounded-full bg-[var(--md-sys-color-info-container)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--md-sys-color-info)] hover:opacity-90"
                  >
                    Use 65,000
                  </button>
                )}
              </div>
              <input
                id="amend-amount"
                type="number"
                step="0.01"
                min="0"
                required
                value={amendAmount}
                onChange={(e) => setAmendAmount(e.target.value)}
                className="font-mono tabular-nums mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3.5 py-2.5 text-sm font-semibold text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="amend-ordinance"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  Ordinance reference
                </label>
                <input
                  id="amend-ordinance"
                  type="text"
                  required
                  value={amendOrdinance}
                  onChange={(e) => setAmendOrdinance(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="amend-role"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  Updated by
                </label>
                <input
                  id="amend-role"
                  type="text"
                  required
                  value={amendRole}
                  onChange={(e) => setAmendRole(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="amend-reason"
                className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
              >
                Reason
              </label>
              <textarea
                id="amend-reason"
                rows={3}
                required
                value={amendReason}
                onChange={(e) => setAmendReason(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAmendTarget(null)}
                className="h-9 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-4 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-low)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={amending}
                className="h-9 rounded-full bg-[var(--md-sys-color-primary)] px-5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                {amending ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* New voucher modal */}
      <Modal
        open={newVoucherOpen}
        onClose={() => setNewVoucherOpen(false)}
        title="New voucher"
        subtitle="Automatically checked against the selected budget line."
      >
        <form onSubmit={handleCreateVoucher} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="v-ref"
                className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
              >
                Reference no.
              </label>
              <input
                id="v-ref"
                type="text"
                required
                value={vRefNo}
                onChange={(e) => setVRefNo(e.target.value)}
                className="font-mono mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="v-amount"
                className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
              >
                Amount (PHP)
              </label>
              <input
                id="v-amount"
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="15000"
                value={vAmount}
                onChange={(e) => setVAmount(e.target.value)}
                className="font-mono tabular-nums mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="v-title"
              className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
            >
              Description
            </label>
            <input
              id="v-title"
              type="text"
              required
              placeholder="Fuel for rescue vehicle"
              value={vTitle}
              onChange={(e) => setVTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="v-payee"
                className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
              >
                Supplier or office
              </label>
              <input
                id="v-payee"
                type="text"
                required
                placeholder="Metro Fuel Depot"
                value={vPayee}
                onChange={(e) => setVPayee(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="v-role"
                className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
              >
                Submitted by
              </label>
              <input
                id="v-role"
                type="text"
                required
                value={vRole}
                onChange={(e) => setVRole(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="v-line"
              className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
            >
              Budget line
            </label>
            <select
              id="v-line"
              value={vLineId}
              onChange={(e) => setVLineId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
            >
              {data.budgetLines.map((line) => (
                <option key={line.id} value={line.id}>
                  {line.name} ({formatPHP(line.allocatedAmount - line.spentAmount)} left)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewVoucherOpen(false)}
              className="h-9 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-4 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-low)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingVoucher}
              className="h-9 rounded-full bg-[var(--md-sys-color-primary)] px-5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {creatingVoucher ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
