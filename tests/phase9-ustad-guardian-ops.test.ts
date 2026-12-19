import { NextRequest } from "next/server";
import { afterAll, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth/session-edge";
import {
  evaluateGatepassDecision,
  type GatepassDecisionAction,
  type GatepassStatusValue,
} from "@/lib/portal/gatepass-workflow";
import {
  serializeGuardianWorkspaceData,
  serializeUstadWorkspaceData,
} from "@/lib/portal/serializer";
import {
  SAT_SABAQ_GRADES,
  validateGatepassDecisionPayload,
  validateGatepassRequestPayload,
  validateSabaqBatchPayload,
  validateSabaqBatchRow,
} from "@/lib/validation/portal-ops";
import { POST as saveSabaqBatchRoute } from "@/app/api/portal/ustad/sabaq-batch/route";
import { POST as submitGuardianGatepassRoute } from "@/app/api/portal/guardian/gatepass/route";
import { POST as submitUstadGatepassRoute } from "@/app/api/portal/ustad/gatepass/route";
import { POST as decideGatepassRoute } from "@/app/api/portal/gatepass/[id]/decision/route";
import { GET as getGatepassPdfRoute } from "@/app/api/portal/gatepass/[id]/pdf/route";

function scanObjectForSecrets(
  payload: unknown,
  forbiddenLiterals: string[]
): boolean {
  function walk(val: unknown): boolean {
    if (val === null || val === undefined) return false;
    if (typeof val === "string") {
      return forbiddenLiterals.some((s) => s.length > 0 && val.includes(s));
    }
    if (Array.isArray(val)) {
      return val.some((item) => walk(item));
    }
    if (typeof val === "object") {
      for (const [key, v] of Object.entries(val as Record<string, unknown>)) {
        if (
          key === "passwordHash" ||
          key === "codeHash" ||
          key === "birthRegOrNidEnc"
        ) {
          return true;
        }
        if (walk(v)) return true;
      }
    }
    return false;
  }
  return walk(payload);
}

interface LivePortalFixtures {
  passHash: string;
  phoneGuardA: string;
  phoneGuardB: string;
  ustad1: { id: string; name: string };
  ustad2: { id: string; name: string };
  mufti: { id: string; name: string };
  guardianA: { id: string; name: string };
  guardianB: { id: string; name: string };
  studentA: { id: string };
  studentB: { id: string };
  tokUstad1: string;
  tokUstad2: string;
  tokMufti: string;
  tokGuardA: string;
  tokGuardB: string;
}

describe("Phase 9 Exhaustive Security, Maker-Checker, IDOR & Portal Operations Matrix", () => {
  const suffix4 = String(Date.now() % 10000).padStart(4, "0");

  const testUserIds: string[] = [];
  const testStudentIds: string[] = [];
  const testGatepassIds: string[] = [];
  const testLogIds: string[] = [];
  const testPhones: string[] = [];

  let fixturesCache: LivePortalFixtures | null = null;
  let approvedGatepassId = "";
  let rejectedGatepassId = "";

  async function ensureLiveFixtures(): Promise<LivePortalFixtures> {
    if (fixturesCache) return fixturesCache;

    const hifzDept = await prisma.department.findFirst({
      where: { slug: "hifzul-quran" },
      select: { id: true },
    });
    expect(hifzDept).not.toBeNull();

    const phoneUstad1 = `+880179911${suffix4}`;
    const phoneUstad2 = `+880179922${suffix4}`;
    const phoneMufti = `+880179933${suffix4}`;
    const phoneGuardA = `+880189944${suffix4}`;
    const phoneGuardB = `+880199955${suffix4}`;
    testPhones.push(phoneUstad1, phoneUstad2, phoneMufti, phoneGuardA, phoneGuardB);

    const passHash = hashPassword("Phase9Test@2026!");

    const [ustad1, ustad2, mufti, guardianA, guardianB] = await Promise.all([
      prisma.user.create({
        data: {
          staffId: `TEST-UST1-${suffix4}`,
          name: `TEST-Ustad-One-${suffix4}`,
          phone: phoneUstad1,
          passwordHash: passHash,
          role: "HIFZ_USTAD",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          staffId: `TEST-UST2-${suffix4}`,
          name: `TEST-Nazim-Two-${suffix4}`,
          phone: phoneUstad2,
          passwordHash: passHash,
          role: "NAZIM_E_TALIMAT",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          staffId: `TEST-MFT-${suffix4}`,
          name: `TEST-Mufti-${suffix4}`,
          phone: phoneMufti,
          passwordHash: passHash,
          role: "MUFTI_SANI",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          name: `TEST-Guardian-A-${suffix4}`,
          phone: phoneGuardA,
          passwordHash: passHash,
          role: "GUARDIAN",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          name: `TEST-Guardian-B-${suffix4}`,
          phone: phoneGuardB,
          passwordHash: passHash,
          role: "GUARDIAN",
          is2faEnabled: true,
          isActive: true,
        },
      }),
    ]);
    testUserIds.push(ustad1.id, ustad2.id, mufti.id, guardianA.id, guardianB.id);

    const [studentA, studentB] = await Promise.all([
      prisma.student.create({
        data: {
          rollNumber: `TEST-9A-${suffix4}`,
          nameBn: "টেস্ট শিক্ষার্থী আলিফ",
          nameEn: "Test Student Alif",
          departmentId: hifzDept!.id,
          section: "হালকা-টেস্ট",
          residentialType: "ABASHIK_BOARDING",
          isLillahOrphan: false,
          monthlyKhoraki: 3000,
          guardianId: guardianA.id,
          isActive: true,
        },
      }),
      prisma.student.create({
        data: {
          rollNumber: `TEST-9B-${suffix4}`,
          nameBn: "টেস্ট শিক্ষার্থী বা",
          nameEn: "Test Student Baa",
          departmentId: hifzDept!.id,
          section: "হালকা-টেস্ট",
          residentialType: "ABASHIK_BOARDING",
          isLillahOrphan: false,
          monthlyKhoraki: 3000,
          guardianId: guardianB.id,
          isActive: true,
        },
      }),
    ]);
    testStudentIds.push(studentA.id, studentB.id);

    const [tokUstad1, tokUstad2, tokMufti, tokGuardA, tokGuardB] =
      await Promise.all([
        signSessionToken({
          userId: ustad1.id,
          role: "HIFZ_USTAD",
          portalPath: "/portal/ustad",
          nameBn: ustad1.name,
          maskedPhone: "+880 1799-XXXXXX",
        }),
        signSessionToken({
          userId: ustad2.id,
          role: "NAZIM_E_TALIMAT",
          portalPath: "/portal/admin",
          nameBn: ustad2.name,
          maskedPhone: "+880 1799-XXXXXX",
        }),
        signSessionToken({
          userId: mufti.id,
          role: "MUFTI_SANI",
          portalPath: "/portal/mufti",
          nameBn: mufti.name,
          maskedPhone: "+880 1799-XXXXXX",
        }),
        signSessionToken({
          userId: guardianA.id,
          role: "GUARDIAN",
          portalPath: "/portal/guardian",
          nameBn: guardianA.name,
          maskedPhone: "+880 1899-XXXXXX",
        }),
        signSessionToken({
          userId: guardianB.id,
          role: "GUARDIAN",
          portalPath: "/portal/guardian",
          nameBn: guardianB.name,
          maskedPhone: "+880 1999-XXXXXX",
        }),
      ]);

    fixturesCache = {
      passHash,
      phoneGuardA,
      phoneGuardB,
      ustad1: { id: ustad1.id, name: ustad1.name },
      ustad2: { id: ustad2.id, name: ustad2.name },
      mufti: { id: mufti.id, name: mufti.name },
      guardianA: { id: guardianA.id, name: guardianA.name },
      guardianB: { id: guardianB.id, name: guardianB.name },
      studentA: { id: studentA.id },
      studentB: { id: studentB.id },
      tokUstad1,
      tokUstad2,
      tokMufti,
      tokGuardA,
      tokGuardB,
    };
    return fixturesCache;
  }

  afterAll(async () => {
    try {
      await prisma.auditLog.deleteMany({
        where: {
          OR: [
            ...(testUserIds.length > 0
              ? [{ actorId: { in: testUserIds } }]
              : []),
            ...(testGatepassIds.length > 0 || testLogIds.length > 0
              ? [{ targetId: { in: [...testGatepassIds, ...testLogIds] } }]
              : []),
          ],
        },
      });

      if (testPhones.length > 0) {
        await prisma.smsLog.deleteMany({
          where: { phone: { in: testPhones } },
        });
      }

      if (testStudentIds.length > 0) {
        await prisma.hifzSabaqLog.deleteMany({
          where: { studentId: { in: testStudentIds } },
        });
        await prisma.gatepassRequest.deleteMany({
          where: { studentId: { in: testStudentIds } },
        });
        await prisma.student.deleteMany({
          where: { id: { in: testStudentIds } },
        });
      }

      if (testUserIds.length > 0) {
        await prisma.user.deleteMany({
          where: { id: { in: testUserIds } },
        });
      }
    } finally {
      await prisma.$disconnect();
    }
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 9A: Hifz Sabaq Batch & Gatepass Validation Boundaries
  // --------------------------------------------------------------------------
  it("Suite 9A: enforces Sabaq Para/Page/Batch bounds, Gatepass validation & XSS/SQLi/Bidi guards", () => {
    const sampleId = "cminstudent990001";

    const paraCases: Array<[unknown, boolean]> = [
      [0, false],
      [1, true],
      [15, true],
      [30, true],
      [31, false],
      [Number.NaN, false],
      [17.5, false],
    ];
    for (const [para, expected] of paraCases) {
      const r = validateSabaqBatchRow({
        studentId: sampleId,
        sabaqPara: para,
        sabaqPage: 10,
        satSabaqGrade: SAT_SABAQ_GRADES[0].labelBn,
        isPresent: true,
      });
      expect(r.valid).toBe(expected);
    }

    const pageCases: Array<[unknown, boolean]> = [
      [0, false],
      [1, true],
      [20, true],
      [21, false],
      [Number.NaN, false],
    ];
    for (const [page, expected] of pageCases) {
      const r = validateSabaqBatchRow({
        studentId: sampleId,
        sabaqPara: 12,
        sabaqPage: page,
        satSabaqGrade: "মুমতাজ (A+)",
        isPresent: true,
      });
      expect(r.valid).toBe(expected);
    }

    expect(
      validateSabaqBatchPayload({ entries: [], sendGuardianSms: true }).valid
    ).toBe(false);

    expect(
      validateSabaqBatchPayload({
        entries: [
          {
            studentId: sampleId,
            sabaqPara: 5,
            sabaqPage: 4,
            satSabaqGrade: "মুমতাজ (A+)",
            isPresent: true,
          },
        ],
      }).valid
    ).toBe(true);

    expect(
      validateSabaqBatchPayload({
        entries: [
          {
            studentId: sampleId,
            sabaqPara: 5,
            sabaqPage: 4,
            satSabaqGrade: "A+",
            isPresent: true,
          },
          {
            studentId: sampleId,
            sabaqPara: 6,
            sabaqPage: 2,
            satSabaqGrade: "A",
            isPresent: true,
          },
        ],
      }).valid
    ).toBe(false);

    const over100 = Array.from({ length: 101 }, (_, i) => ({
      studentId: `cminstud${String(i).padStart(6, "0")}`,
      sabaqPara: 1,
      sabaqPage: 1,
      satSabaqGrade: "A+",
      isPresent: true,
    }));
    expect(validateSabaqBatchPayload({ entries: over100 }).valid).toBe(false);

    expect(
      validateSabaqBatchRow({
        studentId: sampleId,
        sabaqPara: 1,
        sabaqPage: 1,
        satSabaqGrade: "FAKE_GRADE",
        isPresent: true,
      }).valid
    ).toBe(false);

    expect(
      validateSabaqBatchRow({
        studentId: sampleId,
        sabaqPara: 1,
        sabaqPage: 1,
        satSabaqGrade: "A+",
        isPresent: "yes",
      }).valid
    ).toBe(false);

    const leaveDaysCases: Array<[unknown, boolean]> = [
      [0, false],
      [1, true],
      [30, true],
      [31, false],
      [-2, false],
      [Number.NaN, false],
    ];
    for (const [days, expected] of leaveDaysCases) {
      const g = validateGatepassRequestPayload({
        studentId: sampleId,
        leaveDays: days,
        reason: "পারিবারিক জরুরি প্রয়োজনে ২ দিনের ছুটি প্রয়োজন",
        pickupPersonName: "জনাব রফিকুল ইসলাম",
      });
      expect(g.valid).toBe(expected);
    }

    expect(
      validateGatepassRequestPayload({
        studentId: sampleId,
        leaveDays: 2,
        reason: "hi",
        pickupPersonName: "Guardian",
      }).valid
    ).toBe(false);

    expect(
      validateGatepassRequestPayload({
        studentId: sampleId,
        leaveDays: 2,
        reason: "ক".repeat(301),
        pickupPersonName: "Guardian",
      }).valid
    ).toBe(false);

    expect(
      validateGatepassRequestPayload({
        studentId: sampleId,
        leaveDays: 2,
        reason: "<script>alert(1)</script> মেডিকেল ছুটি",
        pickupPersonName: "Guardian",
      }).valid
    ).toBe(false);

    expect(
      validateGatepassRequestPayload({
        studentId: sampleId,
        leaveDays: 2,
        reason: "জ্বর ' OR 1=1-- জন্য ছুটি",
        pickupPersonName: "Guardian",
      }).valid
    ).toBe(false);

    const bidiResult = validateGatepassRequestPayload({
      studentId: sampleId,
      leaveDays: 2,
      reason: "জরুরি \u202E চিকিৎসা ছুটি",
      pickupPersonName: "জনাব \u202E করিম",
    });
    expect(bidiResult.valid).toBe(true);
    expect(bidiResult.data?.reason).not.toContain("\u202E");
    expect(bidiResult.data?.pickupPersonName).not.toContain("\u202E");

    expect(validateGatepassDecisionPayload({ action: "APPROVE" }).valid).toBe(
      true
    );
    expect(validateGatepassDecisionPayload({ action: "REJECT" }).valid).toBe(
      true
    );
    expect(validateGatepassDecisionPayload({ action: "DELETE" }).valid).toBe(
      false
    );
  });

  // --------------------------------------------------------------------------
  // Suite 9B: Gatepass Maker-Checker State Machine (3 x 2 x 2 Cartesian Matrix)
  // --------------------------------------------------------------------------
  it("Suite 9B: enforces all 12 Gatepass Maker-Checker state transitions strictly", () => {
    const statuses: GatepassStatusValue[] = ["PENDING", "APPROVED", "REJECTED"];
    const actions: GatepassDecisionAction[] = ["APPROVE", "REJECT"];
    const pairs = [
      {
        sameActor: false,
        makerUserId: "user-maker-1",
        checkerUserId: "user-checker-2",
        makerName: "উস্তাদ ১",
        checkerName: "উস্তাদ ২",
      },
      {
        sameActor: true,
        makerUserId: "user-maker-1",
        checkerUserId: "user-maker-1",
        makerName: "উস্তাদ ১",
        checkerName: "উস্তাদ ১",
      },
    ];

    let totalTransitions = 0;

    for (const status of statuses) {
      for (const action of actions) {
        for (const pair of pairs) {
          totalTransitions++;
          const res = evaluateGatepassDecision({
            currentStatus: status,
            action,
            makerUserId: pair.makerUserId,
            checkerUserId: pair.checkerUserId,
            makerName: pair.makerName,
            checkerName: pair.checkerName,
          });

          if (status !== "PENDING") {
            expect(res.allowed).toBe(false);
            expect(res.code).toBe("ALREADY_FINALIZED");
            expect(res.httpStatus).toBe(409);
          } else if (pair.sameActor) {
            expect(res.allowed).toBe(false);
            expect(res.code).toBe("SELF_APPROVAL_FORBIDDEN");
            expect(res.httpStatus).toBe(403);
          } else {
            expect(res.allowed).toBe(true);
            expect(res.nextStatus).toBe(
              action === "APPROVE" ? "APPROVED" : "REJECTED"
            );
          }
        }
      }
    }

    expect(totalTransitions).toBe(12);

    const sameNameRes = evaluateGatepassDecision({
      currentStatus: "PENDING",
      action: "APPROVE",
      makerUserId: null,
      checkerUserId: "ustad-new-id",
      makerName: "মাওলানা আব্দুল করিম",
      checkerName: "মাওলানা আব্দুল করিম",
    });
    expect(sameNameRes.allowed).toBe(false);
    expect(sameNameRes.httpStatus).toBe(403);
  });

  // --------------------------------------------------------------------------
  // Suite 9C: Zero-PII Portal Serializer Audit
  // --------------------------------------------------------------------------
  it("Suite 9C: strips passwordHash, codeHash, birthRegOrNidEnc & raw phones from all portal DTOs", () => {
    const rawSecrets = [
      "scrypt$deadbeef$secretpasswordhash999",
      "sha256$salt$secretopthash888",
      "ENC:secret_breg_201599998888",
      "+8801799001122",
      "+8801899002233",
    ];

    const ustadPayload = serializeUstadWorkspaceData({
      departments: [
        {
          id: "dept-hifz",
          slug: "hifzul-quran",
          nameBn: "হিফজুল কুরআন বিভাগ",
          nameEn: "Hifzul Quran",
        },
      ],
      students: [
        {
          id: "st-1",
          rollNumber: "JM-999",
          nameBn: "টেস্ট ছাত্র",
          nameEn: "Test Student",
          section: "শাখা-ক",
          residentialType: "ABASHIK_BOARDING",
          isLillahOrphan: false,
          birthRegOrNidEnc: "ENC:secret_breg_201599998888",
          department: {
            id: "dept-hifz",
            slug: "hifzul-quran",
            nameBn: "হিফজুল কুরআন বিভাগ",
            nameEn: "Hifzul Quran",
          },
          guardian: {
            phone: "+8801799001122",
            passwordHash: "scrypt$deadbeef$secretpasswordhash999",
          },
          hifzLogs: [
            {
              sabaqPara: 17,
              sabaqPage: "পৃষ্ঠা ১২",
              satSabaqGrade: "মুমতাজ (A+)",
              amukhtaAmount: "১ পারা",
              attendance: "PRESENT",
              ustadRemark: "ভালো",
              logDate: new Date("2026-12-18T08:00:00Z"),
            },
          ],
        },
      ],
      pendingGatepasses: [
        {
          id: "gp-1",
          studentId: "st-1",
          requestedByName: "অভিভাবক",
          reason: "মেডিকেল চেকআপ",
          leaveDays: 2,
          makerUstadName: "উস্তাদ ক",
          status: "PENDING",
          createdAt: new Date("2026-12-18T09:00:00Z"),
          student: {
            nameBn: "টেস্ট ছাত্র",
            nameEn: "Test Student",
            rollNumber: "JM-999",
            birthRegOrNidEnc: "ENC:secret_breg_201599998888",
            department: { nameBn: "হিফজুল কুরআন বিভাগ" },
          },
          approvedBy: {
            name: "নাযেম",
            passwordHash: "scrypt$deadbeef$secretpasswordhash999",
            phone: "+8801899002233",
          },
        },
      ],
      recentGatepassDecisions: [],
      weeklySabaqLogsCount: 5,
      currentUserId: "ustad-1",
      currentUserName: "উস্তাদ খ",
      codeHash: "sha256$salt$secretopthash888",
    } as Parameters<typeof serializeUstadWorkspaceData>[0]);

    const guardianPayload = serializeGuardianWorkspaceData({
      guardianName: "জনাব টেস্ট অভিভাবক",
      guardianPhone: "+8801899002233",
      students: [
        {
          id: "st-1",
          rollNumber: "JM-999",
          nameBn: "টেস্ট ছাত্র",
          nameEn: "Test Student",
          section: "শাখা-ক",
          residentialType: "ABASHIK_BOARDING",
          isLillahOrphan: false,
          monthlyKhoraki: 3000,
          birthRegOrNidEnc: "ENC:secret_breg_201599998888",
          department: {
            id: "dept-hifz",
            slug: "hifzul-quran",
            nameBn: "হিফজুল কুরআন বিভাগ",
            nameEn: "Hifzul Quran",
          },
          hifzLogs: [
            {
              id: "log-1",
              logDate: new Date("2026-12-18T08:00:00Z"),
              sabaqPara: 17,
              sabaqPage: "পৃষ্ঠা ১২",
              satSabaqGrade: "মুমতাজ (A+)",
              amukhtaAmount: "১ পারা",
              attendance: "PRESENT",
              ustadRemark: "উত্তম",
              ustad: {
                passwordHash: "scrypt$deadbeef$secretpasswordhash999",
                phone: "+8801799001122",
              },
            },
          ],
          gatepassRequests: [],
          khorakiPayments: [],
        },
      ],
      smsLogs: [
        {
          id: "sms-1",
          phone: "+8801899002233",
          category: "HIFZ_DAILY_REPORT",
          message: "আজ সবক পারা ১৭ সম্পন্ন",
          status: "DELIVERED",
          createdAt: new Date("2026-12-18T10:00:00Z"),
          codeHash: "sha256$salt$secretopthash888",
        },
      ],
    });

    expect(scanObjectForSecrets(ustadPayload, rawSecrets)).toBe(false);
    expect(scanObjectForSecrets(guardianPayload, rawSecrets)).toBe(false);
    expect(ustadPayload.students[0].maskedGuardianPhone).toContain("X");
    expect(guardianPayload.maskedGuardianPhone).toContain("X");
    expect(guardianPayload.smsAlerts[0].maskedPhone).toContain("X");
  });

  // --------------------------------------------------------------------------
  // Suite 9D: Live Neon Ustad Batch Hifz Sabaq Entry, SMS & Audit Transaction
  // --------------------------------------------------------------------------
  it("Suite 9D: executes Neon Sabaq batch RBAC, SMS toggle, AuditLog & atomic rollback", async () => {
    const fx = await ensureLiveFixtures();

    const unauthBatch = await saveSabaqBatchRoute(
      new NextRequest("http://localhost:3000/api/portal/ustad/sabaq-batch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ entries: [] }),
      })
    );
    expect(unauthBatch.status).toBe(401);

    const guardianBatchAttempt = await saveSabaqBatchRoute(
      new NextRequest("http://localhost:3000/api/portal/ustad/sabaq-batch", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardA}`,
        },
        body: JSON.stringify({
          entries: [
            {
              studentId: fx.studentA.id,
              sabaqPara: 17,
              sabaqPage: 12,
              satSabaqGrade: "মুমতাজ (A+)",
              isPresent: true,
            },
          ],
        }),
      })
    );
    expect(guardianBatchAttempt.status).toBe(403);

    const muftiBatchAttempt = await saveSabaqBatchRoute(
      new NextRequest("http://localhost:3000/api/portal/ustad/sabaq-batch", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokMufti}`,
        },
        body: JSON.stringify({
          entries: [
            {
              studentId: fx.studentA.id,
              sabaqPara: 17,
              sabaqPage: 12,
              satSabaqGrade: "মুমতাজ (A+)",
              isPresent: true,
            },
          ],
        }),
      })
    );
    expect(muftiBatchAttempt.status).toBe(403);

    const validBatchRes = await saveSabaqBatchRoute(
      new NextRequest("http://localhost:3000/api/portal/ustad/sabaq-batch", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}`,
        },
        body: JSON.stringify({
          sendGuardianSms: true,
          entries: [
            {
              studentId: fx.studentA.id,
              sabaqPara: 17,
              sabaqPage: 12,
              satSabaqGrade: "মুমতাজ (A+)",
              amukhtaAmount: "১.৫ পারা",
              ustadRemark: "মাশাআল্লাহ উত্তম সবক",
              isPresent: true,
            },
            {
              studentId: fx.studentB.id,
              sabaqPara: 18,
              sabaqPage: 5,
              satSabaqGrade: "জায়্যিদ জিদ্দান (A)",
              amukhtaAmount: "১ পারা",
              isPresent: false,
            },
          ],
        }),
      })
    );
    expect(validBatchRes.status).toBe(201);
    const batchJson = (await validBatchRes.json()) as {
      ok: boolean;
      savedCount: number;
      smsCount: number;
      savedLogIds: string[];
    };
    expect(batchJson.ok).toBe(true);
    expect(batchJson.savedCount).toBe(2);
    expect(batchJson.smsCount).toBe(2);
    testLogIds.push(...batchJson.savedLogIds);

    const smsAfterTrue = await prisma.smsLog.count({
      where: {
        phone: { in: [fx.phoneGuardA, fx.phoneGuardB] },
        category: "HIFZ_DAILY_REPORT",
      },
    });
    expect(smsAfterTrue).toBe(2);

    const batchAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: fx.ustad1.id,
        action: "SABAQ_BATCH_SAVED",
        targetType: "HifzSabaqLog",
      },
      select: { id: true },
    });
    expect(batchAudit).not.toBeNull();

    // Save without guardian SMS -> 0 new SmsLog entries
    const noSmsBatchRes = await saveSabaqBatchRoute(
      new NextRequest("http://localhost:3000/api/portal/ustad/sabaq-batch", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}`,
        },
        body: JSON.stringify({
          sendGuardianSms: false,
          entries: [
            {
              studentId: fx.studentA.id,
              sabaqPara: 17,
              sabaqPage: 13,
              satSabaqGrade: "মুমতাজ (A+)",
              isPresent: true,
            },
          ],
        }),
      })
    );
    expect(noSmsBatchRes.status).toBe(201);
    const noSmsJson = (await noSmsBatchRes.json()) as {
      savedCount: number;
      smsCount: number;
      savedLogIds: string[];
    };
    expect(noSmsJson.savedCount).toBe(1);
    expect(noSmsJson.smsCount).toBe(0);
    testLogIds.push(...noSmsJson.savedLogIds);

    const smsAfterFalse = await prisma.smsLog.count({
      where: {
        phone: { in: [fx.phoneGuardA, fx.phoneGuardB] },
        category: "HIFZ_DAILY_REPORT",
      },
    });
    expect(smsAfterFalse).toBe(2);

    // Atomic rollback check when a row references non-existent student
    const countBeforeInvalid = await prisma.hifzSabaqLog.count({
      where: { studentId: fx.studentA.id },
    });

    const invalidParaBatch = await saveSabaqBatchRoute(
      new NextRequest("http://localhost:3000/api/portal/ustad/sabaq-batch", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}`,
        },
        body: JSON.stringify({
          entries: [
            {
              studentId: fx.studentA.id,
              sabaqPara: 35,
              sabaqPage: 2,
              satSabaqGrade: "মুমতাজ (A+)",
              isPresent: true,
            },
          ],
        }),
      })
    );
    expect(invalidParaBatch.status).toBe(400);

    const missingStudentBatch = await saveSabaqBatchRoute(
      new NextRequest("http://localhost:3000/api/portal/ustad/sabaq-batch", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}`,
        },
        body: JSON.stringify({
          entries: [
            {
              studentId: fx.studentA.id,
              sabaqPara: 17,
              sabaqPage: 14,
              satSabaqGrade: "মুমতাজ (A+)",
              isPresent: true,
            },
            {
              studentId: "cmnonexistentstudent99",
              sabaqPara: 5,
              sabaqPage: 2,
              satSabaqGrade: "মুমতাজ (A+)",
              isPresent: true,
            },
          ],
        }),
      })
    );
    expect(missingStudentBatch.status).toBe(404);

    const countAfterInvalid = await prisma.hifzSabaqLog.count({
      where: { studentId: fx.studentA.id },
    });
    expect(countAfterInvalid).toBe(countBeforeInvalid);
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 9E: Live Neon Guardian IDOR Block, Submit & Maker-Checker Decisions
  // --------------------------------------------------------------------------
  it("Suite 9E: blocks cross-guardian IDOR & self-approval, and executes Maker-Checker approvals", async () => {
    const fx = await ensureLiveFixtures();

    const unauthGp = await submitGuardianGatepassRoute(
      new NextRequest("http://localhost:3000/api/portal/guardian/gatepass", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          studentId: fx.studentA.id,
          leaveDays: 2,
          reason: "মেডিকেল চেকআপ",
          pickupPersonName: "অভিভাবক",
        }),
      })
    );
    expect(unauthGp.status).toBe(401);

    const ustadOnGuardianGp = await submitGuardianGatepassRoute(
      new NextRequest("http://localhost:3000/api/portal/guardian/gatepass", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}`,
        },
        body: JSON.stringify({
          studentId: fx.studentA.id,
          leaveDays: 2,
          reason: "মেডিকেল চেকআপ",
          pickupPersonName: "অভিভাবক",
        }),
      })
    );
    expect(ustadOnGuardianGp.status).toBe(403);

    // CRITICAL IDOR TEST: Guardian A tries submitting for Guardian B's Student B
    const idorAttempt = await submitGuardianGatepassRoute(
      new NextRequest("http://localhost:3000/api/portal/guardian/gatepass", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardA}`,
        },
        body: JSON.stringify({
          studentId: fx.studentB.id,
          leaveDays: 2,
          reason: "অন্য ছাত্রের গেটপাস অনুমোদনহীন চেষ্টা",
          pickupPersonName: "হ্যাকার অভিভাবক",
        }),
      })
    );
    expect(idorAttempt.status).toBe(403);
    expect(
      await prisma.gatepassRequest.count({ where: { studentId: fx.studentB.id } })
    ).toBe(0);

    // Valid Guardian A submission for Student A
    const validGpRes = await submitGuardianGatepassRoute(
      new NextRequest("http://localhost:3000/api/portal/guardian/gatepass", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardA}`,
        },
        body: JSON.stringify({
          studentId: fx.studentA.id,
          leaveDays: 2,
          reason: "Family medical appointment and eye checkup",
          pickupPersonName: "Rafiqul Islam (Father)",
        }),
      })
    );
    expect(validGpRes.status).toBe(201);
    const gpAJson = (await validGpRes.json()) as {
      ok: boolean;
      gatepass: { id: string; status: string };
    };
    expect(gpAJson.ok).toBe(true);
    expect(gpAJson.gatepass.status).toBe("PENDING");
    approvedGatepassId = gpAJson.gatepass.id;
    testGatepassIds.push(approvedGatepassId);

    // Staff Maker creates a second PENDING gatepass for Student A
    const ustadMadeGpRes = await submitUstadGatepassRoute(
      new NextRequest("http://localhost:3000/api/portal/ustad/gatepass", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}`,
        },
        body: JSON.stringify({
          studentId: fx.studentA.id,
          leaveDays: 1,
          reason: "Temporary hostel wellness visit",
          pickupPersonName: "Father Guardian",
        }),
      })
    );
    expect(ustadMadeGpRes.status).toBe(201);
    rejectedGatepassId = ((await ustadMadeGpRes.json()) as { id: string }).id;
    testGatepassIds.push(rejectedGatepassId);

    // Guardian attempting to approve own child's gatepass -> 403
    const guardianApproveAttempt = await decideGatepassRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/decision`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardA}`,
          },
          body: JSON.stringify({ action: "APPROVE" }),
        }
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(guardianApproveAttempt.status).toBe(403);

    // Mufti attempting decision -> 403
    const muftiApproveAttempt = await decideGatepassRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/decision`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${fx.tokMufti}`,
          },
          body: JSON.stringify({ action: "APPROVE" }),
        }
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(muftiApproveAttempt.status).toBe(403);

    // MAKER-CHECKER SELF-APPROVAL BLOCK: Ustad 1 approving their own recommendation -> 403
    const selfApproveAttempt = await decideGatepassRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${rejectedGatepassId}/decision`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}`,
          },
          body: JSON.stringify({ action: "APPROVE" }),
        }
      ),
      { params: Promise.resolve({ id: rejectedGatepassId }) }
    );
    expect(selfApproveAttempt.status).toBe(403);

    // Pending gatepass cannot download PDF before approval (400)
    const pendingPdfAttempt = await getGatepassPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/pdf`,
        {
          headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardA}` },
        }
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(pendingPdfAttempt.status).toBe(400);

    // Ustad 1 approves Guardian A's request -> 200 APPROVED
    const approveRes = await decideGatepassRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/decision`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}`,
          },
          body: JSON.stringify({ action: "APPROVE", remark: "অনুমোদিত" }),
        }
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(approveRes.status).toBe(200);
    expect(((await approveRes.json()) as { status: string }).status).toBe(
      "APPROVED"
    );

    // Re-deciding already finalized request -> 409 Conflict
    const redecideAttempt = await decideGatepassRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/decision`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad2}`,
          },
          body: JSON.stringify({ action: "REJECT" }),
        }
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(redecideAttempt.status).toBe(409);

    // Different checker (Nazim) rejects Ustad 1's recommendation -> 200 REJECTED
    const rejectRes = await decideGatepassRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${rejectedGatepassId}/decision`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad2}`,
          },
          body: JSON.stringify({
            action: "REJECT",
            remark: "পরীক্ষার দিন অনুপস্থিত থাকা যাবে না",
          }),
        }
      ),
      { params: Promise.resolve({ id: rejectedGatepassId }) }
    );
    expect(rejectRes.status).toBe(200);
    expect(((await rejectRes.json()) as { status: string }).status).toBe(
      "REJECTED"
    );

    const approveAudit = await prisma.auditLog.findFirst({
      where: {
        targetType: "GatepassRequest",
        targetId: approvedGatepassId,
        action: "GATEPASS_APPROVED",
      },
      select: { id: true, actorId: true },
    });
    expect(approveAudit).not.toBeNull();
    expect(approveAudit?.actorId).toBe(fx.ustad1.id);
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 9F: Verified Gatepass Slip PDF Binary & Cross-Guardian IDOR Check
  // --------------------------------------------------------------------------
  it("Suite 9F: enforces Gatepass PDF RBAC, Guardian IDOR block & serves valid %PDF- binary", async () => {
    const fx = await ensureLiveFixtures();

    // Ensure approvedGatepassId & rejectedGatepassId exist even if 9F runs standalone
    if (!approvedGatepassId) {
      const gp = await prisma.gatepassRequest.create({
        data: {
          studentId: fx.studentA.id,
          requestedByName: "Father",
          reason: "Verified medical checkup leave",
          leaveDays: 2,
          makerUstadName: "Guardian",
          status: "APPROVED",
          approvedById: fx.ustad1.id,
        },
        select: { id: true },
      });
      approvedGatepassId = gp.id;
      testGatepassIds.push(gp.id);
    }

    if (!rejectedGatepassId) {
      const gp = await prisma.gatepassRequest.create({
        data: {
          studentId: fx.studentA.id,
          requestedByName: "Father",
          reason: "Rejected exam-day leave",
          leaveDays: 1,
          makerUstadName: fx.ustad1.name,
          status: "REJECTED",
          approvedById: fx.ustad2.id,
        },
        select: { id: true },
      });
      rejectedGatepassId = gp.id;
      testGatepassIds.push(gp.id);
    }

    const unauthPdf = await getGatepassPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/pdf`
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(unauthPdf.status).toBe(401);

    // IDOR Attack: Guardian B attempting to download Guardian A's APPROVED slip -> 403
    const crossGuardianPdf = await getGatepassPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/pdf`,
        {
          headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardB}` },
        }
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(crossGuardianPdf.status).toBe(403);

    const muftiPdf = await getGatepassPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/pdf`,
        {
          headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokMufti}` },
        }
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(muftiPdf.status).toBe(403);

    // REJECTED slip blocked -> 400
    const rejectedPdf = await getGatepassPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${rejectedGatepassId}/pdf`,
        {
          headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardA}` },
        }
      ),
      { params: Promise.resolve({ id: rejectedGatepassId }) }
    );
    expect(rejectedPdf.status).toBe(400);

    // Authorized Guardian A downloads APPROVED slip -> 200 %PDF-
    const guardPdf = await getGatepassPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/pdf`,
        {
          headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardA}` },
        }
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(guardPdf.status).toBe(200);
    expect(guardPdf.headers.get("content-type")).toBe("application/pdf");
    const guardPdfBytes = Buffer.from(await guardPdf.arrayBuffer());
    expect(guardPdfBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");
    const pdfText = guardPdfBytes.toString("utf8");
    expect(pdfText).not.toContain(fx.passHash);
    expect(pdfText).not.toContain(fx.phoneGuardA);

    // Authorized Ustad downloads APPROVED slip -> 200 %PDF-
    const ustadPdf = await getGatepassPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/gatepass/${approvedGatepassId}/pdf`,
        {
          headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}` },
        }
      ),
      { params: Promise.resolve({ id: approvedGatepassId }) }
    );
    expect(ustadPdf.status).toBe(200);
    const ustadPdfBytes = Buffer.from(await ustadPdf.arrayBuffer());
    expect(ustadPdfBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");

    // Non-existent ID -> 404
    const missingPdf = await getGatepassPdfRoute(
      new NextRequest(
        "http://localhost:3000/api/portal/gatepass/cmnonexistentgp99/pdf",
        {
          headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokUstad1}` },
        }
      ),
      { params: Promise.resolve({ id: "cmnonexistentgp99" }) }
    );
    expect(missingPdf.status).toBe(404);
  }, 60_000);
});
