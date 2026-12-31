import { createHash } from "node:crypto";
import { getBudgetLines, getLedgerDocuments, getVouchers } from "./db";
import { evaluateVoucher, verifyLedgerChain } from "./rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "./seed";
import type {
  CalendarDeadline,
  DashboardResponse,
  LedgerDocument,
} from "./types";

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeIcsText(value: string): string {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function toCompactDate(isoDate: string): string {
  return isoDate.replace(/-/g, "").slice(0, 8);
}

function addDaysCompact(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10).replace(/-/g, "");
}

export type SheetsExportType = "budget" | "vouchers" | "reconciliation";

export function buildSheetsCsv(type: SheetsExportType): {
  filename: string;
  csv: string;
} {
  const lines = getBudgetLines();
  const byId = new Map(lines.map((l) => [l.id, l]));
  const vouchers = getVouchers().map((v) =>
    evaluateVoucher(v, byId.get(v.budgetLineId))
  );
  const bom = "\uFEFF";

  if (type === "budget") {
    const header = [
      "Budget Line ID",
      "PGCA Code",
      "Category",
      "Account Name",
      "Original Allocation (PHP)",
      "Active Allocation (PHP)",
      "Spent Amount (PHP)",
      "Remaining Balance (Formula)",
      "Utilization % (Formula)",
      "Version",
      "Ordinance Ref",
      "SHA-256 Prefix",
    ];
    const rows: string[] = [header.map(escapeCsvCell).join(",")];
    lines.forEach((line, idx) => {
      const r = idx + 2;
      rows.push(
        [
          escapeCsvCell(line.id),
          escapeCsvCell(line.code),
          escapeCsvCell(line.category),
          escapeCsvCell(line.name),
          line.originalAmount.toFixed(2),
          line.allocatedAmount.toFixed(2),
          line.spentAmount.toFixed(2),
          `=F${r}-G${r}`,
          `=IF(F${r}>0,ROUND((G${r}/F${r})*100,2),0)`,
          escapeCsvCell(`v${line.version}`),
          escapeCsvCell(line.ordinanceRef),
          escapeCsvCell(line.activeHash.slice(0, 12)),
        ].join(",")
      );
    });
    const last = lines.length + 1;
    rows.push(
      [
        "TOTAL",
        "",
        "",
        escapeCsvCell(`${BARANGAY_NAME} CY ${FISCAL_YEAR}`),
        `=SUM(E2:E${last})`,
        `=SUM(F2:F${last})`,
        `=SUM(G2:G${last})`,
        `=SUM(H2:H${last})`,
        `=IF(F${last + 1}>0,ROUND((G${last + 1}/F${last + 1})*100,2),0)`,
        "",
        escapeCsvCell(BASE_ORDINANCE_REF),
        "",
      ].join(",")
    );
    return {
      filename: "barangayforesight-cy2026-budget.csv",
      csv: bom + rows.join("\r\n"),
    };
  }

  if (type === "vouchers") {
    const header = [
      "DV Ref No",
      "Title",
      "Payee (Anonymized)",
      "Budget Line ID",
      "Active Allocation (PHP)",
      "Spent To Date (PHP)",
      "Requested Amount (PHP)",
      "Remaining After (Formula)",
      "Check Result (Formula)",
      "Cited Version",
      "Active Version",
      "Status",
      "Submitted By",
    ];
    const rows: string[] = [header.map(escapeCsvCell).join(",")];
    vouchers.forEach((v, idx) => {
      const r = idx + 2;
      const line = byId.get(v.budgetLineId);
      rows.push(
        [
          escapeCsvCell(v.refNo),
          escapeCsvCell(v.title),
          escapeCsvCell(v.payeeLabel),
          escapeCsvCell(v.budgetLineId),
          (line?.allocatedAmount ?? 0).toFixed(2),
          (line?.spentAmount ?? 0).toFixed(2),
          v.amount.toFixed(2),
          `=E${r}-F${r}-G${r}`,
          `=IF(AND(J${r}<>K${r},H${r}<0),"STALE_AND_OVERDRAFT",IF(H${r}<0,"OVERDRAFT",IF(J${r}<>K${r},"STALE","PASS")))`,
          v.citedBudgetVersion,
          line?.version ?? 0,
          escapeCsvCell(v.status),
          escapeCsvCell(v.submittedByRole),
        ].join(",")
      );
    });
    const last = vouchers.length + 1;
    rows.push(
      [
        "TOTAL PENDING",
        "",
        "",
        "",
        "",
        "",
        `=SUM(G2:G${last})`,
        "",
        `=COUNTIF(I2:I${last},"<>PASS")&" FLAGGED"`,
        "",
        "",
        "",
        "",
      ].join(",")
    );
    return {
      filename: "barangayforesight-vouchers-check.csv",
      csv: bom + rows.join("\r\n"),
    };
  }

  // Reconciliation sheet comparing Ordinance vs Reported Summary & Fund Utilization
  const header = [
    "Reconciliation Item",
    "Category",
    "Ordinance / Expected (PHP)",
    "Reported / Actual (PHP)",
    "Variance (Formula)",
    "Status (Formula)",
    "Statutory Reference / Note",
  ];
  const docs = getLedgerDocuments();
  const totalOrdinance = lines.reduce((s, l) => s + l.allocatedAmount, 0);
  const psTotal = lines
    .filter((l) => l.category === "PS")
    .reduce((s, l) => s + l.allocatedAmount, 0);
  const devTotal = lines
    .filter((l) => l.category === "SPA_DEV")
    .reduce((s, l) => s + l.allocatedAmount, 0);
  const drrmTotal = lines
    .filter((l) => l.category === "SPA_CALAMITY")
    .reduce((s, l) => s + l.allocatedAmount, 0);
  const skTotal = lines
    .filter((l) => l.category === "SPA_SK")
    .reduce((s, l) => s + l.allocatedAmount, 0);
  const coLine = byId.get("BL-CO-01");
  const verification = verifyLedgerChain(docs);

  const reconRows: [string, string, number, number, string][] = [
    [
      "CY 2026 Total Appropriation vs Printed Summary",
      "Arithmetic Check",
      totalOrdinance,
      80_000,
      "DOC-SUMMARY-2026 dropped non-CO lines",
    ],
    [
      "Form 2 QRF (30%) + DRR (70%) vs Ordinance 5% Calamity",
      "Rounding Check",
      drrmTotal,
      255_944,
      "PHP 1 QRF rounding variance (76,783 vs 76,784)",
    ],
    [
      "Personal Services (45% Benchmark Cap)",
      "RA 7160 Sec. 325(a)",
      Number((totalOrdinance * 0.45).toFixed(2)),
      psTotal,
      "PASS if Actual <= Cap",
    ],
    [
      "20% Development Fund (NTA Base PHP 2,541,506)",
      "RA 7160 Sec. 287",
      508_301,
      devTotal,
      "Verify Project C disclosure title",
    ],
    [
      "10% Sangguniang Kabataan (SK) Fund",
      "RA 10742",
      Number((totalOrdinance * 0.1).toFixed(2)),
      skTotal,
      "Fix Form 2 label typo (Sangguniang Barangay)",
    ],
    [
      "Capital Outlay — Laptop (BL-CO-01) vs DV-2026-014",
      "Voucher Guard",
      coLine?.allocatedAmount ?? 80_000,
      vouchers.find((v) => v.id === "DV-2026-014")?.amount ?? 80_000,
      `BL-CO-01 active v${coLine?.version ?? 1}`,
    ],
    [
      "BDRRMF Special Trust Fund Utilization",
      "RA 10121",
      812_789,
      4_800,
      "3% utilized; PHP 3,800 Year-5 (2020) reversion risk",
    ],
    [
      "Annex 7 PGCA Reclassification — Stall Rental",
      "COA Cir. 2015-008 (PGCA)",
      790_369,
      0,
      "Remap from 403-02-010 (Grants) & fix duplicate 401-01-010 lines",
    ],
    [
      "Ledger SHA-256 Chain Verification Count",
      "Integrity Check",
      verification.totalCount,
      verification.verifiedCount,
      verification.chainValid ? "VERIFIED" : "TAMPER DETECTED",
    ],
  ];

  const rows: string[] = [header.map(escapeCsvCell).join(",")];
  reconRows.forEach((item, idx) => {
    const r = idx + 2;
    rows.push(
      [
        escapeCsvCell(item[0]),
        escapeCsvCell(item[1]),
        item[2].toFixed(2),
        item[3].toFixed(2),
        `=D${r}-C${r}`,
        `=IF(ABS(E${r})<=1,"MATCH","REVIEW")`,
        escapeCsvCell(item[4]),
      ].join(",")
    );
  });

  return {
    filename: "barangayforesight-reconciliation-matrix.csv",
    csv: bom + rows.join("\r\n"),
  };
}

function buildGoogleCalendarUrl(params: {
  title: string;
  dueDate: string;
  details: string;
  office: string;
}): string {
  const start = toCompactDate(params.dueDate);
  const end = addDaysCompact(params.dueDate, 1);
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", params.title);
  url.searchParams.set("dates", `${start}/${end}`);
  url.searchParams.set(
    "details",
    `${params.details}\n\nOffice: ${params.office}\nGenerated by BarangayForesight (${BARANGAY_NAME})`
  );
  url.searchParams.set("location", BARANGAY_NAME);
  return url.toString();
}

export function getStatutoryCalendarDeadlines(
  dashboard: DashboardResponse
): CalendarDeadline[] {
  const bdrrmf = dashboard.bdrrmfSummary;
  const rawDeadlines: Omit<CalendarDeadline, "googleCalendarUrl">[] = [
    {
      id: "CAL-BFDP-Q4",
      title: "BFDP Q4 Full Disclosure Board Posting",
      dueDate: "2026-10-30",
      statutoryRef: "DILG MC 2019-149",
      office: "Barangay Secretary",
      priority: "URGENT",
      details:
        "Post corrected 20% Development Fund matrix (fix Project C title) and screen all court/legal notices for RA 10173 PII before bulletin-board posting.",
    },
    {
      id: "CAL-SUPP-SESSION",
      title: "Sangguniang Barangay Supplemental Budget Session",
      dueDate: "2026-11-06",
      statutoryRef: "RA 7160 Sec. 321",
      office: "Punong Barangay",
      priority: "URGENT",
      details: `Convene council to resolve ${dashboard.kpis.criticalAlerts} critical alert(s), review DV-2026-018 overdraft (PHP 8,500), and formally ratify any BL-CO-01 realignments.`,
    },
    {
      id: "CAL-BDRRMF-REVERSION",
      title: `${bdrrmf.year5Label} BDRRMF STF Reversion Action`,
      dueDate: "2026-11-15",
      statutoryRef: "RA 10121 / COA Cir. 2012-002",
      office: "BDRRMC",
      priority: "URGENT",
      details: `Obligate expiring PHP ${bdrrmf.year5ExpiringAmount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} balance before statutory reversion to the General Fund. Current utilization: ${bdrrmf.utilizationPct}%.`,
    },
    {
      id: "CAL-CDRRMD-BDRRMFIP",
      title: "CDRRMD BDRRMFIP & Resource Inventory Submission",
      dueDate: "2026-11-20",
      statutoryRef: "RA 10121 / DILG",
      office: "BDRRMC",
      priority: "SOON",
      details: `Submit pending deliverables: ${bdrrmf.pendingDeliverables.join(", ")}.`,
    },
    {
      id: "CAL-ANNEX7-Q4",
      title: "Annex 7 Q4 Filing — City Accounting Office",
      dueDate: "2026-12-10",
      statutoryRef: "COA Handbook / PGCA 2015-008",
      office: "Barangay Treasurer",
      priority: "SOON",
      details:
        "Submit updated Annex 7 with Section D (Expenditures) fully populated, PGCA code 401-01-010 duplicates corrected, and Stall Rental reclassified out of Grants & Donations.",
    },
  ];

  return rawDeadlines.map((item) => ({
    ...item,
    googleCalendarUrl: buildGoogleCalendarUrl(item),
  }));
}

export function buildCalendarIcs(deadlines: CalendarDeadline[]): string {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BarangayForesight//CDO Civic Radar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`${BARANGAY_NAME} Compliance Deadlines`)}`,
  ];

  for (const d of deadlines) {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${d.id}@barangayforesight.local`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART;VALUE=DATE:${toCompactDate(d.dueDate)}`);
    lines.push(`DTEND;VALUE=DATE:${addDaysCompact(d.dueDate, 1)}`);
    lines.push(`SUMMARY:${escapeIcsText(`[${d.priority}] ${d.title}`)}`);
    lines.push(
      `DESCRIPTION:${escapeIcsText(`${d.details} (${d.statutoryRef} | Office: ${d.office})`)}`
    );
    lines.push(`LOCATION:${escapeIcsText(BARANGAY_NAME)}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function buildDriveArchiveManifest(
  dashboard: DashboardResponse,
  docs: LedgerDocument[]
): Record<string, unknown> {
  const verification = verifyLedgerChain(docs);
  const manifestBody = {
    schema: "barangayforesight.drive-manifest.v1",
    barangayName: dashboard.barangayName,
    fiscalYear: dashboard.fiscalYear,
    ordinanceRef: dashboard.ordinanceRef,
    exportedAt: new Date().toISOString(),
    privacyCompliance: "RA 10173 — Anonymized & PII-Redacted Backup",
    chainIntegrity: {
      chainValid: verification.chainValid,
      verifiedCount: verification.verifiedCount,
      totalCount: verification.totalCount,
      latestLedgerHash: dashboard.latestLedgerHash,
    },
    kpis: dashboard.kpis,
    statutoryGauges: dashboard.statutoryGauges,
    documents: docs.map((d) => ({
      id: d.id,
      docCode: d.docCode,
      title: d.title,
      docType: d.docType,
      office: d.office,
      period: d.period,
      version: d.version,
      parentId: d.parentId,
      previousHash: d.previousHash,
      contentHash: d.contentHash,
      piiRedacted: d.piiRedacted,
      createdAt: d.createdAt,
    })),
  };

  const manifestSha256 = createHash("sha256")
    .update(JSON.stringify(manifestBody), "utf8")
    .digest("hex");

  return {
    ...manifestBody,
    manifestSha256,
  };
}
