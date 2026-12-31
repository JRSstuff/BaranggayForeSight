# Changelog — BarangayForesight

All notable changes to this **Beta Prototype** are documented here. BarangayForesight uses semantic pre-release versioning (`v0.x.y-alpha` / `v0.x.y-beta`) while preparing for pilot testing with Cagayan de Oro barangays.

## [v0.4.0-beta] — 2026-12-31 *(Current Testing Prototype)*
**Focus:** Material Design 3 (Civic Teal), High-Contrast Mode, Taste / Operational AI Typography & Deslop Cleanup

### Changed
- **Material Design 3 Design System (`src/app/globals.css`)**: Implemented full MD3 `--md-sys-color-*`, `--md-sys-shape-corner-*`, and `--md-sys-motion-*` custom properties seeded from **Philippine Civic Teal (`#0D5C54`)** on warm stone tonal surfaces (`#F6F7F4` canvas, `#E9ECE6` navigation rail, `#FFFFFF` container-lowest).
- **MD3 Expanded Navigation Rail & Top App Bar (`src/components/AppShell.tsx`)**: Replaced dark SaaS sidebar with a tonal navigation rail, pill active indicator (`secondary-container`), 48px touch targets, **Extended FAB (`Scan document`)**, connected Online/Offline button group, and clickable `v0.4.0-beta` pill.
- **High-Contrast Mode (`[data-contrast="high"]`)**: Added a persistent top-bar **Contrast** toggle boosting WCAG contrast for older barangay officials and bright conference projectors.
- **Typography & Craft (`Roboto` + `JetBrains Mono`)**: Applied MD3 type hierarchy, tabular numerals, sentence-case table/section labels, inverse snackbars, `28px` MD3 dialogs, visible `:focus-visible` rings, and `@media (prefers-reduced-motion: reduce)`.
- **Deslop Pass**: Removed redundant micro-eyebrows, `animate-ping` dot, shadow clutter, and hardcoded legacy `#0F2942`/`#F8FAFC` hex values across all 6 pages and shared components (`0` `any` casts, `0` `console.log`). Zero backend/API/AI behavior regressions (`24/24` tests passing).

## [v0.3.0-beta] — 2026-12-31
**Focus:** Hybrid Firebase Integration — Hash-Keyed AI Cache, RA 10173-Gated Evidence Scan Vault, Firestore Mirror & Analytics

### Added
- **Official Firebase SDK (`firebase`) with Zero-Failure Hybrid Fallback**:
  - **Cryptographic Hash-Keyed AI Cache** (`src/lib/ai-cache.ts` + `ai_cache` SQLite table + Cloud Firestore mirror): Repeat Brief, Copilot, and Official Draft queries return in milliseconds with **0 Gemini tokens burned** (`Cache HIT · Xms · 0 tokens`). Any budget amendment changes `latestLedgerHash` and **auto-invalidates stale cached AI answers**.
  - **RA 10173-Gated Evidence Scan Vault** (`src/lib/firebase-server.ts` + `evidence_files` table + `/api/evidence/[id]`): Clean administrative scans hash to binary SHA-256 and archive to **Firebase Storage** (or local Evidence Vault when offline/uninitialized) with preview inside `/ledger`. Scans flagged with citizen PII (`wasRedacted === true`) are **blocked from cloud upload (`BLOCKED_RA10173`)**.
  - **Multi-Office Firestore Sync Mirror** (`POST /api/firebase/sync`, `GET /api/firebase/status`, `DELETE /api/firebase/cache`): Pushes anonymized budget lines, vouchers, ledger docs, and cache telemetry to `barangays/poblacion-uno/snapshots/latest`.
  - **Non-PII Firebase Analytics** (`src/lib/firebase-client.ts`): Browser-only `isSupported()`-guarded workflow events (`role_switched`, `demo_reset`, `firebase_sync_attempted`).
  - **Ready-to-Paste Security Rules**: Added `firebase/firestore.rules` and `firebase/storage.rules` for 30-second Firebase Console setup.
- **UI Additions**: Added live `CacheBadge` on `/brief` and `/assistant` (Tabs 1 & 2), Firebase Cloud Mirror & AI Cache Telemetry card on `/assistant` Tab 3, Evidence Vault status banners on `/intake`, and `Scan Attached` preview inside `/ledger` Verification Proof modal.
- **Test Coverage**: Added `tests/firebase-cache.test.ts` (bringing total automated Vitest coverage to **24/24 passing tests**).

## [v0.2.0-beta] — 2026-12-31
**Focus:** Google AI Studio Harness, Google Workspace Sync, Official Role Perspectives & Dev Stability

### Added
- **Live Gemini AI Cascade** (`src/lib/gemini.ts`): Upgraded from `gemini-2.5-flash` (which returns `404` for new AI Studio accounts) to an automatic failover cascade: `gemini-3.5-flash-lite` → `gemini-3.5-flash` → `gemini-3.1-flash-lite` with 15-second timeout and 100% deterministic offline fallback.
- **AI Copilot (`/assistant` — Tab 1)**: Real Gemini Function Calling (`functionDeclarations`) wired to 5 read-only SQLite tools (`get_budget_summary`, `get_voucher_checks`, `get_active_alerts`, `verify_ledger_integrity`, `get_bdrrmf_and_bfdp_status`), showing executed tool badges, citations, and clean inline markdown formatting.
- **Semantic Ledger Search (`gemini-embedding-001`)**: 3072-dimensional vector embeddings across documents, budget lines, vouchers, and radar alerts (cached by `latestLedgerHash`), with offline BM25-lite lexical fallback.
- **Google Docs Official Drafter (`/assistant` — Tab 2)**: 5 Philippine barangay document templates (`Supplemental Ordinance`, `Annex 7 Correction Memo`, `BDRRMFIP Transmittal`, `20% Dev Fund Correction`, `COA Pre-Audit Note`) with `Copy for Google Docs` (rich HTML + plain text), `Open docs.new`, and `.doc` download.
- **Google Workspace Sync Hub (`/assistant` — Tab 3)**: Formula-ready Google Sheets CSV exports (`Budget`, `Vouchers`, `Reconciliation`) + `Copy TSV for Sheets`, Google Calendar statutory compliance deadlines (`+ Add to Google Calendar` + RFC 5545 `.ics` bundle), and SHA-256 Drive Archive Manifest (`.json`).
- **Multilingual 1-Page Executive Session Briefs (`/brief`)**: Toggle live between **English**, **Bisaya (CDO)**, and **Tagalog**, with `Copy for Google Docs`, `Print`, and `1-Page PDF` export.
- **Official Role Switcher**: Top-bar selector (`Punong Barangay`, `Barangay Treasurer`, `Barangay Secretary`, `BAC Chair`) adapting perspective strip, starter prompts, briefs, and Workspace actions.
- **Prototype Versioning UI**: Clickable `v0.2.0-beta` badge in the sidebar opening the Release Notes & Roadmap modal.
- **Google Sheets TSV Intake Preset**: Added `Paste from Google Sheets (TSV)` sample on `/intake`.
- **Test Suite Expansion**: Added `tests/ai-workspace.test.ts` (bringing total automated Vitest coverage to **20/20 passing tests**).

### Fixed
- **Next.js 15 Dev Runtime Error (`Cannot read properties of undefined (reading 'call')`)**: Wrapped `<OfflineProvider>` and `<AppShell>` inside a single `"use client"` boundary (`src/components/ClientProviders.tsx`) and added a `predev` script in `package.json` that automatically clears stale production `.next/BUILD_ID` artifacts before starting `next dev`.
- Cleaned 1280×800 responsive table widths on `/vouchers` and `/ledger`, stacked the PS Cap benchmark label, defaulted the Ordinance Version Diff viewer to the latest `SUPPLEMENTAL_BUDGET` amendment, fixed duplicate `Year-5` label on the BDRRMF Calendar card, added `whitespace-nowrap` to `AiModeBadge`, and rendered Copilot markdown bullets/bold cleanly.

---

## [v0.1.0-alpha] — 2026-12-30
**Focus:** Core 4-Pillar BarangayForesight MVP (Team Pew Pew — INNOVATEHACK+ 2.0)

### Added
- Offline-first **Node 24 `node:sqlite`** database seeded with anonymized CY 2026 `₱5,118,897.00` structure modeled on 31 real barangay public-disclosure photos from Cagayan de Oro City.
- **Append-Only SHA-256 Hash-Chained Ledger (`/ledger`)**: One-click `Verify Hash`, `Verify Full Chain`, Verification Proof modal, `Simulate Unlogged Tamper` / `Restore`, and v1-vs-v2 Ordinance Version Diff.
- **8-Rule Deterministic Cross-Checker (`/vouchers` & `/`)**: Overdraft vouchers, stale-budget hash/version checks, SHA-256 tamper detection, `₱80K` vs `₱5.12M` summary misprint, `₱1` QRF rounding + SK mislabel, stale Annex 7 copy-paste & blank Section D, PGCA `401-01-010` / Stall Rental drift, 20% DF Project C duplicate title, and BDRRMF 3% utilization / Year-5 reversion watch.
- **RA 10173 Privacy Guard (`/intake`)**: Automatic scrubbing of citizen names, PH phone numbers, emails, and court case IDs before ledger hashing or Gemini processing.
- **1-Page A4 Executive Session Brief PDF (`/api/brief/pdf`)**: Built with `pdf-lib` and WinAnsi sanitization.

---

## Planned Roadmap
- **`v0.3.0-beta`** *(Months 1–2)*: Shadow pilot with 1 Cagayan de Oro barangay + Google Apps Script Friday auto-sync.
- **`v0.4.0-beta`** *(Months 3–6)*: USTP CDObites TBI incubation, OAuth Google Drive archival, optional Gmail/Chat Friday advisory digests, and PostgreSQL cloud sync.
- **`v1.0.0`** *(Months 7–12)*: City-wide rollout across all 80 Cagayan de Oro barangays via Liga ng mga Barangay (CDO), City Budget Office, and DILG Region X.
