import { beforeEach, describe, expect, it } from "vitest";
import {
  amendBudgetLine,
  clearLocalAiCache,
  getAiCacheStats,
  getBfdpItems,
  getBudgetLines,
  getLedgerDocuments,
  getTamperedDocIds,
  getVouchers,
  resetDatabase,
} from "@/lib/db";
import { generateBriefWithGemini, runBarangayCopilot } from "@/lib/gemini";
import { uploadEvidenceScan } from "@/lib/firebase-server";
import { buildDashboardResponse } from "@/lib/rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "@/lib/seed";

function currentDashboard() {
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

describe("Hybrid Firebase AI Cache & RA 10173 Evidence Vault", () => {
  beforeEach(() => {
    process.env.DB_PATH = ":memory:";
    delete process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    delete process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    delete process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
    resetDatabase();
    clearLocalAiCache();
  });

  it("caches executive briefs locally and auto-invalidates when budget is amended", async () => {
    const dash1 = currentDashboard();
    const first = await generateBriefWithGemini(dash1, true, "en", "Punong Barangay");
    expect(first.cacheStatus).toBe("MISS");

    const second = await generateBriefWithGemini(dash1, true, "en", "Punong Barangay");
    expect(second.cacheStatus).toBe("HIT_LOCAL");
    expect(second.cacheKey).toBe(first.cacheKey);

    const stats = getAiCacheStats();
    expect(stats.entries).toBe(1);
    expect(stats.totalHits).toBe(1);
    expect(stats.estimatedTokensSaved).toBeGreaterThan(0);

    // Amending BL-CO-01 changes latestLedgerHash -> must auto-invalidate!
    amendBudgetLine("BL-CO-01", 65_000, "Supp. Ord. 02 S. 2026", "Cache invalidation test");
    const dash2 = currentDashboard();
    expect(dash2.latestLedgerHash).not.toBe(dash1.latestLedgerHash);

    const third = await generateBriefWithGemini(dash2, true, "en", "Punong Barangay");
    expect(third.cacheStatus).toBe("MISS");
    expect(third.cacheKey).not.toBe(first.cacheKey);
  });

  it("caches offline Copilot answers by role, language, and query", async () => {
    const r1 = await runBarangayCopilot({
      message: "Check voucher DV-2026-018",
      role: "Punong Barangay",
      language: "en",
      offlineMode: true,
    });
    expect(r1.cacheStatus).toBe("MISS");

    const r2 = await runBarangayCopilot({
      message: "Check   voucher dv-2026-018",
      role: "Punong Barangay",
      language: "en",
      offlineMode: true,
    });
    expect(r2.cacheStatus).toBe("HIT_LOCAL");
  });

  it("blocks cloud/vault upload when RA 10173 PII is detected", async () => {
    const fakePng = Buffer.from("fake-image-with-pii").toString("base64");
    const res = await uploadEvidenceScan({
      docCode: "MEMO-PII-TEST",
      fileName: "court-notice.png",
      mimeType: "image/png",
      base64Data: fakePng,
      wasRedacted: true,
      cloudAllowed: true,
      offlineMode: false,
    });

    expect(res.storageMode).toBe("BLOCKED_RA10173");
    expect(res.url).toBeNull();
    expect(res.sha256).toHaveLength(64);
  });

  it("stores clean administrative scans in LOCAL_VAULT with binary SHA-256 when offline", async () => {
    const cleanBytes = Buffer.from("clean-canvass-sheet-bytes");
    const res = await uploadEvidenceScan({
      docCode: "PR-CLEAN-01",
      fileName: "canvass.png",
      mimeType: "image/png",
      base64Data: cleanBytes.toString("base64"),
      wasRedacted: false,
      cloudAllowed: false,
      offlineMode: true,
    });

    expect(res.storageMode).toBe("LOCAL_VAULT");
    expect(res.url).toMatch(/^\/api\/evidence\/EV-/);
    expect(res.sizeBytes).toBe(cleanBytes.byteLength);
    expect(res.sha256).toHaveLength(64);
  });
});
