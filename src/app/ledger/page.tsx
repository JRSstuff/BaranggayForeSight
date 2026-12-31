"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  LockKeyhole,
  RefreshCw,
  RotateCcw,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useOffline } from "@/components/OfflineContext";
import {
  ChainStatusBadge,
  EmptyState,
  ErrorBanner,
  LoadingPanel,
  Modal,
  formatDateTime,
  truncateHash,
} from "@/components/StatusPrimitives";
import type {
  ApiResponse,
  LedgerDocument,
  LedgerVerificationResult,
} from "@/lib/types";

interface LedgerPayload {
  documents: LedgerDocument[];
  verification: LedgerVerificationResult;
}

interface TamperDemoPayload {
  docId: string;
  action: "tamper" | "restore";
  verification: LedgerVerificationResult;
}

function prettyJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

function parseJsonObject(raw: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

export default function LedgerPage() {
  const { refreshEpoch, notify } = useOffline();
  const [data, setData] = useState<LedgerPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [tampering, setTampering] = useState(false);

  const [inspectedDocId, setInspectedDocId] = useState<string | null>(null);
  const [diffDocId, setDiffDocId] = useState<string | null>(null);

  const fetchLedger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ledger", { cache: "no-store" });
      const json = (await res.json()) as ApiResponse<LedgerPayload>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Failed to load ledger documents.");
      }
      setData(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load ledger.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLedger();
  }, [fetchLedger, refreshEpoch]);

  const verificationMap = useMemo(() => {
    const map = new Map<string, LedgerVerificationResult["results"][number]>();
    if (!data) return map;
    for (const r of data.verification.results) {
      map.set(r.id, r);
    }
    return map;
  }, [data]);

  const versionedAmendments = useMemo(() => {
    if (!data) return [];
    return data.documents.filter(
      (doc) => doc.parentId !== null || doc.docType === "SUPPLEMENTAL_BUDGET"
    );
  }, [data]);

  const activeDiffPair = useMemo(() => {
    if (!data || versionedAmendments.length === 0) return null;
    const latestSupplemental = [...versionedAmendments]
      .reverse()
      .find((d) => d.docType === "SUPPLEMENTAL_BUDGET");
    const child =
      versionedAmendments.find((d) => d.id === diffDocId) ??
      latestSupplemental ??
      versionedAmendments[versionedAmendments.length - 1];
    const parent = child.parentId
      ? data.documents.find((d) => d.id === child.parentId) ?? null
      : data.documents.find((d) => d.docType === "ORDINANCE") ?? null;
    return { parent, child };
  }, [data, versionedAmendments, diffDocId]);

  const inspectedDoc = useMemo(() => {
    if (!data || !inspectedDocId) return null;
    return data.documents.find((d) => d.id === inspectedDocId) ?? null;
  }, [data, inspectedDocId]);

  const inspectedResult = inspectedDoc ? verificationMap.get(inspectedDoc.id) : undefined;

  const handleVerifyChain = async (docId?: string) => {
    setVerifying(true);
    try {
      const res = await fetch("/api/ledger/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(docId ? { docId } : {}),
      });
      const json = (await res.json()) as ApiResponse<LedgerVerificationResult>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Verification failed.");
      }
      await fetchLedger();
      if (docId) {
        setInspectedDocId(docId);
      }
      notify(
        json.data.chainValid
          ? `Verified ${json.data.verifiedCount}/${json.data.totalCount} records — hash chain intact.`
          : `Tamper detected! Only ${json.data.verifiedCount}/${json.data.totalCount} records passed SHA-256 verification.`,
        json.data.chainValid ? "success" : "error"
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not verify chain.", "error");
    } finally {
      setVerifying(false);
    }
  };

  const handleTamperDemo = async (action: "tamper" | "restore", targetId?: string) => {
    setTampering(true);
    try {
      const res = await fetch("/api/ledger/tamper-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ...(targetId ? { docId: targetId } : {}),
        }),
      });
      const json = (await res.json()) as ApiResponse<TamperDemoPayload>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Tamper demo action failed.");
      }
      await fetchLedger();
      if (action === "tamper") {
        notify(
          "Simulated unlogged edit! Recomputed SHA-256 no longer matches stored hash.",
          "error"
        );
      } else {
        notify("Original record restored — SHA-256 hash chain verified again.", "success");
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Tamper action failed.", "error");
    } finally {
      setTampering(false);
    }
  };

  const tamperedDoc = useMemo(() => {
    if (!data) return null;
    const bad = data.verification.results.find((r) => !r.valid);
    return bad ?? null;
  }, [data]);

  const diffKeys = useMemo(() => {
    if (!activeDiffPair) return [];
    const parentObj = activeDiffPair.parent
      ? parseJsonObject(activeDiffPair.parent.payloadJson)
      : {};
    const childObj = parseJsonObject(activeDiffPair.child.payloadJson);
    const keys = Array.from(
      new Set([...Object.keys(parentObj), ...Object.keys(childObj)])
    );
    return keys.map((key) => {
      const pVal = parentObj[key];
      const cVal = childObj[key];
      const pStr = pVal === undefined ? "—" : JSON.stringify(pVal);
      const cStr = cVal === undefined ? "—" : JSON.stringify(cVal);
      return { key, pStr, cStr, changed: pStr !== cStr };
    });
  }, [activeDiffPair]);

  if (loading && !data) {
    return <LoadingPanel label="Verifying SHA-256 ledger chain linkage…" />;
  }

  if (error && !data) {
    return <ErrorBanner message={error} onRetry={() => void fetchLedger()} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="No ledger records found"
        description="Reset demo data to initialize the CY 2026 document ledger."
      />
    );
  }

  const { verification } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Tamper-Evident SHA-256 Ledger
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Append-only cryptographic chain linking every ordinance, amendment, annex report, and intake record.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchLedger()}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Chain Integrity Hero Banner */}
      <section
        className={`rounded-2xl border p-5 shadow-xs sm:p-6 ${
          verification.chainValid
            ? "border-emerald-200 bg-[#ECFDF5]"
            : "border-red-300 bg-[#FEF2F2]"
        }`}
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                verification.chainValid
                  ? "bg-[#0F766E] text-white"
                  : "bg-[#B91C1C] text-white"
              }`}
            >
              {verification.chainValid ? (
                <ShieldCheck className="h-6 w-6" />
              ) : (
                <ShieldAlert className="h-6 w-6" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  className={`font-display text-xl font-extrabold tracking-tight ${
                    verification.chainValid ? "text-[#065F46]" : "text-[#991B1B]"
                  }`}
                >
                  {verification.chainValid ? "CHAIN VERIFIED" : "TAMPER DETECTED"}
                </h2>
                <span
                  className={`font-mono tabular-nums rounded-full border bg-white px-2.5 py-0.5 text-xs font-bold ${
                    verification.chainValid
                      ? "border-emerald-300 text-[#0F766E]"
                      : "border-red-300 text-[#B91C1C]"
                  }`}
                >
                  {verification.verifiedCount}/{verification.totalCount} Valid
                </span>
              </div>
              <p
                className={`mt-1 text-xs leading-relaxed ${
                  verification.chainValid ? "text-[#047857]" : "text-[#991B1B]"
                }`}
              >
                {verification.chainValid
                  ? `Every record hash and previous-hash pointer matches recomputed SHA-256 digests as of ${formatDateTime(
                      verification.checkedAt
                    )}.`
                  : `Integrity breach detected on ${
                      tamperedDoc?.docCode ?? "ledger record"
                    }: ${
                      tamperedDoc?.tamperReason ??
                      "Stored digest does not match recomputed payload hash."
                    }`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleVerifyChain()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#1B3B5C] disabled:opacity-60"
            >
              <SearchCheck className="h-3.5 w-3.5" />
              {verifying ? "Verifying…" : "Verify Full Chain"}
            </button>

            {verification.chainValid ? (
              <button
                type="button"
                disabled={tampering}
                onClick={() => void handleTamperDemo("tamper")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#B91C1C] hover:bg-red-50 disabled:opacity-60"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {tampering ? "Simulating…" : "Simulate Unlogged Tamper"}
              </button>
            ) : (
              <button
                type="button"
                disabled={tampering}
                onClick={() => void handleTamperDemo("restore", tamperedDoc?.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0D655E] disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {tampering ? "Restoring…" : "Restore Original Record"}
              </button>
            )}
          </div>
        </div>
      </section>

      {error && <ErrorBanner message={error} onRetry={() => void fetchLedger()} />}

      {/* Versioned Document Table */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2">
            <LockKeyhole className="h-4 w-4 text-[#0F2942]" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Versioned Document Chain ({data.documents.length})
              </h2>
              <p className="text-xs text-[#64748B]">
                Each document stores the SHA-256 hash of its canonical JSON payload plus the preceding document&apos;s hash.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
                <th className="px-3 py-2.5">Doc Code / Type</th>
                <th className="px-3 py-2.5">Title &amp; Period</th>
                <th className="px-3 py-2.5">Office / Roles</th>
                <th className="px-3 py-2.5">Ver.</th>
                <th className="px-3 py-2.5">Content Hash</th>
                <th className="px-3 py-2.5">Chain</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {data.documents.map((doc) => {
                const res = verificationMap.get(doc.id);
                const valid = res ? res.valid : doc.chainValid ?? true;
                return (
                  <tr
                    key={doc.id}
                    className={`transition-colors ${
                      valid
                        ? "hover:bg-slate-50"
                        : "bg-[#FEF2F2]/60 hover:bg-[#FEF2F2]"
                    }`}
                  >
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <p className="font-mono text-[11px] font-semibold text-[#0F2942]">
                        {doc.docCode}
                      </p>
                      <span className="font-mono mt-0.5 inline-block rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[9px] font-medium text-[#475569]">
                        {doc.docType}
                      </span>
                    </td>
                    <td className="max-w-[230px] px-3 py-2.5">
                      <p className="font-semibold leading-snug text-[#0F172A]">{doc.title}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[#64748B]">
                        <span>
                          {doc.period}
                          {doc.piiRedacted ? " · RA 10173 Redacted" : ""}
                        </span>
                        {doc.evidenceUrl && (
                          <span className="rounded-full border border-sky-200 bg-[#EFF6FF] px-1.5 py-0 font-semibold text-[#1D4ED8]">
                            Scan Attached
                          </span>
                        )}
                        {doc.evidenceStorage === "BLOCKED_RA10173" && (
                          <span className="rounded-full border border-amber-200 bg-[#FFFBEB] px-1.5 py-0 font-semibold text-[#B45309]">
                            Raw Photo Blocked
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="max-w-[175px] px-3 py-2.5">
                      <p className="font-medium text-[#0F172A]">{doc.office}</p>
                      <p className="text-[10px] leading-tight text-[#64748B]">
                        {doc.preparedByRole} → {doc.approvedByRole}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-mono rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          doc.version > 1
                            ? "border-amber-200 bg-[#FFFBEB] text-[#B45309]"
                            : "border-slate-200 bg-slate-100 text-[#475569]"
                        }`}
                      >
                        v{doc.version}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] whitespace-nowrap text-[#475569]">
                      {truncateHash(doc.contentHash, 8, 6)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <ChainStatusBadge valid={valid} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleVerifyChain(doc.id)}
                          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F2942] hover:bg-slate-50"
                        >
                          Verify Hash
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (doc.parentId || doc.docType === "SUPPLEMENTAL_BUDGET") {
                              setDiffDocId(doc.id);
                            }
                            setInspectedDocId(doc.id);
                          }}
                          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#475569] hover:text-[#0F172A]"
                        >
                          Inspect / Diff
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Version Diff Panel */}
      {activeDiffPair && (
        <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
            <div className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-[#0F766E]" />
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Ordinance Version Diff (v1 vs v{activeDiffPair.child.version})
                </h2>
                <p className="text-xs text-[#64748B]">
                  Side-by-side lineage comparing parent record{" "}
                  <span className="font-mono font-semibold text-[#0F2942]">
                    {activeDiffPair.parent?.docCode ?? "Baseline"}
                  </span>{" "}
                  against amendment{" "}
                  <span className="font-mono font-semibold text-[#B45309]">
                    {activeDiffPair.child.docCode}
                  </span>
                  .
                </p>
              </div>
            </div>

            {versionedAmendments.length > 1 && (
              <select
                value={activeDiffPair.child.id}
                onChange={(e) => setDiffDocId(e.target.value)}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A]"
              >
                {versionedAmendments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.docCode} — {item.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold tracking-wide text-[#64748B] uppercase">
                  <th className="px-4 py-2.5">Field</th>
                  <th className="px-4 py-2.5">
                    Parent ({activeDiffPair.parent?.docCode ?? "v1"})
                  </th>
                  <th className="px-4 py-2.5">
                    Amendment ({activeDiffPair.child.docCode} · v{activeDiffPair.child.version})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] font-mono text-[11px]">
                {diffKeys.map((row) => (
                  <tr
                    key={row.key}
                    className={row.changed ? "bg-[#FFFBEB]/60" : ""}
                  >
                    <td className="px-4 py-2.5 font-semibold text-[#0F2942]">
                      {row.key}
                    </td>
                    <td className="max-w-xs break-all px-4 py-2.5 text-[#475569]">
                      {row.pStr}
                    </td>
                    <td
                      className={`max-w-xs break-all px-4 py-2.5 ${
                        row.changed
                          ? "font-semibold text-[#B45309]"
                          : "text-[#0F172A]"
                      }`}
                    >
                      {row.cStr}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Verification Proof Modal */}
      <Modal
        open={Boolean(inspectedDoc)}
        onClose={() => setInspectedDocId(null)}
        title={`Verification Proof — ${inspectedDoc?.docCode ?? ""}`}
        subtitle={inspectedDoc?.title}
        maxWidthClass="max-w-2xl"
      >
        {inspectedDoc && (
          <div className="space-y-4">
            <div
              className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                inspectedResult?.valid ?? true
                  ? "border-emerald-200 bg-[#ECFDF5]"
                  : "border-red-200 bg-[#FEF2F2]"
              }`}
            >
              {inspectedResult?.valid ?? true ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F766E]" />
              ) : (
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" />
              )}
              <div className="text-xs">
                <p
                  className={`font-bold ${
                    inspectedResult?.valid ?? true
                      ? "text-[#065F46]"
                      : "text-[#991B1B]"
                  }`}
                >
                  {inspectedResult?.valid ?? true
                    ? "Cryptographic Integrity Verified"
                    : "Tamper Mismatch Detected"}
                </p>
                <p className="mt-0.5 text-[#334155]">
                  {inspectedResult?.tamperReason ??
                    "Stored SHA-256 digest matches recomputed canonical payload and chain linkage is intact."}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 font-mono text-[11px]">
              <div>
                <p className="font-sans text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
                  Stored SHA-256 Hash
                </p>
                <p className="mt-0.5 break-all text-[#0F172A]">
                  {inspectedResult?.storedHash ?? inspectedDoc.contentHash}
                </p>
              </div>
              <div>
                <p className="font-sans text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
                  Recomputed SHA-256 Hash
                </p>
                <p
                  className={`mt-0.5 break-all font-semibold ${
                    inspectedResult && !inspectedResult.contentValid
                      ? "text-[#B91C1C]"
                      : "text-[#0F766E]"
                  }`}
                >
                  {inspectedResult?.recomputedHash ??
                    inspectedDoc.recomputedHash ??
                    inspectedDoc.contentHash}
                </p>
              </div>
              <div>
                <p className="font-sans text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
                  Previous Hash Link (Expected vs Stored)
                </p>
                <p
                  className={`mt-0.5 break-all ${
                    inspectedResult && !inspectedResult.linkValid
                      ? "font-semibold text-[#B91C1C]"
                      : "text-[#475569]"
                  }`}
                >
                  {inspectedDoc.previousHash}
                </p>
              </div>
            </div>

            {(inspectedDoc.evidenceUrl || inspectedDoc.evidenceStorage) && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[#0F2942]">Evidence Scan Vault</p>
                  <span className="font-mono rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                    {inspectedDoc.evidenceStorage ?? "ATTACHED"}
                  </span>
                </div>
                {inspectedDoc.evidenceSha256 && (
                  <p className="mt-1 font-mono text-[10px] break-all text-[#64748B]">
                    Binary File SHA-256: {inspectedDoc.evidenceSha256}
                  </p>
                )}
                {inspectedDoc.evidenceUrl &&
                  inspectedDoc.evidenceMimeType?.startsWith("image/") && (
                    <div className="mt-2.5 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={inspectedDoc.evidenceUrl}
                        alt={`Scan evidence for ${inspectedDoc.docCode}`}
                        className="mx-auto max-h-48 object-contain"
                      />
                    </div>
                  )}
                {inspectedDoc.evidenceUrl && (
                  <a
                    href={inspectedDoc.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Open Original Scan Evidence →
                  </a>
                )}
                {inspectedDoc.evidenceStorage === "BLOCKED_RA10173" && (
                  <p className="mt-1.5 text-[11px] text-[#B45309]">
                    Raw image upload was blocked by RA 10173 Privacy Guard because citizen PII was detected.
                  </p>
                )}
              </div>
            )}

            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wide text-[#0F172A] uppercase">
                Canonical Payload JSON
              </p>
              <pre className="max-h-64 overflow-auto rounded-xl border border-[#E2E8F0] bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-emerald-100">
                {prettyJson(inspectedDoc.payloadJson)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
