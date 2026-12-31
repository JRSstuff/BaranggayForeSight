# BarangayForesight (`v0.4.0-beta`)

**A lightweight, tamper-evident early-warning radar for Philippine barangay governance — redesigned with Material Design 3 (Philippine Civic Teal & High-Contrast Mode), powered by Next.js 15, Node 24 SQLite, SHA-256 hash chaining, RA 10173 privacy guardrails, Google AI Studio (`gemini-3.5-flash-lite` + `gemini-embedding-001`), Hybrid Firebase (Firestore AI Cache, Storage Evidence Vault & Analytics), and Google Workspace workflows.**

> **Team Pew Pew · INNOVATEHACK+ 2.0** · Category: **Sustainability (UN SDG 16 — Strong Institutions & Transparent Resource Allocation)**

![Version](https://img.shields.io/badge/version-v0.4.0--beta-0D5C54?style=flat-square)
![Design](https://img.shields.io/badge/design-Material%20Design%203-0D5C54?style=flat-square&logo=materialdesign)
![Stage](https://img.shields.io/badge/stage-Beta%20Prototype-48645F?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-15.5-000000?style=flat-square&logo=nextdotjs)
![SQLite](https://img.shields.io/badge/SQLite-Node%2024%20Offline--First-0D5C54?style=flat-square&logo=sqlite)
![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%7C%20Storage%20%7C%20Analytics-FFCA28?style=flat-square&logo=firebase&logoColor=171D1B)
![Gemini](https://img.shields.io/badge/Google%20AI-gemini--3.5--flash--lite-4285F4?style=flat-square&logo=google)
![Privacy](https://img.shields.io/badge/RA%2010173-Privacy%20Guard-0D5C54?style=flat-square)

---

## 1. What Is BarangayForesight? (Plain-Language Overview)

In most Philippine barangays, the **Secretary**, **Treasurer**, and **BAC Chair** work from separate physical logbooks and offline spreadsheets. When a new Treasurer takes over, or when the Council amends a budget mid-year, people accidentally sign disbursement vouchers using **outdated numbers**, submit **copy-pasted quarterly reports**, or pin **private citizen details** on public boards.

Heavy ERP accounting software fails in barangay halls because it is too expensive, requires constant internet, and slows down daily signing.

**BarangayForesight takes the opposite approach:**
> **It is an early-warning radar, never a gatekeeper.** It runs in parallel alongside existing paper workflows, warns officials *before* a check gets signed or a COA audit flag hits, and **never blocks desk signing** — even with zero internet connection.

### Status: Beta Prototype (`v0.4.0-beta` — Material Design 3 Redesign)
This repository is an **active hackathon beta prototype**. It uses **100% anonymized sample data** (`Barangay Poblacion Uno (Sample CDO)`) faithfully modeled on real CY 2026 barangay budget structures (`₱5,118,897.00` total appropriation) and real administrative discrepancies observed in Cagayan de Oro public disclosures. See [`CHANGELOG.md`](./CHANGELOG.md) for version history and planned pilot releases.

---

## 2. Live Screenshot Tour (`v0.4.0-beta` — Material Design 3 Civic Teal)

Designed following **Material Design 3 (`hamen/material-3-skill`)**, **Anthropic `frontend-design`**, **`Leonxlnx/taste-skill`**, **`mengto/skills` (`operational-enterprise-ai`)**, and **Cursor `deslop`** — featuring a Philippine Civic Teal palette (`#0D5C54`) on warm stone tonal surfaces (`#F6F7F4`), **Roboto + JetBrains Mono**, an **Expanded Navigation Rail**, **Extended FAB**, **Inverse Snackbars**, and a top-bar **High-Contrast Mode** toggle for easy reading.

| MD3 Token | Hex | Role |
| :--- | :--- | :--- |
| `--md-sys-color-primary` | `#0D5C54` | Civic Teal — primary CTAs, active icons, verified trust |
| `--md-sys-color-primary-container` | `#B9EFE6` | Soft Seafoam — Extended FAB, Pass/Verified pills |
| `--md-sys-color-secondary-container` | `#CBEAE4` | Active navigation pill indicator |
| `--md-sys-color-tertiary` / `container` | `#8B5B00` / `#FFDFB0` | Warm Ochre — stale warnings, offline mode, pending review |
| `--md-sys-color-error` / `container` | `#BA1A1A` / `#FFDAD6` | Error Crimson — overdrafts, tampered SHA-256 hashes |
| `--md-sys-color-surface` / `container` | `#F6F7F4` / `#E9ECE6` | Calm warm stone canvas & tonal navigation rail |

All screenshots below were captured directly from the running app at `1280×800`:

### 1. Radar Overview (`/`) — One-Glance Governance Health
Shows the CY 2026 budget (`₱5,118,897.00`), active alerts grouped by severity (`CRITICAL`, `HIGH`, `MEDIUM`, `INFO`), SHA-256 chain status, BFDP Q3 disclosure (`9/9 Posted`), **Role Perspective Strip**, **Quick Semantic Search**, statutory fund bars, BDRRMF reversion watch, and the **Treasurer Turnover Continuity Timeline**.

![Radar Overview](docs/screenshots/01-radar-overview.png)

### 2. Budget & Vouchers (`/vouchers`) — Stale-Budget & Overdraft Catch
Every pending Disbursement Voucher (DV) is bound to the exact budget version and SHA-256 hash it cited. When the Council amends `BL-CO-01 (Laptop)` from `₱80,000` down to `₱65,000`, `DV-2026-014` **immediately flips from `PASS` (green) to `STALE & OVERDRAFT` (red)** before a check is signed.

![Budget and Vouchers Stale Alert](docs/screenshots/02-vouchers-stale-alert.png)

### 3. Document Intake & RA 10173 Privacy Guard (`/intake`)
Staff can drop a photo/PDF/CSV, click **`Paste from Google Sheets (TSV)`**, or load sample field documents. Before anything touches Gemini or the SHA-256 ledger, the **RA 10173 Privacy Guard** scrubs phone numbers, emails, court case IDs, and citizen names into `[REDACTED_*]` tokens.

![Document Intake RA 10173 Privacy Guard](docs/screenshots/03-intake-ra10173-scrubber.png)

### 4. Tamper-Evident SHA-256 Ledger (`/ledger`) — No Crypto / No Blockchain
Every ordinance, amendment, annex report, and intake record is linked with a **SHA-256 digital fingerprint** pointing to the previous record's hash. Click **`Simulate Unlogged Tamper`** to modify a record behind the scenes, then verify the chain to watch the exact broken hash turn crimson — and restore it cleanly.

![Tamper-Evident SHA-256 Ledger](docs/screenshots/04-ledger-tamper-verify.png)

### 5. AI Copilot & Google Workspace Hub (`/assistant`)
Three tabs built for daily barangay work:
- **Tab 1 — Ask the Ledger (AI Copilot)**: Live **Gemini Function Calling** (`gemini-3.5-flash-lite`) calling 5 read-only SQLite tools (showing tool badges & citations) + **`gemini-embedding-001` Semantic Ledger Search**.
- **Tab 2 — Google Docs Drafter**: 5 Philippine barangay templates with `Copy for Google Docs`, `Open docs.new`, and `.doc` download.
- **Tab 3 — Google Workspace Sync**: Formula-ready **Google Sheets CSV/TSV**, **Google Calendar** deadlines (`+ Add to Google Calendar` + `.ics`), and SHA-256 **Google Drive Archive Manifest** (`.json`).

![AI Copilot and Google Workspace Hub](docs/screenshots/05-ai-copilot-workspace.png)

### 6. Multilingual 1-Page Executive Session Brief (`/brief`)
A crisp A4 council-ready memo answering **1. What is happening? · 2. What might happen next? · 3. What should we do now?** — toggleable live between **English**, **Bisaya (CDO)**, and **Tagalog**, with **`Copy for Google Docs`**, **`Print`**, and **`1-Page PDF`** export.

![1-Page Session Brief in Bisaya](docs/screenshots/06-session-brief-bisaya.png)

### 7. Hybrid Firebase Cloud Mirror, Hash-Keyed AI Cache & Evidence Vault (`/assistant` Tab 3)
Shows live status for **Cloud Firestore**, **Firebase Storage**, and **Firebase Analytics**, plus real-time **AI Cache Telemetry** (`Cached Entries`, `Cache Hits Served`, `Est. Tokens Saved`, `Evidence Scans`), 1-click **`Sync Ledger to Firestore`**, and **`Clear AI Cache`** to demo `Cache MISS` (~2s) → `Cache HIT` (<10ms, 0 tokens)!

![Firebase Cloud Mirror and AI Cache](docs/screenshots/07-firebase-cloud-cache.png)

---

## 2B. Why Firebase + Google AI Studio + SQLite Together? (The Micro-Feature Story)

Instead of saying *"we use Firebase and AI just because"*, every single Google service solves **one concrete barangay hall problem**:

| Layer | Exact Micro-Job | Why It Matters to a Barangay Hall |
| :--- | :--- | :--- |
| **Node 24 SQLite** *(Local Desk)* | Primary offline-first ledger & SHA-256 chain | Keeps signing & verification working **100% offline** when barangay hall Wi-Fi drops. |
| **Google AI Studio** (`gemini-3.5-flash-lite` + `gemini-embedding-001`) | Reads photos/TSV, calls 5 live SQLite tools, translates briefs to **Bisaya/Tagalog**, drafts Google Docs memos | Eliminates hours of manual typing and turns messy spreadsheets into plain-language counsel for the Captain. |
| **Firebase Firestore** *(Hash-Keyed AI Cache & Multi-Office Mirror)* | Caches every AI Brief/Copilot/Draft under the active **SHA-256 ledger hash** & mirrors anonymized snapshots | Repeat reads return in **<10ms** with **0 Gemini tokens burned** — and **auto-invalidate the instant any budget line changes**. |
| **Firebase Storage** *(RA 10173-Gated Scan Vault)* | Stores clean administrative photos/PDFs with binary SHA-256 checksums (**falls back to Local Vault**) | Gives a new Treasurer instant visual proof of old vouchers; **automatically blocks raw images containing citizen PII (`BLOCKED_RA10173`)**. |
| **Firebase Analytics** *(Non-PII)* | Tracks anonymous workflow events (`role_switched`, `firebase_sync_attempted`, `demo_reset`) | Measures pilot adoption across barangay offices without collecting any citizen personal data. |

> **Ready-to-paste Security Rules:** [`firebase/firestore.rules`](./firebase/firestore.rules) & [`firebase/storage.rules`](./firebase/storage.rules). If Firestore or Storage aren't enabled yet in Firebase Console, the app never crashes — it seamlessly runs via the local SQLite AI cache and local Evidence Vault.

---

## 3. How It Works (Architecture)

```mermaid
flowchart LR
    A["Paper Photos, Excel/CSV & Google Sheets TSV"] --> B["RA 10173 PII Scrubber\n(Names, Phones, Emails, Case IDs)"]
    B --> C["Node 24 SQLite\n(Offline-First Ledger)"]
    C --> D["SHA-256 Hash Chain\n(Tamper-Evident, No Crypto)"]
    C --> E["8-Rule Deterministic Engine\n(Overdraft, Stale, PGCA, BDRRMF)"]
    D --> F["Radar UI & 1-Page PDF\n(pdf-lib, 100% Offline Ready)"]
    E --> F
    C -. "Online Only (Optional)" .-> G["Google AI Studio Cascade\ngemini-3.5-flash-lite -> 3.5-flash -> 3.1-flash-lite\n+ gemini-embedding-001"]
    G -. "Grounded JSON / Function Calling" .-> H["AI Copilot, Docs Drafter\n& Multilingual Briefs (EN / CEB / TL)"]
    C --> I["Google Workspace Exports\nSheets CSV/TSV · Calendar .ics · Drive Manifest"]
```

### Why This Architecture Is Safe for Barangay Halls
- **Offline-First**: Core logging, SHA-256 hashing, 8 deterministic rules, semantic lexical fallback, Copilot fallback, and 1-page PDF generation work **100% offline** when venue or barangay Wi-Fi drops.
- **No Hallucinated Budgets**: AI **never** approves or blocks vouchers and **never** guesses balances — it calls read-only SQLite tools (`get_budget_summary`, `get_voucher_checks`, `get_active_alerts`, `verify_ledger_integrity`, `get_bdrrmf_and_bfdp_status`).
- **Model Failover Cascade**: Uses `gemini-3.5-flash-lite` → `gemini-3.5-flash` → `gemini-3.1-flash-lite` (avoiding `gemini-2.5-flash`, which returns `404` on newer AI Studio accounts) with automatic fallback on `404`/`429`/`503`/timeout.
- **No Public Web Search Risk**: Intentionally avoids open web search grounding (`googleSearch`, which is quota-gated on free tiers) and grounds strictly in verified local ledger records + statutory checks.
- **Privacy by Default (RA 10173)**: Zero personal names, phone numbers, emails, or real case IDs enter the ledger or Gemini API.

---

## 4. Built for Every Barangay Official (Role Switcher)

Use the **Role Switcher** in the top bar to see how each office uses BarangayForesight:

| Role | Real Field Pain Point | How BarangayForesight Helps |
| :--- | :--- | :--- |
| **Punong Barangay (Captain)** | Must sign vouchers & ordinances quickly without missing hidden overdrafts | Pre-signing **AI Copilot** (*"Safe ba pirmahan ang DV-2026-014 ug DV-2026-018?"*), **1-Page Session Brief** in English/Bisaya/Tagalog, & PDF export |
| **Barangay Treasurer** | Inherits loose folders during turnover; risks `₱80K` summary typos & PGCA `401-01-010` drift | **Semantic Ledger Search** (`gemini-embedding-001`), **Sheets TSV intake**, formula-ready **Sheets CSV** exports (`=F2-G2`, `=SUM(...)`, `=IF(...)`) |
| **Barangay Secretary** | Heavy memo drafting, BFDP posting, & accidental citizen PII on public boards | **Google Docs Official Drafter** (5 templates + `docs.new`), **RA 10173 Privacy Guard**, **Google Calendar** compliance deadlines + `.ics` |
| **BAC Chair** | Canvass sheets & PRs disconnected from amended budget line ceilings | **Vision OCR** + **Structured JSON** intake, live budget ceiling & ordinance version hash checks before issuing POs |

---

## 5. The 8 Deterministic Checks (Grounded in Real Field Data)

Modeled on actual CY 2026 public-disclosure patterns documented in [`docs/FIELD_EVIDENCE_AUDIT.md`](./docs/FIELD_EVIDENCE_AUDIT.md):

1. **Overdraft Check** (`PD 1445 Sec. 84`) — Flags vouchers exceeding remaining line-item balance (e.g., `DV-2026-018` over `BL-DEV-03` by `₱8,500.00`).
2. **Stale-Budget Check** — Flags vouchers citing an older ordinance version/hash after a supplemental amendment.
3. **SHA-256 Tamper Detection** — Flags any payload or `previousHash` link altered outside the append-only workflow.
4. **Arithmetic & Label Drift** — Catches printed summary total `₱80,000` vs `₱5,118,897`, Form 2 `₱1` QRF rounding (`76,783` vs `76,784`), and `10% SK Fund` mislabeled as `10% Sangguniang Barangay`.
5. **Stale Annex 7 Copy-Paste & Blank Section D** (`DBM-DILG-DOF JMC 2018-1`) — Flags repeated identical revenue fingerprints across Q1–Q3 with unpopulated expenditures.
6. **PGCA Account Code Drift** (`COA Cir. 2015-008`) — Catches duplicate `401-01-010` codes and Stall Rental (`₱790,369`) shifted under `403-02-010` (Grants & Donations).
7. **20% Development Fund Disclosure Drift** (`DILG MC 2022-027`) — Flags Project C duplicate posted title vs Ordinance 04 (*Construction of Multipurpose Outpost*).
8. **BDRRMF Reversion Watch & RA 10173 Notice** (`RA 10121` / `COA Cir. 2012-002` / `RA 10173`) — Tracks 3% utilization, **Year 5 (2020) `₱3,800` expiring STF**, 3 pending CDRRMD deliverables, and court-notice PII scrubbing.

---

## 6. Project Structure & API Map

```text
barangay-foresight/
├── src/
│   ├── app/
│   │   ├── page.tsx                 # /           Radar Overview
│   │   ├── vouchers/page.tsx        # /vouchers   Budget vs. Voucher Cross-Checker
│   │   ├── intake/page.tsx          # /intake     AI OCR, Sheets TSV & RA 10173 Scrubber
│   │   ├── ledger/page.tsx          # /ledger     SHA-256 Tamper-Evident Ledger & Diff
│   │   ├── assistant/page.tsx       # /assistant  AI Copilot, Google Docs Drafter & Workspace Sync
│   │   ├── brief/page.tsx           # /brief      Multilingual 1-Page Executive Brief & PDF
│   │   ├── layout.tsx               # Root layout using single ClientProviders boundary
│   │   └── api/                     # 17 dynamic Node.js API routes
│   ├── components/
│   │   ├── ClientProviders.tsx      # Single RSC client boundary (prevents dev TypeError)
│   │   ├── OfflineContext.tsx       # Online/Offline toggle, Active Role, Language & Toasts
│   │   ├── AppShell.tsx             # Sidebar, Role Switcher, Demo Guide & Version Modal
│   │   └── StatusPrimitives.tsx     # Badges, Modal, HighlightedRedactedText, States
│   └── lib/
│       ├── types.ts                 # Shared TypeScript contracts
│       ├── version.ts               # v0.2.0-beta metadata, release history & roadmap
│       ├── db.ts & seed.ts          # Node 24 node:sqlite schema & anonymized CY 2026 seed
│       ├── crypto.ts                # Canonical JSON + SHA-256 chain helpers
│       ├── privacy.ts               # RA 10173 regex & heuristic PII scrubber
│       ├── rules-engine.ts          # 8 deterministic checks, statutory gauges & timeline
│       ├── gemini.ts                # Live Gemini cascade, Function Calling, Embeddings, Drafts
│       ├── workspace-export.ts      # Sheets CSV formulas, Calendar .ics, Drive manifest
│       └── pdf.ts                   # Single-page A4 PDF generator (pdf-lib)
├── tests/                           # 20 automated Vitest unit & integration tests
├── docs/
│   ├── screenshots/                 # Verified 1280×800 UI screenshots
│   ├── FIELD_EVIDENCE_AUDIT.md      # Anonymized audit matrix from 31 CDO field photos
│   ├── PITCH_AND_DEFENSE_PLAYBOOK.md # 5-min pitch, 90s demo script & 10 judge Q&As
│   └── REVISED_PROPOSAL_NOTES.md    # Proposal tightening notes & 10-slide outline
├── CHANGELOG.md                     # Alpha/Beta release history & pilot roadmap
└── .env.example                     # Optional GEMINI_API_KEY & DB_PATH template
```

### API Routes (all `runtime = "nodejs"`, `dynamic = "force-dynamic"`)

| Method & Path | Purpose |
| :--- | :--- |
| `GET /api/dashboard` | KPIs, radar alerts, statutory gauges, turnover timeline, BFDP & BDRRMF summary |
| `GET /api/vouchers` · `POST /api/vouchers` | List budget lines/vouchers & log a new hash-bound voucher/PR |
| `POST /api/budgets/[id]/amend` | Enact supplemental amendment (`v1`→`v2`), append ledger doc, re-check vouchers |
| `GET /api/ledger` · `POST /api/ledger/verify` | Full document chain & cryptographic SHA-256 verification |
| `POST /api/ledger/tamper-demo` | Simulate unlogged payload tamper or restore original record |
| `POST /api/ocr` · `POST /api/documents` | RA 10173 scrubbing + Vision/TSV extraction + append to SHA-256 ledger |
| `POST /api/copilot` | Gemini Function Calling Copilot (5 SQLite tools + offline fallback) |
| `POST /api/copilot/draft` | Formal barangay memo/resolution draft (`markdownBody` + `htmlBody`) |
| `POST /api/search` | `gemini-embedding-001` semantic search (offline BM25-lite fallback) |
| `POST /api/brief` · `GET /api/brief/pdf` | Multilingual brief (`en`/`ceb`/`tl`) & 1-page A4 PDF download |
| `GET /api/export/sheets?type=...` | Formula-ready CSV (`budget`, `vouchers`, `reconciliation`) |
| `GET /api/export/calendar?format=json\|ics` | Compliance deadlines w/ Google Calendar URLs or `.ics` bundle |
| `GET /api/export/drive-manifest` | SHA-256 verified JSON archive manifest for Google Drive |
| `GET /api/firebase/status` | Live Firestore/Storage/Analytics status + AI cache telemetry |
| `POST /api/firebase/sync` | Push anonymized ledger snapshot to Cloud Firestore |
| `DELETE /api/firebase/cache` | Clear local AI cache (for live `MISS` → `HIT` demo) |
| `GET /api/evidence/[id]` | Stream verified local Evidence Vault scan with `X-Evidence-SHA256` header |
| `POST /api/demo/reset` | Restore database to clean baseline CY 2026 demo state |

---

## 7. Quick Start (Run Locally)

**Prerequisites:** **Node.js 24+** (uses built-in `node:sqlite`, zero native C++ build tools needed) and npm.

```bash
git clone https://github.com/JRSstuff/BaranggayForeSight.git
cd BaranggayForeSight
npm install
cp .env.example .env.local   # Optional: add your GEMINI_API_KEY from Google AI Studio
npm run dev                  # Opens http://localhost:3000
```

> **Note:** `npm run dev` includes a `predev` script that automatically clears stale production `.next/BUILD_ID` artifacts before starting Webpack dev mode. Even without `GEMINI_API_KEY`, **100% of the app works offline** via deterministic local fallbacks.

### Verification Commands

```bash
npm test       # Vitest (20/20 unit & integration tests)
npm run lint   # ESLint (0 errors, 0 warnings)
npm run build  # Production Next.js 15 build
```

---

## 8. 90-Second Live Demo Script (For Judges & Beta Testers)

1. **`/` Radar Overview** — Point out `v0.2.0-beta`, `₱5,118,897.00`, `CHAIN VERIFIED (10/10)`, switch Role (`Punong Barangay` → `Barangay Treasurer`), and search `"calamity expiring"`.
2. **`/vouchers`** — Show `DV-2026-014` (Laptop, `₱80,000`) starting **`PASS`**. Click **`Amend BL-CO-01`**, cut to **`₱65,000`**, and watch it flip immediately to **`STALE & OVERDRAFT`**.
3. **`/intake`** — Click **`Bulletin Board Photo w/ Citizen PII`** to show RA 10173 scrubbing (`[REDACTED_PERSON]`, `[REDACTED_PHONE]`, `[REDACTED_CASE_ID]`), then try **`Paste from Google Sheets (TSV)`**.
4. **`/ledger`** — Show `SUPP-ORD-01-V2` auto-selected in the **`v1 vs v2` Diff**. Click **`Simulate Unlogged Tamper`** → **`TAMPER DETECTED`** → **`Restore Original Record`**.
5. **`/assistant`** — Ask *"Check kon naa bay stale o overdraft nga disbursement voucher."* in Bisaya to show the **`get_voucher_checks`** live Function Calling pill, then show **Google Docs Drafter** & **Workspace Sync**.
6. **`/brief`** — Toggle **`Bisaya (CDO)`**, click **`Copy for Google Docs`**, and download the **`1-Page PDF`**. Toggle **`Offline`** in the top bar anytime to prove venue Wi-Fi resilience!
7. Click **`Reset`** in the top bar to restore the clean baseline state.

---

## 9. Version History & Roadmap

| Version | Status | Highlights |
| :--- | :--- | :--- |
| `v0.1.0-alpha` | Done | Core 4-pillar MVP: SQLite ledger, SHA-256 chain, 8-rule engine, RA 10173 scrubber, PDF brief |
| `v0.2.0-beta` | Done | Live `gemini-3.5-flash-lite` cascade, Function Calling Copilot, `gemini-embedding-001` search, Bisaya/Tagalog briefs, Google Docs/Sheets/Calendar/Drive hub, Role Switcher, dev RSC fix |
| `v0.3.0-beta` | Done | Hybrid Firebase SDK (`Firestore` hash-keyed AI cache & mirror, RA 10173-gated `Storage` Evidence Vault + local fallback, non-PII `Analytics`), ready-to-paste `firebase/*.rules`, live `Cache HIT/MISS` badges |
| **`v0.4.0-beta`** | **Current** | **Material Design 3 Civic Teal redesign (`--md-sys-color-*`), Expanded Navigation Rail & Extended FAB, High-Contrast Mode toggle, `Roboto` + `JetBrains Mono`, Taste / Operational AI / Deslop cleanup** |
| `v0.5.0-beta` | Planned (Months 1–2) | Single-barangay shadow pilot in CDO + Google Apps Script Friday auto-sync |
| `v0.6.0-beta` | Planned (Months 3–6) | USTP CDObites TBI incubation, OAuth Drive backup, Gmail/Chat digests |
| `v1.0.0` | Planned (Months 7–12) | Clustered rollout across all 80 Cagayan de Oro barangays via LNB & DILG Region X |

Full details: [`CHANGELOG.md`](./CHANGELOG.md)

---

## 10. Deploy to Vercel

1. Import `https://github.com/JRSstuff/BaranggayForeSight` in [Vercel](https://vercel.com).
2. Add optional environment variable `GEMINI_API_KEY` (never commit `.env.local`).
3. Deploy — on Vercel, SQLite automatically uses `/tmp/barangayforesight.db` and re-seeds cleanly on cold start.

*(Note: Because Vercel serverless storage is ephemeral, production barangay pilots use persistent local SQLite at the barangay hall or managed PostgreSQL sync planned for `v0.4.0-beta`.)*

---

## 11. Data Privacy & Security Notice (RA 10173)

- Zero real citizen names, official personal names, phone numbers, emails, or real court case IDs exist in this repository.
- API keys belong exclusively in `.env.local` (gitignored) or deployment environment variables — never in source code.
- BarangayForesight is strictly an **advisory, tamper-evident decision-support tool** — say *"tamper-evident"* (not *"100% tamper-proof"*) and *"blockchain-like, no crypto"*.

---

<p align="center">
  Built with care by <strong>Team Pew Pew</strong> · University of Science and Technology of Southern Philippines (USTP) · INNOVATEHACK+ 2.0
</p>
