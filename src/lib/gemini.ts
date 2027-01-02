import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type Part,
} from "@google/genai";
import {
  getBfdpItems,
  getBudgetLines,
  getLedgerDocuments,
  getTamperedDocIds,
  getVouchers,
} from "./db";
import {
  buildAiCacheKey,
  readHybridAiCache,
  writeHybridAiCache,
} from "./ai-cache";
import { redactDeep, redactPii } from "./privacy";
import {
  buildDashboardResponse,
  evaluateVoucher,
  verifyLedgerChain,
} from "./rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "./seed";
import type {
  BriefLanguage,
  CopilotHighlight,
  CopilotResponse,
  CopilotToolTrace,
  DashboardResponse,
  DocType,
  DraftTemplateType,
  ExecutiveBrief,
  OcrExtractedData,
  OcrExtractionResult,
  OfficialDraftResponse,
  OfficialRole,
  SemanticSearchHit,
  SemanticSearchResponse,
} from "./types";

export const ACTIVE_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const ACTIVE_EMBEDDING_MODEL = "gemini-embedding-001";
export const GEMINI_MODEL_CASCADE = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
] as const;

const GEMINI_TIMEOUT_MS = 15_000;

interface SamplePreset {
  rawText: string;
  extracted: OcrExtractedData;
}

const SAMPLE_PRESETS: Record<string, SamplePreset> = {
  annex7_blank: {
    rawText: [
      "REPUBLIC OF THE PHILIPPINES",
      "Barangay Poblacion Uno (Sample CDO)",
      "ANNEX 7 — BUDGET & FINANCIAL ACCOUNTABILITY REPORT (Q3 2026)",
      "Prepared by: Incoming Barangay Treasurer",
      "Section A — Estimated Receipts: PHP 3,987,300.00",
      "RPT: 585,000 | RPT Equal Sharing: 750,000 | CTC: 12,800 | Business Tax: 196,500 | NTA: 1,868,000 | Misc: 575,000",
      "Note: Code 401-01-010 repeated across multiple revenue lines.",
      "Section D — Expenditures: [BLANK / NOT POPULATED]",
    ].join("\n"),
    extracted: {
      title: "Annex 7 — Budget & Financial Accountability Report (Q3 2026)",
      docType: "BFR_ANNEX7",
      office: "Barangay Treasurer",
      period: "Q3 2026",
      refNo: "BFR-A7-2026-Q3-SCAN",
      amount: 3_987_300,
      signatoryRole: "Incoming Barangay Treasurer",
      notes:
        "Detected repeated revenue fingerprint (585k-750k-12.8k-196.5k-1868k-575k), blank Section D expenditures, and duplicate PGCA code 401-01-010.",
      expendituresPopulated: false,
      lineItems: [
        { name: "Real Property Tax", code: "401-01-010", amount: 585_000 },
        { name: "RPT Equal Sharing", code: "401-01-010", amount: 750_000 },
        { name: "Other Taxes (CTC)", code: "401-01-010", amount: 12_800 },
        { name: "National Tax Allotment", code: "401-01-010", amount: 1_868_000 },
      ],
    },
  },
  supplemental_co: {
    rawText: [
      "BARANGAY POBLACION UNO (SAMPLE CDO)",
      "PROPOSED SUPPLEMENTAL APPROPRIATION ORDINANCE NO. 02 S. 2026",
      "Realignment of Capital Outlay — Procurement of 1 Laptop",
      "Budget Line: BL-CO-01 (Code 1-07-05-030)",
      "Revised Allocation: PHP 40,000.00 (Down from PHP 80,000.00)",
      "Signatory: Punong Barangay",
      "Remarks: Realigning PHP 40,000 to emergency drainage desilting prior to rainy season.",
    ].join("\n"),
    extracted: {
      title: "Supplemental Ordinance — Laptop CO Realignment",
      docType: "SUPPLEMENTAL_BUDGET",
      office: "Barangay Treasurer",
      period: "CY 2026",
      refNo: "SUPP-ORD-02-2026",
      amount: 40_000,
      signatoryRole: "Punong Barangay",
      notes:
        "Reduces BL-CO-01 from PHP 80,000 to PHP 40,000; triggers automatic stale-budget check against DV-2026-014.",
      reportedTotalAppropriation: 40_000,
      lineItems: [
        {
          name: "Capital Outlay — Procurement of 1 Laptop",
          code: "1-07-05-030",
          amount: 40_000,
        },
      ],
    },
  },
  bulletin_pii: {
    rawText: [
      "INCOMING NOTICE FOR BARANGAY BULLETIN BOARD POSTING",
      "Source: Municipal Trial Court (Synthetic Sample)",
      "CRIM CASE NO. M-CDO-26-00000-CR",
      "Respondent: Juan Dela Cruz",
      "Contact No.: 0917-000-1234",
      "Email: juan.sample@example.ph",
      "Action Requested: Public posting check under Barangay Secretary office.",
    ].join("\n"),
    extracted: {
      title: "Redacted Court Summons Notice (Internal Log Only)",
      docType: "INCOMING_MEMO",
      office: "Barangay Secretary",
      period: "Oct 2026",
      refNo: "MEMO-PII-2026-10",
      amount: 0,
      signatoryRole: "Barangay Secretary",
      notes:
        "RA 10173 PII detected and redacted before AI processing. Do not post unredacted personal details on the public BFDP bulletin board.",
    },
  },
  canvass_laptop: {
    rawText: [
      "PURCHASE REQUEST & ABSTRACT OF CANVASS",
      "Barangay Poblacion Uno (Sample CDO)",
      "Ref No.: PR-2026-089",
      "Item: 1 Unit Office Laptop (Accounting & BFDP Portal)",
      "Supplier Quote: Northern Tech Supplies Trading (Mock)",
      "Total Amount: PHP 79,500.00",
      "Requested by: BAC Chair",
      "Charged to: Capital Outlay 1-07-05-030 (BL-CO-01)",
    ].join("\n"),
    extracted: {
      title: "Purchase Request — 1 Unit Office Laptop",
      docType: "CANVASS_PR",
      office: "BAC / Procurement",
      period: "CY 2026",
      refNo: "PR-2026-089",
      amount: 79_500,
      signatoryRole: "BAC Chair",
      notes:
        "Single-unit office laptop canvass against BL-CO-01 (PHP 80,000 baseline allocation). Verify active ordinance version before DV approval.",
      lineItems: [
        {
          name: "Office Laptop (1 unit)",
          code: "1-07-05-030",
          amount: 79_500,
        },
      ],
    },
  },
  sheets_tsv: {
    rawText: [
      "Account Code\tAccount Title\tQ3 Appropriation\tObligated\tBalance",
      "5-01-02-050\tPersonal Services (Honoraria & Bonuses)\t2298925\t574731.25\t1724193.75",
      "5-02-03-010\tMOOE General Admin & JO Payroll\t1463836\t382400\t1081436",
      "1-07-05-030\tCapital Outlay — 1 Laptop\t80000\t0\t80000",
      "1-07-03-010-C\t20% Dev Fund — Multipurpose Outpost\t100000\t0\t100000",
    ].join("\n"),
    extracted: {
      title: "Google Sheets Export — CY 2026 Appropriations Snapshot",
      docType: "BFR_ANNEX7",
      office: "Barangay Treasurer",
      period: "Q3 2026",
      refNo: "GSHEETS-Q3-2026",
      amount: 3_942_761,
      signatoryRole: "Barangay Treasurer",
      notes:
        "Parsed 4 tabular rows pasted from Google Sheets (TSV). Ready for cross-check against active ordinance baseline and ledger sealing.",
      expendituresPopulated: true,
      lineItems: [
        {
          name: "Personal Services (Honoraria & Bonuses)",
          code: "5-01-02-050",
          amount: 2_298_925,
        },
        {
          name: "MOOE General Admin & JO Payroll",
          code: "5-02-03-010",
          amount: 1_463_836,
        },
        {
          name: "Capital Outlay — 1 Laptop",
          code: "1-07-05-030",
          amount: 80_000,
        },
        {
          name: "20% Dev Fund — Multipurpose Outpost",
          code: "1-07-03-010-C",
          amount: 100_000,
        },
      ],
    },
  },
};

SAMPLE_PRESETS.canvass = SAMPLE_PRESETS.canvass_laptop;
SAMPLE_PRESETS.annex7 = SAMPLE_PRESETS.annex7_blank;

function withTimeout<T>(promise: Promise<T>, ms = GEMINI_TIMEOUT_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Gemini request timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isRetriableModelError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return /(?:404|429|503|500|NOT_FOUND|RESOURCE_EXHAUSTED|UNAVAILABLE|quota|overloaded|timed out)/i.test(
    message
  );
}

async function callGeminiCascade<T>(
  ai: GoogleGenAI,
  runner: (model: string) => Promise<T>
): Promise<{ result: T; modelUsed: string }> {
  let lastError: unknown;
  for (const model of GEMINI_MODEL_CASCADE) {
    try {
      const result = await withTimeout(runner(model), GEMINI_TIMEOUT_MS);
      return { result, modelUsed: model };
    } catch (err) {
      lastError = err;
      if (!isRetriableModelError(err)) {
        break;
      }
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini models in cascade failed.");
}

function inferDocType(text: string): DocType {
  const lower = text.toLowerCase();
  if (lower.includes("annex 7") || lower.includes("bfr")) return "BFR_ANNEX7";
  if (lower.includes("supplemental")) return "SUPPLEMENTAL_BUDGET";
  if (lower.includes("bdrrmf") || lower.includes("calamity")) return "BDRRMF";
  if (lower.includes("bfdp") || lower.includes("full disclosure")) return "BFDP";
  if (lower.includes("canvass") || lower.includes("purchase request"))
    return "CANVASS_PR";
  if (lower.includes("voucher") || /\bdv-\d+/i.test(text)) return "VOUCHER";
  if (lower.includes("ordinance") || lower.includes("appropriation"))
    return "ORDINANCE";
  if (lower.includes("ira") || lower.includes("20% dev"))
    return "IRA_DISCLOSURE";
  return "INCOMING_MEMO";
}

function parseAmountFromText(text: string): number {
  const match = text.match(/(?:PHP|₱)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (!match) return 0;
  const val = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(val) ? val : 0;
}

function parseTabularLineItems(
  text: string
): { name: string; code?: string; amount: number }[] {
  const rows = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const items: { name: string; code?: string; amount: number }[] = [];

  for (const row of rows) {
    const delim = row.includes("\t") ? "\t" : row.includes(",") ? "," : null;
    if (!delim) continue;
    const cols = row.split(delim).map((c) => c.trim().replace(/^"|"$/g, ""));
    if (cols.length < 3) continue;
    // Skip header rows
    if (/code|account|title|item/i.test(cols[0]) && !/\d{2,}/.test(cols[0])) {
      continue;
    }
    const maybeAmt = Number(cols[2].replace(/[₱,\s]/g, ""));
    if (!Number.isFinite(maybeAmt) || maybeAmt <= 0) continue;
    items.push({
      code: cols[0].slice(0, 32),
      name: cols[1].slice(0, 90),
      amount: maybeAmt,
    });
  }
  return items;
}

function parseDeterministicExtraction(
  redactedText: string,
  sampleId?: string,
  fileName?: string
): OcrExtractedData {
  if (sampleId && SAMPLE_PRESETS[sampleId]) {
    return SAMPLE_PRESETS[sampleId].extracted;
  }

  const tabularItems = parseTabularLineItems(redactedText);
  const tabularSum = tabularItems.reduce((s, item) => s + item.amount, 0);
  const docType =
    tabularItems.length >= 2 ? "BFR_ANNEX7" : inferDocType(redactedText);
  const amount =
    tabularItems.length >= 2 ? tabularSum : parseAmountFromText(redactedText);
  const refMatch = redactedText.match(
    /(?:REF(?:\s*NO\.?)?|DV|PR|ORD|MEMO|BFR)[-\s:#]*([A-Z0-9-]{4,24})/i
  );
  const periodMatch = redactedText.match(
    /\b(Q[1-4]\s*20\d{2})\b|(?<!-)\b((?:CY|FY)(?:[-\s]*)20\d{2})\b/i
  );
  const extractedPeriod = periodMatch
    ? (periodMatch[1] || periodMatch[2]).replace(/-/g, " ").toUpperCase()
    : "";
  const firstLine =
    redactedText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.length > 4) ||
    fileName ||
    "Scanned Barangay Document";

  const office =
    docType === "CANVASS_PR"
      ? "BAC / Procurement"
      : docType === "BDRRMF"
        ? "BDRRMC"
        : docType === "INCOMING_MEMO" || docType === "BFDP"
          ? "Barangay Secretary"
          : "Barangay Treasurer";

  return {
    title:
      tabularItems.length >= 2
        ? `Spreadsheet Import (${tabularItems.length} rows)`
        : firstLine.slice(0, 90),
    docType,
    office,
    period: extractedPeriod,
    refNo: refMatch
      ? refMatch[1].toUpperCase()
      : `DOC-${Date.now().toString().slice(-5)}`,
    amount,
    signatoryRole:
      docType === "CANVASS_PR"
        ? "BAC Chair"
        : docType === "INCOMING_MEMO"
          ? "Barangay Secretary"
          : "Incoming Barangay Treasurer",
    notes:
      tabularItems.length >= 2
        ? `Parsed ${tabularItems.length} CSV/TSV rows deterministically after RA 10173 PII screening.`
        : "Extracted deterministically in offline fallback mode after RA 10173 PII screening.",
    lineItems: tabularItems.length > 0 ? tabularItems : undefined,
    expendituresPopulated:
      docType === "BFR_ANNEX7"
        ? !/blank|not populated/i.test(redactedText)
        : undefined,
  };
}

export interface ExtractDocumentInput {
  rawText?: string;
  sampleId?: string;
  fileName?: string;
  mimeType?: string;
  base64Data?: string;
  attestedNoPii?: boolean;
  offlineMode?: boolean;
}

export async function extractDocumentWithGemini(
  input: ExtractDocumentInput
): Promise<OcrExtractionResult> {
  const preset = input.sampleId ? SAMPLE_PRESETS[input.sampleId] : undefined;
  const sourceText = (input.rawText?.trim() || preset?.rawText || "").trim();
  const { redactedText, findings, wasRedacted: textRedacted } =
    redactPii(sourceText);
  const fileNameCheck = redactPii(input.fileName ?? "");
  const fallbackExtracted = parseDeterministicExtraction(
    redactedText,
    input.sampleId,
    fileNameCheck.redactedText || undefined
  );

  const hasImage = Boolean(input.base64Data && input.mimeType);
  const canAttachImage = hasImage && Boolean(input.attestedNoPii) && !textRedacted;
  const baseWasRedacted = textRedacted || fileNameCheck.wasRedacted;

  const apiKey = process.env.GEMINI_API_KEY;
  if (hasImage && !redactedText && !canAttachImage) {
    return {
      aiMode: "OFFLINE_DETERMINISTIC",
      rawTextPreview: sourceText.slice(0, 420),
      redactedTextPreview: redactedText.slice(0, 420),
      piiFindings: findings,
      wasRedacted: baseWasRedacted,
      extracted: fallbackExtracted,
      warning:
        "Image/PDF was not sent to Gemini because it was not confirmed free of citizen personal data.",
    };
  }

  const shouldCallGemini =
    !input.offlineMode &&
    Boolean(apiKey) &&
    (Boolean(redactedText) || canAttachImage);

  if (!shouldCallGemini) {
    return {
      aiMode: "OFFLINE_DETERMINISTIC",
      rawTextPreview: sourceText.slice(0, 420),
      redactedTextPreview: redactedText.slice(0, 420),
      piiFindings: findings,
      wasRedacted: baseWasRedacted,
      extracted: fallbackExtracted,
      warning: !apiKey
        ? "GEMINI_API_KEY not configured — using offline deterministic extractor."
        : input.offlineMode
          ? "Offline fallback mode selected — deterministic parser used."
          : undefined,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: apiKey! });
    const promptText = [
      "You are extracting structured metadata from a Philippine barangay governance document.",
      "Do NOT include any personal names, phone numbers, emails, or criminal case IDs. Preserve [REDACTED_*] tokens.",
      'For "period", return an empty string "" if the document does not state a period or year. Do not guess or invent a year.',
      redactedText
        ? `Redacted text:\n${redactedText}`
        : "Extract from the attached image.",
    ].join("\n\n");

    const parts: Part[] = [{ text: promptText }];
    if (canAttachImage && input.base64Data && input.mimeType) {
      parts.push({
        inlineData: {
          mimeType: input.mimeType,
          data: input.base64Data,
        },
      });
    }

    const { result: response } = await callGeminiCascade(ai, (model) =>
      ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              docType: {
                type: Type.STRING,
                enum: [
                  "ORDINANCE",
                  "SUPPLEMENTAL_BUDGET",
                  "BFR_ANNEX7",
                  "BFDP",
                  "BDRRMF",
                  "IRA_DISCLOSURE",
                  "CANVASS_PR",
                  "VOUCHER",
                  "INCOMING_MEMO",
                ],
              },
              office: { type: Type.STRING },
              period: { type: Type.STRING },
              refNo: { type: Type.STRING },
              amount: { type: Type.NUMBER },
              signatoryRole: { type: Type.STRING },
              notes: { type: Type.STRING },
              expendituresPopulated: { type: Type.BOOLEAN },
            },
            required: [
              "title",
              "docType",
              "office",
              "period",
              "refNo",
              "amount",
              "signatoryRole",
              "notes",
            ],
          },
        },
      })
    );

    const parsed = JSON.parse(response.text || "{}") as Partial<OcrExtractedData>;
    const geminiPeriod = typeof parsed.period === "string" ? parsed.period.trim() : "";
    let resolvedPeriod = geminiPeriod || fallbackExtracted.period;
    if (redactedText) {
      const textForYearCheck = redactedText.replace(
        /\b(?!(?:CY|FY|JAN|JANUARY|FEB|FEBRUARY|MAR|MARCH|APR|APRIL|MAY|JUN|JUNE|JUL|JULY|AUG|AUGUST|SEP|SEPT|SEPTEMBER|OCT|OCTOBER|NOV|NOVEMBER|DEC|DECEMBER)-)[A-Za-z]+-[A-Za-z0-9-]+\b/gi,
        " "
      );
      const yearMatch = geminiPeriod.match(/\b(20\d{2})\b/);
      const yearPattern = yearMatch
        ? new RegExp(`(?<!\\d)${yearMatch[1]}(?!\\d)`)
        : null;
      if (yearPattern && yearPattern.test(textForYearCheck)) {
        resolvedPeriod = geminiPeriod;
      } else {
        resolvedPeriod = fallbackExtracted.period;
      }
    }
    const rawMerged: OcrExtractedData = {
      title: parsed.title || fallbackExtracted.title,
      docType: (parsed.docType as DocType) || fallbackExtracted.docType,
      office: parsed.office || fallbackExtracted.office,
      period: resolvedPeriod,
      refNo:
        parsed.refNo && !parsed.refNo.includes("[REDACTED")
          ? parsed.refNo
          : fallbackExtracted.refNo,
      amount:
        typeof parsed.amount === "number" && Number.isFinite(parsed.amount)
          ? parsed.amount
          : fallbackExtracted.amount,
      signatoryRole: parsed.signatoryRole || fallbackExtracted.signatoryRole,
      notes: parsed.notes || fallbackExtracted.notes,
      expendituresPopulated:
        typeof parsed.expendituresPopulated === "boolean"
          ? parsed.expendituresPopulated
          : fallbackExtracted.expendituresPopulated,
      lineItems: fallbackExtracted.lineItems,
      reportedTotalAppropriation: fallbackExtracted.reportedTotalAppropriation,
    };
    const { value: merged, wasRedacted: outputRedacted } =
      redactDeep(rawMerged);

    return {
      aiMode: "GEMINI_FLASH",
      rawTextPreview: sourceText.slice(0, 420),
      redactedTextPreview: redactedText.slice(0, 420),
      piiFindings: findings,
      wasRedacted: baseWasRedacted || outputRedacted,
      extracted: merged,
    };
  } catch (err) {
    return {
      aiMode: "OFFLINE_DETERMINISTIC",
      rawTextPreview: sourceText.slice(0, 420),
      redactedTextPreview: redactedText.slice(0, 420),
      piiFindings: findings,
      wasRedacted: baseWasRedacted,
      extracted: fallbackExtracted,
      warning: `Gemini fallback triggered: ${err instanceof Error ? err.message : "Unknown error"}`,
    };
  }
}

function languageInstruction(language: BriefLanguage): string {
  if (language === "ceb") {
    return "Write in natural, respectful Cagayan de Oro civic Bisaya/Cebuano (keep statutory citations, PHP numbers, document codes, and agency acronyms in English).";
  }
  if (language === "tl") {
    return "Write in clear, formal Filipino/Tagalog suitable for a barangay council briefing (keep statutory citations, PHP numbers, document codes, and agency acronyms intact).";
  }
  return "Write in crisp, formal Philippine civic English.";
}

export function buildDeterministicBrief(
  dashboard: DashboardResponse,
  language: BriefLanguage = "en",
  role: OfficialRole = "Punong Barangay"
): ExecutiveBrief {
  const { kpis, alerts, bdrrmfSummary } = dashboard;
  const criticalTitles = alerts
    .filter((a) => a.severity === "CRITICAL")
    .slice(0, 3)
    .map((a) => a.title);

  const budgetStr = kpis.totalBudget.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
  });
  const spentStr = kpis.totalSpent.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
  });
  const pendingStr = kpis.pendingVouchersAmount.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
  });
  const bdrrmfUtilStr = bdrrmfSummary.utilized.toLocaleString("en-PH");
  const expiringStr = bdrrmfSummary.year5ExpiringAmount.toLocaleString("en-PH");

  let whatIsHappening: string[];
  let whatMightHappenNext: string[];
  let whatShouldWeDoNow: ExecutiveBrief["whatShouldWeDoNow"];

  if (language === "ceb") {
    whatIsHappening = [
      `Ang gi-aprobahan nga budget para sa CY ${dashboard.fiscalYear} kay PHP ${budgetStr}; PHP ${spentStr} na ang nagasto ug PHP ${pendingStr} ang naghulat sa ${kpis.pendingVouchersCount} ka pending vouchers.`,
      `Nakakita ang Radar og ${kpis.totalAlerts} ka isyu (${kpis.criticalAlerts} Critical, ${kpis.highAlerts} High). ${criticalTitles.length > 0 ? `Nag-una nga mga alerto: ${criticalTitles.join("; ")}.` : "Walay critical nga overdraft o tamper sa ledger."}`,
      `Ang SHA-256 ledger integrity kay ${kpis.chainIntegrity ? "VERIFIED" : "MAY TAMPER"} (${kpis.verifiedDocs}/${kpis.totalDocs} ka dokumento sakto). Ang BFDP Q3 naa sa ${kpis.bfdpPostedCount}/${kpis.bfdpTotalCount} ka posted slots.`,
    ];
    whatMightHappenNext = [
      kpis.criticalAlerts > 0
        ? `Kung dili masulbad ang mga critical voucher overdraft o tamper, posibleng makadawat ang barangay og COA Notice of Disallowance (ND) ug malangan ang mga pagbayad.`
        : "Ang padayon nga pag-verify sa hash makapugong sa dili awtorisado nga disbursement panahon sa turnover.",
      `${bdrrmfSummary.utilizationPct}% pa lang sa BDRRMF (PHP ${bdrrmfUtilStr}) ang nagamit — naay risgo nga ma-revert ang PHP ${expiringStr} (${bdrrmfSummary.year5Label}) balik sa General Fund.`,
      "Ang pagbalik-balik sa parehong Annex 7 revenue figures nga blangko ang Section D makapahuyang sa compliance sa City Accounting ug DILG.",
    ];
    whatShouldWeDoNow = [
      {
        office: "Barangay Treasurer",
        action:
          "I-hold usa ang mga gi-flag nga critical vouchers, tul-iron ang PHP 80,000 summary formula error, ug ayohon ang Form 2 QRF/SK labels.",
        priority: "URGENT",
      },
      {
        office: role,
        action:
          "Tan-awa ang SHA-256 verification snapshot sa dili pa mopirma ug ipasaka sa Sangguniang Barangay ang gikinahanglang supplemental realignment.",
        priority: "URGENT",
      },
      {
        office: "BDRRMC",
        action: `Magpatawag og meeting para makompleto ang ${bdrrmfSummary.pendingDeliverables.join(", ")} ug magamit ang hapit na ma-expire nga ${bdrrmfSummary.year5Label} STF balance.`,
        priority: "SOON",
      },
      {
        office: "Barangay Secretary",
        action:
          "Tul-iron ang titulo sa Project C sa 20% Development Fund posting ug ipadayon ang RA 10173 redaction sa mga legal notice.",
        priority: "SOON",
      },
    ];
  } else if (language === "tl") {
    whatIsHappening = [
      `Ang kabuuang pondo para sa CY ${dashboard.fiscalYear} ay PHP ${budgetStr}; PHP ${spentStr} na ang nagastos at PHP ${pendingStr} ang nakabinbin sa ${kpis.pendingVouchersCount} na voucher.`,
      `Nagtala ang Radar ng ${kpis.totalAlerts} na alerto (${kpis.criticalAlerts} Critical, ${kpis.highAlerts} High). ${criticalTitles.length > 0 ? `Pangunahing kritikal: ${criticalTitles.join("; ")}.` : "Walang kritikal na overdraft o tamper na nakita."}`,
      `Ang integridad ng SHA-256 ledger ay ${kpis.chainIntegrity ? "VERIFIED" : "MAY TAMPER"} (${kpis.verifiedDocs}/${kpis.totalDocs} na dokumento). Ang BFDP Q3 ay nasa ${kpis.bfdpPostedCount}/${kpis.bfdpTotalCount} na posted slots.`,
    ];
    whatMightHappenNext = [
      kpis.criticalAlerts > 0
        ? "Kapag hindi naayos ang kritikal na overdraft o tamper sa ledger, may panganib ng COA Notice of Disallowance (ND) sa post-audit."
        : "Ang tuloy-tuloy na hash verification ay pumipigil sa hindi awtorisadong paglabas ng pondo.",
      `${bdrrmfSummary.utilizationPct}% pa lamang ng BDRRMF (PHP ${bdrrmfUtilStr}) ang nagagamit, kaya nanganganib ma-revert ang PHP ${expiringStr} (${bdrrmfSummary.year5Label}).`,
      "Ang paulit-ulit na Annex 7 revenue na walang Section D expenditures ay nagpapahina ng pagsunod sa City Accounting at DILG.",
    ];
    whatShouldWeDoNow = [
      {
        office: "Barangay Treasurer",
        action:
          "Pansamantalang i-hold ang mga kritikal na voucher, itama ang PHP 80,000 summary formula error, at iwasto ang Form 2 QRF/SK labels.",
        priority: "URGENT",
      },
      {
        office: role,
        action:
          "Suriin ang SHA-256 snapshot bago lumagda at talakayin ang supplemental realignment sa Sangguniang Barangay.",
        priority: "URGENT",
      },
      {
        office: "BDRRMC",
        action: `Tapusin ang mga kulang na dokumento (${bdrrmfSummary.pendingDeliverables.join(", ")}) at obligahin ang papalapit mag-expire na ${bdrrmfSummary.year5Label} STF.`,
        priority: "SOON",
      },
      {
        office: "Barangay Secretary",
        action:
          "Iwasto ang pamagat ng Project C sa 20% Dev Fund disclosure board at panatilihin ang RA 10173 redaction.",
        priority: "SOON",
      },
    ];
  } else {
    whatIsHappening = [
      `CY ${dashboard.fiscalYear} enacted appropriation totals PHP ${budgetStr} with PHP ${spentStr} spent and PHP ${pendingStr} across ${kpis.pendingVouchersCount} pending vouchers.`,
      `Radar flagged ${kpis.totalAlerts} active issues (${kpis.criticalAlerts} Critical, ${kpis.highAlerts} High). ${criticalTitles.length > 0 ? `Top critical items: ${criticalTitles.join("; ")}.` : "No critical voucher or tamper breaches detected."}`,
      `Ledger SHA-256 chain status is ${kpis.chainIntegrity ? "VERIFIED" : "COMPROMISED"} (${kpis.verifiedDocs}/${kpis.totalDocs} documents valid). BFDP Q3 monitoring shows ${kpis.bfdpPostedCount}/${kpis.bfdpTotalCount} slots posted.`,
    ];
    whatMightHappenNext = [
      kpis.criticalAlerts > 0
        ? "Unresolved critical voucher overdrafts or tampered ledger documents risk COA Notice of Disallowance (ND) during post-audit and could stall pending disbursements."
        : "Continued adherence to hash-linked voucher checks prevents unauthorized disbursements during mid-term turnovers.",
      `Only ${bdrrmfSummary.utilizationPct}% of BDRRMF (PHP ${bdrrmfUtilStr}) is utilized, exposing PHP ${expiringStr} (${bdrrmfSummary.year5Label}) to statutory reversion if not obligated.`,
      "Repeating identical Annex 7 revenue figures with blank Section D expenditures weakens DILG/City Accountant reporting compliance heading into Q4 closing.",
    ];
    whatShouldWeDoNow = [
      {
        office: "Barangay Treasurer",
        action:
          kpis.criticalAlerts > 0
            ? "Hold flagged critical vouchers immediately, correct the PHP 80,000 summary formula error, and reconcile Form 2 QRF/SK labels."
            : "Reconcile Form 2 QRF rounding (PHP 1) and update Annex 7 Section D with actual Q3 disbursements.",
        priority: "URGENT",
      },
      {
        office: role,
        action:
          "Review hash-chain verification snapshot before signing any pending disbursement voucher and table supplemental realignments before the Sangguniang Barangay.",
        priority: "URGENT",
      },
      {
        office: "BDRRMC",
        action: `Convene emergency session to submit pending deliverables (${bdrrmfSummary.pendingDeliverables.join(", ")}) and obligate expiring ${bdrrmfSummary.year5Label} STF balance.`,
        priority: "SOON",
      },
      {
        office: "Barangay Secretary",
        action:
          "Correct Project C title on the 20% Development Fund public disclosure board and maintain RA 10173 redaction on incoming court/legal notices.",
        priority: "SOON",
      },
      {
        office: "BAC / Procurement",
        action:
          "Re-certify pending purchase requests against the active budget version hash before issuing notices to proceed.",
        priority: "ROUTINE",
      },
    ];
  }

  return {
    generatedAt: new Date().toISOString(),
    aiMode: "OFFLINE_DETERMINISTIC",
    language,
    modelUsed: "offline-deterministic",
    barangayName: dashboard.barangayName,
    fiscalYear: dashboard.fiscalYear,
    whatIsHappening,
    whatMightHappenNext,
    whatShouldWeDoNow,
    ledgerHashSnapshot: dashboard.latestLedgerHash,
    kpiSummary: {
      totalBudget: kpis.totalBudget,
      criticalAlerts: kpis.criticalAlerts,
      verifiedDocs: kpis.verifiedDocs,
      totalDocs: kpis.totalDocs,
    },
  };
}

export async function generateBriefWithGemini(
  dashboard: DashboardResponse,
  offlineMode = false,
  language: BriefLanguage = "en",
  role: OfficialRole = "Punong Barangay"
): Promise<ExecutiveBrief> {
  const startedAt = Date.now();
  const cacheKey = buildAiCacheKey({
    kind: "brief",
    ledgerHash: dashboard.latestLedgerHash,
    role,
    language,
    query: offlineMode ? "brief:offline" : "brief:live",
  });

  const cached = await readHybridAiCache<ExecutiveBrief>({
    cacheKey,
    ledgerHash: dashboard.latestLedgerHash,
    offlineMode,
  });
  if (cached) {
    return {
      ...cached.data,
      cacheStatus: cached.status,
      latencyMs: Date.now() - startedAt,
      cacheKey,
    };
  }

  const deterministic = buildDeterministicBrief(dashboard, language, role);
  const apiKey = process.env.GEMINI_API_KEY;
  if (offlineMode || !apiKey) {
    const out: ExecutiveBrief = {
      ...deterministic,
      cacheStatus: "MISS",
      latencyMs: Date.now() - startedAt,
      cacheKey,
    };
    writeHybridAiCache({
      cacheKey,
      kind: "brief",
      ledgerHash: dashboard.latestLedgerHash,
      modelUsed: out.modelUsed ?? "offline-deterministic",
      data: out,
      offlineMode: true,
    });
    return out;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const summaryPayload = {
      barangayName: dashboard.barangayName,
      fiscalYear: dashboard.fiscalYear,
      briefingAudienceRole: role,
      kpis: dashboard.kpis,
      topAlerts: dashboard.alerts.slice(0, 6).map((a) => ({
        severity: a.severity,
        title: a.title,
        office: a.office,
        recommendation: a.recommendation,
      })),
      bdrrmfSummary: dashboard.bdrrmfSummary,
      latestLedgerHash: dashboard.latestLedgerHash.slice(0, 16),
    };

    const { result: response, modelUsed } = await callGeminiCascade(
      ai,
      (model) =>
        ai.models.generateContent({
          model,
          contents: [
            `Create a concise executive session brief tailored for the ${role} of a Philippine barangay.`,
            languageInstruction(language),
            "Ground strictly in the anonymized JSON snapshot below. Never invent amounts, never include personal names, and never block signing (advisory only).",
            JSON.stringify(summaryPayload),
          ].join("\n"),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                whatIsHappening: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                whatMightHappenNext: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                whatShouldWeDoNow: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      office: { type: Type.STRING },
                      action: { type: Type.STRING },
                      priority: {
                        type: Type.STRING,
                        enum: ["URGENT", "SOON", "ROUTINE"],
                      },
                    },
                    required: ["office", "action", "priority"],
                  },
                },
              },
              required: [
                "whatIsHappening",
                "whatMightHappenNext",
                "whatShouldWeDoNow",
              ],
            },
          },
        })
    );

    const parsed = JSON.parse(response.text || "{}") as Partial<ExecutiveBrief>;
    if (
      !Array.isArray(parsed.whatIsHappening) ||
      !Array.isArray(parsed.whatMightHappenNext) ||
      !Array.isArray(parsed.whatShouldWeDoNow)
    ) {
      return deterministic;
    }

    const result: ExecutiveBrief = {
      ...deterministic,
      aiMode: "GEMINI_FLASH",
      language,
      modelUsed,
      cacheStatus: "MISS",
      latencyMs: Date.now() - startedAt,
      cacheKey,
      whatIsHappening: parsed.whatIsHappening.slice(0, 4),
      whatMightHappenNext: parsed.whatMightHappenNext.slice(0, 4),
      whatShouldWeDoNow: parsed.whatShouldWeDoNow.slice(0, 6),
    };
    writeHybridAiCache({
      cacheKey,
      kind: "brief",
      ledgerHash: dashboard.latestLedgerHash,
      modelUsed,
      data: result,
      offlineMode,
    });
    return result;
  } catch {
    return {
      ...deterministic,
      cacheStatus: "MISS",
      latencyMs: Date.now() - startedAt,
      cacheKey,
    };
  }
}

// ---------- Function Calling Copilot ----------

function loadLiveDashboardSnapshot(): DashboardResponse {
  return buildDashboardResponse({
    barangayName: BARANGAY_NAME,
    fiscalYear: FISCAL_YEAR,
    ordinanceRef: BASE_ORDINANCE_REF,
    budgetLines: getBudgetLines(),
    vouchers: getVouchers(),
    ledgerDocs: getLedgerDocuments(),
    bfdpItems: getBfdpItems(),
    tamperedDocIds: getTamperedDocIds(),
  });
}

const COPILOT_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "get_budget_summary",
    description:
      "Retrieve CY 2026 active barangay budget lines, allocations, spent amounts, remaining balances, versions, and statutory ratio gauges.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        budgetLineId: {
          type: Type.STRING,
          description: "Optional budget line ID like BL-CO-01 to focus on.",
        },
      },
    },
  },
  {
    name: "get_voucher_checks",
    description:
      "Retrieve disbursement vouchers with stale-budget and overdraft cross-check statuses, remaining balances, and reasons.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        onlyFlagged: {
          type: Type.BOOLEAN,
          description: "Set true to return only STALE or OVERDRAFT vouchers.",
        },
      },
    },
  },
  {
    name: "get_active_alerts",
    description:
      "Retrieve active early-warning governance radar alerts sorted by severity (CRITICAL, HIGH, MEDIUM, INFO).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        severity: {
          type: Type.STRING,
          description: "Optional filter: CRITICAL, HIGH, MEDIUM, or INFO.",
        },
      },
    },
  },
  {
    name: "verify_ledger_integrity",
    description:
      "Verify the SHA-256 hash chain across all sealed barangay ledger documents and report any tampered records.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "get_bdrrmf_and_bfdp_status",
    description:
      "Retrieve BDRRMF utilization, Special Trust Fund expiring balance, pending deliverables, and BFDP Q3 posting slots.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
];

function executeCopilotTool(
  name: string,
  args: Record<string, unknown>
): { data: unknown; trace: CopilotToolTrace } {
  const dash = loadLiveDashboardSnapshot();

  switch (name) {
    case "get_budget_summary": {
      const targetId =
        typeof args.budgetLineId === "string" ? args.budgetLineId.trim() : "";
      const allLines = getBudgetLines();
      const filtered = targetId
        ? allLines.filter((l) => l.id === targetId || l.code === targetId)
        : allLines;
      return {
        data: {
          totalBudget: dash.kpis.totalBudget,
          totalSpent: dash.kpis.totalSpent,
          ordinanceRef: dash.ordinanceRef,
          budgetLines: filtered.map((l) => ({
            id: l.id,
            code: l.code,
            category: l.category,
            name: l.name,
            allocatedAmount: l.allocatedAmount,
            spentAmount: l.spentAmount,
            remaining: Number((l.allocatedAmount - l.spentAmount).toFixed(2)),
            version: l.version,
            ordinanceRef: l.ordinanceRef,
          })),
          statutoryGauges: dash.statutoryGauges,
        },
        trace: {
          name,
          summary: targetId
            ? `Queried budget line ${targetId} (${filtered.length} match)`
            : `Read ${allLines.length} CY 2026 budget lines (PHP ${dash.kpis.totalBudget.toLocaleString("en-PH")})`,
        },
      };
    }

    case "get_voucher_checks": {
      const onlyFlagged = Boolean(args.onlyFlagged);
      const lines = getBudgetLines();
      const byId = new Map(lines.map((l) => [l.id, l]));
      const evaluated = getVouchers().map((v) =>
        evaluateVoucher(v, byId.get(v.budgetLineId))
      );
      const list = onlyFlagged
        ? evaluated.filter((v) => v.checkStatus !== "PASS")
        : evaluated;
      const flaggedCount = evaluated.filter((v) => v.checkStatus !== "PASS").length;
      return {
        data: {
          totalVouchers: evaluated.length,
          flaggedCount,
          vouchers: list.map((v) => ({
            refNo: v.refNo,
            title: v.title,
            budgetLineId: v.budgetLineId,
            amount: v.amount,
            citedVersion: v.citedBudgetVersion,
            currentVersion: v.currentBudgetVersion,
            remainingAfter: v.remainingAfter,
            checkStatus: v.checkStatus,
            reasons: v.checkReasons,
          })),
        },
        trace: {
          name,
          summary: `Checked ${list.length} voucher(s); ${flaggedCount} flagged`,
        },
      };
    }

    case "get_active_alerts": {
      const sev =
        typeof args.severity === "string" ? args.severity.toUpperCase() : "";
      const list = sev
        ? dash.alerts.filter((a) => a.severity === sev)
        : dash.alerts;
      return {
        data: {
          totalAlerts: dash.kpis.totalAlerts,
          criticalCount: dash.kpis.criticalAlerts,
          highCount: dash.kpis.highAlerts,
          alerts: list.map((a) => ({
            code: a.code,
            severity: a.severity,
            title: a.title,
            description: a.description,
            recommendation: a.recommendation,
            office: a.office,
            statutoryRef: a.statutoryRef,
          })),
        },
        trace: {
          name,
          summary: `Retrieved ${list.length} radar alert(s)${sev ? ` [${sev}]` : ""}`,
        },
      };
    }

    case "verify_ledger_integrity": {
      const docs = getLedgerDocuments();
      const verification = verifyLedgerChain(docs);
      const failed = verification.results
        .filter((r) => !r.valid)
        .map((r) => ({
          id: r.id,
          docCode: r.docCode,
          reason: r.tamperReason,
        }));
      return {
        data: {
          chainValid: verification.chainValid,
          verifiedCount: verification.verifiedCount,
          totalCount: verification.totalCount,
          latestLedgerHash: dash.latestLedgerHash.slice(0, 16),
          tamperedDocuments: failed,
        },
        trace: {
          name,
          summary: verification.chainValid
            ? `Verified ${verification.verifiedCount}/${verification.totalCount} SHA-256 links`
            : `TAMPER DETECTED: ${failed.length} invalid record(s)`,
        },
      };
    }

    case "get_bdrrmf_and_bfdp_status": {
      return {
        data: {
          bdrrmf: dash.bdrrmfSummary,
          bfdpPostedCount: dash.kpis.bfdpPostedCount,
          bfdpTotalCount: dash.kpis.bfdpTotalCount,
          bfdpItems: dash.bfdpItems,
        },
        trace: {
          name,
          summary: `BDRRMF ${dash.bdrrmfSummary.utilizationPct}% utilized; BFDP ${dash.kpis.bfdpPostedCount}/${dash.kpis.bfdpTotalCount}`,
        },
      };
    }

    default:
      return {
        data: { error: `Unknown tool: ${name}` },
        trace: { name, summary: "Unsupported tool name" },
      };
  }
}

function formatVoucherStatusPlain(status?: string): string {
  switch (status) {
    case "STALE_AND_OVERDRAFT":
      return "Outdated and over";
    case "OVERDRAFT":
      return "Over budget";
    case "STALE":
      return "Outdated version";
    default:
      return "Within budget";
  }
}

export function buildCopilotHighlights(
  toolNames: Set<string>
): CopilotHighlight[] {
  const dash = loadLiveDashboardSnapshot();
  const highlights: CopilotHighlight[] = [];
  const includeAll = toolNames.size === 0;

  if (includeAll || toolNames.has("get_voucher_checks")) {
    const lines = getBudgetLines();
    const byId = new Map(lines.map((l) => [l.id, l]));
    const evaluated = getVouchers().map((v) =>
      evaluateVoucher(v, byId.get(v.budgetLineId))
    );
    const flagged = evaluated.filter((v) => v.checkStatus !== "PASS");
    if (flagged.length > 0) {
      for (const v of flagged.slice(0, 2)) {
        const shortfall =
          typeof v.remainingAfter === "number" && v.remainingAfter < 0
            ? `Short by PHP ${Math.abs(v.remainingAfter).toLocaleString("en-PH", {
                minimumFractionDigits: 2,
              })}.`
            : `PHP ${v.amount.toLocaleString("en-PH", {
                minimumFractionDigits: 2,
              })} on ${v.budgetLineCode ?? v.budgetLineId}.`;
        highlights.push({
          id: `voucher-${v.refNo}`,
          label: v.refNo,
          value: formatVoucherStatusPlain(v.checkStatus),
          detail: `${v.title}. ${shortfall}`,
          tone:
            v.checkStatus === "STALE" ? "warning" : "error",
          href: "/vouchers",
        });
      }
    } else {
      highlights.push({
        id: "vouchers-ok",
        label: "Pending vouchers",
        value: "All within budget",
        detail: `${evaluated.length} pending vouchers checked against active lines.`,
        tone: "ok",
        href: "/vouchers",
      });
    }
  }

  if (includeAll || toolNames.has("get_active_alerts")) {
    highlights.push({
      id: "alerts-summary",
      label: "Items to report",
      value: `${dash.kpis.criticalAlerts} urgent, ${dash.kpis.highAlerts} high`,
      detail: dash.alerts[0]?.title ?? "No urgent alerts found.",
      tone: dash.kpis.criticalAlerts > 0 ? "error" : "warning",
      href: "/",
    });
  }

  if (includeAll || toolNames.has("get_bdrrmf_and_bfdp_status")) {
    highlights.push({
      id: "bdrrmf-watch",
      label: "Disaster fund",
      value: `${dash.bdrrmfSummary.utilizationPct}% used`,
      detail: `PHP ${dash.bdrrmfSummary.year5ExpiringAmount.toLocaleString("en-PH")} expiring (${dash.bdrrmfSummary.year5Label}). ${dash.bdrrmfSummary.pendingDeliverables.length} plans pending.`,
      tone: "warning",
      href: "/brief",
    });
  }

  if (includeAll || toolNames.has("verify_ledger_integrity")) {
    const verification = verifyLedgerChain(getLedgerDocuments());
    highlights.push({
      id: "ledger-integrity",
      label: "Saved records",
      value: verification.chainValid
        ? `${verification.verifiedCount}/${verification.totalCount} intact`
        : "Change detected",
      detail: verification.chainValid
        ? "Every saved file matches its original copy."
        : "Open Records to inspect or restore the changed file.",
      tone: verification.chainValid ? "ok" : "error",
      href: "/ledger",
    });
  }

  if (includeAll || toolNames.has("get_budget_summary")) {
    const allLines = getBudgetLines();
    highlights.push({
      id: "budget-total",
      label: "Annual budget",
      value: `PHP ${dash.kpis.totalBudget.toLocaleString("en-PH", {
        minimumFractionDigits: 2,
      })}`,
      detail: `Spent PHP ${dash.kpis.totalSpent.toLocaleString("en-PH", {
        minimumFractionDigits: 2,
      })} across ${allLines.length} lines.`,
      tone: "info",
      href: "/vouchers",
    });
  }

  const seen = new Set<string>();
  return highlights
    .filter((h) => {
      if (seen.has(h.id)) return false;
      seen.add(h.id);
      return true;
    })
    .slice(0, 4);
}

function buildOfflineCopilotResponse(params: {
  message: string;
  role: OfficialRole;
  language: BriefLanguage;
}): CopilotResponse {
  const lower = params.message.toLowerCase();
  const traces: CopilotToolTrace[] = [];
  const citations: string[] = [];
  const snippets: string[] = [];

  const wantVoucher =
    /voucher|dv-|overdraft|stale|laptop|bl-co-01|disburse|bayad|pirma/.test(lower);
  const wantIntegrity =
    /hash|tamper|sha|ledger|chain|verify|integrity|dokumento/.test(lower);
  const wantBdrrmf =
    /bdrrmf|calamity|bfdp|stf|reversion|expir|year 5|disaster|2020/.test(lower);
  const wantBudget =
    /budget|ps |personal|20%|dev fund|sk |appropriation|5,118|fund/.test(lower);
  const wantAlerts =
    /alert|risk|issue|flag|urgent|priority|hold|audit|coa|annex/.test(lower);

  const callAll =
    !wantVoucher && !wantIntegrity && !wantBdrrmf && !wantBudget && !wantAlerts;

  if (wantBudget || callAll) {
    const res = executeCopilotTool("get_budget_summary", {});
    traces.push(res.trace);
    const d = res.data as { totalBudget: number; totalSpent: number; ordinanceRef: string };
    citations.push(d.ordinanceRef);
    snippets.push(
      `**Annual budget:** **PHP ${d.totalBudget.toLocaleString("en-PH", { minimumFractionDigits: 2 })}** allocated, **PHP ${d.totalSpent.toLocaleString("en-PH", { minimumFractionDigits: 2 })}** spent so far.`
    );
  }
  if (wantVoucher || callAll) {
    const res = executeCopilotTool("get_voucher_checks", { onlyFlagged: false });
    traces.push(res.trace);
    const d = res.data as {
      flaggedCount: number;
      vouchers: { refNo: string; checkStatus: string; remainingAfter: number; amount: number }[];
    };
    const flagged = d.vouchers.filter((v) => v.checkStatus !== "PASS");
    citations.push("COA Cir. 2012-001 / PD 1445");
    if (flagged.length > 0) {
      for (const v of flagged) {
        const shortfall =
          v.remainingAfter < 0
            ? `short by **PHP ${Math.abs(v.remainingAfter).toLocaleString("en-PH", { minimumFractionDigits: 2 })}**`
            : `balance left **PHP ${v.remainingAfter.toLocaleString("en-PH", { minimumFractionDigits: 2 })}**`;
        snippets.push(
          `**${v.refNo}** (${formatVoucherStatusPlain(v.checkStatus)}): requests **PHP ${v.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}**, ${shortfall}.`
        );
      }
    } else {
      snippets.push("All pending vouchers currently pass active budget checks.");
    }
  }
  if (wantAlerts || callAll) {
    const res = executeCopilotTool("get_active_alerts", {});
    traces.push(res.trace);
    const d = res.data as {
      totalAlerts: number;
      criticalCount: number;
      highCount: number;
      alerts: { severity: string; title: string }[];
    };
    citations.push("BarangayForesight Radar Engine");
    snippets.push(
      `**Active alerts:** **${d.totalAlerts}** total (**${d.criticalCount} urgent**, **${d.highCount} high**). Top item: ${d.alerts[0]?.title ?? "None"}.`
    );
  }
  if (wantIntegrity || callAll) {
    const res = executeCopilotTool("verify_ledger_integrity", {});
    traces.push(res.trace);
    const d = res.data as {
      chainValid: boolean;
      verifiedCount: number;
      totalCount: number;
      latestLedgerHash: string;
    };
    citations.push(`SHA-256 Head: ${d.latestLedgerHash}...`);
    snippets.push(
      `**Saved records:** **${d.chainValid ? "All intact" : "Change detected"}** (${d.verifiedCount} of ${d.totalCount} files match original copies).`
    );
  }
  if (wantBdrrmf || callAll) {
    const res = executeCopilotTool("get_bdrrmf_and_bfdp_status", {});
    traces.push(res.trace);
    const d = res.data as {
      bdrrmf: DashboardResponse["bdrrmfSummary"];
      bfdpPostedCount: number;
      bfdpTotalCount: number;
    };
    citations.push("RA 10121 / DILG MC 2019-149");
    snippets.push(
      `**Disaster fund:** **${d.bdrrmf.utilizationPct}%** used, **PHP ${d.bdrrmf.year5ExpiringAmount.toLocaleString("en-PH")}** expiring (${d.bdrrmf.year5Label}). Pending: ${d.bdrrmf.pendingDeliverables.join(", ")}. Disclosure posted: ${d.bfdpPostedCount}/${d.bfdpTotalCount}.`
    );
  }

  const bottomLine =
    params.language === "ceb"
      ? `Mao ni ang live nga summary para sa **${params.role}** gikan sa saved records.`
      : params.language === "tl"
        ? `Ito ang live na buod para sa **${params.role}** mula sa mga naka-save na record.`
        : `Here is the live status check for **${params.role}** from your saved records.`;

  const headingFindings =
    params.language === "ceb"
      ? "### Key findings"
      : params.language === "tl"
        ? "### Key findings"
        : "### Key findings";

  const headingNext = "### Next steps";

  const nextSteps =
    params.language === "ceb"
      ? "- Review ang mga gi-flag nga item sa dili pa mopirma ug ibutang sa meeting brief.\n- Pahimangno: Kini advisory lang ug dili mopugong sa pirma."
      : params.language === "tl"
        ? "- Suriin ang mga na-flag na item bago pumirma at ilagay sa meeting brief.\n- Paalala: Ito ay advisory lamang at hindi pumipigil sa lagda."
        : "- Review flagged items with the Treasurer before signing and add them to the meeting brief.\n- For guidance only. This tool never blocks desk signing.";

  const toolNames = new Set(traces.map((t) => t.name));

  return {
    answer: [
      bottomLine,
      headingFindings,
      ...snippets.map((s) => `- ${s}`),
      headingNext,
      nextSteps,
    ].join("\n\n"),
    role: params.role,
    language: params.language,
    aiMode: "OFFLINE_DETERMINISTIC",
    modelUsed: "offline-deterministic",
    toolsUsed: traces,
    citations: Array.from(new Set(citations)),
    highlights: buildCopilotHighlights(toolNames),
    suggestedFollowUps:
      params.language === "ceb"
        ? [
            "Unsa nga mga voucher ang angay i-hold usa?",
            "Intact ba ang atong saved records?",
            "Pila ang hapit na ma-expire sa disaster fund?",
          ]
        : [
            "Which vouchers need attention before signing?",
            "Are all saved records intact right now?",
            "How much disaster fund is expiring soon?",
          ],
  };
}

export async function runBarangayCopilot(params: {
  message: string;
  role?: OfficialRole;
  language?: BriefLanguage;
  offlineMode?: boolean;
  history?: { role: "user" | "assistant"; text: string }[];
}): Promise<CopilotResponse> {
  const startedAt = Date.now();
  const role: OfficialRole = params.role ?? "Punong Barangay";
  const language: BriefLanguage = params.language ?? "en";
  const { redactedText } = redactPii(params.message.trim());
  const safeQuestion = redactedText || "Summarize current barangay fiscal risks.";
  const trimmedHistory = (params.history ?? [])
    .slice(-4)
    .map((h) => ({
      role: h.role,
      text: redactPii(h.text.slice(0, 600)).redactedText,
    }))
    .filter((h) => h.text.length > 0);
  const historyKey = trimmedHistory
    .map((h) => `${h.role}:${h.text.slice(0, 48)}`)
    .join("|");

  const docs = getLedgerDocuments();
  const ledgerHash =
    docs.length > 0 ? docs[docs.length - 1].contentHash : "0".repeat(64);
  const offlineMode = Boolean(params.offlineMode);

  const cacheKey = buildAiCacheKey({
    kind: "copilot",
    ledgerHash,
    role,
    language,
    query: `${offlineMode ? "offline" : "live"}:${historyKey}:${safeQuestion}`,
  });

  const cached = await readHybridAiCache<CopilotResponse>({
    cacheKey,
    ledgerHash,
    offlineMode,
  });
  if (cached) {
    const cachedToolNames = new Set(cached.data.toolsUsed.map((t) => t.name));
    return {
      ...cached.data,
      highlights:
        cached.data.highlights && cached.data.highlights.length > 0
          ? cached.data.highlights
          : buildCopilotHighlights(cachedToolNames),
      cacheStatus: cached.status,
      latencyMs: Date.now() - startedAt,
      cacheKey,
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (offlineMode || !apiKey) {
    const out: CopilotResponse = {
      ...buildOfflineCopilotResponse({
        message: safeQuestion,
        role,
        language,
      }),
      cacheStatus: "MISS",
      latencyMs: Date.now() - startedAt,
      cacheKey,
    };
    writeHybridAiCache({
      cacheKey,
      kind: "copilot",
      ledgerHash,
      modelUsed: out.modelUsed,
      data: out,
      offlineMode: true,
    });
    return out;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const toolsUsed: CopilotToolTrace[] = [];

    const systemInstruction = [
      `You are BarangayForesight Assistant, a clear, plain-language desk assistant for the ${role} of ${BARANGAY_NAME} (CY ${FISCAL_YEAR}).`,
      languageInstruction(language),
      "RESPONSE STYLE:",
      "1. Start immediately with one direct sentence giving the bottom line. Do not start with filler like 'Yes, cross-checking...'.",
      "2. Use short markdown headings: '### What needs attention' and '### Next steps'.",
      "3. Under each heading, use concise scannable bullet points (1 to 2 lines each).",
      "4. Put key voucher codes (DV-2026-014), budget codes (BL-CO-01), peso amounts (PHP 80,000.00), and counts in **bold**.",
      "5. Use plain status labels like 'Over budget', 'Outdated and over', or 'Outdated version' instead of raw uppercase enum strings like STALE_AND_OVERDRAFT.",
      "6. No em dashes, no decorative emojis, no invented figures, zero PII.",
      "STRICT GROUNDING:",
      "1. Always call the provided SQLite tools to ground every number, voucher status, alert, or record status.",
      "2. Advisory only: never claim to approve, block, or stop official signing.",
    ].join("\n");

    const priorTurns: Content[] = trimmedHistory.map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.text }],
    }));

    const { result: finalResult, modelUsed } = await callGeminiCascade(
      ai,
      async (model) => {
        const contents: Content[] = [
          ...priorTurns,
          { role: "user", parts: [{ text: safeQuestion }] },
        ];
        let latestText = "";

        for (let round = 0; round < 3; round++) {
          const response = await ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction,
              tools: [{ functionDeclarations: COPILOT_TOOL_DECLARATIONS }],
            },
          });

          const candidate = response.candidates?.[0];
          const modelContent = candidate?.content;
          if (!modelContent?.parts || modelContent.parts.length === 0) {
            latestText = response.text || "";
            break;
          }

          const functionCalls = modelContent.parts.filter(
            (p) => Boolean(p.functionCall?.name)
          );

          if (functionCalls.length === 0) {
            latestText =
              modelContent.parts
                .map((p) => p.text || "")
                .join("")
                .trim() ||
              response.text ||
              "";
            break;
          }

          contents.push(modelContent);

          const responseParts: Part[] = [];
          for (const part of functionCalls) {
            const fc = part.functionCall!;
            const toolName = fc.name!;
            const toolArgs = (fc.args ?? {}) as Record<string, unknown>;
            const executed = executeCopilotTool(toolName, toolArgs);
            toolsUsed.push(executed.trace);
            responseParts.push({
              functionResponse: {
                name: toolName,
                response: executed.data as Record<string, unknown>,
              },
            });
          }
          contents.push({ role: "user", parts: responseParts });
        }

        if (!latestText) {
          throw new Error("Empty Copilot response from model.");
        }
        return latestText;
      }
    );

    const citations = new Set<string>([BASE_ORDINANCE_REF]);
    for (const t of toolsUsed) {
      if (t.name === "get_voucher_checks") citations.add("COA Cir. 2012-001");
      if (t.name === "get_bdrrmf_and_bfdp_status") {
        citations.add("RA 10121");
        citations.add("DILG MC 2019-149");
      }
      if (t.name === "verify_ledger_integrity") citations.add("SHA-256 Ledger Chain");
    }

    const toolNames = new Set(toolsUsed.map((t) => t.name));

    const copilotResult: CopilotResponse = {
      answer: finalResult,
      role,
      language,
      aiMode: "GEMINI_FLASH",
      modelUsed,
      cacheStatus: "MISS",
      latencyMs: Date.now() - startedAt,
      cacheKey,
      toolsUsed,
      citations: Array.from(citations),
      highlights: buildCopilotHighlights(toolNames),
      suggestedFollowUps:
        language === "ceb"
          ? [
              "Pila ang nahabilin sa BL-CO-01 ug BL-DEV-03?",
              "Kumusta ang disaster fund ug public postings?",
              "Intact ba ang atong saved records?",
            ]
          : [
              "Check remaining balances on BL-CO-01 and BL-DEV-03.",
              "Summarize disaster fund risks for the brief.",
              "Verify if any saved record was changed.",
            ],
    };
    writeHybridAiCache({
      cacheKey,
      kind: "copilot",
      ledgerHash,
      modelUsed,
      data: copilotResult,
      offlineMode,
    });
    return copilotResult;
  } catch {
    return {
      ...buildOfflineCopilotResponse({
        message: safeQuestion,
        role,
        language,
      }),
      cacheStatus: "MISS",
      latencyMs: Date.now() - startedAt,
      cacheKey,
    };
  }
}

// ---------- Official Google Docs Drafter ----------

const DRAFT_META: Record<
  DraftTemplateType,
  { title: string; docCode: string; targetOffice: string; statutoryRef: string }
> = {
  SUPPLEMENTAL_ORDINANCE: {
    title: "Draft Supplemental Appropriation Ordinance",
    docCode: "SUPP-ORD-DRAFT-2026",
    targetOffice: "Sangguniang Barangay",
    statutoryRef: "RA 7160 Sec. 321 / DBM Budget Operations Manual",
  },
  ANNEX7_CORRECTION: {
    title: "Annex 7 BFR Reconciliation & PGCA Correction Memorandum",
    docCode: "MEMO-ANNEX7-2026",
    targetOffice: "City Accounting Office",
    statutoryRef: "COA Circular 2015-008 (PGCA) / COA Handbook",
  },
  BDRRMF_TRANSMITTAL: {
    title: "BDRRMF Compliance & Expiring STF Utilization Transmittal",
    docCode: "TRANS-BDRRMF-2026",
    targetOffice: "City Disaster Risk Reduction & Management Dept. (CDRRMD)",
    statutoryRef: "RA 10121 / COA Circular 2012-002",
  },
  DEV_FUND_CORRECTION: {
    title: "20% Development Fund BFDP Public Disclosure Rectification",
    docCode: "RECT-20DEV-2026",
    targetOffice: "DILG City Field Office / BFDP Bulletin Board",
    statutoryRef: "DILG MC 2019-149 / RA 7160 Sec. 287",
  },
  COA_PREAUDIT_MEMO: {
    title: "Internal Pre-Audit Advisory Memorandum (Voucher & Ledger Hold)",
    docCode: "MEMO-PREAUDIT-2026",
    targetOffice: "Barangay Treasurer & BAC / Procurement",
    statutoryRef: "PD 1445 Sec. 84 / COA Circular 2012-001",
  },
};

function escapeHtml(text: string): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildGoogleDocsHtml(params: {
  title: string;
  docCode: string;
  targetOffice: string;
  fromRole: OfficialRole;
  statutoryRef: string;
  paragraphs: string[];
  bulletItems: string[];
  ledgerHash: string;
  dateStr: string;
}): string {
  return [
    `<div style="font-family: Arial, sans-serif; color: #0F172A; max-width: 720px; line-height: 1.55;">`,
    `<div style="border-bottom: 2px solid #0F2942; padding-bottom: 10px; margin-bottom: 16px; text-align: center;">`,
    `<p style="margin: 0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #475569;">Republic of the Philippines • City of Cagayan de Oro</p>`,
    `<h2 style="margin: 4px 0 2px; font-size: 18px; color: #0F2942;">${escapeHtml(BARANGAY_NAME)}</h2>`,
    `<p style="margin: 0; font-size: 11px; color: #0F766E; font-weight: bold;">${escapeHtml(params.docCode)} — ADVISORY DRAFT</p>`,
    `</div>`,
    `<h1 style="font-size: 16px; color: #0F2942; margin: 0 0 12px;">${escapeHtml(params.title)}</h1>`,
    `<table style="width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 13px;">`,
    `<tr><td style="padding: 4px 8px; width: 140px; font-weight: bold; color: #334155;">TO:</td><td style="padding: 4px 8px;">${escapeHtml(params.targetOffice)}</td></tr>`,
    `<tr><td style="padding: 4px 8px; font-weight: bold; color: #334155;">FROM:</td><td style="padding: 4px 8px;">${escapeHtml(params.fromRole)}</td></tr>`,
    `<tr><td style="padding: 4px 8px; font-weight: bold; color: #334155;">DATE:</td><td style="padding: 4px 8px;">${escapeHtml(params.dateStr)}</td></tr>`,
    `<tr><td style="padding: 4px 8px; font-weight: bold; color: #334155;">REFERENCE:</td><td style="padding: 4px 8px;">${escapeHtml(params.statutoryRef)}</td></tr>`,
    `</table>`,
    ...params.paragraphs.map(
      (p) => `<p style="margin: 0 0 10px; font-size: 13px;">${escapeHtml(p)}</p>`
    ),
    params.bulletItems.length > 0
      ? `<ul style="margin: 6px 0 14px 20px; font-size: 13px;">${params.bulletItems
          .map((item) => `<li style="margin-bottom: 6px;">${escapeHtml(item)}</li>`)
          .join("")}</ul>`
      : "",
    `<div style="margin-top: 28px; font-size: 13px;">`,
    `<p style="margin: 0 0 28px;">Respectfully submitted for Sangguniang Barangay / office action,</p>`,
    `<p style="margin: 0; font-weight: bold; border-top: 1px solid #0F172A; display: inline-block; padding-top: 4px; min-width: 220px;">${escapeHtml(params.fromRole)}</p>`,
    `<p style="margin: 2px 0 0; font-size: 11px; color: #475569;">${escapeHtml(BARANGAY_NAME)} (Authorized Signatory Block)</p>`,
    `</div>`,
    `<hr style="border: 0; border-top: 1px solid #CBD5E1; margin: 22px 0 8px;" />`,
    `<p style="margin: 0; font-size: 10px; color: #64748B;">Grounded in BarangayForesight SHA-256 Ledger Snapshot: <code style="font-family: monospace;">${escapeHtml(params.ledgerHash)}</code> • RA 10173 anonymized • Advisory draft only.</p>`,
    `</div>`,
  ].join("");
}

function buildDeterministicDraft(params: {
  templateType: DraftTemplateType;
  alertId?: string;
  customNotes?: string;
  role: OfficialRole;
  language: BriefLanguage;
}): OfficialDraftResponse {
  const dash = loadLiveDashboardSnapshot();
  const meta = DRAFT_META[params.templateType];
  const matchedAlert = params.alertId
    ? dash.alerts.find((a) => a.id === params.alertId)
    : dash.alerts[0];
  const dateStr = new Date().toISOString().slice(0, 10);
  const safeCustom = params.customNotes ? redactPii(params.customNotes).redactedText : "";

  const paragraphs: string[] = [];
  const bullets: string[] = [];

  if (params.templateType === "SUPPLEMENTAL_ORDINANCE") {
    paragraphs.push(
      `WHEREAS, the enacted CY ${FISCAL_YEAR} Annual Budget (${BASE_ORDINANCE_REF}) totals PHP ${dash.kpis.totalBudget.toLocaleString("en-PH", { minimumFractionDigits: 2 })}, and automated cross-checking surfaced ${dash.kpis.criticalAlerts} critical budget alignment issue(s);`
    );
    paragraphs.push(
      `NOW, THEREFORE, be it ordained by the Sangguniang Barangay of ${BARANGAY_NAME} that the affected appropriation lines be formally updated and linked as a versioned amendment to the SHA-256 ledger before disbursement vouchers proceed.`
    );
    bullets.push(
      `Address primary finding: ${matchedAlert?.title ?? "Realign pending Capital Outlay and Multipurpose Outpost balances"}.`
    );
    bullets.push(
      "Require BAC Chair and Barangay Treasurer to re-certify affected disbursement vouchers (e.g., DV-2026-014, DV-2026-018) against the newly enacted budget version hash."
    );
    bullets.push(
      "Maintain RA 7160 statutory ceilings (PS <= 45% benchmark, 20% Dev Fund >= PHP 508,301, 5% BDRRMF >= PHP 255,945, 10% SK >= PHP 511,890)."
    );
  } else if (params.templateType === "ANNEX7_CORRECTION") {
    paragraphs.push(
      `This memorandum transmits corrected entries for CY ${FISCAL_YEAR} Annex 7 (Statement of Receipts & Expenditures) to reconcile quarterly reporting anomalies flagged prior to City Accounting year-end review.`
    );
    bullets.push(
      "Populate actual Section D (Expenditures) across Q1–Q3 reports rather than carrying forward static estimated revenue snapshots (585k-750k-12.8k-196.5k-1868k-575k)."
    );
    bullets.push(
      "Remap duplicated PGCA code 401-01-010 (assigned across RPT, Business Tax, CTC, and NTA) to distinct Revised Chart of Accounts codes."
    );
    bullets.push(
      "Reclassify Stall Rental (PHP 790,369.00) out of 403-02-010 (Grants and Donation in Cash) and reconcile the PHP 80,000 summary spreadsheet total back to PHP 5,118,897.00."
    );
    bullets.push(
      "Fix Form 2 QRF PHP 1 rounding variance (PHP 76,783 -> PHP 76,784) and correct the SK Fund label typo."
    );
  } else if (params.templateType === "BDRRMF_TRANSMITTAL") {
    paragraphs.push(
      `Pursuant to RA 10121 and COA Circular 2012-002, ${BARANGAY_NAME} respectfully submits this compliance transmittal covering its BDRRMF balance of PHP ${dash.bdrrmfSummary.totalAvailable.toLocaleString("en-PH", { minimumFractionDigits: 2 })} and Special Trust Fund balance of PHP ${dash.bdrrmfSummary.stfBalance.toLocaleString("en-PH", { minimumFractionDigits: 2 })}.`
    );
    bullets.push(
      `Current utilization rate: ${dash.bdrrmfSummary.utilizationPct}% (PHP ${dash.bdrrmfSummary.utilized.toLocaleString("en-PH", { minimumFractionDigits: 2 })} utilized).`
    );
    bullets.push(
      `Immediate obligation requested for ${dash.bdrrmfSummary.year5Label} unexpended balance of PHP ${dash.bdrrmfSummary.year5ExpiringAmount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} to prevent statutory reversion.`
    );
    bullets.push(
      `Attached / scheduled pending deliverables: ${dash.bdrrmfSummary.pendingDeliverables.join(", ")}.`
    );
  } else if (params.templateType === "DEV_FUND_CORRECTION") {
    paragraphs.push(
      `This serves as formal rectification of the CY ${FISCAL_YEAR} 20% Development Fund public disclosure matrix posted under the Barangay Full Disclosure Policy (BFDP).`
    );
    bullets.push(
      'Correct Project C (PHP 100,000.00) posted title from duplicated "Improvement/Rehabilitation of Multipurpose" to "Construction of Multipurpose Outpost" matching the enacted ordinance.'
    );
    bullets.push(
      "Confirm Q3 BFDP posting maintains 9/9 required disclosure slots, with Row 6 accurately labeled Posted NO BIDDING."
    );
    bullets.push(
      "Ensure incoming court/legal notices remain screened under RA 10173 and withheld from public bulletin boards when containing citizen PII."
    );
  } else {
    paragraphs.push(
      `Following deterministic pre-audit screening of CY ${FISCAL_YEAR} records, ${dash.kpis.criticalAlerts} critical and ${dash.kpis.highAlerts} high-priority findings require review before finalizing pending disbursements.`
    );
    if (matchedAlert) {
      paragraphs.push(
        `Primary trigger: [${matchedAlert.severity}] ${matchedAlert.title} — ${matchedAlert.description}`
      );
    }
    bullets.push(
      `Ledger integrity status: ${dash.kpis.chainIntegrity ? "VERIFIED" : "TAMPER DETECTED"} (${dash.kpis.verifiedDocs}/${dash.kpis.totalDocs} sealed SHA-256 links).`
    );
    bullets.push(
      "Advisory action: Place flagged vouchers on temporary review hold pending ordinance re-certification; BarangayForesight remains strictly non-blocking."
    );
    bullets.push(
      `Recommended resolution: ${matchedAlert?.recommendation ?? "Verify active budget hashes and attach updated supplemental documentation."}`
    );
  }

  if (safeCustom) {
    paragraphs.push(`Additional Office Notes: ${safeCustom}`);
  }

  if (params.language === "ceb") {
    paragraphs.unshift(
      "Pahibalo: Gi-andam kini nga draft para sa mas paspas nga aksyon sa konseho ug opisina (keep English statutory terms for formal filing)."
    );
  } else if (params.language === "tl") {
    paragraphs.unshift(
      "Paunawa: Inihanda ang burador na ito bilang gabay sa mabilis na aksyon ng barangay council (panatilihin ang mga legal na termino para sa pormal na paghahain)."
    );
  }

  const markdownBody = [
    `# ${meta.title}`,
    `**Barangay:** ${BARANGAY_NAME} | **Code:** \`${meta.docCode}\``,
    `**To:** ${meta.targetOffice}  \n**From:** ${params.role}  \n**Date:** ${dateStr}  \n**Statutory Ref:** ${meta.statutoryRef}`,
    "",
    ...paragraphs,
    "",
    ...bullets.map((b) => `- ${b}`),
    "",
    `---`,
    `*Signed by: ${params.role} — ${BARANGAY_NAME}*  `,
    `*SHA-256 Ledger Snapshot:* \`${dash.latestLedgerHash}\``,
  ].join("\n");

  const htmlBody = buildGoogleDocsHtml({
    title: meta.title,
    docCode: meta.docCode,
    targetOffice: meta.targetOffice,
    fromRole: params.role,
    statutoryRef: meta.statutoryRef,
    paragraphs,
    bulletItems: bullets,
    ledgerHash: dash.latestLedgerHash,
    dateStr,
  });

  return {
    title: meta.title,
    templateType: params.templateType,
    docCode: meta.docCode,
    targetOffice: meta.targetOffice,
    language: params.language,
    aiMode: "OFFLINE_DETERMINISTIC",
    modelUsed: "offline-deterministic",
    markdownBody,
    htmlBody,
    generatedAt: new Date().toISOString(),
    ledgerHashSnapshot: dash.latestLedgerHash,
  };
}

export async function draftOfficialDocument(params: {
  templateType: DraftTemplateType;
  alertId?: string;
  customNotes?: string;
  role?: OfficialRole;
  language?: BriefLanguage;
  offlineMode?: boolean;
}): Promise<OfficialDraftResponse> {
  const startedAt = Date.now();
  const role: OfficialRole = params.role ?? "Punong Barangay";
  const language: BriefLanguage = params.language ?? "en";
  const offlineMode = Boolean(params.offlineMode);
  const fallback = buildDeterministicDraft({
    templateType: params.templateType,
    alertId: params.alertId,
    customNotes: params.customNotes,
    role,
    language,
  });
  const cacheKey = buildAiCacheKey({
    kind: "draft",
    ledgerHash: fallback.ledgerHashSnapshot,
    role,
    language,
    query: `${offlineMode ? "offline" : "live"}:${params.templateType}:${params.alertId ?? ""}:${params.customNotes ?? ""}`,
  });

  const cached = await readHybridAiCache<OfficialDraftResponse>({
    cacheKey,
    ledgerHash: fallback.ledgerHashSnapshot,
    offlineMode,
  });
  if (cached) {
    return {
      ...cached.data,
      cacheStatus: cached.status,
      latencyMs: Date.now() - startedAt,
      cacheKey,
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (offlineMode || !apiKey) {
    const out: OfficialDraftResponse = {
      ...fallback,
      cacheStatus: "MISS",
      latencyMs: Date.now() - startedAt,
      cacheKey,
    };
    writeHybridAiCache({
      cacheKey,
      kind: "draft",
      ledgerHash: fallback.ledgerHashSnapshot,
      modelUsed: out.modelUsed,
      data: out,
      offlineMode: true,
    });
    return out;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const dash = loadLiveDashboardSnapshot();
    const meta = DRAFT_META[params.templateType];
    const matchedAlert = params.alertId
      ? dash.alerts.find((a) => a.id === params.alertId)
      : dash.alerts[0];
    const safeCustom = params.customNotes ? redactPii(params.customNotes).redactedText : "";

    const contextPayload = {
      barangayName: BARANGAY_NAME,
      fiscalYear: FISCAL_YEAR,
      ordinanceRef: BASE_ORDINANCE_REF,
      templateType: params.templateType,
      targetOffice: meta.targetOffice,
      statutoryRef: meta.statutoryRef,
      authorRole: role,
      kpis: dash.kpis,
      bdrrmfSummary: dash.bdrrmfSummary,
      focusedAlert: matchedAlert ?? null,
      customNotes: safeCustom,
    };

    const { result: response, modelUsed } = await callGeminiCascade(
      ai,
      (model) =>
        ai.models.generateContent({
          model,
          contents: [
            `Draft a formal Philippine barangay governance document (${meta.title}) suitable for pasting directly into Google Docs.`,
            languageInstruction(language),
            "Keep exact PHP numbers, document codes, and statutory references from the JSON snapshot. Zero personal names, phones, or real case IDs.",
            JSON.stringify(contextPayload),
          ].join("\n"),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                paragraphs: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                bulletItems: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["title", "paragraphs", "bulletItems"],
            },
          },
        })
    );

    const parsed = JSON.parse(response.text || "{}") as {
      title?: string;
      paragraphs?: string[];
      bulletItems?: string[];
    };

    if (
      !Array.isArray(parsed.paragraphs) ||
      parsed.paragraphs.length === 0 ||
      !Array.isArray(parsed.bulletItems)
    ) {
      return fallback;
    }

    const dateStr = new Date().toISOString().slice(0, 10);
    const title = parsed.title || meta.title;
    const paragraphs = parsed.paragraphs.slice(0, 5);
    const bulletItems = parsed.bulletItems.slice(0, 6);

    const markdownBody = [
      `# ${title}`,
      `**Barangay:** ${BARANGAY_NAME} | **Code:** \`${meta.docCode}\``,
      `**To:** ${meta.targetOffice}  \n**From:** ${role}  \n**Date:** ${dateStr}  \n**Statutory Ref:** ${meta.statutoryRef}`,
      "",
      ...paragraphs,
      "",
      ...bulletItems.map((b) => `- ${b}`),
      "",
      `---`,
      `*Signed by: ${role} — ${BARANGAY_NAME}*  `,
      `*SHA-256 Ledger Snapshot:* \`${dash.latestLedgerHash}\``,
    ].join("\n");

    const htmlBody = buildGoogleDocsHtml({
      title,
      docCode: meta.docCode,
      targetOffice: meta.targetOffice,
      fromRole: role,
      statutoryRef: meta.statutoryRef,
      paragraphs,
      bulletItems,
      ledgerHash: dash.latestLedgerHash,
      dateStr,
    });

    const draftResult: OfficialDraftResponse = {
      ...fallback,
      title,
      aiMode: "GEMINI_FLASH",
      modelUsed,
      cacheStatus: "MISS",
      latencyMs: Date.now() - startedAt,
      cacheKey,
      markdownBody,
      htmlBody,
    };
    writeHybridAiCache({
      cacheKey,
      kind: "draft",
      ledgerHash: fallback.ledgerHashSnapshot,
      modelUsed,
      data: draftResult,
      offlineMode,
    });
    return draftResult;
  } catch {
    return {
      ...fallback,
      cacheStatus: "MISS",
      latencyMs: Date.now() - startedAt,
      cacheKey,
    };
  }
}

// ---------- Semantic Search (gemini-embedding-001 + lexical fallback) ----------

interface SearchCorpusItem {
  id: string;
  kind: SemanticSearchHit["kind"];
  title: string;
  subtitle: string;
  href: string;
  badge: string;
  text: string;
}

interface EmbeddingCacheEntry {
  ledgerHash: string;
  items: SearchCorpusItem[];
  vectors: number[][];
}

const globalForEmbeddings = globalThis as typeof globalThis & {
  __bfEmbeddingCache?: EmbeddingCacheEntry;
};

function buildSearchCorpus(): {
  ledgerHash: string;
  items: SearchCorpusItem[];
} {
  const dash = loadLiveDashboardSnapshot();
  const lines = getBudgetLines();
  const byId = new Map(lines.map((l) => [l.id, l]));
  const docs = getLedgerDocuments();
  const vouchers = getVouchers().map((v) =>
    evaluateVoucher(v, byId.get(v.budgetLineId))
  );

  const items: SearchCorpusItem[] = [];

  for (const doc of docs) {
    items.push({
      id: doc.id,
      kind: "DOCUMENT",
      title: `${doc.docCode} — ${doc.title}`,
      subtitle: `${doc.office} • ${doc.period} • v${doc.version}`,
      href: "/ledger",
      badge: doc.docType,
      text: `${doc.docCode} ${doc.title} ${doc.docType} ${doc.office} ${doc.period} ${doc.preparedByRole} ${doc.approvedByRole} ${doc.payloadJson.slice(0, 600)}`,
    });
  }

  for (const line of lines) {
    items.push({
      id: line.id,
      kind: "BUDGET_LINE",
      title: `${line.id} — ${line.name}`,
      subtitle: `Code ${line.code} • PHP ${line.allocatedAmount.toLocaleString("en-PH")} • v${line.version}`,
      href: "/vouchers",
      badge: line.category,
      text: `${line.id} ${line.code} ${line.category} ${line.name} ${line.ordinanceRef} PHP ${line.allocatedAmount}`,
    });
  }

  for (const v of vouchers) {
    items.push({
      id: v.id,
      kind: "VOUCHER",
      title: `${v.refNo} — ${v.title}`,
      subtitle: `${v.payeeLabel} • PHP ${v.amount.toLocaleString("en-PH")} • ${v.checkStatus}`,
      href: "/vouchers",
      badge: v.checkStatus ?? "PENDING",
      text: `${v.refNo} ${v.title} ${v.payeeLabel} ${v.budgetLineId} ${v.checkStatus} ${(v.checkReasons ?? []).join(" ")}`,
    });
  }

  for (const alert of dash.alerts) {
    items.push({
      id: alert.id,
      kind: "ALERT",
      title: alert.title,
      subtitle: `${alert.office} • ${alert.statutoryRef ?? alert.code}`,
      href: alert.href ?? "/",
      badge: alert.severity,
      text: `${alert.severity} ${alert.code} ${alert.title} ${alert.description} ${alert.recommendation} ${alert.office} ${alert.statutoryRef ?? ""}`,
    });
  }

  return { ledgerHash: dash.latestLedgerHash, items };
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function scoreLexicalBm25Lite(query: string, items: SearchCorpusItem[]): SemanticSearchHit[] {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9₱.-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) {
    return items.slice(0, 8).map((item) => ({
      id: item.id,
      kind: item.kind,
      title: item.title,
      subtitle: item.subtitle,
      score: 0.5,
      href: item.href,
      badge: item.badge,
    }));
  }

  const N = items.length;
  const docFreq = new Map<string, number>();
  const tokenizedDocs = items.map((item) => {
    const lower = item.text.toLowerCase();
    const seen = new Set<string>();
    for (const tk of tokens) {
      if (lower.includes(tk)) seen.add(tk);
    }
    for (const tk of seen) {
      docFreq.set(tk, (docFreq.get(tk) ?? 0) + 1);
    }
    return lower;
  });

  const scored = items.map((item, idx) => {
    const hay = tokenizedDocs[idx];
    const titleLower = item.title.toLowerCase();
    let score = 0;
    for (const tk of tokens) {
      const df = docFreq.get(tk) ?? 0;
      if (df === 0) continue;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      if (hay.includes(tk)) {
        score += idf;
        if (titleLower.includes(tk)) score += idf * 0.6;
      }
    }
    return { item, rawScore: score };
  });

  const maxScore = Math.max(...scored.map((s) => s.rawScore), 1);
  return scored
    .filter((s) => s.rawScore > 0)
    .sort((a, b) => b.rawScore - a.rawScore)
    .slice(0, 8)
    .map((s) => ({
      id: s.item.id,
      kind: s.item.kind,
      title: s.item.title,
      subtitle: s.item.subtitle,
      score: Number((s.rawScore / maxScore).toFixed(3)),
      href: s.item.href,
      badge: s.item.badge,
    }));
}

export async function semanticSearchLedger(
  query: string,
  offlineMode = false
): Promise<SemanticSearchResponse> {
  const start = Date.now();
  const safeQuery = redactPii(query.trim()).redactedText;
  const { ledgerHash, items } = buildSearchCorpus();

  const apiKey = process.env.GEMINI_API_KEY;
  if (offlineMode || !apiKey || !safeQuery) {
    return {
      query: safeQuery,
      mode: "OFFLINE_LEXICAL",
      modelUsed: "offline-bm25-lite",
      latencyMs: Date.now() - start,
      hits: scoreLexicalBm25Lite(safeQuery, items),
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    let vectors: number[][];
    let cachedItems = items;

    if (
      globalForEmbeddings.__bfEmbeddingCache &&
      globalForEmbeddings.__bfEmbeddingCache.ledgerHash === ledgerHash &&
      globalForEmbeddings.__bfEmbeddingCache.items.length === items.length
    ) {
      vectors = globalForEmbeddings.__bfEmbeddingCache.vectors;
      cachedItems = globalForEmbeddings.__bfEmbeddingCache.items;
    } else {
      const embedRes = await withTimeout(
        ai.models.embedContent({
          model: ACTIVE_EMBEDDING_MODEL,
          contents: items.map((item) => item.text),
        }),
        GEMINI_TIMEOUT_MS
      );
      vectors = (embedRes.embeddings ?? []).map((e) => e.values ?? []);
      if (vectors.length !== items.length) {
        throw new Error("Embedding vector count mismatch.");
      }
      globalForEmbeddings.__bfEmbeddingCache = {
        ledgerHash,
        items,
        vectors,
      };
    }

    const queryRes = await withTimeout(
      ai.models.embedContent({
        model: ACTIVE_EMBEDDING_MODEL,
        contents: safeQuery,
      }),
      GEMINI_TIMEOUT_MS
    );
    const qVec = queryRes.embeddings?.[0]?.values ?? [];
    if (qVec.length === 0) {
      throw new Error("Query embedding returned empty vector.");
    }

    const hits = cachedItems
      .map((item, idx) => ({
        id: item.id,
        kind: item.kind,
        title: item.title,
        subtitle: item.subtitle,
        score: Number(cosineSimilarity(qVec, vectors[idx]).toFixed(3)),
        href: item.href,
        badge: item.badge,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    return {
      query: safeQuery,
      mode: "GEMINI_EMBEDDING",
      modelUsed: ACTIVE_EMBEDDING_MODEL,
      latencyMs: Date.now() - start,
      hits,
    };
  } catch {
    return {
      query: safeQuery,
      mode: "OFFLINE_LEXICAL",
      modelUsed: "offline-bm25-lite",
      latencyMs: Date.now() - start,
      hits: scoreLexicalBm25Lite(safeQuery, items),
    };
  }
}
