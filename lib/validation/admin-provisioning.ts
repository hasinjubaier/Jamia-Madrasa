import {
  ALL_SCHEMA_ROLES,
  type SchemaRole,
} from "@/lib/auth/rbac-rules";
import { getBilingualHijriDate } from "@/lib/hijri";
import { extractYouTubeVideoId } from "@/lib/library/media";
import { NOTICE_CATEGORIES } from "@/lib/notices/queries";
import { toEnglishDigits } from "@/lib/results/grading";
import { BD_PHONE_REGEX, normalizeBdPhone, normalizeDigits } from "@/lib/validation/admission";
import { validateOtpCode } from "@/lib/validation/auth";
import { sanitizeBidiAndControlChars } from "@/lib/validation/darul-ifta";
import {
  hasUnsafeTextPattern,
  sanitizePortalText,
  validateSafeEntityId,
} from "@/lib/validation/portal-ops";

export { validateSafeEntityId };

export const GENERIC_ACTIVATION_ERROR =
  "শিক্ষার্থীর রোল নম্বর অথবা নিবন্ধিত অভিভাবকের মোবাইল নম্বর সঠিক নয়। (Invalid student roll or registered mobile)";

const STAFF_ID_PROVISION_REGEX = /^[A-Z0-9-]{3,32}$/;
const EMAIL_PROVISION_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLL_NUMBER_REGEX = /^[A-Z0-9-]{4,32}$/;

export function normalizeBdMobileStrict(raw: unknown): {
  valid: boolean;
  phone: string;
  error?: string;
} {
  if (typeof raw !== "string") {
    return { valid: false, phone: "", error: "মোবাইল নম্বর আবশ্যক।" };
  }
  if (hasUnsafeTextPattern(raw)) {
    return { valid: false, phone: "", error: "অবৈধ মোবাইল নম্বর।" };
  }
  const compact = normalizeDigits(sanitizeBidiAndControlChars(raw)).replace(
    /[\s\-()]/g,
    ""
  );
  if (!/^(?:\+?880|0)1\d{9}$/.test(compact)) {
    return {
      valid: false,
      phone: "",
      error: "সঠিক বাংলাদেশী মোবাইল নম্বর দিন (013–019)।",
    };
  }
  const canonical = normalizeBdPhone(compact);
  if (!BD_PHONE_REGEX.test(canonical)) {
    return {
      valid: false,
      phone: "",
      error: "সঠিক বাংলাদেশী মোবাইল নম্বর দিন (013–019)।",
    };
  }
  return { valid: true, phone: canonical };
}

export function validateStrongPassword(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== "string") {
    return { valid: false, value: "", error: "পাসওয়ার্ড আবশ্যক।" };
  }
  if (raw.includes("\x00")) {
    return { valid: false, value: "", error: "পাসওয়ার্ডে অবৈধ অক্ষর রয়েছে।" };
  }
  if (raw.length < 8 || raw.length > 128) {
    return {
      valid: false,
      value: "",
      error: "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে। (Minimum 8 characters)",
    };
  }
  if (!/[A-Za-z]/.test(raw) || !/\d/.test(raw)) {
    return {
      valid: false,
      value: "",
      error:
        "শক্তিশালী পাসওয়ার্ডের জন্য কমপক্ষে ১টি ইংরেজি অক্ষর এবং ১টি সংখ্যা ব্যবহার করুন।",
    };
  }
  return { valid: true, value: raw };
}

export function validateSchemaRole(raw: unknown): SchemaRole | null {
  const upper = String(raw ?? "")
    .trim()
    .toUpperCase();
  return (ALL_SCHEMA_ROLES as readonly string[]).includes(upper)
    ? (upper as SchemaRole)
    : null;
}

export interface ValidatedProvisionUserPayload {
  role: SchemaRole;
  name: string;
  phone: string;
  staffId: string | null;
  email: string | null;
  password: string;
  linkedStudentId: string | null;
}

export function validateProvisionUserPayload(raw: unknown): {
  valid: boolean;
  data?: ValidatedProvisionUserPayload;
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ অ্যাকাউন্ট তথ্য ফরম্যাট।" };
  }
  const rec = raw as Record<string, unknown>;

  const role = validateSchemaRole(rec.role);
  if (!role) {
    return { valid: false, error: "সঠিক ব্যবহারকারী রোল নির্বাচন করুন।" };
  }

  const rawName = typeof rec.name === "string" ? rec.name : "";
  if (hasUnsafeTextPattern(rawName)) {
    return { valid: false, error: "নামে অবৈধ স্ক্রিপ্ট বা অক্ষর অনুমোদিত নয়।" };
  }
  const name = sanitizePortalText(rawName);
  if (name.length < 2 || name.length > 120) {
    return {
      valid: false,
      error: "পূর্ণ নাম ২ থেকে ১২০ অক্ষরের মধ্যে লিখুন।",
    };
  }

  const phoneCheck = normalizeBdMobileStrict(rec.phone);
  if (!phoneCheck.valid) {
    return { valid: false, error: phoneCheck.error };
  }

  let staffId: string | null = null;
  if (rec.staffId !== undefined && rec.staffId !== null && String(rec.staffId).trim() !== "") {
    if (typeof rec.staffId !== "string" || hasUnsafeTextPattern(rec.staffId)) {
      return { valid: false, error: "সঠিক স্টাফ আইডি লিখুন।" };
    }
    const normStaff = sanitizeBidiAndControlChars(rec.staffId)
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    if (!STAFF_ID_PROVISION_REGEX.test(normStaff)) {
      return {
        valid: false,
        error: "স্টাফ আইডি ইংরেজি অক্ষর, সংখ্যা ও হাইফেন (৩–৩২ অক্ষর) হতে হবে।",
      };
    }
    staffId = normStaff;
  }

  let email: string | null = null;
  if (rec.email !== undefined && rec.email !== null && String(rec.email).trim() !== "") {
    if (typeof rec.email !== "string" || hasUnsafeTextPattern(rec.email)) {
      return { valid: false, error: "সঠিক ইমেইল লিখুন।" };
    }
    const normEmail = sanitizeBidiAndControlChars(rec.email).trim().toLowerCase();
    if (!EMAIL_PROVISION_REGEX.test(normEmail) || normEmail.length > 120) {
      return { valid: false, error: "সঠিক ইমেইল ঠিকানা লিখুন।" };
    }
    email = normEmail;
  }

  const passCheck = validateStrongPassword(rec.password);
  if (!passCheck.valid) {
    return { valid: false, error: passCheck.error };
  }

  let linkedStudentId: string | null = null;
  if (
    rec.linkedStudentId !== undefined &&
    rec.linkedStudentId !== null &&
    String(rec.linkedStudentId).trim() !== ""
  ) {
    const validId = validateSafeEntityId(rec.linkedStudentId);
    if (!validId) {
      return { valid: false, error: "অবৈধ সংযুক্ত শিক্ষার্থী আইডি।" };
    }
    linkedStudentId = validId;
  }

  return {
    valid: true,
    data: {
      role,
      name,
      phone: phoneCheck.phone,
      staffId,
      email,
      password: passCheck.value,
      linkedStudentId,
    },
  };
}

export function checkAdminSelfLockoutGuard(params: {
  actingAdminId: string;
  targetUserId: string;
  nextIsActive?: boolean;
  nextRole?: string;
  targetCurrentRole: string;
}): { allowed: boolean; httpStatus?: 400 | 403; error?: string } {
  if (params.actingAdminId !== params.targetUserId) {
    return { allowed: true };
  }

  if (params.nextIsActive === false) {
    return {
      allowed: false,
      httpStatus: 403,
      error:
        "নিরাপত্তা নীতিমালা: লগইনকৃত অ্যাডমিন নিজের অ্যাকাউন্ট নিষ্ক্রিয় করতে পারবেন না। (Admin self-lockout forbidden)",
    };
  }

  if (params.nextRole && params.nextRole !== params.targetCurrentRole) {
    return {
      allowed: false,
      httpStatus: 403,
      error:
        "নিরাপত্তা নীতিমালা: নিজের অ্যাডমিন রোল পরিবর্তন বা অবনমন করা অনুমোদিত নয়।",
    };
  }

  return { allowed: true };
}

export function validateUserUpdatePayload(raw: unknown): {
  valid: boolean;
  data?: {
    isActive?: boolean;
    linkedStudentId?: string | null;
    resetPassword?: string;
  };
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ আপডেট অনুরোধ।" };
  }
  const rec = raw as Record<string, unknown>;

  let isActive: boolean | undefined;
  if (rec.isActive !== undefined) {
    if (typeof rec.isActive !== "boolean") {
      return { valid: false, error: "isActive অবশ্যই boolean হতে হবে।" };
    }
    isActive = rec.isActive;
  }

  let linkedStudentId: string | null | undefined;
  if (rec.linkedStudentId !== undefined) {
    if (rec.linkedStudentId === null || rec.linkedStudentId === "") {
      linkedStudentId = null;
    } else {
      const safeId = validateSafeEntityId(rec.linkedStudentId);
      if (!safeId) {
        return { valid: false, error: "অবৈধ শিক্ষার্থী আইডি।" };
      }
      linkedStudentId = safeId;
    }
  }

  let resetPassword: string | undefined;
  if (rec.resetPassword !== undefined && rec.resetPassword !== "") {
    const passCheck = validateStrongPassword(rec.resetPassword);
    if (!passCheck.valid) {
      return { valid: false, error: passCheck.error };
    }
    resetPassword = passCheck.value;
  }

  if (
    isActive === undefined &&
    linkedStudentId === undefined &&
    resetPassword === undefined
  ) {
    return { valid: false, error: "আপডেটের জন্য অন্তত একটি তথ্য প্রদান করুন।" };
  }

  return {
    valid: true,
    data: { isActive, linkedStudentId, resetPassword },
  };
}

function validateSafeResourceUrl(
  rawUrl: unknown,
  requireHttpsOrRelative: boolean
): string | null {
  const s = sanitizeBidiAndControlChars(String(rawUrl ?? "")).trim();
  if (!s || s.length > 500 || /[\s<>'"`]/.test(s) || s.includes("..")) {
    return null;
  }
  const lower = s.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:")
  ) {
    return null;
  }
  if (s.startsWith("/")) {
    return s.startsWith("//") ? null : s;
  }
  try {
    const u = new URL(s);
    if (requireHttpsOrRelative && u.protocol !== "https:" && u.protocol !== "http:") {
      return null;
    }
    return u.toString();
  } catch {
    return null;
  }
}

export function resolveNoticeCategoryLabelBn(raw: unknown): string | null {
  const cleaned = sanitizePortalText(String(raw ?? "")).toLowerCase();
  if (!cleaned || cleaned === "all" || cleaned === "সকল" || cleaned === "সকল নোটিশ") {
    return null;
  }
  for (const cat of NOTICE_CATEGORIES) {
    if (cat.key === "ALL") continue;
    if (
      cat.key.toLowerCase() === cleaned ||
      cat.labelBn.toLowerCase() === cleaned ||
      cat.labelEn.toLowerCase() === cleaned ||
      cat.aliases.some((a) => a.toLowerCase() === cleaned)
    ) {
      return cat.labelBn;
    }
  }
  return null;
}

export function validateNoticeCmsPayload(raw: unknown): {
  valid: boolean;
  data?: {
    titleBn: string;
    summaryBn: string;
    category: string;
    hijriDateLabel: string;
    pdfUrl: string | null;
    isPinned: boolean;
  };
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ নোটিশ তথ্য ফরম্যাট।" };
  }
  const rec = raw as Record<string, unknown>;

  const rawTitle = typeof rec.titleBn === "string" ? rec.titleBn : "";
  if (hasUnsafeTextPattern(rawTitle)) {
    return { valid: false, error: "নোটিশ শিরোনামে অবৈধ স্ক্রিপ্ট অনুমোদিত নয়।" };
  }
  const titleBn = sanitizePortalText(rawTitle);
  if (titleBn.length < 5 || titleBn.length > 200) {
    return {
      valid: false,
      error: "নোটিশের শিরোনাম ৫ থেকে ২০০ অক্ষরের মধ্যে লিখুন।",
    };
  }

  const rawSummary = typeof rec.summaryBn === "string" ? rec.summaryBn : "";
  if (hasUnsafeTextPattern(rawSummary)) {
    return { valid: false, error: "নোটিশ বিবরণে অবৈধ স্ক্রিপ্ট অনুমোদিত নয়।" };
  }
  const summaryBn = sanitizeBidiAndControlChars(rawSummary).trim();
  if (summaryBn.length < 10 || summaryBn.length > 2000) {
    return {
      valid: false,
      error: "নোটিশের সারসংক্ষেপ ১০ থেকে ২০০০ অক্ষরের মধ্যে লিখুন।",
    };
  }

  const category = resolveNoticeCategoryLabelBn(rec.category);
  if (!category) {
    return { valid: false, error: "সঠিক নোটিশ ক্যাটাগরি নির্বাচন করুন।" };
  }

  let pdfUrl: string | null = null;
  if (rec.pdfUrl !== undefined && rec.pdfUrl !== null && String(rec.pdfUrl).trim() !== "") {
    const safeUrl = validateSafeResourceUrl(rec.pdfUrl, true);
    if (!safeUrl) {
      return { valid: false, error: "অবৈধ পিডিএফ লিংক বা ইউআরএল।" };
    }
    pdfUrl = safeUrl;
  }

  const dateInfo = getBilingualHijriDate();
  const rawHijri =
    typeof rec.hijriDateLabel === "string" ? sanitizePortalText(rec.hijriDateLabel) : "";
  const hijriDateLabel =
    rawHijri.length >= 4 && !hasUnsafeTextPattern(rawHijri)
      ? rawHijri.slice(0, 100)
      : `${dateInfo.hijriBn} • ${dateInfo.gregorianBn}`;

  const isPinned = rec.isPinned === true;

  return {
    valid: true,
    data: {
      titleBn,
      summaryBn,
      category,
      hijriDateLabel,
      pdfUrl,
      isPinned,
    },
  };
}

export function validateLibraryCmsPayload(raw: unknown): {
  valid: boolean;
  data?: {
    type: "KITAB_PDF" | "YOUTUBE_BAYAN";
    titleBn: string;
    authorOrSpeaker: string;
    resourceUrl: string;
    metaLabel: string | null;
  };
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ ডিজিটাল লাইব্রেরি ফরম্যাট।" };
  }
  const rec = raw as Record<string, unknown>;
  const typeUpper = String(rec.type ?? "")
    .trim()
    .toUpperCase();

  if (typeUpper !== "KITAB_PDF" && typeUpper !== "YOUTUBE_BAYAN") {
    return { valid: false, error: "সঠিক আইটেমের ধরন নির্বাচন করুন (KITAB_PDF / YOUTUBE_BAYAN)।" };
  }

  const rawTitle = typeof rec.titleBn === "string" ? rec.titleBn : "";
  if (hasUnsafeTextPattern(rawTitle)) {
    return { valid: false, error: "শিরোনামে অবৈধ স্ক্রিপ্ট অনুমোদিত নয়।" };
  }
  const titleBn = sanitizePortalText(rawTitle);
  if (titleBn.length < 3 || titleBn.length > 200) {
    return { valid: false, error: "কিতাব বা বয়ানের শিরোনাম ৩–২০০ অক্ষরের হতে হবে।" };
  }

  const rawAuthor =
    typeof rec.authorOrSpeaker === "string" ? rec.authorOrSpeaker : "";
  if (hasUnsafeTextPattern(rawAuthor)) {
    return { valid: false, error: "লেখক বা বক্তার নামে অবৈধ স্ক্রিপ্ট অনুমোদিত নয়।" };
  }
  const authorOrSpeaker = sanitizePortalText(rawAuthor);
  if (authorOrSpeaker.length < 2 || authorOrSpeaker.length > 140) {
    return {
      valid: false,
      error: "মুসান্নিফ / আলোচকের নাম ২–১৪০ অক্ষরের মধ্যে লিখুন।",
    };
  }

  let resourceUrl = "";
  if (typeUpper === "YOUTUBE_BAYAN") {
    const ytId = extractYouTubeVideoId(
      typeof rec.resourceUrl === "string" ? rec.resourceUrl : ""
    );
    if (!ytId) {
      return {
        valid: false,
        error:
          "অবৈধ ইউটিউব ভিডিও লিংক। কেবল বৈধ youtube.com বা youtu.be লিংক গ্রহণযোগ্য।",
      };
    }
    resourceUrl = `https://www.youtube.com/watch?v=${ytId}`;
  } else {
    const safePdf = validateSafeResourceUrl(rec.resourceUrl, true);
    if (!safePdf) {
      return {
        valid: false,
        error: "সঠিক কিতাব পিডিএফ ইউআরএল বা পাথ দিন।",
      };
    }
    resourceUrl = safePdf;
  }

  let metaLabel: string | null = null;
  if (
    rec.metaLabel !== undefined &&
    rec.metaLabel !== null &&
    String(rec.metaLabel).trim() !== ""
  ) {
    if (
      typeof rec.metaLabel !== "string" ||
      hasUnsafeTextPattern(rec.metaLabel)
    ) {
      return { valid: false, error: "অবৈধ মেটা লেবেল।" };
    }
    metaLabel = sanitizePortalText(rec.metaLabel).slice(0, 60) || null;
  }

  return {
    valid: true,
    data: {
      type: typeUpper,
      titleBn,
      authorOrSpeaker,
      resourceUrl,
      metaLabel,
    },
  };
}

export function validateAdmissionDecisionPayload(raw: unknown): {
  valid: boolean;
  data?: { decision: "ADMIT" | "REJECT"; remark: string | null };
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ ভর্তি সিদ্ধান্ত অনুরোধ।" };
  }
  const rec = raw as Record<string, unknown>;
  const decision = String(rec.decision ?? "")
    .trim()
    .toUpperCase();

  if (decision !== "ADMIT" && decision !== "REJECT") {
    return {
      valid: false,
      error: "সিদ্ধান্ত অবশ্যই ADMIT অথবা REJECT হতে হবে।",
    };
  }

  let remark: string | null = null;
  if (rec.remark !== undefined && rec.remark !== null) {
    if (typeof rec.remark !== "string" || hasUnsafeTextPattern(rec.remark)) {
      return { valid: false, error: "মন্তব্যে অবৈধ অক্ষর অনুমোদিত নয়।" };
    }
    remark = sanitizePortalText(rec.remark).slice(0, 250) || null;
  }

  return { valid: true, data: { decision, remark } };
}

export function validateGuardianActivationRequestPayload(raw: unknown): {
  valid: boolean;
  data?: { rollNumber: string; phone: string };
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: GENERIC_ACTIVATION_ERROR };
  }
  const rec = raw as Record<string, unknown>;

  const rawRoll = typeof rec.rollNumber === "string" ? rec.rollNumber : "";
  if (hasUnsafeTextPattern(rawRoll)) {
    return { valid: false, error: GENERIC_ACTIVATION_ERROR };
  }
  const rollNumber = toEnglishDigits(sanitizeBidiAndControlChars(rawRoll))
    .replace(/\s+/g, "")
    .trim()
    .toUpperCase();
  if (!ROLL_NUMBER_REGEX.test(rollNumber)) {
    return { valid: false, error: GENERIC_ACTIVATION_ERROR };
  }

  const phoneCheck = normalizeBdMobileStrict(rec.phone);
  if (!phoneCheck.valid) {
    return { valid: false, error: GENERIC_ACTIVATION_ERROR };
  }

  return {
    valid: true,
    data: {
      rollNumber,
      phone: phoneCheck.phone,
    },
  };
}

export function validateGuardianActivationConfirmPayload(raw: unknown): {
  valid: boolean;
  data?: { activationToken: string; otp: string; newPassword: string };
  error?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "অবৈধ অ্যাক্টিভেশন অনুরোধ।" };
  }
  const rec = raw as Record<string, unknown>;

  const activationToken =
    typeof rec.activationToken === "string" ? rec.activationToken.trim() : "";
  if (!activationToken) {
    return {
      valid: false,
      error: "অ্যাক্টিভেশন সেশন মেয়াদোত্তীর্ণ হয়েছে। পুনরায় শুরু করুন।",
    };
  }

  const otpCheck = validateOtpCode(typeof rec.otp === "string" ? rec.otp : "");
  if (!otpCheck.valid) {
    return { valid: false, error: otpCheck.error };
  }

  const passCheck = validateStrongPassword(rec.newPassword);
  if (!passCheck.valid) {
    return { valid: false, error: passCheck.error };
  }

  const confirm = typeof rec.confirmPassword === "string" ? rec.confirmPassword : "";
  if (confirm !== passCheck.value) {
    return {
      valid: false,
      error: "নতুন পাসওয়ার্ড ও নিশ্চিতকরণ পাসওয়ার্ড মিলছে না।",
    };
  }

  return {
    valid: true,
    data: {
      activationToken,
      otp: otpCheck.code,
      newPassword: passCheck.value,
    },
  };
}
