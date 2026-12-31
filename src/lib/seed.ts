import {
  GENESIS_HASH,
  computeBudgetHash,
  computeDocumentHash,
} from "./crypto";
import type { BfdpItem, BudgetLine, LedgerDocument, Voucher } from "./types";

export const BARANGAY_NAME = "Barangay Poblacion Uno (Sample CDO)";
export const FISCAL_YEAR = 2026;
export const BASE_ORDINANCE_REF = "Res. 014 / Ord. 04 S. 2025";
export const BASE_ORDINANCE_DOC_ID = "DOC-ORD-04-V1";
export const NTA_BASE_AMOUNT = 2_541_506;

export interface SeedBudgetLineInput {
  id: string;
  code: string;
  category: BudgetLine["category"];
  name: string;
  allocatedAmount: number;
  originalAmount: number;
  spentAmount: number;
  version: number;
  ordinanceRef: string;
  updatedByRole: string;
  updatedAt: string;
}

export function buildSeedBudgetLines(): BudgetLine[] {
  const base: SeedBudgetLineInput[] = [
    {
      id: "BL-PS-01",
      code: "5-01-02-050",
      category: "PS",
      name: "Personal Services (Honoraria, Bonuses, Leave Benefits)",
      allocatedAmount: 2_298_925,
      originalAmount: 2_298_925,
      spentAmount: 574_731.25,
      version: 1,
      ordinanceRef: BASE_ORDINANCE_REF,
      updatedByRole: "Outgoing Barangay Treasurer",
      updatedAt: "2025-11-19T09:00:00.000Z",
    },
    {
      id: "BL-MOOE-01",
      code: "5-02-03-010",
      category: "MOOE",
      name: "MOOE — General Admin, Utilities, Supplies, JO & Programs",
      allocatedAmount: 1_463_836,
      originalAmount: 1_463_836,
      spentAmount: 382_400,
      version: 1,
      ordinanceRef: BASE_ORDINANCE_REF,
      updatedByRole: "Outgoing Barangay Treasurer",
      updatedAt: "2025-11-19T09:00:00.000Z",
    },
    {
      id: "BL-CO-01",
      code: "1-07-05-030",
      category: "CO",
      name: "Capital Outlay — Procurement of 1 Laptop",
      allocatedAmount: 80_000,
      originalAmount: 80_000,
      spentAmount: 0,
      version: 1,
      ordinanceRef: BASE_ORDINANCE_REF,
      updatedByRole: "Outgoing Barangay Treasurer",
      updatedAt: "2025-11-19T09:00:00.000Z",
    },
    {
      id: "BL-DEV-01",
      code: "1-07-03-010-A",
      category: "SPA_DEV",
      name: "20% Dev Fund — Rehab & Improvement of Multipurpose Hall Office",
      allocatedAmount: 308_301,
      originalAmount: 308_301,
      spentAmount: 0,
      version: 1,
      ordinanceRef: BASE_ORDINANCE_REF,
      updatedByRole: "Outgoing Barangay Treasurer",
      updatedAt: "2025-11-19T09:00:00.000Z",
    },
    {
      id: "BL-DEV-02",
      code: "1-07-03-010-B",
      category: "SPA_DEV",
      name: "20% Dev Fund — Rehab of Public Comfort Room",
      allocatedAmount: 100_000,
      originalAmount: 100_000,
      spentAmount: 0,
      version: 1,
      ordinanceRef: BASE_ORDINANCE_REF,
      updatedByRole: "Outgoing Barangay Treasurer",
      updatedAt: "2025-11-19T09:00:00.000Z",
    },
    {
      id: "BL-DEV-03",
      code: "1-07-03-010-C",
      category: "SPA_DEV",
      name: "20% Dev Fund — Construction of Multipurpose Outpost",
      allocatedAmount: 100_000,
      originalAmount: 100_000,
      spentAmount: 0,
      version: 1,
      ordinanceRef: BASE_ORDINANCE_REF,
      updatedByRole: "Outgoing Barangay Treasurer",
      updatedAt: "2025-11-19T09:00:00.000Z",
    },
    {
      id: "BL-DRRM-01",
      code: "2-03-01-030-QRF",
      category: "SPA_CALAMITY",
      name: "5% Calamity Fund — Quick Response Fund (30%)",
      allocatedAmount: 76_784,
      originalAmount: 76_784,
      spentAmount: 0,
      version: 1,
      ordinanceRef: BASE_ORDINANCE_REF,
      updatedByRole: "Outgoing Barangay Treasurer",
      updatedAt: "2025-11-19T09:00:00.000Z",
    },
    {
      id: "BL-DRRM-02",
      code: "2-03-01-030-DRR",
      category: "SPA_CALAMITY",
      name: "5% Calamity Fund — Disaster Preparedness & Response (70%)",
      allocatedAmount: 179_161,
      originalAmount: 179_161,
      spentAmount: 4_800,
      version: 1,
      ordinanceRef: BASE_ORDINANCE_REF,
      updatedByRole: "Outgoing Barangay Treasurer",
      updatedAt: "2025-11-19T09:00:00.000Z",
    },
    {
      id: "BL-SK-01",
      code: "5-02-02-990-SK",
      category: "SPA_SK",
      name: "10% Sangguniang Kabataan (SK) Fund",
      allocatedAmount: 511_890,
      originalAmount: 511_890,
      spentAmount: 127_972.5,
      version: 1,
      ordinanceRef: BASE_ORDINANCE_REF,
      updatedByRole: "Outgoing Barangay Treasurer",
      updatedAt: "2025-11-19T09:00:00.000Z",
    },
  ];

  return base.map((line) => ({
    ...line,
    activeHash: computeBudgetHash(line),
  }));
}

interface RawSeedDoc {
  id: string;
  docCode: string;
  title: string;
  docType: LedgerDocument["docType"];
  office: string;
  preparedByRole: string;
  approvedByRole: string;
  period: string;
  version: number;
  parentId: string | null;
  payload: Record<string, unknown>;
  piiRedacted: boolean;
  aiStatus: LedgerDocument["aiStatus"];
  createdAt: string;
}

export function buildSeedLedgerDocuments(): LedgerDocument[] {
  const specs: RawSeedDoc[] = [
    {
      id: BASE_ORDINANCE_DOC_ID,
      docCode: "ORD-04-S2025-V1",
      title: "CY 2026 Annual Budget Appropriation Ordinance",
      docType: "ORDINANCE",
      office: "Barangay Treasurer",
      preparedByRole: "Outgoing Barangay Treasurer",
      approvedByRole: "Punong Barangay",
      period: "CY 2026",
      version: 1,
      parentId: null,
      payload: {
        barangayName: BARANGAY_NAME,
        fiscalYear: FISCAL_YEAR,
        ordinanceRef: BASE_ORDINANCE_REF,
        totalBudget: 5_118_897,
        ntaBase: NTA_BASE_AMOUNT,
        psTotal: 2_298_925,
        mooeTotal: 1_463_836,
        coTotal: 80_000,
        devFundTotal: 508_301,
        calamityTotal: 255_945,
        skTotal: 511_890,
        notes: "Baseline enacted CY 2026 annual appropriation ordinance.",
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: "2025-11-19T09:00:00.000Z",
    },
    {
      id: "DOC-FORM2-2026",
      docCode: "BBF-2-CY2026",
      title: "Barangay Budget Form No. 2 — Programmed Appropriation (CY 2026)",
      docType: "ORDINANCE",
      office: "Barangay Treasurer",
      preparedByRole: "Outgoing Barangay Treasurer",
      approvedByRole: "Punong Barangay",
      period: "CY 2026",
      version: 1,
      parentId: BASE_ORDINANCE_DOC_ID,
      payload: {
        ordinanceRef: BASE_ORDINANCE_REF,
        qrfAmount: 76_783,
        drrAmount: 179_161,
        calamityTotalOrdinance: 255_945,
        skLabel: "10% Sangguniang Barangay",
        canonicalSkLabel: "10% Sangguniang Kabataan (SK)",
        notes:
          "QRF + DRR lines sum to PHP 255,944 (PHP 1 variance vs Ordinance PHP 255,945). SK allocation line mislabeled in printed Form 2.",
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: "2025-11-19T09:45:00.000Z",
    },
    {
      id: "DOC-BFR-Q1",
      docCode: "BFR-A7-2026-Q1",
      title: "Annex 7 — Budget & Financial Accountability Report (Q1 2026)",
      docType: "BFR_ANNEX7",
      office: "Barangay Treasurer",
      preparedByRole: "Incoming Barangay Treasurer",
      approvedByRole: "Punong Barangay",
      period: "Q1 2026",
      version: 1,
      parentId: BASE_ORDINANCE_DOC_ID,
      payload: {
        quarter: "Q1 2026",
        expendituresPopulated: false,
        sectionDStatus: "BLANK",
        revenueFingerprint: "585k-750k-12.8k-196.5k-1868k-575k",
        duplicatePgcaCodes: [
          {
            code: "401-01-010",
            lines: [
              "Real Property Tax",
              "Tax on Business",
              "Other Taxes (CTC)",
              "National Tax Allotment",
            ],
          },
        ],
        reclassifiedItems: [
          {
            item: "Stall Rental",
            amount: 790_369,
            mappedCode: "403-02-010",
            mappedLabel: "Grants and Donation in Cash",
          },
          {
            item: "RPT Equal Sharing",
            amount: 750_000,
            mappedCode: "401-01-010",
            mappedLabel: "Tax on Business",
          },
        ],
        notes:
          "Q1 Annex 7 submitted with revenue estimates populated, Section D expenditures left blank, and PGCA code reuse detected.",
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: "2026-02-12T10:15:00.000Z",
    },
    {
      id: "DOC-BFR-Q2",
      docCode: "BFR-A7-2026-Q2",
      title: "Annex 7 — Budget & Financial Accountability Report (Q2 2026)",
      docType: "BFR_ANNEX7",
      office: "Barangay Treasurer",
      preparedByRole: "Incoming Barangay Treasurer",
      approvedByRole: "OIC Kagawad",
      period: "Q2 2026",
      version: 1,
      parentId: "DOC-BFR-Q1",
      payload: {
        quarter: "Q2 2026",
        expendituresPopulated: false,
        sectionDStatus: "BLANK",
        revenueFingerprint: "585k-750k-12.8k-196.5k-1868k-575k",
        notes:
          "Approved during leadership transition by OIC Kagawad. Revenue figures match Q1 Annex 7 verbatim; Section D expenditures remain blank.",
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: "2026-04-20T14:30:00.000Z",
    },
    {
      id: "DOC-BFR-Q3",
      docCode: "BFR-A7-2026-Q3",
      title: "Annex 7 — Budget & Financial Accountability Report (Q3 2026)",
      docType: "BFR_ANNEX7",
      office: "Barangay Treasurer",
      preparedByRole: "Incoming Barangay Treasurer",
      approvedByRole: "Punong Barangay",
      period: "Q3 2026",
      version: 1,
      parentId: "DOC-BFR-Q2",
      payload: {
        quarter: "Q3 2026",
        expendituresPopulated: false,
        sectionDStatus: "BLANK",
        revenueFingerprint: "585k-750k-12.8k-196.5k-1868k-575k",
        notes:
          "Third consecutive quarter carrying identical revenue fingerprint with Section D expenditures unpopulated.",
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: "2026-10-08T11:00:00.000Z",
    },
    {
      id: "DOC-SUMMARY-2026",
      docCode: "BSUM-CY2026-01",
      title: "CY 2026 Barangay Budget Summary Sheet",
      docType: "ORDINANCE",
      office: "Barangay Treasurer",
      preparedByRole: "Incoming Barangay Treasurer",
      approvedByRole: "Punong Barangay",
      period: "CY 2026",
      version: 1,
      parentId: BASE_ORDINANCE_DOC_ID,
      payload: {
        reportedTotalAppropriation: 80_000,
        actualTotalAppropriation: 5_118_897,
        variance: 5_038_897,
        notes:
          "Spreadsheet summary formula picked up Capital Outlay (PHP 80,000) instead of full CY 2026 appropriation (PHP 5,118,897).",
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: "2026-01-18T08:40:00.000Z",
    },
    {
      id: "DOC-IRA-2026",
      docCode: "IRA-20DEV-2026",
      title: "20% Development Fund (IRA) Public Disclosure Matrix",
      docType: "IRA_DISCLOSURE",
      office: "Barangay Secretary",
      preparedByRole: "Incoming Barangay Treasurer",
      approvedByRole: "Punong Barangay",
      period: "CY 2026",
      version: 1,
      parentId: BASE_ORDINANCE_DOC_ID,
      payload: {
        totalDevFund: 508_301,
        projects: [
          {
            label: "A",
            postedTitle: "Improvement/Rehabilitation of Public CR",
            ordinanceTitle: "Rehab of Public Comfort Room",
            amount: 100_000,
          },
          {
            label: "B",
            postedTitle: "Improvement/Rehabilitation of Multipurpose",
            ordinanceTitle:
              "Rehab & Improvement of Multipurpose Hall Office",
            amount: 308_301,
          },
          {
            label: "C",
            postedTitle: "Improvement/Rehabilitation of Multipurpose",
            ordinanceTitle: "Construction of Multipurpose Outpost",
            amount: 100_000,
          },
        ],
        notes:
          "Public disclosure posting shows Project C with duplicated title from Project B instead of Multipurpose Outpost construction.",
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: "2026-01-25T13:10:00.000Z",
    },
    {
      id: "DOC-BDRRMF-2025",
      docCode: "BDRRMF-UTIL-2025",
      title: "BDRRMF Fund Utilization & Special Trust Fund Report",
      docType: "BDRRMF",
      office: "BDRRMC",
      preparedByRole: "Incoming Barangay Treasurer",
      approvedByRole: "Punong Barangay",
      period: "CY 2025–2026",
      version: 1,
      parentId: BASE_ORDINANCE_DOC_ID,
      payload: {
        totalAvailable: 812_789,
        utilized: 4_800,
        utilizationPct: 3,
        stfBalance: 582_429,
        year5ExpiringAmount: 3_800,
        year5Label: "Year 5 (2020)",
        pendingDeliverables: [
          "BDRRMFIP 2025",
          "BDRRMFIP 2026",
          "Inventory of Barangay Resources",
        ],
        notes:
          "Low utilization rate flagged alongside expiring 5-year unexpended STF balance and three overdue compliance deliverables.",
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: "2026-06-15T10:00:00.000Z",
    },
    {
      id: "DOC-BFDP-Q3",
      docCode: "BFDP-MON-2026-Q3",
      title: "Barangay Full Disclosure Policy (BFDP) Q3 Monitoring Form",
      docType: "BFDP",
      office: "Barangay Secretary",
      preparedByRole: "Incoming Barangay Treasurer",
      approvedByRole: "City Director (DILG)",
      period: "Q3 2026",
      version: 1,
      parentId: null,
      payload: {
        quarter: "Q3 2026",
        postedCount: 9,
        totalRequired: 9,
        row6Status: "Posted NO BIDDING",
        validatedBy: "City Director (DILG)",
        notes:
          "All 9 required disclosure slots verified posted on bulletin board. Row 6 (Bid Results / Procurement) marked Posted NO BIDDING.",
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: "2026-10-14T15:20:00.000Z",
    },
    {
      id: "DOC-NOTICE-RED",
      docCode: "MEMO-PUB-2026-08",
      title: "Public Bulletin Board Notice — Redacted Summons Summary",
      docType: "INCOMING_MEMO",
      office: "Barangay Secretary",
      preparedByRole: "Barangay Secretary",
      approvedByRole: "Punong Barangay",
      period: "Aug 2026",
      version: 1,
      parentId: null,
      payload: {
        piiRedacted: true,
        redactedSummary:
          "Incoming court/legal notice received for posting check. Respondent: [REDACTED_PERSON], Case Ref: [REDACTED_CASE_ID]. Removed from public BFDP board under RA 10173 Data Privacy safeguards; logged internally only.",
        postedPublicly: false,
        privacyLawRef: "RA 10173 (Data Privacy Act of 2012)",
      },
      piiRedacted: true,
      aiStatus: "NONE",
      createdAt: "2026-08-19T16:05:00.000Z",
    },
  ];

  let previousHash = GENESIS_HASH;
  return specs.map((spec) => {
    const payloadJson = JSON.stringify(spec.payload);
    const contentHash = computeDocumentHash(spec.payload, previousHash);
    const doc: LedgerDocument = {
      id: spec.id,
      docCode: spec.docCode,
      title: spec.title,
      docType: spec.docType,
      office: spec.office,
      preparedByRole: spec.preparedByRole,
      approvedByRole: spec.approvedByRole,
      period: spec.period,
      version: spec.version,
      parentId: spec.parentId,
      previousHash,
      payloadJson,
      contentHash,
      piiRedacted: spec.piiRedacted,
      aiStatus: spec.aiStatus,
      createdAt: spec.createdAt,
    };
    previousHash = contentHash;
    return doc;
  });
}

export function buildSeedVouchers(budgetLines: BudgetLine[]): Voucher[] {
  const byId = new Map(budgetLines.map((b) => [b.id, b]));
  const pick = (id: string) => {
    const line = byId.get(id);
    if (!line) throw new Error(`Missing seeded budget line: ${id}`);
    return line;
  };

  const co = pick("BL-CO-01");
  const dev2 = pick("BL-DEV-02");
  const mooe = pick("BL-MOOE-01");
  const drrm2 = pick("BL-DRRM-02");
  const dev3 = pick("BL-DEV-03");

  return [
    {
      id: "DV-2026-014",
      refNo: "DV-2026-014",
      title: "Procurement of 1 Laptop",
      payeeLabel: "Northern Tech Supplies Trading (Mock)",
      budgetLineId: co.id,
      amount: 80_000,
      citedBudgetVersion: co.version,
      citedBudgetHash: co.activeHash,
      status: "FOR_REVIEW",
      submittedByRole: "BAC Chair",
      createdAt: "2026-10-16T09:15:00.000Z",
    },
    {
      id: "DV-2026-015",
      refNo: "DV-2026-015",
      title: "Public Comfort Room Rehab Phase 1",
      payeeLabel: "CDO Hardware & Build Co. (Mock)",
      budgetLineId: dev2.id,
      amount: 92_500,
      citedBudgetVersion: dev2.version,
      citedBudgetHash: dev2.activeHash,
      status: "PENDING",
      submittedByRole: "BAC Chair",
      createdAt: "2026-10-17T10:30:00.000Z",
    },
    {
      id: "DV-2026-016",
      refNo: "DV-2026-016",
      title: "Job Order Personnel Payroll — Oct",
      payeeLabel: "Barangay Job Order Pool",
      budgetLineId: mooe.id,
      amount: 91_200,
      citedBudgetVersion: mooe.version,
      citedBudgetHash: mooe.activeHash,
      status: "FOR_REVIEW",
      submittedByRole: "Incoming Barangay Treasurer",
      createdAt: "2026-10-18T11:45:00.000Z",
    },
    {
      id: "DV-2026-017",
      refNo: "DV-2026-017",
      title: "Canal Declogging & Emergency Supplies",
      payeeLabel: "Community Emergency Kit Vendor (Mock)",
      budgetLineId: drrm2.id,
      amount: 24_000,
      citedBudgetVersion: drrm2.version,
      citedBudgetHash: drrm2.activeHash,
      status: "PENDING",
      submittedByRole: "Incoming Barangay Treasurer",
      createdAt: "2026-10-19T14:00:00.000Z",
    },
    {
      id: "DV-2026-018",
      refNo: "DV-2026-018",
      title: "Construction Materials — Multipurpose Outpost",
      payeeLabel: "CDO Hardware & Build Co. (Mock)",
      budgetLineId: dev3.id,
      amount: 108_500,
      citedBudgetVersion: dev3.version,
      citedBudgetHash: dev3.activeHash,
      status: "FOR_REVIEW",
      submittedByRole: "BAC Chair",
      createdAt: "2026-10-20T08:50:00.000Z",
    },
  ];
}

export function buildSeedBfdpItems(): BfdpItem[] {
  return [
    {
      id: "BFDP-01",
      quarter: "Q3 2026",
      documentName: "1. Barangay Budget & Summary of Income and Expenditures (CY 2026)",
      postedDate: "2026-10-10",
      status: "POSTED",
      remarks: "2 required slots posted (Summary + Form 2)",
    },
    {
      id: "BFDP-02",
      quarter: "Q3 2026",
      documentName: "2. Annual Investment Program / 20% Development Fund Plan",
      postedDate: "2026-10-10",
      status: "POSTED",
      remarks: "Posted; Project C label flagged for correction",
    },
    {
      id: "BFDP-03",
      quarter: "Q3 2026",
      documentName: "3. Itemized Monthly Collections & Disbursements (Q3)",
      postedDate: "2026-10-11",
      status: "POSTED",
      remarks: "2 required slots posted (Jul–Sep roll-up)",
    },
    {
      id: "BFDP-04",
      quarter: "Q3 2026",
      documentName: "4. Statement of Receipts & Expenditures (Annex 7)",
      postedDate: "2026-10-12",
      status: "POSTED",
      remarks: "Posted; Section D blank anomaly flagged internally",
    },
    {
      id: "BFDP-05",
      quarter: "Q3 2026",
      documentName: "5. BDRRMF Utilization Report & STF Balance",
      postedDate: "2026-10-12",
      status: "POSTED",
      remarks: "Posted; 3% utilization & Year 5 reversion tracked",
    },
    {
      id: "BFDP-06",
      quarter: "Q3 2026",
      documentName: "6. Bids, Awards & Notice to Proceed (Procurement)",
      postedDate: "2026-10-13",
      status: "NO_BIDDING",
      remarks: "Posted NO BIDDING (Q3 2026 monitoring validated by DILG)",
    },
    {
      id: "BFDP-07",
      quarter: "Q3 2026",
      documentName: "7. List of Notices / SK Budget & Supplemental Ordinances",
      postedDate: "2026-10-14",
      status: "POSTED",
      remarks: "Posted after RA 10173 PII screening check",
    },
  ];
}
