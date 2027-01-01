# BarangayForesight marketing and SaaS video script

This document holds the brand rules, core messaging, 75-second SaaS promo video storyboard, and recording checklist for BarangayForesight (`v0.6.1-beta`). Team Pew Pew can use this directly for the INNOVATEHACK+ 2.0 pitch deck, social media clips, and product demo video.

## Brand identity summary

The refined BarangayForesight mark models a stepped-roof barangay hall with twin mint pilasters, sleek vertical slit windows, an open gold civic arch portal, and a four-point compass beacon star under two radar arcs. Every shape uses clean vector geometry so the mark stays sharp from a 16-pixel browser tab icon up to a 2400-pixel video banner.

![BarangayForesight brand identity and color palette](brand-identity-board.png)

### Logo assets and clearspace

Keep clearspace equal to at least one quarter of the squircle width around the logo. Use the light horizontal lockup on stone or white backgrounds, the dark horizontal lockup on dark backgrounds, and the transparent mark on printed letterheads.

| Asset | Purpose | Path |
| --- | --- | --- |
| Primary app mark (SVG) | Web UI, icons, animation | `brand/logo/svg/barangayforesight-mark.svg` |
| Transparent emblem (SVG) | Print letterheads, slide corners | `brand/logo/svg/barangayforesight-mark-transparent.svg` |
| Dark-mode mark (SVG) | Dark slides and video outros | `brand/logo/svg/barangayforesight-mark-dark.svg` |
| Horizontal lockup light (SVG/PNG) | GitHub light mode, docs, web header | `public/brand/logo-horizontal.svg` |
| Horizontal lockup dark (SVG/PNG) | GitHub dark mode, dark video scenes | `public/brand/logo-horizontal-dark.svg` |
| Stacked lockup (SVG/PNG) | Posters, square social avatars | `brand/logo/svg/barangayforesight-stacked.svg` |
| HD video intro plate (1920x1080) | Drop-in intro/outro frame | `brand/logo/png/video-intro-plate-1920x1080.png` |
| 3D Barangay Hall model (GLB) | Orbit and explode transitions | `brand/3d/barangay-hall.glb` |
| Interactive animation studio | Record vector and 3D sequences | `brand/animation-kit/preview.html` |

### Color palette

| Name | Hex | CSS token | Role |
| --- | --- | --- | --- |
| Civic Teal | `#0D5C54` | `--md-sys-color-primary` | Primary buttons, verified borders, trust |
| Mint Container | `#B9EFE6` | `--md-sys-color-primary-container` | Add paper button, intact badges |
| Foresight Gold | `#D99B26` / `#8B5B00` | `--md-sys-color-tertiary` | Portal arch, beacon star, stale warnings |
| Alert Crimson | `#BA1A1A` | `--md-sys-color-error` | Overdrafts and file change alerts |
| Warm Stone | `#F6F7F4` / `#E9ECE6` | `--md-sys-color-surface` | Paper-like canvas and navigation rail |
| Charcoal Ink | `#171D1B` | `--md-sys-color-on-surface` | Body copy, titles, high contrast |

### Typography

- **Roboto** (Bold, Medium, Regular) for plain-language headings, labels, navigation, and printed A4 briefs.
- **JetBrains Mono** with tabular numerals for peso totals (`PHP 5,118,897.00`), voucher codes (`DV-2026-014`), ordinance versions (`v1 to v2`), and verification hashes.

## Core positioning and messaging

### One-line pitch

BarangayForesight catches over-budget vouchers, repeated quarterly reports, and private citizen data before a barangay official signs a check or posts a public board.

### Problem statement

Barangay secretaries, treasurers, and BAC chairs track budgets across separate logbooks and offline spreadsheets. When a treasurer rotates out or the council amends a budget mid-year, offices can sign vouchers against outdated amounts, copy old quarterly reports forward, or accidentally expose citizen details on public bulletin boards.

### Three-question framework

Every meeting brief and pitch slide answers three plain questions.

1. What is happening?
2. What might happen next?
3. What should we do now?

### Copy blocks you can paste

- **GitHub description**: Offline-first financial radar, budget cross-checker, RA 10173 privacy guard, and one-page A4 meeting brief for Philippine barangays.
- **Deck subtitle**: Advisory oversight for barangay halls. Never blocks desk signing. Works offline.
- **Short social caption**: One mid-year budget change can turn a normal voucher into an overdraft. BarangayForesight flags stale vouchers, hides citizen details under RA 10173, and prints a one-page council brief in English, Bisaya, or Tagalog. Built by Team Pew Pew for INNOVATEHACK+ 2.0 (UN SDG 16).

## Rendered 16:9 promo video and local skill

A 16:9 product demo video is ready in this repository. It runs at 1920x1080, 30fps, and 92.66 seconds, built on local hardware with zero paid APIs. It uses an unhurried, story-driven narration at natural speed (`1.04`) with 0.65 to 0.97 second breathing gaps between chapters. Every page transition (`Home -> Budget -> Add paper -> Records -> Assistant -> Brief`) uses a dead-center macro sidebar click and continuous OneTake lateral slide with zero flashing interstitial cards. Three hero metric cards fly out of the logo and land 1:1 into the real Home KPI slots before dissolving into the live dashboard. Every highlight ring is pixel-measured to its exact real card border and fades smoothly in and out. Sound design uses `la-sfx-skill` to synthesize and frame-lock 88 stereo sound cues including 15 mechanical budget-slider ratchet ticks, clicks, camera shutter, OCR scan, redaction snaps, tamper alarms, whooshes, risers, and logo stings.

- **Narrated demo video**: `video/promo-16x9/renders/BarangayForesight-Promo-16x9.mp4` (27.02 MB, 92.66s, H.264 video, 48 kHz AAC stereo audio, 253 shutter-blurred frames).
- **Music-only typography launch video**: `video/promo-music-16x9/renders/BarangayForesight-Music-Promo-16x9.mp4` (20.55 MB, 49.20s, H.264 video, 48 kHz AAC stereo audio, 115 shutter-blurred frames). Analyzed with `librosa` at 84.0 BPM so pure kinetic typography and a unified `#0E1715` dark-charcoal logo reveal (`Barangay` and `Foresight` popping on beats) land before the 1:20 drop, then the real app launches directly on the 1:20 beat drop (22.86s, frame 685). Each feature uses continuous slow pull-out camera drift, staggered card build-ups, and beat-reactive glow accents instead of whole-page bounce, ending with a 6.4-second three-question Council Meeting Brief walkthrough (`01 What is happening?`, `02 What might happen next?`, `03 What should we do now?`, plus Bisaya switch and mobile view) into the dark finale lockup (45.00s, frame 1350) with 54 frame-locked `la-sfx-skill` cues.
- **Contact sheets**: `video/promo-16x9/review/contact-sheet.jpg` and `video/promo-music-16x9/review/contact-sheet.jpg` (36 frames each).
- **Reusable skills**: `.agents/skills/saas-promo-motion/SKILL.md` and local `la-sfx` (`scripts/build_lasfx.py` plus `data/lasfx_cues.json`).
- **Source files**: `video/promo-16x9/script.json`, `video/promo-16x9/index.html`, `video/promo-16x9/assets/`, `video/promo-16x9/scripts/`, and `video/promo-16x9/src/`.

## 75-second SaaS promo video script

Target length: 75 seconds at 1080p, 30fps or 60fps. Use calm background music at low volume under the voiceover.

| Time | Scene | Visual direction | Voiceover | On-screen text | Repo asset |
| --- | --- | --- | --- | --- | --- |
| 0:00 to 0:08 | Hook | Quick pan over stacked barangay paper reports, then cut to warm stone screen with bold text. | "Every quarter, barangay offices juggle budgets, vouchers, and public reports across disconnected spreadsheets. One overlooked edit can stall an entire project." | One overlooked edit can stall a project. | `docs/screenshots/01-radar-overview.png` |
| 0:08 to 0:15 | Brand reveal | Play the 600ms logo build animation on `#F6F7F4` or dark `#0E1715`. Let the compass beacon star pulse once, then transition into the desktop app shell. | "Meet BarangayForesight. A calm financial radar built beside the paper workflows barangays already use." | BarangayForesight. Civic Financial Radar. | `brand/logo/png/video-intro-plate-1920x1080.png` and `brand/animation-kit/preview.html` |
| 0:15 to 0:26 | Home radar | Show Home (`/`). Switch the role selector from Punong Barangay to Barangay Treasurer, then highlight the four key metrics and search bar. | "The captain, treasurer, secretary, and BAC chair see the same verified numbers, whether online or completely offline." | Works online and offline. | `docs/screenshots/01-radar-overview.png` |
| 0:26 to 0:37 | Mid-year budget cut | Open Budget (`/vouchers`). Click Edit laptop budget, lower PHP 80,000 to PHP 65,000, and zoom into `DV-2026-014` flipping to Outdated and over. | "When the council cuts the laptop budget mid-year, BarangayForesight immediately flags pending voucher DV-2026-014 before anyone signs the check." | Cut PHP 80,000 to 65,000. Voucher flagged instantly. | `docs/screenshots/02-vouchers-stale-alert.png` |
| 0:37 to 0:47 | Privacy guard | Open Add paper (`/intake`). Click Court notice and reveal the side-by-side preview hiding names, phone numbers, and case numbers. | "Take a photo or paste a spreadsheet row. Before anything saves or uploads, the privacy guard hides personal citizen details under RA 10173." | Personal details hidden before saving (RA 10173). | `docs/screenshots/03-intake-ra10173-scrubber.png` |
| 0:47 to 0:55 | Tamper check | Open Records (`/ledger`). Click Test tamper to flash the crimson alert, then click Restore to return to All records intact. | "Every saved ordinance and report is locked with a version history. If a file changes outside the app, the check spots it in one click." | One-click file integrity check. | `docs/screenshots/04-ledger-tamper-verify.png` |
| 0:55 to 1:06 | Assistant and A4 brief | Split-screen desktop Assistant in Bisaya (`05`, `06`) sliding into the one-page Brief (`08`) beside a mobile frame (`mobile/06-mobile-brief.png`). | "Ask questions in English, Bisaya, or Tagalog, draft memos fast, and print a complete one-page A4 meeting brief straight from desktop or phone." | English, Bisaya, Tagalog. One-page A4 brief. | `docs/screenshots/05-ai-copilot-workspace.png`, `docs/screenshots/08-session-brief-bisaya.png`, `docs/screenshots/mobile/01-mobile-home.png` |
| 1:06 to 1:15 | Closing CTA | Fade from desktop + mobile side-by-side into the dark horizontal lockup and 3D emblem. Hold final frame for 3 seconds. | "BarangayForesight. Guidance only, never blocks signing, built for transparent local governance. Team Pew Pew, INNOVATEHACK+ 2.0." | Team Pew Pew. USTP. UN SDG 16. | `public/brand/logo-horizontal-dark.svg` and `brand/animation-kit/logo-3d-emblem.svg` |

## Recording checklist

1. Reset sample data first with the top-bar `Reset` button so Home reads `10/10` intact.
2. Press `Ctrl+Shift+R` in a fresh browser window at `1280x720` or `1920x1080` (`100%` zoom) to record the splash animation cleanly.
3. Open `brand/animation-kit/preview.html` in a second tab to capture the animated SVG logo build and 360-degree 3D Barangay Hall rotation.
4. For mobile shots, open browser DevTools device toolbar at `390x844` (2x DPR) and step through the six bottom-bar tabs (`Home`, `Budget`, `Add`, `Records`, `Ask`, `Brief`).
5. Keep each raw screen recording clip at 60fps for smooth speed ramps inside CapCut, DaVinci Resolve, or Premiere Pro.
6. Verify that no `.env.local` keys, real citizen names, or real official names appear in any recorded browser tab.
