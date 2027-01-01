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
} from "@/components/StatusPrimitives";
import type {
  ApiResponse,
  DocType,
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

const DOC_TYPE_LABELS: Record<DocType, string> = {
  ORDINANCE: "Ordinance",
  SUPPLEMENTAL_BUDGET: "Budget update",
  BFR_ANNEX7: "Quarterly report",
  BFDP: "Public posting",
  BDRRMF: "Disaster fund",
  IRA_DISCLOSURE: "Fund disclosure",
  CANVASS_PR: "Canvass sheet",
  VOUCHER: "Voucher",
  INCOMING_MEMO: "Memo",
};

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
        throw new Error(json.error ?? "Could not load saved records.");
      }
      setData(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load saved records.");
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
        throw new Error(json.error ?? "Check could not finish.");
      }
      await fetchLedger();
      if (docId) {
        setInspectedDocId(docId);
      }
      notify(
        json.data.chainValid
          ? `All ${json.data.verifiedCount} of ${json.data.totalCount} records are intact.`
          : `Change found. ${json.data.verifiedCount} of ${json.data.totalCount} records unchanged.`,
        json.data.chainValid ? "success" : "error"
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not check records.", "error");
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
        throw new Error(json.error ?? "Could not run test.");
      }
      await fetchLedger();
      if (action === "tamper") {
        notify("Test edit applied. One record no longer matches its saved copy.", "error");
      } else {
        notify("Original record restored. All records are intact.", "success");
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not run test.", "error");
    } finally {
      setTampering(false);
    }
  };

  const tamperedDoc = useMemo(() => {
    if (!data) return null;
    return data.verification.results.find((r) => !r.valid) ?? null;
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
      const pStr = pVal === undefined ? "-" : JSON.stringify(pVal);
      const cStr = cVal === undefined ? "-" : JSON.stringify(cVal);
      return { key, pStr, cStr, changed: pStr !== cStr };
    });
  }, [activeDiffPair]);

  if (loading && !data) {
    return <LoadingPanel label="Checking saved records..." />;
  }

  if (error && !data) {
    return <ErrorBanner message={error} onRetry={() => void fetchLedger()} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="No records yet"
        description="Use Reset in the top bar to load the starting files."
      />
    );
  }

  const { verification } = data;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
            Saved records
          </h1>
          <p className="mt-0.5 text-sm text-[var(--md-sys-color-on-surface-variant)]">
            Keeps a locked history of every ordinance, report, and uploaded paper.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchLedger()}
          className="inline-flex h-10 w-10 items-center justify-center self-start rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-low)] sm:self-auto"
          title="Refresh"
          aria-label="Refresh"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Status card */}
      <section
        className={`rounded-2xl border p-5 ${
          verification.chainValid
            ? "border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)]"
            : "border-[var(--md-sys-color-error)]/35 bg-[var(--md-sys-color-error-container)]"
        }`}
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                verification.chainValid
                  ? "bg-[var(--md-sys-color-primary)] text-white"
                  : "bg-[var(--md-sys-color-error)] text-white"
              }`}
            >
              {verification.chainValid ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2
                className={`text-lg font-bold tracking-tight ${
                  verification.chainValid
                    ? "text-[var(--md-sys-color-on-primary-container)]"
                    : "text-[var(--md-sys-color-on-error-container)]"
                }`}
              >
                {verification.chainValid ? "All records intact" : "File change detected"}
              </h2>
              <p
                className={`mt-0.5 text-xs leading-relaxed ${
                  verification.chainValid
                    ? "text-[var(--md-sys-color-on-primary-container)]"
                    : "text-[var(--md-sys-color-on-error-container)]"
                }`}
              >
                {verification.chainValid
                  ? `${verification.verifiedCount} of ${verification.totalCount} files unchanged. Last checked ${formatDateTime(verification.checkedAt)}.`
                  : `${tamperedDoc?.docCode ?? "One file"} does not match the saved copy.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleVerifyChain()}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              <SearchCheck className="h-3.5 w-3.5" />
              {verifying ? "Checking..." : "Check all"}
            </button>

            {verification.chainValid ? (
              <button
                type="button"
                disabled={tampering}
                onClick={() => void handleTamperDemo("tamper")}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-error)]/30 bg-[var(--md-sys-color-surface-container-lowest)] px-4 text-xs font-medium text-[var(--md-sys-color-error)] hover:opacity-90 disabled:opacity-60"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {tampering ? "Testing..." : "Test tamper"}
              </button>
            ) : (
              <button
                type="button"
                disabled={tampering}
                onClick={() => void handleTamperDemo("restore", tamperedDoc?.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {tampering ? "Restoring..." : "Restore"}
              </button>
            )}
          </div>
        </div>
      </section>

      {error && <ErrorBanner message={error} onRetry={() => void fetchLedger()} />}

      {/* Records table */}
      <section className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
        <div className="flex items-center gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 px-5 py-3.5">
          <LockKeyhole className="h-4 w-4 text-[var(--md-sys-color-primary)]" />
          <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
            Files ({data.documents.length})
          </h2>
        </div>

        <div className="divide-y divide-[var(--md-sys-color-outline-variant)]/50 md:hidden">
          {data.documents.map((doc) => {
            const res = verificationMap.get(doc.id);
            const valid = res ? res.valid : doc.chainValid ?? true;
            return (
              <div
                key={doc.id}
                className={`space-y-2.5 p-4 ${
                  valid ? "" : "bg-[var(--md-sys-color-error-container)]/35"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                        {doc.docCode}
                      </span>
                      <span className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        {DOC_TYPE_LABELS[doc.docType] ?? doc.docType}
                      </span>
                      <span className="rounded-full bg-[var(--md-sys-color-surface-container-high)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                        v{doc.version}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold leading-snug text-[var(--md-sys-color-on-surface)]">
                      {doc.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      {doc.office}, {doc.period}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <ChainStatusBadge valid={valid} />
                  </div>
                </div>

                {(doc.piiRedacted ||
                  doc.evidenceUrl ||
                  doc.evidenceStorage === "BLOCKED_RA10173") && (
                  <div className="flex flex-wrap gap-1.5">
                    {doc.piiRedacted && (
                      <span className="rounded-full bg-[var(--md-sys-color-primary-container)] px-2 py-0.5 text-[10px] font-medium text-[var(--md-sys-color-on-primary-container)]">
                        Private info hidden
                      </span>
                    )}
                    {doc.evidenceUrl && (
                      <span className="rounded-full bg-[var(--md-sys-color-info-container)] px-2 py-0.5 text-[10px] font-medium text-[var(--md-sys-color-on-info-container)]">
                        Photo attached
                      </span>
                    )}
                    {doc.evidenceStorage === "BLOCKED_RA10173" && (
                      <span className="rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2 py-0.5 text-[10px] font-medium text-[var(--md-sys-color-on-tertiary-container)]">
                        Photo kept private
                      </span>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => void handleVerifyChain(doc.id)}
                    className="h-9 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-primary)]"
                  >
                    Check
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (doc.parentId || doc.docType === "SUPPLEMENTAL_BUDGET") {
                        setDiffDocId(doc.id);
                      }
                      setInspectedDocId(doc.id);
                    }}
                    className="h-9 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-on-surface)]"
                  >
                    Open
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                <th className="px-4 py-2.5">Ref</th>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">Office</th>
                <th className="px-4 py-2.5">Ver.</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--md-sys-color-outline-variant)]/50">
              {data.documents.map((doc) => {
                const res = verificationMap.get(doc.id);
                const valid = res ? res.valid : doc.chainValid ?? true;
                return (
                  <tr
                    key={doc.id}
                    className={`transition-colors ${
                      valid
                        ? "hover:bg-[var(--md-sys-color-surface-container-low)]"
                        : "bg-[var(--md-sys-color-error-container)]/45 hover:bg-[var(--md-sys-color-error-container)]/70"
                    }`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                        {doc.docCode}
                      </p>
                      <span className="mt-0.5 inline-block text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        {DOC_TYPE_LABELS[doc.docType] ?? doc.docType}
                      </span>
                    </td>
                    <td className="max-w-[280px] px-4 py-3">
                      <p className="font-semibold leading-snug text-[var(--md-sys-color-on-surface)]">
                        {doc.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        <span>{doc.period}</span>
                        {doc.piiRedacted && (
                          <span className="rounded-full bg-[var(--md-sys-color-primary-container)] px-2 py-0 text-[10px] font-medium text-[var(--md-sys-color-on-primary-container)]">
                            Private info hidden
                          </span>
                        )}
                        {doc.evidenceUrl && (
                          <span className="rounded-full bg-[var(--md-sys-color-info-container)] px-2 py-0 text-[10px] font-medium text-[var(--md-sys-color-on-info-container)]">
                            Photo attached
                          </span>
                        )}
                        {doc.evidenceStorage === "BLOCKED_RA10173" && (
                          <span className="rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2 py-0 text-[10px] font-medium text-[var(--md-sys-color-on-tertiary-container)]">
                            Photo kept private
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="max-w-[180px] px-4 py-3">
                      <p className="font-medium text-[var(--md-sys-color-on-surface)]">
                        {doc.office}
                      </p>
                      <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        {doc.preparedByRole}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                          doc.version > 1
                            ? "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
                            : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                        }`}
                      >
                        v{doc.version}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ChainStatusBadge valid={valid} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleVerifyChain(doc.id)}
                          className="h-8 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                        >
                          Check
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (doc.parentId || doc.docType === "SUPPLEMENTAL_BUDGET") {
                              setDiffDocId(doc.id);
                            }
                            setInspectedDocId(doc.id);
                          }}
                          className="h-8 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
                        >
                          Open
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

      {/* Budget changes table (v1 vs v2) */}
      {activeDiffPair && (
        <section className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-[var(--md-sys-color-primary)]" />
              <div>
                <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                  Budget changes (v1 vs v{activeDiffPair.child.version})
                </h2>
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Compares {activeDiffPair.parent?.docCode ?? "original"} with{" "}
                  {activeDiffPair.child.docCode}.
                </p>
              </div>
            </div>

            {versionedAmendments.length > 1 && (
              <select
                value={activeDiffPair.child.id}
                onChange={(e) => setDiffDocId(e.target.value)}
                className="rounded-lg border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-3 py-1.5 text-xs font-medium leading-normal text-[var(--md-sys-color-on-surface)]"
              >
                {versionedAmendments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.docCode}, {item.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  <th className="px-4 py-2.5">Item</th>
                  <th className="px-4 py-2.5">
                    Before ({activeDiffPair.parent?.docCode ?? "v1"})
                  </th>
                  <th className="px-4 py-2.5">
                    After ({activeDiffPair.child.docCode})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--md-sys-color-outline-variant)]/50 font-mono text-[11px]">
                {diffKeys.map((row) => (
                  <tr
                    key={row.key}
                    className={
                      row.changed ? "bg-[var(--md-sys-color-tertiary-container)]/40" : ""
                    }
                  >
                    <td className="px-4 py-2.5 font-sans font-semibold text-[var(--md-sys-color-primary)]">
                      {row.key}
                    </td>
                    <td className="max-w-xs break-all px-4 py-2.5 text-[var(--md-sys-color-on-surface-variant)]">
                      {row.pStr}
                    </td>
                    <td
                      className={`max-w-xs break-all px-4 py-2.5 ${
                        row.changed
                          ? "font-semibold text-[var(--md-sys-color-tertiary)]"
                          : "text-[var(--md-sys-color-on-surface)]"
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

      {/* Record details dialog */}
      <Modal
        open={Boolean(inspectedDoc)}
        onClose={() => setInspectedDocId(null)}
        title={inspectedDoc?.docCode ?? "Record"}
        subtitle={inspectedDoc?.title}
        maxWidthClass="max-w-2xl"
      >
        {inspectedDoc && (
          <div className="space-y-4">
            <div
              className={`flex items-start gap-3 rounded-2xl p-4 ${
                inspectedResult?.valid ?? true
                  ? "bg-[var(--md-sys-color-primary-container)]"
                  : "bg-[var(--md-sys-color-error-container)]"
              }`}
            >
              {inspectedResult?.valid ?? true ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--md-sys-color-primary)]" />
              ) : (
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--md-sys-color-error)]" />
              )}
              <div className="text-xs">
                <p
                  className={`font-semibold ${
                    inspectedResult?.valid ?? true
                      ? "text-[var(--md-sys-color-on-primary-container)]"
                      : "text-[var(--md-sys-color-on-error-container)]"
                  }`}
                >
                  {inspectedResult?.valid ?? true
                    ? "This record matches its saved copy."
                    : "This record was changed outside the app."}
                </p>
                {inspectedResult?.tamperReason && (
                  <p className="mt-1 text-[var(--md-sys-color-on-error-container)]">
                    {inspectedResult.tamperReason}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] p-4 text-xs">
              <div>
                <p className="text-[var(--md-sys-color-on-surface-variant)]">Office</p>
                <p className="mt-0.5 font-semibold text-[var(--md-sys-color-on-surface)]">
                  {inspectedDoc.office}
                </p>
              </div>
              <div>
                <p className="text-[var(--md-sys-color-on-surface-variant)]">Period</p>
                <p className="mt-0.5 font-semibold text-[var(--md-sys-color-on-surface)]">
                  {inspectedDoc.period}
                </p>
              </div>
              <div>
                <p className="text-[var(--md-sys-color-on-surface-variant)]">Prepared by</p>
                <p className="mt-0.5 font-semibold text-[var(--md-sys-color-on-surface)]">
                  {inspectedDoc.preparedByRole}
                </p>
              </div>
              <div>
                <p className="text-[var(--md-sys-color-on-surface-variant)]">Approved by</p>
                <p className="mt-0.5 font-semibold text-[var(--md-sys-color-on-surface)]">
                  {inspectedDoc.approvedByRole}
                </p>
              </div>
            </div>

            {(inspectedDoc.evidenceUrl || inspectedDoc.evidenceStorage) && (
              <div className="rounded-2xl bg-[var(--md-sys-color-surface-container-low)] p-4 text-xs">
                <p className="font-semibold text-[var(--md-sys-color-on-surface)]">
                  Attached photo
                </p>
                {inspectedDoc.evidenceUrl &&
                  inspectedDoc.evidenceMimeType?.startsWith("image/") && (
                    <div className="mt-2.5 overflow-hidden rounded-xl bg-[var(--md-sys-color-surface-container-lowest)] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={inspectedDoc.evidenceUrl}
                        alt={`Attached photo for ${inspectedDoc.docCode}`}
                        className="mx-auto max-h-48 object-contain"
                      />
                    </div>
                  )}
                {inspectedDoc.evidenceUrl && (
                  <a
                    href={inspectedDoc.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex font-medium text-[var(--md-sys-color-primary)] hover:underline"
                  >
                    Open full photo
                  </a>
                )}
                {inspectedDoc.evidenceStorage === "BLOCKED_RA10173" && (
                  <p className="mt-1.5 text-[var(--md-sys-color-tertiary)]">
                    Photo was kept private because it contains personal info.
                  </p>
                )}
              </div>
            )}

            <details className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 p-3.5 text-xs">
              <summary className="cursor-pointer font-medium text-[var(--md-sys-color-primary)]">
                Technical details
              </summary>
              <div className="mt-3 space-y-3">
                <div className="space-y-2 rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3 font-mono text-[11px]">
                  <div>
                    <p className="font-sans text-[var(--md-sys-color-on-surface-variant)]">
                      Saved stamp
                    </p>
                    <p className="break-all text-[var(--md-sys-color-on-surface)]">
                      {inspectedResult?.storedHash ?? inspectedDoc.contentHash}
                    </p>
                  </div>
                  <div>
                    <p className="font-sans text-[var(--md-sys-color-on-surface-variant)]">
                      Current stamp
                    </p>
                    <p
                      className={`break-all font-semibold ${
                        inspectedResult && !inspectedResult.contentValid
                          ? "text-[var(--md-sys-color-error)]"
                          : "text-[var(--md-sys-color-primary)]"
                      }`}
                    >
                      {inspectedResult?.recomputedHash ??
                        inspectedDoc.recomputedHash ??
                        inspectedDoc.contentHash}
                    </p>
                  </div>
                  <div>
                    <p className="font-sans text-[var(--md-sys-color-on-surface-variant)]">
                      Previous record link
                    </p>
                    <p className="break-all text-[var(--md-sys-color-on-surface-variant)]">
                      {inspectedDoc.previousHash}
                    </p>
                  </div>
                </div>

                <pre className="max-h-56 overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-emerald-100">
                  {prettyJson(inspectedDoc.payloadJson)}
                </pre>
              </div>
            </details>
          </div>
        )}
      </Modal>
    </div>
  );
}
