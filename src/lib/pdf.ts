import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import type { ExecutiveBrief, RadarAlert } from "./types";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 40;
const CONTENT_WIDTH = A4_WIDTH - MARGIN * 2;

function toWinAnsiSafe(text: string): string {
  return String(text ?? "")
    .replace(/₱/g, "PHP ")
    .replace(/[—–]/g, "-")
    .replace(/[•·]/g, "*")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/→/g, "->")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = toWinAnsiSafe(text);
  const words = safe.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function generateExecutiveBriefPdf(
  brief: ExecutiveBrief,
  topAlerts: RadarAlert[]
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0.06, 0.14, 0.28);
  const teal = rgb(0.07, 0.45, 0.48);
  const slate = rgb(0.28, 0.34, 0.42);
  const border = rgb(0.84, 0.87, 0.91);
  const lightBg = rgb(0.96, 0.97, 0.99);
  const red = rgb(0.74, 0.14, 0.14);
  const amber = rgb(0.72, 0.42, 0.05);
  const green = rgb(0.07, 0.48, 0.26);
  const white = rgb(1, 1, 1);

  // Header bar
  page.drawRectangle({
    x: 0,
    y: A4_HEIGHT - 84,
    width: A4_WIDTH,
    height: 84,
    color: navy,
  });

  page.drawText("BARANGAYFORESIGHT", {
    x: MARGIN,
    y: A4_HEIGHT - 30,
    size: 10,
    font: fontBold,
    color: rgb(0.55, 0.84, 0.87),
  });
  page.drawText("Executive Session Brief", {
    x: MARGIN,
    y: A4_HEIGHT - 54,
    size: 20,
    font: fontBold,
    color: white,
  });
  page.drawText(
    toWinAnsiSafe(
      `${brief.barangayName}  |  CY ${brief.fiscalYear}  |  Mode: ${brief.aiMode}`
    ),
    {
      x: MARGIN,
      y: A4_HEIGHT - 72,
      size: 9,
      font,
      color: rgb(0.86, 0.9, 0.95),
    }
  );

  const dateLabel = toWinAnsiSafe(
    `Generated: ${brief.generatedAt.replace("T", " ").slice(0, 19)} UTC`
  );
  const dateWidth = font.widthOfTextAtSize(dateLabel, 8.5);
  page.drawText(dateLabel, {
    x: A4_WIDTH - MARGIN - dateWidth,
    y: A4_HEIGHT - 30,
    size: 8.5,
    font,
    color: rgb(0.86, 0.9, 0.95),
  });

  let y = A4_HEIGHT - 104;

  // 4 KPI Boxes
  const kpiGap = 10;
  const kpiWidth = (CONTENT_WIDTH - kpiGap * 3) / 4;
  const kpiHeight = 52;
  const kpis = [
    {
      label: "TOTAL BUDGET",
      value: `PHP ${brief.kpiSummary.totalBudget.toLocaleString("en-PH", {
        minimumFractionDigits: 2,
      })}`,
      color: navy,
    },
    {
      label: "CRITICAL ALERTS",
      value: String(brief.kpiSummary.criticalAlerts),
      color: brief.kpiSummary.criticalAlerts > 0 ? red : green,
    },
    {
      label: "LEDGER VERIFIED",
      value: `${brief.kpiSummary.verifiedDocs} / ${brief.kpiSummary.totalDocs}`,
      color:
        brief.kpiSummary.verifiedDocs === brief.kpiSummary.totalDocs
          ? green
          : red,
    },
    {
      label: "AI SYNTHESIS",
      value: brief.aiMode === "GEMINI_FLASH" ? "GEMINI 2.5" : "OFFLINE",
      color: teal,
    },
  ];

  kpis.forEach((k, idx) => {
    const x = MARGIN + idx * (kpiWidth + kpiGap);
    page.drawRectangle({
      x,
      y: y - kpiHeight,
      width: kpiWidth,
      height: kpiHeight,
      color: lightBg,
      borderColor: border,
      borderWidth: 1,
    });
    page.drawText(toWinAnsiSafe(k.label), {
      x: x + 8,
      y: y - 16,
      size: 7,
      font: fontBold,
      color: slate,
    });
    page.drawText(toWinAnsiSafe(k.value), {
      x: x + 8,
      y: y - 36,
      size: idx === 0 ? 9.8 : 13,
      font: fontBold,
      color: k.color,
    });
  });

  y -= kpiHeight + 18;

  const drawSectionHeader = (title: string, accent = teal) => {
    page.drawRectangle({
      x: MARGIN,
      y: y - 14,
      width: 4,
      height: 14,
      color: accent,
    });
    page.drawText(toWinAnsiSafe(title), {
      x: MARGIN + 10,
      y: y - 11,
      size: 11,
      font: fontBold,
      color: navy,
    });
    y -= 22;
  };

  const drawBulletList = (items: string[], maxLines = 6) => {
    let linesUsed = 0;
    for (const item of items) {
      if (y < 140 || linesUsed >= maxLines + 4) break;
      const wrapped = wrapText(`- ${item}`, font, 8.8, CONTENT_WIDTH - 8);
      for (const line of wrapped) {
        if (y < 120) break;
        page.drawText(line, {
          x: MARGIN + 6,
          y,
          size: 8.8,
          font,
          color: rgb(0.14, 0.18, 0.24),
        });
        y -= 12.2;
        linesUsed += 1;
      }
      y -= 2;
    }
    y -= 6;
  };

  // Section 1: What is happening?
  drawSectionHeader("1. What is happening?", navy);
  drawBulletList(brief.whatIsHappening.slice(0, 3));

  // Section 2: What might happen next?
  drawSectionHeader("2. What might happen next?", amber);
  drawBulletList(brief.whatMightHappenNext.slice(0, 3));

  // Section 3: What should we do now?
  drawSectionHeader("3. What should we do now?", teal);
  for (const act of brief.whatShouldWeDoNow.slice(0, 5)) {
    if (y < 220) break;
    const badgeColor =
      act.priority === "URGENT"
        ? red
        : act.priority === "SOON"
          ? amber
          : slate;
    page.drawText(toWinAnsiSafe(`[${act.priority}] ${act.office}:`), {
      x: MARGIN + 6,
      y,
      size: 8.5,
      font: fontBold,
      color: badgeColor,
    });
    const officeWidth = fontBold.widthOfTextAtSize(
      toWinAnsiSafe(`[${act.priority}] ${act.office}: `),
      8.5
    );
    const firstWidth = Math.max(120, CONTENT_WIDTH - officeWidth - 10);
    const wrapped = wrapText(act.action, font, 8.5, firstWidth);
    page.drawText(wrapped[0], {
      x: MARGIN + 6 + officeWidth,
      y,
      size: 8.5,
      font,
      color: rgb(0.14, 0.18, 0.24),
    });
    y -= 11.5;
    for (let i = 1; i < wrapped.length && i < 2; i++) {
      page.drawText(wrapped[i], {
        x: MARGIN + 14,
        y,
        size: 8.5,
        font,
        color: rgb(0.14, 0.18, 0.24),
      });
      y -= 11.5;
    }
    y -= 2;
  }

  y -= 8;

  // Top Active Alerts Table
  drawSectionHeader("4. Top Active Radar Alerts", red);
  // Table header
  page.drawRectangle({
    x: MARGIN,
    y: y - 16,
    width: CONTENT_WIDTH,
    height: 16,
    color: navy,
  });
  page.drawText("SEV", {
    x: MARGIN + 6,
    y: y - 11.5,
    size: 7.5,
    font: fontBold,
    color: white,
  });
  page.drawText("ALERT TITLE", {
    x: MARGIN + 58,
    y: y - 11.5,
    size: 7.5,
    font: fontBold,
    color: white,
  });
  page.drawText("OFFICE", {
    x: MARGIN + 355,
    y: y - 11.5,
    size: 7.5,
    font: fontBold,
    color: white,
  });
  page.drawText("REF", {
    x: MARGIN + 445,
    y: y - 11.5,
    size: 7.5,
    font: fontBold,
    color: white,
  });
  y -= 16;

  topAlerts.slice(0, 6).forEach((alert, idx) => {
    if (y < 72) return;
    const rowH = 18;
    if (idx % 2 === 1) {
      page.drawRectangle({
        x: MARGIN,
        y: y - rowH,
        width: CONTENT_WIDTH,
        height: rowH,
        color: lightBg,
      });
    }
    const sevColor =
      alert.severity === "CRITICAL"
        ? red
        : alert.severity === "HIGH"
          ? amber
          : alert.severity === "MEDIUM"
            ? teal
            : slate;
    page.drawText(toWinAnsiSafe(alert.severity), {
      x: MARGIN + 6,
      y: y - 12,
      size: 7.3,
      font: fontBold,
      color: sevColor,
    });
    const titleSafe = toWinAnsiSafe(alert.title);
    const shortTitle =
      titleSafe.length > 56 ? `${titleSafe.slice(0, 53)}...` : titleSafe;
    page.drawText(shortTitle, {
      x: MARGIN + 58,
      y: y - 12,
      size: 7.8,
      font,
      color: rgb(0.14, 0.18, 0.24),
    });
    page.drawText(toWinAnsiSafe(alert.office.slice(0, 18)), {
      x: MARGIN + 355,
      y: y - 12,
      size: 7.4,
      font,
      color: slate,
    });
    page.drawText(toWinAnsiSafe(alert.code.slice(0, 14)), {
      x: MARGIN + 445,
      y: y - 12,
      size: 7.2,
      font,
      color: slate,
    });
    page.drawLine({
      start: { x: MARGIN, y: y - rowH },
      end: { x: A4_WIDTH - MARGIN, y: y - rowH },
      thickness: 0.5,
      color: border,
    });
    y -= rowH;
  });

  // Footer with SHA-256 Ledger Snapshot
  page.drawLine({
    start: { x: MARGIN, y: 54 },
    end: { x: A4_WIDTH - MARGIN, y: 54 },
    thickness: 1,
    color: border,
  });
  page.drawText(
    toWinAnsiSafe(`SHA-256 Ledger Snapshot: ${brief.ledgerHashSnapshot}`),
    {
      x: MARGIN,
      y: 40,
      size: 7.2,
      font: fontBold,
      color: navy,
    }
  );
  page.drawText(
    "Anonymized sample dataset - RA 10173 Data Privacy safeguards enforced. Generated by BarangayForesight.",
    {
      x: MARGIN,
      y: 28,
      size: 7.2,
      font,
      color: slate,
    }
  );

  return pdfDoc.save();
}
