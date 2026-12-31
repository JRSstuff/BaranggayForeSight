"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileScan,
  FileText,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { useOffline } from "@/components/OfflineContext";
import {
  AiModeBadge,
  ErrorBanner,
  HighlightedRedactedText,
} from "@/components/StatusPrimitives";
import type {
  ApiResponse,
  DocType,
  LedgerDocument,
  OcrExtractionResult,
} from "@/lib/types";

type SampleId = "canvass" | "annex7" | "bulletin_pii" | "sheets_tsv";

const SAMPLE_CARDS: {
  id: SampleId;
  title: string;
  tag: string;
  description: string;
}[] = [
  {
    id: "canvass",
    title: "Canvass Sheet Photo (BAC)",
    tag: "Procurement",
    description: "Supplier quote comparison with laptop specs and unit pricing.",
  },
  {
    id: "annex7",
    title: "Stale Annex 7 BFR (Blank Sec. D)",
    tag: "Budget Drift",
    description: "Statement of Appropriations & Obligations missing expenditure totals.",
  },
  {
    id: "bulletin_pii",
    title: "Bulletin Board Photo w/ Citizen PII",
    tag: "RA 10173 Demo",
    description: "Contains phone numbers, names, case ID, and email for live scrubbing.",
  },
  {
    id: "sheets_tsv",
    title: "Paste from Google Sheets (TSV)",
    tag: "Workspace Sync",
    description: "Tabular spreadsheet rows exported from barangay budget workbook.",
  },
];

const DOC_TYPES: DocType[] = [
  "CANVASS_PR",
  "BFR_ANNEX7",
  "BFDP",
  "BDRRMF",
  "IRA_DISCLOSURE",
  "ORDINANCE",
  "SUPPLEMENTAL_BUDGET",
  "VOUCHER",
  "INCOMING_MEMO",
];

export default function IntakePage() {
  const { offlineMode, notify } = useOffline();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [rawText, setRawText] = useState<string>("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [base64Data, setBase64Data] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);

  const [extracting, setExtracting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OcrExtractionResult | null>(null);

  // Editable extraction fields
  const [editTitle, setEditTitle] = useState("");
  const [editDocType, setEditDocType] = useState<DocType>("CANVASS_PR");
  const [editOffice, setEditOffice] = useState("BAC / Procurement");
  const [editPeriod, setEditPeriod] = useState("CY 2026 Q3");
  const [editRefNo, setEditRefNo] = useState("");
  const [editAmount, setEditAmount] = useState<string>("0");
  const [editSignatory, setEditSignatory] = useState("Barangay Treasurer");
  const [editNotes, setEditNotes] = useState("");

  // Registration state
  const [registering, setRegistering] = useState(false);
  const [registeredDoc, setRegisteredDoc] = useState<LedgerDocument | null>(null);

  const applyExtraction = (data: OcrExtractionResult) => {
    setResult(data);
    setRegisteredDoc(null);
    setEditTitle(data.extracted.title);
    setEditDocType(data.extracted.docType);
    setEditOffice(data.extracted.office);
    setEditPeriod(data.extracted.period);
    setEditRefNo(data.extracted.refNo);
    setEditAmount(String(data.extracted.amount ?? 0));
    setEditSignatory(data.extracted.signatoryRole);
    setEditNotes(data.extracted.notes);
  };

  const runExtraction = async (payload: {
    sampleId?: SampleId;
    rawText?: string;
    fileName?: string;
    mimeType?: string;
    base64Data?: string;
  }) => {
    setExtracting(true);
    setError(null);
    try {
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          offlineMode,
        }),
      });
      const json = (await res.json()) as ApiResponse<OcrExtractionResult>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Extraction failed.");
      }
      applyExtraction(json.data);
      notify(
        json.data.wasRedacted
          ? "Extraction complete — Citizen PII redacted under RA 10173."
          : "Document extracted and structured cleanly.",
        json.data.wasRedacted ? "warning" : "success"
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "OCR request failed.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setExtracting(false);
    }
  };

  const handleSampleClick = async (sampleId: SampleId) => {
    setFileName(null);
    setMimeType(null);
    setBase64Data(null);
    setImagePreviewUrl(null);
    await runExtraction({ sampleId });
  };

  const processFile = (file: File) => {
    setFileName(file.name);
    setMimeType(file.type || "text/plain");
    setError(null);
    setRegisteredDoc(null);

    if (file.type.startsWith("image/") || file.type === "application/pdf") {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === "string" ? reader.result : "";
        const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
        setBase64Data(base64);
        if (file.type.startsWith("image/")) {
          setImagePreviewUrl(dataUrl);
        } else {
          setImagePreviewUrl(null);
        }
        notify(`Loaded ${file.name}. Click "Extract & Scrub PII" to analyze.`, "info");
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === "string" ? reader.result : "";
        setRawText(text);
        setBase64Data(null);
        setImagePreviewUrl(null);
        notify(`Loaded text from ${file.name}.`, "info");
      };
      reader.readAsText(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleManualExtract = async () => {
    if (!rawText.trim() && !base64Data) {
      setError("Paste document text, upload a file, or click one of the sample field documents.");
      return;
    }
    await runExtraction({
      rawText: rawText.trim() || undefined,
      fileName: fileName ?? undefined,
      mimeType: mimeType ?? undefined,
      base64Data: base64Data ?? undefined,
    });
  };

  const handleRegisterDocument = async () => {
    if (!result) return;
    setRegistering(true);
    setError(null);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docCode: editRefNo.trim() || `DOC-2026-${Math.floor(100 + Math.random() * 899)}`,
          title: editTitle.trim() || "Untitled Field Document",
          docType: editDocType,
          office: editOffice.trim() || "Barangay Secretary",
          preparedByRole: editSignatory.trim() || "Barangay Treasurer",
          approvedByRole: "Punong Barangay",
          period: editPeriod.trim() || "CY 2026",
          payloadObj: {
            title: editTitle.trim(),
            refNo: editRefNo.trim(),
            amount: Number(editAmount) || 0,
            period: editPeriod.trim(),
            office: editOffice.trim(),
            notes: editNotes.trim(),
            redactedTextPreview: result.redactedTextPreview,
            lineItems: result.extracted.lineItems ?? [],
            expendituresPopulated: result.extracted.expendituresPopulated,
            reportedTotalAppropriation: result.extracted.reportedTotalAppropriation,
          },
          piiRedacted: result.wasRedacted,
          aiStatus:
            result.aiMode === "GEMINI_FLASH" ? "GEMINI_FLASH" : "OFFLINE_FALLBACK",
          ...(base64Data && mimeType
            ? {
                fileName: fileName ?? `${editRefNo.trim() || "scan"}.jpg`,
                mimeType,
                base64Data,
                offlineMode,
              }
            : {}),
        }),
      });
      const json = (await res.json()) as ApiResponse<LedgerDocument>;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Failed to register document to ledger.");
      }
      setRegisteredDoc(json.data);
      notify(`Registered ${json.data.docCode} to SHA-256 ledger!`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not register document.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
            Document Intake, AI OCR &amp; RA 10173 Scrubber
          </h1>
          <p className="mt-1 text-sm text-[var(--md-sys-color-on-surface-variant)]">
            Digitize paper memos, canvass sheets, and annex reports while automatically redacting citizen PII before ledger hashing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <AiModeBadge
            mode={offlineMode ? "OFFLINE_DETERMINISTIC" : result?.aiMode ?? "GEMINI_FLASH"}
          />
        </div>
      </div>

      {/* 4 One-Click Sample Field Documents */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SAMPLE_CARDS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={extracting}
            onClick={() => void handleSampleClick(sample.id)}
            className="group flex flex-col items-start rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4 text-left transition-all hover:border-[var(--md-sys-color-primary)] hover:shadow-[0_1px_2px_rgba(0,0,0,0.04)] disabled:opacity-60"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold  tracking-wide ${
                  sample.id === "bulletin_pii"
                    ? "border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)]"
                    : sample.id === "annex7"
                    ? "border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-tertiary)]"
                    : sample.id === "sheets_tsv"
                    ? "border-cyan-200 bg-cyan-50 text-cyan-800"
                    : "border-[var(--md-sys-color-info)]/25 bg-[var(--md-sys-color-info-container)] text-[var(--md-sys-color-info)]"
                }`}
              >
                {sample.tag}
              </span>
              <Sparkles className="h-3.5 w-3.5 text-slate-400 transition-colors group-hover:text-[var(--md-sys-color-primary)]" />
            </div>
            <p className="mt-2.5 text-sm font-bold text-[var(--md-sys-color-on-surface)]">{sample.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
              {sample.description}
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--md-sys-color-primary)] group-hover:underline">
              Load &amp; Analyze Sample
              <ArrowRight className="h-3 w-3" />
            </span>
          </button>
        ))}
      </section>

      {/* Upload Dropzone + Raw Text */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors lg:col-span-5 ${
            dragActive
              ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-info-container)]/45"
              : "border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] hover:border-[var(--md-sys-color-primary)]/50"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.csv,.txt"
            onChange={handleFileInput}
            className="hidden"
          />

          {imagePreviewUrl ? (
            <div className="w-full space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreviewUrl}
                alt="Uploaded document preview"
                className="mx-auto max-h-44 rounded-lg border border-[var(--md-sys-color-outline-variant)]/60 object-contain"
              />
              <p className="truncate font-mono text-xs font-medium text-[var(--md-sys-color-on-surface)]">
                {fileName}
              </p>
            </div>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-primary)] ring-1 ring-[var(--md-sys-color-outline-variant)]/60">
                <Upload className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                Drop field photo, PDF, CSV, or TXT
              </p>
              <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Processed through RA 10173 PII scrubber before ledger registration
              </p>
              {fileName && (
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                  <FileText className="h-3 w-3" />
                  {fileName}
                </span>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] px-4 py-2 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-high)]"
          >
            Choose File
          </button>
        </div>

        <div className="flex flex-col rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <label
              htmlFor="raw-intake-text"
              className="text-xs font-bold tracking-wide text-[var(--md-sys-color-on-surface)]"
            >
              Raw Document Text (Optional Override)
            </label>
            {rawText && (
              <button
                type="button"
                onClick={() => setRawText("")}
                className="text-[11px] font-medium text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
              >
                Clear
              </button>
            )}
          </div>
          <textarea
            id="raw-intake-text"
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste raw text from a barangay memo, canvass sheet, or bulletin board announcement here (e.g., include a phone number like 0917-555-1234 or email to watch RA 10173 redaction)…"
            className="mt-2 flex-1 rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3 font-mono text-xs leading-relaxed text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:bg-[var(--md-sys-color-surface-container-lowest)] focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
              Uses{" "}
              <strong className="text-[var(--md-sys-color-on-surface)]">
                {offlineMode
                  ? "Offline Deterministic Engine"
                  : "Gemini 3.5 Flash-Lite (with local fallback)"}
              </strong>
            </p>
            <button
              type="button"
              disabled={extracting}
              onClick={() => void handleManualExtract()}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--md-sys-color-primary)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-60"
            >
              <FileScan className={`h-4 w-4 ${extracting ? "animate-pulse" : ""}`} />
              {extracting ? "Extracting & Scrubbing…" : "Extract & Scrub PII"}
            </button>
          </div>
        </div>
      </section>

      {error && <ErrorBanner message={error} />}

      {/* Result: RA 10173 Privacy Guard + Structured Extraction */}
      {result && (
        <div className="space-y-6">
          {result.warning && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] px-4 py-3 text-xs text-[var(--md-sys-color-on-tertiary-container)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--md-sys-color-tertiary)]" />
              <span>{result.warning}</span>
            </div>
          )}

          {/* Side-by-Side RA 10173 Privacy Guard */}
          <section className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span
                  className={`rounded-lg p-1.5 ${
                    result.wasRedacted
                      ? "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)]"
                      : "bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
                  }`}
                >
                  {result.wasRedacted ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <ShieldAlert className="h-4 w-4" />
                  )}
                </span>
                <div>
                  <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                    RA 10173 Privacy Guard
                  </h2>
                  <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    Automated PII screening prevents citizen names, phone numbers, emails, and case IDs from entering the immutable ledger.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {result.piiFindings.length === 0 ? (
                  <span className="rounded-full border border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--md-sys-color-primary)]">
                    0 PII Tokens Detected
                  </span>
                ) : (
                  result.piiFindings.map((finding) => (
                    <span
                      key={finding.type}
                      className="rounded-full border border-[var(--md-sys-color-tertiary)]/30 bg-[var(--md-sys-color-tertiary-container)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--md-sys-color-tertiary)]"
                    >
                      {finding.type}: {finding.count}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[var(--md-sys-color-outline-variant)]/50 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              <div className="p-5">
                <p className="mb-2 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  Raw Preview (Unredacted — Local Only)
                </p>
                <div className="max-h-72 overflow-y-auto rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-error-container)]/30 p-3.5">
                  <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--md-sys-color-on-surface)]">
                    {result.rawTextPreview}
                  </pre>
                </div>
              </div>

              <div className="p-5">
                <p className="mb-2 text-xs font-medium text-[var(--md-sys-color-primary)]">
                  Redacted Preview (Safe for Ledger Hashing)
                </p>
                <div className="max-h-72 overflow-y-auto rounded-xl border border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)]/35 p-3.5">
                  <HighlightedRedactedText text={result.redactedTextPreview} />
                </div>
              </div>
            </div>
          </section>

          {/* Editable Structured Extraction + Register Button */}
          <section className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-4">
              <div>
                <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                  Structured Extraction &amp; Ledger Registration
                </h2>
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Review or edit extracted metadata before anchoring its SHA-256 hash into the chain.
                </p>
              </div>
              <AiModeBadge mode={result.aiMode} />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <label htmlFor="ext-title" className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                  Document Title
                </label>
                <input
                  id="ext-title"
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ext-type" className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                  Document Type
                </label>
                <select
                  id="ext-type"
                  value={editDocType}
                  onChange={(e) => setEditDocType(e.target.value as DocType)}
                  className="mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                >
                  {DOC_TYPES.map((dt) => (
                    <option key={dt} value={dt}>
                      {dt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ext-ref" className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                  Reference / Doc Code
                </label>
                <input
                  id="ext-ref"
                  type="text"
                  value={editRefNo}
                  onChange={(e) => setEditRefNo(e.target.value)}
                  className="font-mono mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ext-amount" className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                  Amount (PHP)
                </label>
                <input
                  id="ext-amount"
                  type="number"
                  step="0.01"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="font-mono tabular-nums mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ext-period" className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                  Period
                </label>
                <input
                  id="ext-period"
                  type="text"
                  value={editPeriod}
                  onChange={(e) => setEditPeriod(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ext-office" className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                  Responsible Office
                </label>
                <input
                  id="ext-office"
                  type="text"
                  value={editOffice}
                  onChange={(e) => setEditOffice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="ext-signatory" className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                  Signatory Role
                </label>
                <input
                  id="ext-signatory"
                  type="text"
                  value={editSignatory}
                  onChange={(e) => setEditSignatory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label htmlFor="ext-notes" className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                  Extraction Notes / Flags
                </label>
                <textarea
                  id="ext-notes"
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-col justify-between gap-3 border-t border-[var(--md-sys-color-outline-variant)]/60 pt-4 sm:flex-row sm:items-center">
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Only the redacted preview and structured metadata will be written to the ledger.
              </p>
              <button
                type="button"
                disabled={registering}
                onClick={() => void handleRegisterDocument()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--md-sys-color-primary)] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-60"
              >
                <LockKeyhole className="h-4 w-4" />
                {registering ? "Hashing & Registering…" : "Register to SHA-256 Ledger"}
              </button>
            </div>

            {/* Confirmation banner */}
            {registeredDoc && (
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[var(--md-sys-color-primary)]/25 bg-[var(--md-sys-color-primary-container)] p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--md-sys-color-primary)]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Document Anchored to Tamper-Evident Ledger</span>
                  </div>
                  <p className="font-mono text-[11px] break-all text-[var(--md-sys-color-on-surface)]">
                    {registeredDoc.docCode} · SHA-256: {registeredDoc.contentHash}
                  </p>
                  {registeredDoc.evidenceStorage && (
                    <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px]">
                      {registeredDoc.evidenceStorage === "BLOCKED_RA10173" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-tertiary)]/40 bg-[var(--md-sys-color-tertiary-container)] px-2.5 py-0.5 font-semibold text-[var(--md-sys-color-tertiary)]">
                          <ShieldAlert className="h-3 w-3" />
                          Raw Photo Blocked from Cloud (RA 10173 PII Detected)
                        </span>
                      ) : registeredDoc.evidenceStorage === "FIREBASE_STORAGE" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-info)]/35 bg-[var(--md-sys-color-info-container)] px-2.5 py-0.5 font-semibold text-[var(--md-sys-color-info)]">
                          <ShieldCheck className="h-3 w-3" />
                          Scan Archived in Firebase Storage
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-primary)]/35 bg-[var(--md-sys-color-surface-container-lowest)] px-2.5 py-0.5 font-semibold text-[var(--md-sys-color-primary)]">
                          <ShieldCheck className="h-3 w-3" />
                          Scan Stored in Local Evidence Vault
                        </span>
                      )}
                      {registeredDoc.evidenceSha256 && (
                        <span className="font-mono text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                          File SHA-256: {registeredDoc.evidenceSha256.slice(0, 12)}…
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <Link
                  href="/ledger"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--md-sys-color-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  Inspect in Ledger
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
