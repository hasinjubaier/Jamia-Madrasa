import {
  BD_PHONE_REGEX,
  normalizeBdPhone,
  normalizeDigits,
} from "@/lib/validation/admission";
import { sanitizeBidiAndControlChars } from "@/lib/validation/darul-ifta";
import { toEnglishDigits } from "@/lib/results/grading";

export type LoginTabKey = "GUARDIAN" | "USTAD" | "MUFTI" | "ADMIN";

export const LOGIN_TABS: Array<{
  key: LoginTabKey;
  labelBn: string;
  labelEn: string;
}> = [
  { key: "GUARDIAN", labelBn: "অভিভাবক", labelEn: "Guardian" },
  { key: "USTAD", labelBn: "উস্তাদ", labelEn: "Ustad" },
  { key: "MUFTI", labelBn: "মুফতি", labelEn: "Mufti" },
  { key: "ADMIN", labelBn: "অ্যাডমিন", labelEn: "Admin" },
];

const STAFF_ID_REGEX = /^[A-Z]{2,6}-?\d{2,8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DANGEROUS_AUTH_INPUT_REGEX =
  /<\s*\/?\s*(script|iframe|svg|img)|on\w+\s*=|javascript:|\b(DROP|DELETE|INSERT|UPDATE|UNION|ALTER|EXEC)\b\s+(TABLE|FROM|SELECT)|'\s*OR\s*'?\d+'?='?\d+|--|\.\.[/\\]/i;

export function validateLoginTab(raw: unknown): LoginTabKey | null {
  const val = String(raw ?? "")
    .trim()
    .toUpperCase();
  if (
    val === "GUARDIAN" ||
    val === "USTAD" ||
    val === "MUFTI" ||
    val === "ADMIN"
  ) {
    return val;
  }
  return null;
}

export function normalizeOtpInput(raw: string): string {
  return toEnglishDigits(sanitizeBidiAndControlChars(String(raw ?? "")))
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/\s+/g, "")
    .trim();
}

export function validateOtpCode(raw: string): {
  valid: boolean;
  code: string;
  error?: string;
} {
  const normalized = normalizeOtpInput(raw);
  if (!/^\d{6}$/.test(normalized)) {
    return {
      valid: false,
      code: "",
      error: "সঠিক ৬-সংখ্যার ওটিপি কোড লিখুন। (Enter 6-digit OTP code)",
    };
  }
  return { valid: true, code: normalized };
}

export function validateAuthIdentifier(raw: string): {
  valid: boolean;
  kind?: "PHONE" | "STAFF_ID" | "EMAIL";
  normalized: string;
  error?: string;
} {
  const orig = String(raw ?? "");
  const cleaned = sanitizeBidiAndControlChars(orig).trim();

  if (
    !cleaned ||
    cleaned.length < 3 ||
    cleaned.length > 100 ||
    orig.includes("\x00") ||
    DANGEROUS_AUTH_INPUT_REGEX.test(cleaned)
  ) {
    return {
      valid: false,
      normalized: "",
      error: "সঠিক মোবাইল নম্বর বা স্টাফ আইডি দিন।",
    };
  }

  // Email check
  if (cleaned.includes("@")) {
    const email = cleaned.toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      return { valid: false, normalized: "", error: "সঠিক ইমেইল দিন।" };
    }
    return { valid: true, kind: "EMAIL", normalized: email };
  }

  // Bangladeshi Phone check (013-019, handles 0 / 880 / +880 / spaces / hyphens / Bangla digits)
  const digitCompact = normalizeDigits(cleaned).replace(/[\s\-()]/g, "");
  if (/^(?:\+?880|0)1\d{9}$/.test(digitCompact)) {
    const bdPhone = normalizeBdPhone(digitCompact);
    if (!BD_PHONE_REGEX.test(bdPhone)) {
      return {
        valid: false,
        normalized: "",
        error: "সঠিক বাংলাদেশী মোবাইল নম্বর দিন (013–019)।",
      };
    }
    return { valid: true, kind: "PHONE", normalized: bdPhone };
  }

  // Staff ID check (e.g. STF-1001, jm-stf-01, STF1001)
  const upperStaff = cleaned.toUpperCase().replace(/\s+/g, "");
  if (/^(?:[A-Z]{2,6}(?:-[A-Z0-9]{1,8}){1,3}|[A-Z]{2,6}-?\d{2,8})$/.test(upperStaff)) {
    if (STAFF_ID_REGEX.test(upperStaff) || /^JM-[A-Z0-9-]{2,16}$/.test(upperStaff) || /^TEST-[A-Z0-9-]{2,16}$/.test(upperStaff)) {
      return { valid: true, kind: "STAFF_ID", normalized: upperStaff };
    }
  }

  return {
    valid: false,
    normalized: "",
    error: "সঠিক মোবাইল নম্বর, স্টাফ আইডি বা ইমেইল লিখুন।",
  };
}

export function validatePasswordInput(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== "string") {
    return { valid: false, value: "", error: "পাসওয়ার্ড আবশ্যক।" };
  }
  if (raw.includes("\x00") || raw.length < 6 || raw.length > 128) {
    return {
      valid: false,
      value: "",
      error: "সঠিক পাসওয়ার্ড লিখুন (কমপক্ষে ৬ অক্ষর)।",
    };
  }
  return { valid: true, value: raw };
}
