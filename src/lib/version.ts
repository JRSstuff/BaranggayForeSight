export const APP_VERSION = "v0.6.2-beta";
export const APP_STAGE = "Beta Prototype";
export const APP_CODENAME = "Barangay 1";
export const APP_RELEASE_DATE = "2027-01-01";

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
    version: "v0.6.2-beta",
    stage: "Beta",
    date: "2027-01-01",
    title: "ChatGPT-style assistant, report highlights, and beta labels",
    highlights: [
      "Redesigned the Assistant Ask tab into a full-width ChatGPT-style conversation with a bottom composer, multi-turn history, welcome prompt cards, and collapsible file search.",
      "Added structured color-coded report highlight cards above assistant replies showing voucher codes, budget status, disaster fund watch, and record integrity.",
      "Added clear inline pill highlighting for voucher references, budget codes, and status labels plus one-click Copy report.",
      "Marked Write memo as Beta testing with a clear notice that templates, custom letterheads, council numbering, and approval sign-off blocks are upcoming.",
      "Added Beta labels on Cloud backup and photo scanning so users know what is still in testing.",
    ],
  },
  {
    version: "v0.6.1-beta",
    stage: "Beta",
    date: "2027-01-01",
    title: "Refined brand identity, mobile UI, and marketing kit",
    highlights: [
      "Refined the Barangay Hall logo mark with a compass star beacon, sleek slit windows, and an open gold arch portal across all app icons and lockups.",
      "Added light and dark horizontal lockups, favicon sizes, and a brand identity and color palette board.",
      "Added a Material 3 mobile bottom navigation bar and compact single-row mobile top bar.",
      "Added touch-friendly card layouts for pending vouchers, budget lines, and saved records on phone screens.",
      "Refreshed all eight desktop screenshots, added six mobile screenshots, and added a 75-second SaaS video script.",
    ],
  },
  {
    version: "v0.6.0-beta",
    stage: "Beta",
    date: "2026-12-31",
    title: "Plain language interface and smooth loading",
    highlights: [
      "Replaced technical words across menus, badges, and buttons with everyday office words.",
      "Shortened buttons to one or two words such as Find, Edit, Read, Save, Ask, Draft, Copy, Print, and Back up.",
      "Removed extra hero and role summary cards so vouchers and alerts show sooner.",
      "Added a top progress bar when changing pages and loading cards while waiting on actions.",
      "Moved technical stamps and cloud setup instructions into collapsed sections.",
    ],
  },
  {
    version: "v0.5.0-beta",
    stage: "Beta",
    date: "2026-12-31",
    title: "Animated line icons and layout fixes",
    highlights: [
      "Added animated line icons across the navigation rail, top bar, and page actions.",
      "Fixed table overflow and button alignment on 1280px screens.",
      "Placed the privacy preview side by side on tablet and desktop widths.",
      "Stopped hidden personal data tags from overwriting reference codes.",
    ],
  },
  {
    version: "v0.4.0-beta",
    stage: "Beta",
    date: "2026-12-31",
    title: "Civic teal design and high contrast mode",
    highlights: [
      "Moved to a calm civic teal palette on warm stone backgrounds.",
      "Added a High contrast button in the top bar for easier reading on projectors.",
      "Switched to clean sans-serif and fixed-width number fonts.",
    ],
  },
  {
    version: "v0.3.0-beta",
    stage: "Beta",
    date: "2026-12-31",
    title: "Cloud backup and faster repeat answers",
    highlights: [
      "Added fast saved copies for repeat briefs and answers, cleared automatically when a budget changes.",
      "Added photo storage with a privacy check that keeps personal photos on this PC.",
      "Added cloud backup status and one-click sync with safe local fallback.",
    ],
  },
  {
    version: "v0.2.0-beta",
    stage: "Beta",
    date: "2026-12-31",
    title: "Assistant, memo writer, and language support",
    highlights: [
      "Added an assistant that checks live budget, voucher, and record totals.",
      "Added five ready-to-edit memo templates for barangay offices.",
      "Added English, Bisaya, and Tagalog options plus spreadsheet and calendar downloads.",
      "Added role switching for Punong Barangay, Treasurer, Secretary, and BAC Chair.",
    ],
  },
  {
    version: "v0.1.0-alpha",
    stage: "Alpha",
    date: "2026-12-30",
    title: "First working prototype",
    highlights: [
      "Built an offline record database seeded with anonymized 2026 sample figures.",
      "Added locked record checks with one-click tamper testing and restore.",
      "Added eight automatic budget, reporting, and privacy checks.",
      "Added a one-page PDF meeting brief download.",
    ],
  },
];

export const UPCOMING_ROADMAP: RoadmapEntry[] = [
  {
    version: "v0.7.0-beta",
    target: "Months 1-2",
    title: "Single-barangay pilot",
    summary:
      "Test real spreadsheets in one Cagayan de Oro barangay alongside paper signing.",
  },
  {
    version: "v0.8.0-beta",
    target: "Months 3-6",
    title: "Multi-office backup",
    summary:
      "Add shared office folder backups and optional weekly summary notes.",
  },
  {
    version: "v1.0.0",
    target: "Months 7-12",
    title: "City-wide rollout",
    summary:
      "Support clustered deployment across 80 Cagayan de Oro barangays.",
  },
];
