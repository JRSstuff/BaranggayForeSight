import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  GENESIS_HASH,
  computeBudgetHash,
  computeDocumentHash,
  safeParseJson,
} from "./crypto";
import {
  BASE_ORDINANCE_DOC_ID,
  buildSeedBfdpItems,
  buildSeedBudgetLines,
  buildSeedLedgerDocuments,
  buildSeedVouchers,
} from "./seed";
import type {
  BfdpItem,
  BudgetLine,
  DocType,
  EvidenceStorageMode,
  LedgerDocument,
  Voucher,
  VoucherStatus,
} from "./types";

interface DbGlobalState {
  db: DatabaseSync | null;
  dbPath: string | null;
}

const globalForDb = globalThis as typeof globalThis & {
  __barangayForesightDbState?: DbGlobalState;
};

if (!globalForDb.__barangayForesightDbState) {
  globalForDb.__barangayForesightDbState = { db: null, dbPath: null };
}

function resolveDbPath(): string {
  if (process.env.DB_PATH) {
    return process.env.DB_PATH;
  }
  if (process.env.VERCEL) {
    return "/tmp/barangayforesight.db";
  }
  return path.join(process.cwd(), "data", "barangayforesight.db");
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS budget_lines (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      allocated_amount REAL NOT NULL,
      original_amount REAL NOT NULL,
      spent_amount REAL NOT NULL,
      version INTEGER NOT NULL,
      ordinance_ref TEXT NOT NULL,
      active_hash TEXT NOT NULL,
      updated_by_role TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ledger_documents (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT UNIQUE NOT NULL,
      doc_code TEXT NOT NULL,
      title TEXT NOT NULL,
      doc_type TEXT NOT NULL,
      office TEXT NOT NULL,
      prepared_by_role TEXT NOT NULL,
      approved_by_role TEXT NOT NULL,
      period TEXT NOT NULL,
      version INTEGER NOT NULL,
      parent_id TEXT,
      previous_hash TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      content_hash TEXT NOT NULL,
      pii_redacted INTEGER NOT NULL DEFAULT 0,
      ai_status TEXT NOT NULL DEFAULT 'NONE',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vouchers (
      id TEXT PRIMARY KEY,
      ref_no TEXT NOT NULL,
      title TEXT NOT NULL,
      payee_label TEXT NOT NULL,
      budget_line_id TEXT NOT NULL,
      amount REAL NOT NULL,
      cited_budget_version INTEGER NOT NULL,
      cited_budget_hash TEXT NOT NULL,
      status TEXT NOT NULL,
      submitted_by_role TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bfdp_items (
      id TEXT PRIMARY KEY,
      quarter TEXT NOT NULL,
      document_name TEXT NOT NULL,
      posted_date TEXT NOT NULL,
      status TEXT NOT NULL,
      remarks TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tamper_backups (
      doc_id TEXT PRIMARY KEY,
      original_payload_json TEXT NOT NULL,
      tampered_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_cache (
      cache_key TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      ledger_hash TEXT NOT NULL,
      model_used TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      hit_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_hit_at TEXT
    );

    CREATE TABLE IF NOT EXISTS evidence_files (
      id TEXT PRIMARY KEY,
      doc_id TEXT,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      sha256 TEXT NOT NULL,
      storage_mode TEXT NOT NULL,
      cloud_url TEXT,
      local_path TEXT,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  // Safe migration for pre-existing local SQLite databases
  const cols = db
    .prepare("PRAGMA table_info(ledger_documents)")
    .all() as unknown as { name: string }[];
  const existingCols = new Set(cols.map((c) => c.name));
  const migrations: [string, string][] = [
    ["evidence_url", "TEXT"],
    ["evidence_sha256", "TEXT"],
    ["evidence_storage", "TEXT"],
    ["evidence_mime_type", "TEXT"],
  ];
  for (const [colName, colType] of migrations) {
    if (!existingCols.has(colName)) {
      db.exec(`ALTER TABLE ledger_documents ADD COLUMN ${colName} ${colType};`);
    }
  }
}

function seedDatabase(db: DatabaseSync): void {
  const budgetLines = buildSeedBudgetLines();
  const docs = buildSeedLedgerDocuments();
  const vouchers = buildSeedVouchers(budgetLines);
  const bfdpItems = buildSeedBfdpItems();

  db.exec("BEGIN");
  try {
    db.exec("DELETE FROM tamper_backups");
    db.exec("DELETE FROM ai_cache");
    db.exec("DELETE FROM evidence_files");
    db.exec("DELETE FROM bfdp_items");
    db.exec("DELETE FROM vouchers");
    db.exec("DELETE FROM ledger_documents");
    db.exec("DELETE FROM sqlite_sequence WHERE name = 'ledger_documents'");
    db.exec("DELETE FROM budget_lines");
    db.exec("DELETE FROM meta");

    const insertBudget = db.prepare(`
      INSERT INTO budget_lines (
        id, code, category, name, allocated_amount, original_amount,
        spent_amount, version, ordinance_ref, active_hash, updated_by_role, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of budgetLines) {
      insertBudget.run(
        line.id,
        line.code,
        line.category,
        line.name,
        line.allocatedAmount,
        line.originalAmount,
        line.spentAmount,
        line.version,
        line.ordinanceRef,
        line.activeHash,
        line.updatedByRole,
        line.updatedAt
      );
    }

    const insertDoc = db.prepare(`
      INSERT INTO ledger_documents (
        id, doc_code, title, doc_type, office, prepared_by_role,
        approved_by_role, period, version, parent_id, previous_hash,
        payload_json, content_hash, pii_redacted, ai_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const doc of docs) {
      insertDoc.run(
        doc.id,
        doc.docCode,
        doc.title,
        doc.docType,
        doc.office,
        doc.preparedByRole,
        doc.approvedByRole,
        doc.period,
        doc.version,
        doc.parentId,
        doc.previousHash,
        doc.payloadJson,
        doc.contentHash,
        doc.piiRedacted ? 1 : 0,
        doc.aiStatus,
        doc.createdAt
      );
    }

    const insertVoucher = db.prepare(`
      INSERT INTO vouchers (
        id, ref_no, title, payee_label, budget_line_id, amount,
        cited_budget_version, cited_budget_hash, status, submitted_by_role, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const v of vouchers) {
      insertVoucher.run(
        v.id,
        v.refNo,
        v.title,
        v.payeeLabel,
        v.budgetLineId,
        v.amount,
        v.citedBudgetVersion,
        v.citedBudgetHash,
        v.status,
        v.submittedByRole,
        v.createdAt
      );
    }

    const insertBfdp = db.prepare(`
      INSERT INTO bfdp_items (
        id, quarter, document_name, posted_date, status, remarks
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const item of bfdpItems) {
      insertBfdp.run(
        item.id,
        item.quarter,
        item.documentName,
        item.postedDate,
        item.status,
        item.remarks
      );
    }

    db.prepare("INSERT INTO meta (key, value) VALUES (?, ?)").run(
      "seeded_at",
      new Date().toISOString()
    );
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getDb(): DatabaseSync {
  const targetPath = resolveDbPath();
  const state = globalForDb.__barangayForesightDbState!;

  if (state.db && state.dbPath === targetPath) {
    return state.db;
  }

  if (state.db) {
    try {
      state.db.close();
    } catch {
      // Ignore close errors during re-init.
    }
    state.db = null;
    state.dbPath = null;
  }

  if (targetPath !== ":memory:") {
    const dir = path.dirname(targetPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  if (targetPath !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
  }
  initSchema(db);

  const countRow = db
    .prepare("SELECT COUNT(*) as cnt FROM budget_lines")
    .get() as { cnt: number };
  if (!countRow || countRow.cnt === 0) {
    seedDatabase(db);
  }

  state.db = db;
  state.dbPath = targetPath;
  return db;
}

export function resetDatabase(): void {
  const db = getDb();
  seedDatabase(db);
}

interface BudgetLineRow {
  id: string;
  code: string;
  category: BudgetLine["category"];
  name: string;
  allocated_amount: number;
  original_amount: number;
  spent_amount: number;
  version: number;
  ordinance_ref: string;
  active_hash: string;
  updated_by_role: string;
  updated_at: string;
}

function mapBudgetRow(row: BudgetLineRow): BudgetLine {
  return {
    id: row.id,
    code: row.code,
    category: row.category,
    name: row.name,
    allocatedAmount: Number(row.allocated_amount),
    originalAmount: Number(row.original_amount),
    spentAmount: Number(row.spent_amount),
    version: Number(row.version),
    ordinanceRef: row.ordinance_ref,
    activeHash: row.active_hash,
    updatedByRole: row.updated_by_role,
    updatedAt: row.updated_at,
  };
}

interface LedgerDocRow {
  seq: number;
  id: string;
  doc_code: string;
  title: string;
  doc_type: DocType;
  office: string;
  prepared_by_role: string;
  approved_by_role: string;
  period: string;
  version: number;
  parent_id: string | null;
  previous_hash: string;
  payload_json: string;
  content_hash: string;
  pii_redacted: number;
  ai_status: LedgerDocument["aiStatus"];
  created_at: string;
  evidence_url?: string | null;
  evidence_sha256?: string | null;
  evidence_storage?: EvidenceStorageMode | null;
  evidence_mime_type?: string | null;
}

function mapDocRow(row: LedgerDocRow): LedgerDocument {
  return {
    id: row.id,
    docCode: row.doc_code,
    title: row.title,
    docType: row.doc_type,
    office: row.office,
    preparedByRole: row.prepared_by_role,
    approvedByRole: row.approved_by_role,
    period: row.period,
    version: Number(row.version),
    parentId: row.parent_id,
    previousHash: row.previous_hash,
    payloadJson: row.payload_json,
    contentHash: row.content_hash,
    piiRedacted: row.pii_redacted === 1,
    aiStatus: row.ai_status,
    createdAt: row.created_at,
    evidenceUrl: row.evidence_url ?? null,
    evidenceSha256: row.evidence_sha256 ?? null,
    evidenceStorage: row.evidence_storage ?? null,
    evidenceMimeType: row.evidence_mime_type ?? null,
  };
}

interface VoucherRow {
  id: string;
  ref_no: string;
  title: string;
  payee_label: string;
  budget_line_id: string;
  amount: number;
  cited_budget_version: number;
  cited_budget_hash: string;
  status: VoucherStatus;
  submitted_by_role: string;
  created_at: string;
}

function mapVoucherRow(row: VoucherRow): Voucher {
  return {
    id: row.id,
    refNo: row.ref_no,
    title: row.title,
    payeeLabel: row.payee_label,
    budgetLineId: row.budget_line_id,
    amount: Number(row.amount),
    citedBudgetVersion: Number(row.cited_budget_version),
    citedBudgetHash: row.cited_budget_hash,
    status: row.status,
    submittedByRole: row.submitted_by_role,
    createdAt: row.created_at,
  };
}

interface BfdpRow {
  id: string;
  quarter: string;
  document_name: string;
  posted_date: string;
  status: BfdpItem["status"];
  remarks: string;
}

function mapBfdpRow(row: BfdpRow): BfdpItem {
  return {
    id: row.id,
    quarter: row.quarter,
    documentName: row.document_name,
    postedDate: row.posted_date,
    status: row.status,
    remarks: row.remarks,
  };
}

export function getBudgetLines(): BudgetLine[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM budget_lines ORDER BY rowid ASC")
    .all() as unknown as BudgetLineRow[];
  return rows.map(mapBudgetRow);
}

export function getBudgetLineById(id: string): BudgetLine | undefined {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM budget_lines WHERE id = ?")
    .get(id) as unknown as BudgetLineRow | undefined;
  return row ? mapBudgetRow(row) : undefined;
}

export function getLedgerDocuments(): LedgerDocument[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM ledger_documents ORDER BY seq ASC")
    .all() as unknown as LedgerDocRow[];
  return rows.map(mapDocRow);
}

export function getLedgerDocumentById(id: string): LedgerDocument | undefined {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM ledger_documents WHERE id = ?")
    .get(id) as unknown as LedgerDocRow | undefined;
  return row ? mapDocRow(row) : undefined;
}

export function getVouchers(): Voucher[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM vouchers ORDER BY created_at DESC, rowid DESC")
    .all() as unknown as VoucherRow[];
  return rows.map(mapVoucherRow);
}

export function getBfdpItems(): BfdpItem[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM bfdp_items ORDER BY id ASC")
    .all() as unknown as BfdpRow[];
  return rows.map(mapBfdpRow);
}

export function getTamperedDocIds(): string[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT doc_id FROM tamper_backups")
    .all() as unknown as { doc_id: string }[];
  return rows.map((r) => r.doc_id);
}

export interface AddLedgerDocumentInput {
  id?: string;
  docCode: string;
  title: string;
  docType: DocType;
  office: string;
  preparedByRole: string;
  approvedByRole: string;
  period: string;
  version?: number;
  parentId?: string | null;
  payload: Record<string, unknown>;
  piiRedacted?: boolean;
  aiStatus?: LedgerDocument["aiStatus"];
  createdAt?: string;
  evidenceUrl?: string | null;
  evidenceSha256?: string | null;
  evidenceStorage?: EvidenceStorageMode | null;
  evidenceMimeType?: string | null;
}

function insertLedgerDocTx(
  db: DatabaseSync,
  input: AddLedgerDocumentInput
): LedgerDocument {
  const lastRow = db
    .prepare(
      "SELECT content_hash FROM ledger_documents ORDER BY seq DESC LIMIT 1"
    )
    .get() as { content_hash: string } | undefined;
  const previousHash = lastRow ? lastRow.content_hash : GENESIS_HASH;
  const id =
    input.id ||
    `DOC-${Date.now().toString(36).toUpperCase()}-${Math.floor(
      Math.random() * 900 + 100
    )}`;
  const version = input.version ?? 1;
  const createdAt = input.createdAt ?? new Date().toISOString();
  const payloadJson = JSON.stringify(input.payload);
  const contentHash = computeDocumentHash(input.payload, previousHash);
  const aiStatus = input.aiStatus ?? "NONE";
  const piiRedacted = Boolean(input.piiRedacted);
  const parentId = input.parentId ?? null;

  db.prepare(`
    INSERT INTO ledger_documents (
      id, doc_code, title, doc_type, office, prepared_by_role,
      approved_by_role, period, version, parent_id, previous_hash,
      payload_json, content_hash, pii_redacted, ai_status, created_at,
      evidence_url, evidence_sha256, evidence_storage, evidence_mime_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.docCode,
    input.title,
    input.docType,
    input.office,
    input.preparedByRole,
    input.approvedByRole,
    input.period,
    version,
    parentId,
    previousHash,
    payloadJson,
    contentHash,
    piiRedacted ? 1 : 0,
    aiStatus,
    createdAt,
    input.evidenceUrl ?? null,
    input.evidenceSha256 ?? null,
    input.evidenceStorage ?? null,
    input.evidenceMimeType ?? null
  );

  return {
    id,
    docCode: input.docCode,
    title: input.title,
    docType: input.docType,
    office: input.office,
    preparedByRole: input.preparedByRole,
    approvedByRole: input.approvedByRole,
    period: input.period,
    version,
    parentId,
    previousHash,
    payloadJson,
    contentHash,
    piiRedacted,
    aiStatus,
    createdAt,
    evidenceUrl: input.evidenceUrl ?? null,
    evidenceSha256: input.evidenceSha256 ?? null,
    evidenceStorage: input.evidenceStorage ?? null,
    evidenceMimeType: input.evidenceMimeType ?? null,
  };
}

export function addLedgerDocument(
  input: AddLedgerDocumentInput
): LedgerDocument {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const doc = insertLedgerDocTx(db, input);
    db.exec("COMMIT");
    return doc;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export interface AmendBudgetResult {
  budgetLine: BudgetLine;
  supplementalDocument: LedgerDocument;
}

export function amendBudgetLine(
  id: string,
  newAllocatedAmount: number,
  ordinanceRef: string,
  reason: string,
  updatedByRole = "Punong Barangay"
): AmendBudgetResult {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const existingRow = db
      .prepare("SELECT * FROM budget_lines WHERE id = ?")
      .get(id) as unknown as BudgetLineRow | undefined;
    if (!existingRow) {
      throw new Error(`Budget line not found: ${id}`);
    }

    const existing = mapBudgetRow(existingRow);
    const nextVersion = existing.version + 1;
    const updatedAt = new Date().toISOString();
    const activeHash = computeBudgetHash({
      id: existing.id,
      code: existing.code,
      name: existing.name,
      allocatedAmount: newAllocatedAmount,
      version: nextVersion,
      ordinanceRef,
    });

    db.prepare(`
      UPDATE budget_lines
      SET allocated_amount = ?,
          version = ?,
          ordinance_ref = ?,
          active_hash = ?,
          updated_by_role = ?,
          updated_at = ?
      WHERE id = ?
    `).run(
      newAllocatedAmount,
      nextVersion,
      ordinanceRef,
      activeHash,
      updatedByRole,
      updatedAt,
      id
    );

    const updatedLine: BudgetLine = {
      ...existing,
      allocatedAmount: newAllocatedAmount,
      version: nextVersion,
      ordinanceRef,
      activeHash,
      updatedByRole,
      updatedAt,
    };

    const existingCountRow = db
      .prepare(
        "SELECT COUNT(*) as cnt FROM ledger_documents WHERE doc_type = 'SUPPLEMENTAL_BUDGET'"
      )
      .get() as { cnt: number };
    const suppNum = String((existingCountRow?.cnt ?? 0) + 1).padStart(2, "0");

    const supplementalDocument = insertLedgerDocTx(db, {
      id: `DOC-SUPP-${suppNum}-V${nextVersion}-${Date.now().toString(36).toUpperCase()}`,
      docCode: `SUPP-ORD-${suppNum}-V${nextVersion}`,
      title: `Supplemental Budget Amendment — ${existing.name}`,
      docType: "SUPPLEMENTAL_BUDGET",
      office: "Barangay Treasurer",
      preparedByRole: updatedByRole,
      approvedByRole: "Punong Barangay",
      period: "CY 2026",
      version: nextVersion,
      parentId: BASE_ORDINANCE_DOC_ID,
      payload: {
        budgetLineId: existing.id,
        budgetLineCode: existing.code,
        budgetLineName: existing.name,
        previousAllocatedAmount: existing.allocatedAmount,
        newAllocatedAmount,
        previousVersion: existing.version,
        newVersion: nextVersion,
        previousHash: existing.activeHash,
        newBudgetHash: activeHash,
        ordinanceRef,
        reason,
      },
      piiRedacted: false,
      aiStatus: "NONE",
      createdAt: updatedAt,
    });

    db.exec("COMMIT");
    return { budgetLine: updatedLine, supplementalDocument };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export interface CreateVoucherInput {
  refNo?: string;
  title: string;
  payeeLabel: string;
  budgetLineId: string;
  amount: number;
  submittedByRole?: string;
  citedBudgetVersion?: number;
  citedBudgetHash?: string;
  status?: VoucherStatus;
}

export function createVoucher(input: CreateVoucherInput): Voucher {
  const db = getDb();
  const line = getBudgetLineById(input.budgetLineId);
  if (!line) {
    throw new Error(`Budget line not found: ${input.budgetLineId}`);
  }

  const countRow = db
    .prepare("SELECT COUNT(*) as cnt FROM vouchers")
    .get() as { cnt: number };
  const nextNum = 14 + (countRow?.cnt ?? 0);
  const requestedRef = input.refNo?.trim();
  let id = requestedRef || `DV-2026-${String(nextNum).padStart(3, "0")}`;
  const exists = db.prepare("SELECT id FROM vouchers WHERE id = ?").get(id);
  if (exists) {
    id = `DV-2026-${Date.now().toString().slice(-4)}`;
  }

  const voucher: Voucher = {
    id,
    refNo: requestedRef || id,
    title: input.title,
    payeeLabel: input.payeeLabel,
    budgetLineId: line.id,
    amount: input.amount,
    citedBudgetVersion: input.citedBudgetVersion ?? line.version,
    citedBudgetHash: input.citedBudgetHash ?? line.activeHash,
    status: input.status ?? "PENDING",
    submittedByRole: input.submittedByRole ?? "BAC Chair",
    createdAt: new Date().toISOString(),
  };

  db.prepare(`
    INSERT INTO vouchers (
      id, ref_no, title, payee_label, budget_line_id, amount,
      cited_budget_version, cited_budget_hash, status, submitted_by_role, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    voucher.id,
    voucher.refNo,
    voucher.title,
    voucher.payeeLabel,
    voucher.budgetLineId,
    voucher.amount,
    voucher.citedBudgetVersion,
    voucher.citedBudgetHash,
    voucher.status,
    voucher.submittedByRole,
    voucher.createdAt
  );

  return voucher;
}

export function tamperDocumentForDemo(docId = "DOC-BFR-Q2"): LedgerDocument {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM ledger_documents WHERE id = ?")
    .get(docId) as unknown as LedgerDocRow | undefined;
  if (!row) {
    throw new Error(`Document not found: ${docId}`);
  }

  const existingBackup = db
    .prepare("SELECT doc_id FROM tamper_backups WHERE doc_id = ?")
    .get(docId);

  if (!existingBackup) {
    db.prepare(
      "INSERT INTO tamper_backups (doc_id, original_payload_json, tampered_at) VALUES (?, ?, ?)"
    ).run(docId, row.payload_json, new Date().toISOString());
  }

  const parsed = safeParseJson<Record<string, unknown>>(row.payload_json);
  const tamperedPayload = parsed.ok
    ? {
        ...parsed.value,
        unauthorizedEditNote:
          "SIMULATED TAMPER: Altered after seal without recomputing SHA-256.",
        simulatedAlteredAmount: 985_000,
      }
    : { rawTampered: row.payload_json + " [TAMPERED]" };

  const newPayloadJson = JSON.stringify(tamperedPayload);
  db.prepare("UPDATE ledger_documents SET payload_json = ? WHERE id = ?").run(
    newPayloadJson,
    docId
  );

  return mapDocRow({
    ...row,
    payload_json: newPayloadJson,
  });
}

export function restoreTamperedDocument(docId?: string): number {
  const db = getDb();
  const backups = docId
    ? (db
        .prepare("SELECT * FROM tamper_backups WHERE doc_id = ?")
        .all(docId) as unknown as {
        doc_id: string;
        original_payload_json: string;
      }[])
    : (db
        .prepare("SELECT * FROM tamper_backups")
        .all() as unknown as {
        doc_id: string;
        original_payload_json: string;
      }[]);

  if (backups.length === 0) {
    return 0;
  }

  db.exec("BEGIN");
  try {
    const updateDoc = db.prepare(
      "UPDATE ledger_documents SET payload_json = ? WHERE id = ?"
    );
    const deleteBackup = db.prepare(
      "DELETE FROM tamper_backups WHERE doc_id = ?"
    );
    for (const b of backups) {
      updateDoc.run(b.original_payload_json, b.doc_id);
      deleteBackup.run(b.doc_id);
    }
    db.exec("COMMIT");
    return backups.length;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/* ---------------- Hash-Keyed AI Cache Helpers ---------------- */

export interface AiCacheRecord {
  cacheKey: string;
  kind: string;
  ledgerHash: string;
  modelUsed: string;
  payloadJson: string;
  hitCount: number;
  createdAt: string;
  lastHitAt: string | null;
}

interface AiCacheRow {
  cache_key: string;
  kind: string;
  ledger_hash: string;
  model_used: string;
  payload_json: string;
  hit_count: number;
  created_at: string;
  last_hit_at: string | null;
}

export function getLocalAiCache(cacheKey: string): AiCacheRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM ai_cache WHERE cache_key = ?")
    .get(cacheKey) as unknown as AiCacheRow | undefined;
  if (!row) return null;

  const now = new Date().toISOString();
  db.prepare(
    "UPDATE ai_cache SET hit_count = hit_count + 1, last_hit_at = ? WHERE cache_key = ?"
  ).run(now, cacheKey);

  return {
    cacheKey: row.cache_key,
    kind: row.kind,
    ledgerHash: row.ledger_hash,
    modelUsed: row.model_used,
    payloadJson: row.payload_json,
    hitCount: Number(row.hit_count) + 1,
    createdAt: row.created_at,
    lastHitAt: now,
  };
}

export function setLocalAiCache(input: {
  cacheKey: string;
  kind: string;
  ledgerHash: string;
  modelUsed: string;
  payloadJson: string;
  createdAt?: string;
}): void {
  const db = getDb();
  const createdAt = input.createdAt ?? new Date().toISOString();
  db.prepare(`
    INSERT INTO ai_cache (
      cache_key, kind, ledger_hash, model_used, payload_json, hit_count, created_at, last_hit_at
    ) VALUES (?, ?, ?, ?, ?, 0, ?, NULL)
    ON CONFLICT(cache_key) DO UPDATE SET
      model_used = excluded.model_used,
      payload_json = excluded.payload_json,
      ledger_hash = excluded.ledger_hash,
      created_at = excluded.created_at
  `).run(
    input.cacheKey,
    input.kind,
    input.ledgerHash,
    input.modelUsed,
    input.payloadJson,
    createdAt
  );
}

export function getAiCacheStats(): {
  entries: number;
  totalHits: number;
  estimatedTokensSaved: number;
} {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT COUNT(*) as entries, COALESCE(SUM(hit_count), 0) as total_hits FROM ai_cache"
    )
    .get() as unknown as { entries: number; total_hits: number };
  const entries = Number(row?.entries ?? 0);
  const totalHits = Number(row?.total_hits ?? 0);
  return {
    entries,
    totalHits,
    estimatedTokensSaved: totalHits * 850,
  };
}

export function clearLocalAiCache(): number {
  const db = getDb();
  const before = db
    .prepare("SELECT COUNT(*) as cnt FROM ai_cache")
    .get() as unknown as { cnt: number };
  db.exec("DELETE FROM ai_cache");
  return Number(before?.cnt ?? 0);
}

/* ---------------- Evidence File Vault Helpers ---------------- */

export interface EvidenceRecord {
  id: string;
  docId: string | null;
  fileName: string;
  mimeType: string;
  sha256: string;
  storageMode: EvidenceStorageMode;
  cloudUrl: string | null;
  localPath: string | null;
  sizeBytes: number;
  createdAt: string;
}

interface EvidenceRow {
  id: string;
  doc_id: string | null;
  file_name: string;
  mime_type: string;
  sha256: string;
  storage_mode: EvidenceStorageMode;
  cloud_url: string | null;
  local_path: string | null;
  size_bytes: number;
  created_at: string;
}

export function saveEvidenceRecord(record: EvidenceRecord): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO evidence_files (
      id, doc_id, file_name, mime_type, sha256, storage_mode, cloud_url, local_path, size_bytes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.docId,
    record.fileName,
    record.mimeType,
    record.sha256,
    record.storageMode,
    record.cloudUrl,
    record.localPath,
    record.sizeBytes,
    record.createdAt
  );
}

export function getEvidenceRecord(id: string): EvidenceRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM evidence_files WHERE id = ?")
    .get(id) as unknown as EvidenceRow | undefined;
  if (!row) return null;
  return {
    id: row.id,
    docId: row.doc_id,
    fileName: row.file_name,
    mimeType: row.mime_type,
    sha256: row.sha256,
    storageMode: row.storage_mode,
    cloudUrl: row.cloud_url,
    localPath: row.local_path,
    sizeBytes: Number(row.size_bytes),
    createdAt: row.created_at,
  };
}

export function getEvidenceCount(): number {
  const db = getDb();
  const row = db
    .prepare("SELECT COUNT(*) as cnt FROM evidence_files")
    .get() as unknown as { cnt: number };
  return Number(row?.cnt ?? 0);
}
