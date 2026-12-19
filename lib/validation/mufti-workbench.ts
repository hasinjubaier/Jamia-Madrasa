import { sanitizeBidiAndControlChars } from "@/lib/validation/darul-ifta";
import { hasUnsafeTextPattern } from "@/lib/validation/portal-ops";

export const FATWA_ANSWER_MIN_CHARS = 20;
export const FATWA_ANSWER_MAX_CHARS = 8000;
export const ARABIC_HAWALA_MIN_CHARS = 10;
export const ARABIC_HAWALA_MAX_CHARS = 4000;
export const REVISION_NOTE_MIN_CHARS = 5;
export const REVISION_NOTE_MAX_CHARS = 500;

export function sanitizeArabicHawala(raw: string): string {
  // Strips dangerous Bidi override spoof characters (\u202E, \u202D, etc.)
  // while preserving Arabic letters & Tashkeel diacritics intact.
  return sanitizeBidiAndControlChars(String(raw ?? ""))
    .replace(/[ \t]+/g, " ")
    .trim();
}

export function validateFatwaAnswerBn(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== "string") {
    return { valid: false, value: "", error: "বাংলা শরয়ী উত্তর আবশ্যক।" };
  }
  if (hasUnsafeTextPattern(raw)) {
    return {
      valid: false,
      value: "",
      error: "উত্তরে অবৈধ স্ক্রিপ্ট বা অক্ষর অনুমোদিত নয়।",
    };
  }
  const cleaned = sanitizeBidiAndControlChars(raw).trim();
  if (
    cleaned.length < FATWA_ANSWER_MIN_CHARS ||
    cleaned.length > FATWA_ANSWER_MAX_CHARS
  ) {
    return {
      valid: false,
      value: "",
      error: `শরয়ী উত্তর ${FATWA_ANSWER_MIN_CHARS} থেকে ${FATWA_ANSWER_MAX_CHARS} অক্ষরের মধ্যে হতে হবে।`,
    };
  }
  return { valid: true, value: cleaned };
}

export function validateArabicHawalaRtl(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== "string") {
    return {
      valid: false,
      value: "",
      error: "আরবি কিতাবের হাওয়ালা আবশ্যক।",
    };
  }
  if (hasUnsafeTextPattern(raw)) {
    return {
      valid: false,
      value: "",
      error: "আরবি হাওয়ালায় অবৈধ স্ক্রিপ্ট বা অক্ষর অনুমোদিত নয়।",
    };
  }
  const cleaned = sanitizeArabicHawala(raw);
  if (
    cleaned.length < ARABIC_HAWALA_MIN_CHARS ||
    cleaned.length > ARABIC_HAWALA_MAX_CHARS
  ) {
    return {
      valid: false,
      value: "",
      error: `আরবি কিতাবের হাওয়ালা ${ARABIC_HAWALA_MIN_CHARS} থেকে ${ARABIC_HAWALA_MAX_CHARS} অক্ষরের মধ্যে হতে হবে।`,
    };
  }
  return { valid: true, value: cleaned };
}

export function validateFatwaRevisionNote(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== "string") {
    return {
      valid: false,
      value: "",
      error: "সংশোধন নির্দেশনার কারণ লিখুন। (Revision note required)",
    };
  }
  if (hasUnsafeTextPattern(raw)) {
    return {
      valid: false,
      value: "",
      error: "মন্তব্যে অবৈধ স্ক্রিপ্ট বা অক্ষর অনুমোদিত নয়।",
    };
  }
  const cleaned = sanitizeBidiAndControlChars(raw).replace(/\s+/g, " ").trim();
  if (
    cleaned.length < REVISION_NOTE_MIN_CHARS ||
    cleaned.length > REVISION_NOTE_MAX_CHARS
  ) {
    return {
      valid: false,
      value: "",
      error: `সংশোধন নোট ${REVISION_NOTE_MIN_CHARS} থেকে ${REVISION_NOTE_MAX_CHARS} অক্ষরের মধ্যে হতে হবে।`,
    };
  }
  return { valid: true, value: cleaned };
}

export function validateFatwaDraftPayload(raw: unknown): {
  valid: boolean;
  data?: { answerBodyBn: string; arabicHawalaRtl: string };
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ খসড়া অনুরোধ ফরম্যাট।" };
  }
  const rec = raw as Record<string, unknown>;
  const ansCheck = validateFatwaAnswerBn(rec.answerBodyBn);
  if (!ansCheck.valid) return { valid: false, error: ansCheck.error };

  const hawalaCheck = validateArabicHawalaRtl(rec.arabicHawalaRtl);
  if (!hawalaCheck.valid) return { valid: false, error: hawalaCheck.error };

  return {
    valid: true,
    data: {
      answerBodyBn: ansCheck.value,
      arabicHawalaRtl: hawalaCheck.value,
    },
  };
}

export function validateFatwaReviewPayload(raw: unknown): {
  valid: boolean;
  data?: {
    action: "PUBLISH_WITH_SEAL" | "REQUEST_REVISION";
    answerBodyBn?: string;
    arabicHawalaRtl?: string;
    revisionNote?: string;
  };
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ পর্যালোচনা অনুরোধ ফরম্যাট।" };
  }
  const rec = raw as Record<string, unknown>;
  const action = String(rec.action ?? "")
    .trim()
    .toUpperCase();

  if (action !== "PUBLISH_WITH_SEAL" && action !== "REQUEST_REVISION") {
    return {
      valid: false,
      error:
        "সিদ্ধান্ত অ্যাকশন অবশ্যই PUBLISH_WITH_SEAL অথবা REQUEST_REVISION হতে হবে।",
    };
  }

  let answerBodyBn: string | undefined;
  if (rec.answerBodyBn !== undefined && rec.answerBodyBn !== null) {
    const ansCheck = validateFatwaAnswerBn(rec.answerBodyBn);
    if (!ansCheck.valid) return { valid: false, error: ansCheck.error };
    answerBodyBn = ansCheck.value;
  }

  let arabicHawalaRtl: string | undefined;
  if (rec.arabicHawalaRtl !== undefined && rec.arabicHawalaRtl !== null) {
    const hawalaCheck = validateArabicHawalaRtl(rec.arabicHawalaRtl);
    if (!hawalaCheck.valid) return { valid: false, error: hawalaCheck.error };
    arabicHawalaRtl = hawalaCheck.value;
  }

  let revisionNote: string | undefined;
  if (action === "REQUEST_REVISION") {
    const noteCheck = validateFatwaRevisionNote(rec.revisionNote);
    if (!noteCheck.valid) return { valid: false, error: noteCheck.error };
    revisionNote = noteCheck.value;
  }

  return {
    valid: true,
    data: {
      action,
      answerBodyBn,
      arabicHawalaRtl,
      revisionNote,
    },
  };
}
