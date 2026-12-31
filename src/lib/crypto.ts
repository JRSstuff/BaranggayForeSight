import { createHash } from "node:crypto";

export const GENESIS_HASH = "0".repeat(64);

function sortKeysDeep(value: unknown): unknown {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  const record = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(record).sort()) {
    const val = record[key];
    if (val !== undefined) {
      sorted[key] = sortKeysDeep(val);
    }
  }
  return sorted;
}

export function canonicalStringify(obj: unknown): string {
  return JSON.stringify(sortKeysDeep(obj));
}

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export function computeDocumentHash(
  payloadObj: unknown,
  previousHash: string
): string {
  return sha256Hex(`${canonicalStringify(payloadObj)}|${previousHash}`);
}

export function computeBudgetHash(line: {
  id: string;
  code: string;
  name: string;
  allocatedAmount: number;
  version: number;
  ordinanceRef: string;
}): string {
  return sha256Hex(
    canonicalStringify({
      allocatedAmount: line.allocatedAmount,
      code: line.code,
      id: line.id,
      name: line.name,
      ordinanceRef: line.ordinanceRef,
      version: line.version,
    })
  );
}

export function safeParseJson<T = Record<string, unknown>>(
  raw: string
): { ok: true; value: T } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(raw) as T };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid JSON payload",
    };
  }
}

export function shortHash(hash: string, length = 10): string {
  if (!hash) return "";
  return hash.slice(0, length);
}
