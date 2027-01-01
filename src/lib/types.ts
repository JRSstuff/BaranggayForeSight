export type BudgetCategory =
  | "PS"
  | "MOOE"
  | "CO"
  | "SPA_CALAMITY"
  | "SPA_DEV"
  | "SPA_SK";

export interface BudgetLine {
  id: string;
  code: string;
  category: BudgetCategory;
  name: string;
  allocatedAmount: number;
  originalAmount: number;
  spentAmount: number;
  version: number;
  ordinanceRef: string;
  activeHash: string;
  updatedByRole: string;
  updatedAt: string;
}

export type DocType =
  | "ORDINANCE"
  | "SUPPLEMENTAL_BUDGET"
  | "BFR_ANNEX7"
  | "BFDP"
  | "BDRRMF"
  | "IRA_DISCLOSURE"
  | "CANVASS_PR"
  | "VOUCHER"
  | "INCOMING_MEMO";

export type LedgerOffice =
  | "Barangay Treasurer"
  | "Barangay Secretary"
  | "BAC / Procurement"
  | "Punong Barangay"
  | "BDRRMC";

export type EvidenceStorageMode =
  | "FIREBASE_STORAGE"
  | "LOCAL_VAULT"
  | "BLOCKED_RA10173";

export interface LedgerDocument {
  id: string;
  docCode: string;
  title: string;
  docType: DocType;
  office: string;
  preparedByRole: string;
  approvedByRole: string;
  period: string;
  version: number;
  parentId: string | null;
  previousHash: string;
  payloadJson: string;
  contentHash: string;
  piiRedacted: boolean;
  aiStatus: "NONE" | "GEMINI_FLASH" | "OFFLINE_FALLBACK";
  createdAt: string;
  verified?: boolean;
  recomputedHash?: string;
  chainValid?: boolean;
  evidenceUrl?: string | null;
  evidenceSha256?: string | null;
  evidenceStorage?: EvidenceStorageMode | null;
  evidenceMimeType?: string | null;
}

export type VoucherStatus = "PENDING" | "FOR_REVIEW" | "PASSED" | "CLEARED";

export type VoucherCheckStatus = "PASS" | "STALE" | "OVERDRAFT" | "STALE_AND_OVERDRAFT";

export interface Voucher {
  id: string;
  refNo: string;
  title: string;
  payeeLabel: string;
  budgetLineId: string;
  budgetLineName?: string;
  budgetLineCode?: string;
  amount: number;
  citedBudgetVersion: number;
  citedBudgetHash: string;
  currentBudgetVersion?: number;
  currentBudgetHash?: string;
  currentAllocatedAmount?: number;
  currentSpentAmount?: number;
  status: VoucherStatus;
  submittedByRole: string;
  createdAt: string;
  checkStatus?: VoucherCheckStatus;
  checkReasons?: string[];
  remainingAfter?: number;
}

export type AlertSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "INFO";

export type AlertCategory =
  | "STALE_BUDGET"
  | "OVERDRAFT"
  | "TAMPER_INTEGRITY"
  | "ARITHMETIC_DRIFT"
  | "STALE_REPORT"
  | "PGCA_DRIFT"
  | "DISCLOSURE_DRIFT"
  | "STATUTORY_COMPLIANCE"
  | "PRIVACY_RA10173";

export interface RadarAlert {
  id: string;
  code: string;
  severity: AlertSeverity;
  category: AlertCategory;
  title: string;
  description: string;
  recommendation: string;
  affectedDocId?: string;
  affectedVoucherId?: string;
  office: string;
  statutoryRef?: string;
  href?: string;
}

export interface StatutoryGauge {
  id: string;
  label: string;
  actualPct: number;
  targetRule: string;
  actualAmount: number;
  capAmount: number;
  status: "PASS" | "WARN" | "FAIL";
  note: string;
}

export interface BfdpItem {
  id: string;
  quarter: string;
  documentName: string;
  postedDate: string;
  status: "POSTED" | "PENDING" | "NO_BIDDING";
  remarks: string;
}

export interface TurnoverEvent {
  id: string;
  date: string;
  role: string;
  milestone: string;
  docCode: string;
  note: string;
  highlight?: boolean;
}

export interface DashboardResponse {
  barangayName: string;
  fiscalYear: number;
  ordinanceRef: string;
  kpis: {
    totalBudget: number;
    totalSpent: number;
    pendingVouchersAmount: number;
    pendingVouchersCount: number;
    criticalAlerts: number;
    highAlerts: number;
    totalAlerts: number;
    verifiedDocs: number;
    totalDocs: number;
    chainIntegrity: boolean;
    tamperedDocIds: string[];
    bfdpPostedCount: number;
    bfdpTotalCount: number;
  };
  alerts: RadarAlert[];
  statutoryGauges: StatutoryGauge[];
  turnoverTimeline: TurnoverEvent[];
  bfdpItems: BfdpItem[];
  bdrrmfSummary: {
    totalAvailable: number;
    utilized: number;
    utilizationPct: number;
    stfBalance: number;
    year5ExpiringAmount: number;
    year5Label: string;
    pendingDeliverables: string[];
  };
  latestLedgerHash: string;
  geminiConfigured: boolean;
  geminiModel?: string;
}

export type OfficialRole =
  | "Punong Barangay"
  | "Barangay Treasurer"
  | "Barangay Secretary"
  | "BAC Chair";

export type BriefLanguage = "en" | "ceb" | "tl";

export interface CopilotToolTrace {
  name: string;
  summary: string;
}

export interface CopilotHighlight {
  id: string;
  label: string;
  value: string;
  detail: string;
  tone: "error" | "warning" | "ok" | "info";
  href?: string;
}

export interface CopilotResponse {
  answer: string;
  role: OfficialRole;
  language: BriefLanguage;
  aiMode: "GEMINI_FLASH" | "OFFLINE_DETERMINISTIC";
  modelUsed: string;
  cacheStatus?: CacheStatus;
  latencyMs?: number;
  cacheKey?: string;
  toolsUsed: CopilotToolTrace[];
  citations: string[];
  suggestedFollowUps: string[];
  highlights?: CopilotHighlight[];
}

export type DraftTemplateType =
  | "SUPPLEMENTAL_ORDINANCE"
  | "ANNEX7_CORRECTION"
  | "BDRRMF_TRANSMITTAL"
  | "DEV_FUND_CORRECTION"
  | "COA_PREAUDIT_MEMO";

export interface OfficialDraftResponse {
  title: string;
  templateType: DraftTemplateType;
  docCode: string;
  targetOffice: string;
  language: BriefLanguage;
  aiMode: "GEMINI_FLASH" | "OFFLINE_DETERMINISTIC";
  modelUsed: string;
  cacheStatus?: CacheStatus;
  latencyMs?: number;
  cacheKey?: string;
  markdownBody: string;
  htmlBody: string;
  generatedAt: string;
  ledgerHashSnapshot: string;
}

export interface SemanticSearchHit {
  id: string;
  kind: "DOCUMENT" | "BUDGET_LINE" | "ALERT" | "VOUCHER";
  title: string;
  subtitle: string;
  score: number;
  href: string;
  badge: string;
}

export interface SemanticSearchResponse {
  query: string;
  mode: "GEMINI_EMBEDDING" | "OFFLINE_LEXICAL";
  modelUsed: string;
  latencyMs: number;
  hits: SemanticSearchHit[];
}

export interface CalendarDeadline {
  id: string;
  title: string;
  dueDate: string;
  statutoryRef: string;
  office: string;
  priority: "URGENT" | "SOON" | "ROUTINE";
  details: string;
  googleCalendarUrl: string;
}

export type FirebaseConnectionState =
  | "CONNECTED"
  | "RULES_OR_SETUP_NEEDED"
  | "OFFLINE"
  | "NOT_CONFIGURED";

export interface FirebaseServiceStatus {
  projectId: string | null;
  measurementId: string | null;
  firestore: FirebaseConnectionState;
  firestoreNote: string;
  storage: FirebaseConnectionState;
  storageNote: string;
  analyticsConfigured: boolean;
  cacheStats: {
    entries: number;
    totalHits: number;
    estimatedTokensSaved: number;
    latestLedgerHash: string;
  };
  evidenceCount: number;
  checkedAt: string;
}

export interface FirebaseSyncSummary {
  syncedAt: string;
  destination: "FIRESTORE" | "LOCAL_ONLY";
  status: FirebaseConnectionState;
  message: string;
  counts: {
    budgetLines: number;
    vouchers: number;
    ledgerDocuments: number;
    aiCacheEntries: number;
  };
  ledgerHashSnapshot: string;
}

export interface ExecutiveBriefAction {
  office: string;
  action: string;
  priority: "URGENT" | "SOON" | "ROUTINE";
}

export type CacheStatus = "HIT_LOCAL" | "HIT_FIRESTORE" | "MISS";

export interface ExecutiveBrief {
  generatedAt: string;
  aiMode: "GEMINI_FLASH" | "OFFLINE_DETERMINISTIC";
  language?: BriefLanguage;
  modelUsed?: string;
  cacheStatus?: CacheStatus;
  latencyMs?: number;
  cacheKey?: string;
  barangayName: string;
  fiscalYear: number;
  whatIsHappening: string[];
  whatMightHappenNext: string[];
  whatShouldWeDoNow: ExecutiveBriefAction[];
  ledgerHashSnapshot: string;
  kpiSummary: {
    totalBudget: number;
    criticalAlerts: number;
    verifiedDocs: number;
    totalDocs: number;
  };
}

export interface PiiFinding {
  type: "PHONE" | "EMAIL" | "CASE_ID" | "PERSON_NAME";
  count: number;
}

export interface OcrExtractedData {
  title: string;
  docType: DocType;
  office: string;
  period: string;
  refNo: string;
  amount: number;
  signatoryRole: string;
  notes: string;
  lineItems?: { name: string; code?: string; amount: number }[];
  expendituresPopulated?: boolean;
  reportedTotalAppropriation?: number;
}

export interface OcrExtractionResult {
  aiMode: "GEMINI_FLASH" | "OFFLINE_DETERMINISTIC";
  rawTextPreview: string;
  redactedTextPreview: string;
  piiFindings: PiiFinding[];
  wasRedacted: boolean;
  extracted: OcrExtractedData;
  warning?: string;
}

export interface LedgerVerificationResult {
  chainValid: boolean;
  verifiedCount: number;
  totalCount: number;
  checkedAt: string;
  results: {
    id: string;
    docCode: string;
    title: string;
    version: number;
    storedHash: string;
    recomputedHash: string;
    previousHash: string;
    expectedPreviousHash: string;
    contentValid: boolean;
    linkValid: boolean;
    valid: boolean;
    tamperReason?: string;
  }[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: string | null;
}

export function formatPHP(amount: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompactPHP(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    return `₱${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `₱${(amount / 1_000).toFixed(1)}K`;
  }
  return formatPHP(amount);
}
