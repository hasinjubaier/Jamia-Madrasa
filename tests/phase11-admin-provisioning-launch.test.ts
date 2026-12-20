import { NextRequest } from "next/server";
import { afterAll, describe, expect, it } from "vitest";
import prisma, { withDbRetry } from "@/lib/prisma";
import { middleware } from "@/middleware";
import { hashPassword } from "@/lib/auth/password";
import { resetAuthRateLimits } from "@/lib/auth/rate-limit";
import { isRoleAuthorizedForPath, TOP_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth/session-edge";
import {
  checkAdminSelfLockoutGuard,
  GENERIC_ACTIVATION_ERROR,
  validateGuardianActivationConfirmPayload,
  validateGuardianActivationRequestPayload,
  validateLibraryCmsPayload,
  validateNoticeCmsPayload,
  validateProvisionUserPayload,
} from "@/lib/validation/admin-provisioning";
import { GET as getUsersRoute, POST as createUserRoute } from "@/app/api/portal/admin/users/route";
import { PATCH as patchUserRoute } from "@/app/api/portal/admin/users/[id]/route";
import { POST as admissionDecisionRoute } from "@/app/api/portal/admin/admissions/[id]/decision/route";
import { POST as createNoticeRoute } from "@/app/api/portal/admin/notices/route";
import {
  DELETE as deleteNoticeRoute,
  PATCH as patchNoticeRoute,
} from "@/app/api/portal/admin/notices/[id]/route";
import { POST as createLibraryRoute } from "@/app/api/portal/admin/library/route";
import { DELETE as deleteLibraryRoute } from "@/app/api/portal/admin/library/[id]/route";
import { POST as activateRequestRoute } from "@/app/api/auth/activate/request/route";
import { POST as activateConfirmRoute } from "@/app/api/auth/activate/confirm/route";
import { POST as loginStep1Route } from "@/app/api/auth/login/route";
import { GET as healthRoute } from "@/app/api/health/route";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import nextConfig from "@/next.config.mjs";

interface Phase11Fixtures {
  passHash: string;
  departmentId: string;
  muhtamim: { id: string };
  nazim: { id: string };
  accountant: { id: string };
  ustad: { id: string };
  muftiSani: { id: string };
  guardian: { id: string };
  student: { id: string; rollNumber: string };
  tokMuhtamim: string;
  tokNazim: string;
  tokAccountant: string;
  tokUstad: string;
  tokMuftiSani: string;
  tokGuardian: string;
}

describe("Phase 11 Admin Provisioning, Admission Enrollment, Guardian Activation & Launch Suite", () => {
  const uniqueTag = `${Date.now() % 100000}`;
  const suffix4 = uniqueTag.slice(-4).padStart(4, "0");

  const createdUserIds: string[] = [];
  const createdStudentIds: string[] = [];
  const createdApplicationIds: string[] = [];
  const createdNoticeIds: string[] = [];
  const createdLibraryIds: string[] = [];
  const trackedPhones: string[] = [];

  let cachedFixtures: Phase11Fixtures | null = null;

  async function ensureFixtures(): Promise<Phase11Fixtures> {
    if (cachedFixtures) return cachedFixtures;

    const dept = await prisma.department.findFirst({
      orderBy: { displayOrder: "asc" },
      select: { id: true },
    });
    expect(dept).not.toBeNull();

    const phoneAdmin = `+880177711${suffix4}`;
    const phoneNazim = `+880177722${suffix4}`;
    const phoneAcct = `+880177733${suffix4}`;
    const phoneUstad = `+880177744${suffix4}`;
    const phoneMufti = `+880177755${suffix4}`;
    const phoneGuard = `+880177766${suffix4}`;
    trackedPhones.push(
      phoneAdmin,
      phoneNazim,
      phoneAcct,
      phoneUstad,
      phoneMufti,
      phoneGuard
    );

    const passHash = await hashPassword("LaunchPass2026!");

    const [muhtamim, nazim, accountant, ustad, muftiSani, guardian] =
      await withDbRetry(() =>
        Promise.all([
          prisma.user.upsert({
            where: { phone: phoneAdmin },
            update: { isActive: true },
            create: {
              staffId: `TEST-P11-MUH-${uniqueTag}`,
              name: "TEST Muhtamim Phase11",
              phone: phoneAdmin,
              email: `test.p11.muh.${uniqueTag}@example.edu.bd`,
              passwordHash: passHash,
              role: "MUHTAMIM",
              is2faEnabled: true,
              isActive: true,
            },
          }),
          prisma.user.upsert({
            where: { phone: phoneNazim },
            update: { isActive: true },
            create: {
              staffId: `TEST-P11-NAZ-${uniqueTag}`,
              name: "TEST Nazim Phase11",
              phone: phoneNazim,
              email: `test.p11.naz.${uniqueTag}@example.edu.bd`,
              passwordHash: passHash,
              role: "NAZIM_E_TALIMAT",
              is2faEnabled: true,
              isActive: true,
            },
          }),
          prisma.user.upsert({
            where: { phone: phoneAcct },
            update: { isActive: true },
            create: {
              staffId: `TEST-P11-ACC-${uniqueTag}`,
              name: "TEST Accountant Phase11",
              phone: phoneAcct,
              email: `test.p11.acc.${uniqueTag}@example.edu.bd`,
              passwordHash: passHash,
              role: "ACCOUNTANT",
              is2faEnabled: true,
              isActive: true,
            },
          }),
          prisma.user.upsert({
            where: { phone: phoneUstad },
            update: { isActive: true },
            create: {
              staffId: `TEST-P11-UST-${uniqueTag}`,
              name: "TEST Ustad Phase11",
              phone: phoneUstad,
              email: `test.p11.ust.${uniqueTag}@example.edu.bd`,
              passwordHash: passHash,
              role: "HIFZ_USTAD",
              is2faEnabled: true,
              isActive: true,
            },
          }),
          prisma.user.upsert({
            where: { phone: phoneMufti },
            update: { isActive: true },
            create: {
              staffId: `TEST-P11-MFT-${uniqueTag}`,
              name: "TEST Mufti Sani Phase11",
              phone: phoneMufti,
              email: `test.p11.mft.${uniqueTag}@example.edu.bd`,
              passwordHash: passHash,
              role: "MUFTI_SANI",
              is2faEnabled: true,
              isActive: true,
            },
          }),
          prisma.user.upsert({
            where: { phone: phoneGuard },
            update: { isActive: true },
            create: {
              name: "TEST Guardian Phase11",
              phone: phoneGuard,
              passwordHash: passHash,
              role: "GUARDIAN",
              is2faEnabled: true,
              isActive: true,
            },
          }),
        ])
      );

    createdUserIds.push(
      muhtamim.id,
      nazim.id,
      accountant.id,
      ustad.id,
      muftiSani.id,
      guardian.id
    );

    const rollNumber = `TEST-STU-P11-${uniqueTag}`;
    const student = await prisma.student.create({
      data: {
        rollNumber,
        nameBn: "TEST রাশেদ হোসাইন",
        nameEn: "TEST Rashed Hossain",
        departmentId: dept!.id,
        section: "১৪৪৮ হিজরি",
        residentialType: "ABASHIK_BOARDING",
        isLillahOrphan: false,
        monthlyKhoraki: 2500,
        guardianId: guardian.id,
        isActive: true,
      },
    });
    createdStudentIds.push(student.id);

    const [
      tokMuhtamim,
      tokNazim,
      tokAcct,
      tokUstad,
      tokMufti,
      tokGuardian,
    ] = await Promise.all([
      signSessionToken({
        userId: muhtamim.id,
        role: "MUHTAMIM",
        portalPath: "/portal/admin",
        nameBn: muhtamim.name,
        maskedPhone: phoneAdmin,
      }),
      signSessionToken({
        userId: nazim.id,
        role: "NAZIM_E_TALIMAT",
        portalPath: "/portal/admin",
        nameBn: nazim.name,
        maskedPhone: phoneNazim,
      }),
      signSessionToken({
        userId: accountant.id,
        role: "ACCOUNTANT",
        portalPath: "/portal/admin",
        nameBn: accountant.name,
        maskedPhone: phoneAcct,
      }),
      signSessionToken({
        userId: ustad.id,
        role: "HIFZ_USTAD",
        portalPath: "/portal/ustad",
        nameBn: ustad.name,
        maskedPhone: phoneUstad,
      }),
      signSessionToken({
        userId: muftiSani.id,
        role: "MUFTI_SANI",
        portalPath: "/portal/mufti",
        nameBn: muftiSani.name,
        maskedPhone: phoneMufti,
      }),
      signSessionToken({
        userId: guardian.id,
        role: "GUARDIAN",
        portalPath: "/portal/guardian",
        nameBn: guardian.name,
        maskedPhone: phoneGuard,
      }),
    ]);

    cachedFixtures = {
      passHash,
      departmentId: dept!.id,
      muhtamim: { id: muhtamim.id },
      nazim: { id: nazim.id },
      accountant: { id: accountant.id },
      ustad: { id: ustad.id },
      muftiSani: { id: muftiSani.id },
      guardian: { id: guardian.id },
      student: { id: student.id, rollNumber },
      tokMuhtamim,
      tokNazim,
      tokAccountant: tokAcct,
      tokUstad,
      tokMuftiSani: tokMufti,
      tokGuardian,
    };

    return cachedFixtures;
  }

  function authedRequest(
    path: string,
    method: string,
    token?: string,
    body?: unknown
  ): NextRequest {
    const headers: Record<string, string> = {
      "x-forwarded-for": "103.218.24.11",
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (token) {
      headers.cookie = `${SESSION_COOKIE_NAME}=${token}`;
    }
    return new NextRequest(`http://localhost:3000${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  afterAll(async () => {
    resetAuthRateLimits();

    if (createdNoticeIds.length > 0) {
      await prisma.notice.deleteMany({
        where: { id: { in: createdNoticeIds } },
      });
    }
    if (createdLibraryIds.length > 0) {
      await prisma.digitalLibraryItem.deleteMany({
        where: { id: { in: createdLibraryIds } },
      });
    }
    await prisma.student.deleteMany({
      where: {
        OR: [
          ...(createdStudentIds.length > 0
            ? [{ id: { in: createdStudentIds } }]
            : []),
          { rollNumber: { startsWith: "TEST-ADM-P11-" } },
          { rollNumber: { startsWith: "TEST-STU-P11-" } },
        ],
      },
    });
    await prisma.admissionApplication.deleteMany({
      where: {
        OR: [
          ...(createdApplicationIds.length > 0
            ? [{ id: { in: createdApplicationIds } }]
            : []),
          { rollNumber: { startsWith: "TEST-ADM-P11-" } },
          { rollNumber: { startsWith: "TEST-REJ-P11-" } },
        ],
      },
    });
    if (trackedPhones.length > 0) {
      await prisma.smsLog.deleteMany({
        where: { phone: { in: trackedPhones } },
      });
    }
    if (createdUserIds.length > 0 || trackedPhones.length > 0) {
      if (createdUserIds.length > 0) {
        await prisma.otpCode.deleteMany({
          where: { userId: { in: createdUserIds } },
        });
        await prisma.auditLog.deleteMany({
          where: { actorId: { in: createdUserIds } },
        });
      }
      await prisma.user.deleteMany({
        where: {
          OR: [
            ...(createdUserIds.length > 0
              ? [{ id: { in: createdUserIds } }]
              : []),
            ...(trackedPhones.length > 0
              ? [{ phone: { in: trackedPhones } }]
              : []),
          ],
        },
      });
    }
  });

  // ===========================================================================
  // Suite 11A: Pure Validation, Security Guards & RBAC Rules
  // ===========================================================================
  describe("Suite 11A — Validation Boundaries, Anti-Self-Lockout & RBAC Matrix", () => {
    it("enforces TOP_ADMIN_ROLES authorization strictly for /portal/admin/users & /admissions", () => {
      expect(TOP_ADMIN_ROLES).toEqual(["MUHTAMIM", "NAZIM_E_TALIMAT"]);
      for (const path of ["/portal/admin/users", "/portal/admin/admissions"]) {
        expect(isRoleAuthorizedForPath("MUHTAMIM", path)).toBe(true);
        expect(isRoleAuthorizedForPath("NAZIM_E_TALIMAT", path)).toBe(true);
        expect(isRoleAuthorizedForPath("ACCOUNTANT", path)).toBe(false);
        expect(isRoleAuthorizedForPath("HIFZ_USTAD", path)).toBe(false);
        expect(isRoleAuthorizedForPath("CHIEF_MUFTI", path)).toBe(false);
        expect(isRoleAuthorizedForPath("MUFTI_SANI", path)).toBe(false);
        expect(isRoleAuthorizedForPath("GUARDIAN", path)).toBe(false);
      }
    });

    it("rejects weak passwords, invalid BD numbers, XSS, and Bidi spoofing on user provisioning", () => {
      expect(
        validateProvisionUserPayload({
          role: "SUPER_HACKER",
          name: "Test User",
          phone: "01712345678",
          password: "Password123",
        }).valid
      ).toBe(false);

      expect(
        validateProvisionUserPayload({
          role: "HIFZ_USTAD",
          name: "<script>alert(1)</script>",
          phone: "01712345678",
          password: "Password123",
        }).valid
      ).toBe(false);

      expect(
        validateProvisionUserPayload({
          role: "HIFZ_USTAD",
          name: "মাওলানা \u202Eআহমদ",
          phone: "01712345678",
          password: "Password123",
        }).data?.name.includes("\u202E")
      ).toBe(false);

      expect(
        validateProvisionUserPayload({
          role: "HIFZ_USTAD",
          name: "মাওলানা জুবায়ের",
          phone: "01200000000", // invalid BD operator prefix
          password: "Password123",
        }).valid
      ).toBe(false);

      expect(
        validateProvisionUserPayload({
          role: "HIFZ_USTAD",
          name: "মাওলানা জুবায়ের",
          phone: "01712345678",
          password: "onlyletters", // missing digit
        }).valid
      ).toBe(false);

      const valid = validateProvisionUserPayload({
        role: "HIFZ_USTAD",
        name: "মাওলানা জুবায়ের",
        phone: "০১৭১২৩৪৫৬৭৮",
        staffId: "JM-ST-777",
        password: "StrongPass99",
      });
      expect(valid.valid).toBe(true);
      expect(valid.data?.phone).toBe("+8801712345678");
    });

    it("enforces admin self-lockout guard against deactivation or role demotion", () => {
      const selfDeactivate = checkAdminSelfLockoutGuard({
        actingAdminId: "admin_1",
        targetUserId: "admin_1",
        nextIsActive: false,
        targetCurrentRole: "MUHTAMIM",
      });
      expect(selfDeactivate.allowed).toBe(false);
      expect(selfDeactivate.httpStatus).toBe(403);

      const selfDemote = checkAdminSelfLockoutGuard({
        actingAdminId: "admin_1",
        targetUserId: "admin_1",
        nextRole: "HIFZ_USTAD",
        targetCurrentRole: "MUHTAMIM",
      });
      expect(selfDemote.allowed).toBe(false);

      const otherUser = checkAdminSelfLockoutGuard({
        actingAdminId: "admin_1",
        targetUserId: "user_2",
        nextIsActive: false,
        targetCurrentRole: "GUARDIAN",
      });
      expect(otherUser.allowed).toBe(true);
    });

    it("strictly enforces YouTube allowlist and Notice XSS validation in CMS validators", () => {
      expect(
        validateLibraryCmsPayload({
          type: "YOUTUBE_BAYAN",
          titleBn: "ইসলাহী বয়ান",
          authorOrSpeaker: "মুফতি সাহেব",
          resourceUrl: "javascript:alert(document.cookie)",
        }).valid
      ).toBe(false);

      expect(
        validateLibraryCmsPayload({
          type: "YOUTUBE_BAYAN",
          titleBn: "ইসলাহী বয়ান",
          authorOrSpeaker: "মুফতি সাহেব",
          resourceUrl: "https://evil.example.com/watch?v=aqz-KE-bpKQ",
        }).valid
      ).toBe(false);

      const goodYt = validateLibraryCmsPayload({
        type: "YOUTUBE_BAYAN",
        titleBn: "রমজানের ফযীলত ও তাকওয়া",
        authorOrSpeaker: "হযরত মুহতামিম দা.বা.",
        resourceUrl: "https://youtu.be/aqz-KE-bpKQ?si=abc",
        metaLabel: "৪০ মিনিট",
      });
      expect(goodYt.valid).toBe(true);
      expect(goodYt.data?.resourceUrl).toBe(
        "https://www.youtube.com/watch?v=aqz-KE-bpKQ"
      );

      expect(
        validateNoticeCmsPayload({
          titleBn: "ভর্তি বিজ্ঞপ্তি ১৪৪৮",
          summaryBn: "<img src=x onerror=alert(1)> অবৈধ স্ক্রিপ্ট",
          category: "ভর্তি ও পরীক্ষা",
        }).valid
      ).toBe(false);
    });

    it("normalizes Bangla numerals in Guardian Activation payloads", () => {
      const reqCheck = validateGuardianActivationRequestPayload({
        rollNumber: "jm-hifz-১০১",
        phone: "০১৭১২৩৪৫৬৭৮",
      });
      expect(reqCheck.valid).toBe(true);
      expect(reqCheck.data?.rollNumber).toBe("JM-HIFZ-101");
      expect(reqCheck.data?.phone).toBe("+8801712345678");

      const confirmMismatch = validateGuardianActivationConfirmPayload({
        activationToken: "abc",
        otp: "১২৩৪৫৬",
        newPassword: "NewPassword12",
        confirmPassword: "DifferentPassword12",
      });
      expect(confirmMismatch.valid).toBe(false);
    });
  });

  // ===========================================================================
  // Suite 11B: Live Neon User Provisioning, RBAC & Anti-Self-Lockout Guard
  // ===========================================================================
  describe("Suite 11B — Live Neon User Provisioning, Duplicate Conflicts & Self-Lockout Guard", () => {
    it("blocks unauthorized roles & unauthenticated callers from /portal/admin/users & APIs", async () => {
      const f = await ensureFixtures();

      // Middleware redirects unauthenticated /portal/admin/users -> /login
      const unauthMw = await middleware(
        authedRequest("/portal/admin/users", "GET")
      );
      expect(unauthMw.status).toBe(307);
      expect(unauthMw.headers.get("location")).toContain("/login");

      // Middleware blocks ACCOUNTANT from /portal/admin/users -> redirects /portal/admin
      const acctMw = await middleware(
        authedRequest("/portal/admin/users", "GET", f.tokAccountant)
      );
      expect(acctMw.status).toBe(307);
      expect(acctMw.headers.get("location")).not.toContain("/portal/admin/users");

      // API direct RBAC check rejects ACCOUNTANT, HIFZ_USTAD, GUARDIAN
      const apiAcct = await getUsersRoute(
        authedRequest("/api/portal/admin/users", "GET", f.tokAccountant)
      );
      expect(apiAcct.status).toBe(403);

      const apiGuard = await createUserRoute(
        authedRequest("/api/portal/admin/users", "POST", f.tokGuardian, {})
      );
      expect(apiGuard.status).toBe(403);
    });

    it("provisions new Staff & Guardian users in Neon, handles 409 conflicts, and blocks Admin self-lockout", async () => {
      const f = await ensureFixtures();
      const newUstadPhone = `+880187712${suffix4}`;
      trackedPhones.push(newUstadPhone);

      // 1. Top Admin creates HIFZ_USTAD
      const createRes = await createUserRoute(
        authedRequest("/api/portal/admin/users", "POST", f.tokMuhtamim, {
          role: "HIFZ_USTAD",
          name: "TEST মাওলানা জুবায়ের",
          phone: newUstadPhone,
          staffId: `TEST-UST-${uniqueTag}`,
          password: "UstadPass2026!",
        })
      );
      expect(createRes.status).toBe(201);
      const createJson = await createRes.json();
      expect(createJson.ok).toBe(true);
      expect(createJson.user.role).toBe("HIFZ_USTAD");
      expect(createJson.user.passwordHash).toBeUndefined();
      createdUserIds.push(createJson.user.id);

      // 2. Duplicate phone strictly returns 409 Conflict
      const dupRes = await createUserRoute(
        authedRequest("/api/portal/admin/users", "POST", f.tokNazim, {
          role: "MUFTI_SANI",
          name: "TEST Duplicate Phone",
          phone: newUstadPhone,
          password: "MuftiPass2026!",
        })
      );
      expect(dupRes.status).toBe(409);

      // 3. Self-lockout check: MUHTAMIM cannot deactivate own account (403)
      const selfRes = await patchUserRoute(
        authedRequest(
          `/api/portal/admin/users/${f.muhtamim.id}`,
          "PATCH",
          f.tokMuhtamim,
          { isActive: false }
        ),
        { params: Promise.resolve({ id: f.muhtamim.id }) }
      );
      expect(selfRes.status).toBe(403);
      const muhtamimRow = await prisma.user.findUnique({
        where: { id: f.muhtamim.id },
        select: { isActive: true },
      });
      expect(muhtamimRow?.isActive).toBe(true);

      // 4. Deactivating another user succeeds cleanly
      const toggleRes = await patchUserRoute(
        authedRequest(
          `/api/portal/admin/users/${createJson.user.id}`,
          "PATCH",
          f.tokMuhtamim,
          { isActive: false }
        ),
        { params: Promise.resolve({ id: createJson.user.id }) }
      );
      expect(toggleRes.status).toBe(200);
      const toggleJson = await toggleRes.json();
      expect(toggleJson.user.isActive).toBe(false);
    });
  });

  // ===========================================================================
  // Suite 11C: Atomic Admission Approval -> Enrollment + Guardian Provisioning
  // ===========================================================================
  describe("Suite 11C — Atomic Admission Approval, Guardian Creation & Idempotency", () => {
    it("atomically admits PENDING_EXAM -> ADMITTED + creates Student + Guardian + 409 idempotency", async () => {
      const f = await ensureFixtures();
      const applicantPhone = `+880167713${suffix4}`;
      const rejectPhone = `+880167714${suffix4}`;
      trackedPhones.push(applicantPhone, rejectPhone);

      const appAdmit = await prisma.admissionApplication.create({
        data: {
          rollNumber: `TEST-ADM-P11-${uniqueTag}`,
          hijriSession: "১৪৪৮ হিজরি",
          studentNameBn: "TEST তালহা জুবায়ের",
          studentNameEn: "TEST Talha Zubair",
          dateOfBirth: new Date("2012-05-10"),
          birthRegOrNidEnc: "enc:test-cipher",
          departmentId: f.departmentId,
          residentialType: "ABASHIK_BOARDING",
          guardianName: "TEST হাবিবুল্লাহ",
          guardianPhone: applicantPhone,
          verificationHash: `TEST-HASH-P11-A-${uniqueTag}`,
          status: "PENDING_EXAM",
        },
      });
      const appReject = await prisma.admissionApplication.create({
        data: {
          rollNumber: `TEST-REJ-P11-${uniqueTag}`,
          hijriSession: "১৪৪৮ হিজরি",
          studentNameBn: "TEST প্রত্যাখ্যাত আবেদন",
          studentNameEn: "TEST Rejected App",
          dateOfBirth: new Date("2013-01-12"),
          birthRegOrNidEnc: "enc:test-cipher-2",
          departmentId: f.departmentId,
          residentialType: "ONABASHIK_DAY",
          guardianName: "TEST নজরুল ইসলাম",
          guardianPhone: rejectPhone,
          verificationHash: `TEST-HASH-P11-R-${uniqueTag}`,
          status: "PENDING_EXAM",
        },
      });
      createdApplicationIds.push(appAdmit.id, appReject.id);

      // Non-admin (Ustad) blocked with 403
      const ustadTry = await admissionDecisionRoute(
        authedRequest(
          `/api/portal/admin/admissions/${appAdmit.id}/decision`,
          "POST",
          f.tokUstad,
          { decision: "ADMIT" }
        ),
        { params: Promise.resolve({ id: appAdmit.id }) }
      );
      expect(ustadTry.status).toBe(403);

      // Top Admin approves appAdmit
      const admitRes = await admissionDecisionRoute(
        authedRequest(
          `/api/portal/admin/admissions/${appAdmit.id}/decision`,
          "POST",
          f.tokMuhtamim,
          { decision: "ADMIT" }
        ),
        { params: Promise.resolve({ id: appAdmit.id }) }
      );
      expect(admitRes.status).toBe(200);
      const admitJson = await admitRes.json();
      expect(admitJson.ok).toBe(true);
      expect(admitJson.status).toBe("ADMITTED");
      expect(admitJson.studentRollNumber).toBe(appAdmit.rollNumber);
      createdStudentIds.push(admitJson.studentId);
      if (admitJson.guardianUserId) {
        createdUserIds.push(admitJson.guardianUserId);
      }

      // Verify Student + Guardian User persisted in Neon
      const studentRow = await prisma.student.findUnique({
        where: { rollNumber: appAdmit.rollNumber },
      });
      expect(studentRow).not.toBeNull();
      expect(studentRow?.monthlyKhoraki).toBe(2500);

      // Re-deciding same app strictly returns 409 Conflict
      const replayRes = await admissionDecisionRoute(
        authedRequest(
          `/api/portal/admin/admissions/${appAdmit.id}/decision`,
          "POST",
          f.tokMuhtamim,
          { decision: "REJECT" }
        ),
        { params: Promise.resolve({ id: appAdmit.id }) }
      );
      expect(replayRes.status).toBe(409);

      // Rejecting appReject creates NO student
      const rejRes = await admissionDecisionRoute(
        authedRequest(
          `/api/portal/admin/admissions/${appReject.id}/decision`,
          "POST",
          f.tokNazim,
          { decision: "REJECT", remark: "প্রাথমিক কাগজ অসম্পূর্ণ" }
        ),
        { params: Promise.resolve({ id: appReject.id }) }
      );
      expect(rejRes.status).toBe(200);
      const rejStudent = await prisma.student.findUnique({
        where: { rollNumber: appReject.rollNumber },
      });
      expect(rejStudent).toBeNull();
    }, 60_000);
  });

  // ===========================================================================
  // Suite 11D: Notice & Digital Library CMS Lifecycle & Security
  // ===========================================================================
  describe("Suite 11D — Public CMS Notice & Library Lifecycle", () => {
    it("creates, pins, rejects unsafe YouTube URLs, and deletes CMS records safely", async () => {
      const f = await ensureFixtures();

      // Unauthorized role (Mufti Sani) denied 403
      const deniedRes = await createNoticeRoute(
        authedRequest("/api/portal/admin/notices", "POST", f.tokMuftiSani, {
          titleBn: "TEST অননুমোদিত নোটিশ",
          summaryBn: "এটি মুফতি সানী প্রকাশ করতে পারবেন না।",
          category: "ভর্তি ও পরীক্ষা",
        })
      );
      expect(deniedRes.status).toBe(403);

      // Create Notice
      const createRes = await createNoticeRoute(
        authedRequest("/api/portal/admin/notices", "POST", f.tokMuhtamim, {
          titleBn: `TEST ভর্তি পরীক্ষা সূচি ${uniqueTag}`,
          summaryBn: "সম্মানিত অভিভাবকদের অবগতির জন্য জানানো যাচ্ছে পরীক্ষা শুরু হবে।",
          category: "ভর্তি ও পরীক্ষা",
          isPinned: false,
        })
      );
      expect(createRes.status).toBe(201);
      const createJson = await createRes.json();
      const noticeId = createJson.notice.id as string;
      createdNoticeIds.push(noticeId);

      // Toggle isPinned via PATCH
      const patchRes = await patchNoticeRoute(
        authedRequest(
          `/api/portal/admin/notices/${noticeId}`,
          "PATCH",
          f.tokMuhtamim,
          { isPinned: true }
        ),
        { params: Promise.resolve({ id: noticeId }) }
      );
      expect(patchRes.status).toBe(200);
      const patchJson = await patchRes.json();
      expect(patchJson.notice.isPinned).toBe(true);

      // Unsafe javascript: URL in Library strictly returns 400
      const badLibRes = await createLibraryRoute(
        authedRequest("/api/portal/admin/library", "POST", f.tokMuhtamim, {
          type: "YOUTUBE_BAYAN",
          titleBn: "TEST বয়ান",
          authorOrSpeaker: "উস্তাদ",
          resourceUrl: "javascript:alert(1)",
        })
      );
      expect(badLibRes.status).toBe(400);

      // Valid YouTube link succeeds & canonicalizes
      const goodLibRes = await createLibraryRoute(
        authedRequest("/api/portal/admin/library", "POST", f.tokMuhtamim, {
          type: "YOUTUBE_BAYAN",
          titleBn: `TEST বয়ান শিরোনাম ${uniqueTag}`,
          authorOrSpeaker: "হযরত মুহতামিম দা.বা.",
          resourceUrl: "https://youtu.be/aqz-KE-bpKQ",
          metaLabel: "৩০ মিনিট",
        })
      );
      expect(goodLibRes.status).toBe(201);
      const goodLibJson = await goodLibRes.json();
      createdLibraryIds.push(goodLibJson.item.id);
      expect(goodLibJson.item.resourceUrl).toBe(
        "https://www.youtube.com/watch?v=aqz-KE-bpKQ"
      );

      // Delete both Notice & Library items cleanly
      const delNotice = await deleteNoticeRoute(
        authedRequest(
          `/api/portal/admin/notices/${noticeId}`,
          "DELETE",
          f.tokMuhtamim
        ),
        { params: Promise.resolve({ id: noticeId }) }
      );
      expect(delNotice.status).toBe(200);

      const delLib = await deleteLibraryRoute(
        authedRequest(
          `/api/portal/admin/library/${goodLibJson.item.id}`,
          "DELETE",
          f.tokMuhtamim
        ),
        { params: Promise.resolve({ id: goodLibJson.item.id }) }
      );
      expect(delLib.status).toBe(200);
    });
  });

  // ===========================================================================
  // Suite 11E: Verified Guardian Activation E2E, Anti-Enumeration & Rate Limits
  // ===========================================================================
  describe("Suite 11E — Verified Guardian Activation, Anti-Enumeration & Login Proof", () => {
    it("verifies Roll + Phone, hashes OTP, updates password, blocks replay, and allows Login", async () => {
      resetAuthRateLimits();
      const f = await ensureFixtures();

      // Anti-enumeration check: missing roll vs wrong phone produce identical 401 message
      const wrongRollRes = await activateRequestRoute(
        authedRequest("/api/auth/activate/request", "POST", undefined, {
          rollNumber: "JM-NONEXISTENT-9999",
          phone: "01712345678",
        })
      );
      const wrongPhoneRes = await activateRequestRoute(
        authedRequest("/api/auth/activate/request", "POST", undefined, {
          rollNumber: f.student.rollNumber,
          phone: "01999999999",
        })
      );
      expect(wrongRollRes.status).toBe(401);
      expect(wrongPhoneRes.status).toBe(401);
      const wrongRollJson = await wrongRollRes.json();
      const wrongPhoneJson = await wrongPhoneRes.json();
      expect(wrongRollJson.error).toBe(GENERIC_ACTIVATION_ERROR);
      expect(wrongPhoneJson.error).toBe(GENERIC_ACTIVATION_ERROR);

      resetAuthRateLimits();

      // Valid Guardian Activation Step 1
      const guardRowBefore = await prisma.user.findUnique({
        where: { id: f.guardian.id },
        select: { phone: true },
      });
      const reqRes = await activateRequestRoute(
        authedRequest("/api/auth/activate/request", "POST", undefined, {
          rollNumber: f.student.rollNumber,
          phone: guardRowBefore!.phone,
        })
      );
      expect(reqRes.status).toBe(200);
      const reqJson = await reqRes.json();
      expect(reqJson.ok).toBe(true);
      expect(reqJson.activationToken).toBeTruthy();
      expect(reqJson.sandboxOtpHint).toMatch(/^\d{6}$/);

      // Ensure OtpCode in Neon NEVER stores plaintext OTP
      const otpRow = await prisma.otpCode.findFirst({
        where: { userId: f.guardian.id, used: false },
        orderBy: { createdAt: "desc" },
      });
      expect(otpRow).not.toBeNull();
      expect(otpRow?.codeHash).not.toBe(reqJson.sandboxOtpHint);

      // Wrong OTP rejected
      const badOtpRes = await activateConfirmRoute(
        authedRequest("/api/auth/activate/confirm", "POST", undefined, {
          activationToken: reqJson.activationToken,
          otp: reqJson.sandboxOtpHint === "000000" ? "111111" : "000000",
          newPassword: "ActivatedGuardian99!",
          confirmPassword: "ActivatedGuardian99!",
        })
      );
      expect(badOtpRes.status).toBe(401);

      // Confirm activation with valid OTP & strong new password
      const confirmRes = await activateConfirmRoute(
        authedRequest("/api/auth/activate/confirm", "POST", undefined, {
          activationToken: reqJson.activationToken,
          otp: reqJson.sandboxOtpHint,
          newPassword: "ActivatedGuardian99!",
          confirmPassword: "ActivatedGuardian99!",
        })
      );
      expect(confirmRes.status).toBe(200);
      const confirmJson = await confirmRes.json();
      expect(confirmJson.ok).toBe(true);
      expect(confirmJson.redirectTo).toBe("/login?activated=1");

      // Replay with same OTP/token strictly rejected
      const replayConfirm = await activateConfirmRoute(
        authedRequest("/api/auth/activate/confirm", "POST", undefined, {
          activationToken: reqJson.activationToken,
          otp: reqJson.sandboxOtpHint,
          newPassword: "ActivatedGuardian99!",
          confirmPassword: "ActivatedGuardian99!",
        })
      );
      expect(replayConfirm.status).toBe(401);

      // Sign-in proof: newly activated Guardian passes Step 1 login with new password
      resetAuthRateLimits();
      const loginRes = await loginStep1Route(
        authedRequest("/api/auth/login", "POST", undefined, {
          roleTab: "GUARDIAN",
          identifier: guardRowBefore!.phone,
          password: "ActivatedGuardian99!",
        })
      );
      expect(loginRes.status).toBe(200);
      const loginJson = await loginRes.json();
      expect(loginJson.ok).toBe(true);
    }, 90_000);

    it("enforces sliding-window 429 rate limiting with Retry-After on activation bursts", async () => {
      resetAuthRateLimits();
      let got429 = false;
      for (let i = 0; i < 15; i += 1) {
        const res = await activateRequestRoute(
          authedRequest("/api/auth/activate/request", "POST", undefined, {
            rollNumber: "JM-NONEXISTENT-9999",
            phone: "01712345678",
          })
        );
        if (res.status === 429) {
          expect(Number(res.headers.get("retry-after") ?? "0")).toBeGreaterThan(
            0
          );
          got429 = true;
          break;
        }
      }
      expect(got429).toBe(true);
      resetAuthRateLimits();
    }, 60_000);
  });

  // ===========================================================================
  // Suite 11F: Health Check, SEO Robots/Sitemap & Security Headers Audit
  // ===========================================================================
  describe("Suite 11F — Production Health, SEO Robots/Sitemap & Security Headers", () => {
    it("returns healthy 200 JSON from /api/health without exposing secrets", async () => {
      const res = await healthRoute();
      expect(res.status).toBe(200);
      const rawText = await res.text();
      const json = JSON.parse(rawText);
      expect(json.status).toBe("ok");
      expect(json.database).toBe("connected");
      expect(typeof json.latencyMs).toBe("number");
      expect(rawText).not.toContain("DATABASE_URL");
      expect(rawText).not.toContain("AUTH_SECRET");
      expect(rawText).not.toContain("passwordHash");
    });

    it("configures robots.ts and sitemap.ts to allow public routes and exclude /portal/*", async () => {
      const r = robots();
      const rules = Array.isArray(r.rules) ? r.rules[0] : r.rules;
      const disallowed = Array.isArray(rules?.disallow) ? rules.disallow : [];
      expect(disallowed).toContain("/portal/");
      expect(disallowed).toContain("/api/");
      expect(disallowed).toContain("/login");
      expect(disallowed).toContain("/activate");
      expect(r.sitemap).toMatch(/\/sitemap\.xml$/);

      const sm = await sitemap();
      const urls = sm.map((entry) => entry.url);
      expect(urls.some((u) => u.endsWith("/darul-ifta"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/donation"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/notices"))).toBe(true);
      expect(urls.some((u) => u.includes("/portal/"))).toBe(false);
    });

    it("exports strict security headers and CSP in next.config.mjs", async () => {
      expect(typeof nextConfig.headers).toBe("function");
      const headerSets = await nextConfig.headers!();
      expect(Array.isArray(headerSets)).toBe(true);
      const headers = headerSets[0]?.headers ?? [];
      const map = new Map(headers.map((h) => [h.key.toLowerCase(), h.value]));

      expect(map.get("x-content-type-options")).toBe("nosniff");
      expect(map.get("x-frame-options")).toBe("DENY");
      expect(map.get("referrer-policy")).toBe(
        "strict-origin-when-cross-origin"
      );
      const csp = map.get("content-security-policy") ?? "";
      expect(csp).toContain("https://www.youtube-nocookie.com");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
    });
  });
});
