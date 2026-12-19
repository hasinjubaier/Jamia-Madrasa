import { NextRequest } from "next/server";
import { afterAll, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import { middleware } from "@/middleware";
import { hashPassword } from "@/lib/auth/password";
import { isRoleAuthorizedForPath } from "@/lib/auth/rbac-rules";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth/session-edge";
import {
  evaluateFatwaWorkflowTransition,
  type FatwaWorkflowAction,
} from "@/lib/portal/fatwa-workflow";
import {
  buildUnifiedLedgerRows,
  segregateShariahDonations,
} from "@/lib/portal/accounts-ledger";
import {
  buildSanitizedAuditCsv,
  maskIpAddress,
  RBAC_PERMISSION_MATRIX,
  sanitizeCsvCell,
  serializeAuditLogRow,
} from "@/lib/portal/security-audit";
import { validateKhorakiPayload } from "@/lib/validation/khoraki";
import {
  sanitizeArabicHawala,
  validateFatwaDraftPayload,
  validateFatwaReviewPayload,
} from "@/lib/validation/mufti-workbench";
import { POST as draftFatwaRoute } from "@/app/api/portal/mufti/fatwa/[id]/draft/route";
import { POST as reviewFatwaRoute } from "@/app/api/portal/mufti/fatwa/[id]/review/route";
import { POST as recordKhorakiRoute } from "@/app/api/portal/admin/khoraki/route";
import { GET as getKhorakiPdfRoute } from "@/app/api/portal/admin/khoraki/[id]/pdf/route";
import { GET as exportAuditRoute } from "@/app/api/portal/admin/audit/export/route";
import { GET as searchDarulIftaRoute } from "@/app/api/darul-ifta/search/route";
import { GET as getPublicFatwaPdfRoute } from "@/app/api/darul-ifta/[fatwaNumber]/pdf/route";

interface LivePhase10Fixtures {
  passHash: string;
  askerPhone: string;
  phoneGuardA: string;
  phoneGuardB: string;
  muftiSani: { id: string };
  chiefMufti: { id: string };
  accountant: { id: string };
  superAdmin: { id: string };
  ustad: { id: string };
  guardianA: { id: string };
  guardianB: { id: string };
  studentA: { id: string };
  fatwaMainId: string;
  fatwaMainNumber: string;
  fatwaSelfId: string;
  tokMuftiSani: string;
  tokChiefMufti: string;
  tokAccountant: string;
  tokSuperAdmin: string;
  tokUstad: string;
  tokGuardA: string;
  tokGuardB: string;
}

describe("Phase 10 Exhaustive Governance, Shariah Ledger & Immutable Security Matrix", () => {
  const suffix4 = String(Date.now() % 10000).padStart(4, "0");

  const testUserIds: string[] = [];
  const testStudentIds: string[] = [];
  const testFatwaIds: string[] = [];
  const testKhorakiIds: string[] = [];
  const testPhones: string[] = [];

  let fixturesCache: LivePhase10Fixtures | null = null;
  let recordedKhorakiId = "";

  async function ensureLiveFixtures(): Promise<LivePhase10Fixtures> {
    if (fixturesCache) return fixturesCache;

    const hifzDept = await prisma.department.findFirst({
      where: { slug: "hifzul-quran" },
      select: { id: true },
    });
    expect(hifzDept).not.toBeNull();

    const phoneSani = `+880178811${suffix4}`;
    const phoneChief = `+880178822${suffix4}`;
    const phoneAcct = `+880178833${suffix4}`;
    const phoneAdmin = `+880178844${suffix4}`;
    const phoneUstad = `+880178855${suffix4}`;
    const phoneGuardA = `+880188866${suffix4}`;
    const phoneGuardB = `+880198877${suffix4}`;
    const askerPhone = `+880168888${suffix4}`;
    testPhones.push(
      phoneSani,
      phoneChief,
      phoneAcct,
      phoneAdmin,
      phoneUstad,
      phoneGuardA,
      phoneGuardB,
      askerPhone
    );

    const passHash = hashPassword("Phase10Test@2026!");

    const [
      muftiSani,
      chiefMufti,
      accountant,
      superAdmin,
      ustad,
      guardianA,
      guardianB,
    ] = await Promise.all([
      prisma.user.create({
        data: {
          staffId: `TEST-MS-${suffix4}`,
          name: `TEST-MuftiSani-${suffix4}`,
          phone: phoneSani,
          passwordHash: passHash,
          role: "MUFTI_SANI",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          staffId: `TEST-CM-${suffix4}`,
          name: `TEST-ChiefMufti-${suffix4}`,
          phone: phoneChief,
          passwordHash: passHash,
          role: "CHIEF_MUFTI",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          staffId: `TEST-AC-${suffix4}`,
          name: `TEST-Accountant-${suffix4}`,
          phone: phoneAcct,
          passwordHash: passHash,
          role: "ACCOUNTANT",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          staffId: `TEST-AD-${suffix4}`,
          name: `TEST-Muhtamim-${suffix4}`,
          phone: phoneAdmin,
          passwordHash: passHash,
          role: "MUHTAMIM",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          staffId: `TEST-US-${suffix4}`,
          name: `TEST-Ustad-${suffix4}`,
          phone: phoneUstad,
          passwordHash: passHash,
          role: "HIFZ_USTAD",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          name: `TEST-GuardA-${suffix4}`,
          phone: phoneGuardA,
          passwordHash: passHash,
          role: "GUARDIAN",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          name: `TEST-GuardB-${suffix4}`,
          phone: phoneGuardB,
          passwordHash: passHash,
          role: "GUARDIAN",
          is2faEnabled: true,
          isActive: true,
        },
      }),
    ]);

    testUserIds.push(
      muftiSani.id,
      chiefMufti.id,
      accountant.id,
      superAdmin.id,
      ustad.id,
      guardianA.id,
      guardianB.id
    );

    const fatwaMainNumber = `TEST-FTW-${suffix4}-01`;
    const [studentA, fatwaMain, fatwaSelf] = await Promise.all([
      prisma.student.create({
        data: {
          rollNumber: `TEST-10S-${suffix4}`,
          nameBn: "টেস্ট খোরাকি ছাত্র",
          nameEn: "Test Khoraki Student",
          departmentId: hifzDept!.id,
          section: "শাখা-টেস্ট",
          residentialType: "ABASHIK_BOARDING",
          isLillahOrphan: false,
          monthlyKhoraki: 2800,
          guardianId: guardianA.id,
          isActive: true,
        },
      }),
      prisma.fatwa.create({
        data: {
          fatwaNumber: fatwaMainNumber,
          trackingCode: `TEST-IF-${suffix4}-1`,
          category: "মুয়ামালাত ও ব্যবসা",
          askerName: "টেস্ট প্রশ্নকারী",
          askerPhone,
          questionTitleBn: `টেস্ট মেকার-চেকার প্রশ্ন ${suffix4}`,
          questionBodyBn:
            "ডিজিটাল লেনদেনের ক্ষেত্রে মেকার-চেকার নীতিমালা সংক্রান্ত একটি পরীক্ষামূলক শরয়ী প্রশ্ন।",
          status: "INCOMING_QUESTION",
          hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
        },
      }),
      prisma.fatwa.create({
        data: {
          fatwaNumber: `TEST-SELF-${suffix4}`,
          trackingCode: `TEST-IF-${suffix4}-2`,
          category: "নামাজ ও ইবাদত",
          askerName: "টেস্ট সেল্ফ-সিল",
          askerPhone,
          questionTitleBn: "প্রধান মুফতির নিজস্ব খসড়া পরীক্ষা",
          questionBodyBn: "নিজস্ব খসড়ায় নিজেই সিল প্রতিরোধ পরীক্ষার জন্য মাসআলা।",
          answerBodyBn:
            "বিসমিল্লাহির রাহমানির রাহীম। এটি একটি পরীক্ষামূলক শরয়ী সমাধান খসড়া।",
          arabicHawalaRtl: "الْحُكْمُ يَتْبَعُ الدَّلِيلَ الشَّرْعِيَّ الصَّحِيحَ. (الهداية: ١/٥)",
          status: "DRAFTED_BY_MUFTI_SANI",
          makerId: chiefMufti.id,
          hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
        },
      }),
    ]);

    testStudentIds.push(studentA.id);
    testFatwaIds.push(fatwaMain.id, fatwaSelf.id);

    const [
      tokMuftiSani,
      tokChiefMufti,
      tokAccountant,
      tokSuperAdmin,
      tokUstad,
      tokGuardA,
      tokGuardB,
    ] = await Promise.all([
      signSessionToken({
        userId: muftiSani.id,
        role: "MUFTI_SANI",
        portalPath: "/portal/mufti",
        nameBn: muftiSani.name,
        maskedPhone: "+880 1788-XXXXXX",
      }),
      signSessionToken({
        userId: chiefMufti.id,
        role: "CHIEF_MUFTI",
        portalPath: "/portal/mufti",
        nameBn: chiefMufti.name,
        maskedPhone: "+880 1788-XXXXXX",
      }),
      signSessionToken({
        userId: accountant.id,
        role: "ACCOUNTANT",
        portalPath: "/portal/admin",
        nameBn: accountant.name,
        maskedPhone: "+880 1788-XXXXXX",
      }),
      signSessionToken({
        userId: superAdmin.id,
        role: "MUHTAMIM",
        portalPath: "/portal/admin",
        nameBn: superAdmin.name,
        maskedPhone: "+880 1788-XXXXXX",
      }),
      signSessionToken({
        userId: ustad.id,
        role: "HIFZ_USTAD",
        portalPath: "/portal/ustad",
        nameBn: ustad.name,
        maskedPhone: "+880 1788-XXXXXX",
      }),
      signSessionToken({
        userId: guardianA.id,
        role: "GUARDIAN",
        portalPath: "/portal/guardian",
        nameBn: guardianA.name,
        maskedPhone: "+880 1888-XXXXXX",
      }),
      signSessionToken({
        userId: guardianB.id,
        role: "GUARDIAN",
        portalPath: "/portal/guardian",
        nameBn: guardianB.name,
        maskedPhone: "+880 1988-XXXXXX",
      }),
    ]);

    fixturesCache = {
      passHash,
      askerPhone,
      phoneGuardA,
      phoneGuardB,
      muftiSani: { id: muftiSani.id },
      chiefMufti: { id: chiefMufti.id },
      accountant: { id: accountant.id },
      superAdmin: { id: superAdmin.id },
      ustad: { id: ustad.id },
      guardianA: { id: guardianA.id },
      guardianB: { id: guardianB.id },
      studentA: { id: studentA.id },
      fatwaMainId: fatwaMain.id,
      fatwaMainNumber,
      fatwaSelfId: fatwaSelf.id,
      tokMuftiSani,
      tokChiefMufti,
      tokAccountant,
      tokSuperAdmin,
      tokUstad,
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
            ...(testFatwaIds.length > 0 || testKhorakiIds.length > 0
              ? [{ targetId: { in: [...testFatwaIds, ...testKhorakiIds] } }]
              : []),
          ],
        },
      });

      if (testPhones.length > 0) {
        await prisma.smsLog.deleteMany({
          where: { phone: { in: testPhones } },
        });
      }

      if (testKhorakiIds.length > 0 || testStudentIds.length > 0) {
        await prisma.khorakiPayment.deleteMany({
          where: {
            OR: [
              ...(testKhorakiIds.length > 0
                ? [{ id: { in: testKhorakiIds } }]
                : []),
              ...(testStudentIds.length > 0
                ? [{ studentId: { in: testStudentIds } }]
                : []),
            ],
          },
        });
      }

      if (testFatwaIds.length > 0) {
        await prisma.fatwa.deleteMany({
          where: { id: { in: testFatwaIds } },
        });
      }

      if (testStudentIds.length > 0) {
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
  // Suite 10A: Fatwa Maker-Checker State Machine & Arabic RTL Validation Matrix
  // --------------------------------------------------------------------------
  it("Suite 10A: evaluates full 4x3x4x2 Fatwa Maker-Checker Cartesian matrix & RTL sanitization", () => {
    const statuses = [
      "INCOMING_QUESTION",
      "DRAFTED_BY_MUFTI_SANI",
      "REVISION_REQUESTED",
      "PUBLISHED_WITH_SEAL",
    ] as const;
    const actions: FatwaWorkflowAction[] = [
      "SUBMIT_DRAFT",
      "REQUEST_REVISION",
      "PUBLISH_WITH_SEAL",
    ];
    const roles = ["MUFTI_SANI", "CHIEF_MUFTI", "HIFZ_USTAD", "GUARDIAN"] as const;
    const selfMatchCases = [false, true];

    let evaluated = 0;

    for (const status of statuses) {
      for (const action of actions) {
        for (const role of roles) {
          for (const sameActor of selfMatchCases) {
            evaluated++;
            const makerId = sameActor ? "user-actor-1" : "user-maker-0";
            const actorUserId = "user-actor-1";

            const res = evaluateFatwaWorkflowTransition({
              currentStatus: status,
              action,
              actorRole: role,
              actorUserId,
              makerId,
              hasAnswerBody: true,
              hasArabicHawala: true,
              hasRevisionNote: true,
            });

            if (status === "PUBLISHED_WITH_SEAL") {
              expect(res.allowed).toBe(false);
              expect(res.httpStatus).toBe(409);
              continue;
            }

            if (action === "SUBMIT_DRAFT") {
              if (role !== "MUFTI_SANI") {
                expect(res.allowed).toBe(false);
                expect(res.httpStatus).toBe(403);
              } else if (
                status === "INCOMING_QUESTION" ||
                status === "REVISION_REQUESTED"
              ) {
                expect(res.allowed).toBe(true);
                expect(res.nextStatus).toBe("DRAFTED_BY_MUFTI_SANI");
              } else {
                expect(res.allowed).toBe(false);
                expect(res.httpStatus).toBe(409);
              }
              continue;
            }

            // Review actions (REQUEST_REVISION / PUBLISH_WITH_SEAL)
            if (role !== "CHIEF_MUFTI") {
              expect(res.allowed).toBe(false);
              expect(res.httpStatus).toBe(403);
            } else if (sameActor) {
              expect(res.allowed).toBe(false);
              expect(res.httpStatus).toBe(403);
              expect(res.code).toBe("SELF_SEAL_FORBIDDEN");
            } else if (status !== "DRAFTED_BY_MUFTI_SANI") {
              expect(res.allowed).toBe(false);
              expect(res.httpStatus).toBe(409);
            } else {
              expect(res.allowed).toBe(true);
              expect(res.nextStatus).toBe(
                action === "PUBLISH_WITH_SEAL"
                  ? "PUBLISHED_WITH_SEAL"
                  : "REVISION_REQUESTED"
              );
            }
          }
        }
      }
    }

    expect(evaluated).toBe(96);

    // Arabic RTL Tashkeel preservation & Bidi spoof stripping
    const arabicWithTashkeelAndBidi =
      "\u202Eالسَّلَمُ جَائِزٌ عِنْدَ الشُّرُوطِ\u202D (الهداية: ٣/٦٥)";
    const cleanArabic = sanitizeArabicHawala(arabicWithTashkeelAndBidi);
    expect(cleanArabic).toContain("السَّلَمُ");
    expect(cleanArabic).not.toContain("\u202E");
    expect(cleanArabic).not.toContain("\u202D");

    expect(
      validateFatwaDraftPayload({
        answerBodyBn: "short",
        arabicHawalaRtl: cleanArabic,
      }).valid
    ).toBe(false);
    expect(
      validateFatwaDraftPayload({
        answerBodyBn: "<script>alert(1)</script> অবৈধ উত্তর টেক্সট",
        arabicHawalaRtl: cleanArabic,
      }).valid
    ).toBe(false);
    expect(
      validateFatwaDraftPayload({
        answerBodyBn: "বিসমিল্লাহির রাহমানির রাহীম। শর্তসাপেক্ষে বাইয়ে সালাম বৈধ।",
        arabicHawalaRtl: cleanArabic,
      }).valid
    ).toBe(true);

    // Mandatory revision note guard
    expect(
      validateFatwaReviewPayload({
        action: "REQUEST_REVISION",
        revisionNote: "ok",
      }).valid
    ).toBe(false);
    expect(
      validateFatwaReviewPayload({
        action: "REQUEST_REVISION",
        revisionNote: "রদ্দুল মুহতার থেকে দ্বিতীয় কিতাবের উদ্ধৃতি যুক্ত করুন।",
      }).valid
    ).toBe(true);
  });

  // --------------------------------------------------------------------------
  // Suite 10B: Shariah Fund Segregation & Khoraki Validation Matrix
  // --------------------------------------------------------------------------
  it("Suite 10B: maintains strict Shariah segregation across 4x4 Fund x Status matrix & Khoraki bounds", () => {
    const funds = [
      "LILLAH_BOARDING",
      "ZAKAT_FITRAH_TAMLIK",
      "MOSQUE_CONSTRUCTION",
      "GENERAL_SADAQAH",
    ] as const;
    const statuses = [
      "INITIATED",
      "AUTO_VERIFIED",
      "FAILED",
      "REFUNDED",
    ] as const;

    const mixedDonations = funds.flatMap((fundType, fIdx) =>
      statuses.map((status, sIdx) => ({
        id: `d-${fIdx}-${sIdx}`,
        receiptNo: `JM-DON-TEST-${fIdx}-${sIdx}`,
        fundType,
        amountBdt: (fIdx + 1) * 1000 + (sIdx + 1) * 100,
        donorName: "দাতা",
        donorPhone: "+8801711223344",
        channel: "BKASH",
        gatewayTrxId: `TRX-${fIdx}-${sIdx}`,
        status,
        createdAt: new Date("2026-12-18T10:00:00Z"),
      }))
    );

    const khorakiSample = [
      {
        id: "k-1",
        receiptNo: "JM-KHK-TEST-1",
        studentId: "st-1",
        billingMonth: "ডিসেম্বর ২০২৬",
        amountBdt: 3000,
        channel: "NAGAD",
        gatewayTrxId: "K-TRX-1",
        status: "AUTO_VERIFIED",
        createdAt: new Date("2026-12-18T11:00:00Z"),
      },
      {
        id: "k-2",
        receiptNo: "JM-KHK-TEST-2",
        studentId: "st-2",
        billingMonth: "ডিসেম্বর ২০২৬",
        amountBdt: 2500,
        channel: "CASH_OFFICE",
        gatewayTrxId: null,
        status: "INITIATED",
        createdAt: new Date("2026-12-18T11:05:00Z"),
      },
    ];

    const totals = segregateShariahDonations(mixedDonations, khorakiSample, 4);

    // AUTO_VERIFIED is sIdx = 1 -> amount = (fIdx + 1) * 1000 + 200
    expect(totals.lillahBoardingBdt).toBe(1200);
    expect(totals.zakatTamlikBdt).toBe(2200);
    expect(totals.mosqueConstructionBdt).toBe(3200);
    expect(totals.generalSadaqahBdt).toBe(4200);
    expect(totals.totalVerifiedDonationsBdt).toBe(10800);
    expect(totals.unverifiedExcludedCount).toBe(12);
    expect(totals.khorakiCollectedBdt).toBe(3000);
    expect(totals.paidStudentCount).toBe(1);
    expect(totals.khorakiCollectionRatePct).toBe(25);

    const ledger = buildUnifiedLedgerRows(mixedDonations, khorakiSample);
    expect(ledger.length).toBe(18);

    // Khoraki payload boundaries
    const amtCases: Array<[unknown, boolean]> = [
      [0, false],
      [99, false],
      [-500, false],
      [Number.NaN, false],
      [50001, false],
      [2500.5, false],
      [100, true],
      [2500, true],
      [50000, true],
    ];
    for (const [amount, expected] of amtCases) {
      const r = validateKhorakiPayload({
        studentId: "cminstudent0001",
        billingMonth: "ডিসেম্বর ২০২৬",
        amountBdt: amount,
        paymentChannel: "CASH_OFFICE",
      });
      expect(r.valid).toBe(expected);
    }

    expect(
      validateKhorakiPayload({
        studentId: "cminstudent0001",
        billingMonth: "ডিসেম্বর ২০২৬",
        amountBdt: 2500,
        paymentChannel: "CRYPTO_COIN",
      }).valid
    ).toBe(false);

    expect(
      validateKhorakiPayload({
        studentId: "cminstudent0001",
        billingMonth: "ডিসেম্বর <script>alert(1)</script>",
        amountBdt: 2500,
        paymentChannel: "BKASH",
      }).valid
    ).toBe(false);
  });

  // --------------------------------------------------------------------------
  // Suite 10C: CSV Formula Injection, IP Masking & Sub-Route RBAC Consistency
  // --------------------------------------------------------------------------
  it("Suite 10C: neutralizes CSV formula injection, masks IPs & matches sub-route RBAC matrix", async () => {
    const attacks = [
      "=CMD|' /C calc'!A0",
      "+2+3",
      "-2+3",
      "@SUM(1+1)",
      "\t=1+1",
      "\r=cmd",
      'hello, "world"\nline2',
    ];
    for (const raw of attacks) {
      const escaped = sanitizeCsvCell(raw);
      expect(escaped.startsWith("=")).toBe(false);
      expect(escaped.startsWith("+")).toBe(false);
      expect(escaped.startsWith("-")).toBe(false);
      expect(escaped.startsWith("@")).toBe(false);
      if (raw !== 'hello, "world"\nline2') {
        expect(escaped.startsWith("'") || escaped.startsWith("\"'")).toBe(true);
      } else {
        expect(escaped).toBe('"hello, ""world""\nline2"');
      }
    }

    const csv = buildSanitizedAuditCsv([
      serializeAuditLogRow({
        id: "aud-1",
        actorRole: "MUHTAMIM",
        action: "LOGIN_SUCCESS",
        targetType: "User",
        targetId: "=CMD|' /C calc'!A0",
        ipAddress: "103.218.45.42",
        createdAt: new Date("2026-12-19T06:00:00Z"),
        actor: { name: "+AdminEvil" },
      }),
    ]);
    expect(csv).toContain("'+AdminEvil");
    expect(csv).toContain("'=CMD");
    expect(csv).toContain("103.218.XX.42");

    expect(maskIpAddress("103.218.45.42")).toBe("103.218.XX.42");
    expect(maskIpAddress("127.0.0.1")).toBe("127.0.XX.1");
    expect(maskIpAddress("2001:db8:85a3:0:0:8a2e:370:7334")).toContain(":XXXX::");
    expect(maskIpAddress(null)).toBe("local");

    // RBAC Matrix matches live rbac-rules
    const acctRow = RBAC_PERMISSION_MATRIX.find((r) => r.role === "ACCOUNTANT");
    expect(acctRow?.khorakiLillah.tone).toBe("approved");
    expect(acctRow?.auditLogs.tone).toBe("restricted");
    expect(isRoleAuthorizedForPath("ACCOUNTANT", "/portal/admin/accounts")).toBe(true);
    expect(isRoleAuthorizedForPath("ACCOUNTANT", "/portal/admin/security")).toBe(false);
    expect(isRoleAuthorizedForPath("CHIEF_MUFTI", "/portal/admin/security")).toBe(true);
    expect(isRoleAuthorizedForPath("CHIEF_MUFTI", "/portal/admin/accounts")).toBe(false);

    // Live middleware verification for granular sub-routes
    const acctTok = await signSessionToken({
      userId: "acc-1",
      role: "ACCOUNTANT",
      portalPath: "/portal/admin",
      nameBn: "হিসাবরক্ষক",
      maskedPhone: "+880 1712-XXXXXX",
    });
    const acctOnSecurityRes = await middleware(
      new NextRequest("http://localhost:3000/portal/admin/security", {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${acctTok}` },
      })
    );
    expect(acctOnSecurityRes.status).toBe(307);
    expect(acctOnSecurityRes.headers.get("location")).toBe(
      "http://localhost:3000/portal/admin"
    );
  });

  // --------------------------------------------------------------------------
  // Suite 10D: Live Neon Darul Ifta Maker-Checker Lifecycle & Cache/PDF Check
  // --------------------------------------------------------------------------
  it("Suite 10D: enforces full Neon Fatwa Maker-Checker lifecycle, non-leakage before seal & public PDF after seal", async () => {
    const fx = await ensureLiveFixtures();

    // Unauthenticated & unauthorized attempts
    const unauthDraft = await draftFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/draft`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          answerBodyBn: "বিসমিল্লাহির রাহমানির রাহীম। পরীক্ষামূলক উত্তর।",
          arabicHawalaRtl: "السَّلَمُ جَائِزٌ بِالشُّرُوطِ. (الهداية: ٣/٦٥)",
        }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(unauthDraft.status).toBe(401);

    const guardDraft = await draftFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/draft`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardA}`,
        },
        body: JSON.stringify({
          answerBodyBn: "বিসমিল্লাহির রাহমানির রাহীম। পরীক্ষামূলক উত্তর।",
          arabicHawalaRtl: "السَّلَمُ جَائِزٌ بِالشُّرُوطِ. (الهداية: ٣/٦٥)",
        }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(guardDraft.status).toBe(403);

    // Chief Mufti cannot publish before draft exists (409)
    const prematurePublish = await reviewFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/review`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokChiefMufti}`,
        },
        body: JSON.stringify({
          action: "PUBLISH_WITH_SEAL",
          answerBodyBn: "বিসমিল্লাহির রাহমানির রাহীম। সরাসরি প্রকাশ প্রচেষ্টা।",
          arabicHawalaRtl: "السَّلَمُ جَائِزٌ بِالشُّرُوطِ. (الهداية: ٣/٦٥)",
        }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(prematurePublish.status).toBe(409);

    // Step 1: Mufti Sani submits draft -> 200 DRAFTED_BY_MUFTI_SANI
    const draftRes = await draftFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/draft`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokMuftiSani}`,
        },
        body: JSON.stringify({
          answerBodyBn:
            "বিসমিল্লাহির রাহমানির রাহীম। ডিজিটাল পেমেন্ট ও শরয়ী শর্তাবলি পূরণ সাপেক্ষে লেনদেন বৈধ।",
          arabicHawalaRtl:
            "السَّلَمُ جَائِزٌ إِذَا كَانَ مَعْلُومَ الْجِنْسِ وَالْقَدْرِ. (الهداية: ٣/٦٥)",
        }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(draftRes.status).toBe(200);

    // Mufti Sani MUST NOT be able to publish/seal (403)
    const saniSealAttempt = await reviewFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/review`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokMuftiSani}`,
        },
        body: JSON.stringify({ action: "PUBLISH_WITH_SEAL" }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(saniSealAttempt.status).toBe(403);

    // Public search & public PDF MUST hide DRAFTED_BY_MUFTI_SANI (404 PDF / absent search)
    const publicPdfBeforeSeal = await getPublicFatwaPdfRoute(
      new NextRequest(`http://localhost:3000/api/darul-ifta/${fx.fatwaMainNumber}/pdf`),
      { params: Promise.resolve({ fatwaNumber: fx.fatwaMainNumber }) }
    );
    expect(publicPdfBeforeSeal.status).toBe(404);

    const searchBeforeSeal = await searchDarulIftaRoute(
      new NextRequest(`http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent(fx.fatwaMainNumber)}`)
    );
    const searchJsonBefore = (await searchBeforeSeal.json()) as {
      items: Array<{ fatwaNumber: string }>;
    };
    expect(
      searchJsonBefore.items.some((i) => i.fatwaNumber === fx.fatwaMainNumber)
    ).toBe(false);

    // Step 2: Chief Mufti requests revision without note -> 400; with note -> 200 REVISION_REQUESTED
    const badRev = await reviewFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/review`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokChiefMufti}`,
        },
        body: JSON.stringify({ action: "REQUEST_REVISION", revisionNote: "no" }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(badRev.status).toBe(400);

    const revRes = await reviewFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/review`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokChiefMufti}`,
        },
        body: JSON.stringify({
          action: "REQUEST_REVISION",
          revisionNote: "রদ্দুল মুহতার থেকে দ্বিতীয় কিতাবের উদ্ধৃতি সংযুক্ত করুন।",
        }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(revRes.status).toBe(200);
    expect(((await revRes.json()) as { status: string }).status).toBe(
      "REVISION_REQUESTED"
    );

    // Step 3: Mufti Sani re-submits improved draft
    const redraftRes = await draftFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/draft`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokMuftiSani}`,
        },
        body: JSON.stringify({
          answerBodyBn:
            "বিসমিল্লাহির রাহমানির রাহীম। শরীয়তের নির্ধারিত শর্ত ও উভয় পক্ষের সম্মতিতে উক্ত চুক্তি বৈধ।",
          arabicHawalaRtl:
            "السَّلَمُ جَائِزٌ بِالشُّرُوطِ الْمُعْتَبَرَةِ. (الهداية: ٣/٦٥؛ رد المحتار: ٥/٢٠٩)",
        }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(redraftRes.status).toBe(200);

    // Step 4: Chief Mufti applies Digital Seal -> 200 PUBLISHED_WITH_SEAL
    const sealRes = await reviewFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/review`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokChiefMufti}`,
        },
        body: JSON.stringify({ action: "PUBLISH_WITH_SEAL" }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(sealRes.status).toBe(200);
    const sealJson = (await sealRes.json()) as {
      status: string;
      publishedAtIso: string | null;
    };
    expect(sealJson.status).toBe("PUBLISHED_WITH_SEAL");
    expect(sealJson.publishedAtIso).toBeTruthy();

    // Verify SmsLog & AuditLog persisted, and public PDF works immediately!
    const [smsCount, publicPdfAfterSeal, searchAfterSeal] = await Promise.all([
      prisma.smsLog.count({
        where: { phone: fx.askerPhone, category: "FATWA_PUBLISHED" },
      }),
      getPublicFatwaPdfRoute(
        new NextRequest(`http://localhost:3000/api/darul-ifta/${fx.fatwaMainNumber}/pdf`),
        { params: Promise.resolve({ fatwaNumber: fx.fatwaMainNumber }) }
      ),
      searchDarulIftaRoute(
        new NextRequest(`http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent(fx.fatwaMainNumber)}`)
      ),
    ]);

    expect(smsCount).toBe(1);
    expect(publicPdfAfterSeal.status).toBe(200);
    const pdfBytes = Buffer.from(await publicPdfAfterSeal.arrayBuffer());
    expect(pdfBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");

    const searchJsonAfter = (await searchAfterSeal.json()) as {
      items: Array<{ fatwaNumber: string }>;
    };
    expect(
      searchJsonAfter.items.some((i) => i.fatwaNumber === fx.fatwaMainNumber)
    ).toBe(true);

    // Step 5: Re-drafting or re-sealing published fatwa blocked (409)
    const redraftAfterPublish = await draftFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaMainId}/draft`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokMuftiSani}`,
        },
        body: JSON.stringify({
          answerBodyBn: "বিসমিল্লাহির রাহমানির রাহীম। পুনরায় সম্পাদনা প্রচেষ্টা।",
          arabicHawalaRtl: "الْحُكْمُ ثَابِتٌ. (الهداية: ١/٥)",
        }),
      }),
      { params: Promise.resolve({ id: fx.fatwaMainId }) }
    );
    expect(redraftAfterPublish.status).toBe(409);

    // Step 6: Self-seal test (makerId === chiefMufti.id) -> strictly 403 Forbidden
    const selfSealAttempt = await reviewFatwaRoute(
      new NextRequest(`http://localhost:3000/api/portal/mufti/fatwa/${fx.fatwaSelfId}/review`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokChiefMufti}`,
        },
        body: JSON.stringify({ action: "PUBLISH_WITH_SEAL" }),
      }),
      { params: Promise.resolve({ id: fx.fatwaSelfId }) }
    );
    expect(selfSealAttempt.status).toBe(403);
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 10E: Live Neon Shariah Accounts, Khoraki Recording & Receipt PDF IDOR
  // --------------------------------------------------------------------------
  it("Suite 10E: enforces Khoraki RBAC, prevents duplicate billing & blocks Guardian IDOR on PDF", async () => {
    const fx = await ensureLiveFixtures();

    const unauthKhoraki = await recordKhorakiRoute(
      new NextRequest("http://localhost:3000/api/portal/admin/khoraki", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          studentId: fx.studentA.id,
          billingMonth: "জানুয়ারি ২০২৭",
          amountBdt: 2800,
          paymentChannel: "CASH_OFFICE",
        }),
      })
    );
    expect(unauthKhoraki.status).toBe(401);

    for (const badToken of [fx.tokGuardA, fx.tokMuftiSani, fx.tokUstad]) {
      const denied = await recordKhorakiRoute(
        new NextRequest("http://localhost:3000/api/portal/admin/khoraki", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${badToken}`,
          },
          body: JSON.stringify({
            studentId: fx.studentA.id,
            billingMonth: "জানুয়ারি ২০২৭",
            amountBdt: 2800,
            paymentChannel: "CASH_OFFICE",
          }),
        })
      );
      expect(denied.status).toBe(403);
    }

    // Valid recording by ACCOUNTANT
    const billingMonth = `TEST-রজব-১৪৪৮-${suffix4}`;
    const validRes = await recordKhorakiRoute(
      new NextRequest("http://localhost:3000/api/portal/admin/khoraki", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokAccountant}`,
        },
        body: JSON.stringify({
          studentId: fx.studentA.id,
          billingMonth,
          amountBdt: 2800,
          paymentChannel: "BKASH",
          referenceNote: "অফিস কাউন্টারে জমা",
        }),
      })
    );
    expect(validRes.status).toBe(201);
    const kJson = (await validRes.json()) as {
      ok: boolean;
      id: string;
      receiptNo: string;
    };
    expect(kJson.ok).toBe(true);
    expect(kJson.receiptNo).toMatch(/^JM-KHK-1448-/);
    recordedKhorakiId = kJson.id;
    testKhorakiIds.push(recordedKhorakiId);

    // Duplicate same student + same billing month -> 409 Conflict
    const dupRes = await recordKhorakiRoute(
      new NextRequest("http://localhost:3000/api/portal/admin/khoraki", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${fx.tokAccountant}`,
        },
        body: JSON.stringify({
          studentId: fx.studentA.id,
          billingMonth,
          amountBdt: 2800,
          paymentChannel: "CASH_OFFICE",
        }),
      })
    );
    expect(dupRes.status).toBe(409);

    // Receipt PDF checks: Guardian B IDOR -> 403; Accountant & Guardian A -> 200 %PDF-
    const idorPdf = await getKhorakiPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/admin/khoraki/${recordedKhorakiId}/pdf`,
        { headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardB}` } }
      ),
      { params: Promise.resolve({ id: recordedKhorakiId }) }
    );
    expect(idorPdf.status).toBe(403);

    const acctPdf = await getKhorakiPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/admin/khoraki/${recordedKhorakiId}/pdf`,
        { headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokAccountant}` } }
      ),
      { params: Promise.resolve({ id: recordedKhorakiId }) }
    );
    expect(acctPdf.status).toBe(200);
    expect(acctPdf.headers.get("content-type")).toBe("application/pdf");
    const acctBytes = Buffer.from(await acctPdf.arrayBuffer());
    expect(acctBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");

    const parentPdf = await getKhorakiPdfRoute(
      new NextRequest(
        `http://localhost:3000/api/portal/admin/khoraki/${recordedKhorakiId}/pdf`,
        { headers: { cookie: `${SESSION_COOKIE_NAME}=${fx.tokGuardA}` } }
      ),
      { params: Promise.resolve({ id: recordedKhorakiId }) }
    );
    expect(parentPdf.status).toBe(200);
    const parentBytes = Buffer.from(await parentPdf.arrayBuffer());
    expect(parentBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 10F: Live Neon Immutable Audit Export (CSV & PDF) & Zero-Secret Leak
  // --------------------------------------------------------------------------
  it("Suite 10F: enforces Audit Export RBAC (blocks Accountant/Sani/Ustad/Guardian), exports CSV/PDF & leaks zero secrets", async () => {
    const fx = await ensureLiveFixtures();

    const unauthExport = await exportAuditRoute(
      new NextRequest("http://localhost:3000/api/portal/admin/audit/export?format=csv")
    );
    expect(unauthExport.status).toBe(401);

    // Strictly blocked for GUARDIAN, HIFZ_USTAD, MUFTI_SANI, AND ACCOUNTANT
    for (const badToken of [
      fx.tokGuardA,
      fx.tokUstad,
      fx.tokMuftiSani,
      fx.tokAccountant,
    ]) {
      const denied = await exportAuditRoute(
        new NextRequest(
          "http://localhost:3000/api/portal/admin/audit/export?format=csv",
          { headers: { cookie: `${SESSION_COOKIE_NAME}=${badToken}` } }
        )
      );
      expect(denied.status).toBe(403);
    }

    // MUHTAMIM (Super Admin) exports CSV -> 200
    const csvRes = await exportAuditRoute(
      new NextRequest(
        "http://localhost:3000/api/portal/admin/audit/export?format=csv",
        {
          headers: {
            cookie: `${SESSION_COOKIE_NAME}=${fx.tokSuperAdmin}`,
            "x-forwarded-for": "103.218.77.91",
          },
        }
      )
    );
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("content-type")).toContain("text/csv");
    const csvBody = await csvRes.text();
    expect(csvBody).toContain("Audit ID,Timestamp (UTC),Staff / Actor");
    expect(csvBody).not.toContain(fx.passHash);
    expect(csvBody).not.toContain(fx.askerPhone);
    expect(csvBody).not.toContain(process.env.AUTH_SECRET ?? "dev-only-check");

    // MUHTAMIM exports PDF -> 200 %PDF-
    const pdfRes = await exportAuditRoute(
      new NextRequest(
        "http://localhost:3000/api/portal/admin/audit/export?format=pdf",
        {
          headers: {
            cookie: `${SESSION_COOKIE_NAME}=${fx.tokSuperAdmin}`,
            "x-forwarded-for": "103.218.77.91",
          },
        }
      )
    );
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get("content-type")).toBe("application/pdf");
    const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
    expect(pdfBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");
    const pdfText = pdfBytes.toString("utf8");
    expect(pdfText).not.toContain(fx.passHash);
    expect(pdfText).not.toContain(fx.askerPhone);

    // Verify append-only AUDIT_LOG_EXPORTED audit row created
    const exportAuditCount = await prisma.auditLog.count({
      where: {
        actorId: fx.superAdmin.id,
        action: "AUDIT_LOG_EXPORTED",
      },
    });
    expect(exportAuditCount).toBeGreaterThanOrEqual(2);
  }, 60_000);
});
