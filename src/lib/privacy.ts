import type { PiiFinding } from "./types";

export interface RedactionResult {
  redactedText: string;
  findings: PiiFinding[];
  wasRedacted: boolean;
}

const PHONE_REGEX =
  /(?:\+63[\s-]?9\d{2}[\s-]?\d{3}[\s-]?\d{4}|\b09\d{2}[-\s]?\d{3}[-\s]?\d{4}\b)/g;

const EMAIL_REGEX =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

const CASE_ID_REGEX =
  /\b(?:CRIM(?:INAL)?\.?\s*CASE\s*NO\.?|CIVIL\s*CASE\s*NO\.?|SPEC\.?\s*PROC\.?\s*NO\.?|OMB-[A-Z]-\w+)\s*[A-Z0-9-]+(?:\/[A-Z0-9-]+)*/gi;

// Label is matched case-insensitively; the trailing slice stops before the next label/delimiter.
const LABELED_PERSON_REGEX =
  /((?:\bAccused|\bPlaintiff|\bRespondent|\bComplainant|\bPayee\s+Name|\bResident|\bCitizen|\bClient\s+Name|\bBeneficiary|\bversus|\bvs\.?)\s*:?\s+)((?:(?!\b(?:versus|vs\.?|Accused|Plaintiff|Respondent|Complainant|Payee\s+Name|Resident|Citizen|Client\s+Name|Beneficiary)\b)[^\r\n,;|()]){2,64})/gi;

const NON_NAME_WORDS =
  /^(?:Mock|Sample|Office|Barangay|Department|City|Municipal|None|N\/A|Unknown|Trading|Solutions|Corp|Corporation|Vendor|Pool|The|All|Public|Local|National|Republic|Philippines)$/i;

const NAME_TOKEN_REGEX =
  /^(?:[A-Z][A-Za-z.'-]*|de|del|dela|la|san|sta\.?|jr\.?|sr\.?)$/;

function extractLeadingPersonName(segment: string): {
  name: string;
  rest: string;
} | null {
  const words = segment.trimStart().split(/(\s+)/);
  const leadingSpacesLen = segment.length - segment.trimStart().length;
  const collected: string[] = [];
  let cursor = leadingSpacesLen;
  let tokenCount = 0;

  for (let i = 0; i < words.length; i += 2) {
    const word = words[i];
    const space = words[i + 1] ?? "";
    if (!word) break;

    const cleanWord = word.replace(/[.:]+$/, "");
    if (
      tokenCount >= 5 ||
      !NAME_TOKEN_REGEX.test(word) ||
      (tokenCount === 0 && !/^[A-Z]/.test(word)) ||
      (tokenCount === 0 && NON_NAME_WORDS.test(cleanWord))
    ) {
      break;
    }

    collected.push(word);
    tokenCount += 1;
    cursor += word.length;
    if (space) {
      cursor += space.length;
    } else {
      break;
    }

    // Stop before trailing punctuation like a period ending a sentence.
    if (/[!?]$/.test(word)) break;
  }

  if (tokenCount === 0) return null;
  const name = collected.join(" ").trim();
  const rest = segment.slice(
    leadingSpacesLen +
      segment.slice(leadingSpacesLen).indexOf(collected[0]) +
      collected.join(" ").length
  );
  // Compute clean remainder preserving spacing after name.
  const firstIdx = segment.indexOf(collected[0]);
  const lastToken = collected[collected.length - 1];
  const endIdx =
    tokenCount === 1
      ? firstIdx + lastToken.length
      : (() => {
          let pos = firstIdx;
          for (const tk of collected) {
            const found = segment.indexOf(tk, pos);
            pos = found + tk.length;
          }
          return pos;
        })();
  void cursor;
  void rest;

  return {
    name,
    rest: segment.slice(endIdx),
  };
}

export function redactPii(input: string): RedactionResult {
  if (!input) {
    return {
      redactedText: "",
      findings: [],
      wasRedacted: false,
    };
  }

  let redactedText = input;
  const counts: Record<PiiFinding["type"], number> = {
    PHONE: 0,
    EMAIL: 0,
    CASE_ID: 0,
    PERSON_NAME: 0,
  };

  redactedText = redactedText.replace(CASE_ID_REGEX, () => {
    counts.CASE_ID += 1;
    return "[REDACTED_CASE_ID]";
  });

  redactedText = redactedText.replace(EMAIL_REGEX, () => {
    counts.EMAIL += 1;
    return "[REDACTED_EMAIL]";
  });

  redactedText = redactedText.replace(PHONE_REGEX, () => {
    counts.PHONE += 1;
    return "[REDACTED_PHONE]";
  });

  redactedText = redactedText.replace(
    LABELED_PERSON_REGEX,
    (match, prefix: string, trailing: string) => {
      if (trailing.trimStart().startsWith("[REDACTED")) {
        return match;
      }
      const parsed = extractLeadingPersonName(trailing);
      if (!parsed) {
        return match;
      }
      counts.PERSON_NAME += 1;
      return `${prefix}[REDACTED_PERSON]${parsed.rest}`;
    }
  );

  const findings: PiiFinding[] = (
    ["PHONE", "EMAIL", "CASE_ID", "PERSON_NAME"] as PiiFinding["type"][]
  )
    .filter((type) => counts[type] > 0)
    .map((type) => ({ type, count: counts[type] }));

  return {
    redactedText,
    findings,
    wasRedacted: findings.length > 0,
  };
}

export function redactDeep<T>(value: T): { value: T; wasRedacted: boolean } {
  if (typeof value === "string") {
    const res = redactPii(value);
    return {
      value: res.redactedText as T,
      wasRedacted: res.wasRedacted,
    };
  }

  if (Array.isArray(value)) {
    let wasRedacted = false;
    const next = value.map((item) => {
      const res = redactDeep(item);
      if (res.wasRedacted) wasRedacted = true;
      return res.value;
    });
    return { value: next as T, wasRedacted };
  }

  if (value !== null && typeof value === "object") {
    let wasRedacted = false;
    const next: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      const res = redactDeep(entry);
      if (res.wasRedacted) wasRedacted = true;
      next[key] = res.value;
    }
    return { value: next as T, wasRedacted };
  }

  return { value, wasRedacted: false };
}
