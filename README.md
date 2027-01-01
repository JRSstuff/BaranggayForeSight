<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-horizontal-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="public/brand/logo-horizontal.svg" />
    <img alt="BarangayForesight logo" src="public/brand/logo-horizontal.svg" width="540" />
  </picture>

  <p><strong>Advisory financial radar, budget cross-checker, privacy guard, and one-page A4 meeting brief for Philippine barangays.</strong></p>

  <p>
    <img alt="Version" src="https://img.shields.io/badge/version-v0.6.2--beta-0D5C54?style=flat-square" />
    <img alt="Design" src="https://img.shields.io/badge/design-Material%20Design%203-0D5C54?style=flat-square" />
    <img alt="Icons" src="https://img.shields.io/badge/icons-kubai--icons--react-48645F?style=flat-square" />
    <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15.5-000000?style=flat-square" />
    <img alt="SQLite" src="https://img.shields.io/badge/SQLite-Node%2024-0D5C54?style=flat-square" />
    <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Firestore%20%7C%20Storage%20%7C%20Analytics-FFCA28?style=flat-square" />
    <img alt="Gemini" src="https://img.shields.io/badge/Google%20AI-gemini--3.5--flash--lite-4285F4?style=flat-square" />
  </p>
</div>

BarangayForesight checks pending vouchers against active budget hashes, scrubs personal data under RA 10173, logs document versions in a SHA-256 chain, and drafts council summaries in English, Bisaya, and Tagalog. Team Pew Pew built this beta prototype for INNOVATEHACK+ 2.0 under the Sustainability category (UN SDG 16).

## What this app does

Barangay secretaries, treasurers, and BAC chairs often work from separate logbooks and offline spreadsheets. When a treasurer leaves or the council amends a budget mid-year, staff can approve vouchers with outdated amounts, submit copy-pasted quarterly reports, or post citizen details on public boards.

BarangayForesight runs beside existing paper workflows. It warns officials before they sign a check or file a report. It never blocks desk signing, and it still works when the internet drops.

## Prototype status and privacy

This repository holds a beta prototype (`v0.6.2-beta`). All sample records use anonymized names under `Barangay Poblacion Uno (Sample CDO)` with a CY 2026 budget total of PHP 5,118,897.00. No real citizen names, official names, phone numbers, emails, or real court case IDs appear in this repository.

See [CHANGELOG.md](./CHANGELOG.md) for the release history and [docs/MARKETING_AND_VIDEO_SCRIPT.md](./docs/MARKETING_AND_VIDEO_SCRIPT.md) for the brand rules and 75-second SaaS video script.

## Brand identity and color palette

The refined logo models a stepped-roof barangay hall with twin mint pilasters, sleek vertical slit windows, an open gold civic arch portal, and a compass beacon star under two radar arcs. Light and dark horizontal lockups, favicon sizes, a 3D `.glb` hall model, and vector animation layers live in `brand/`.

![BarangayForesight brand identity and color palette](docs/brand-identity-board.png)

| Token | Hex | Use |
| --- | --- | --- |
| `--md-sys-color-primary` | `#0D5C54` | Primary buttons, active icons, verified borders |
| `--md-sys-color-primary-container` | `#B9EFE6` | Add paper button, intact and verified badges |
| `--md-sys-color-secondary-container` | `#CBEAE4` | Active navigation pill on desktop and mobile |
| `--md-sys-color-tertiary` and container | `#D99B26` / `#8B5B00`, `#FFDFB0` | Portal arch, beacon star, stale warnings, offline mode |
| `--md-sys-color-error` and container | `#BA1A1A`, `#FFDAD6` | Overdrafts and tampered SHA-256 hashes |
| `--md-sys-color-surface` and container | `#F6F7F4`, `#E9ECE6` | Page background and navigation rail |
| `--md-sys-color-on-surface` | `#171D1B` | Primary headings and body text |

### Brand and video kit

- [Light horizontal logo (SVG)](public/brand/logo-horizontal.svg) and [Dark horizontal logo (SVG)](public/brand/logo-horizontal-dark.svg)
- [Logo mark (SVG)](public/brand/logo-mark.svg) and [Transparent print emblem](brand/logo/svg/barangayforesight-mark-transparent.svg)
- [3D Barangay Hall model (GLB)](brand/3d/barangay-hall.glb) and [Interactive animation studio](brand/animation-kit/preview.html)
- [Rendered 16:9 narrated demo video (MP4, 1920x1080, 93s, 27.02 MB)](video/promo-16x9/renders/BarangayForesight-Promo-16x9.mp4) and [Contact sheet](video/promo-16x9/review/contact-sheet.jpg)
- [Rendered 16:9 music-only typography launch video (MP4, 1920x1080, 49s, 20.55 MB)](video/promo-music-16x9/renders/BarangayForesight-Music-Promo-16x9.mp4) and [Contact sheet](video/promo-music-16x9/review/contact-sheet.jpg)
- [Local promo video skill](.agents/skills/saas-promo-motion/SKILL.md) and [Video script and storyboard](docs/MARKETING_AND_VIDEO_SCRIPT.md)

## Desktop UI showcase

All eight desktop screenshots were captured from the running app at 1280 by 800 pixels.

### Home (`/`)

Shows the greeting, quick search bar, four key metrics, items to review with short Memo and Open actions, fund limits, disaster fund watch, and handover log.

![Home page](docs/screenshots/01-radar-overview.png)

### Budget (`/vouchers`)

Shows a slim fund limits strip above pending vouchers so vouchers sit above the fold. Cutting the laptop budget from PHP 80,000 to PHP 65,000 flips voucher `DV-2026-014` to Outdated and over.

![Budget and vouchers page](docs/screenshots/02-vouchers-stale-alert.png)

### Add paper (`/intake`)

Accepts photos, PDFs, CSV files, and pasted spreadsheet rows. The privacy check sits side by side showing original text next to text with personal details hidden.

![Add paper page](docs/screenshots/03-intake-ra10173-scrubber.png)

### Records (`/ledger`)

Shows whether every saved file matches its original copy. Staff can check all files, run a tamper test, compare budget changes, and open a record dialog with technical details collapsed.

![Saved records page](docs/screenshots/04-ledger-tamper-verify.png)

### Assistant, Ask tab (`/assistant`)

Provides a ChatGPT-style chat workspace grounded in live records with color-coded report highlight cards, plain check badges (`Checked vouchers`, `Checked budget`), inline code and status highlights, `Copy report`, multi-turn history, and a collapsible `Search files` bar.

![Assistant ask tab](docs/screenshots/05-ai-copilot-workspace.png)

### Assistant, Write memo tab (`/assistant?tab=draft`, beta testing)

Drafts five types of barangay memos from live records with short Copy, Google Docs, and Download actions. Clearly marked as beta testing while custom letterheads, council numbering, and approval sign-off blocks are upcoming.

![Write memo tab](docs/screenshots/06-docs-drafter.png)

### Assistant, Backups tab (`/assistant?tab=workspace`)

Groups backups into three plain cards: Cloud backup (with Refresh, Clear cache, and Back up buttons plus collapsed IT setup), Spreadsheets and files, and Upcoming deadlines.

![Backups tab](docs/screenshots/07-firebase-cloud-cache.png)

### Brief (`/brief`)

Formats a one-page A4 meeting brief answering what is happening, what might happen next, and what each office should do now. Supports English, Bisaya, and Tagalog with Refresh, Copy, Print, and Save PDF.

![Meeting brief page in Bisaya](docs/screenshots/08-session-brief-bisaya.png)

## Mobile UI showcase

On phones (390 by 844 pixels), BarangayForesight switches to a compact single-row top bar, a Material 3 bottom navigation bar (`Home`, `Budget`, `Add`, `Records`, `Ask`, `Brief`), and touch-friendly card lists for vouchers, budget lines, and saved records with zero horizontal scrolling.

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/mobile/01-mobile-home.png" alt="Mobile Home screen" width="250" /><br />
      <sub><strong>Home</strong> (<code>/</code>)</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/mobile/02-mobile-vouchers.png" alt="Mobile Budget and vouchers screen" width="250" /><br />
      <sub><strong>Budget</strong> (<code>/vouchers</code>)</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/mobile/03-mobile-intake.png" alt="Mobile Add paper screen" width="250" /><br />
      <sub><strong>Add paper</strong> (<code>/intake</code>)</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/mobile/04-mobile-ledger.png" alt="Mobile Saved records screen" width="250" /><br />
      <sub><strong>Records</strong> (<code>/ledger</code>)</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/mobile/05-mobile-assistant.png" alt="Mobile Assistant screen" width="250" /><br />
      <sub><strong>Assistant</strong> (<code>/assistant</code>)</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/mobile/06-mobile-brief.png" alt="Mobile Meeting brief screen" width="250" /><br />
      <sub><strong>Brief</strong> (<code>/brief</code>)</sub>
    </td>
  </tr>
</table>

## Why each Google service is in the stack

| Layer | Job | Measured result |
| --- | --- | --- |
| Node 24 SQLite | Primary offline ledger and SHA-256 hash chain | Works with zero internet connection |
| Google AI Studio (`gemini-3.5-flash-lite` and `gemini-embedding-001`) | Extracts photo and TSV fields, runs five SQLite function-calling tools, searches by meaning, writes briefs in English, Bisaya, and Tagalog | Grounded strictly in local SQLite records with no open web search |
| Cloud Firestore | Mirrors anonymized snapshots and caches AI outputs under the active SHA-256 ledger hash | Repeat brief reads dropped from 5,120ms to 1ms with zero tokens used; budget edits invalidate stale cache entries automatically |
| Firebase Storage | Stores clean administrative scan files with binary SHA-256 checksums, with local disk fallback | Keeps unconfirmed images/PDFs local until the user confirms no citizen PII; blocks any scan with detected PII (`BLOCKED_RA10173`) |
| Firebase Analytics | Records anonymous workflow counts (`role_switched`, `demo_reset`, `firebase_sync_attempted`) | Collects zero citizen personal data |

Security rules for Firestore and Storage sit in [firebase/firestore.rules](./firebase/firestore.rules) and [firebase/storage.rules](./firebase/storage.rules). If Firestore or Storage is not turned on yet in Firebase Console, the app runs on the local SQLite AI cache and local scan vault without failing.

## Architecture

```mermaid
flowchart LR
    A["Paper photos, CSV, and Sheets TSV"] --> B["RA 10173 scrubber"]
    B --> C["Node 24 SQLite ledger"]
    C --> D["SHA-256 hash chain"]
    C --> E["Eight deterministic rules"]
    D --> F["Dashboard, diff viewer, and PDF"]
    E --> F
    C -. "Online only" .-> G["Gemini 3.5 Flash-Lite and embeddings"]
    G -. "Cached by ledger hash" .-> H["SQLite and Firestore AI cache"]
    C --> I["Docs, Sheets CSV, Calendar ICS, Drive JSON"]
```

## Eight deterministic checks

Modeled on patterns documented in [docs/FIELD_EVIDENCE_AUDIT.md](./docs/FIELD_EVIDENCE_AUDIT.md).

1. Overdraft voucher check (`PD 1445 Sec. 84`): flags vouchers that exceed remaining line funds, such as `DV-2026-018` over `BL-DEV-03` by PHP 8,500.00.
2. Stale budget check: flags vouchers citing an older ordinance version or hash after a budget amendment.
3. SHA-256 tamper check: flags any modified payload or broken `previousHash` link.
4. Arithmetic and label check: catches the PHP 80,000 summary print error versus PHP 5,118,897, the PHP 1 QRF rounding drift, and the mislabeled 10% SK fund.
5. Stale Annex 7 check (`DBM-DILG-DOF JMC 2018-1`): flags repeated identical revenue projections with blank Section D expenditures.
6. PGCA code check (`COA Cir. 2015-008`): flags duplicated `401-01-010` codes and Stall Rental mapped under `403-02-010`.
7. Development fund disclosure check (`DILG MC 2022-027`): flags duplicate posted titles for Project C versus Ordinance 04.
8. BDRRMF and privacy check (`RA 10121`, `COA Cir. 2012-002`, `RA 10173`): tracks 3% utilization, expiring Year 5 (2020) funds of PHP 3,800, three pending deliverables, and redacted court notices.

## API routes

All routes run on the Node.js runtime with `dynamic = "force-dynamic"`.

| Route | Purpose |
| --- | --- |
| `GET /api/dashboard` | KPIs, radar alerts, statutory gauges, timeline, BFDP, and BDRRMF summary |
| `GET /api/vouchers`, `POST /api/vouchers` | List budget lines and vouchers, or log a new voucher |
| `POST /api/budgets/[id]/amend` | Amend a budget line, append a ledger document, and re-check vouchers |
| `GET /api/ledger`, `POST /api/ledger/verify` | Return the document chain and verify SHA-256 hashes |
| `POST /api/ledger/tamper-demo` | Break a payload hash or restore the original record |
| `POST /api/ocr`, `POST /api/documents` | Scrub PII, extract fields, store clean scans, and append to the ledger |
| `POST /api/copilot` | Answer questions using five read-only SQLite tools |
| `POST /api/copilot/draft` | Generate markdown and HTML document drafts |
| `POST /api/search` | Search ledger entries with embeddings or lexical fallback |
| `POST /api/brief`, `GET /api/brief/pdf` | Generate multilingual briefs and one-page A4 PDFs |
| `GET /api/export/sheets?type=...` | Export `budget`, `vouchers`, or `reconciliation` CSV with formulas |
| `GET /api/export/calendar?format=json\|ics` | Export deadlines as JSON with Google Calendar links or as `.ics` |
| `GET /api/export/drive-manifest` | Export a SHA-256 verified JSON backup manifest |
| `GET /api/firebase/status` | Probe Firestore and Storage status and return AI cache counts |
| `POST /api/firebase/sync` | Push an anonymized snapshot to Firestore |
| `DELETE /api/firebase/cache` | Clear the local AI cache for testing cache misses |
| `GET /api/evidence/[id]` | Serve a local vault scan with its `X-Evidence-SHA256` header |
| `POST /api/demo/reset` | Restore baseline CY 2026 sample data |

## Local setup

Requires Node.js 24 or newer (uses built-in `node:sqlite`) and npm.

```bash
git clone https://github.com/JRSstuff/BaranggayForeSight.git
cd BaranggayForeSight
npm install
cp .env.example .env.local
npm run dev
```

Add `GEMINI_API_KEY` and `NEXT_PUBLIC_FIREBASE_*` values in `.env.local` if you want live cloud calls. Without them, all core features run locally through deterministic fallbacks.

```bash
npm test
npm run lint
npm run build
```

## 90-second demo order

1. Open `/`, switch the role selector between Punong Barangay and Barangay Treasurer, and search `calamity expiring`.
2. Open `/vouchers`, amend `BL-CO-01` from PHP 80,000 to PHP 65,000, and check `DV-2026-014` flipping to Stale and overdraft.
3. Open `/intake`, load the court notice sample to show RA 10173 redaction, then load the spreadsheet paste sample.
4. Open `/ledger`, inspect the `v1` versus `v2` ordinance diff, simulate an unlogged tamper, then restore the record.
5. Open `/assistant`, run a Bisaya voucher query to show the `Checked vouchers` badge, generate a memo on tab 2, and check backup counts on tab 3.
6. Open `/brief`, switch to Bisaya, reload to show a 1ms cached copy, copy for Google Docs, and save the one-page A4 PDF.
7. Select Reset in the top bar to restore baseline data.

## Version history and roadmap

| Version | Status | Summary |
| --- | --- | --- |
| `v0.1.0-alpha` | Done | Core SQLite ledger, SHA-256 chain, eight rules, PII scrubber, PDF brief |
| `v0.2.0-beta` | Done | Gemini 3.5 Flash-Lite cascade, copilot, embeddings, Workspace exports, dev RSC fix |
| `v0.3.0-beta` | Done | Firebase AI cache, RA 10173 scan vault, Firestore mirror, Analytics, security rules |
| `v0.4.0-beta` | Done | Material Design 3 palette, navigation rail, High contrast toggle, Roboto |
| `v0.5.0-beta` | Done | Kubai animated line icons, layout fixes, plain-language copy pass, 8 screenshots |
| `v0.6.0-beta` | Done | Plain-language barangay UI, short buttons, loading bar/cards, collapsed technical details |
| `v0.6.1-beta` | Done | Refined brand logo identity, light/dark lockups, mobile bottom nav and cards, brand board, 14 desktop and mobile screenshots, SaaS video script |
| `v0.6.2-beta` | Current | ChatGPT-style Assistant Ask chat with report highlights, inline code/status pills, Copy report, and beta-testing notices on Write memo, Cloud backup, and photo scanning |
| `v0.7.0-beta` | Months 1 to 2 | One-barangay shadow pilot in Cagayan de Oro with Apps Script CSV sync |
| `v0.8.0-beta` | Months 3 to 6 | USTP CDObites TBI incubation, OAuth Drive backup, weekly digest emails |
| `v1.0.0` | Months 7 to 12 | Clustered deployment across 80 Cagayan de Oro barangays |

Team Pew Pew, University of Science and Technology of Southern Philippines (USTP), INNOVATEHACK+ 2.0.
