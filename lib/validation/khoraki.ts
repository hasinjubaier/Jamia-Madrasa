import { sanitizeBidiAndControlChars } from "@/lib/validation/darul-ifta";
import { toEnglishDigits } from "@/lib/results/grading";
import {
  hasUnsafeTextPattern,
  sanitizePortalText,
  validateSafeEntityId,
} from "@/lib/validation/portal-ops";

export const KHORAKI_AMOUNT_MIN = 100;
export const KHORAKI_AMOUNT_MAX = 50000;

export const KHORAKI_PAYMENT_CHANNELS = [
  "BKASH",
  "NAGAD",
  "ROCKET",
  "SSLCOMMERZ_CARD",
  "BANK_TRANSFER",
  "CASH_OFFICE",
] as const;

export type KhorakiPaymentChannelValue =
  (typeof KHORAKI_PAYMENT_CHANNELS)[number];

export function normalizePaymentChannel(
  raw: unknown
): KhorakiPaymentChannelValue | null {
  const upper = String(raw ?? "")
    .trim()
    .toUpperCase();
  if ((KHORAKI_PAYMENT_CHANNELS as readonly string[]).includes(upper)) {
    return upper as KhorakiPaymentChannelValue;
  }
  if (upper === "CASH" || upper === "OFFICE_CASH") return "CASH_OFFICE";
  if (upper === "BANK") return "BANK_TRANSFER";
  if (upper === "CARD" || upper === "SSLCOMMERZ") return "SSLCOMMERZ_CARD";
  return null;
}

export interface ValidatedKhorakiPayload {
  studentId: string;
  billingMonth: string;
  amountBdt: number;
  channel: KhorakiPaymentChannelValue;
  referenceNote: string | null;
}

export function validateKhorakiPayload(raw: unknown): {
  valid: boolean;
  data?: ValidatedKhorakiPayload;
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ খোরাকি এন্ট্রি অনুরোধ।" };
  }

  const record = raw as Record<string, unknown>;
  const studentId = validateSafeEntityId(record.studentId);
  if (!studentId) {
    return { valid: false, error: "সঠিক শিক্ষার্থী নির্বাচন করুন।" };
  }

  const rawMonth = record.billingMonth ?? record.monthLabel ?? "";
  if (typeof rawMonth !== "string" || hasUnsafeTextPattern(rawMonth)) {
    return { valid: false, error: "সঠিক খোরাকি মাস লিখুন।" };
  }
  const billingMonth = sanitizePortalText(rawMonth);
  if (billingMonth.length < 3 || billingMonth.length > 60) {
    return {
      valid: false,
      error: "বিলিং মাসের নাম ৩ থেকে ৬০ অক্ষরের মধ্যে হতে হবে।",
    };
  }

  const rawAmt = record.amountBdt;
  let amountBdt: number | null = null;
  if (typeof rawAmt === "number") {
    if (Number.isFinite(rawAmt) && Number.isInteger(rawAmt)) {
      amountBdt = rawAmt;
    }
  } else if (typeof rawAmt === "string") {
    const ascii = toEnglishDigits(sanitizeBidiAndControlChars(rawAmt)).trim();
    if (/^\d+$/.test(ascii)) {
      const parsed = Number(ascii);
      if (Number.isSafeInteger(parsed)) amountBdt = parsed;
    }
  }

  if (
    amountBdt === null ||
    amountBdt < KHORAKI_AMOUNT_MIN ||
    amountBdt > KHORAKI_AMOUNT_MAX
  ) {
    return {
      valid: false,
      error: `খোরাকির পরিমাণ ৳${KHORAKI_AMOUNT_MIN} থেকে ৳${KHORAKI_AMOUNT_MAX}-এর মধ্যে হতে হবে।`,
    };
  }

  const channel = normalizePaymentChannel(
    record.paymentChannel ?? record.channel
  );
  if (!channel) {
    return {
      valid: false,
      error: "সঠিক পেমেন্ট মাধ্যম নির্বাচন করুন (Cash/bKash/Nagad/Rocket/Card/Bank)।",
    };
  }

  let referenceNote: string | null = null;
  if (record.referenceNote !== undefined && record.referenceNote !== null) {
    if (typeof record.referenceNote !== "string") {
      return { valid: false, error: "রেফারেন্স নোট সঠিক টেক্সট হতে হবে।" };
    }
    if (hasUnsafeTextPattern(record.referenceNote)) {
      return {
        valid: false,
        error: "রেফারেন্স নোটে অবৈধ স্ক্রিপ্ট বা অক্ষর অনুমোদিত নয়।",
      };
    }
    const cleanRef = sanitizePortalText(record.referenceNote);
    if (cleanRef.length > 120) {
      return { valid: false, error: "রেফারেন্স নোট সর্বোচ্চ ১২০ অক্ষর।" };
    }
    referenceNote = cleanRef || null;
  }

  return {
    valid: true,
    data: {
      studentId,
      billingMonth,
      amountBdt,
      channel,
      referenceNote,
    },
  };
}
