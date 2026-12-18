import { toEnglishDigits } from "@/lib/results/grading";

export type SatSabaqGradeVariant =
  | "MUMTAZ"
  | "JAYYID_JIDDAN"
  | "JAYYID"
  | "MAQBUL"
  | "NEEDS_IMPROVEMENT"
  | "UNKNOWN_EDGE";

export interface HifzMetricsInput {
  sabaqPara: number;
  sabaqPage: number | string;
  satSabaqGrade: string;
  amukhtaAmount?: string | null;
  attendanceLogs?: Array<{ attendance: string }>;
}

export interface HifzMetricsResult {
  sabaqPara: number;
  sabaqPage: number;
  sabaqCompletionPercent: number;
  satSabaqScore: number;
  satSabaqLabelBn: string;
  satSabaqLabelEn: string;
  amukhtaScore: number;
  attendancePercent: number;
}

export function parsePageNumber(rawPage: number | string): number {
  if (typeof rawPage === "number") {
    if (!Number.isFinite(rawPage) || rawPage <= 0) return 0;
    return Math.min(20, Math.trunc(rawPage));
  }
  const normalized = toEnglishDigits(String(rawPage ?? ""));
  const match = normalized.match(/\d+/);
  if (!match) return 0;
  const parsed = Number(match[0]);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(20, Math.trunc(parsed));
}

export function normalizeSabaqPara(rawPara: number): number {
  if (!Number.isFinite(rawPara) || rawPara <= 0) return 0;
  return Math.min(30, Math.trunc(rawPara));
}

export function scoreSatSabaqGrade(rawGrade: string): {
  score: number;
  labelBn: string;
  labelEn: string;
} {
  const g = String(rawGrade ?? "").trim().toUpperCase();

  if (
    g === "MUMTAZ" ||
    g.includes("A+") ||
    g.includes("মুমতাজ") ||
    g.includes("মুমতায")
  ) {
    return { score: 95, labelBn: "মুমতাজ (A+)", labelEn: "Mumtaz (A+)" };
  }
  if (
    g === "JAYYID_JIDDAN" ||
    g.includes("জায়্যিদ জিদ্দান") ||
    g.includes("জাইয়্যিদ জিদ্দান") ||
    /\(A\)/.test(g) ||
    g === "A"
  ) {
    return {
      score: 85,
      labelBn: "জায়্যিদ জিদ্দান (A)",
      labelEn: "Jayyid Jiddan (A)",
    };
  }
  if (
    g === "JAYYID" ||
    g.includes("জায়্যিদ") ||
    g.includes("জাইয়্যিদ") ||
    g.includes("(B)") ||
    g === "B"
  ) {
    return { score: 72, labelBn: "জায়্যিদ (B)", labelEn: "Jayyid (B)" };
  }
  if (g === "MAQBUL" || g.includes("মকবুল") || g.includes("(C)") || g === "C") {
    return { score: 58, labelBn: "মকবুল (C)", labelEn: "Maqbul (C)" };
  }
  if (
    g === "NEEDS_IMPROVEMENT" ||
    g.includes("রাসিব") ||
    g.includes("দুর্বল") ||
    g.includes("(F)") ||
    g === "F"
  ) {
    return {
      score: 35,
      labelBn: "আরও মশক প্রয়োজন",
      labelEn: "Needs Practice",
    };
  }

  return {
    score: 60,
    labelBn: rawGrade?.trim() || "মকবুল",
    labelEn: "Evaluated",
  };
}

export function scoreAmukhtaAmount(rawAmukhta?: string | null): number {
  const normalized = toEnglishDigits(String(rawAmukhta ?? "")).trim();
  if (!normalized) return 0;
  if (normalized.includes("নিস্ফ") || normalized.includes("অর্ধ")) {
    return 50;
  }
  const match = normalized.match(/(\d+(?:\.\d+)?)/);
  if (!match) return 65;
  const paras = Number(match[1]);
  if (!Number.isFinite(paras) || paras <= 0) return 0;
  // Benchmark: 2 paras/day revision = 100%, proportional below
  const pct = Math.round(Math.min(100, Math.max(20, (paras / 2) * 100)));
  return Math.min(100, Math.max(0, pct));
}

export function calculateAttendancePercentage(
  logs?: Array<{ attendance: string }>
): number {
  if (!logs || logs.length === 0) return 0;
  let presentCount = 0;
  for (const log of logs) {
    if (log.attendance === "PRESENT") {
      presentCount += 1;
    }
  }
  const pct = Math.round((presentCount / logs.length) * 100);
  return Math.min(100, Math.max(0, pct));
}

/**
 * Pure deterministic Hifz progress calculator across Para (1..30) and Page (1..20).
 * Strictly monotonic: (para 30, page 20) === 100%, out-of-range clamped to [0, 100].
 */
export function calculateHifzMetrics(
  input: HifzMetricsInput
): HifzMetricsResult {
  const safePara = normalizeSabaqPara(input.sabaqPara);
  const safePage = parsePageNumber(input.sabaqPage);

  let sabaqCompletionPercent = 0;
  if (safePara >= 1) {
    const completedPages = (safePara - 1) * 20 + safePage;
    sabaqCompletionPercent = Math.min(
      100,
      Math.max(0, Number(((completedPages / 600) * 100).toFixed(2)))
    );
  }

  const satSabaq = scoreSatSabaqGrade(input.satSabaqGrade);
  const amukhtaScore = scoreAmukhtaAmount(input.amukhtaAmount);
  const attendancePercent = calculateAttendancePercentage(input.attendanceLogs);

  return {
    sabaqPara: safePara,
    sabaqPage: safePage,
    sabaqCompletionPercent,
    satSabaqScore: satSabaq.score,
    satSabaqLabelBn: satSabaq.labelBn,
    satSabaqLabelEn: satSabaq.labelEn,
    amukhtaScore,
    attendancePercent,
  };
}
