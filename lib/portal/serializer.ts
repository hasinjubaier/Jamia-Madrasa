import { toBanglaDigits } from "@/lib/hijri";
import { maskPhonePublic } from "@/lib/validation/donation";
import {
  calculateAttendancePercentage,
  parsePageNumber,
  scoreSatSabaqGrade,
} from "@/lib/results/hifz-metrics";
import {
  getGatepassStatusMeta,
  isGatepassMakerSameAsChecker,
  type GatepassStatusMeta,
} from "@/lib/portal/gatepass-workflow";

export interface UstadStudentRowDto {
  id: string;
  rollNumber: string;
  nameBn: string;
  nameEn: string;
  section: string | null;
  residentialType: string;
  isLillahOrphan: boolean;
  department: {
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
  };
  maskedGuardianPhone: string;
  latestSabaq: {
    sabaqPara: number;
    sabaqPageNumber: number;
    satSabaqGrade: string;
    amukhtaAmount: string;
    attendance: string;
    ustadRemark: string | null;
    logDateIso: string;
  } | null;
}

export interface UstadGatepassItemDto {
  id: string;
  studentId: string;
  studentNameBn: string;
  studentNameEn: string;
  rollNumber: string;
  departmentNameBn: string;
  requestedByName: string;
  reason: string;
  leaveDays: number;
  makerUstadName: string;
  approverName: string | null;
  status: string;
  statusMeta: GatepassStatusMeta;
  isOwnRequest: boolean;
  createdAtIso: string;
  createdAtLabelBn: string;
}

export interface UstadWorkspaceDto {
  kpis: {
    totalStudents: number;
    boardingStudents: number;
    attendancePercent: number;
    presentTodayCount: number;
    weeklySabaqLogsCount: number;
    pendingGatepassesCount: number;
  };
  departments: Array<{
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
  }>;
  students: UstadStudentRowDto[];
  pendingGatepasses: UstadGatepassItemDto[];
  recentGatepassDecisions: UstadGatepassItemDto[];
}

export interface GuardianHifzLogDto {
  id: string;
  logDateIso: string;
  dateLabelBn: string;
  sabaqPara: number;
  sabaqPage: string;
  sabaqPageNumber: number;
  satSabaqGrade: string;
  gradeTone: "emerald" | "gold" | "neutral";
  amukhtaAmount: string;
  attendance: string;
  ustadRemark: string | null;
}

export interface GuardianGatepassDto {
  id: string;
  studentId: string;
  studentNameBn: string;
  rollNumber: string;
  requestedByName: string;
  reason: string;
  leaveDays: number;
  status: string;
  statusMeta: GatepassStatusMeta;
  createdAtIso: string;
  dateLabelBn: string;
  canDownloadSlip: boolean;
}

export interface GuardianKhorakiDto {
  id: string;
  receiptNo: string;
  billingMonth: string;
  amountBdt: number;
  channel: string;
  status: string;
  createdAtIso: string;
}

export interface GuardianSmsAlertDto {
  id: string;
  category: string;
  categoryLabelBn: string;
  message: string;
  status: string;
  maskedPhone: string;
  dateLabelBn: string;
  createdAtIso: string;
}

export interface GuardianStudentOverviewDto {
  id: string;
  rollNumber: string;
  nameBn: string;
  nameEn: string;
  section: string | null;
  residentialType: string;
  residentialLabelBn: string;
  isLillahOrphan: boolean;
  monthlyKhoraki: number;
  department: {
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
  };
  attendancePercent: number;
  latestSabaqSummaryBn: string;
  latestKhorakiSummaryBn: string;
  latestKhorakiPaid: boolean;
  hifzLogs: GuardianHifzLogDto[];
  gatepasses: GuardianGatepassDto[];
  khorakiPayments: GuardianKhorakiDto[];
}

export interface GuardianWorkspaceDto {
  guardianNameBn: string;
  maskedGuardianPhone: string;
  students: GuardianStudentOverviewDto[];
  smsAlerts: GuardianSmsAlertDto[];
}

function formatDateBnShort(dateInput: Date | string): string {
  const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return "—";
  const formatted = new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt);
  return formatted;
}

function resolveGradeTone(grade: string): "emerald" | "gold" | "neutral" {
  const scored = scoreSatSabaqGrade(grade);
  if (scored.score >= 85) return "emerald";
  if (scored.score >= 70) return "gold";
  return "neutral";
}

function resolveSmsCategoryLabelBn(category: string): string {
  switch (category) {
    case "HIFZ_DAILY_REPORT":
      return "দৈনিক সবক আপডেট";
    case "KHORAKI_PAYMENT":
      return "খোরাকি পরিশোধ";
    case "GATEPASS_APPROVED":
      return "গেটপাস অনুমোদন";
    case "GATEPASS_REJECTED":
      return "গেটপাস বাতিল";
    case "GATEPASS_REQUESTED":
      return "গেটপাস আবেদন";
    default:
      return "মাদ্রাসা বার্তা";
  }
}

export interface RawUstadStudentInput {
  id: string;
  rollNumber: string;
  nameBn: string;
  nameEn: string;
  section: string | null;
  residentialType: string;
  isLillahOrphan: boolean;
  birthRegOrNidEnc?: string;
  guardianId?: string;
  department: {
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
  };
  guardian?: {
    phone?: string;
    passwordHash?: string;
    email?: string | null;
  } | null;
  hifzLogs?: Array<{
    sabaqPara: number;
    sabaqPage: string;
    satSabaqGrade: string;
    amukhtaAmount: string;
    attendance: string;
    ustadRemark: string | null;
    logDate: Date | string;
  }>;
  [extraKey: string]: unknown;
}

export function serializeUstadStudentRow(
  raw: RawUstadStudentInput
): UstadStudentRowDto {
  const latest = raw.hifzLogs?.[0] ?? null;
  const pageNum = latest ? parsePageNumber(latest.sabaqPage) : 0;

  return {
    id: String(raw.id),
    rollNumber: String(raw.rollNumber),
    nameBn: String(raw.nameBn),
    nameEn: String(raw.nameEn),
    section: raw.section ? String(raw.section) : null,
    residentialType: String(raw.residentialType),
    isLillahOrphan: Boolean(raw.isLillahOrphan),
    department: {
      id: String(raw.department.id),
      slug: String(raw.department.slug),
      nameBn: String(raw.department.nameBn),
      nameEn: String(raw.department.nameEn),
    },
    maskedGuardianPhone: maskPhonePublic(raw.guardian?.phone ?? ""),
    latestSabaq: latest
      ? {
          sabaqPara: Number(latest.sabaqPara),
          sabaqPageNumber: pageNum >= 1 && pageNum <= 20 ? pageNum : 1,
          satSabaqGrade: String(latest.satSabaqGrade),
          amukhtaAmount: String(latest.amukhtaAmount),
          attendance: String(latest.attendance),
          ustadRemark: latest.ustadRemark ? String(latest.ustadRemark) : null,
          logDateIso: new Date(latest.logDate).toISOString(),
        }
      : null,
  };
}

export interface RawGatepassRecordInput {
  id: string;
  studentId: string;
  requestedByName: string;
  reason: string;
  leaveDays: number;
  makerUstadName: string;
  status: string;
  createdAt: Date | string;
  makerUserId?: string | null;
  student: {
    nameBn: string;
    nameEn: string;
    rollNumber: string;
    birthRegOrNidEnc?: string;
    department?: {
      nameBn: string;
    } | null;
  };
  approvedBy?: {
    name: string;
    passwordHash?: string;
    phone?: string;
  } | null;
  [extraKey: string]: unknown;
}

export function serializeUstadGatepassItem(
  raw: RawGatepassRecordInput,
  currentUserId: string,
  currentUserName: string
): UstadGatepassItemDto {
  return {
    id: String(raw.id),
    studentId: String(raw.studentId),
    studentNameBn: String(raw.student.nameBn),
    studentNameEn: String(raw.student.nameEn),
    rollNumber: String(raw.student.rollNumber),
    departmentNameBn: String(raw.student.department?.nameBn ?? "একাডেমিক বিভাগ"),
    requestedByName: String(raw.requestedByName),
    reason: String(raw.reason),
    leaveDays: Number(raw.leaveDays),
    makerUstadName: String(raw.makerUstadName),
    approverName: raw.approvedBy?.name ? String(raw.approvedBy.name) : null,
    status: String(raw.status),
    statusMeta: getGatepassStatusMeta(raw.status),
    isOwnRequest: isGatepassMakerSameAsChecker({
      makerUserId: raw.makerUserId,
      checkerUserId: currentUserId,
      makerName: raw.makerUstadName,
      checkerName: currentUserName,
    }),
    createdAtIso: new Date(raw.createdAt).toISOString(),
    createdAtLabelBn: formatDateBnShort(raw.createdAt),
  };
}

export function serializeUstadWorkspaceData(params: {
  students: RawUstadStudentInput[];
  departments: Array<{ id: string; slug: string; nameBn: string; nameEn: string }>;
  pendingGatepasses: RawGatepassRecordInput[];
  recentGatepassDecisions: RawGatepassRecordInput[];
  weeklySabaqLogsCount: number;
  currentUserId: string;
  currentUserName: string;
}): UstadWorkspaceDto {
  const serializedStudents = params.students.map(serializeUstadStudentRow);
  const boardingCount = serializedStudents.filter(
    (s) => s.residentialType === "ABASHIK_BOARDING"
  ).length;

  const logsWithAttendance = serializedStudents
    .map((s) => s.latestSabaq)
    .filter((l): l is NonNullable<typeof l> => Boolean(l));
  const presentTodayCount = logsWithAttendance.filter(
    (l) => l.attendance === "PRESENT"
  ).length;
  const attendancePercent =
    logsWithAttendance.length > 0
      ? Math.round((presentTodayCount / logsWithAttendance.length) * 100)
      : 100;

  return {
    kpis: {
      totalStudents: serializedStudents.length,
      boardingStudents: boardingCount,
      attendancePercent,
      presentTodayCount,
      weeklySabaqLogsCount: Number(params.weeklySabaqLogsCount),
      pendingGatepassesCount: params.pendingGatepasses.length,
    },
    departments: params.departments.map((d) => ({
      id: String(d.id),
      slug: String(d.slug),
      nameBn: String(d.nameBn),
      nameEn: String(d.nameEn),
    })),
    students: serializedStudents,
    pendingGatepasses: params.pendingGatepasses.map((gp) =>
      serializeUstadGatepassItem(gp, params.currentUserId, params.currentUserName)
    ),
    recentGatepassDecisions: params.recentGatepassDecisions.map((gp) =>
      serializeUstadGatepassItem(gp, params.currentUserId, params.currentUserName)
    ),
  };
}

export interface RawGuardianStudentInput {
  id: string;
  rollNumber: string;
  nameBn: string;
  nameEn: string;
  section: string | null;
  residentialType: string;
  isLillahOrphan: boolean;
  monthlyKhoraki: number;
  birthRegOrNidEnc?: string;
  guardianId?: string;
  department: {
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
  };
  hifzLogs: Array<{
    id: string;
    logDate: Date | string;
    sabaqPara: number;
    sabaqPage: string;
    satSabaqGrade: string;
    amukhtaAmount: string;
    attendance: string;
    ustadRemark: string | null;
    ustad?: { passwordHash?: string; phone?: string } | null;
  }>;
  gatepassRequests: Array<{
    id: string;
    studentId: string;
    requestedByName: string;
    reason: string;
    leaveDays: number;
    status: string;
    createdAt: Date | string;
  }>;
  khorakiPayments: Array<{
    id: string;
    receiptNo: string;
    billingMonth: string;
    amountBdt: number;
    channel: string;
    status: string;
    createdAt: Date | string;
  }>;
  [extraKey: string]: unknown;
}

export function serializeGuardianGatepassItem(params: {
  id: string;
  studentId: string;
  studentNameBn: string;
  rollNumber: string;
  requestedByName: string;
  reason: string;
  leaveDays: number;
  status: string;
  createdAt: Date | string;
}): GuardianGatepassDto {
  const statusUpper = String(params.status).toUpperCase();
  return {
    id: String(params.id),
    studentId: String(params.studentId),
    studentNameBn: String(params.studentNameBn),
    rollNumber: String(params.rollNumber),
    requestedByName: String(params.requestedByName),
    reason: String(params.reason),
    leaveDays: Number(params.leaveDays),
    status: statusUpper,
    statusMeta: getGatepassStatusMeta(statusUpper),
    createdAtIso: new Date(params.createdAt).toISOString(),
    dateLabelBn: formatDateBnShort(params.createdAt),
    canDownloadSlip: statusUpper === "APPROVED",
  };
}

export function serializeGuardianStudentOverview(
  raw: RawGuardianStudentInput
): GuardianStudentOverviewDto {
  const logs: GuardianHifzLogDto[] = (raw.hifzLogs ?? []).map((log) => ({
    id: String(log.id),
    logDateIso: new Date(log.logDate).toISOString(),
    dateLabelBn: formatDateBnShort(log.logDate),
    sabaqPara: Number(log.sabaqPara),
    sabaqPage: String(log.sabaqPage),
    sabaqPageNumber: parsePageNumber(log.sabaqPage) || 1,
    satSabaqGrade: String(log.satSabaqGrade),
    gradeTone: resolveGradeTone(log.satSabaqGrade),
    amukhtaAmount: String(log.amukhtaAmount),
    attendance: String(log.attendance),
    ustadRemark: log.ustadRemark ? String(log.ustadRemark) : null,
  }));

  const attendancePercent =
    logs.length > 0 ? calculateAttendancePercentage(logs) : 100;

  const latestLog = logs[0] ?? null;
  const latestSabaqSummaryBn = latestLog
    ? `পারা ${toBanglaDigits(latestLog.sabaqPara)}, ${latestLog.sabaqPage} — ${latestLog.satSabaqGrade}`
    : "এখনো সবক রেকর্ড হয়নি";

  const khorakiPayments: GuardianKhorakiDto[] = (raw.khorakiPayments ?? []).map(
    (k) => ({
      id: String(k.id),
      receiptNo: String(k.receiptNo),
      billingMonth: String(k.billingMonth),
      amountBdt: Number(k.amountBdt),
      channel: String(k.channel),
      status: String(k.status),
      createdAtIso: new Date(k.createdAt).toISOString(),
    })
  );

  const latestPaid = khorakiPayments.find((k) => k.status === "AUTO_VERIFIED");
  const latestKhorakiSummaryBn = raw.isLillahOrphan
    ? "লিল্লাহ ফ্রি বোর্ডিং ✓"
    : latestPaid
      ? `${latestPaid.billingMonth}: পরিশোধিত ✓`
      : "বকেয়া / অপেক্ষমাণ";

  const gatepasses: GuardianGatepassDto[] = (raw.gatepassRequests ?? []).map(
    (gp) =>
      serializeGuardianGatepassItem({
        id: gp.id,
        studentId: raw.id,
        studentNameBn: raw.nameBn,
        rollNumber: raw.rollNumber,
        requestedByName: gp.requestedByName,
        reason: gp.reason,
        leaveDays: gp.leaveDays,
        status: gp.status,
        createdAt: gp.createdAt,
      })
  );

  return {
    id: String(raw.id),
    rollNumber: String(raw.rollNumber),
    nameBn: String(raw.nameBn),
    nameEn: String(raw.nameEn),
    section: raw.section ? String(raw.section) : null,
    residentialType: String(raw.residentialType),
    residentialLabelBn:
      raw.residentialType === "ABASHIK_BOARDING"
        ? "আবাসিক (Residential)"
        : "অনাবাসিক (Day Scholar)",
    isLillahOrphan: Boolean(raw.isLillahOrphan),
    monthlyKhoraki: Number(raw.monthlyKhoraki),
    department: {
      id: String(raw.department.id),
      slug: String(raw.department.slug),
      nameBn: String(raw.department.nameBn),
      nameEn: String(raw.department.nameEn),
    },
    attendancePercent,
    latestSabaqSummaryBn,
    latestKhorakiSummaryBn,
    latestKhorakiPaid: Boolean(raw.isLillahOrphan || latestPaid),
    hifzLogs: logs,
    gatepasses,
    khorakiPayments,
  };
}

export function serializeGuardianSmsItem(raw: {
  id: string;
  phone: string;
  category: string;
  message: string;
  status: string;
  createdAt: Date | string;
  [extraKey: string]: unknown;
}): GuardianSmsAlertDto {
  return {
    id: String(raw.id),
    category: String(raw.category),
    categoryLabelBn: resolveSmsCategoryLabelBn(raw.category),
    message: String(raw.message),
    status: String(raw.status),
    maskedPhone: maskPhonePublic(raw.phone),
    dateLabelBn: formatDateBnShort(raw.createdAt),
    createdAtIso: new Date(raw.createdAt).toISOString(),
  };
}

export function serializeGuardianWorkspaceData(params: {
  guardianName: string;
  guardianPhone: string;
  students: RawGuardianStudentInput[];
  smsLogs: Array<{
    id: string;
    phone: string;
    category: string;
    message: string;
    status: string;
    createdAt: Date | string;
    [extraKey: string]: unknown;
  }>;
}): GuardianWorkspaceDto {
  return {
    guardianNameBn: String(params.guardianName),
    maskedGuardianPhone: maskPhonePublic(params.guardianPhone),
    students: params.students.map(serializeGuardianStudentOverview),
    smsAlerts: params.smsLogs.map(serializeGuardianSmsItem),
  };
}
