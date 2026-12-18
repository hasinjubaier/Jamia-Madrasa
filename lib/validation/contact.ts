import {
  countMultilingualWords,
  FATWA_QUESTION_MAX_CHARS,
  sanitizeBidiAndControlChars,
  validateMobilePhone,
} from "@/lib/validation/darul-ifta";

export const CONTACT_MESSAGE_MAX_WORDS = 500;

export type ContactDepartmentKey =
  | "ADMISSION_GENERAL"
  | "LILLAH_ZAKAT"
  | "BOARDING"
  | "DARUL_IFTA"
  | "ADMIN_COMPLAINT";

export interface ContactDepartmentMeta {
  key: ContactDepartmentKey;
  labelBn: string;
  labelEn: string;
}

export const CONTACT_DEPARTMENTS: ContactDepartmentMeta[] = [
  {
    key: "ADMISSION_GENERAL",
    labelBn: "ভর্তি ও সাধারণ জিজ্ঞাসা",
    labelEn: "Admission & General Inquiry",
  },
  {
    key: "LILLAH_ZAKAT",
    labelBn: "লিল্লাহ ও যাকাত হিসাব",
    labelEn: "Lillah & Zakat Accounts",
  },
  {
    key: "BOARDING",
    labelBn: "আবাসিক বোর্ডিং",
    labelEn: "Abashik Boarding Office",
  },
  {
    key: "DARUL_IFTA",
    labelBn: "দারুল ইফতা ও ফতোয়া",
    labelEn: "Darul Ifta & Fatwa",
  },
  {
    key: "ADMIN_COMPLAINT",
    labelBn: "প্রশাসন ও অভিযোগ",
    labelEn: "Administration & Feedback",
  },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DANGEROUS_MARKUP_REGEX =
  /<\s*\/?\s*(script|iframe|object|embed|svg|img|style|link)[^>]*>|on\w+\s*=|javascript:/i;
const SQLI_REGEX =
  /(\b(DROP|DELETE|INSERT|UPDATE|UNION|ALTER|EXEC|TRUNCATE)\b\s+(TABLE|FROM|SELECT|INTO|DATABASE))|('(\s+)?OR(\s+)?'?\d+'?='?\d+)|(--|\/\*|\*\/)/i;
const PATH_TRAVERSAL_REGEX = /\.\.[/\\]/;

export interface ContactInquiryInput {
  name: string;
  phone: string;
  email?: string | null;
  department: string;
  message: string;
  honeypot?: string | null;
}

export interface ContactValidationResult {
  valid: boolean;
  isBotSpam: boolean;
  data?: {
    name: string;
    phone: string;
    email: string | null;
    departmentKey: ContactDepartmentKey;
    departmentLabelBn: string;
    message: string;
    wordCount: number;
  };
  errors: Partial<Record<keyof ContactInquiryInput, string>>;
}

export function resolveContactDepartment(
  raw?: string | null
): ContactDepartmentMeta | null {
  const cleaned = sanitizeBidiAndControlChars(String(raw ?? ""))
    .trim()
    .toLowerCase();
  if (!cleaned) return null;

  for (const dept of CONTACT_DEPARTMENTS) {
    if (
      dept.key.toLowerCase() === cleaned ||
      dept.labelBn.toLowerCase() === cleaned ||
      dept.labelEn.toLowerCase() === cleaned
    ) {
      return dept;
    }
  }
  return null;
}

export function validateContactInquiry(
  input: Partial<ContactInquiryInput>
): ContactValidationResult {
  const honeypotRaw = sanitizeBidiAndControlChars(
    String(input.honeypot ?? "")
  ).trim();
  if (honeypotRaw.length > 0) {
    return {
      valid: false,
      isBotSpam: true,
      errors: {},
    };
  }

  const errors: Partial<Record<keyof ContactInquiryInput, string>> = {};

  const rawNameOrig = String(input.name ?? "");
  const cleanName = sanitizeBidiAndControlChars(rawNameOrig).trim();
  if (cleanName.length < 2) {
    errors.name = "অনুগ্রহ করে আপনার নাম লিখুন (কমপক্ষে ২ অক্ষর)।";
  } else if (
    rawNameOrig.includes("\x00") ||
    cleanName.length > 100 ||
    DANGEROUS_MARKUP_REGEX.test(cleanName) ||
    SQLI_REGEX.test(cleanName) ||
    PATH_TRAVERSAL_REGEX.test(cleanName)
  ) {
    errors.name = "নামে অবৈধ অক্ষর বা চিহ্ন রয়েছে।";
  }

  const phoneCheck = validateMobilePhone(String(input.phone ?? ""));
  if (!phoneCheck.valid) {
    errors.phone = phoneCheck.error;
  }

  const rawEmail = sanitizeBidiAndControlChars(String(input.email ?? "")).trim();
  let safeEmail: string | null = null;
  if (rawEmail.length > 0) {
    if (
      rawEmail.length > 120 ||
      !EMAIL_REGEX.test(rawEmail) ||
      DANGEROUS_MARKUP_REGEX.test(rawEmail)
    ) {
      errors.email = "সঠিক ইমেইল ঠিকানা লিখুন।";
    } else {
      safeEmail = rawEmail.toLowerCase();
    }
  }

  const deptMeta = resolveContactDepartment(input.department);
  if (!deptMeta) {
    errors.department = "সঠিক বিভাগ নির্বাচন করুন।";
  }

  const rawMsgOrig = String(input.message ?? "");
  const cleanMsg = sanitizeBidiAndControlChars(rawMsgOrig).trim();
  const wordCount = countMultilingualWords(cleanMsg);

  if (
    rawMsgOrig.includes("\x00") ||
    DANGEROUS_MARKUP_REGEX.test(cleanMsg) ||
    SQLI_REGEX.test(cleanMsg) ||
    PATH_TRAVERSAL_REGEX.test(cleanMsg)
  ) {
    errors.message = "বার্তায় অবৈধ অক্ষর বা কোড সিনট্যাক্স রয়েছে।";
  } else if (wordCount === 0) {
    errors.message = "অনুগ্রহ করে আপনার বার্তা বিস্তারিত লিখুন।";
  } else if (
    wordCount > CONTACT_MESSAGE_MAX_WORDS ||
    cleanMsg.length > FATWA_QUESTION_MAX_CHARS
  ) {
    errors.message = `বার্তা সর্বোচ্চ ৫০০ শব্দের মধ্যে হতে হবে (বর্তমান: ${wordCount} শব্দ)।`;
  }

  if (
    Object.keys(errors).length > 0 ||
    !phoneCheck.valid ||
    !deptMeta
  ) {
    return { valid: false, isBotSpam: false, errors };
  }

  return {
    valid: true,
    isBotSpam: false,
    errors: {},
    data: {
      name: cleanName,
      phone: phoneCheck.normalized,
      email: safeEmail,
      departmentKey: deptMeta.key,
      departmentLabelBn: deptMeta.labelBn,
      message: cleanMsg,
      wordCount,
    },
  };
}
