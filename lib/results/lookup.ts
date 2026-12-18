import prisma from "@/lib/prisma";
import {
  type GuardianLookupResponseDto,
  serializeStudentPortalData,
} from "@/lib/results/serializer";
import {
  validateDepartmentFilter,
  validateRollNumber,
  validateTermFilter,
} from "@/lib/validation/results";

export interface ResultsLookupResult {
  ok: boolean;
  status: number;
  error?: string;
  data?: GuardianLookupResponseDto;
}

/**
 * Shared Neon lookup helper used by both `/api/results/lookup` and Server Components.
 * Enforces strict input validation, department filtering, and zero-PII serialization.
 */
export async function lookupStudentResultsPortal(params: {
  roll: string;
  department?: string | null;
  term?: string | null;
}): Promise<ResultsLookupResult> {
  const rollCheck = validateRollNumber(params.roll);
  if (!rollCheck.valid) {
    return { ok: false, status: 400, error: rollCheck.error };
  }

  const deptCheck = validateDepartmentFilter(params.department);
  if (!deptCheck.valid) {
    return { ok: false, status: 400, error: deptCheck.error };
  }

  const termCheck = validateTermFilter(params.term);
  if (!termCheck.valid) {
    return { ok: false, status: 400, error: termCheck.error };
  }

  const student = await prisma.student.findFirst({
    where: {
      rollNumber: {
        equals: rollCheck.normalized,
        mode: "insensitive",
      },
      isActive: true,
      ...(deptCheck.normalized
        ? { department: { slug: deptCheck.normalized } }
        : {}),
    },
    select: {
      rollNumber: true,
      nameBn: true,
      nameEn: true,
      section: true,
      residentialType: true,
      isLillahOrphan: true,
      department: {
        select: {
          slug: true,
          nameBn: true,
          nameEn: true,
        },
      },
      guardian: {
        select: {
          phone: true,
        },
      },
      hifzLogs: {
        orderBy: { logDate: "desc" },
        take: 15,
        select: {
          id: true,
          logDate: true,
          sabaqPara: true,
          sabaqPage: true,
          satSabaqGrade: true,
          amukhtaAmount: true,
          attendance: true,
          ustadRemark: true,
        },
      },
      examResults: {
        orderBy: { publishedAt: "desc" },
        select: {
          id: true,
          hijriYear: true,
          examTerm: true,
          subjectScores: true,
          meritPosition: true,
          verificationHash: true,
          publishedAt: true,
        },
      },
      gatepassRequests: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          reason: true,
          leaveDays: true,
          status: true,
          createdAt: true,
        },
      },
      khorakiPayments: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          billingMonth: true,
          amountBdt: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });

  if (!student) {
    return {
      ok: false,
      status: 404,
      error: `রোল নম্বর "${rollCheck.normalized}"-এর কোনো শিক্ষার্থীর তথ্য পাওয়া যায়নি। (Student record not found)`,
    };
  }

  const smsLogs = await prisma.smsLog.findMany({
    where: { phone: student.guardian.phone },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      category: true,
      message: true,
      status: true,
      createdAt: true,
    },
  });

  const dto = serializeStudentPortalData(
    {
      ...student,
      smsLogs,
    },
    termCheck.normalized
  );

  return {
    ok: true,
    status: 200,
    data: dto,
  };
}
