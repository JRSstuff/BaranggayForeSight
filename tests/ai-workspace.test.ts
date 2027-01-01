import { beforeEach, describe, expect, it } from "vitest";

process.env.DB_PATH = ":memory:";

import {
  getBfdpItems,
  getBudgetLines,
  getLedgerDocuments,
  getTamperedDocIds,
  getVouchers,
  resetDatabase,
} from "@/lib/db";
import {
  ACTIVE_EMBEDDING_MODEL,
  ACTIVE_GEMINI_MODEL,
  GEMINI_MODEL_CASCADE,
  draftOfficialDocument,
  extractDocumentWithGemini,
  generateBriefWithGemini,
  runBarangayCopilot,
  semanticSearchLedger,
} from "@/lib/gemini";
import { buildDashboardResponse } from "@/lib/rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "@/lib/seed";
import {
  buildCalendarIcs,
  buildDriveArchiveManifest,
  buildSheetsCsv,
  getStatutoryCalendarDeadlines,
} from "@/lib/workspace-export";

function loadDashboard() {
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

describe("Phase 2 Google AI Studio & Workspace Harness", () => {
  beforeEach(() => {
    resetDatabase();
  });

  it("uses live verified Gemini 3.5 / 3.1 cascade and embedding model", () => {
    expect(ACTIVE_GEMINI_MODEL).toBe("gemini-3.5-flash-lite");
    expect(ACTIVE_EMBEDDING_MODEL).toBe("gemini-embedding-001");
    expect(GEMINI_MODEL_CASCADE).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
    ]);
  });

  it("runs offline Barangay Copilot with SQLite tool traces across languages", async () => {
    const enRes = await runBarangayCopilot({
      message: "Which vouchers are overdraft or stale and is the ledger hash intact?",
      role: "Punong Barangay",
      language: "en",
      offlineMode: true,
    });
    expect(enRes.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(enRes.toolsUsed.length).toBeGreaterThanOrEqual(2);
    const toolNames = new Set(enRes.toolsUsed.map((t) => t.name));
    expect(toolNames.has("get_voucher_checks")).toBe(true);
    expect(toolNames.has("verify_ledger_integrity")).toBe(true);
    expect(enRes.answer).toContain("DV-2026-018");
    expect(enRes.citations.length).toBeGreaterThan(0);
    expect(enRes.highlights?.length).toBeGreaterThan(0);
    expect(enRes.highlights?.[0]).toHaveProperty("label");
    expect(enRes.highlights?.[0]).toHaveProperty("value");
    expect(enRes.highlights?.[0]).toHaveProperty("detail");
    expect(enRes.highlights?.[0]).toHaveProperty("tone");

    const cebRes = await runBarangayCopilot({
      message: "Pila ang hapit na ma-revert sa BDRRMF?",
      role: "Barangay Treasurer",
      language: "ceb",
      offlineMode: true,
    });
    expect(cebRes.language).toBe("ceb");
    expect(cebRes.toolsUsed.some((t) => t.name === "get_bdrrmf_and_bfdp_status")).toBe(
      true
    );
    expect(cebRes.answer).toContain("Pahimangno");
    expect(cebRes.highlights?.some((h) => h.id === "bdrrmf-watch")).toBe(true);
  });

  it("drafts Google-Docs-ready HTML and Markdown grounded in live SQLite data", async () => {
    const draft = await draftOfficialDocument({
      templateType: "BDRRMF_TRANSMITTAL",
      role: "Barangay Secretary",
      language: "en",
      offlineMode: true,
    });
    expect(draft.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(draft.markdownBody).toContain("812,789");
    expect(draft.markdownBody).toContain("3,800");
    expect(draft.htmlBody).toContain("<table");
    expect(draft.htmlBody).toContain("Barangay Secretary");
    expect(draft.htmlBody).toContain(draft.ledgerHashSnapshot);
  });

  it("performs offline lexical semantic search returning ranked hits", async () => {
    const res = await semanticSearchLedger("BDRRMF reversion 2020", true);
    expect(res.mode).toBe("OFFLINE_LEXICAL");
    expect(res.hits.length).toBeGreaterThan(0);
    expect(res.hits[0].score).toBeGreaterThan(0);
    expect(
      res.hits.some(
        (h) =>
          h.title.toLowerCase().includes("bdrrmf") ||
          h.subtitle.toLowerCase().includes("bdrrmc")
      )
    ).toBe(true);
  });

  it("supports multilingual executive briefs (en / ceb / tl) in offline mode", async () => {
    const dash = loadDashboard();
    const ceb = await generateBriefWithGemini(dash, true, "ceb", "Punong Barangay");
    const tl = await generateBriefWithGemini(dash, true, "tl", "Barangay Treasurer");

    expect(ceb.language).toBe("ceb");
    expect(ceb.whatIsHappening[0]).toContain("gi-aprobahan");
    expect(tl.language).toBe("tl");
    expect(tl.whatIsHappening[0]).toContain("kabuuang pondo");
  });

  it("parses Google Sheets TSV intake preset cleanly", async () => {
    const res = await extractDocumentWithGemini({
      sampleId: "sheets_tsv",
      offlineMode: true,
    });
    expect(res.extracted.lineItems?.length).toBe(4);
    expect(res.extracted.expendituresPopulated).toBe(true);
    expect(res.extracted.amount).toBe(3_942_761);
  });

  it("exports UTF-8 BOM CSV with live Google Sheets formulas", () => {
    const budget = buildSheetsCsv("budget");
    expect(budget.csv.startsWith("\uFEFF")).toBe(true);
    expect(budget.csv).toContain("=F2-G2");
    expect(budget.csv).toContain("=SUM(F2:F10)");

    const vouchers = buildSheetsCsv("vouchers");
    expect(vouchers.csv).toContain("STALE_AND_OVERDRAFT");
    expect(vouchers.csv).toContain("=COUNTIF(");

    const recon = buildSheetsCsv("reconciliation");
    expect(recon.csv).toContain("=D2-C2");
    expect(recon.csv).toContain("401-01-010");
  });

  it("builds valid Google Calendar URLs, RFC 5545 .ics, and Drive manifest", () => {
    const dash = loadDashboard();
    const deadlines = getStatutoryCalendarDeadlines(dash);
    expect(deadlines).toHaveLength(5);
    for (const d of deadlines) {
      expect(d.googleCalendarUrl).toContain(
        "https://calendar.google.com/calendar/render?action=TEMPLATE"
      );
    }

    const ics = buildCalendarIcs(deadlines);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("END:VCALENDAR");
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(5);

    const manifest = buildDriveArchiveManifest(dash, getLedgerDocuments()) as {
      manifestSha256: string;
      documents: unknown[];
      chainIntegrity: { chainValid: boolean };
    };
    expect(manifest.manifestSha256).toHaveLength(64);
    expect(manifest.documents).toHaveLength(10);
    expect(manifest.chainIntegrity.chainValid).toBe(true);
  });
});
