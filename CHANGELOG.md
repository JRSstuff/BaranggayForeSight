# Changelog

This file lists updates for BarangayForesight. The project uses pre-release version numbers (`v0.x.y-beta`) during hackathon testing and pilot preparation.

## v0.6.2-beta (2027-01-01)

Current testing build.

- Updated offline period extraction (`parseDeterministicExtraction`) to recognize `FY` periods and hyphenated `CY-`/`FY-` years (normalized to a space), while ignoring `CY`/`FY` preceded by a hyphen (such as `REF-CY-2026`).
- Ignored years embedded inside letter-prefixed hyphenated reference codes (such as `PR-2026-089` or `DV-2026-014`) and inside larger numbers (such as `PHP 120260.00`) when validating Gemini's extracted period against the source text, while keeping `CY-`/`FY-` codes, month-year dates (such as `Jan-2027`, `Sept-2027`, or `October-2027`), `CY2027`, and ISO dates.
- Prevented duplicate saves from a single `/intake` extraction: `Save` is disabled and labeled `Saved` once a record is saved, `handleRegisterDocument` returns early if already saving or saved, and the saved panel instructs the user to read the paper again to save another copy.
- Stopped `/intake` and document extraction from defaulting missing periods to `CY 2026`; now returns an empty period when absent, validates Gemini's extracted year against the source text, requires a period before saving, and builds fallback reference numbers with the current year.
- Added clear client-side size limit messages on `/intake` for images/PDFs over 6 MB (checked before reading) and text over 40,000 characters (checked before calling `/api/ocr`).
- Fixed `/intake` state reset when switching files or loading samples: immediately clears previous extraction results, saved status, errors, file data, and `attestedNoPii`, clears file-loaded `rawText` while preserving typed/pasted text, resets file input value for re-selecting the same file, and ignores stale async file-read, OCR, and save responses.
- Hardened RA 10173 privacy checks in document intake: added recursive `redactDeep` redaction for nested objects and arrays (such as `lineItems`), redacted document metadata fields (`docCode`, `office`, `preparedByRole`, `approvedByRole`, `period`, `fileName`), redacted Gemini extraction output strings, and gated image/PDF Gemini calls and Firebase Storage uploads behind explicit user confirmation (`attestedNoPii`) with detected PII always blocked from cloud (`BLOCKED_RA10173`).
- Redesigned the `/assistant` Ask tab into a ChatGPT-style chat window with a welcome screen, 2x2 starter prompt cards, multi-turn conversation thread, sticky bottom composer, collapsible `Search files` drawer, and `New chat` button.
- Added structured `highlights` (`CopilotHighlight[]`) from live SQLite records so every assistant answer surfaces color-coded cards for flagged vouchers, active alerts, disaster fund watch, and record integrity.
- Upgraded inline response formatting with clear section headings, code pills, status highlight pills, and a `Copy report` button.
- Marked `Write memo` with a `Beta` tab badge and a clear beta-testing notice stating that templates are not final yet and that custom letterheads, council numbering, and approval sign-off blocks are upcoming.
- Added `Beta` notices to `Cloud backup` and `/intake` photo scanning.

## v0.6.1-beta (2027-01-01)

Current testing build.

- Refined the BarangayForesight logo mark with a compass star foresight beacon, symmetrical vertical slit windows, twin mint pilasters, and an open gold arch portal.
- Added light and dark horizontal SVG/PNG lockups and regenerated all icons (`favicon.ico`, `icon.svg`, `apple-icon.png`, and `brand/logo/png/`).
- Added a Material 3 mobile bottom navigation bar (`Home`, `Budget`, `Add`, `Records`, `Ask`, `Brief`) and single-row mobile top bar in `src/components/AppShell.tsx`.
- Added mobile card views for pending vouchers, budget lines (`/vouchers`), and saved records (`/ledger`).
- Added `docs/brand-identity-board.png` and `docs/MARKETING_AND_VIDEO_SCRIPT.md` for hackathon marketing and SaaS video production.
- Refreshed all eight desktop screenshots and added six mobile screenshots for the GitHub showcase.

## v0.6.0-beta (2026-12-31)

Current testing build.

- Replaced developer terms in menus, badges, buttons, and modals with plain barangay office words (`Home`, `Budget`, `Add paper`, `Records`, `Assistant`, `Brief`, `Cloud backup`, `Back up`, `Clear cache`, `Fast saved copy`, `Fresh update`).
- Shortened button labels to one or two words across all six pages (`Find`, `Edit`, `Read`, `Save`, `Check all`, `Test tamper`, `Restore`, `Ask`, `Draft`, `Copy`, `Print`, `Save PDF`).
- Removed the hero paragraph card and redundant role summary strip from `/` so alerts and metrics sit closer to the top.
- Replaced four tall statutory cards on `/vouchers` with a slim fund limits strip so pending vouchers appear above the fold.
- Added `src/components/NavigationProgress.tsx` for a smooth top loading bar when moving between pages.
- Added `InlineLoadingCard` in `src/components/StatusPrimitives.tsx` for search, document reading, assistant questions, memo drafting, backup sync, and brief refreshes.
- Moved raw SHA-256 hashes and JSON payloads inside collapsed `Technical details` sections and moved cloud setup notes inside a collapsed `IT setup` section.
- Mapped raw tool call names inside `/assistant` replies to plain labels (`Checked vouchers`, `Checked budget`, `Checked alerts`, `Checked records`, `Checked disaster fund`).

## v0.5.0-beta (2026-12-31)

- Added `kubai-icons-react/line` icons that animate on hover across the navigation rail, top bar, and page actions.
- Fixed button wrapping in the Firebase card on `/assistant` so Probe status, Clear AI cache, and Sync ledger to Firestore stay on one aligned row.
- Fixed horizontal overflow in the Active budget lines table on `/vouchers` so the Amend button fits inside a 1280px screen.
- Fixed budget line code pills wrapping onto two lines on `/vouchers`.
- Changed the RA 10173 privacy guard on `/intake` to display Raw preview and Redacted preview side by side at tablet and desktop widths.
- Stopped `[REDACTED_*]` tokens from overwriting extracted document reference codes in `src/lib/gemini.ts`.
- Split the toolbar on `/brief` into two aligned rows.
- Replaced the three pill badges in the `/` overview header with one plain text line and aligned all four KPI cards in one row on desktop.
- Rewrote UI text, `CHANGELOG.md`, and `README.md` with plain sentences and no em dashes, decorative emojis, or filler words.
- Added inline code span formatting in `/assistant` copilot responses.

## v0.4.0-beta (2026-12-31)

Material Design 3 redesign and code cleanup.

- Added Material Design 3 CSS variables in `src/app/globals.css` using civic teal `#0D5C54` on warm stone `#F6F7F4`.
- Replaced the dark sidebar with an expanded navigation rail, a Scan document action button, pill active links, and inverse snackbars.
- Added a High contrast toggle in the top bar for older officials and bright projectors.
- Switched fonts to Roboto and JetBrains Mono with tabular numerals.
- Removed unused legacy color literals, redundant comments, and `animate-ping` animations.

## v0.3.0-beta (2026-12-31)

Hybrid Firebase integration.

- Installed the `firebase` SDK and added ready-to-paste `firebase/firestore.rules` and `firebase/storage.rules`.
- Added an SHA-256 hash-keyed AI cache in SQLite (`ai_cache`) with an optional Firestore mirror. Repeat reads return in 1ms to 2ms with zero Gemini tokens used. Any budget amendment invalidates stale entries.
- Added an RA 10173 scan vault with Firebase Storage upload and local disk fallback (`/api/evidence/[id]`). Scans flagged with personal data are blocked from cloud upload.
- Added Firestore snapshot sync (`/api/firebase/sync`), status probe (`/api/firebase/status`), and cache clear (`/api/firebase/cache`).
- Added non-PII Firebase Analytics logging (`src/lib/firebase-client.ts`).
- Added `tests/firebase-cache.test.ts` (24 total Vitest tests passing).

## v0.2.0-beta (2026-12-31)

Google AI Studio and Google Workspace update.

- Switched Gemini calls to `gemini-3.5-flash-lite`, `gemini-3.5-flash`, and `gemini-3.1-flash-lite` in order. Earlier `gemini-2.5-flash` calls returned HTTP 404 for new accounts.
- Added the `/assistant` page with Gemini function calling across five read-only SQLite tools.
- Added semantic search with `gemini-embedding-001` (3072 dimensions) and an offline lexical fallback.
- Added a Google Docs memo drafter with five barangay templates, copy as HTML, `docs.new` link, and `.doc` download.
- Added Google Sheets CSV exports with formulas, Google Calendar deadlines with `.ics` export, and a Drive manifest JSON export.
- Added English, Bisaya, and Tagalog options for the session brief.
- Added a role selector for Punong Barangay, Barangay Treasurer, Barangay Secretary, and BAC Chair.
- Fixed the Next.js 15 dev runtime TypeError by placing `OfflineProvider` and `AppShell` inside one client boundary (`src/components/ClientProviders.tsx`) and adding a `predev` script to clear stale `.next/BUILD_ID` files.

## v0.1.0-alpha (2026-12-30)

First working MVP built by Team Pew Pew for INNOVATEHACK+ 2.0.

- Added an offline-first Node 24 `node:sqlite` database seeded with anonymized CY 2026 data totaling PHP 5,118,897.00.
- Added a SHA-256 hash-chained document ledger with one-click verification and tamper simulation.
- Added eight deterministic audit rules based on 31 public-disclosure photos from Cagayan de Oro.
- Added an RA 10173 text scrubber for names, phone numbers, emails, and court case IDs.
- Added a one-page A4 PDF export built with `pdf-lib`.

## Upcoming versions

- `v0.6.0-beta` (Months 1 to 2): Shadow pilot in one Cagayan de Oro barangay with Google Apps Script Friday CSV sync.
- `v0.7.0-beta` (Months 3 to 6): Incubation at USTP CDObites TBI, OAuth Drive upload, and optional Gmail or Chat weekly summaries.
- `v1.0.0` (Months 7 to 12): Clustered deployment across 80 Cagayan de Oro barangays with Liga ng mga Barangay and DILG Region X.
