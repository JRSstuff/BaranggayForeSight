# BarangayForesight — Pitch & Defense Playbook

**Team Pew Pew** · INNOVATEHACK+ 2.0 · Category: **Sustainability (UN SDG 16)**  
**One-Sentence Pitch:** *BarangayForesight connects a barangay's existing records in parallel, keeps a tamper-evident SHA-256 history of every revision, and warns officials before budgets drift or expire — without ever blocking daily signing.*

---

## 1. 5-Minute Pitch Script (Timed Beats)

> **Voice & Pacing Tip:** Speak calmly like a civic systems engineer who *actually visited* a barangay hall — not a startup cliché generator. Pause 1 second after numbers. Never accuse officials of corruption; emphasize **turnover friction and manual overload**.

### Beat 1 · Opening Hook — Real Fieldwork (0:00 – 0:35)
*"Last season, we audited 31 real public financial documents from a barangay here in Cagayan de Oro — CY 2026 budget: ₱5.12 million. Everything was stamped. Everything was signed. The disclosure checklist even said **9 out of 9 posted**.  
Yet sitting in plain sight on those signed sheets: the Summary printed a total budget of **₱80,000** instead of **₱5.12 million** — someone copied the laptop line into the total. The financial report was submitted **four times** with a completely **blank expenditures section**. Only **3%** of the active disaster fund had been used, with Year-5 funds nearing mandatory reversion. And a **court auction notice with a citizen's name** was pinned right over the financial board."*

### Beat 2 · The Problem & 5 Whys (0:35 – 1:25)
*"Why did that happen? Not because officials don't care — because barangay halls run on fragmented silos. The Secretary keeps resolutions. The Treasurer keeps budgets and vouchers. The BAC keeps purchase requests.  
And during our fieldwork, the **Treasurer changed between November budget prep and January execution**, and an **OIC Kagawad signed Q2 filings**.  
Every turnover breaks institutional memory. When the root cause is invisible across separate logbooks and Excel files, errors aren't caught before signing — they're caught months later as audit disallowances or stalled community projects."*

### Beat 3 · Why Spreadsheets & Heavy ERPs Fail (1:25 – 2:00)
*"Two extremes exist today, and both fail barangay halls. Offline Excel sheets have **no version history, no cross-office link, and no early warning**. On the other end, heavy municipal ERPs cost too much, require reliable internet and IT staff, and force busy officers to relearn accounting from scratch — so they get ignored after a month."*

### Beat 4 · The Parallel Radar Solution (2:00 – 2:45)
*"That's why we built **BarangayForesight** around one design rule: **it is a radar, never a gatekeeper**. It runs in parallel with daily paperwork and never blocks desk signing.  
Four core capabilities:  
1. **Neutral Connector (`/intake`)** — drop in spreadsheets or photos of signed papers; we scrub PII locally first under RA 10173.  
2. **Tamper-Evident Version Ledger (`/ledger`)** — every revision gets a chained SHA-256 digital fingerprint, role stamp, and one-click Verify. No crypto, no public blockchain.  
3. **Budget vs. Voucher Cross-Checker (`/vouchers`)** — when a budget line changes, any pending voucher citing the old version immediately lights up as stale or over-budget.  
4. **1-Page Executive Brief (`/brief`)** — a 2-minute summary PDF answering: What is happening? What might happen next? What should we do now?"*

### Beat 5 · Google AI Studio & Google Workspace Harness (2:45 – 3:25)
*"We integrate **Google AI Studio (`gemini-3.5-flash-lite` cascade + `gemini-embedding-001`)** directly into everyday **Google Workspace** habits — zero web-search hallucinations, zero ungrounded guesses.  
- On `/intake`, **Vision OCR** extracts messy scanned forms and pasted Google Sheets rows into Zod-validated JSON — after local RA 10173 PII scrubbing.  
- On `/assistant`, our **Function Calling Copilot** queries live SQLite tables across 5 read-only tools — showing every tool executed and every citation — paired with **3072-dim semantic ledger search**.  
- On `/brief`, council summaries switch instantaneously between **English, Bisaya (CDO), and Tagalog**, with **1-click export to Google Docs, formula-ready Sheets CSV, Google Calendar statutory deadlines (`.ics`), and a SHA-256 Drive archive manifest**.  
Crucial guardrail: **Gemini never decides, approves, or blocks a voucher.** All arithmetic checks and hash verifications are 100% deterministic code — and offline mode keeps every workflow running locally."*

### Beat 6 · Live Demo Handoff (3:25 – 4:55 -> Or Dedicated 90s Slot)
*(Run the exact 90-second choreography in Section 2 below.)*

### Beat 7 · Impact, SDG 16 & Closing Roadmap (4:55 – 5:00 / Wrap)
*"Every anomaly from our 31-photo CDO audit maps directly to a rule already running in this MVP.  
Starting with a **zero-disruption shadow pilot in 1 CDO barangay**, we'll incubate under **USTP CDObites TBI**, pursue **DOST startup grants**, partner with the **Liga ng mga Barangay CDO**, and scale toward all **80 barangays** — turning reactive paper audits into resilient, transparent governance aligned with **UN SDG 16**.  
We are Team Pew Pew. Thank you."*

*(Tip: If judges allocate 5 minutes for pitch + Q&A separate from demo, trim Beat 6 inside the 5 minutes and run Section 2 immediately when prompted. If pitch includes demo inside 5 minutes, keep Beats 1–5 tight at 3:00, live demo at 1:30, Beat 7 at 0:30.)*

---

## 2. 90-Second Live Demo Choreography

**Pre-Demo State Checklist (1 minute before stepping on stage):**
- Server running locally (or deployed Vercel preview) with freshly seeded CY 2026 anonymized database (`BL-CO-01` = `₱80,000`, `DV-2026-014` = `PASS` / GREEN, ledger chain = valid).
- Browser zoom set to `110%`–`125%` so table figures and badges are readable from the back row.
- One-click sample doc buttons on `/intake` ready (`Canvass Sheet Photo`, `Stale Annex 7 BFR`, and `Bulletin Board Photo w/ Citizen PII` — synthetic dummy data for safe RA 10173 scrubbing!).
- Backup tab open with a screenshot / PDF fallback in case venue Wi-Fi stalls.

| Time | Route | Live Action on Screen | What the Presenter Says | Expected Visual Payoff |
| :---: | :---: | :--- | :--- | :--- |
| **0:00 – 0:15** | **`/`** | Scroll briefly past Role Perspective Strip, Quick Semantic Search, KPI strip, statutory gauges, Turnover Timeline, and BDRRMF 3% / Year-5 alert (note subtle `Draft Docs Memo` button on each alert). | *"This is our anonymized CY 2026 dataset modeled on real CDO fieldwork — ₱5.12M enacted budget. Every red alert you see mirrors a real anomaly: duplicate PGCA code `401-01-010`, stale Annex 7 with blank expenditures, 3% BDRRMF utilization, and a ₱1 Calamity Fund drift."* | Clean civic radar UI; instant credibility with real Philippine barangay numbers. |
| **0:15 – 0:38** | **`/vouchers`** | Point to `DV-2026-014` showing **GREEN (`PASS`)** against `BL-CO-01` (Capital Outlay — Laptop, `₱80,000`). **Amend `BL-CO-01` from `₱80,000` to `₱65,000`** and save. | *"Watch what happens when a budget shifts during the year. Right now `DV-2026-014` passes against `BL-CO-01` at ₱80,000. Let's simulate a council amendment cutting `BL-CO-01` to ₱65,000... Instantly, **without blocking anyone**, `DV-2026-014` flips from GREEN to RED — flagging both **STALE** version reference and **OVERDRAFT** before a check is ever signed."* | **Wow Moment #1:** Immediate `PASS` → `STALE_AND_OVERDRAFT` flip with clear reason chips and bumped budget version. |
| **0:38 – 0:55** | **`/intake`** | Click **Bulletin Board Photo w/ Citizen PII** (or **Paste from Google Sheets**) and click **Extract & Scrub PII**. | *"Next, our neutral intake. Remember that court notice pinned over the financial board? Before anything touches **Gemini 3.5 Flash-Lite**, our **RA 10173 PII Scrubber** strips phone numbers, emails, case IDs, and names locally — then extracts clean structured JSON into our ledger."* | **Wow Moment #2:** Highlighted `[REDACTED_*]` tokens side-by-side with typed JSON extraction (`aiMode`: Gemini Live or Offline Deterministic). |
| **0:55 – 1:10** | **`/ledger`** | Click **Verify Chain** (all green). Click **Simulate Tamper** → **Verify Chain** again (turns red, showing SHA-256 mismatch) → **Restore**. | *"If someone silently alters a row after a turnover, click Verify — **immediate SHA-256 hash mismatch and broken chain link**. Restore it, and lineage is intact. Tamper-evident, zero crypto."* | **Wow Moment #3:** Green → Red hash mismatch diff → Restored Green. |
| **1:10 – 1:20** | **`/assistant`** | Switch top-bar role if desired, ask a Bisaya/English ledger question (show `toolsUsed` pills), preview a **Google Docs** correction memo, and flash **Sheets / Calendar / Drive** sync tab. | *"Need answers fast? Our **Function Calling Copilot** calls live SQLite tools and cites exact rows — no hallucinations. One click drafts a formal **Google Docs memo**, exports formula-ready **Sheets CSV**, or adds **statutory Calendar deadlines**."* | **Wow Moment #4:** Live `toolsUsed` chips + `Copy for Google Docs` + `.ics`/`.csv` actions. |
| **1:20 – 1:30** | **`/brief`** | Switch language **English → Bisaya (CDO)**, toggle **Offline Mode** ON, and click **Download PDF** (or **Copy for Google Docs**). | *"Wi-Fi drops? Flip Offline Mode on — our brief falls back cleanly to deterministic **English, Bisaya, or Tagalog** synthesis and exports a 1-page printable PDF for council day."* | Instant `OFFLINE_DETERMINISTIC` Bisaya/English brief + real downloadable 1-page PDF (`pdf-lib`). |

---

## 3. Marketing & Positioning

### Elevator Pitches
- **15-second:** *BarangayForesight is an offline-first, tamper-evident early-warning radar that helps barangay halls catch stale budgets, blank reports, and turnover errors before COA does — without blocking daily signing.*
- **30-second:** *Built from a real 31-document audit in Cagayan de Oro, BarangayForesight connects existing records across the Secretary, Treasurer, and BAC, applies chained SHA-256 version hashes, layers a **Google AI Studio (`gemini-3.5-flash-lite` + `gemini-embedding-001`) Function Calling Copilot** and **Google Workspace sync (Docs, Sheets, Calendar, Drive)**, supports **English, Bisaya (CDO), and Tagalog** briefs, and scrubs citizen PII under RA 10173.*

### Value Proposition by Persona

| Persona | Daily Pain Point | BarangayForesight Value Prop (Role-Switched Workspace) |
| :--- | :--- | :--- |
| **Barangay Treasurer** | Inherits loose folders during turnover; blamed later for ₱1 rounding drifts, PGCA code typos, or stale vouchers. | Role-tuned **Reconciliation View**, formula-ready **Google Sheets CSV exports**, automated Annex 7 / BDRRMF checks, and verifiable handover lineage. |
| **Barangay Secretary** | Tracks high volumes of resolutions, ordinances, BFDP checklists, and incoming notices across disconnected offices. | One searchable register (**Semantic Ledger Search**), **Google Docs official memo/ordinance drafter**, **Google Calendar statutory deadlines (`.ics`)**, and RA 10173 PII scrubbing. |
| **BAC & Committee Chairs** | Prepares Purchase Requests and canvass sheets without real-time visibility into updated budget line ceilings. | Sees immediately if a line item was amended before routing procurement paperwork, plus `Paste from Google Sheets` intake and `COA Pre-Audit Memo` drafting. |
| **Punong Barangay & Council** | Must sign vouchers and ordinances fast without a consolidated risk view before council sessions. | Plain-language **1-Page Executive Session Brief** in **English, Bisaya (CDO), or Tagalog**, plus a **Function Calling Copilot** citing live SQLite rows on demand. |
| **DILG / City Budget Office** | Receives `"9/9 Posted"` checklists hiding blank Annex 7 sections, mismatched 20% DF titles, or expiring BDRRMF funds. | Moves oversight from *surface-level presence checks* to *reconciled, verifiable fiscal readiness* with **SHA-256 Google Drive backup manifests**. |

### Competitive Positioning Matrix

| Capability | Paper Logbooks & Offline Excel | Heavy Commercial / Gov ERP | Public Blockchain Apps | **BarangayForesight** |
| :--- | :---: | :---: | :---: | :---: |
| Fits existing daily habits (no blocking) | Yes | No (forces cutover) | No | **Yes (Parallel Radar)** |
| Works 100% offline in barangay halls | Yes | Rarely | No | **Yes (`node:sqlite` + fallback)** |
| Cross-office stale-budget alerts | No | Yes | No | **Yes (Deterministic rules)** |
| Tamper-evident version history | No | Partial | Yes (overkill) | **Yes (Chained SHA-256, no crypto)** |
| PII scrubbing (RA 10173) before AI | N/A | Manual | Risky (immutable PII) | **Yes (Pre-AI scrubber)** |
| Cost & IT overhead for a barangay | Low | High | High | **Lightweight / Minimal** |

### UN SDG 16 Alignment
- **SDG 16.6 — Develop effective, accountable and transparent institutions at all levels:** Replaces fragmented paper trails with tamper-evident lineage, catches blank/stale Annex 7 filings, and prevents accidental BDRRMF reversion.
- **SDG 16.10 — Ensure public access to information and protect fundamental freedoms:** Improves the *accuracy* of Barangay Full Disclosure Policy postings while removing exposed citizen PII from public bulletin boards (RA 10173).

---

## 4. Go-to-Market Roadmap

| Phase | Timeline | Milestone & Key Partners | Proof Gate / Success Metric |
| :--- | :--- | :--- | :--- |
| **Phase 1: Shadow Pilot** | Months 1–2 | Partner with **1 volunteer CDO barangay** (e.g., Barangay No. 1 or neighbor) running BarangayForesight **strictly in parallel** alongside existing Excel/paper processes. | Zero minutes of operational stoppage; intake of real templates in <15 min/week; incoming/outgoing staff trace project lineage in <1 working day. |
| **Phase 2: Incubation & Grant Funding** | Months 3–6 | Incubate at **USTP CDObites TBI**; apply for **DOST Startup Grants** (FASTRAC / PAPI / Startup Grant Fund); pitch clustered pilot to **Liga ng mga Barangay (LNB) — CDO Chapter**; align templates with **DILG Region X**. | Hardened multi-tenant cloud sync (PostgreSQL migration from single-file SQLite), role-based access, and validated audit-check library across 5–10 barangays. |
| **Phase 3: City-Wide Scale** | Months 7–12 | Coordinate with **CDO City Government** (CMISO & City Budget Office) to deploy across all **80 barangays** in Cagayan de Oro as a lightweight grassroots feeder layer. | City-wide BDRRMF utilization visibility, automated BFDP/Annex 7 completeness flags, and standardized PGCA validation before submission to City Accounting. |

---

## 5. 10 Tough Judge Q&A Answers

**1. "Why didn't you just use blockchain?"**
> *"Because barangays don't need cryptocurrency, gas fees, or public ledgers — and under RA 10173, accidentally writing citizen PII to an immutable public blockchain is a legal nightmare. A private, chained **SHA-256 hash ledger** gives us exact mathematical tamper-evidence (`storedHash` vs. `recomputedHash` + `previousHash` chain link) in standard Node.js, offline, at zero cost."*

**2. "What if the barangay hall has no internet?"**
> *"Our core runs **100% locally offline** on Node 24's built-in `node:sqlite`. Logging documents, SHA-256 hashing, chain verification, voucher cross-checks, and the deterministic 1-page Executive Brief PDF all work with zero internet. You can literally watch us toggle Offline Mode on `/brief` — Gemini AI simply enriches OCR and narrative polish when connectivity is available."*

**3. "Isn't this accusing barangay officials of corruption?"**
> *"Never — and we intentionally avoid that framing. Our fieldwork proved the opposite: overworked treasurers change mid-year, OICs step in, and Word/Excel templates get copied forward under tight deadlines. BarangayForesight **protects honest officials** from accidentally signing stale drafts, blank reports, or ₱1 math errors."*

**4. "How do you stop Gemini from hallucinating budget numbers?"**
> *"Strict grounding + separation of duties. We **intentionally disable open web-search grounding** and wire **`gemini-3.5-flash-lite`** strictly to **5 read-only SQLite Function Calling tools** (`get_budget_summary`, `get_voucher_checks`, `get_active_alerts`, `verify_ledger_integrity`, `get_bdrrmf_and_bfdp_status`) plus **`gemini-embedding-001`** semantic search over verified ledger records. Every answer shows the exact `toolsUsed` pills and citations. Gemini never performs ledger math, never computes hashes, and never approves or blocks a voucher."*

**5. "Why won't barangay staff just ignore another software tool?"**
> *"Because we don't ask them to abandon Excel or stop signing paper. **Zero cutover, zero double-encoding.** They snap a photo or drop an existing sheet once, get immediate payoff — like spotting a typo before City Accounting sends the folder back — and the Punong Barangay gets a 1-page brief without chasing three desks."*

**6. "How do you comply with RA 10173 (Data Privacy Act of 2012)?"**
> *"Three layers: (1) our hackathon demo and docs contain **zero real names, phones, emails, or case numbers** — strict role labels only; (2) our `/intake` **PII Scrubber** automatically detects and redacts `PHONE`, `EMAIL`, `CASE_ID`, and `PERSON_NAME` tokens **before** any text touches Gemini; and (3) only aggregated administrative metadata is kept in the audit ledger."*

**7. "What's actually real vs. mocked in this demo?"**
> *"All core tech is **100% real and working**: real `node:sqlite` database, real chained SHA-256 hashing and tamper detection, real voucher-to-budget cross-check engine, real RA 10173 regex/pattern scrubber, real `pdf-lib` 1-page PDF export, real `@google/genai` **Gemini 3.5 Flash-Lite** cascade (Vision OCR, Structured JSON, Function Calling Copilot, multilingual briefs, Google Docs HTML drafts), real **`gemini-embedding-001`** semantic search, and real **Sheets CSV / Calendar `.ics` / Drive manifest** exporters — each with full deterministic offline fallbacks. The **dataset** is a faithfully structured, **anonymized seed** modeled after our real 31-photo CDO audit, and the `Simulate Tamper` button intentionally flips a DB row to demonstrate detection."*

**8. "How do you make money / sustain this after the hackathon?"**
> *"We target a **B2G civic SaaS / LGU subscription model** — low-cost per-barangay annual licensing (priced well below barangay IT/office supply budgets) bundled through **City Government / Liga ng mga Barangay** volume agreements, plus an initial non-dilutive runway via **USTP CDObites TBI** and **DOST startup grants** (FASTRAC/PAPI). The offline core can stay open-source for transparency, while multi-barangay city analytics, cloud backup, and onboarding support sustain operations."*

**9. "What happens when a budget is amended mid-year or an OIC signs during a turnover?"**
> *"Every amendment creates a **new version row** linked via `parentId` and `previousHash` — old versions are never overwritten. Vouchers store the exact `citedBudgetVersion` and `citedBudgetHash` they were checked against, so they instantly flag as `STALE` when the ceiling moves. And every record stamps `preparedByRole` / `approvedByRole` (e.g., *OIC Kagawad*), preserving seamless handover visibility."*

**10. "How is this different from DILG/DBM templates or e-SRE?"**
> *"Those tools are **filing formats and periodic compliance reports** — you fill them out *after* the fact, and as our real Annex 7 discovery proved, you can still stamp and submit an identical sheet with a blank expenditures section four times in a row. BarangayForesight is the **continuous internal cross-check layer *before* submission** — linking Ordinance, BBP forms, 20% DF postings, BDRRMF aging, and pending vouchers in real time."*
