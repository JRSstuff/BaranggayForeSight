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

  // Banner highlighting impacted vouchers after amendment
  const [impactBanner, setImpactBanner] = useState<{
    lineCode: string;
    lineName: string;
    oldAmount: number;
    newAmount: number;
    ordinanceRef: string;
    docCode: string;
    impactedVouchers: Voucher[];
  } | null>(null);

  // Amend modal state
  const [amendTarget, setAmendTarget] = useState<BudgetLine | null>(null);
  const [amendAmount, setAmendAmount] = useState<string>("");
  const [amendOrdinance, setAmendOrdinance] = useState<string>("Supp. Ord. No. 02 S. 2026");
  const [amendReason, setAmendReason] = useState<string>("");
  const [amendRole, setAmendRole] = useState<string>("Sangguniang Barangay");
  const [amending, setAmending] = useState(false);

  // New voucher modal state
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
        throw new Error(json.error ?? "Failed to load budget lines and vouchers.");
      }
      setData(json.data);
      if (json.data.budgetLines.length > 0 && !vLineId) {
        setVLineId(json.data.budgetLines[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load vouchers.");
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
        ? "Realignment to augment emergency health & BDRRMF response supplies"
        : "Supplemental budget reallocation approved during council session"
    );
    setAmendRole("Sangguniang Barangay");
  };

  const handleSubmitAmend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amendTarget) return;
    const numericAmount = Number(amendAmount);
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      notify("Enter a valid non-negative peso allocation.", "error");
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
        throw new Error(json.error ?? "Failed to amend budget line.");
      }

      setImpactBanner({
        lineCode: `${amendTarget.id} (${amendTarget.code})`,
        lineName: amendTarget.name,
        oldAmount,
        newAmount: numericAmount,
        ordinanceRef: amendOrdinance.trim(),
        docCode: json.data.amendmentDoc.docCode,
        impactedVouchers: json.data.impactedVouchers,
      });

      if (json.data.impactedVouchers.length > 0) {
        setExpandedVoucherId(json.data.impactedVouchers[0].id);
        notify(
          `Amended ${amendTarget.code}. ${json.data.impactedVouchers.length} voucher(s) flagged!`,
          "warning"
        );
      } else {
        notify(`Amended ${amendTarget.code} and anchored to SHA-256 ledger.`, "success");
      }

      setAmendTarget(null);
      await fetchVouchers();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Amendment failed.", "error");
    } finally {
      setAmending(false);
    }
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(vAmount);
    if (!vRefNo.trim() || !vTitle.trim() || !vPayee.trim() || !vLineId) {
      notify("Please fill out all required voucher fields.", "error");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      notify("Voucher amount must be greater than zero.", "error");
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
        throw new Error(json.error ?? "Failed to log voucher.");
      }

      notify(
        `Logged ${json.data.refNo} (${json.data.checkStatus ?? "CHECKED"}).`,
        json.data.checkStatus === "PASS" ? "success" : "warning"
      );
      setNewVoucherOpen(false);
      setVTitle("");
      setVPayee("");
      setVAmount("");
      setVRefNo(`DV-2026-0${Math.floor(20 + Math.random() * 70)}`);
      await fetchVouchers();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not create voucher.", "error");
    } finally {
      setCreatingVoucher(false);
    }
  };

  if (loading && !data) {
    return <LoadingPanel label="Cross-checking pending vouchers against active budget hashes…" />;
  }

  if (error && !data) {
    return <ErrorBanner message={error} onRetry={() => void fetchVouchers()} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="No budget records found"
        description="Reset demo data or retry loading budget lines and vouchers."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Budget vs. Voucher Cross-Checker
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Live hash-bound verification linking every disbursement voucher to its exact ordinance version.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchVouchers()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setNewVoucherOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1B3B5C]"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Voucher / PR
          </button>
        </div>
      </div>

      {/* Subtle Core Demo Flow Banner (amber-free crisp slate/navy) */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 rounded-lg bg-[#EFF6FF] p-1.5 text-[#1D4ED8]">
            <Sparkles className="h-4 w-4" />
          </span>
          <p className="text-xs leading-relaxed text-[#0F172A]">
            <span className="font-bold">Core Demo Flow:</span> Amend{" "}
            <span className="font-mono font-semibold text-[#0F2942]">BL-CO-01 (Laptop)</span>{" "}
            from <span className="font-mono font-semibold">₱80,000</span> to{" "}
            <span className="font-mono font-semibold">₱65,000</span> to watch{" "}
            <span className="font-mono font-semibold text-[#0F2942]">DV-2026-014</span>{" "}
            instantly flip to <span className="font-semibold text-[#B91C1C]">STALE BUDGET &amp; OVERDRAFT</span>.
          </p>
        </div>
        {data.budgetLines.find((b) => b.id === "BL-CO-01" || b.code === "BL-CO-01") && (
          <button
            type="button"
            onClick={() => {
              const laptop = data.budgetLines.find(
                (b) => b.id === "BL-CO-01" || b.code === "BL-CO-01"
              );
              if (laptop) openAmendModal(laptop);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#0F2942] bg-[#0F2942] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3B5C]"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Amend BL-CO-01
          </button>
        )}
      </div>

      {/* Post-Amendment Impact Callout */}
      {impactBanner && (
        <div className="rounded-xl border border-red-200 bg-[#FEF2F2] p-4 shadow-xs">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-[#B91C1C]">
                <AlertTriangle className="h-4 w-4" />
                <span>
                  Supplemental Amendment Logged ({impactBanner.docCode}) — {impactBanner.lineCode} Updated
                </span>
              </div>
              <p className="text-xs text-[#7F1D1D]">
                <strong>{impactBanner.lineName}</strong> changed from{" "}
                <span className="font-mono font-semibold">{formatPHP(impactBanner.oldAmount)}</span>{" "}
                to{" "}
                <span className="font-mono font-semibold">{formatPHP(impactBanner.newAmount)}</span>{" "}
                under <strong>{impactBanner.ordinanceRef}</strong>.{" "}
                {impactBanner.impactedVouchers.length > 0
                  ? `${impactBanner.impactedVouchers.length} pending voucher(s) automatically flagged:`
                  : "No pending vouchers were invalidated by this amendment."}
              </p>
              {impactBanner.impactedVouchers.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {impactBanner.impactedVouchers.map((v) => (
                    <span
                      key={v.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B91C1C]"
                    >
                      {v.refNo} · {v.checkStatus ?? "FLAGGED"}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <Link
              href="/ledger"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-red-50"
            >
              View v1/v2 Diff in Ledger
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void fetchVouchers()} />}

      {/* 4 Statutory Ratio Gauges */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.statutoryGauges.map((gauge) => {
          const barColor =
            gauge.status === "PASS"
              ? "bg-[#0F766E]"
              : gauge.status === "WARN"
              ? "bg-[#B45309]"
              : "bg-[#B91C1C]";
          return (
            <div
              key={gauge.id}
              className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-xs font-bold text-[#0F172A]">{gauge.label}</h2>
                <GaugeStatusPill status={gauge.status} />
              </div>
              <div className="mt-3 flex flex-col gap-0.5">
                <span className="font-mono tabular-nums text-2xl font-bold text-[#0F172A]">
                  {gauge.actualPct.toFixed(1)}%
                </span>
                <span className="text-[11px] font-medium text-[#64748B]">
                  {gauge.targetRule}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${barColor}`}
                  style={{ width: `${Math.max(3, Math.min(100, gauge.actualPct))}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-[#475569]">{gauge.note}</p>
            </div>
          );
        })}
      </section>

      {/* Pending Vouchers Table */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Pending Vouchers Cross-Check
            </h2>
            <p className="text-xs text-[#64748B]">
              Click any row to inspect exact staleness or overdraft reasoning. Advisory only — never blocks signing.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 font-semibold text-[#0F766E]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {data.vouchers.length - flaggedVoucherCount} Clear
            </span>
            {flaggedVoucherCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-[#FEF2F2] px-2.5 py-0.5 font-semibold text-[#B91C1C]">
                <AlertTriangle className="h-3.5 w-3.5" />
                {flaggedVoucherCount} Flagged
              </span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
                <th className="px-3 py-2.5">Ref</th>
                <th className="px-3 py-2.5">Particulars / Payee</th>
                <th className="px-3 py-2.5">Budget Line</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
                <th className="px-3 py-2.5">Version</th>
                <th className="px-3 py-2.5 text-right">Remaining</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Info</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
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
                          ? "bg-[#FEF2F2]/40 hover:bg-[#FEF2F2]/70"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-3 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[#0F2942]">
                        {voucher.refNo}
                      </td>
                      <td className="max-w-[200px] px-3 py-2.5">
                        <p className="font-semibold text-[#0F172A]">{voucher.title}</p>
                        <p className="text-[11px] text-[#64748B]">{voucher.payeeLabel}</p>
                      </td>
                      <td className="max-w-[175px] px-3 py-2.5">
                        <span className="font-mono rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-medium text-[#0F2942]">
                          {voucher.budgetLineCode ?? voucher.budgetLineId}
                        </span>
                        <p className="mt-0.5 line-clamp-2 text-[10px] leading-tight text-[#64748B]">
                          {voucher.budgetLineName ?? "—"}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[11px] font-semibold whitespace-nowrap text-[#0F172A]">
                        {formatPHP(voucher.amount)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 font-mono text-[10px]">
                          <span
                            className={`rounded px-1.5 py-0.5 font-semibold ${
                              isStale
                                ? "border border-amber-300 bg-[#FFFBEB] text-[#B45309]"
                                : "border border-slate-200 bg-slate-100 text-[#475569]"
                            }`}
                          >
                            v{voucher.citedBudgetVersion}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="rounded border border-emerald-200 bg-[#ECFDF5] px-1.5 py-0.5 font-semibold text-[#0F766E]">
                            v{voucher.currentBudgetVersion ?? voucher.citedBudgetVersion}
                          </span>
                        </div>
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono tabular-nums text-[11px] font-semibold whitespace-nowrap ${
                          remaining < 0 ? "text-[#B91C1C]" : "text-[#0F766E]"
                        }`}
                      >
                        {formatPHP(remaining)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <VoucherStatusPill status={voucher.checkStatus} />
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedVoucherId(isExpanded ? null : voucher.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-[10px] font-medium text-[#475569] hover:text-[#0F172A]"
                        >
                          {isExpanded ? (
                            <>
                              Hide <ChevronUp className="h-3 w-3" />
                            </>
                          ) : (
                            <>
                              View <ChevronDown className="h-3 w-3" />
                            </>
                          )}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className={isFlagged ? "bg-[#FEF2F2]/60" : "bg-[#F8FAFC]"}>
                        <td colSpan={8} className="px-5 py-3.5">
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div>
                              <p className="text-[11px] font-bold tracking-wide text-[#0F172A] uppercase">
                                Cross-Check Reasoning
                              </p>
                              <ul className="mt-1.5 space-y-1 text-xs text-[#334155]">
                                {(voucher.checkReasons ?? ["Voucher matches active ordinance allocation and hash."]).map(
                                  (reason, idx) => (
                                    <li key={idx} className="flex items-start gap-2">
                                      <span
                                        className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                          isFlagged ? "bg-[#B91C1C]" : "bg-[#0F766E]"
                                        }`}
                                      />
                                      <span>{reason}</span>
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                            <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 font-mono text-[11px]">
                              <div className="flex justify-between gap-2">
                                <span className="text-[#64748B]">Cited Hash:</span>
                                <span className="text-[#0F172A]">
                                  {truncateHash(voucher.citedBudgetHash, 10, 8)}
                                </span>
                              </div>
                              <div className="mt-1 flex justify-between gap-2">
                                <span className="text-[#64748B]">Live Hash:</span>
                                <span
                                  className={
                                    voucher.citedBudgetHash === voucher.currentBudgetHash
                                      ? "text-[#0F766E]"
                                      : "font-semibold text-[#B91C1C]"
                                  }
                                >
                                  {truncateHash(voucher.currentBudgetHash, 10, 8)}
                                </span>
                              </div>
                              <div className="mt-1 flex justify-between gap-2">
                                <span className="text-[#64748B]">Submitted By:</span>
                                <span className="font-sans text-[#0F172A]">
                                  {voucher.submittedByRole}
                                </span>
                              </div>
                            </div>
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

      {/* Active Budget Lines Table */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#0F2942]" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Active Budget Lines (CY 2026)
              </h2>
              <p className="text-xs text-[#64748B]">
                Every amendment increments the version, updates the active SHA-256 hash, and logs a supplemental ordinance entry.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold tracking-wide text-[#64748B] uppercase">
                <th className="px-4 py-3">Account Code</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Budget Line Name</th>
                <th className="px-4 py-3 text-right">Original</th>
                <th className="px-4 py-3 text-right">Current Allocation</th>
                <th className="px-4 py-3 text-right">Spent</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Active Hash</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.budgetLines.map((line) => {
                const changed = line.allocatedAmount !== line.originalAmount;
                return (
                  <tr
                    key={line.id}
                    className={`transition-colors hover:bg-slate-50 ${
                      line.id === "BL-CO-01" || line.code === "BL-CO-01"
                        ? "bg-[#EFF6FF]/35"
                        : ""
                    }`}
                  >
                    <td className="px-4 py-3.5 font-mono font-semibold whitespace-nowrap text-[#0F2942]">
                      <span>{line.code}</span>
                      <p className="text-[10px] font-medium text-[#64748B]">{line.id}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <CategoryTag category={line.category} />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#0F172A]">{line.name}</p>
                      <p className="text-[11px] text-[#64748B]">{line.ordinanceRef}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums whitespace-nowrap text-[#64748B]">
                      {formatPHP(line.originalAmount)}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                        changed ? "text-[#B45309]" : "text-[#0F172A]"
                      }`}
                    >
                      {formatPHP(line.allocatedAmount)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums whitespace-nowrap text-[#475569]">
                      {formatPHP(line.spentAmount)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`font-mono rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          line.version > 1
                            ? "border-amber-200 bg-[#FFFBEB] text-[#B45309]"
                            : "border-slate-200 bg-slate-100 text-[#475569]"
                        }`}
                      >
                        v{line.version}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] whitespace-nowrap text-[#64748B]">
                      {truncateHash(line.activeHash, 8, 6)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openAmendModal(line)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2942] transition-colors hover:border-[#0F2942] hover:bg-[#0F2942] hover:text-white"
                      >
                        <Edit3 className="h-3 w-3" />
                        Amend
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Supplemental Budget Amendment Modal */}
      <Modal
        open={Boolean(amendTarget)}
        onClose={() => setAmendTarget(null)}
        title={`Amend Budget Line — ${amendTarget ? `${amendTarget.id} (${amendTarget.code})` : ""}`}
        subtitle={amendTarget?.name}
      >
        {amendTarget && (
          <form onSubmit={handleSubmitAmend} className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
              <div>
                <p className="text-[#64748B]">Current Allocation (v{amendTarget.version})</p>
                <p className="font-mono tabular-nums mt-0.5 text-sm font-bold text-[#0F172A]">
                  {formatPHP(amendTarget.allocatedAmount)}
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Already Spent</p>
                <p className="font-mono tabular-nums mt-0.5 text-sm font-bold text-[#475569]">
                  {formatPHP(amendTarget.spentAmount)}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="amend-amount"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  New Allocated Amount (PHP)
                </label>
                {(amendTarget.id === "BL-CO-01" || amendTarget.code === "BL-CO-01") && (
                  <button
                    type="button"
                    onClick={() => setAmendAmount("65000")}
                    className="rounded-full border border-[#0F2942]/20 bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8] hover:bg-blue-100"
                  >
                    ₱65,000 demo cut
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
                className="font-mono tabular-nums mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="amend-ordinance"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Ordinance Reference
                </label>
                <input
                  id="amend-ordinance"
                  type="text"
                  required
                  value={amendOrdinance}
                  onChange={(e) => setAmendOrdinance(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="amend-role"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Updated By Role
                </label>
                <input
                  id="amend-role"
                  type="text"
                  required
                  value={amendRole}
                  onChange={(e) => setAmendRole(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="amend-reason"
                className="text-xs font-semibold text-[#0F172A]"
              >
                Justification / Realignment Note
              </label>
              <textarea
                id="amend-reason"
                rows={3}
                required
                value={amendReason}
                onChange={(e) => setAmendReason(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAmendTarget(null)}
                className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={amending}
                className="rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5C] disabled:opacity-60"
              >
                {amending ? "Recording Amendment…" : "Save Amendment & Re-Check Vouchers"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Log New Voucher Modal */}
      <Modal
        open={newVoucherOpen}
        onClose={() => setNewVoucherOpen(false)}
        title="Log Disbursement Voucher / PR"
        subtitle="Automatically binds to the selected budget line's active version and SHA-256 hash."
      >
        <form onSubmit={handleCreateVoucher} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="v-ref" className="text-xs font-semibold text-[#0F172A]">
                Reference No.
              </label>
              <input
                id="v-ref"
                type="text"
                required
                value={vRefNo}
                onChange={(e) => setVRefNo(e.target.value)}
                className="font-mono mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="v-amount" className="text-xs font-semibold text-[#0F172A]">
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
                className="font-mono tabular-nums mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="v-title" className="text-xs font-semibold text-[#0F172A]">
              Voucher Particulars / Title
            </label>
            <input
              id="v-title"
              type="text"
              required
              placeholder="e.g. Fuel & Oil for Barangay Rescue Vehicle"
              value={vTitle}
              onChange={(e) => setVTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="v-payee" className="text-xs font-semibold text-[#0F172A]">
                Payee Label (non-PII role/vendor)
              </label>
              <input
                id="v-payee"
                type="text"
                required
                placeholder="e.g. CDO Metro Fuel Depot"
                value={vPayee}
                onChange={(e) => setVPayee(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="v-role" className="text-xs font-semibold text-[#0F172A]">
                Submitted By Role
              </label>
              <input
                id="v-role"
                type="text"
                required
                value={vRole}
                onChange={(e) => setVRole(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="v-line" className="text-xs font-semibold text-[#0F172A]">
              Charge Against Budget Line
            </label>
            <select
              id="v-line"
              value={vLineId}
              onChange={(e) => setVLineId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F2942] focus:outline-none"
            >
              {data.budgetLines.map((line) => (
                <option key={line.id} value={line.id}>
                  {line.code} — {line.name} ({formatPHP(line.allocatedAmount - line.spentAmount)} avail, v{line.version})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setNewVoucherOpen(false)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingVoucher}
              className="rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5C] disabled:opacity-60"
            >
              {creatingVoucher ? "Checking & Logging…" : "Log Voucher"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
