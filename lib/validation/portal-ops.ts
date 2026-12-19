import { sanitizeBidiAndControlChars } from "@/lib/validation/darul-ifta";
import { toEnglishDigits } from "@/lib/results/grading";

export const SABAQ_PARA_MIN = 1;
export const SABAQ_PARA_MAX = 30;
export const SABAQ_PAGE_MIN = 1;
export const SABAQ_PAGE_MAX = 20;
export const SABAQ_BATCH_MAX_ROWS = 100;

export const GATEPASS_LEAVE_DAYS_MIN = 1;
export const GATEPASS_LEAVE_DAYS_MAX = 30;
export const GATEPASS_REASON_MIN_CHARS = 5;
export const GATEPASS_REASON_MAX_CHARS = 300;
export const GATEPASS_PICKUP_MIN_CHARS = 2;
export const GATEPASS_PICKUP_MAX_CHARS = 120;

const SAFE_ID_REGEX = /^[A-Za-z0-9_-]{4,64}$/;
const DANGEROUS_MARKUP_REGEX =
  /<\s*\/?\s*(script|iframe|object|embed|svg|img|style|link)[^>]*>|on\w+\s*=|javascript:/i;
const SQLI_PATTERN_REGEX =
  /(\b(DROP|DELETE|INSERT|UPDATE|UNION|ALTER|EXEC|TRUNCATE)\b\s+(TABLE|FROM|SELECT|INTO|DATABASE))|('(\s+)?OR(\s+)?'?\d+'?='?\d+)|(--|\/\*|\*\/)/i;
const PATH_TRAVERSAL_REGEX = /\.\.[/\\]/;

export interface SatSabaqGradeOption {
  code: "MUMTAZ" | "JAYYID_JIDDAN" | "JAYYID" | "MAQBUL" | "NEEDS_PRACTICE";
  labelBn: string;
  labelEn: string;
}

export const SAT_SABAQ_GRADES: readonly SatSabaqGradeOption[] = [
  { code: "MUMTAZ", labelBn: "মুমতাজ (A+)", labelEn: "Mumtaz (A+)" },
  {
    code: "JAYYID_JIDDAN",
    labelBn: "জায়্যিদ জিদ্দান (A)",
    labelEn: "Jayyid Jiddan (A)",
  },
  { code: "JAYYID", labelBn: "জায়্যিদ (B)", labelEn: "Jayyid (B)" },
  { code: "MAQBUL", labelBn: "মকবুল (C)", labelEn: "Maqbul (C)" },
  {
    code: "NEEDS_PRACTICE",
    labelBn: "দুর্বল (আরও মশক)",
    labelEn: "Needs Practice",
  },
] as const;

export function hasUnsafeTextPattern(raw: string): boolean {
  const s = String(raw ?? "");
  if (s.includes("\x00")) return true;
  const cleaned = sanitizeBidiAndControlChars(s);
  return (
    DANGEROUS_MARKUP_REGEX.test(cleaned) ||
    SQLI_PATTERN_REGEX.test(cleaned) ||
    PATH_TRAVERSAL_REGEX.test(cleaned)
  );
}

export function sanitizePortalText(raw: string): string {
  return sanitizeBidiAndControlChars(String(raw ?? ""))
    .replace(/\s+/g, " ")
    .trim();
}

export function validateSafeEntityId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = sanitizeBidiAndControlChars(raw).trim();
  if (!SAFE_ID_REGEX.test(cleaned) || hasUnsafeTextPattern(cleaned)) {
    return null;
  }
  return cleaned;
}

function parseBoundedInt(
  raw: unknown,
  min: number,
  max: number
): number | null {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || !Number.isInteger(raw)) return null;
    return raw >= min && raw <= max ? raw : null;
  }
  if (typeof raw === "string") {
    const normalized = toEnglishDigits(sanitizeBidiAndControlChars(raw)).trim();
    if (!/^-?\d+$/.test(normalized)) return null;
    const parsed = Number(normalized);
    if (!Number.isSafeInteger(parsed)) return null;
    return parsed >= min && parsed <= max ? parsed : null;
  }
  return null;
}

export function normalizeSatSabaqGrade(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = sanitizePortalText(raw);
  if (!cleaned || hasUnsafeTextPattern(cleaned)) return null;
  const upper = cleaned.toUpperCase();

  if (
    upper === "MUMTAZ" ||
    upper === "A+" ||
    cleaned === "মুমতাজ (A+)" ||
    cleaned === "মুমতায (A+)" ||
    cleaned === "মুমতাজ"
  ) {
    return "মুমতাজ (A+)";
  }
  if (
    upper === "JAYYID_JIDDAN" ||
    upper === "A" ||
    cleaned === "জায়্যিদ জিদ্দান (A)" ||
    cleaned === "জাইয়্যিদ জিদ্দান (A)" ||
    cleaned === "জায়্যিদ জিদ্দান"
  ) {
    return "জায়্যিদ জিদ্দান (A)";
  }
  if (
    upper === "JAYYID" ||
    upper === "B" ||
    upper === "B+" ||
    cleaned === "জায়্যিদ (B)" ||
    cleaned === "জাইয়্যিদ (B)" ||
    cleaned === "জায়্যিদ"
  ) {
    return "জায়্যিদ (B)";
  }
  if (
    upper === "MAQBUL" ||
    upper === "C" ||
    cleaned === "মকবুল (C)" ||
    cleaned === "মকবুল"
  ) {
    return "মকবুল (C)";
  }
  if (
    upper === "NEEDS_PRACTICE" ||
    upper === "NEEDS_IMPROVEMENT" ||
    upper === "F" ||
    cleaned === "দুর্বল (আরও মশক)" ||
    cleaned === "আরও মশক প্রয়োজন"
  ) {
    return "দুর্বল (আরও মশক)";
  }

  return null;
}

export interface ValidatedSabaqBatchRow {
  studentId: string;
  sabaqPara: number;
  sabaqPage: number;
  satSabaqGrade: string;
  amukhtaAmount: string;
  ustadRemark: string | null;
  isPresent: boolean;
}

export function validateSabaqBatchRow(raw: unknown): {
  valid: boolean;
  data?: ValidatedSabaqBatchRow;
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ সবক এন্ট্রি ফরম্যাট।" };
  }

  const record = raw as Record<string, unknown>;
  const studentId = validateSafeEntityId(record.studentId);
  if (!studentId) {
    return {
      valid: false,
      error: "সঠিক শিক্ষার্থী আইডি আবশ্যক। (Valid studentId is required)",
    };
  }

  const sabaqPara = parseBoundedInt(
    record.sabaqPara,
    SABAQ_PARA_MIN,
    SABAQ_PARA_MAX
  );
  if (sabaqPara === null) {
    return {
      valid: false,
      error: `পারা নম্বর ${SABAQ_PARA_MIN} থেকে ${SABAQ_PARA_MAX}-এর মধ্যে হতে হবে।`,
    };
  }

  const sabaqPage = parseBoundedInt(
    record.sabaqPage,
    SABAQ_PAGE_MIN,
    SABAQ_PAGE_MAX
  );
  if (sabaqPage === null) {
    return {
      valid: false,
      error: `পৃষ্ঠা নম্বর ${SABAQ_PAGE_MIN} থেকে ${SABAQ_PAGE_MAX}-এর মধ্যে হতে হবে।`,
    };
  }

  const satSabaqGrade = normalizeSatSabaqGrade(record.satSabaqGrade);
  if (!satSabaqGrade) {
    return {
      valid: false,
      error: "সঠিক সাত-সবক গ্রেড নির্বাচন করুন। (Invalid Sat-Sabaq grade)",
    };
  }

  const rawAmukhta =
    record.amukhtaAmount ?? record.amukhtaNote ?? "১ পারা";
  if (typeof rawAmukhta !== "string") {
    return { valid: false, error: "আমুখতার বিবরণ সঠিক টেক্সট হতে হবে।" };
  }
  if (hasUnsafeTextPattern(rawAmukhta)) {
    return { valid: false, error: "আমুখতা ইনপুটে অবৈধ স্ক্রিপ্ট বা অক্ষর অনুমোদিত নয়।" };
  }
  const amukhtaAmount = sanitizePortalText(rawAmukhta) || "১ পারা";
  if (amukhtaAmount.length > 100) {
    return { valid: false, error: "আমুখতার বিবরণ সর্বোচ্চ ১০০ অক্ষর হতে হবে।" };
  }

  let ustadRemark: string | null = null;
  if (record.ustadRemark !== undefined && record.ustadRemark !== null) {
    if (typeof record.ustadRemark !== "string") {
      return { valid: false, error: "উস্তাদের মন্তব্য সঠিক টেক্সট হতে হবে।" };
    }
    if (hasUnsafeTextPattern(record.ustadRemark)) {
      return { valid: false, error: "মন্তব্যে অবৈধ স্ক্রিপ্ট বা অক্ষর অনুমোদিত নয়।" };
    }
    const cleanRemark = sanitizePortalText(record.ustadRemark);
    if (cleanRemark.length > 300) {
      return { valid: false, error: "উস্তাদের মন্তব্য সর্বোচ্চ ৩০০ অক্ষর হতে হবে।" };
    }
    ustadRemark = cleanRemark || null;
  }

  let isPresent = true;
  if (record.isPresent !== undefined) {
    if (typeof record.isPresent !== "boolean") {
      return { valid: false, error: "উপস্থিতি মান true অথবা false হতে হবে।" };
    }
    isPresent = record.isPresent;
  }

  return {
    valid: true,
    data: {
      studentId,
      sabaqPara,
      sabaqPage,
      satSabaqGrade,
      amukhtaAmount,
      ustadRemark,
      isPresent,
    },
  };
}

export interface ValidatedSabaqBatchPayload {
  entries: ValidatedSabaqBatchRow[];
  sendGuardianSms: boolean;
  logDate: Date;
}

export function validateSabaqBatchPayload(raw: unknown): {
  valid: boolean;
  data?: ValidatedSabaqBatchPayload;
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ ব্যাচ অনুরোধ ফরম্যাট।" };
  }

  const record = raw as Record<string, unknown>;
  const rawEntries = record.entries ?? record.rows;
  if (!Array.isArray(rawEntries)) {
    return { valid: false, error: "সবক এন্ট্রি তালিকা আবশ্যক।" };
  }
  if (rawEntries.length === 0) {
    return {
      valid: false,
      error: "অন্তত ১ জন শিক্ষার্থীর সবক এন্ট্রি নির্বাচন করুন। (At least 1 entry required)",
    };
  }
  if (rawEntries.length > SABAQ_BATCH_MAX_ROWS) {
    return {
      valid: false,
      error: `একবারে সর্বোচ্চ ${SABAQ_BATCH_MAX_ROWS} জন শিক্ষার্থীর এন্ট্রি সংরক্ষণ করা যাবে।`,
    };
  }

  let sendGuardianSms = true;
  if (record.sendGuardianSms !== undefined) {
    if (typeof record.sendGuardianSms !== "boolean") {
      return { valid: false, error: "SMS অপশন সঠিক boolean হতে হবে।" };
    }
    sendGuardianSms = record.sendGuardianSms;
  }

  let logDate = new Date();
  if (record.logDate !== undefined && record.logDate !== null && record.logDate !== "") {
    if (typeof record.logDate !== "string") {
      return { valid: false, error: "সঠিক তারিখ ফরম্যাট দিন।" };
    }
    const parsedDate = new Date(record.logDate.trim());
    if (Number.isNaN(parsedDate.getTime())) {
      return { valid: false, error: "অবৈধ তারিখ প্রদান করা হয়েছে।" };
    }
    const maxAllowedMs = Date.now() + 36 * 60 * 60 * 1000;
    const minAllowedMs = new Date("2020-01-01T00:00:00.000Z").getTime();
    if (parsedDate.getTime() > maxAllowedMs || parsedDate.getTime() < minAllowedMs) {
      return { valid: false, error: "তারিখ গ্রহণযোগ্য সীমার বাইরে।" };
    }
    logDate = parsedDate;
  }

  const seenStudentIds = new Set<string>();
  const validatedEntries: ValidatedSabaqBatchRow[] = [];

  for (let i = 0; i < rawEntries.length; i++) {
    const rowRes = validateSabaqBatchRow(rawEntries[i]);
    if (!rowRes.valid || !rowRes.data) {
      return {
        valid: false,
        error: `সারি ${i + 1}: ${rowRes.error ?? "অবৈধ তথ্য"}`,
      };
    }
    if (seenStudentIds.has(rowRes.data.studentId)) {
      return {
        valid: false,
        error: `ডুপ্লিকেট শিক্ষার্থী আইডি (${rowRes.data.studentId}) অনুমোদিত নয়।`,
      };
    }
    seenStudentIds.add(rowRes.data.studentId);
    validatedEntries.push(rowRes.data);
  }

  return {
    valid: true,
    data: {
      entries: validatedEntries,
      sendGuardianSms,
      logDate,
    },
  };
}

export interface ValidatedGatepassRequestPayload {
  studentId: string;
  leaveDays: number;
  reason: string;
  pickupPersonName: string;
}

export function validateGatepassRequestPayload(raw: unknown): {
  valid: boolean;
  data?: ValidatedGatepassRequestPayload;
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ গেটপাস আবেদন ফরম্যাট।" };
  }

  const record = raw as Record<string, unknown>;
  const studentId = validateSafeEntityId(record.studentId);
  if (!studentId) {
    return { valid: false, error: "সঠিক শিক্ষার্থী নির্বাচন করুন।" };
  }

  const leaveDays = parseBoundedInt(
    record.leaveDays,
    GATEPASS_LEAVE_DAYS_MIN,
    GATEPASS_LEAVE_DAYS_MAX
  );
  if (leaveDays === null) {
    return {
      valid: false,
      error: `ছুটির মেয়াদ ${GATEPASS_LEAVE_DAYS_MIN} থেকে ${GATEPASS_LEAVE_DAYS_MAX} দিনের মধ্যে হতে হবে।`,
    };
  }

  const rawReason = typeof record.reason === "string" ? record.reason : "";
  if (hasUnsafeTextPattern(rawReason)) {
    return {
      valid: false,
      error: "আবেদনের কারণে অবৈধ HTML, SQL বা স্ক্রিপ্ট অনুমোদিত নয়।",
    };
  }
  const reason = sanitizePortalText(rawReason);
  if (
    reason.length < GATEPASS_REASON_MIN_CHARS ||
    reason.length > GATEPASS_REASON_MAX_CHARS
  ) {
    return {
      valid: false,
      error: `আবেদনের কারণ ${GATEPASS_REASON_MIN_CHARS} থেকে ${GATEPASS_REASON_MAX_CHARS} অক্ষরের মধ্যে লিখুন।`,
    };
  }

  const rawPickup =
    typeof record.pickupPersonName === "string" ? record.pickupPersonName : "";
  if (hasUnsafeTextPattern(rawPickup)) {
    return {
      valid: false,
      error: "গ্রহণকারীর নামে অবৈধ অক্ষর বা স্ক্রিপ্ট অনুমোদিত নয়।",
    };
  }
  const pickupPersonName = sanitizePortalText(rawPickup);
  if (
    pickupPersonName.length < GATEPASS_PICKUP_MIN_CHARS ||
    pickupPersonName.length > GATEPASS_PICKUP_MAX_CHARS
  ) {
    return {
      valid: false,
      error: `অভিভাবক / গ্রহণকারীর নাম ${GATEPASS_PICKUP_MIN_CHARS} থেকে ${GATEPASS_PICKUP_MAX_CHARS} অক্ষরের মধ্যে লিখুন।`,
    };
  }

  return {
    valid: true,
    data: {
      studentId,
      leaveDays,
      reason,
      pickupPersonName,
    },
  };
}

export interface ValidatedGatepassDecisionPayload {
  action: "APPROVE" | "REJECT";
  remark: string | null;
}

export function validateGatepassDecisionPayload(raw: unknown): {
  valid: boolean;
  data?: ValidatedGatepassDecisionPayload;
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ সিদ্ধান্ত অনুরোধ ফরম্যাট।" };
  }

  const record = raw as Record<string, unknown>;
  const rawAction = String(record.action ?? record.decision ?? "")
    .trim()
    .toUpperCase();

  if (rawAction !== "APPROVE" && rawAction !== "REJECT") {
    return {
      valid: false,
      error: "সিদ্ধান্ত অবশ্যই APPROVE অথবা REJECT হতে হবে।",
    };
  }

  let remark: string | null = null;
  if (record.remark !== undefined && record.remark !== null) {
    if (typeof record.remark !== "string") {
      return { valid: false, error: "মন্তব্য সঠিক টেক্সট হতে হবে।" };
    }
    if (hasUnsafeTextPattern(record.remark)) {
      return {
        valid: false,
        error: "মন্তব্যে অবৈধ স্ক্রিপ্ট বা অক্ষর অনুমোদিত নয়।",
      };
    }
    const cleanRemark = sanitizePortalText(record.remark);
    if (cleanRemark.length > 250) {
      return { valid: false, error: "মন্তব্য সর্বোচ্চ ২৫০ অক্ষর হতে হবে।" };
    }
    remark = cleanRemark || null;
  }

  return {
    valid: true,
    data: {
      action: rawAction,
      remark,
    },
  };
}
