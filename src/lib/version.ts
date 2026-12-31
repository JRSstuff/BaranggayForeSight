export const APP_VERSION = "v0.5.0-beta";
export const APP_STAGE = "Beta Prototype";
export const APP_CODENAME = "CDO Civic Radar";
export const APP_RELEASE_DATE = "2026-12-31";

export interface ReleaseEntry {
  version: string;
  stage: "Beta" | "Alpha";
  date: string;
  title: string;
  highlights: string[];
}

export interface RoadmapEntry {
  version: string;
  target: string;
  title: string;
  summary: string;
}

export const RELEASE_HISTORY: ReleaseEntry[] = [
  {
    version: "v0.5.0-beta",
    stage: "Beta",
    date: "2026-12-31",
    title: "Kubai animated line icons, layout fixes, and plain-language copy",
    highlights: [
      "Added kubai-icons-react line icons that animate on hover across the navigation rail, top bar, and page actions.",
      "Fixed the Firebase action bar wrapping on /assistant so Probe status, Clear AI cache, and Sync ledger to Firestore sit on one aligned row.",
      "Fixed the Active budget lines table overflow on /vouchers so the Amend button fits inside a 1280px screen.",
      "Changed the RA 10173 privacy guard on /intake to sit side by side and stopped redacted tokens from overwriting reference codes.",
      "Cleaned toolbar alignment on /brief, removed hero pill clutter on /, and rewrote UI and README text using the Unslop rules.",
    ],
  },
  {
    version: "v0.4.0-beta",
    stage: "Beta",
    date: "2026-12-31",
    title: "Material Design 3 Civic Teal, High-Contrast Mode & Deslop Pass",
    highlights: [
      "Redesigned the entire interface using Material Design 3 tokens (--md-sys-color-*) generated from a calm Philippine Civic Teal seed (#0D5C54) on warm stone tonal surfaces (#F6F7F4).",
      "Replaced dark SaaS sidebar with a tonal MD3 Expanded Navigation Rail, pill-shaped secondary-container active indicators, 48px touch targets, and an Extended FAB ('Scan document').",
      "Added a persistent High-Contrast Mode toggle in the top app bar ([data-contrast='high']) for older barangay officials and bright conference projectors.",
      "Switched display/body typography to Roboto + JetBrains Mono with tabular numerals, sentence-case labels, and calm 180ms motion respecting prefers-reduced-motion.",
      "Completed a Cursor Deslop cleanup pass removing redundant micro-eyebrows, ping animations, badge clutter, and hardcoded legacy hex values while keeping 100% of backend/AI/Firebase behavior intact.",
    ],
  },
  {
    version: "v0.3.0-beta",
    stage: "Beta",
    date: "2026-12-31",
    title: "Hybrid Firebase — Hash-Keyed AI Cache, Storage Evidence Vault & Analytics",
    highlights: [
      "Added official Firebase SDK wired to Firestore sync mirror, Storage scan vault, and non-PII Analytics with zero-failure local fallback.",
      "Added cryptographic SHA-256 hash-keyed AI Cache (ai_cache in SQLite + Firestore mirror) — repeat Brief/Copilot/Draft queries return in milliseconds with 0 Gemini tokens and auto-invalidate on any budget amendment.",
      "Added RA 10173-gated Evidence Scan Vault: clean scans upload to Firebase Storage (or local vault) with binary SHA-256 proof; scans containing detected citizen PII are blocked from cloud upload.",
      "Shipped ready-to-paste firebase/firestore.rules and firebase/storage.rules plus live Cloud Sync status & cache telemetry inside /assistant.",
    ],
  },
  {
    version: "v0.2.0-beta",
    stage: "Beta",
    date: "2026-12-31",
    title: "Google AI Studio & Google Workspace Harness + Dev Stability Fix",
    highlights: [
      "Upgraded Gemini cascade to live gemini-3.5-flash-lite → gemini-3.5-flash → gemini-3.1-flash-lite with 15s automatic failover.",
      "Added AI Copilot (/assistant) using live Gemini Function Calling across 5 read-only SQLite tools.",
      "Added gemini-embedding-001 semantic search (3072-dim vectors) with offline BM25-lite lexical fallback.",
      "Added multilingual 1-Page Executive Session Briefs (English, Bisaya/CDO, Tagalog) + Copy for Google Docs.",
      "Added Google Workspace Sync Hub: formula-ready Sheets CSV/TSV, Google Docs HTML Drafter (5 templates), Calendar deadlines + .ics, and SHA-256 Drive manifest.",
      "Added top-bar Official Role Switcher (Punong Barangay, Treasurer, Secretary, BAC Chair) and Google Sheets TSV intake preset.",
      "Fixed Next.js 15 dev RSC provider boundary (ClientProviders) and added predev auto-cleanup for stale .next/BUILD_ID artifacts.",
    ],
  },
  {
    version: "v0.1.0-alpha",
    stage: "Alpha",
    date: "2026-12-30",
    title: "Core 4-Pillar BarangayForesight MVP",
    highlights: [
      "Built offline-first Node 24 node:sqlite database seeded with anonymized CY 2026 PHP 5,118,897.00 structure modeled on 31 real CDO barangay documents.",
      "Implemented append-only SHA-256 hash-chained document ledger with one-click Verify Hash and Simulate Unlogged Tamper / Restore.",
      "Built 8-rule deterministic cross-checker (overdraft, stale-budget hash/version, summary misprint, QRF rounding, blank Annex 7, PGCA drift, 20% DF disclosure drift, BDRRMF reversion).",
      "Added RA 10173 client/server PII scrubber redacting citizen names, phone numbers, emails, and court case IDs before hashing or AI calls.",
      "Built single-page A4 Executive Session Brief PDF generator using pdf-lib with full WinAnsi sanitization.",
    ],
  },
];

export const UPCOMING_ROADMAP: RoadmapEntry[] = [
  {
    version: "v0.5.0-beta",
    target: "Months 1–2",
    title: "Single-Barangay Shadow Pilot",
    summary:
      "Validate real CSV/Excel exports in 1 Cagayan de Oro barangay alongside paper signing with zero operational stoppage, plus Google Apps Script auto-sync.",
  },
  {
    version: "v0.6.0-beta",
    target: "Months 3–6",
    title: "USTP CDObites TBI & Multi-Office Sync",
    summary:
      "Add OAuth Google Drive archival, optional Gmail/Chat Friday advisory digests, and encrypted local-to-cloud PostgreSQL sync.",
  },
  {
    version: "v1.0.0",
    target: "Months 7–12",
    title: "City-Wide 80-Barangay LNB Rollout",
    summary:
      "Coordinate with Liga ng mga Barangay (CDO), City Budget Office, and DILG Region X for clustered deployment and Looker Studio roll-ups.",
  },
];
