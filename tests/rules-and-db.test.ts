import { beforeEach, describe, expect, it } from "vitest";

process.env.DB_PATH = ":memory:";

import {
  amendBudgetLine,
  getBfdpItems,
  getBudgetLineById,
  getBudgetLines,
  getLedgerDocuments,
  getTamperedDocIds,
  getVouchers,
  resetDatabase,
  restoreTamperedDocument,
  tamperDocumentForDemo,
} from "@/lib/db";
import {
  extractDocumentWithGemini,
  generateBriefWithGemini,
} from "@/lib/gemini";
import { generateExecutiveBriefPdf } from "@/lib/pdf";
import {
  buildDashboardResponse,
  evaluateVoucher,
  verifyLedgerChain,
} from "@/lib/rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "@/lib/seed";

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

describe("BarangayForesight DB, rules engine, AI fallbacks & PDF", () => {
  beforeEach(() => {
    resetDatabase();
  });

  it("seeds exact CY 2026 PHP 5,118,897 budget and valid 10-document SHA-256 chain", () => {
    const lines = getBudgetLines();
    const total = lines.reduce((s, l) => s + l.allocatedAmount, 0);
    expect(total).toBe(5_118_897);
    expect(lines).toHaveLength(9);

    const docs = getLedgerDocuments();
    expect(docs).toHaveLength(10);
    const verification = verifyLedgerChain(docs);
    expect(verification.chainValid).toBe(true);
    expect(verification.verifiedCount).toBe(10);
    expect(verification.totalCount).toBe(10);

    const vouchers = getVouchers();
    expect(vouchers).toHaveLength(5);
    const byId = new Map(lines.map((l) => [l.id, l]));
    const dv14 = evaluateVoucher(
      vouchers.find((v) => v.id === "DV-2026-014")!,
      byId.get("BL-CO-01")
    );
    const dv18 = evaluateVoucher(
      vouchers.find((v) => v.id === "DV-2026-018")!,
      byId.get("BL-DEV-03")
    );
    expect(dv14.checkStatus).toBe("PASS");
    expect(dv18.checkStatus).toBe("OVERDRAFT");
    expect(dv18.remainingAfter).toBe(-8_500);
  });

  it("triggers all deterministic radar rules and statutory gauges on seeded data", () => {
    const dash = loadDashboard();
    const codes = new Set(dash.alerts.map((a) => a.code));

    expect(codes.has("R1-OVERDRAFT")).toBe(true);
    expect(codes.has("R4-SUMMARY-TOTAL")).toBe(true);
    expect(codes.has("R4-FORM2-ROUNDING-LABEL")).toBe(true);
    expect(codes.has("R5-ANNEX7-COPYPASTE")).toBe(true);
    expect(codes.has("R6-PGCA-CODE-DRIFT")).toBe(true);
    expect(codes.has("R7-DEVFUND-DISCLOSURE")).toBe(true);
    expect(codes.has("R8-BDRRMF-COMPLIANCE")).toBe(true);
    expect(codes.has("R8-RA10173-PRIVACY")).toBe(true);

    expect(dash.statutoryGauges).toHaveLength(4);
    expect(dash.kpis.bfdpPostedCount).toBe(9);
    expect(dash.kpis.bfdpTotalCount).toBe(9);
  });

  it("flips DV-2026-014 to STALE_AND_OVERDRAFT when BL-CO-01 is amended down", () => {
    const { budgetLine, supplementalDocument } = amendBudgetLine(
      "BL-CO-01",
      40_000,
      "Supp. Ord. 02 S. 2026",
      "Emergency drainage realignment",
      "Punong Barangay"
    );

    expect(budgetLine.version).toBe(2);
    expect(budgetLine.allocatedAmount).toBe(40_000);
    expect(supplementalDocument.docType).toBe("SUPPLEMENTAL_BUDGET");
    expect(supplementalDocument.parentId).toBe("DOC-ORD-04-V1");

    const docs = getLedgerDocuments();
    expect(docs).toHaveLength(11);
    expect(verifyLedgerChain(docs).chainValid).toBe(true);

    const dv14 = getVouchers().find((v) => v.id === "DV-2026-014")!;
    const evaluated = evaluateVoucher(dv14, getBudgetLineById("BL-CO-01"));
    expect(evaluated.checkStatus).toBe("STALE_AND_OVERDRAFT");
    expect(evaluated.remainingAfter).toBe(-40_000);

    const dash = loadDashboard();
    expect(
      dash.alerts.some((a) => a.code === "R1/R2-STALE-OVERDRAFT")
    ).toBe(true);
  });

  it("detects simulated tamper via SHA-256 chain check and restores cleanly", () => {
    tamperDocumentForDemo("DOC-BFR-Q2");
    expect(getTamperedDocIds()).toContain("DOC-BFR-Q2");

    const tamperedDash = loadDashboard();
    expect(tamperedDash.kpis.chainIntegrity).toBe(false);
    expect(tamperedDash.kpis.tamperedDocIds).toContain("DOC-BFR-Q2");
    expect(
      tamperedDash.alerts.some((a) => a.code === "R3-SHA256-MISMATCH")
    ).toBe(true);

    const restoredCount = restoreTamperedDocument("DOC-BFR-Q2");
    expect(restoredCount).toBe(1);
    const cleanDash = loadDashboard();
    expect(cleanDash.kpis.chainIntegrity).toBe(true);
    expect(cleanDash.kpis.verifiedDocs).toBe(10);
  });

  it("resets database cleanly back to seeded state", () => {
    amendBudgetLine(
      "BL-CO-01",
      25_000,
      "Supp. Ord. Test",
      "Temporary test change",
      "Punong Barangay"
    );
    tamperDocumentForDemo("DOC-BFR-Q2");
    resetDatabase();

    expect(getBudgetLineById("BL-CO-01")?.version).toBe(1);
    expect(getBudgetLineById("BL-CO-01")?.allocatedAmount).toBe(80_000);
    expect(getLedgerDocuments()).toHaveLength(10);
    expect(getTamperedDocIds()).toHaveLength(0);
    expect(verifyLedgerChain(getLedgerDocuments()).chainValid).toBe(true);
  });

  it("supports offline deterministic OCR extraction with PII scrubbing", async () => {
    const result = await extractDocumentWithGemini({
      sampleId: "bulletin_pii",
      offlineMode: true,
    });
    expect(result.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(result.wasRedacted).toBe(true);
    expect(result.redactedTextPreview).toContain("[REDACTED_CASE_ID]");
    expect(result.redactedTextPreview).toContain("[REDACTED_PERSON]");
    expect(result.redactedTextPreview).toContain("[REDACTED_PHONE]");
    expect(result.redactedTextPreview).not.toContain("Juan Dela Cruz");
  });

  it("generates deterministic executive brief and valid single-page PDF bytes", async () => {
    const dash = loadDashboard();
    const brief = await generateBriefWithGemini(dash, true);
    expect(brief.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(brief.whatIsHappening.length).toBeGreaterThanOrEqual(2);
    expect(brief.whatMightHappenNext.length).toBeGreaterThanOrEqual(2);
    expect(brief.whatShouldWeDoNow.length).toBeGreaterThanOrEqual(3);

    const pdfBytes = await generateExecutiveBriefPdf(brief, dash.alerts);
    expect(pdfBytes.byteLength).toBeGreaterThan(1_000);
    const header = new TextDecoder().decode(pdfBytes.slice(0, 5));
    expect(header).toBe("%PDF-");
  });
});
