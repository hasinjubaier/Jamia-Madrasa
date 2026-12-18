import { toBanglaDigits } from "@/lib/hijri";

export type QawmiGradeCode = "A+" | "A" | "B" | "C" | "F";

export interface QawmiGradeInfo {
  code: QawmiGradeCode;
  labelBn: string;
  labelEn: string;
  fullLabelBn: string;
  passed: boolean;
}

export interface SubjectScoreInput {
  subject: string;
  obtained: number;
  max: number;
}

export interface GradedSubjectScore {
  subject: string;
  obtained: number;
  max: number;
  percentage: number;
  grade: QawmiGradeInfo;
}

export interface AggregatedMarksheet {
  subjects: GradedSubjectScore[];
  totalObtained: number;
  totalMax: number;
  percentage: number;
  overallGrade: QawmiGradeInfo;
  status: "PASSED" | "FAILED";
}

const BANGLA_TO_EN_DIGIT_MAP: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

export function toEnglishDigits(input: string): string {
  return String(input).replace(/[০-৯]/g, (ch) => BANGLA_TO_EN_DIGIT_MAP[ch] ?? ch);
}

export function sanitizeScore(value: number, maxLimit?: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (typeof maxLimit === "number" && Number.isFinite(maxLimit) && maxLimit >= 0) {
    return Math.min(value, maxLimit);
  }
  return value;
}

export function computePercentage(obtained: number, max: number): number {
  if (!Number.isFinite(max) || max <= 0) return 0;
  const safeObtained = sanitizeScore(obtained, max);
  const raw = (safeObtained / max) * 100;
  if (!Number.isFinite(raw)) return 0;
  return Math.min(100, Math.max(0, Number(raw.toFixed(6))));
}

export function getQawmiGradeFromPercentage(pct: number): QawmiGradeInfo {
  const safePct = Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0;

  if (safePct >= 80) {
    return {
      code: "A+",
      labelBn: "মুমতাজ",
      labelEn: "Mumtaz",
      fullLabelBn: "মুমতাজ (A+)",
      passed: true,
    };
  }
  if (safePct >= 65) {
    return {
      code: "A",
      labelBn: "জায়্যিদ জিদ্দান",
      labelEn: "Jayyid Jiddan",
      fullLabelBn: "জায়্যিদ জিদ্দান (A)",
      passed: true,
    };
  }
  if (safePct >= 50) {
    return {
      code: "B",
      labelBn: "জায়্যিদ",
      labelEn: "Jayyid",
      fullLabelBn: "জায়্যিদ (B)",
      passed: true,
    };
  }
  if (safePct >= 33) {
    return {
      code: "C",
      labelBn: "মকবুল",
      labelEn: "Maqbul",
      fullLabelBn: "মকবুল (C)",
      passed: true,
    };
  }
  return {
    code: "F",
    labelBn: "রাসিব",
    labelEn: "Rasib",
    fullLabelBn: "রাসিব (F)",
    passed: false,
  };
}

export function gradeSubject(
  obtained: number,
  max: number
): { percentage: number; grade: QawmiGradeInfo; safeObtained: number; safeMax: number } {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  const safeObtained = safeMax > 0 ? sanitizeScore(obtained, safeMax) : 0;
  const percentage = computePercentage(safeObtained, safeMax);
  const grade = getQawmiGradeFromPercentage(percentage);

  return {
    percentage,
    grade,
    safeObtained,
    safeMax,
  };
}

/**
 * Aggregates subject scores with mandatory Qawmi fail-propagation:
 * if ANY valid subject scores < 33%, the overall marksheet status is FAILED (রাসিব).
 */
export function aggregateMarksheet(
  subjects: SubjectScoreInput[]
): AggregatedMarksheet {
  const gradedSubjects: GradedSubjectScore[] = [];
  let totalObtained = 0;
  let totalMax = 0;
  let hasSubjectFailure = false;

  for (const item of subjects) {
    const graded = gradeSubject(item.obtained, item.max);
    if (graded.safeMax > 0 && !graded.grade.passed) {
      hasSubjectFailure = true;
    }
    totalObtained += graded.safeObtained;
    totalMax += graded.safeMax;
    gradedSubjects.push({
      subject: String(item.subject || "Subject"),
      obtained: graded.safeObtained,
      max: graded.safeMax,
      percentage: graded.percentage,
      grade: graded.grade,
    });
  }

  const percentage = computePercentage(totalObtained, totalMax);
  const overallGrade =
    totalMax <= 0 || hasSubjectFailure
      ? getQawmiGradeFromPercentage(0)
      : getQawmiGradeFromPercentage(percentage);

  return {
    subjects: gradedSubjects,
    totalObtained,
    totalMax,
    percentage,
    overallGrade,
    status: overallGrade.passed ? "PASSED" : "FAILED",
  };
}

export function formatMeritOrdinalBn(
  position: number | null | undefined
): string {
  if (!position || !Number.isFinite(position) || position < 1) {
    return "উত্তীর্ণ";
  }
  const n = Math.trunc(position);
  const specialMap: Record<number, string> = {
    1: "১ম স্থান",
    2: "২য় স্থান",
    3: "৩য় স্থান",
    4: "৪র্থ স্থান",
    5: "৫ম স্থান",
    6: "৬ষ্ঠ স্থান",
    7: "৭ম স্থান",
    8: "৮ম স্থান",
    9: "৯ম স্থান",
    10: "১০ম স্থান",
  };
  return specialMap[n] ?? `${toBanglaDigits(n)}তম স্থান`;
}

export function formatMeritOrdinalEn(
  position: number | null | undefined
): string {
  if (!position || !Number.isFinite(position) || position < 1) {
    return "Passed";
  }
  const n = Math.trunc(position);
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th Place`;
  switch (n % 10) {
    case 1:
      return `${n}st Place`;
    case 2:
      return `${n}nd Place`;
    case 3:
      return `${n}rd Place`;
    default:
      return `${n}th Place`;
  }
}
