import { toEnglishDigits } from "@/lib/results/grading";

const SAFE_ROLL_REGEX = /^[\p{Script=Bengali}A-Za-z0-9\-_]{3,32}$/u;
const SAFE_DEPT_SLUG_REGEX = /^[a-z0-9\-]{1,64}$/;
const SAFE_HASH_REGEX = /^[a-fA-F0-9]{16,64}$/;
const SQLI_KEYWORDS_REGEX =
  /\b(DROP|DELETE|INSERT|UPDATE|UNION|SELECT|ALTER|EXEC)\b|--|\/\*|\*\/|;|'|"|<|>|\\|\x00/i;

export function normalizeRollNumber(raw: string): string {
  return toEnglishDigits(String(raw ?? ""))
    .trim()
    .replace(/\s+/g, "")
    .toUpperCase();
}

export function validateRollNumber(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const input = String(raw ?? "");
  if (!input || input.trim().length === 0) {
    return {
      valid: false,
      normalized: "",
      error: "অনুগ্রহ করে রোল নম্বর লিখুন। (Roll Number is required)",
    };
  }

  if (SQLI_KEYWORDS_REGEX.test(input)) {
    return {
      valid: false,
      normalized: "",
      error: "অবৈধ রোল নম্বর ফরম্যাট। (Invalid Roll Number characters)",
    };
  }

  const normalized = normalizeRollNumber(input);
  if (!SAFE_ROLL_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized: "",
      error:
        "সঠিক রোল নম্বর দিন (যেমন: JM-HIFZ-101)। (Enter a valid Roll Number)",
    };
  }

  return { valid: true, normalized };
}

export function validateDepartmentFilter(raw?: string | null): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  if (!raw || raw.trim() === "" || raw.trim().toUpperCase() === "ALL") {
    return { valid: true, normalized: undefined };
  }
  const clean = raw.trim().toLowerCase();
  if (!SAFE_DEPT_SLUG_REGEX.test(clean)) {
    return {
      valid: false,
      error: "অবৈধ বিভাগ ফিল্টার। (Invalid department filter)",
    };
  }
  return { valid: true, normalized: clean };
}

export function validateTermFilter(raw?: string | null): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  if (!raw || raw.trim() === "" || raw.trim().toUpperCase() === "ALL") {
    return { valid: true, normalized: undefined };
  }
  const clean = raw.trim();
  if (clean.length > 80 || SQLI_KEYWORDS_REGEX.test(clean)) {
    return {
      valid: false,
      error: "অবৈধ পরীক্ষার টার্ম। (Invalid exam term)",
    };
  }
  return { valid: true, normalized: clean };
}

export function validateVerificationHash(raw: string): string | null {
  const clean = String(raw ?? "").trim();
  if (!SAFE_HASH_REGEX.test(clean)) return null;
  return clean.toLowerCase();
}
