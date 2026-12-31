import { describe, expect, it } from "vitest";
import {
  GENESIS_HASH,
  canonicalStringify,
  computeBudgetHash,
  computeDocumentHash,
} from "@/lib/crypto";
import { redactPii } from "@/lib/privacy";

describe("crypto determinism and SHA-256 helpers", () => {
  it("produces identical canonical JSON regardless of key insertion order", () => {
    const a = { z: 1, a: { d: 2, b: [3, { y: 4, x: 5 }] } };
    const b = { a: { b: [3, { x: 5, y: 4 }], d: 2 }, z: 1 };
    expect(canonicalStringify(a)).toBe(canonicalStringify(b));
  });

  it("computes deterministic document hashes and detects payload or link changes", () => {
    const payload = { amount: 80_000, title: "Procurement of 1 Laptop" };
    const h1 = computeDocumentHash(payload, GENESIS_HASH);
    const h2 = computeDocumentHash(
      { title: "Procurement of 1 Laptop", amount: 80_000 },
      GENESIS_HASH
    );
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);

    const hTamperedPayload = computeDocumentHash(
      { ...payload, amount: 80_001 },
      GENESIS_HASH
    );
    const hTamperedLink = computeDocumentHash(payload, "f".repeat(64));
    expect(hTamperedPayload).not.toBe(h1);
    expect(hTamperedLink).not.toBe(h1);
  });

  it("computes distinct budget hashes across versions and allocations", () => {
    const base = {
      id: "BL-CO-01",
      code: "1-07-05-030",
      name: "Capital Outlay — Procurement of 1 Laptop",
      allocatedAmount: 80_000,
      version: 1,
      ordinanceRef: "Res. 014 / Ord. 04 S. 2025",
    };
    const v1Hash = computeBudgetHash(base);
    const v2Hash = computeBudgetHash({
      ...base,
      allocatedAmount: 40_000,
      version: 2,
    });
    expect(v1Hash).toHaveLength(64);
    expect(v2Hash).toHaveLength(64);
    expect(v2Hash).not.toBe(v1Hash);
  });
});

describe("RA 10173 privacy scrubber", () => {
  it("redacts PH phones, emails, case IDs, and labeled personal names", () => {
    const sample = [
      "CRIM CASE NO. M-CDO-26-00000-CR",
      "CIVIL CASE NO. 2026-1024",
      "Accused: Juan Dela Cruz",
      "Plaintiff: Maria Santos versus Pedro Reyes",
      "Contact: +63 917 000 1234 or 0918-555-6789",
      "Email: juan.sample@example.ph",
      "Payee Name: Elena Ramos",
    ].join("\n");

    const res = redactPii(sample);
    expect(res.wasRedacted).toBe(true);
    expect(res.redactedText).toContain("[REDACTED_CASE_ID]");
    expect(res.redactedText).toContain("[REDACTED_PHONE]");
    expect(res.redactedText).toContain("[REDACTED_EMAIL]");
    expect(res.redactedText).toContain("[REDACTED_PERSON]");
    expect(res.redactedText).not.toContain("Juan Dela Cruz");
    expect(res.redactedText).not.toContain("Maria Santos");
    expect(res.redactedText).not.toContain("Pedro Reyes");
    expect(res.redactedText).not.toContain("Elena Ramos");
    expect(res.redactedText).not.toContain("0918-555-6789");
    expect(res.redactedText).not.toContain("juan.sample@example.ph");

    const findingMap = new Map(res.findings.map((f) => [f.type, f.count]));
    expect(findingMap.get("CASE_ID")).toBe(2);
    expect(findingMap.get("PHONE")).toBe(2);
    expect(findingMap.get("EMAIL")).toBe(1);
    expect(findingMap.get("PERSON_NAME")).toBe(4);
  });

  it("leaves anonymized institutional text untouched", () => {
    const clean =
      "Payee: Northern Tech Supplies Trading (Mock). Resident: requested assistance on BFDP Q3 report.";
    const res = redactPii(clean);
    expect(res.wasRedacted).toBe(false);
    expect(res.findings).toEqual([]);
    expect(res.redactedText).toBe(clean);
  });
});
