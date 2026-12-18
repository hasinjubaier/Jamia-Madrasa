import {
  DARUL_IFTA_CATEGORIES,
  resolveCategory,
  sanitizeBidiAndControlChars,
} from "@/lib/validation/darul-ifta";

export type FatwaStatusValue =
  | "INCOMING_QUESTION"
  | "DRAFTED_BY_MUFTI_SANI"
  | "REVISION_REQUESTED"
  | "PUBLISHED_WITH_SEAL";

export interface RawFatwaRecord {
  id?: string;
  fatwaNumber: string;
  trackingCode: string;
  category: string;
  askerName?: string | null;
  askerPhone?: string | null;
  questionTitleBn: string;
  questionBodyBn: string;
  answerBodyBn?: string | null;
  arabicHawalaRtl?: string | null;
  status: FatwaStatusValue | string;
  hijriDateLabel?: string | null;
  publishedAt?: Date | string | null;
  createdAt?: Date | string | null;
  maker?: { name?: string | null; email?: string | null; passwordHash?: string | null } | null;
  checker?: { name?: string | null; email?: string | null; passwordHash?: string | null } | null;
}

export interface SerializedFatwaArchiveItem {
  fatwaNumber: string;
  category: string;
  categoryEn: string;
  questionTitleBn: string;
  answerSnippetBn: string;
  hijriDateLabel: string;
  publishedAtIso: string | null;
  approvedByLabelBn: string;
}

export interface SerializedFatwaDetailDto {
  fatwaNumber: string;
  category: string;
  categoryEn: string;
  questionTitleBn: string;
  questionBodyBn: string;
  answerBodyBn: string;
  arabicHawalaRtl: string | null;
  hijriDateLabel: string;
  publishedAtIso: string | null;
  gregorianDateEn: string;
  approvedByNameBn: string;
  approvedByTitleBn: string;
  approvedByTitleEn: string;
  verificationCode: string;
}

export interface SerializedFatwaVerifyDto {
  verified: true;
  fatwaNumber: string;
  category: string;
  categoryEn: string;
  questionTitleBn: string;
  hijriDateLabel: string;
  publishedAtIso: string | null;
  approvedByLabelBn: string;
  approvedByLabelEn: string;
}

export interface SerializedFatwaTrackerDto {
  trackingCode: string;
  fatwaNumber: string;
  category: string;
  categoryEn: string;
  questionTitleBn: string;
  status: FatwaStatusValue;
  stage: 1 | 2 | 3 | 4;
  totalStages: 4;
  stageLabelBn: string;
  stageLabelEn: string;
  hijriDateLabel: string;
  publicUrl: string | null;
}

export function isPubliclyVisible(status: string): boolean {
  return status === "PUBLISHED_WITH_SEAL";
}

export function getTrackerStageMeta(status: string): {
  status: FatwaStatusValue;
  stage: 1 | 2 | 3 | 4;
  stageLabelBn: string;
  stageLabelEn: string;
} {
  switch (status) {
    case "PUBLISHED_WITH_SEAL":
      return {
        status: "PUBLISHED_WITH_SEAL",
        stage: 4,
        stageLabelBn: "৪. প্রকাশিত হয়েছে",
        stageLabelEn: "Published with Official Seal",
      };
    case "REVISION_REQUESTED":
      return {
        status: "REVISION_REQUESTED",
        stage: 3,
        stageLabelBn: "৩. সংশোধনের পর্যায়ে",
        stageLabelEn: "Revision Requested by Chief Mufti",
      };
    case "DRAFTED_BY_MUFTI_SANI":
      return {
        status: "DRAFTED_BY_MUFTI_SANI",
        stage: 2,
        stageLabelBn: "২. মুফতি সানী খসড়া প্রস্তুত করছেন",
        stageLabelEn: "Drafted by Mufti Sani (Under Review)",
      };
    case "INCOMING_QUESTION":
    default:
      return {
        status: "INCOMING_QUESTION",
        stage: 1,
        stageLabelBn: "১. গৃহীত হয়েছে",
        stageLabelEn: "Question Received in Queue",
      };
  }
}

export function buildAnswerSnippetBn(answer: string | null | undefined, maxLen = 190): string {
  const clean = sanitizeBidiAndControlChars(String(answer ?? ""))
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).trim()}...`;
}

function resolveCategoryDisplay(category: string): { nameBn: string; nameEn: string } {
  const matched = resolveCategory(category);
  if (matched) {
    return { nameBn: matched.nameBn, nameEn: matched.nameEn };
  }
  return {
    nameBn: sanitizeBidiAndControlChars(category),
    nameEn: DARUL_IFTA_CATEGORIES[0].nameEn,
  };
}

function toIsoSafe(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function formatGregorianEnSafe(value: Date | string | null | undefined): string {
  if (!value) return "Dec 2026";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "Dec 2026";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

/**
 * Strict Zero-PII Archive Item Serializer.
 * Returns null if Fatwa is NOT PUBLISHED_WITH_SEAL.
 */
export function serializeForArchive(
  raw: RawFatwaRecord
): SerializedFatwaArchiveItem | null {
  if (!isPubliclyVisible(raw.status)) return null;
  const cat = resolveCategoryDisplay(raw.category);
  return {
    fatwaNumber: sanitizeBidiAndControlChars(raw.fatwaNumber),
    category: cat.nameBn,
    categoryEn: cat.nameEn,
    questionTitleBn: sanitizeBidiAndControlChars(raw.questionTitleBn),
    answerSnippetBn: buildAnswerSnippetBn(raw.answerBodyBn),
    hijriDateLabel: sanitizeBidiAndControlChars(
      raw.hijriDateLabel || "জুমাদাল উখরা ১৪৪৮ হিজরি"
    ),
    publishedAtIso: toIsoSafe(raw.publishedAt),
    approvedByLabelBn: "প্রধান মুফতি কর্তৃক অনুমোদিত • Approved by Chief Mufti",
  };
}

/**
 * Strict Zero-PII Full Fatwa Document Serializer.
 * Returns null if Fatwa is NOT PUBLISHED_WITH_SEAL.
 */
export function serializeForDetail(
  raw: RawFatwaRecord
): SerializedFatwaDetailDto | null {
  if (!isPubliclyVisible(raw.status)) return null;
  const cat = resolveCategoryDisplay(raw.category);
  const safeFatwaNo = sanitizeBidiAndControlChars(raw.fatwaNumber);
  const safeArabic = raw.arabicHawalaRtl
    ? sanitizeBidiAndControlChars(raw.arabicHawalaRtl).trim()
    : "";

  return {
    fatwaNumber: safeFatwaNo,
    category: cat.nameBn,
    categoryEn: cat.nameEn,
    questionTitleBn: sanitizeBidiAndControlChars(raw.questionTitleBn),
    questionBodyBn: sanitizeBidiAndControlChars(raw.questionBodyBn),
    answerBodyBn: sanitizeBidiAndControlChars(raw.answerBodyBn ?? ""),
    arabicHawalaRtl: safeArabic.length > 0 ? safeArabic : null,
    hijriDateLabel: sanitizeBidiAndControlChars(
      raw.hijriDateLabel || "জুমাদাল উখরা ১৪৪৮ হিজরি"
    ),
    publishedAtIso: toIsoSafe(raw.publishedAt),
    gregorianDateEn: formatGregorianEnSafe(raw.publishedAt ?? raw.createdAt),
    approvedByNameBn: "মুফতি মাওলানা মাহফুজুল হাসান (দা.বা.)",
    approvedByTitleBn: "প্রধান মুফতি — দারুল ইফতা ও ফতোয়া বিভাগ, জামিয়া মাদ্রাসা",
    approvedByTitleEn: "Chief Mufti — Darul Ifta & Fatwa Department",
    verificationCode: `VERIFIED #${safeFatwaNo}-JM`,
  };
}

/**
 * Strict Zero-PII Public QR Verification Serializer.
 * Returns null if Fatwa is NOT PUBLISHED_WITH_SEAL.
 */
export function serializeForVerify(
  raw: RawFatwaRecord
): SerializedFatwaVerifyDto | null {
  if (!isPubliclyVisible(raw.status)) return null;
  const cat = resolveCategoryDisplay(raw.category);
  return {
    verified: true,
    fatwaNumber: sanitizeBidiAndControlChars(raw.fatwaNumber),
    category: cat.nameBn,
    categoryEn: cat.nameEn,
    questionTitleBn: sanitizeBidiAndControlChars(raw.questionTitleBn),
    hijriDateLabel: sanitizeBidiAndControlChars(
      raw.hijriDateLabel || "জুমাদাল উখরা ১৪৪৮ হিজরি"
    ),
    publishedAtIso: toIsoSafe(raw.publishedAt),
    approvedByLabelBn: "প্রধান মুফতি কর্তৃক অনুমোদিত ও সিলমোহরকৃত",
    approvedByLabelEn: "Approved & Sealed by Chief Mufti",
  };
}

/**
 * Strict Zero-PII & Draft-Safe Tracking Serializer.
 * NEVER leaks askerPhone, emails, passwordHash, or unpublished draft answer/hawala.
 * Exposes publicUrl ONLY when status === PUBLISHED_WITH_SEAL.
 */
export function serializeForTracker(
  raw: RawFatwaRecord
): SerializedFatwaTrackerDto {
  const cat = resolveCategoryDisplay(raw.category);
  const meta = getTrackerStageMeta(raw.status);
  const safeFatwaNo = sanitizeBidiAndControlChars(raw.fatwaNumber);

  return {
    trackingCode: sanitizeBidiAndControlChars(raw.trackingCode),
    fatwaNumber: safeFatwaNo,
    category: cat.nameBn,
    categoryEn: cat.nameEn,
    questionTitleBn: sanitizeBidiAndControlChars(raw.questionTitleBn),
    status: meta.status,
    stage: meta.stage,
    totalStages: 4,
    stageLabelBn: meta.stageLabelBn,
    stageLabelEn: meta.stageLabelEn,
    hijriDateLabel: sanitizeBidiAndControlChars(
      raw.hijriDateLabel || "জুমাদাল উখরা ১৪৪৮ হিজরি"
    ),
    publicUrl:
      meta.status === "PUBLISHED_WITH_SEAL"
        ? `/darul-ifta/${encodeURIComponent(safeFatwaNo)}`
        : null,
  };
}
