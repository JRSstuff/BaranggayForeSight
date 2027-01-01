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
  Upload,
} from "lucide-react";
import { useOffline } from "@/components/OfflineContext";
import {
  ErrorBanner,
  HighlightedRedactedText,
  InlineLoadingCard,
} from "@/components/StatusPrimitives";
import type {
  ApiResponse,
  DocType,
  LedgerDocument,
  OcrExtractionResult,
} from "@/lib/types";

const MAX_BINARY_BYTES = 6_000_000;
const MAX_RAW_TEXT_CHARS = 40_000;

function formatFileSizeMb(bytes: number): string {
  return `${(Math.ceil(bytes / 100_000) / 10).toFixed(1)} MB`;
}

type SampleId = "canvass" | "annex7" | "bulletin_pii" | "sheets_tsv";

const SAMPLE_CARDS: {
  id: SampleId;
  title: string;
  description: string;
}[] = [
  {
    id: "canvass",
    title: "Canvass sheet",
    description: "Supplier price comparison for office laptops.",
  },
  {
    id: "annex7",
    title: "Quarterly report",
    description: "Report with blank spending lines to catch errors.",
  },
  {
    id: "bulletin_pii",
    title: "Court notice",
    description: "Sample with names, phone numbers, and case numbers.",
  },
  {
    id: "sheets_tsv",
    title: "Spreadsheet paste",
    description: "Rows copied from a barangay budget sheet.",
  },
];

const DOC_TYPE_OPTIONS: { value: DocType; label: string }[] = [
  { value: "CANVASS_PR", label: "Canvass sheet" },
  { value: "BFR_ANNEX7", label: "Quarterly report" },
  { value: "BFDP", label: "Public posting" },
  { value: "BDRRMF", label: "Disaster fund report" },
  { value: "IRA_DISCLOSURE", label: "Fund disclosure" },
  { value: "ORDINANCE", label: "Ordinance" },
  { value: "SUPPLEMENTAL_BUDGET", label: "Budget update" },
  { value: "VOUCHER", label: "Voucher" },
  { value: "INCOMING_MEMO", label: "Memo" },
];

function formatFindingLabel(type: string, count: number): string {
  const map: Record<string, [string, string]> = {
    PHONE: ["phone", "phones"],
    NAME: ["name", "names"],
    PERSON: ["name", "names"],
    EMAIL: ["email", "emails"],
    CASE_ID: ["case no.", "case nos."],
    ADDRESS: ["address", "addresses"],
    ID_NUMBER: ["ID", "IDs"],
  };
  const pair = map[type.toUpperCase()];
  if (pair) {
    return `${count} ${count === 1 ? pair[0] : pair[1]} hidden`;
  }
  return `${count} private ${count === 1 ? "item" : "items"} hidden`;
}

export default function IntakePage() {
  const { offlineMode, notify } = useOffline();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const requestSeqRef = useRef<number>(0);
  const rawTextFromFileRef = useRef<boolean>(false);

  const [rawText, setRawText] = useState<string>("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [base64Data, setBase64Data] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [attestedNoPii, setAttestedNoPii] = useState<boolean>(false);
  const [loadingFile, setLoadingFile] = useState<boolean>(false);
  const [dragActive, setDragActive] = useState<boolean>(false);

  const [extracting, setExtracting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OcrExtractionResult | null>(null);

  const [editTitle, setEditTitle] = useState("");
  const [editDocType, setEditDocType] = useState<DocType>("CANVASS_PR");
  const [editOffice, setEditOffice] = useState("BAC / Procurement");
  const [editPeriod, setEditPeriod] = useState("");
  const [editRefNo, setEditRefNo] = useState("");
  const [editAmount, setEditAmount] = useState<string>("0");
  const [editSignatory, setEditSignatory] = useState("Barangay Treasurer");
  const [editNotes, setEditNotes] = useState("");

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
    const activeSeq = requestSeqRef.current;
    setExtracting(true);
    setError(null);
    try {
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          attestedNoPii,
          offlineMode,
        }),
      });
      const json = (await res.json()) as ApiResponse<OcrExtractionResult>;
      if (requestSeqRef.current !== activeSeq) return;
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Could not read this document.");
      }
      applyExtraction(json.data);
      notify(
        json.data.wasRedacted
          ? "Done. Personal details were hidden."
          : "Document read and ready to save.",
        json.data.wasRedacted ? "warning" : "success"
      );
    } catch (err) {
      if (requestSeqRef.current !== activeSeq) return;
      const msg = err instanceof Error ? err.message : "Could not read this document.";
      setError(msg);
      notify(msg, "error");
    } finally {
      if (requestSeqRef.current === activeSeq) {
        setExtracting(false);
      }
    }
  };

  const handleSampleClick = async (sampleId: SampleId) => {
    requestSeqRef.current += 1;
    setFileName(null);
    setMimeType(null);
    setBase64Data(null);
    setImagePreviewUrl(null);
    setAttestedNoPii(false);
    setLoadingFile(false);
    setResult(null);
    setRegisteredDoc(null);
    setRegistering(false);
    setError(null);
    if (rawTextFromFileRef.current) {
      setRawText("");
      rawTextFromFileRef.current = false;
    }
    await runExtraction({ sampleId });
  };

  const processFile = (file: File) => {
    const seq = ++requestSeqRef.current;
    setFileName(file.name);
    setMimeType(file.type || "text/plain");
    setBase64Data(null);
    setImagePreviewUrl(null);
    setAttestedNoPii(false);
    setLoadingFile(true);
    setResult(null);
    setRegisteredDoc(null);
    setExtracting(false);
    setRegistering(false);
    setError(null);
    if (rawTextFromFileRef.current) {
      setRawText("");
      rawTextFromFileRef.current = false;
    }

    const isBinary =
      file.type.startsWith("image/") || file.type === "application/pdf";
    if (isBinary && file.size > MAX_BINARY_BYTES) {
      setLoadingFile(false);
      setFileName(null);
      setMimeType(null);
      const msg = `This file is ${formatFileSizeMb(file.size)}. Please choose an image or PDF up to 6 MB.`;
      setError(msg);
      notify(msg, "error");
      return;
    }

    if (isBinary) {
      const reader = new FileReader();
      reader.onload = () => {
        if (requestSeqRef.current !== seq) return;
        const dataUrl = typeof reader.result === "string" ? reader.result : "";
        const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
        setBase64Data(base64);
        if (file.type.startsWith("image/")) {
          setImagePreviewUrl(dataUrl);
        } else {
          setImagePreviewUrl(null);
        }
        setLoadingFile(false);
        notify(`Loaded ${file.name}. Select Read to scan.`, "info");
      };
      reader.onerror = () => {
        if (requestSeqRef.current !== seq) return;
        setLoadingFile(false);
        const msg = `Could not read ${file.name}.`;
        setError(msg);
        notify(msg, "error");
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (requestSeqRef.current !== seq) return;
        const text = typeof reader.result === "string" ? reader.result : "";
        rawTextFromFileRef.current = true;
        setRawText(text);
        setBase64Data(null);
        setImagePreviewUrl(null);
        setLoadingFile(false);
        notify(`Loaded ${file.name}.`, "info");
      };
      reader.onerror = () => {
        if (requestSeqRef.current !== seq) return;
        setLoadingFile(false);
        const msg = `Could not read ${file.name}.`;
        setError(msg);
        notify(msg, "error");
      };
      reader.readAsText(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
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
      setError("Add a file, paste text, or pick a sample above.");
      return;
    }
    if (rawText.length > MAX_RAW_TEXT_CHARS) {
      const msg = `This text is ${rawText.length.toLocaleString()} characters. Please shorten it to 40,000 characters or fewer.`;
      setError(msg);
      notify(msg, "error");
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
    if (!result || registering || registeredDoc) return;
    const trimmedPeriod = editPeriod.trim();
    if (trimmedPeriod.length < 2) {
      const msg = "Enter the period this paper covers.";
      setError(msg);
      notify(msg, "error");
      return;
    }
    const seq = requestSeqRef.current;
    setRegistering(true);
    setError(null);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docCode:
            editRefNo.trim() ||
            `DOC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
          title: editTitle.trim() || "Untitled paper",
          docType: editDocType,
          office: editOffice.trim() || "Barangay Secretary",
          preparedByRole: editSignatory.trim() || "Barangay Treasurer",
          approvedByRole: "Punong Barangay",
          period: trimmedPeriod,
          payloadObj: {
            title: editTitle.trim(),
            refNo: editRefNo.trim(),
            amount: Number(editAmount) || 0,
            period: trimmedPeriod,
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
                attestedNoPii,
                offlineMode,
              }
            : {}),
        }),
      });
      const json = (await res.json()) as ApiResponse<LedgerDocument>;
      if (requestSeqRef.current !== seq) {
        if (res.ok && json.success && json.data) {
          notify(`Saved ${json.data.docCode} to records.`, "success");
        } else {
          notify(json.error ?? "Could not save this record.", "error");
        }
        return;
      }
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error ?? "Could not save this record.");
      }
      setRegisteredDoc(json.data);
      notify(`Saved ${json.data.docCode} to records.`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save this record.";
      if (requestSeqRef.current !== seq) {
        notify(msg, "error");
        return;
      }
      setError(msg);
      notify(msg, "error");
    } finally {
      if (requestSeqRef.current === seq) {
        setRegistering(false);
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
          Add paper or file
        </h1>
        <p className="mt-0.5 text-sm text-[var(--md-sys-color-on-surface-variant)]">
          Upload a photo, PDF, or text. Personal details are hidden before saving.
        </p>
      </div>

      {/* 4 Sample buttons */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {SAMPLE_CARDS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={extracting}
            onClick={() => void handleSampleClick(sample.id)}
            className="group flex flex-col items-start rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-4 text-left transition-colors hover:border-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)] disabled:opacity-60"
          >
            <p className="text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
              {sample.title}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
              {sample.description}
            </p>
            <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--md-sys-color-primary)] group-hover:underline">
              Try sample
              <ArrowRight className="h-3 w-3" />
            </span>
          </button>
        ))}
      </section>

      {/* Upload Dropzone + Text box */}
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
              ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-info-container)]/40"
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
                alt="Selected file preview"
                className="mx-auto max-h-40 rounded-lg border border-[var(--md-sys-color-outline-variant)]/60 object-contain"
              />
              <p className="truncate font-mono text-xs text-[var(--md-sys-color-on-surface)]">
                {fileName}
              </p>
            </div>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-primary)]">
                <Upload className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--md-sys-color-on-surface)]">
                Drop a photo, PDF, or file
              </p>
              <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Or choose a file from this computer.
              </p>
              <span className="mt-2 inline-flex items-center rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--md-sys-color-tertiary)]">
                Beta preview. Check extracted fields before saving.
              </span>
              {fileName && (
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary-container)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--md-sys-color-on-primary-container)]">
                  <FileText className="h-3 w-3" />
                  {fileName}
                </span>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 h-9 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-4 text-xs font-medium text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-high)]"
          >
            Browse
          </button>

          {base64Data &&
            mimeType &&
            (mimeType.startsWith("image/") ||
              mimeType === "application/pdf") && (
              <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3 text-left text-xs text-[var(--md-sys-color-on-surface)]">
                <input
                  type="checkbox"
                  checked={attestedNoPii}
                  onChange={(e) => setAttestedNoPii(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--md-sys-color-outline)] accent-[var(--md-sys-color-primary)]"
                />
                <span>
                  I checked this file. It has no citizen names, numbers, emails
                  or case IDs.
                </span>
              </label>
            )}
        </div>

        <div className="flex flex-col rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <label
              htmlFor="raw-intake-text"
              className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
            >
              Or paste text here
            </label>
            {rawText && (
              <button
                type="button"
                onClick={() => {
                  rawTextFromFileRef.current = false;
                  setRawText("");
                }}
                className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)]"
              >
                Clear
              </button>
            )}
          </div>
          <textarea
            id="raw-intake-text"
            rows={5}
            value={rawText}
            onChange={(e) => {
              rawTextFromFileRef.current = false;
              setRawText(e.target.value);
            }}
            placeholder="Paste text from a memo, canvass sheet, or notice..."
            className="mt-2 flex-1 rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-low)] p-3 font-mono text-xs leading-relaxed text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:bg-[var(--md-sys-color-surface-container-lowest)] focus:outline-none"
          />
          <div className="mt-3 flex items-center justify-end">
            <button
              type="button"
              disabled={extracting || registering || loadingFile}
              onClick={() => void handleManualExtract()}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--md-sys-color-primary)] px-5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              <FileScan className={`h-4 w-4 ${extracting ? "animate-pulse" : ""}`} />
              {loadingFile ? "Loading..." : extracting ? "Reading..." : "Read"}
            </button>
          </div>
        </div>
      </section>

      {error && <ErrorBanner message={error} />}
      {extracting && <InlineLoadingCard message="Reading document and hiding personal details..." />}

      {!extracting && result && (
        <div className="space-y-5">
          {result.warning && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--md-sys-color-tertiary-container)] px-4 py-3 text-xs text-[var(--md-sys-color-on-tertiary-container)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--md-sys-color-tertiary)]" />
              <span>{result.warning}</span>
            </div>
          )}

          {/* Side-by-Side Privacy Check */}
          <section className="overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)]/60 px-5 py-3.5">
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
                    Privacy check
                  </h2>
                  <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    Names, phone numbers, emails, and case numbers are hidden before saving.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {result.piiFindings.length === 0 ? (
                  <span className="rounded-full bg-[var(--md-sys-color-primary-container)] px-3 py-0.5 text-xs font-medium text-[var(--md-sys-color-on-primary-container)]">
                    No personal info found
                  </span>
                ) : (
                  result.piiFindings.map((finding) => (
                    <span
                      key={finding.type}
                      className="rounded-full bg-[var(--md-sys-color-tertiary-container)] px-3 py-0.5 text-xs font-medium text-[var(--md-sys-color-on-tertiary-container)]"
                    >
                      {formatFindingLabel(finding.type, finding.count)}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[var(--md-sys-color-outline-variant)]/50 md:grid-cols-2 md:divide-x md:divide-y-0">
              <div className="p-5">
                <p className="mb-2 text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                  Original
                </p>
                <div className="max-h-64 overflow-y-auto rounded-xl bg-[var(--md-sys-color-error-container)]/25 p-3.5">
                  <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--md-sys-color-on-surface)]">
                    {result.rawTextPreview}
                  </pre>
                </div>
              </div>

              <div className="p-5">
                <p className="mb-2 text-xs font-semibold text-[var(--md-sys-color-primary)]">
                  Personal info hidden
                </p>
                <div className="max-h-64 overflow-y-auto rounded-xl bg-[var(--md-sys-color-primary-container)]/35 p-3.5">
                  <HighlightedRedactedText text={result.redactedTextPreview} />
                </div>
              </div>
            </div>
          </section>

          {/* Details form & Save */}
          <section className="rounded-2xl border border-[var(--md-sys-color-outline-variant)]/60 bg-[var(--md-sys-color-surface-container-lowest)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--md-sys-color-outline-variant)]/60 pb-3.5">
              <div>
                <h2 className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                  Check details before saving
                </h2>
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Fix any field if needed, then save to your records.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <label
                  htmlFor="ext-title"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  Title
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
                <label
                  htmlFor="ext-type"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  Type
                </label>
                <select
                  id="ext-type"
                  value={editDocType}
                  onChange={(e) => setEditDocType(e.target.value as DocType)}
                  className="mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                >
                  {DOC_TYPE_OPTIONS.map((dt) => (
                    <option key={dt.value} value={dt.value}>
                      {dt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ext-ref"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  Reference no.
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
                <label
                  htmlFor="ext-amount"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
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
                <label
                  htmlFor="ext-period"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  Period
                </label>
                <input
                  id="ext-period"
                  type="text"
                  value={editPeriod}
                  onChange={(e) => setEditPeriod(e.target.value)}
                  placeholder="e.g. CY 2027"
                  className="mt-1 w-full rounded-xl border border-[var(--md-sys-color-outline)]/60 px-3 py-2 text-xs text-[var(--md-sys-color-on-surface)] focus:border-[var(--md-sys-color-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ext-office"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  Office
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
                <label
                  htmlFor="ext-signatory"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  Signed by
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
                <label
                  htmlFor="ext-notes"
                  className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]"
                >
                  Notes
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
                Only the clean version with personal info hidden is saved to records.
              </p>
              <button
                type="button"
                disabled={registering || Boolean(registeredDoc)}
                onClick={() => void handleRegisterDocument()}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--md-sys-color-primary)] px-6 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                <LockKeyhole className="h-4 w-4" />
                {registering ? "Saving..." : registeredDoc ? "Saved" : "Save"}
              </button>
            </div>

            {registeredDoc && (
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl bg-[var(--md-sys-color-primary-container)] p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--md-sys-color-on-primary-container)]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Saved to records ({registeredDoc.docCode})</span>
                  </div>
                  {registeredDoc.evidenceStorage && (
                    <p className="text-xs text-[var(--md-sys-color-on-primary-container)]">
                      {registeredDoc.evidenceStorage === "BLOCKED_RA10173"
                        ? "Photo kept private (personal info found)"
                        : registeredDoc.evidenceStorage === "FIREBASE_STORAGE"
                        ? "Photo saved to cloud"
                        : "Photo saved on this PC"}
                    </p>
                  )}
                  <p className="text-xs text-[var(--md-sys-color-on-primary-container)]">
                    To save another copy, read the paper again.
                  </p>
                </div>
                <Link
                  href="/ledger"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-medium text-white hover:opacity-90"
                >
                  Open records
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
