import crypto from "node:crypto";
import { getLocalAiCache, setLocalAiCache } from "./db";
import { getFirestoreAiCache, setFirestoreAiCache } from "./firebase-server";
import type { CacheStatus } from "./types";

export function buildAiCacheKey(params: {
  kind: "brief" | "copilot" | "draft";
  ledgerHash: string;
  role: string;
  language: string;
  query: string;
}): string {
  const normalized = [
    params.kind,
    params.ledgerHash,
    params.role.trim().toLowerCase(),
    params.language.trim().toLowerCase(),
    params.query.trim().toLowerCase().replace(/\s+/g, " "),
  ].join("|");
  return crypto.createHash("sha256").update(normalized).digest("hex").slice(0, 32);
}

export async function readHybridAiCache<T>(params: {
  cacheKey: string;
  ledgerHash: string;
  offlineMode: boolean;
}): Promise<{ data: T; status: CacheStatus; modelUsed: string } | null> {
  // 1. Check fast local SQLite cache first (<5ms, zero network)
  const local = getLocalAiCache(params.cacheKey);
  if (local && local.ledgerHash === params.ledgerHash) {
    try {
      return {
        data: JSON.parse(local.payloadJson) as T,
        status: "HIT_LOCAL",
        modelUsed: local.modelUsed,
      };
    } catch {
      // Corrupt entry; fall through to regenerate
    }
  }

  // 2. Check Cloud Firestore mirror when online (shared across barangay offices!)
  if (!params.offlineMode) {
    const remote = await getFirestoreAiCache(params.cacheKey);
    if (remote && remote.ledgerHash === params.ledgerHash) {
      try {
        const parsed = JSON.parse(remote.payloadJson) as T;
        // Backfill local SQLite cache so subsequent reads are instant
        setLocalAiCache({
          cacheKey: params.cacheKey,
          kind: remote.kind,
          ledgerHash: remote.ledgerHash,
          modelUsed: remote.modelUsed,
          payloadJson: remote.payloadJson,
          createdAt: remote.createdAt,
        });
        return {
          data: parsed,
          status: "HIT_FIRESTORE",
          modelUsed: remote.modelUsed,
        };
      } catch {
        // Ignore bad remote cache payload
      }
    }
  }

  return null;
}

export function writeHybridAiCache<T>(params: {
  cacheKey: string;
  kind: "brief" | "copilot" | "draft";
  ledgerHash: string;
  modelUsed: string;
  data: T;
  offlineMode: boolean;
}): void {
  const payloadJson = JSON.stringify(params.data);
  setLocalAiCache({
    cacheKey: params.cacheKey,
    kind: params.kind,
    ledgerHash: params.ledgerHash,
    modelUsed: params.modelUsed,
    payloadJson,
  });

  // Best-effort async mirror to Cloud Firestore when online (never blocks response)
  if (!params.offlineMode) {
    void setFirestoreAiCache({
      cacheKey: params.cacheKey,
      kind: params.kind,
      ledgerHash: params.ledgerHash,
      modelUsed: params.modelUsed,
      payloadJson,
    });
  }
}
