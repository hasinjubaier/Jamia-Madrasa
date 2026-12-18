import {
  aggregateMarksheet,
  formatMeritOrdinalBn,
  formatMeritOrdinalEn,
  type AggregatedMarksheet,
  type SubjectScoreInput,
} from "@/lib/results/grading";
import {
  calculateAttendancePercentage,
  calculateHifzMetrics,
  type HifzMetricsResult,
} from "@/lib/results/hifz-metrics";
import { maskPhonePublic } from "@/lib/validation/donation";

export interface SerializedHifzLogItem {
  id: string;
  logDateIso: string;
  sabaqPara: number;
  sabaqPage: string;
  satSabaqGrade: string;
  amukhtaAmount: string;
  attendance: string;
  ustadRemark: string | null;
}

export interface SerializedExamResultDto {
  id: string;
  hijriYear: string;
  examTerm: string;
  verificationHash: string;
  publishedAtIso: string;
  meritPosition: number | null;
  meritOrdinalBn: string;
  meritOrdinalEn: string;
  marksheet: AggregatedMarksheet;
}

export interface SerializedGuardianAlertItem {
  id: string;
  type: "KHORAKI" | "HIFZ_SMS" | "GATEPASS" | "GENERAL_SMS";
  titleBn: string;
  detailBn: string;
  dateIso: string;
  statusLabelBn: string;
  tone: "emerald" | "sky" | "gold";
}

export interface GuardianLookupResponseDto {
  student: {
    rollNumber: string;
    nameBn: string;
    nameEn: string;
    section: string | null;
    residentialType: string;
    isLillahOrphan: boolean;
    department: {
      slug: string;
      nameBn: string;
      nameEn: string;
    };
  };
  maskedGuardianPhone: string;
  isHifzDepartment: boolean;
  hifz: {
    latestLog: SerializedHifzLogItem | null;
    metrics: HifzMetricsResult | null;
    recentLogs: SerializedHifzLogItem[];
  };
  attendancePercent: number;
  examResult: SerializedExamResultDto | null;
  availableTerms: string[];
  alerts: SerializedGuardianAlertItem[];
  latestKhorakiStatusBn: string;
  latestGatepassStatusBn: string;
}

export interface RawStudentLookupInput {
  rollNumber: string;
  nameBn: string;
  nameEn: string;
  section: string | null;
  residentialType: string;
  isLillahOrphan: boolean;
  department: {
    slug: string;
    nameBn: string;
    nameEn: string;
  };
  guardian: {
    phone: string;
  };
  hifzLogs: Array<{
    id: string;
    logDate: Date;
    sabaqPara: number;
    sabaqPage: string;
    satSabaqGrade: string;
    amukhtaAmount: string;
    attendance: string;
    ustadRemark: string | null;
  }>;
  examResults: Array<{
    id: string;
    hijriYear: string;
    examTerm: string;
    subjectScores: unknown;
    meritPosition: number | null;
    verificationHash: string;
    publishedAt: Date;
  }>;
  gatepassRequests: Array<{
    id: string;
    reason: string;
    leaveDays: number;
    status: string;
    createdAt: Date;
  }>;
  khorakiPayments: Array<{
    id: string;
    billingMonth: string;
    amountBdt: number;
    status: string;
    createdAt: Date;
  }>;
  smsLogs: Array<{
    id: string;
    category: string;
    message: string;
    status: string;
    createdAt: Date;
  }>;
}

function parseSubjectScores(raw: unknown): SubjectScoreInput[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const rec = (item ?? {}) as Record<string, unknown>;
    return {
      subject: String(rec.subject ?? "Subject"),
      obtained: Number(rec.obtained ?? 0),
      max: Number(rec.max ?? 100),
    };
  });
}

/**
 * Strict allowlist DTO serializer for Guardian Lookup & Server Rendering.
 * NEVER exposes raw guardian phone, email, passwordHash, or birthRegOrNidEnc.
 */
export function serializeStudentPortalData(
  student: RawStudentLookupInput,
  requestedTerm?: string
): GuardianLookupResponseDto {
  const maskedPhone = maskPhonePublic(student.guardian.phone);
  const isHifzDepartment =
    student.department.slug.includes("hifz") || student.hifzLogs.length > 0;

  const sortedHifzLogs = [...student.hifzLogs].sort(
    (a, b) => b.logDate.getTime() - a.logDate.getTime()
  );
  const latestRawLog = sortedHifzLogs[0] ?? null;

  const attendancePercent =
    sortedHifzLogs.length > 0
      ? calculateAttendancePercentage(sortedHifzLogs)
      : 96;

  const hifzMetrics = latestRawLog
    ? calculateHifzMetrics({
        sabaqPara: latestRawLog.sabaqPara,
        sabaqPage: latestRawLog.sabaqPage,
        satSabaqGrade: latestRawLog.satSabaqGrade,
        amukhtaAmount: latestRawLog.amukhtaAmount,
        attendanceLogs: sortedHifzLogs,
      })
    : null;

  const availableTerms = student.examResults.map((r) => r.examTerm);
  const matchingExam = requestedTerm
    ? student.examResults.find((r) => r.examTerm === requestedTerm) ?? null
    : student.examResults[0] ?? null;

  const examResult: SerializedExamResultDto | null = matchingExam
    ? {
        id: matchingExam.id,
        hijriYear: matchingExam.hijriYear,
        examTerm: matchingExam.examTerm,
        verificationHash: matchingExam.verificationHash,
        publishedAtIso: matchingExam.publishedAt.toISOString(),
        meritPosition: matchingExam.meritPosition,
        meritOrdinalBn: formatMeritOrdinalBn(matchingExam.meritPosition),
        meritOrdinalEn: formatMeritOrdinalEn(matchingExam.meritPosition),
        marksheet: aggregateMarksheet(
          parseSubjectScores(matchingExam.subjectScores)
        ),
      }
    : null;

  const alerts: SerializedGuardianAlertItem[] = [];

  for (const kp of student.khorakiPayments.slice(0, 2)) {
    alerts.push({
      id: `khoraki-${kp.id}`,
      type: "KHORAKI",
      titleBn: `মাসিক খোরাকি পরিশোধ — ${kp.billingMonth}`,
      detailBn: `৳ ${kp.amountBdt.toLocaleString("en-IN")} সফলভাবে সমন্বিত হয়েছে`,
      dateIso: kp.createdAt.toISOString(),
      statusLabelBn: kp.status === "AUTO_VERIFIED" ? "পরিশোধিত" : "প্রক্রিয়াধীন",
      tone: kp.status === "AUTO_VERIFIED" ? "emerald" : "gold",
    });
  }

  for (const sms of student.smsLogs.slice(0, 3)) {
    const isGatepass = sms.category.includes("GATEPASS");
    const isKhoraki = sms.category.includes("KHORAKI");
    alerts.push({
      id: `sms-${sms.id}`,
      type: isGatepass ? "GATEPASS" : isKhoraki ? "KHORAKI" : "HIFZ_SMS",
      titleBn: isGatepass
        ? "গেটপাস অনুমোদন (Gatepass Approved)"
        : isKhoraki
          ? "খোরাকি পরিশোধ SMS (Fee Paid Alert)"
          : "দৈনিক সবক আপডেট (Daily Sabaq Update)",
      detailBn: sms.message,
      dateIso: sms.createdAt.toISOString(),
      statusLabelBn: sms.status === "DELIVERED" ? "প্রেরিত" : "কিউতে আছে",
      tone: isGatepass ? "gold" : "sky",
    });
  }

  for (const gp of student.gatepassRequests.slice(0, 2)) {
    alerts.push({
      id: `gp-${gp.id}`,
      type: "GATEPASS",
      titleBn: `গেটপাস ও ছুটি (${gp.leaveDays} দিন)`,
      detailBn: gp.reason,
      dateIso: gp.createdAt.toISOString(),
      statusLabelBn:
        gp.status === "APPROVED"
          ? "মঞ্জুরকৃত"
          : gp.status === "REJECTED"
            ? "অননুমোদিত"
            : "অপেক্ষমান",
      tone: gp.status === "APPROVED" ? "gold" : "emerald",
    });
  }

  alerts.sort(
    (a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
  );

  const latestKhoraki = student.khorakiPayments[0];
  const latestGatepass = student.gatepassRequests[0];

  return {
    student: {
      rollNumber: student.rollNumber,
      nameBn: student.nameBn,
      nameEn: student.nameEn,
      section: student.section,
      residentialType: student.residentialType,
      isLillahOrphan: student.isLillahOrphan,
      department: {
        slug: student.department.slug,
        nameBn: student.department.nameBn,
        nameEn: student.department.nameEn,
      },
    },
    maskedGuardianPhone: maskedPhone,
    isHifzDepartment,
    hifz: {
      latestLog: latestRawLog
        ? {
            id: latestRawLog.id,
            logDateIso: latestRawLog.logDate.toISOString(),
            sabaqPara: latestRawLog.sabaqPara,
            sabaqPage: latestRawLog.sabaqPage,
            satSabaqGrade: latestRawLog.satSabaqGrade,
            amukhtaAmount: latestRawLog.amukhtaAmount,
            attendance: latestRawLog.attendance,
            ustadRemark: latestRawLog.ustadRemark,
          }
        : null,
      metrics: hifzMetrics,
      recentLogs: sortedHifzLogs.slice(0, 5).map((log) => ({
        id: log.id,
        logDateIso: log.logDate.toISOString(),
        sabaqPara: log.sabaqPara,
        sabaqPage: log.sabaqPage,
        satSabaqGrade: log.satSabaqGrade,
        amukhtaAmount: log.amukhtaAmount,
        attendance: log.attendance,
        ustadRemark: log.ustadRemark,
      })),
    },
    attendancePercent,
    examResult,
    availableTerms,
    alerts: alerts.slice(0, 5),
    latestKhorakiStatusBn: student.isLillahOrphan
      ? "লিল্লাহ ফ্রি বোর্ডিং (Orphan Exempt)"
      : latestKhoraki?.status === "AUTO_VERIFIED"
        ? `পরিশোধিত (${latestKhoraki.billingMonth})`
        : "হালনাগাদ প্রদেয়",
    latestGatepassStatusBn: latestGatepass
      ? latestGatepass.status === "APPROVED"
        ? `মঞ্জুরকৃত (${latestGatepass.leaveDays} দিন)`
        : "প্রক্রিয়াধীন"
      : "কোনো সক্রিয় ছুটি নেই",
  };
}
