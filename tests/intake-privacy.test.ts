import { beforeEach, describe, expect, it, vi } from "vitest";

const { generateContentMock, uploadBytesMock, getDownloadURLMock } =
  vi.hoisted(() => ({
    generateContentMock: vi.fn(),
    uploadBytesMock: vi.fn(),
    getDownloadURLMock: vi.fn(),
  }));

vi.mock("@google/genai", () => {
  return {
    GoogleGenAI: class {
      models = {
        generateContent: generateContentMock,
      };
    },
    Type: {
      OBJECT: "OBJECT",
      STRING: "STRING",
      NUMBER: "NUMBER",
      BOOLEAN: "BOOLEAN",
      ARRAY: "ARRAY",
    },
  };
});

vi.mock("firebase/app", () => ({
  getApps: vi.fn(() => []),
  initializeApp: vi.fn(() => ({ name: "bf-server" })),
}));

vi.mock("firebase/firestore", () => ({
  getFirestore: vi.fn(() => ({})),
  doc: vi.fn(() => ({})),
  getDoc: vi.fn(async () => ({ exists: () => false })),
  setDoc: vi.fn(async () => undefined),
}));

vi.mock("firebase/storage", () => ({
  getStorage: vi.fn(() => ({})),
  ref: vi.fn((_storage, path: string) => ({ path })),
  uploadBytes: uploadBytesMock,
  getDownloadURL: getDownloadURLMock,
}));

import { getLedgerDocuments, resetDatabase } from "@/lib/db";
import { uploadEvidenceScan } from "@/lib/firebase-server";
import { extractDocumentWithGemini } from "@/lib/gemini";
import { redactDeep } from "@/lib/privacy";
import { POST as createDocument } from "@/app/api/documents/route";

describe("RA 10173 intake privacy gaps", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DB_PATH = ":memory:";
    process.env.VERCEL = "1";
    process.env.GEMINI_API_KEY = "test-gemini-key";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "test-fb-key";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test-project";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "test-app-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "test-bucket";
    resetDatabase();

    uploadBytesMock.mockResolvedValue({});
    getDownloadURLMock.mockResolvedValue("https://example.invalid/scan.png");
  });

  it("redacts PII in nested objects and arrays of objects while preserving keys and primitives", () => {
    const input = {
      nested: {
        email: "juan.sample@example.ph",
        count: 3,
        active: true,
        empty: null,
      },
      lineItems: [
        {
          name: "Payee Name: Elena Ramos",
          contact: "0917-123-4567",
          amount: 12500,
        },
        {
          name: "CRIM CASE NO. M-CDO-26-00001-CR",
          note: "clean line",
          ok: false,
        },
      ],
      plainNumber: 42,
    };

    const res = redactDeep(input);
    expect(res.wasRedacted).toBe(true);
    expect(res.value).toEqual({
      nested: {
        email: "[REDACTED_EMAIL]",
        count: 3,
        active: true,
        empty: null,
      },
      lineItems: [
        {
          name: "Payee Name: [REDACTED_PERSON]",
          contact: "[REDACTED_PHONE]",
          amount: 12500,
        },
        {
          name: "[REDACTED_CASE_ID]",
          note: "clean line",
          ok: false,
        },
      ],
      plainNumber: 42,
    });
  });

  it("redacts nested payload and metadata fields in POST /api/documents", async () => {
    const req = new Request("http://localhost/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        docCode: "MEMO-0917-123-4567",
        title: "Clean Title",
        docType: "INCOMING_MEMO",
        office: "Office of juan.office@example.ph",
        preparedByRole: "Payee Name: Pedro Reyes",
        approvedByRole: "Captain 0918-555-6789",
        period: "CRIM CASE NO. M-CDO-26-11111-CR",
        payloadObj: {
          lineItems: [
            {
              name: "Beneficiary: Maria Santos",
              amount: 5000,
            },
          ],
          nested: {
            contact: "0999-888-7777",
          },
        },
      }),
    });

    const response = await createDocument(req);
    expect(response.status).toBe(201);
    const docs = getLedgerDocuments();
    const saved = docs[docs.length - 1];
    expect(saved.piiRedacted).toBe(true);
    expect(saved.docCode).toBe("MEMO-[REDACTED_PHONE]");
    expect(saved.office).toBe("Office of [REDACTED_EMAIL]");
    expect(saved.preparedByRole).toBe("Payee Name: [REDACTED_PERSON]");
    expect(saved.approvedByRole).toBe("Captain [REDACTED_PHONE]");
    expect(saved.period).toBe("[REDACTED_CASE_ID]");
    expect(JSON.parse(saved.payloadJson)).toEqual({
      lineItems: [
        {
          name: "Beneficiary: [REDACTED_PERSON]",
          amount: 5000,
        },
      ],
      nested: {
        contact: "[REDACTED_PHONE]",
      },
    });
  });

  it("never sends an unconfirmed image-only upload to Gemini", async () => {
    const base64Data = Buffer.from("synthetic-image-bytes").toString("base64");
    const result = await extractDocumentWithGemini({
      fileName: "scan-0917-123-4567.png",
      mimeType: "image/png",
      base64Data,
      attestedNoPii: false,
      offlineMode: false,
    });

    expect(generateContentMock).not.toHaveBeenCalled();
    expect(result.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(result.wasRedacted).toBe(true);
    expect(result.warning).toBeTruthy();
  });

  it("never uploads an unconfirmed image to Firebase Storage", async () => {
    const base64Data = Buffer.from("clean-bytes").toString("base64");
    const res = await uploadEvidenceScan({
      docCode: "DOC-UNCONFIRMED",
      fileName: "scan.png",
      mimeType: "image/png",
      base64Data,
      wasRedacted: false,
      cloudAllowed: false,
      offlineMode: false,
    });

    expect(uploadBytesMock).not.toHaveBeenCalled();
    expect(res.storageMode).toBe("LOCAL_VAULT");
    expect(res.note.toLowerCase()).toContain("confirm");
  });

  it("blocks a confirmed image from cloud when PII is detected", async () => {
    const base64Data = Buffer.from("pii-bytes").toString("base64");
    const res = await uploadEvidenceScan({
      docCode: "DOC-CONFIRMED-PII",
      fileName: "scan.png",
      mimeType: "image/png",
      base64Data,
      wasRedacted: true,
      cloudAllowed: true,
      offlineMode: false,
    });

    expect(uploadBytesMock).not.toHaveBeenCalled();
    expect(res.storageMode).toBe("BLOCKED_RA10173");
    expect(res.url).toBeNull();
  });

  it("redacts PII in Gemini's returned strings and sets wasRedacted", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "Notice for Respondent: Juan Dela Cruz",
        docType: "INCOMING_MEMO",
        office: "Barangay Secretary",
        period: "CY 2026",
        refNo: "CRIM CASE NO. M-CDO-26-22222-CR",
        amount: 0,
        signatoryRole: "Email: clerk@example.ph",
        notes: "Call 0917-222-3333 for verification.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Generic memo with no obvious personal details.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.wasRedacted).toBe(true);
    expect(result.extracted.title).toBe("Notice for Respondent: [REDACTED_PERSON]");
    expect(result.extracted.signatoryRole).toBe("Email: [REDACTED_EMAIL]");
    expect(result.extracted.notes).toBe("Call [REDACTED_PHONE] for verification.");
  });

  it("keeps a clean image in LOCAL_VAULT when POST /api/documents omits attestedNoPii", async () => {
    const base64Data = Buffer.from("clean-image-bytes").toString("base64");
    const req = new Request("http://localhost/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        docCode: "PR-2026-099",
        title: "Clean Canvass Sheet",
        docType: "CANVASS_PR",
        office: "BAC / Procurement",
        preparedByRole: "BAC Chair",
        period: "CY 2026",
        fileName: "canvass.png",
        mimeType: "image/png",
        base64Data,
        offlineMode: false,
      }),
    });

    const response = await createDocument(req);
    expect(response.status).toBe(201);
    const json = (await response.json()) as {
      success: boolean;
      data: { evidenceStorage: string | null };
    };
    expect(uploadBytesMock).not.toHaveBeenCalled();
    expect(json.data.evidenceStorage).toBe("LOCAL_VAULT");
  });

  it("calls Gemini with text only (no inlineData) when clean text accompanies an unconfirmed image", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "Clean Memo",
        docType: "INCOMING_MEMO",
        office: "Barangay Secretary",
        period: "CY 2026",
        refNo: "MEMO-2026-01",
        amount: 0,
        signatoryRole: "Barangay Secretary",
        notes: "No personal data.",
      }),
    });

    const base64Data = Buffer.from("unconfirmed-image-bytes").toString("base64");
    const result = await extractDocumentWithGemini({
      rawText: "Generic memo with no personal details.",
      fileName: "memo.png",
      mimeType: "image/png",
      base64Data,
      attestedNoPii: false,
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    const callArg = generateContentMock.mock.calls[0][0];
    const parts = callArg.contents[0].parts as Array<Record<string, unknown>>;
    expect(parts.some((part) => "inlineData" in part)).toBe(false);
    expect(result.aiMode).toBe("GEMINI_FLASH");
  });

  it("returns empty period offline when text contains no period", async () => {
    const result = await extractDocumentWithGemini({
      rawText: "Generic memo with no year or quarter stated.",
      offlineMode: true,
    });

    expect(result.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(result.extracted.period).toBe("");
  });

  it("returns CY 2027 offline when text contains CY 2027", async () => {
    const result = await extractDocumentWithGemini({
      rawText: "Annual budget summary for CY 2027.",
      offlineMode: true,
    });

    expect(result.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(result.extracted.period).toBe("CY 2027");
  });

  it("drops Gemini period CY 2026 when redacted text contains no year", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "Clean Memo",
        docType: "INCOMING_MEMO",
        office: "Barangay Secretary",
        period: "CY 2026",
        refNo: "MEMO-01",
        amount: 0,
        signatoryRole: "Barangay Secretary",
        notes: "No year in text.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Generic memo with no year stated.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.extracted.period).toBe("");
  });

  it("keeps Gemini period CY 2027 when redacted text states 2027", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "Budget Memo",
        docType: "INCOMING_MEMO",
        office: "Barangay Treasurer",
        period: "CY 2027",
        refNo: "MEMO-02",
        amount: 0,
        signatoryRole: "Barangay Treasurer",
        notes: "Mentions 2027.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Updated budget memo for 2027 planning.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.extracted.period).toBe("CY 2027");
  });

  it("drops Gemini period CY 2026 when text only mentions PR-2026-089", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "Purchase Request Memo",
        docType: "CANVASS_PR",
        office: "BAC / Procurement",
        period: "CY 2026",
        refNo: "PR-2026-089",
        amount: 0,
        signatoryRole: "BAC Chair",
        notes: "References PR-2026-089 only.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Follow up on PR-2026-089 attachment.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.extracted.period).toBe("");
  });

  it("keeps Gemini period FY 2027 when text contains FY-2027", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "FY 2027 Budget",
        docType: "ORDINANCE",
        office: "Barangay Treasurer",
        period: "FY 2027",
        refNo: "ORD-01",
        amount: 0,
        signatoryRole: "Barangay Treasurer",
        notes: "FY-2027 draft.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Draft summary for FY-2027.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.extracted.period).toBe("FY 2027");
  });

  it("keeps Gemini period CY 2027 when text contains ISO date 2027-01-15", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "Memo Dated Jan 15",
        docType: "INCOMING_MEMO",
        office: "Barangay Secretary",
        period: "CY 2027",
        refNo: "MEMO-03",
        amount: 0,
        signatoryRole: "Barangay Secretary",
        notes: "Dated 2027-01-15.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Received on 2027-01-15.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.extracted.period).toBe("CY 2027");
  });

  it("keeps Gemini period CY 2027 when text contains DV-2026-014 and CY 2027", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "Voucher Follow-up",
        docType: "VOUCHER",
        office: "Barangay Treasurer",
        period: "CY 2027",
        refNo: "DV-2026-014",
        amount: 0,
        signatoryRole: "Barangay Treasurer",
        notes: "Carried into CY 2027.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Reconciliation of DV-2026-014 for CY 2027.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.extracted.period).toBe("CY 2027");
  });

  it("drops Gemini period CY 2026 when text only mentions PHP 120260.00", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "Disbursement Summary",
        docType: "VOUCHER",
        office: "Barangay Treasurer",
        period: "CY 2026",
        refNo: "SUM-01",
        amount: 120260,
        signatoryRole: "Barangay Treasurer",
        notes: "Amount PHP 120260.00 only.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Total amount: PHP 120260.00 only.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.extracted.period).toBe("");
  });

  it("keeps Gemini period CY 2027 when text contains Jan-2027", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "January Report",
        docType: "INCOMING_MEMO",
        office: "Barangay Secretary",
        period: "CY 2027",
        refNo: "REP-01",
        amount: 0,
        signatoryRole: "Barangay Secretary",
        notes: "Month Jan-2027.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Submitted for Jan-2027.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.extracted.period).toBe("CY 2027");
  });

  it("keeps Gemini period CY 2027 when text contains October-2027", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "October Report",
        docType: "INCOMING_MEMO",
        office: "Barangay Secretary",
        period: "CY 2027",
        refNo: "REP-02",
        amount: 0,
        signatoryRole: "Barangay Secretary",
        notes: "Month October-2027.",
      }),
    });

    const result = await extractDocumentWithGemini({
      rawText: "Submitted for October-2027.",
      offlineMode: false,
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(result.aiMode).toBe("GEMINI_FLASH");
    expect(result.extracted.period).toBe("CY 2027");
  });

  it("returns FY 2027 offline when text contains FY 2027", async () => {
    const result = await extractDocumentWithGemini({
      rawText: "Annual budget summary for FY 2027.",
      offlineMode: true,
    });

    expect(result.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(result.extracted.period).toBe("FY 2027");
  });

  it("returns FY 2027 offline when text contains FY-2027", async () => {
    const result = await extractDocumentWithGemini({
      rawText: "Annual budget summary for FY-2027.",
      offlineMode: true,
    });

    expect(result.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(result.extracted.period).toBe("FY 2027");
  });

  it("returns CY 2027 offline when text contains CY-2027", async () => {
    const result = await extractDocumentWithGemini({
      rawText: "Annual budget summary for CY-2027.",
      offlineMode: true,
    });

    expect(result.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(result.extracted.period).toBe("CY 2027");
  });

  it("returns empty period offline when text only contains REF-CY-2026", async () => {
    const result = await extractDocumentWithGemini({
      rawText: "Reference code REF-CY-2026 only.",
      offlineMode: true,
    });

    expect(result.aiMode).toBe("OFFLINE_DETERMINISTIC");
    expect(result.extracted.period).toBe("");
  });
});
