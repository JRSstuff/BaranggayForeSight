# BarangayForesight — Revised Proposal Notes, Checklist & Slide Outline

Actionable, line-by-line revisions for [`INNOVATEHACK_2.0_Project_Proposal_BarangayForesight.docx`](file:///c:/Users/BeboyPC/Downloads/innovatehack/INNOVATEHACK_2.0_Project_Proposal_BarangayForesight.docx) and [`BarangayForesight_Team_Briefing.docx`](file:///c:/Users/BeboyPC/Downloads/innovatehack/BarangayForesight_Team_Briefing.docx), anchored in our 31-photo CDO field audit and the working Next.js 15 MVP.

> [!NOTE]
> Originals (`.docx` and `.jpg`) are **never modified** by these notes. Apply edits manually to your master Google Doc before exporting the final submission PDF.

---

## 1. Critical Fixes in `BarangayForesight_Team_Briefing.docx`

| Location | Issue Found | Exact Fix Required |
| :--- | :--- | :--- |
| **Page 1 · Section 1** | Mentions an informal interviewee nickname. | Replace with **"field consultations with barangay administrative personnel"** to comply strictly with RA 10173 and avoid identifying private individuals. |
| **Page 3 · Section 7** | **Garbled / broken Google Doc link:** `https://docs.google.com/document/d/1eRKOtnThGOATnCtdbdwzbAc3E0B2uSlkPCrgiVflbc/edit?tab=t.6jhvo26707c8#heading=h.gi7n6vvxndwu` — contains a corrupted replacement character (``) immediately after `1eRKOtnT`, breaking click-through navigation. | Open the master Google Doc in a browser, click **Share → Copy link**, and paste the clean ASCII URL directly back into Section 7 (verifying there is no `` or broken character). |

---

## 2. Section-by-Section Revisions for `INNOVATEHACK_2.0_Project_Proposal_BarangayForesight.docx`

### Section 1 · Project & Team Details (Page 1)
- **Replace placeholder team roster slots** (`[Student Name 2/3/4]`, `[email2/3/4@student.ustp.edu.ph]`) with the 4 confirmed **Team Pew Pew** members (USTP):
  - **Lead / Member 1:** Danlord Farell A. Soriano — Integration, Pitch & Demo Flow *(verify/insert official `@student.ustp.edu.ph` email)*
  - **Member 2:** Justine Roy P. Salvador — Frontend / UI *(verify/insert official `@student.ustp.edu.ph` email)*
  - **Member 3:** John Kurt D. Montero — Backend / DB & Hashing *(verify/insert official `@student.ustp.edu.ph` email)*
  - **Member 4:** Shawn Michael Hitalada — AI / PDF Export *(verify/insert official `@student.ustp.edu.ph` email)*
- **Title tweak (optional tightening):** Keep *"BarangayForesight: Tamper-Evident Administrative Decision-Support & Early Warning System for Barangay Governance"* — already properly calibrated as `"Tamper-Evident"` and `"Decision-Support"`.

### Section 2 · Problem Statement & Community Need (Pages 1–2)
- **Anchor in concrete anonymized CDO field evidence** instead of generic statements! Insert a short *"Validated Field Findings (Anonymized, CY 2026 — Barangay No. 1, CDO; 31 Source Documents)"* callout box citing:
  1. **Mid-year Treasurer & OIC turnover** between Nov 2025 budget prep (*Outgoing Treasurer*) and Jan–Oct 2026 filings (*Incoming Treasurer* + Q2 *OIC Kagawad*).
  2. **Cross-document arithmetic/print errors:** Summary sheet misprinting **`₱80,000`** (CO subtotal) instead of **`₱5,118,897`**; Form 2 Calamity Fund breakdown **off by ₱1** (`₱76,783 + ₱179,161 = ₱255,944` vs. `₱255,945`); `"10% SK Fund"` mislabeled `"10% Sangguniang Barangay"`.
  3. **Stale copy-paste Annex 7 BFR:** Submitted **4 times** (Feb, Apr, Jul/Sep, Oct) with identical budget projections and **0% populated Section D (Expenditures)** — despite Q1–Q3 BFDP checklists marking `9/9 Posted`.
  4. **PGCA account code drift:** Code `401-01-010` duplicated across 4 revenue lines; Stall Rental (`₱790,369`) shifted into `"Grants and Donation in Cash"` (`403-02-010`); RPT Equal Sharing (`₱750,000`) mapped to `"Tax on Business"`.
  5. **20% Development Fund disclosure drift:** Project C (`₱100,000`) duplicates `"Improvement/Rehabilitation of Multipurpose"` instead of `"Construction of Multipurpose Outpost"` (Ordinance No. 04).
  6. **BDRRMF under-utilization & 5-year reversion risk:** Only **`₱4,800` (3% of 70% current DRR)** utilized out of `₱812,789` available; `₱582,429` in Special Trust Fund including **Year-5 (2020) `₱3,800`** nearing mandatory reversion; BDRRMFIP 2025/2026 & Inventory marked **PENDING** as of June 2026.
  7. **RA 10173 bulletin board privacy exposure:** Judicial auction notice displaying a private citizen's name and criminal case number pinned directly over financial postings.
- **Tighten broad phrasing:**
  - *Before:* `"routinely face debilitating administrative friction, document loss, and prolonged processing delays."`
  - *After:* `"frequently experience administrative handoff delays, copy-paste drift, and post-mortem audit corrections due to fragmented, manual records."`
- **Add role-safe attribution note:** Explicitly state that all field findings are anonymized per **RA 10173** and frame errors as structural process friction rather than misconduct.

### Section 3 · Proposed Solution & Value Proposition (Pages 2–3)
- **Calibrate `"immutable"` claim (Page 3, Item 2):**
  - *Before:* `"This ensures a transparent, immutable historical audit trail without complex blockchain or cryptocurrency."`
  - *After:* `"This ensures a transparent, **tamper-evident** historical audit trail — any post-hoc edit triggers an immediate SHA-256 hash mismatch and broken chain link — without complex blockchain or cryptocurrency."`
- **Tighten `"Neutral Connector"` wording:** Clarify *"without replacing existing paperwork or acting as a gatekeeper"* and emphasize **"decision-support radar, not an ERP or approval engine."**
- **Add exact MVP route mapping** in the hackathon deliverables bullet list: `/` (Radar Dashboard), `/vouchers` (Budget vs. Voucher live check), `/intake` (RA 10173 PII scrubber + Gemini OCR), `/ledger` (SHA-256 verify + simulate tamper/restore), `/brief` (Offline-capable 1-page PDF session brief).
- **Add explicit RA 10173 PII Scrubber** to MVP Scope (currently buried in Section 6; it's a flagship differentiator proven by Finding #7!).

### Section 4 · Technical Architecture & AI Integration (Pages 3–4)
- **Align tech stack with actual built MVP** (remove unbuilt alternatives so judges see engineering honesty):
  - *Before:* `"Next.js (React), Tailwind CSS, and shadcn/ui"` → *After:* **`Next.js 15 (App Router, React 19), Tailwind CSS v4, Lucide React`**.
  - *Before:* `"Node.js / Python FastAPI with SQLite (local offline) and PostgreSQL (central cloud sync), utilizing Prisma ORM"` → *After:* **`Next.js Route Handlers (Node 24 built-in node:sqlite, zero native C++ bindings)`** for the offline-first MVP; note **PostgreSQL + multi-tenant sync** strictly under *Phase 2/3 roadmap*.
  - *Before:* `"Google Gemini API (google-genai SDK), Canvas/PDFKit"` → *After:* **`Gemini 2.5 Flash via official @google/genai SDK` (with `zod` schema validation) and `pdf-lib`** for deterministic 1-page Executive Session Brief PDF generation.
- **Explicitly state AI guardrail & fallback mode:** Mention exact dual mode (`GEMINI_FLASH` vs. `OFFLINE_DETERMINISTIC`), noting that Gemini never modifies ledger balances, computes hashes, or makes approval decisions.
- **Tighten `"runs strictly in the browser and local SQLite"`** → clarify `"runs locally on the barangay workstation using Next.js server routes backed by a local node:sqlite file (no external internet required)."*

### Section 5 · Metrics for Success & Post-Hackathon Viability (Pages 4–5)
- **Calibrate overly absolute claims:**
  - *Before:* `"100% early detection of mathematical overages and altered line items"`
  - *After:* **`"100% deterministic detection on configured rule test cases (arithmetic drift, stale budget versions, overdrafts, and duplicate Annex 7 hashes) verified via automated unit tests and pilot validation"`** — much more defensible to technical judges!
  - *Before:* `"from an average of 45 minutes ... to under 15 seconds"` → mark clearly as **`"(target benchmark to be baselined during Phase 1 shadow pilot)"`** unless citing a timed interview log.
- **Replace vague "preliminary research" wording** with your verified **31-photo Barangay No. 1, CDO field audit** (role-redacted per RA 10173), while retaining **Oro-TIPC** context if team confirms accuracy.
- **Add concrete Phase 1–3 partner checkpoints:** *1-barangay shadow pilot → USTP CDObites TBI + DOST Startup Grants (FASTRAC / PAPI) → Liga ng mga Barangay (LNB) CDO Chapter → City Government (CMISO & City Budget Office) across 80 barangays.*
- **Add brief sustainability line:** Open/low-cost civic SaaS or LGU annual subscription model (after non-dilutive TBI/DOST runway).

### Section 6 · Execution Risks & Mitigations (Pages 5–6)
- **Strengthen Risk 3 (New — Human Framing / Adoption Resistance):** Add *"Risk 3: Perceived Surveillance / Blame by Officials"* → *"Mitigation: Frame strictly as a supportive, parallel early-warning radar that protects officers from honest clerical errors and turnover loss — never as a punitive corruption monitor."*
- **Strengthen Data Privacy (RA 10173):** Explicitly reference the **built-in pre-AI PII Scrubber** (`PHONE`, `EMAIL`, `CASE_ID`, `PERSON_NAME` → `[REDACTED_*]`) motivated by the real bulletin board judicial notice finding.
- **Verify wording:** Remove any remaining claim of `"guarantees data integrity"` → replace with `"provides cryptographic tamper-evidence for version lineage"`.

---

## 3. Two-Day Hackathon Execution Checklist

### Day 1 — Build & Grounding
- [ ] **Danlord (Lead):** Finalize master Google Doc edits from Section 2 above; replace roster placeholders + emails; fix garbled link in Team Briefing; lock anonymized CY 2026 seed figures (`₱5,118,897`, `BL-CO-01` = `₱80,000`, `DV-2026-014`).
- [ ] **John Kurt (Backend/DB):** Complete `node:sqlite` schema, chained SHA-256 hashing (`previousHash`, `contentHash`), verify/tamper/restore endpoints, deterministic voucher & statutory rule engine, and unit tests (`vitest`).
- [ ] **Justine Roy (Frontend/UI):** Build polished, projector-readable views for `/`, `/vouchers`, `/intake`, `/ledger`, and `/brief` with unmistakable GREEN/RED state flips, Turnover Timeline, and BDRRMF risk panel.
- [ ] **Shawn Michael (AI/PDF):** Integrate `@google/genai` (Gemini 2.5 Flash) OCR with pre-AI RA 10173 PII scrubber, Zod schema validation, offline deterministic fallback toggle, and 1-page `pdf-lib` Executive Brief export.
- [ ] **End-of-Day 1 Checkpoint:** Full happy-path flow runs end-to-end locally with zero console errors and zero real PII.

### Day 2 — Polish, Rehearsal & Freeze
- [ ] **Code & Seed Freeze (4 hrs before pitch):** Run `npm run lint`, `npm run build`, and `vitest` tests; verify fresh DB reset script; test both online (`GEMINI_API_KEY` set) and offline (key unset / toggle ON) modes.
- [ ] **Deploy Verification:** Push clean repo (NO `.jpg` field photos, NO `.env`, NO real names) to GitHub + deploy Vercel preview; verify `/tmp/barangayforesight.db` behavior.
- [ ] **Privacy Scan:** Confirm zero real names, phones, emails, or case numbers across repo, slides, and demo inputs.
- [ ] **Slide Deck Assembly:** Finalize 10-slide deck per outline below; export backup PDF.
- [ ] **Rehearsals (3 full runs):** Time 5-minute pitch + 90-second live demo choreography; drill all 10 Q&A answers across teammates; prepare backup screenshots/PDF in case venue Wi-Fi drops.

---

## 4. 10-Slide Deck Outline

| Slide # | Slide Title | Key Visual | Core Talking Point | Time |
| :-: | :--- | :--- | :--- | :---: |
| **1** | **BarangayForesight** | Clean logo, Team Pew Pew, UN SDG 16 badge, one-line pitch | Parallel, tamper-evident decision-support radar for barangay halls — never a gatekeeper. | 0:15 |
| **2** | **What We Found in Real CDO Fieldwork** | 4 bold stat cards (anonymized): `₱80K vs ₱5.12M`, `4x Blank Sec. D`, `3% BDRRMF`, `PII on Board` | 31 real CY 2026 documents marked `"9/9 Posted"` still hid major reconciliation and privacy flaws. | 0:35 |
| **3** | **The Root Cause (5 Whys & Turnover)** | Visual flow: *Treasurer leaves → OIC signs → Siloed Excel/Logbooks → Late audit flags* | Institutional memory breaks on turnover — not malice, fragmented paper silos. | 0:25 |
| **4** | **Why Excel & Heavy ERPs Both Fail** | 3-column comparison matrix (Excel vs. ERP vs. BarangayForesight) | Excel has no lineage/alerts; ERPs are costly, online-only, and get abandoned. | 0:20 |
| **5** | **Our Parallel Radar: 4 Core Capabilities** | Clean 4-card architecture diagram (`/intake` → `/ledger` → `/vouchers` → `/brief`) | Runs alongside daily paperwork; SHA-256 tamper-evidence with **no crypto/blockchain**. | 0:30 |
| **6** | **Responsible AI + RA 10173 Privacy** | Pipeline graphic: *Photo/Text → Local PII Scrubber → Gemini 2.5 Flash JSON → Deterministic Rules* | Gemini parses & drafts only — never approves, blocks, or sees unredacted citizen PII. | 0:30 |
| **7** | **Live Demo Cue (90 Seconds)** | Minimalist checkpoint card (`/` → `/vouchers` → `/intake` → `/ledger` → `/brief`) | Switch live to browser for the 90-second choreography (backup screenshots ready). | 1:30 |
| **8** | **Field Proof Matrix** | Compact table mapping all 7 real CDO anomalies → exact statutory ref → live MVP rule | Every alert in our app maps directly to real Philippine law & field evidence. | 0:20 |
| **9** | **Impact, Viability & 80-Barangay Roadmap** | 3-step timeline: *1-Brgy Shadow Pilot → USTP CDObites + DOST Grants → LNB & 80 CDO Barangays* | Realistic, zero-disruption adoption path tied to UN SDG 16.6 & 16.10. | 0:20 |
| **10** | **Team Pew Pew & Call to Action** | 4 team cards with roles + repo/QR link + `"Shadow Pilot Partner Wanted"` ask | Ready to pilot with 1 CDO barangay tomorrow. Thank you — Q&A! | 0:15 |
