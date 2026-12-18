import { toEnglishDigits } from "@/lib/results/grading";
import {
  BD_PHONE_REGEX,
  normalizeBdPhone,
  normalizeDigits,
} from "@/lib/validation/admission";

export const FATWA_QUESTION_MAX_WORDS = 500;
export const FATWA_QUESTION_MAX_CHARS = 8000;
export const SEARCH_QUERY_MAX_LENGTH = 160;

export interface DarulIftaCategoryMeta {
  key: "PRAYER" | "ZAKAT" | "COMMERCE" | "FAMILY" | "TAHARAT";
  nameBn: string;
  nameEn: string;
  aliases: string[];
}

export const DARUL_IFTA_CATEGORIES: DarulIftaCategoryMeta[] = [
  {
    key: "PRAYER",
    nameBn: "নামাজ ও ইবাদত",
    nameEn: "Prayer & Worship",
    aliases: [
      "prayer",
      "prayer & worship",
      "salah",
      "salat",
      "namaz",
      "নামাজ ও ইবাদত",
      "সালাত ও তিলাওয়াত",
    ],
  },
  {
    key: "ZAKAT",
    nameBn: "যাকাত ও ফিতরা",
    nameEn: "Zakat & Fitrah",
    aliases: ["zakat", "zakat & fitrah", "fitrah", "যাকাত ও ফিতরা"],
  },
  {
    key: "COMMERCE",
    nameBn: "মুয়ামালাত ও ব্যবসা",
    nameEn: "Commerce & Trade",
    aliases: [
      "commerce",
      "commerce & trade",
      "muamalat",
      "business",
      "trade",
      "মুয়ামালাত ও ব্যবসা",
      "মুআমালাত ও ব্যবসা",
    ],
  },
  {
    key: "FAMILY",
    nameBn: "পারিবারিক আইন",
    nameEn: "Family & Marriage",
    aliases: [
      "family",
      "family & marriage",
      "marriage",
      "nikah",
      "talaq",
      "পারিবারিক আইন",
    ],
  },
  {
    key: "TAHARAT",
    nameBn: "পবিত্রতা ও তাহারাত",
    nameEn: "Taharat & Purity",
    aliases: [
      "taharat",
      "taharat & purity",
      "purity",
      "taharah",
      "wudu",
      "পবিত্রতা ও তাহারাত",
    ],
  },
];

// Dangerous directional override / isolate / invisible control chars (Bidi spoofing)
const BIDI_SPOOF_REGEX = /[\u202A-\u202E\u2066-\u2069\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

// XSS / HTML injection & explicit SQL DDL/injection tokens for Ask/Track inputs
const DANGEROUS_MARKUP_REGEX =
  /<\s*\/?\s*(script|iframe|object|embed|svg|img|style|link)[^>]*>|on\w+\s*=|javascript:/i;

const SQLI_PATTERN_REGEX =
  /(\b(DROP|DELETE|INSERT|UPDATE|UNION|ALTER|EXEC|TRUNCATE)\b\s+(TABLE|FROM|SELECT|INTO|DATABASE))|('(\s+)?OR(\s+)?'?\d+'?='?\d+)|(--|\/\*|\*\/)/i;

const PATH_TRAVERSAL_REGEX = /\.\.[/\\]/;

const SAFE_TRACKING_CODE_REGEX = /^(?:IF|DI|TEST)-[A-Z0-9]{2,12}(?:-[A-Z0-9]{1,12}){1,3}$/;
const SAFE_FATWA_NUMBER_REGEX = /^[A-Z0-9]{2,12}(?:-[A-Z0-9]{1,12}){1,4}$/;

/**
 * Strips Bidi spoofing overrides (\u202E etc.) and ASCII control bytes
 * while preserving Arabic letters, Tashkeel diacritics, Quranic brackets, and Bangla text.
 */
export function sanitizeBidiAndControlChars(raw: string): string {
  return String(raw ?? "").replace(BIDI_SPOOF_REGEX, "");
}

export function stripArabicTashkeel(raw: string): string {
  return String(raw ?? "").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
}

/**
 * Counts real words across Bangla, Arabic (with Tashkeel), English, and mixed prose.
 * Ignores extra newlines, tabs, multiple spaces, and isolated punctuation tokens.
 */
export function countMultilingualWords(raw: string): number {
  const cleaned = sanitizeBidiAndControlChars(raw).trim();
  if (!cleaned) return 0;
  const tokens = cleaned.split(/\s+/);
  let count = 0;
  for (const token of tokens) {
    if (/[\p{L}\p{N}]/u.test(token)) {
      count += 1;
    }
  }
  return count;
}

export function validateQuestionBodyWordLimit(raw: string): {
  valid: boolean;
  wordCount: number;
  sanitized: string;
  error?: string;
} {
  const rawStr = String(raw ?? "");
  const sanitized = sanitizeBidiAndControlChars(rawStr).trim();
  if (
    rawStr.includes("\x00") ||
    DANGEROUS_MARKUP_REGEX.test(sanitized) ||
    PATH_TRAVERSAL_REGEX.test(sanitized)
  ) {
    return {
      valid: false,
      wordCount: countMultilingualWords(sanitized),
      sanitized: "",
      error: "অবৈধ এইচটিএমএল, পাথ বা স্ক্রিপ্ট ট্যাগ অনুমোদিত নয়।",
    };
  }

  const wordCount = countMultilingualWords(sanitized);
  if (sanitized.length > FATWA_QUESTION_MAX_CHARS) {
    return {
      valid: false,
      wordCount,
      sanitized,
      error: `প্রশ্নের বিবরণ সর্বোচ্চ ${FATWA_QUESTION_MAX_CHARS} অক্ষরের মধ্যে হতে হবে।`,
    };
  }
  if (wordCount === 0) {
    return {
      valid: false,
      wordCount: 0,
      sanitized,
      error: "অনুগ্রহ করে আপনার মাসআলার বিস্তারিত বিবরণ লিখুন।",
    };
  }

  if (wordCount > FATWA_QUESTION_MAX_WORDS) {
    return {
      valid: false,
      wordCount,
      sanitized,
      error: `প্রশ্নের বিবরণ সর্বোচ্চ ৫০০ শব্দের মধ্যে হতে হবে (বর্তমান: ${wordCount} শব্দ)।`,
    };
  }

  return { valid: true, wordCount, sanitized };
}

export function validateMobilePhone(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const cleaned = sanitizeBidiAndControlChars(raw).trim();
  if (!cleaned) {
    return {
      valid: false,
      normalized: "",
      error: "মোবাইল নম্বর আবশ্যক (যেমন: +880 1712-345678)।",
    };
  }
  const normalized = normalizeBdPhone(normalizeDigits(cleaned));
  if (!BD_PHONE_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized: "",
      error: "সঠিক বাংলাদেশী মোবাইল নম্বর দিন (013–019)।",
    };
  }
  return { valid: true, normalized };
}

export function resolveCategory(raw?: string | null): DarulIftaCategoryMeta | null {
  const cleaned = sanitizeBidiAndControlChars(String(raw ?? ""))
    .trim()
    .toLowerCase();
  if (!cleaned) return null;

  for (const cat of DARUL_IFTA_CATEGORIES) {
    if (
      cat.key.toLowerCase() === cleaned ||
      cat.nameBn.toLowerCase() === cleaned ||
      cat.nameEn.toLowerCase() === cleaned ||
      cat.aliases.some((alias) => alias.toLowerCase() === cleaned)
    ) {
      return cat;
    }
  }
  return null;
}

export function resolveCategoryFilter(raw?: string | null): {
  valid: boolean;
  categoryBn?: string;
  error?: string;
} {
  const cleaned = sanitizeBidiAndControlChars(String(raw ?? "")).trim();
  if (
    !cleaned ||
    cleaned.toUpperCase() === "ALL" ||
    cleaned === "সকল"
  ) {
    return { valid: true, categoryBn: undefined };
  }

  const matched = resolveCategory(cleaned);
  if (!matched) {
    return {
      valid: false,
      error: "অবৈধ ফতোয়া ক্যাটাগরি।",
    };
  }

  return { valid: true, categoryBn: matched.nameBn };
}

export function normalizeTrackingCode(raw: string): string {
  const asciiDigits = toEnglishDigits(sanitizeBidiAndControlChars(raw))
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/\s+/g, "")
    .trim()
    .replace(/^আইএফ/u, "IF")
    .replace(/^ডিআই/u, "DI")
    .toUpperCase();
  return asciiDigits;
}

export function validateTrackingCode(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const cleaned = sanitizeBidiAndControlChars(raw);
  if (!cleaned.trim()) {
    return {
      valid: false,
      normalized: "",
      error: "ট্র্যাকিং কোড লিখুন (যেমন: IF-1448-0032)।",
    };
  }
  if (DANGEROUS_MARKUP_REGEX.test(cleaned) || SQLI_PATTERN_REGEX.test(cleaned)) {
    return {
      valid: false,
      normalized: "",
      error: "অবৈধ ট্র্যাকিং কোড ফরম্যাট।",
    };
  }

  const normalized = normalizeTrackingCode(cleaned);
  if (!SAFE_TRACKING_CODE_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized: "",
      error: "সঠিক ট্র্যাকিং কোড দিন (যেমন: IF-1448-0032)।",
    };
  }

  return { valid: true, normalized };
}

export function normalizeFatwaNumber(raw: string): string {
  return toEnglishDigits(sanitizeBidiAndControlChars(raw))
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/\s+/g, "")
    .trim()
    .toUpperCase();
}

export function validateFatwaNumber(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const cleaned = sanitizeBidiAndControlChars(raw);
  if (!cleaned.trim()) {
    return { valid: false, normalized: "", error: "ফতোয়া নম্বর প্রয়োজন।" };
  }
  if (
    DANGEROUS_MARKUP_REGEX.test(cleaned) ||
    SQLI_PATTERN_REGEX.test(cleaned) ||
    cleaned.includes("..") ||
    cleaned.includes("/") ||
    cleaned.includes("\\")
  ) {
    return { valid: false, normalized: "", error: "অবৈধ ফতোয়া নম্বর।" };
  }
  const normalized = normalizeFatwaNumber(cleaned);
  if (!SAFE_FATWA_NUMBER_REGEX.test(normalized)) {
    return { valid: false, normalized: "", error: "অবৈধ ফতোয়া নম্বর ফরম্যাট।" };
  }
  return { valid: true, normalized };
}

export function clampPagination(
  rawPage?: string | number | null,
  rawLimit?: string | number | null
): { page: number; limit: number; offset: number } {
  const p = Number(rawPage);
  const l = Number(rawLimit);
  const page = Number.isFinite(p) ? Math.min(1000, Math.max(1, Math.trunc(p))) : 1;
  const limit = Number.isFinite(l) ? Math.min(50, Math.max(1, Math.trunc(l))) : 10;
  return { page, limit, offset: (page - 1) * limit };
}

export function normalizeSearchQuery(raw?: string | null): {
  query: string;
  tooLong: boolean;
  hasDangerousMarkup: boolean;
} {
  const sanitized = sanitizeBidiAndControlChars(String(raw ?? ""))
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const tooLong = sanitized.length > SEARCH_QUERY_MAX_LENGTH;
  const bounded = sanitized.slice(0, SEARCH_QUERY_MAX_LENGTH).trim();
  const hasDangerousMarkup =
    DANGEROUS_MARKUP_REGEX.test(String(raw ?? "")) ||
    SQLI_PATTERN_REGEX.test(String(raw ?? ""));

  return {
    query: toEnglishDigits(bounded),
    tooLong,
    hasDangerousMarkup,
  };
}

export interface AskFatwaInput {
  category: string;
  askerName?: string | null;
  askerPhone: string;
  questionTitleBn: string;
  questionBodyBn: string;
}

export interface AskFatwaValidationResult {
  valid: boolean;
  data?: {
    category: string;
    askerName: string | null;
    askerPhone: string;
    questionTitleBn: string;
    questionBodyBn: string;
    wordCount: number;
  };
  errors: Partial<Record<keyof AskFatwaInput, string>>;
}

export function validateAskFatwaInput(
  input: Partial<AskFatwaInput>
): AskFatwaValidationResult {
  const errors: Partial<Record<keyof AskFatwaInput, string>> = {};

  const categoryMeta = resolveCategory(input.category);
  if (!categoryMeta) {
    errors.category = "অনুগ্রহ করে সঠিক একটি বিষয় নির্বাচন করুন।";
  }

  const rawNameOrig = String(input.askerName ?? "");
  const rawName = sanitizeBidiAndControlChars(rawNameOrig).trim();
  if (
    rawNameOrig.includes("\x00") ||
    (rawName &&
      (DANGEROUS_MARKUP_REGEX.test(rawName) ||
        SQLI_PATTERN_REGEX.test(rawName) ||
        PATH_TRAVERSAL_REGEX.test(rawName)))
  ) {
    errors.askerName = "নামে অবৈধ অক্ষর বা চিহ্ন রয়েছে।";
  }
  const safeName = rawName.length > 0 ? rawName.slice(0, 100) : null;

  const phoneCheck = validateMobilePhone(String(input.askerPhone ?? ""));
  if (!phoneCheck.valid) {
    errors.askerPhone = phoneCheck.error;
  }

  const rawTitleOrig = String(input.questionTitleBn ?? "");
  const rawTitle = sanitizeBidiAndControlChars(rawTitleOrig).trim();
  if (!rawTitle || rawTitle.length < 4) {
    errors.questionTitleBn = "প্রশ্নের সংক্ষিপ্ত শিরোনাম লিখুন (কমপক্ষে ৪ অক্ষর)।";
  } else if (
    rawTitleOrig.includes("\x00") ||
    rawTitle.length > 240 ||
    DANGEROUS_MARKUP_REGEX.test(rawTitle) ||
    SQLI_PATTERN_REGEX.test(rawTitle) ||
    PATH_TRAVERSAL_REGEX.test(rawTitle)
  ) {
    errors.questionTitleBn = "শিরোনামটি অবৈধ অথবা অনুমোদিত সীমার চেয়ে দীর্ঘ।";
  }

  const bodyCheck = validateQuestionBodyWordLimit(String(input.questionBodyBn ?? ""));
  if (!bodyCheck.valid) {
    errors.questionBodyBn = bodyCheck.error;
  } else if (SQLI_PATTERN_REGEX.test(bodyCheck.sanitized)) {
    errors.questionBodyBn = "প্রশ্নের বিবরণে অবৈধ সিনট্যাক্স পাওয়া গেছে।";
  }

  if (Object.keys(errors).length > 0 || !categoryMeta || !phoneCheck.valid || !bodyCheck.valid) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    data: {
      category: categoryMeta.nameBn,
      askerName: safeName,
      askerPhone: phoneCheck.normalized,
      questionTitleBn: rawTitle,
      questionBodyBn: bodyCheck.sanitized,
      wordCount: bodyCheck.wordCount,
    },
  };
}
