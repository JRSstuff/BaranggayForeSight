import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  doc,
  getDoc,
  getFirestore,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import {
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
  type FirebaseStorage,
} from "firebase/storage";
import {
  getAiCacheStats,
  getBudgetLines,
  getEvidenceCount,
  getLedgerDocuments,
  getVouchers,
  saveEvidenceRecord,
  type AiCacheRecord,
} from "./db";
import type {
  EvidenceStorageMode,
  FirebaseConnectionState,
  FirebaseServiceStatus,
  FirebaseSyncSummary,
} from "./types";

const BARANGAY_SLUG = "poblacion-uno";
const PROBE_TIMEOUT_MS = 3_500;
const CACHE_TIMEOUT_MS = 2_500;

function getFirebaseConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID;

  if (!apiKey || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain: authDomain || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: storageBucket || `${projectId}.firebasestorage.app`,
    messagingSenderId: messagingSenderId || "",
    appId,
    measurementId: measurementId || undefined,
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedStorage: FirebaseStorage | null = null;

function getFirebaseServices(): {
  app: FirebaseApp;
  db: Firestore;
  storage: FirebaseStorage;
  projectId: string;
  measurementId: string | null;
} | null {
  const cfg = getFirebaseConfig();
  if (!cfg) return null;

  if (!cachedApp) {
    const existing = getApps().find((a) => a.name === "bf-server");
    cachedApp = existing ?? initializeApp(cfg, "bf-server");
  }
  if (!cachedDb) {
    cachedDb = getFirestore(cachedApp);
  }
  if (!cachedStorage) {
    cachedStorage = getStorage(cachedApp);
  }

  return {
    app: cachedApp,
    db: cachedDb,
    storage: cachedStorage,
    projectId: cfg.projectId,
    measurementId: cfg.measurementId ?? null,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Firebase request timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function resolveEvidenceDir(): string {
  if (process.env.VERCEL) {
    return "/tmp/bf-evidence";
  }
  return path.join(process.cwd(), "data", "evidence");
}

function safeFileExtension(fileName: string, mimeType: string): string {
  const ext = path.extname(fileName).toLowerCase().replace(/[^a-z0-9.]/g, "");
  if (ext && ext.length <= 6) return ext;
  if (mimeType === "application/pdf") return ".pdf";
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  return ".jpg";
}

export async function probeFirebaseServices(
  offlineMode = false
): Promise<FirebaseServiceStatus> {
  const docs = getLedgerDocuments();
  const latestLedgerHash =
    docs.length > 0 ? docs[docs.length - 1].contentHash : "0".repeat(64);
  const cacheStats = getAiCacheStats();
  const evidenceCount = getEvidenceCount();
  const cfg = getFirebaseConfig();

  if (!cfg) {
    return {
      projectId: null,
      measurementId: null,
      firestore: "NOT_CONFIGURED",
      firestoreNote: "Add NEXT_PUBLIC_FIREBASE_* to .env.local to enable cloud sync.",
      storage: "NOT_CONFIGURED",
      storageNote: "Using local SQLite & evidence vault automatically.",
      analyticsConfigured: false,
      cacheStats: { ...cacheStats, latestLedgerHash },
      evidenceCount,
      checkedAt: new Date().toISOString(),
    };
  }

  if (offlineMode) {
    return {
      projectId: cfg.projectId,
      measurementId: cfg.measurementId ?? null,
      firestore: "OFFLINE",
      firestoreNote: "Offline-First mode active — serving from local SQLite AI cache.",
      storage: "OFFLINE",
      storageNote: "Offline-First mode active — storing scans in local vault.",
      analyticsConfigured: Boolean(cfg.measurementId),
      cacheStats: { ...cacheStats, latestLedgerHash },
      evidenceCount,
      checkedAt: new Date().toISOString(),
    };
  }

  let firestoreState: FirebaseConnectionState = "RULES_OR_SETUP_NEEDED";
  let firestoreNote =
    "Firestore API not enabled or rules locked — local SQLite AI cache is active.";
  let storageState: FirebaseConnectionState = "RULES_OR_SETUP_NEEDED";
  let storageNote =
    "Storage bucket not initialized or rules locked — local Evidence Vault is active.";

  // Fast REST health probes (avoids hanging WebChannel retries when services aren't enabled yet)
  try {
    const fsUrl = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/barangays/${BARANGAY_SLUG}/_health/ping?key=${cfg.apiKey}`;
    const res = await withTimeout(fetch(fsUrl, { cache: "no-store" }), PROBE_TIMEOUT_MS);
    if (res.status === 200 || res.status === 404) {
      firestoreState = "CONNECTED";
      firestoreNote = "Live Cloud Firestore mirror connected & ready.";
    } else if (res.status === 403) {
      firestoreState = "RULES_OR_SETUP_NEEDED";
      firestoreNote =
        "Enable Firestore & paste firebase/firestore.rules in Firebase Console — local SQLite cache active.";
    } else {
      firestoreNote = `Firestore returned HTTP ${res.status} — local SQLite cache active.`;
    }
  } catch {
    firestoreState = "RULES_OR_SETUP_NEEDED";
    firestoreNote = "Firestore unreachable — seamlessly using local SQLite AI cache.";
  }

  try {
    const stUrl = `https://firebasestorage.googleapis.com/v0/b/${cfg.storageBucket}/o?maxResults=1`;
    const res = await withTimeout(fetch(stUrl, { cache: "no-store" }), PROBE_TIMEOUT_MS);
    if (res.status === 200 || res.status === 403) {
      storageState = "CONNECTED";
      storageNote =
        res.status === 200
          ? "Firebase Storage Evidence Vault connected."
          : "Storage bucket initialized (paste firebase/storage.rules for reads/writes).";
      if (res.status === 403) {
        storageState = "RULES_OR_SETUP_NEEDED";
      }
    } else if (res.status === 404) {
      storageState = "RULES_OR_SETUP_NEEDED";
      storageNote =
        "Initialize Storage bucket in Firebase Console — local Evidence Vault active.";
    } else {
      storageNote = `Storage returned HTTP ${res.status} — local Evidence Vault active.`;
    }
  } catch {
    storageState = "RULES_OR_SETUP_NEEDED";
    storageNote = "Storage unreachable — seamlessly using local Evidence Vault.";
  }

  return {
    projectId: cfg.projectId,
    measurementId: cfg.measurementId ?? null,
    firestore: firestoreState,
    firestoreNote,
    storage: storageState,
    storageNote,
    analyticsConfigured: Boolean(cfg.measurementId),
    cacheStats: { ...cacheStats, latestLedgerHash },
    evidenceCount,
    checkedAt: new Date().toISOString(),
  };
}

export async function getFirestoreAiCache(
  cacheKey: string
): Promise<AiCacheRecord | null> {
  const services = getFirebaseServices();
  if (!services) return null;
  try {
    const docRef = doc(
      services.db,
      "barangays",
      BARANGAY_SLUG,
      "ai_cache",
      cacheKey
    );
    const snap = await withTimeout(getDoc(docRef), CACHE_TIMEOUT_MS);
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<AiCacheRecord>;
    if (!data.payloadJson || !data.ledgerHash) return null;
    return {
      cacheKey,
      kind: data.kind ?? "unknown",
      ledgerHash: data.ledgerHash,
      modelUsed: data.modelUsed ?? "gemini-3.5-flash-lite",
      payloadJson: data.payloadJson,
      hitCount: Number(data.hitCount ?? 1),
      createdAt: data.createdAt ?? new Date().toISOString(),
      lastHitAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function setFirestoreAiCache(input: {
  cacheKey: string;
  kind: string;
  ledgerHash: string;
  modelUsed: string;
  payloadJson: string;
}): Promise<boolean> {
  const services = getFirebaseServices();
  if (!services) return false;
  try {
    const docRef = doc(
      services.db,
      "barangays",
      BARANGAY_SLUG,
      "ai_cache",
      input.cacheKey
    );
    await withTimeout(
      setDoc(docRef, {
        kind: input.kind,
        ledgerHash: input.ledgerHash,
        modelUsed: input.modelUsed,
        payloadJson: input.payloadJson,
        createdAt: new Date().toISOString(),
      }),
      CACHE_TIMEOUT_MS
    );
    return true;
  } catch {
    return false;
  }
}

export interface UploadEvidenceInput {
  docId?: string | null;
  docCode: string;
  fileName: string;
  mimeType: string;
  base64Data: string;
  wasRedacted: boolean;
  cloudAllowed: boolean;
  offlineMode?: boolean;
}

export interface UploadEvidenceResult {
  id: string;
  sha256: string;
  storageMode: EvidenceStorageMode;
  url: string | null;
  mimeType: string;
  sizeBytes: number;
  note: string;
}

export async function uploadEvidenceScan(
  input: UploadEvidenceInput
): Promise<UploadEvidenceResult> {
  const cleanBase64 = input.base64Data.includes(",")
    ? input.base64Data.split(",")[1]
    : input.base64Data;
  const buffer = Buffer.from(cleanBase64, "base64");
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const id = `EV-${Date.now().toString(36).toUpperCase()}-${sha256.slice(0, 6).toUpperCase()}`;
  const createdAt = new Date().toISOString();

  // RA 10173 Cloud Gate: NEVER upload unredacted citizen PII photos to cloud storage
  if (input.wasRedacted) {
    saveEvidenceRecord({
      id,
      docId: input.docId ?? null,
      fileName: input.fileName,
      mimeType: input.mimeType,
      sha256,
      storageMode: "BLOCKED_RA10173",
      cloudUrl: null,
      localPath: null,
      sizeBytes: buffer.byteLength,
      createdAt,
    });
    return {
      id,
      sha256,
      storageMode: "BLOCKED_RA10173",
      url: null,
      mimeType: input.mimeType,
      sizeBytes: buffer.byteLength,
      note: "RA 10173 PII detected — raw scan blocked from cloud upload. Only redacted metadata enters the ledger.",
    };
  }

  // Try Firebase Storage only when online, confirmed clean, & configured
  const services =
    !input.offlineMode && input.cloudAllowed ? getFirebaseServices() : null;
  if (services) {
    try {
      const ext = safeFileExtension(input.fileName, input.mimeType);
      const safeCode = input.docCode.replace(/[^a-zA-Z0-9_-]/g, "-");
      const objectPath = `barangays/${BARANGAY_SLUG}/scans/${safeCode}-${sha256.slice(0, 10)}${ext}`;
      const storageRef = ref(services.storage, objectPath);
      await withTimeout(
        uploadBytes(storageRef, buffer, {
          contentType: input.mimeType,
          customMetadata: {
            docCode: input.docCode,
            sha256,
            ra10173Redacted: "false",
          },
        }),
        PROBE_TIMEOUT_MS
      );
      const downloadUrl = await withTimeout(
        getDownloadURL(storageRef),
        PROBE_TIMEOUT_MS
      );
      saveEvidenceRecord({
        id,
        docId: input.docId ?? null,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sha256,
        storageMode: "FIREBASE_STORAGE",
        cloudUrl: downloadUrl,
        localPath: null,
        sizeBytes: buffer.byteLength,
        createdAt,
      });
      return {
        id,
        sha256,
        storageMode: "FIREBASE_STORAGE",
        url: downloadUrl,
        mimeType: input.mimeType,
        sizeBytes: buffer.byteLength,
        note: "Clean administrative scan archived to Firebase Storage with SHA-256 checksum.",
      };
    } catch {
      // Fallback seamlessly to local evidence vault
    }
  }

  const vaultDir = resolveEvidenceDir();
  fs.mkdirSync(vaultDir, { recursive: true });
  const ext = safeFileExtension(input.fileName, input.mimeType);
  const localFilePath = path.join(vaultDir, `${id}${ext}`);
  fs.writeFileSync(localFilePath, buffer);
  const url = `/api/evidence/${id}`;

  saveEvidenceRecord({
    id,
    docId: input.docId ?? null,
    fileName: input.fileName,
    mimeType: input.mimeType,
    sha256,
    storageMode: "LOCAL_VAULT",
    cloudUrl: null,
    localPath: localFilePath,
    sizeBytes: buffer.byteLength,
    createdAt,
  });

  return {
    id,
    sha256,
    storageMode: "LOCAL_VAULT",
    url,
    mimeType: input.mimeType,
    sizeBytes: buffer.byteLength,
    note: input.offlineMode
      ? "Offline-First mode — scan stored in local Evidence Vault with binary SHA-256."
      : !input.cloudAllowed
        ? "File not confirmed free of citizen personal data — kept in local Evidence Vault with binary SHA-256."
        : "Stored in local Evidence Vault with binary SHA-256 (enable Firebase Storage to mirror to cloud).",
  };
}

export async function syncLedgerToFirestore(
  offlineMode = false
): Promise<FirebaseSyncSummary> {
  const budgetLines = getBudgetLines();
  const vouchers = getVouchers();
  const ledgerDocuments = getLedgerDocuments();
  const cacheStats = getAiCacheStats();
  const ledgerHashSnapshot =
    ledgerDocuments.length > 0
      ? ledgerDocuments[ledgerDocuments.length - 1].contentHash
      : "0".repeat(64);
  const syncedAt = new Date().toISOString();

  const counts = {
    budgetLines: budgetLines.length,
    vouchers: vouchers.length,
    ledgerDocuments: ledgerDocuments.length,
    aiCacheEntries: cacheStats.entries,
  };

  if (offlineMode) {
    return {
      syncedAt,
      destination: "LOCAL_ONLY",
      status: "OFFLINE",
      message: "Offline-First mode active — ledger safely persisted in local SQLite.",
      counts,
      ledgerHashSnapshot,
    };
  }

  const services = getFirebaseServices();
  if (!services) {
    return {
      syncedAt,
      destination: "LOCAL_ONLY",
      status: "NOT_CONFIGURED",
      message: "Firebase config missing — ledger safely persisted in local SQLite.",
      counts,
      ledgerHashSnapshot,
    };
  }

  try {
    const snapRef = doc(
      services.db,
      "barangays",
      BARANGAY_SLUG,
      "snapshots",
      "latest"
    );
    await withTimeout(
      setDoc(snapRef, {
        syncedAt,
        ledgerHashSnapshot,
        counts,
        budgetLines: budgetLines.map((b) => ({
          id: b.id,
          code: b.code,
          category: b.category,
          name: b.name,
          allocatedAmount: b.allocatedAmount,
          spentAmount: b.spentAmount,
          version: b.version,
          activeHash: b.activeHash,
        })),
        vouchers: vouchers.map((v) => ({
          id: v.id,
          refNo: v.refNo,
          title: v.title,
          budgetLineId: v.budgetLineId,
          amount: v.amount,
          citedBudgetVersion: v.citedBudgetVersion,
          citedBudgetHash: v.citedBudgetHash,
        })),
        documents: ledgerDocuments.map((d) => ({
          id: d.id,
          docCode: d.docCode,
          title: d.title,
          docType: d.docType,
          version: d.version,
          contentHash: d.contentHash,
          previousHash: d.previousHash,
          piiRedacted: d.piiRedacted,
          evidenceStorage: d.evidenceStorage ?? null,
        })),
      }),
      PROBE_TIMEOUT_MS
    );

    return {
      syncedAt,
      destination: "FIRESTORE",
      status: "CONNECTED",
      message: `Synced ${counts.ledgerDocuments} ledger docs, ${counts.budgetLines} budget lines & ${counts.vouchers} vouchers to Cloud Firestore.`,
      counts,
      ledgerHashSnapshot,
    };
  } catch {
    return {
      syncedAt,
      destination: "LOCAL_ONLY",
      status: "RULES_OR_SETUP_NEEDED",
      message:
        "Firestore needs enabling in Firebase Console (paste firebase/firestore.rules). Local SQLite ledger & AI cache remain 100% intact.",
      counts,
      ledgerHashSnapshot,
    };
  }
}
