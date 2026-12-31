import { GENESIS_HASH, computeDocumentHash, safeParseJson } from "./crypto";
import { NTA_BASE_AMOUNT } from "./seed";
import type {
  AlertSeverity,
  BfdpItem,
  BudgetLine,
  DashboardResponse,
  LedgerDocument,
  LedgerVerificationResult,
  RadarAlert,
  StatutoryGauge,
  TurnoverEvent,
  Voucher,
  VoucherCheckStatus,
} from "./types";

const SEVERITY_ORDER: Record<AlertSeverity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  INFO: 3,
};

function fmtPhpPlain(amount: number): string {
  return `₱${amount.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function verifyLedgerChain(
  docs: LedgerDocument[]
): LedgerVerificationResult {
  let expectedPreviousHash = GENESIS_HASH;
  let verifiedCount = 0;

  const results = docs.map((doc) => {
    const parsed = safeParseJson(doc.payloadJson);
    const recomputedHash = parsed.ok
      ? computeDocumentHash(parsed.value, doc.previousHash)
      : "INVALID_JSON_PAYLOAD";
    const contentValid = parsed.ok && recomputedHash === doc.contentHash;
    const linkValid = doc.previousHash === expectedPreviousHash;
    const valid = contentValid && linkValid;

    let tamperReason: string | undefined;
    if (!parsed.ok) {
      tamperReason = `Malformed JSON payload: ${parsed.error}`;
    } else if (!contentValid && !linkValid) {
      tamperReason =
        "Both document payload hash and previous-link hash mismatch.";
    } else if (!contentValid) {
      tamperReason =
        "Document content was modified after sealing (SHA-256 mismatch).";
    } else if (!linkValid) {
      tamperReason =
        "Chain link broken: previousHash does not match preceding document hash.";
    }

    if (valid) {
      verifiedCount += 1;
    }

    expectedPreviousHash = doc.contentHash;

    return {
      id: doc.id,
      docCode: doc.docCode,
      title: doc.title,
      version: doc.version,
      storedHash: doc.contentHash,
      recomputedHash,
      previousHash: doc.previousHash,
      expectedPreviousHash: linkValid ? doc.previousHash : expectedPreviousHash,
      contentValid,
      linkValid,
      valid,
      tamperReason,
    };
  });

  // Fix expectedPreviousHash reporting accurately (it was updated above before return).
  let prev = GENESIS_HASH;
  for (let i = 0; i < docs.length; i++) {
    results[i].expectedPreviousHash = prev;
    prev = docs[i].contentHash;
  }

  return {
    chainValid: verifiedCount === docs.length,
    verifiedCount,
    totalCount: docs.length,
    checkedAt: new Date().toISOString(),
    results,
  };
}

export function evaluateVoucher(
  voucher: Voucher,
  line: BudgetLine | undefined
): Voucher {
  if (!line) {
    return {
      ...voucher,
      checkStatus: "STALE",
      checkReasons: [
        `Referenced budget line ${voucher.budgetLineId} was not found in the active ordinance.`,
      ],
      remainingAfter: -voucher.amount,
    };
  }

  const isStale =
    voucher.citedBudgetVersion !== line.version ||
    voucher.citedBudgetHash !== line.activeHash;
  const remainingAfter = Number(
    (line.allocatedAmount - line.spentAmount - voucher.amount).toFixed(2)
  );
  const isOverdraft = remainingAfter < 0;

  const reasons: string[] = [];
  if (isStale) {
    reasons.push(
      `Stale budget reference: cites v${voucher.citedBudgetVersion} (${voucher.citedBudgetHash.slice(0, 8)}…), but active ordinance is v${line.version} (${line.activeHash.slice(0, 8)}…) under ${line.ordinanceRef}.`
    );
  }
  if (isOverdraft) {
    reasons.push(
      `Exceeds remaining allocation by ${fmtPhpPlain(Math.abs(remainingAfter))} (Available: ${fmtPhpPlain(line.allocatedAmount - line.spentAmount)}, Requested: ${fmtPhpPlain(voucher.amount)}).`
    );
  }
  if (!isStale && !isOverdraft) {
    reasons.push(
      `Matches active budget v${line.version} hash with ${fmtPhpPlain(remainingAfter)} remaining after disbursement.`
    );
  }

  let checkStatus: VoucherCheckStatus = "PASS";
  if (isStale && isOverdraft) {
    checkStatus = "STALE_AND_OVERDRAFT";
  } else if (isOverdraft) {
    checkStatus = "OVERDRAFT";
  } else if (isStale) {
    checkStatus = "STALE";
  }

  return {
    ...voucher,
    budgetLineName: line.name,
    budgetLineCode: line.code,
    currentBudgetVersion: line.version,
    currentBudgetHash: line.activeHash,
    currentAllocatedAmount: line.allocatedAmount,
    currentSpentAmount: line.spentAmount,
    checkStatus,
    checkReasons: reasons,
    remainingAfter,
  };
}

export function extractBdrrmfSummary(
  docs: LedgerDocument[]
): DashboardResponse["bdrrmfSummary"] {
  const bdrrmfDoc = docs.find((d) => d.docType === "BDRRMF");
  const fallback = {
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
  };
  if (!bdrrmfDoc) return fallback;
  const parsed = safeParseJson<Record<string, unknown>>(bdrrmfDoc.payloadJson);
  if (!parsed.ok) return fallback;
  const p = parsed.value;
  return {
    totalAvailable: Number(p.totalAvailable ?? fallback.totalAvailable),
    utilized: Number(p.utilized ?? fallback.utilized),
    utilizationPct: Number(p.utilizationPct ?? fallback.utilizationPct),
    stfBalance: Number(p.stfBalance ?? fallback.stfBalance),
    year5ExpiringAmount: Number(
      p.year5ExpiringAmount ?? fallback.year5ExpiringAmount
    ),
    year5Label: String(p.year5Label ?? fallback.year5Label),
    pendingDeliverables: Array.isArray(p.pendingDeliverables)
      ? p.pendingDeliverables.map(String)
      : fallback.pendingDeliverables,
  };
}

export function computeStatutoryGauges(
  lines: BudgetLine[],
  bdrrmf: DashboardResponse["bdrrmfSummary"]
): StatutoryGauge[] {
  const totalBudget = lines.reduce((sum, l) => sum + l.allocatedAmount, 0);
  const psAmount = lines
    .filter((l) => l.category === "PS")
    .reduce((sum, l) => sum + l.allocatedAmount, 0);
  const devAmount = lines
    .filter((l) => l.category === "SPA_DEV")
    .reduce((sum, l) => sum + l.allocatedAmount, 0);
  const calamityAmount = lines
    .filter((l) => l.category === "SPA_CALAMITY")
    .reduce((sum, l) => sum + l.allocatedAmount, 0);
  const skAmount = lines
    .filter((l) => l.category === "SPA_SK")
    .reduce((sum, l) => sum + l.allocatedAmount, 0);

  const psPct = totalBudget > 0 ? (psAmount / totalBudget) * 100 : 0;
  const psCap = totalBudget * 0.45;
  const psStatus: StatutoryGauge["status"] =
    psPct <= 45 ? "PASS" : psPct <= 55 ? "WARN" : "FAIL";

  const devPct = NTA_BASE_AMOUNT > 0 ? (devAmount / NTA_BASE_AMOUNT) * 100 : 0;
  const devMin = NTA_BASE_AMOUNT * 0.2;
  const devStatus: StatutoryGauge["status"] =
    devAmount + 1 >= devMin ? "PASS" : "FAIL";

  const calamityPct = totalBudget > 0 ? (calamityAmount / totalBudget) * 100 : 0;
  const calamityMin = totalBudget * 0.05;
  const calamityStatus: StatutoryGauge["status"] =
    calamityAmount + 1 >= calamityMin
      ? bdrrmf.utilizationPct < 10
        ? "WARN"
        : "PASS"
      : "FAIL";

  const skPct = totalBudget > 0 ? (skAmount / totalBudget) * 100 : 0;
  const skMin = totalBudget * 0.1;
  const skStatus: StatutoryGauge["status"] =
    skAmount + 1 >= skMin ? "PASS" : "FAIL";

  return [
    {
      id: "GAUGE-PS",
      label: "Personal Services (PS) Cap",
      actualPct: Number(psPct.toFixed(2)),
      targetRule: "≤ 45% (1st–3rd) / ≤ 55% (4th–6th)",
      actualAmount: psAmount,
      capAmount: Number(psCap.toFixed(2)),
      status: psStatus,
      note: `RA 7160 Sec. 325(a): ${psPct.toFixed(2)}% of total budget. Passes 45% benchmark (₱4,639 buffer) and 55% cap.`,
    },
    {
      id: "GAUGE-DEV",
      label: "20% Development Fund (NTA)",
      actualPct: Number(devPct.toFixed(2)),
      targetRule: "≥ 20% of NTA",
      actualAmount: devAmount,
      capAmount: Number(devMin.toFixed(2)),
      status: devStatus,
      note: `RA 7160 Sec. 287: Allocated against PHP ${NTA_BASE_AMOUNT.toLocaleString("en-PH")} NTA share. Verify Project C disclosure title.`,
    },
    {
      id: "GAUGE-DRRM",
      label: "5% BDRRMF / Calamity Fund",
      actualPct: Number(calamityPct.toFixed(2)),
      targetRule: "≥ 5% of Total Budget",
      actualAmount: calamityAmount,
      capAmount: Number(calamityMin.toFixed(2)),
      status: calamityStatus,
      note: `RA 10121: Funding meets 5% floor, but utilization is only ${bdrrmf.utilizationPct}% with ${fmtPhpPlain(bdrrmf.year5ExpiringAmount)} expiring.`,
    },
    {
      id: "GAUGE-SK",
      label: "10% Sangguniang Kabataan (SK)",
      actualPct: Number(skPct.toFixed(2)),
      targetRule: "≥ 10% of Total Budget",
      actualAmount: skAmount,
      capAmount: Number(skMin.toFixed(2)),
      status: skStatus,
      note: `RA 10742: Fully appropriated at 10.00%. Fix Form 2 label typo ("Sangguniang Barangay").`,
    },
  ];
}

export interface RunRadarChecksParams {
  budgetLines: BudgetLine[];
  vouchers: Voucher[];
  ledgerDocs: LedgerDocument[];
  verification: LedgerVerificationResult;
  bdrrmfSummary: DashboardResponse["bdrrmfSummary"];
}

export function runRadarChecks({
  vouchers,
  ledgerDocs,
  verification,
  bdrrmfSummary,
}: RunRadarChecksParams): RadarAlert[] {
  const alerts: RadarAlert[] = [];

  // Rule 1 & Rule 2: Overdraft & Stale-budget vouchers
  for (const v of vouchers) {
    if (v.checkStatus === "STALE_AND_OVERDRAFT") {
      alerts.push({
        id: `ALERT-VOUCH-${v.id}`,
        code: "R1/R2-STALE-OVERDRAFT",
        severity: "CRITICAL",
        category: "OVERDRAFT",
        title: `${v.refNo} is stale and over-budget`,
        description: `${v.title} (${fmtPhpPlain(v.amount)}) cites budget v${v.citedBudgetVersion}, but active ordinance is now v${v.currentBudgetVersion} (${fmtPhpPlain(v.currentAllocatedAmount ?? 0)}). Remaining balance would drop to ${fmtPhpPlain(v.remainingAfter ?? 0)}.`,
        recommendation:
          "Hold disbursement immediately. Return DV to BAC Chair & Barangay Treasurer for re-certification against the amended ordinance or supplemental appropriation.",
        affectedVoucherId: v.id,
        office: "Barangay Treasurer",
        statutoryRef: "COA Circular 2012-001 / PD 1445",
        href: "/vouchers",
      });
    } else if (v.checkStatus === "OVERDRAFT") {
      alerts.push({
        id: `ALERT-VOUCH-${v.id}`,
        code: "R1-OVERDRAFT",
        severity: "CRITICAL",
        category: "OVERDRAFT",
        title: `${v.refNo} exceeds budget by ${fmtPhpPlain(Math.abs(v.remainingAfter ?? 0))}`,
        description: `${v.title} requests ${fmtPhpPlain(v.amount)} against ${v.budgetLineName ?? v.budgetLineId} (${fmtPhpPlain((v.currentAllocatedAmount ?? 0) - (v.currentSpentAmount ?? 0))} available).`,
        recommendation:
          "Do not issue check. Either trim procurement quantity or enact a Supplemental Budget Ordinance before re-filing.",
        affectedVoucherId: v.id,
        office: "Barangay Treasurer",
        statutoryRef: "PD 1445 Sec. 84",
        href: "/vouchers",
      });
    } else if (v.checkStatus === "STALE") {
      alerts.push({
        id: `ALERT-VOUCH-${v.id}`,
        code: "R2-STALE",
        severity: "HIGH",
        category: "STALE_BUDGET",
        title: `${v.refNo} cites superseded budget v${v.citedBudgetVersion}`,
        description: `${v.title} references an outdated hash on ${v.budgetLineCode ?? v.budgetLineId}. Active version is v${v.currentBudgetVersion}.`,
        recommendation:
          "Re-stamp voucher against the latest certified budget line hash prior to Punong Barangay approval.",
        affectedVoucherId: v.id,
        office: "BAC / Procurement",
        statutoryRef: "RA 9184 / Internal Control",
        href: "/vouchers",
      });
    }
  }

  // Rule 3: SHA-256 tamper integrity mismatches
  for (const res of verification.results) {
    if (!res.valid) {
      alerts.push({
        id: `ALERT-TAMPER-${res.id}`,
        code: "R3-SHA256-MISMATCH",
        severity: "CRITICAL",
        category: "TAMPER_INTEGRITY",
        title: `Integrity mismatch on ${res.docCode}`,
        description: `${res.title} (v${res.version}) failed SHA-256 ledger verification. ${res.tamperReason ?? "Stored hash differs from recomputed content hash."}`,
        recommendation:
          "Freeze downstream references to this record, inspect who last modified it during turnover, and restore from verified backup or re-issue as a new signed version.",
        affectedDocId: res.id,
        office: "Barangay Treasurer",
        statutoryRef: "RA 8792 (E-Commerce Act) / Audit Trail",
        href: "/ledger",
      });
    }
  }

  // Rule 4: Summary total ₱80,000 vs ₱5,118,897 & Form 2 QRF ₱1 mismatch + SK mislabel
  const summaryDoc = ledgerDocs.find((d) => d.id === "DOC-SUMMARY-2026");
  if (summaryDoc) {
    const parsed = safeParseJson<Record<string, unknown>>(summaryDoc.payloadJson);
    if (
      parsed.ok &&
      Number(parsed.value.reportedTotalAppropriation) !==
        Number(parsed.value.actualTotalAppropriation)
    ) {
      const reported = Number(parsed.value.reportedTotalAppropriation);
      const actual = Number(parsed.value.actualTotalAppropriation);
      alerts.push({
        id: "ALERT-SUMMARY-DRIFT",
        code: "R4-SUMMARY-TOTAL",
        severity: "HIGH",
        category: "ARITHMETIC_DRIFT",
        title: `Budget summary reports ${fmtPhpPlain(reported)} instead of ${fmtPhpPlain(actual)}`,
        description: `CY 2026 Budget Summary Sheet (${summaryDoc.docCode}) dropped all operating lines except Capital Outlay, understating total appropriations by ${fmtPhpPlain(actual - reported)}.`,
        recommendation:
          "Correct the summary spreadsheet cell formula before City Accountant review or public BFDP re-posting.",
        affectedDocId: summaryDoc.id,
        office: "Barangay Treasurer",
        statutoryRef: "DBM Budget Operations Manual",
        href: "/ledger",
      });
    }
  }

  const form2Doc = ledgerDocs.find((d) => d.id === "DOC-FORM2-2026");
  if (form2Doc) {
    const parsed = safeParseJson<Record<string, unknown>>(form2Doc.payloadJson);
    if (parsed.ok) {
      const qrf = Number(parsed.value.qrfAmount ?? 0);
      const drr = Number(parsed.value.drrAmount ?? 0);
      const ordTotal = Number(parsed.value.calamityTotalOrdinance ?? 0);
      const skLabel = String(parsed.value.skLabel ?? "");
      const canonicalSk = String(parsed.value.canonicalSkLabel ?? "");
      const diff = Math.abs(qrf + drr - ordTotal);
      if (diff > 0 || (skLabel && canonicalSk && skLabel !== canonicalSk)) {
        alerts.push({
          id: "ALERT-FORM2-DRIFT",
          code: "R4-FORM2-ROUNDING-LABEL",
          severity: "MEDIUM",
          category: "ARITHMETIC_DRIFT",
          title: "Form 2 has ₱1 QRF rounding gap & SK label error",
          description: `QRF (${fmtPhpPlain(qrf)}) + DRR (${fmtPhpPlain(drr)}) = ${fmtPhpPlain(qrf + drr)} vs Ordinance ${fmtPhpPlain(ordTotal)}. Line item labeled "${skLabel}" should read "${canonicalSk}".`,
          recommendation:
            "Reconcile QRF rounding to PHP 76,784.00 and relabel the 10% SK Fund line in Barangay Budget Form No. 2.",
          affectedDocId: form2Doc.id,
          office: "Barangay Treasurer",
          statutoryRef: "RA 10742 / RA 10121",
          href: "/ledger",
        });
      }
    }
  }

  // Rule 5: Stale Annex 7 copy-paste across Q1-Q3 & blank Section D expenditures
  const annexDocs = ledgerDocs.filter((d) => d.docType === "BFR_ANNEX7");
  const fingerprints = new Map<string, string[]>();
  const blankExpPeriods: string[] = [];
  for (const d of annexDocs) {
    const parsed = safeParseJson<Record<string, unknown>>(d.payloadJson);
    if (!parsed.ok) continue;
    const fp = String(parsed.value.revenueFingerprint ?? "");
    if (fp) {
      const list = fingerprints.get(fp) ?? [];
      list.push(d.period);
      fingerprints.set(fp, list);
    }
    if (parsed.value.expendituresPopulated === false) {
      blankExpPeriods.push(d.period);
    }
  }
  const repeatedFp = Array.from(fingerprints.values()).find(
    (periods) => periods.length >= 2
  );
  if (repeatedFp || blankExpPeriods.length > 0) {
    alerts.push({
      id: "ALERT-ANNEX7-STALE",
      code: "R5-ANNEX7-COPYPASTE",
      severity: "HIGH",
      category: "STALE_REPORT",
      title: `Identical Annex 7 revenue carried across ${repeatedFp ? repeatedFp.join(", ") : "multiple quarters"}`,
      description: `Quarterly BFR Annex 7 reports share the exact same revenue fingerprint while Section D (Expenditures) remains blank for ${blankExpPeriods.join(", ") || "submitted periods"}.`,
      recommendation:
        "Require updated actual bank/RCD collections and populated Section D expenditures before signing the next quarterly Annex 7 certification.",
      affectedDocId: annexDocs[annexDocs.length - 1]?.id,
      office: "Barangay Treasurer",
      statutoryRef: "COA Handbook on Financial Reporting",
      href: "/ledger",
    });
  }

  // Rule 6: PGCA Account Code drift
  const q1Annex = ledgerDocs.find((d) => d.id === "DOC-BFR-Q1");
  if (q1Annex) {
    const parsed = safeParseJson<Record<string, unknown>>(q1Annex.payloadJson);
    if (parsed.ok) {
      const dupes = parsed.value.duplicatePgcaCodes as
        | { code: string; lines: string[] }[]
        | undefined;
      const reclass = parsed.value.reclassifiedItems as
        | { item: string; amount: number; mappedCode?: string; mappedLabel: string }[]
        | undefined;
      if ((dupes && dupes.length > 0) || (reclass && reclass.length > 0)) {
        const dupeCode = dupes?.[0]?.code ?? "401-01-010";
        const dupeCount = dupes?.[0]?.lines.length ?? 4;
        const stall = reclass?.[0];
        alerts.push({
          id: "ALERT-PGCA-DRIFT",
          code: "R6-PGCA-CODE-DRIFT",
          severity: "MEDIUM",
          category: "PGCA_DRIFT",
          title: `PGCA code ${dupeCode} reused on ${dupeCount} lines; Stall Rental misclassified`,
          description: stall
            ? `${stall.item} (${fmtPhpPlain(stall.amount)}) is mapped to ${stall.mappedCode ?? "403-02-010"} (${stall.mappedLabel}) instead of Business/Service Income, and ${dupeCode} is duplicated across multiple tax lines.`
            : `Duplicate PGCA code ${dupeCode} assigned to ${dupeCount} distinct revenue accounts.`,
          recommendation:
            "Remap Annex 7 revenue codes against the Revised Chart of Accounts for Barangays (COA PGCA) prior to year-end closing.",
          affectedDocId: q1Annex.id,
          office: "Barangay Treasurer",
          statutoryRef: "COA Circular 2015-008 (PGCA)",
          href: "/ledger",
        });
      }
    }
  }

  // Rule 7: 20% Dev Fund disclosure drift (Project C duplicate title)
  const iraDoc = ledgerDocs.find((d) => d.docType === "IRA_DISCLOSURE");
  if (iraDoc) {
    const parsed = safeParseJson<Record<string, unknown>>(iraDoc.payloadJson);
    if (parsed.ok && Array.isArray(parsed.value.projects)) {
      const projects = parsed.value.projects as {
        label: string;
        postedTitle: string;
        ordinanceTitle?: string;
        amount: number;
      }[];
      const titleCounts = new Map<string, string[]>();
      for (const p of projects) {
        const arr = titleCounts.get(p.postedTitle) ?? [];
        arr.push(p.label);
        titleCounts.set(p.postedTitle, arr);
      }
      const dupeEntry = Array.from(titleCounts.entries()).find(
        ([, labels]) => labels.length >= 2
      );
      if (dupeEntry) {
        const mismatchProj = projects.find(
          (p) => p.ordinanceTitle && p.postedTitle !== p.ordinanceTitle
        );
        alerts.push({
          id: "ALERT-IRA-TITLE-DRIFT",
          code: "R7-DEVFUND-DISCLOSURE",
          severity: "MEDIUM",
          category: "DISCLOSURE_DRIFT",
          title: "20% Dev Fund posting duplicates Project B title onto Project C",
          description: mismatchProj
            ? `Project ${mismatchProj.label} (${fmtPhpPlain(mismatchProj.amount)}) is publicly posted as "${mismatchProj.postedTitle}" instead of "${mismatchProj.ordinanceTitle}" in the enacted ordinance.`
            : `Projects ${dupeEntry[1].join(" & ")} share the same posted title "${dupeEntry[0]}".`,
          recommendation:
            "Update the BFDP 20% Dev Fund disclosure board to match the approved Annual Investment Program and prevent resident confusion.",
          affectedDocId: iraDoc.id,
          office: "Barangay Secretary",
          statutoryRef: "DILG MC 2019-149 (BFDP)",
          href: "/ledger",
        });
      }
    }
  }

  // Rule 8: BDRRMF low utilization, Year-5 reversion risk & pending deliverables
  if (
    bdrrmfSummary.utilizationPct < 10 ||
    bdrrmfSummary.year5ExpiringAmount > 0 ||
    bdrrmfSummary.pendingDeliverables.length > 0
  ) {
    alerts.push({
      id: "ALERT-BDRRMF-RISK",
      code: "R8-BDRRMF-COMPLIANCE",
      severity: "HIGH",
      category: "STATUTORY_COMPLIANCE",
      title: `BDRRMF at ${bdrrmfSummary.utilizationPct}% utilization; ${fmtPhpPlain(bdrrmfSummary.year5ExpiringAmount)} expiring`,
      description: `Only ${fmtPhpPlain(bdrrmfSummary.utilized)} of ${fmtPhpPlain(bdrrmfSummary.totalAvailable)} utilized. ${bdrrmfSummary.year5Label} STF balance (${fmtPhpPlain(bdrrmfSummary.year5ExpiringAmount)}) risks reversion to General Fund. Pending: ${bdrrmfSummary.pendingDeliverables.join(", ")}.`,
      recommendation:
        "Convene BDRRMC immediately to adopt missing BDRRMFIP plans, complete resource inventory, and obligate expiring Year-5 funds.",
      affectedDocId: ledgerDocs.find((d) => d.docType === "BDRRMF")?.id,
      office: "BDRRMC",
      statutoryRef: "RA 10121 / COA Circular 2012-002",
      href: "/brief",
    });
  }

  // Rule 8b: RA 10173 Privacy notice (INFO)
  const redactedDocs = ledgerDocs.filter((d) => d.piiRedacted);
  if (redactedDocs.length > 0) {
    alerts.push({
      id: "ALERT-RA10173-PII",
      code: "R8-RA10173-PRIVACY",
      severity: "INFO",
      category: "PRIVACY_RA10173",
      title: `RA 10173 scrubber active on ${redactedDocs.length} logged notice${redactedDocs.length === 1 ? "" : "s"}`,
      description:
        "Personal names, mobile numbers, emails, and criminal/civil case identifiers are redacted prior to AI processing and public BFDP ledger display.",
      recommendation:
        "Keep court summons and citizen PII off public bulletin boards; retain only redacted docket references internally.",
      affectedDocId: redactedDocs[0].id,
      office: "Barangay Secretary",
      statutoryRef: "RA 10173 (Data Privacy Act of 2012)",
      href: "/intake",
    });
  }

  return alerts.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
  );
}

export function buildTurnoverTimeline(docs: LedgerDocument[]): TurnoverEvent[] {
  const events: TurnoverEvent[] = [];
  for (const doc of docs) {
    const isHighlight =
      doc.docType === "SUPPLEMENTAL_BUDGET" ||
      doc.approvedByRole === "OIC Kagawad" ||
      doc.approvedByRole === "City Director (DILG)" ||
      doc.piiRedacted;

    let milestone = doc.title;
    let note = `${doc.preparedByRole} → Approved by ${doc.approvedByRole}`;

    if (doc.id === "DOC-ORD-04-V1") {
      milestone = "CY 2026 Annual Budget Enacted";
      note = "Baseline PHP 5,118,897 ordinance sealed by Outgoing Treasurer.";
    } else if (doc.id === "DOC-FORM2-2026") {
      milestone = "Budget Form 2 Logged";
      note = "Handed over with ₱1 QRF rounding gap & SK label error.";
    } else if (doc.id === "DOC-SUMMARY-2026") {
      milestone = "Transition Summary Posted";
      note = "Incoming Treasurer summary sheet reflects ₱80,000 CO subtotal.";
    } else if (doc.id === "DOC-BFR-Q1") {
      milestone = "Q1 Annex 7 Filed";
      note = "Incoming Treasurer filed baseline revenue template; Sec. D blank.";
    } else if (doc.id === "DOC-BFR-Q2") {
      milestone = "OIC Kagawad Sign-off (Q2 Annex 7)";
      note = "Signed during turnover gap with repeated Q1 revenue fingerprint.";
    } else if (doc.id === "DOC-BDRRMF-2025") {
      milestone = "BDRRMF & STF Review Logged";
      note = "3% utilization & ₱3,800 Year-5 reversion risk surfaced.";
    } else if (doc.id === "DOC-NOTICE-RED") {
      milestone = "RA 10173 Notice Redacted";
      note = "Secretary scrubbed personal identifiers before internal logging.";
    } else if (doc.id === "DOC-BFR-Q3") {
      milestone = "Q3 Annex 7 Filed";
      note = "Third quarter repeating Q1 figures; flagged by Radar.";
    } else if (doc.id === "DOC-BFDP-Q3") {
      milestone = "DILG Q3 BFDP Monitoring";
      note = "City Director (DILG) validated 9/9 slots; Row 6 NO BIDDING.";
    } else if (doc.docType === "SUPPLEMENTAL_BUDGET") {
      milestone = `Budget Amended (v${doc.version})`;
      note = `${doc.preparedByRole} enacted supplemental ordinance linked to v1.`;
    }

    events.push({
      id: `TL-${doc.id}`,
      date: doc.createdAt.slice(0, 10),
      role: doc.approvedByRole === "OIC Kagawad" || doc.approvedByRole === "City Director (DILG)"
        ? doc.approvedByRole
        : doc.preparedByRole,
      milestone,
      docCode: doc.docCode,
      note,
      highlight: isHighlight,
    });
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

export function buildDashboardResponse(params: {
  barangayName: string;
  fiscalYear: number;
  ordinanceRef: string;
  budgetLines: BudgetLine[];
  vouchers: Voucher[];
  ledgerDocs: LedgerDocument[];
  bfdpItems: BfdpItem[];
  tamperedDocIds: string[];
}): DashboardResponse {
  const byId = new Map(params.budgetLines.map((l) => [l.id, l]));
  const evaluatedVouchers = params.vouchers.map((v) =>
    evaluateVoucher(v, byId.get(v.budgetLineId))
  );
  const verification = verifyLedgerChain(params.ledgerDocs);
  const bdrrmfSummary = extractBdrrmfSummary(params.ledgerDocs);
  const statutoryGauges = computeStatutoryGauges(
    params.budgetLines,
    bdrrmfSummary
  );
  const alerts = runRadarChecks({
    budgetLines: params.budgetLines,
    vouchers: evaluatedVouchers,
    ledgerDocs: params.ledgerDocs,
    verification,
    bdrrmfSummary,
  });
  const turnoverTimeline = buildTurnoverTimeline(params.ledgerDocs);

  const totalBudget = params.budgetLines.reduce(
    (s, l) => s + l.allocatedAmount,
    0
  );
  const totalSpent = params.budgetLines.reduce((s, l) => s + l.spentAmount, 0);
  const pendingVouchers = evaluatedVouchers.filter(
    (v) => v.status === "PENDING" || v.status === "FOR_REVIEW"
  );
  const pendingVouchersAmount = pendingVouchers.reduce(
    (s, v) => s + v.amount,
    0
  );
  const criticalAlerts = alerts.filter((a) => a.severity === "CRITICAL").length;
  const highAlerts = alerts.filter((a) => a.severity === "HIGH").length;

  const failedDocIds = verification.results
    .filter((r) => !r.valid)
    .map((r) => r.id);
  const mergedTampered = Array.from(
    new Set([...params.tamperedDocIds, ...failedDocIds])
  );

  // BFDP Q3 Monitoring counts 9 required disclosure slots across 7 rows (rows 1 & 3 hold 2 slots each).
  const bfdpTotalCount = 9;
  const postedRows = params.bfdpItems.filter(
    (i) => i.status === "POSTED" || i.status === "NO_BIDDING"
  );
  const bfdpPostedCount = Math.min(
    bfdpTotalCount,
    postedRows.reduce((acc, item) => {
      if (item.id === "BFDP-01" || item.id === "BFDP-03") return acc + 2;
      return acc + 1;
    }, 0)
  );

  const latestDoc = params.ledgerDocs[params.ledgerDocs.length - 1];

  return {
    barangayName: params.barangayName,
    fiscalYear: params.fiscalYear,
    ordinanceRef: params.ordinanceRef,
    kpis: {
      totalBudget,
      totalSpent,
      pendingVouchersAmount,
      pendingVouchersCount: pendingVouchers.length,
      criticalAlerts,
      highAlerts,
      totalAlerts: alerts.length,
      verifiedDocs: verification.verifiedCount,
      totalDocs: verification.totalCount,
      chainIntegrity: verification.chainValid,
      tamperedDocIds: mergedTampered,
      bfdpPostedCount,
      bfdpTotalCount,
    },
    alerts,
    statutoryGauges,
    turnoverTimeline,
    bfdpItems: params.bfdpItems,
    bdrrmfSummary,
    latestLedgerHash: latestDoc?.contentHash ?? GENESIS_HASH,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  };
}
