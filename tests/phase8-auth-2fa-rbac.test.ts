import { NextRequest } from "next/server";
import { afterAll, describe, expect, it, vi } from "vitest";
import prisma, {
  formatSafeDbErrorLog,
  isTransientDbError,
  withDbRetry,
} from "@/lib/prisma";
import { middleware } from "@/middleware";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  generateNumericOtp,
  getSandboxOtpHint,
  hashOtp,
  verifyOtpHash,
  isOtpExpired,
  isOtpLockedOut,
  canResendOtp,
  evaluateOtpState,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
} from "@/lib/auth/otp";
import {
  AUTH_RATE_LIMIT_MAX,
  resetAuthRateLimits,
} from "@/lib/auth/rate-limit";
import {
  ALL_SCHEMA_ROLES,
  PROTECTED_PORTAL_PREFIXES,
  getPortalPathForRole,
  isRoleAllowedForTab,
  isRoleAuthorizedForPath,
  resolveSafeNextRedirect,
} from "@/lib/auth/rbac-rules";
import { serializeSessionUser } from "@/lib/auth/serializer";
import {
  buildClearedCookieOptions,
  buildSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signChallengeToken,
  signSessionToken,
  verifyChallengeToken,
  verifySessionToken,
} from "@/lib/auth/session-edge";
import {
  LOGIN_TABS,
  normalizeOtpInput,
  validateAuthIdentifier,
  validateLoginTab,
  validateOtpCode,
  validatePasswordInput,
} from "@/lib/validation/auth";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as verifyOtpRoute } from "@/app/api/auth/verify-otp/route";
import { POST as resendOtpRoute } from "@/app/api/auth/resend-otp/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { GET as meRoute } from "@/app/api/auth/me/route";

function containsForbiddenSecret(obj: unknown, forbiddenStrings: string[]): boolean {
  const seenKeys = new Set<string>();
  function walk(val: unknown): boolean {
    if (val === null || val === undefined) return false;
    if (typeof val === "string") {
      return forbiddenStrings.some((s) => s.length > 0 && val.includes(s));
    }
    if (Array.isArray(val)) {
      return val.some((item) => walk(item));
    }
    if (typeof val === "object") {
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        seenKeys.add(k);
        if (k === "passwordHash" || k === "codeHash") return true;
        if (walk(v)) return true;
      }
    }
    return false;
  }
  const found = walk(obj);
  void seenKeys;
  return found;
}

describe("Phase 8 Exhaustive Security, 2FA OTP & RBAC Isolation Matrix", () => {
  const suffix4 = String(Date.now() % 10000).padStart(4, "0");
  const guardianPhone = `+880189987${suffix4}`;
  const muftiPhone = `+880179986${suffix4}`;
  const muftiStaffId = `TEST-MUF-${suffix4}`;
  const muftiEmail = `test-mufti-${suffix4}@jamiamadrasa.edu.bd`;

  const createdUserIds: string[] = [];
  const createdPhones: string[] = [guardianPhone, muftiPhone];
  const createdOtpIds: string[] = [];
  const trackedAuditTargets: string[] = [
    guardianPhone,
    muftiPhone,
    muftiStaffId,
    muftiEmail,
  ];

  afterAll(async () => {
    resetAuthRateLimits();
    try {
      await prisma.auditLog.deleteMany({
        where: {
          OR: [
            ...(createdUserIds.length > 0
              ? [{ actorId: { in: createdUserIds } }]
              : []),
            { targetId: { in: [...createdUserIds, ...createdOtpIds, ...trackedAuditTargets] } },
            { targetId: { startsWith: "TEST-" } },
          ],
        },
      });
      await prisma.smsLog.deleteMany({
        where: {
          phone: { in: createdPhones },
        },
      });
      if (createdUserIds.length > 0) {
        await prisma.otpCode.deleteMany({
          where: { userId: { in: createdUserIds } },
        });
        await prisma.user.deleteMany({
          where: { id: { in: createdUserIds } },
        });
      }
    } finally {
      await prisma.$disconnect();
    }
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 8A: Password Hashing, Auth Identifiers & Bangla/Arabic OTP Normalization
  // --------------------------------------------------------------------------
  it("Suite 8A: verifies salted scrypt hashing, identifier matrix, and OTP normalization", async () => {
    const plain = "TestJamia@1448!";
    const hash1 = hashPassword(plain);
    const hash2 = hashPassword(plain);

    expect(hash1).toMatch(/^enc-scrypt-v2:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/);
    expect(hash1).not.toBe(hash2);
    expect(verifyPassword(plain, hash1)).toBe(true);
    expect(verifyPassword(plain, hash2)).toBe(true);
    // Verify legacy v1 scrypt$ format backward compatibility
    expect(verifyPassword("Jamia@Muhtamim2026!", "scrypt$jamia-salt-1001$" + hash1.slice(-64))).toBe(false);
    expect(verifyPassword("WrongPassword", hash1)).toBe(false);
    expect(verifyPassword("", hash1)).toBe(false);
    expect(verifyPassword(plain, "")).toBe(false);
    expect(verifyPassword(plain, "plain$salt$hash")).toBe(false);
    expect(verifyPassword(plain, "scrypt$bad$zz")).toBe(false);

    // Seeded Muhtamim account verification (read-only)
    const muhtamim = await prisma.user.findUnique({
      where: { staffId: "STF-1001" },
      select: { passwordHash: true, is2faEnabled: true, role: true },
    });
    expect(muhtamim).not.toBeNull();
    expect(muhtamim?.is2faEnabled).toBe(true);
    expect(muhtamim?.role).toBe("MUHTAMIM");
    expect(verifyPassword("Jamia@Muhtamim2026!", muhtamim!.passwordHash)).toBe(true);

    // Bangladeshi mobile 7 prefixes x 4 formats
    const prefixes = ["13", "14", "15", "16", "17", "18", "19"];
    for (const p of prefixes) {
      const local = `0${p}12345678`;
      const expected = `+880${p}12345678`;
      expect(validateAuthIdentifier(local)).toMatchObject({
        valid: true,
        kind: "PHONE",
        normalized: expected,
      });
      expect(validateAuthIdentifier(`880${p}12345678`)).toMatchObject({
        valid: true,
        kind: "PHONE",
        normalized: expected,
      });
      expect(validateAuthIdentifier(`+880 ${p}12-345678`)).toMatchObject({
        valid: true,
        kind: "PHONE",
        normalized: expected,
      });
      // Bangla digits conversion
      const bnPhone = `০${p.replace("1", "১")}১২৩৪৫৬৭৮`.replace(/[0-9]/g, (d) =>
        "০১২৩৪৫৬৭৮৯"[Number(d)]
      );
      expect(validateAuthIdentifier(bnPhone)).toMatchObject({
        valid: true,
        kind: "PHONE",
        normalized: expected,
      });
    }

    // Staff ID & Email identifiers
    expect(validateAuthIdentifier("stf-1001")).toMatchObject({
      valid: true,
      kind: "STAFF_ID",
      normalized: "STF-1001",
    });
    expect(validateAuthIdentifier("jm-stf-01")).toMatchObject({
      valid: true,
      kind: "STAFF_ID",
      normalized: "JM-STF-01",
    });
    expect(validateAuthIdentifier("ChiefMufti@JamiaMadrasa.edu.bd")).toMatchObject({
      valid: true,
      kind: "EMAIL",
      normalized: "chiefmufti@jamiamadrasa.edu.bd",
    });

    // Reject malicious & malformed inputs
    const maliciousInputs = [
      "",
      "01112345678",
      "01212345678",
      "01712345",
      "<script>alert(1)</script>",
      "' OR '1'='1",
      "../../etc/passwd",
      "admin\x00test",
      "STF-1001\u202E",
      "a".repeat(121),
    ];
    for (const bad of maliciousInputs) {
      const res = validateAuthIdentifier(bad);
      if (bad === "STF-1001\u202E") {
        // Bidi char is stripped safely; check no bidi remains
        expect(res.normalized).not.toContain("\u202E");
      } else {
        expect(res.valid).toBe(false);
      }
    }

    // OTP normalization (Bangla, Arabic-Indic, spaced)
    expect(normalizeOtpInput("৪৮২৯১৬")).toBe("482916");
    expect(normalizeOtpInput("٤٨٢٩١٦")).toBe("482916");
    expect(validateOtpCode(" ৪ ৮ ২ ৯ ১ ৬ ")).toEqual({
      valid: true,
      code: "482916",
    });
    expect(validateOtpCode("12345").valid).toBe(false);
    expect(validateOtpCode("1234567").valid).toBe(false);
    expect(validateOtpCode("12ab56").valid).toBe(false);

    // Tab validation & password input guards
    for (const tab of LOGIN_TABS) {
      expect(validateLoginTab(tab.key.toLowerCase())).toBe(tab.key);
    }
    expect(validateLoginTab("SUPERUSER")).toBeNull();
    expect(validatePasswordInput("12345").valid).toBe(false);
    expect(validatePasswordInput("abc\x00def").valid).toBe(false);
    expect(validatePasswordInput(null).valid).toBe(false);
    expect(validatePasswordInput("ValidPass123").valid).toBe(true);
  });

  // --------------------------------------------------------------------------
  // Suite 8B: Edge Session Crypto (Web Crypto HMAC-SHA256) & Cookie Flags
  // --------------------------------------------------------------------------
  it("Suite 8B: enforces HMAC-SHA256 session integrity, expiry, tamper rejection & cookie flags", async () => {
    const nowSec = 1_780_000_000;
    const token = await signSessionToken(
      {
        userId: "user-test-1",
        role: "GUARDIAN",
        portalPath: "/portal/guardian",
        nameBn: "মুহাম্মাদ রফিকুল ইসলাম",
        maskedPhone: "+880 1811-XXXXXX",
      },
      { nowSec, ttlSec: 3600 }
    );

    const decoded = await verifySessionToken(token, { nowSec: nowSec + 60 });
    expect(decoded).not.toBeNull();
    expect(decoded?.userId).toBe("user-test-1");
    expect(decoded?.role).toBe("GUARDIAN");
    expect(decoded?.portalPath).toBe("/portal/guardian");

    // 1-char tamper in payload
    const [payloadPart, sigPart] = token.split(".");
    const flippedChar = payloadPart[2] === "A" ? "B" : "A";
    const tamperedPayloadToken = `${payloadPart.slice(0, 2)}${flippedChar}${payloadPart.slice(3)}.${sigPart}`;
    expect(await verifySessionToken(tamperedPayloadToken, { nowSec })).toBeNull();

    // 1-char tamper in signature
    const flippedSigChar = sigPart[2] === "A" ? "B" : "A";
    const tamperedSigToken = `${payloadPart}.${sigPart.slice(0, 2)}${flippedSigChar}${sigPart.slice(3)}`;
    expect(await verifySessionToken(tamperedSigToken, { nowSec })).toBeNull();

    // Malformed, wrong secret, and expired tokens
    expect(await verifySessionToken("")).toBeNull();
    expect(await verifySessionToken("singlepart")).toBeNull();
    expect(await verifySessionToken("a.b.c")).toBeNull();
    expect(
      await verifySessionToken(token, {
        nowSec,
        secret: "completely-different-secret-key-2026",
      })
    ).toBeNull();
    expect(await verifySessionToken(token, { nowSec: nowSec + 3600 })).toBeNull();

    // Challenge token roundtrip & tamper check
    const challenge = await signChallengeToken(
      { otpId: "otp-1", userId: "user-test-1", role: "MUFTI_SANI", tab: "MUFTI" },
      { nowSec, ttlSec: 300 }
    );
    const verifiedChallenge = await verifyChallengeToken(challenge, {
      nowSec: nowSec + 100,
    });
    expect(verifiedChallenge).toMatchObject({
      otpId: "otp-1",
      userId: "user-test-1",
      role: "MUFTI_SANI",
      tab: "MUFTI",
    });
    expect(
      await verifyChallengeToken(challenge, { nowSec: nowSec + 301 })
    ).toBeNull();

    // Cookie option security flags
    const prodOpts = buildSessionCookieOptions({ isProd: true });
    expect(prodOpts).toMatchObject({
      name: SESSION_COOKIE_NAME,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: true,
    });
    expect(prodOpts.maxAge).toBeGreaterThan(0);

    const clearedOpts = buildClearedCookieOptions({ isProd: true });
    expect(clearedOpts.maxAge).toBe(0);
    expect(clearedOpts.httpOnly).toBe(true);
  });

  // --------------------------------------------------------------------------
  // Suite 8C: Complete 7 x 4 RBAC Portal Matrix & Edge Middleware Enforcement
  // --------------------------------------------------------------------------
  it("Suite 8C: enforces strict 7x4 RBAC portal isolation & Edge middleware redirects", async () => {
    let authorizedCount = 0;
    let deniedCount = 0;

    for (const role of ALL_SCHEMA_ROLES) {
      const ownPortal = getPortalPathForRole(role);
      expect(ownPortal).not.toBeNull();

      for (const prefix of PROTECTED_PORTAL_PREFIXES) {
        const allowed = isRoleAuthorizedForPath(role, prefix);
        if (prefix === ownPortal) {
          expect(allowed).toBe(true);
          authorizedCount++;
        } else {
          expect(allowed).toBe(false);
          deniedCount++;
        }
      }

      // Exactly 1 matching login tab per role
      let tabMatches = 0;
      for (const tab of LOGIN_TABS) {
        if (isRoleAllowedForTab(role, tab.key)) tabMatches++;
      }
      expect(tabMatches).toBe(1);
    }

    expect(authorizedCount).toBe(7);
    expect(deniedCount).toBe(21);

    // Unauthenticated & unknown roles denied everywhere
    for (const prefix of PROTECTED_PORTAL_PREFIXES) {
      expect(isRoleAuthorizedForPath(null, prefix)).toBe(false);
      expect(isRoleAuthorizedForPath(undefined, prefix)).toBe(false);
      expect(isRoleAuthorizedForPath("UNKNOWN_ROLE", prefix)).toBe(false);
    }
    expect(getPortalPathForRole("UNKNOWN_ROLE")).toBeNull();

    // Open redirect guard
    expect(resolveSafeNextRedirect("https://evil.com", "GUARDIAN")).toBe(
      "/portal/guardian"
    );
    expect(resolveSafeNextRedirect("//evil.com", "GUARDIAN")).toBe(
      "/portal/guardian"
    );
    expect(resolveSafeNextRedirect("/portal/admin", "GUARDIAN")).toBe(
      "/portal/guardian"
    );
    expect(
      resolveSafeNextRedirect("/portal/mufti/drafts", "CHIEF_MUFTI")
    ).toBe("/portal/mufti/drafts");

    // Live Edge middleware function assertions
    const unauthReq = new NextRequest("http://localhost:3000/portal/admin");
    const unauthRes = await middleware(unauthReq);
    expect(unauthRes.status).toBe(307);
    expect(unauthRes.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fportal%2Fadmin"
    );

    const guardianToken = await signSessionToken({
      userId: "g-1",
      role: "GUARDIAN",
      portalPath: "/portal/guardian",
      nameBn: "অভিভাবক",
      maskedPhone: "+880 1811-XXXXXX",
    });

    // Guardian trying to access /portal/mufti -> redirected to /portal/guardian
    const crossRoleReq = new NextRequest("http://localhost:3000/portal/mufti", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${guardianToken}` },
    });
    const crossRoleRes = await middleware(crossRoleReq);
    expect(crossRoleRes.status).toBe(307);
    expect(crossRoleRes.headers.get("location")).toBe(
      "http://localhost:3000/portal/guardian"
    );

    // Guardian visiting /login -> redirected to /portal/guardian (ignores evil next)
    const loggedInLoginReq = new NextRequest(
      "http://localhost:3000/login?next=//evil.com",
      {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${guardianToken}` },
      }
    );
    const loggedInLoginRes = await middleware(loggedInLoginReq);
    expect(loggedInLoginRes.status).toBe(307);
    expect(loggedInLoginRes.headers.get("location")).toBe(
      "http://localhost:3000/portal/guardian"
    );

    // Guardian visiting /portal/guardian -> allowed through (no redirect)
    const validReq = new NextRequest("http://localhost:3000/portal/guardian", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${guardianToken}` },
    });
    const validRes = await middleware(validReq);
    expect(validRes.status).toBe(200);
    expect(validRes.headers.get("location")).toBeNull();
  });

  // --------------------------------------------------------------------------
  // Suite 8D: 2FA OTP Cryptography & State Machine Boundaries
  // --------------------------------------------------------------------------
  it("Suite 8D: validates OTP CSPRNG format, hash security, expiry, lockout & resend cooldown", () => {
    for (let i = 0; i < 25; i++) {
      expect(generateNumericOtp()).toMatch(/^\d{6}$/);
    }

    const code = "482916";
    const h1 = hashOtp(code);
    const h2 = hashOtp(code);
    expect(h1).toMatch(/^sha256\$[0-9a-f]{16}\$[0-9a-f]{64}$/);
    expect(h1).not.toContain(code);
    expect(h1).not.toBe(h2);
    expect(verifyOtpHash(code, h1)).toBe(true);
    expect(verifyOtpHash("482917", h1)).toBe(false);

    const now = new Date(1_780_000_000_000);
    const futureExp = new Date(now.getTime() + 60_000);
    const pastExp = new Date(now.getTime() - 1000);

    expect(isOtpExpired(futureExp, now)).toBe(false);
    expect(isOtpExpired(now, now)).toBe(true);
    expect(isOtpExpired(pastExp, now)).toBe(true);
    expect(isOtpLockedOut(OTP_MAX_ATTEMPTS - 1)).toBe(false);
    expect(isOtpLockedOut(OTP_MAX_ATTEMPTS)).toBe(true);

    expect(
      evaluateOtpState({
        code,
        storedHash: h1,
        expiresAt: futureExp,
        used: false,
        failedAttempts: 0,
        now,
      })
    ).toEqual({ valid: true });

    expect(
      evaluateOtpState({
        code,
        storedHash: h1,
        expiresAt: futureExp,
        used: true,
        failedAttempts: 0,
        now,
      })
    ).toEqual({ valid: false, reason: "USED" });

    expect(
      evaluateOtpState({
        code,
        storedHash: h1,
        expiresAt: futureExp,
        used: false,
        failedAttempts: 5,
        now,
      })
    ).toEqual({ valid: false, reason: "LOCKED_OUT" });

    expect(
      evaluateOtpState({
        code,
        storedHash: h1,
        expiresAt: pastExp,
        used: false,
        failedAttempts: 0,
        now,
      })
    ).toEqual({ valid: false, reason: "EXPIRED" });

    expect(
      evaluateOtpState({
        code: "111111",
        storedHash: h1,
        expiresAt: futureExp,
        used: false,
        failedAttempts: 0,
        now,
      })
    ).toEqual({ valid: false, reason: "MISMATCH" });

    // Resend cooldown 59s vs 60s
    const lastSent59 = new Date(
      now.getTime() - (OTP_RESEND_COOLDOWN_SECONDS - 1) * 1000
    );
    expect(canResendOtp(lastSent59, now)).toEqual({
      allowed: false,
      waitSeconds: 1,
    });
    const lastSent60 = new Date(
      now.getTime() - OTP_RESEND_COOLDOWN_SECONDS * 1000
    );
    expect(canResendOtp(lastSent60, now)).toEqual({
      allowed: true,
      waitSeconds: 0,
    });

    // Never leak OTP hint in production
    expect(getSandboxOtpHint("482916", "production")).toBeUndefined();
    expect(getSandboxOtpHint("482916", "test")).toBe("482916");
  });

  // --------------------------------------------------------------------------
  // Suite 8E: Live Neon PostgreSQL 2FA Auth Lifecycle & Replay / Lockout Defense
  // --------------------------------------------------------------------------
  it("Suite 8E: executes full Neon 2FA lifecycle (login -> resend 429 -> verify -> replay 401 -> me -> logout -> lockout)", async () => {
    resetAuthRateLimits();
    const guardianPassword = "TestGuardian@2026!";
    const muftiPassword = "TestMufti@2026!";

    const [testGuardian, testMufti] = await Promise.all([
      prisma.user.create({
        data: {
          name: `TEST-Guardian-${suffix4}`,
          phone: guardianPhone,
          email: `test-guardian-${suffix4}@example.com`,
          passwordHash: hashPassword(guardianPassword),
          role: "GUARDIAN",
          is2faEnabled: true,
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          staffId: muftiStaffId,
          name: `TEST-Mufti-${suffix4}`,
          phone: muftiPhone,
          email: muftiEmail,
          passwordHash: hashPassword(muftiPassword),
          role: "CHIEF_MUFTI",
          is2faEnabled: true,
          isActive: true,
        },
      }),
    ]);
    createdUserIds.push(testGuardian.id, testMufti.id);

    // 1. Guardian Step 1 Login with local phone format
    const localGuardianPhone = guardianPhone.replace("+880", "0");
    const loginRes = await loginRoute(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.1.10",
        },
        body: JSON.stringify({
          roleTab: "GUARDIAN",
          identifier: localGuardianPhone,
          password: guardianPassword,
        }),
      })
    );
    expect(loginRes.status).toBe(200);
    const loginJson = (await loginRes.json()) as {
      ok: boolean;
      challengeToken: string;
      resendAfterSec: number;
      maskedPhone: string;
      sandboxOtpHint?: string;
    };
    expect(loginJson.ok).toBe(true);
    expect(loginJson.challengeToken).toBeTruthy();
    expect(loginJson.resendAfterSec).toBe(OTP_RESEND_COOLDOWN_SECONDS);
    expect(loginJson.maskedPhone).toContain("X");
    expect(loginJson.maskedPhone).not.toBe(guardianPhone);
    expect(loginJson.sandboxOtpHint).toMatch(/^\d{6}$/);

    // Verify OTP stored HASHED (never plaintext) in Neon + SmsLog created
    const otpDbRow = await prisma.otpCode.findFirst({
      where: { userId: testGuardian.id, used: false },
      orderBy: { createdAt: "desc" },
    });
    expect(otpDbRow).not.toBeNull();
    createdOtpIds.push(otpDbRow!.id);
    expect(otpDbRow!.codeHash).toMatch(/^sha256\$/);
    expect(otpDbRow!.codeHash).not.toContain(loginJson.sandboxOtpHint!);

    const smsRow = await prisma.smsLog.findFirst({
      where: { phone: guardianPhone, category: "LOGIN_OTP" },
      orderBy: { createdAt: "desc" },
    });
    expect(smsRow).not.toBeNull();

    // 2. Immediate Resend OTP (< 60s) -> 429 with Retry-After
    const resendRes = await resendOtpRoute(
      new NextRequest("http://localhost:3000/api/auth/resend-otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeToken: loginJson.challengeToken }),
      })
    );
    expect(resendRes.status).toBe(429);
    expect(Number(resendRes.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);

    // 3. Wrong OTP attempt -> 401 and OTP stays unused
    const wrongOtp =
      loginJson.sandboxOtpHint === "999999" ? "000000" : "999999";
    const badVerifyRes = await verifyOtpRoute(
      new NextRequest("http://localhost:3000/api/auth/verify-otp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.1.10",
        },
        body: JSON.stringify({
          challengeToken: loginJson.challengeToken,
          otp: wrongOtp,
        }),
      })
    );
    expect(badVerifyRes.status).toBe(401);

    // 4. Valid OTP (using Bangla numerals!) + tampered cross-portal `next` -> 200 & redirects strictly to /portal/guardian
    const bnOtp = loginJson.sandboxOtpHint!.replace(/[0-9]/g, (d) =>
      "০১২৩৪৫৬৭৮৯"[Number(d)]
    );
    const verifyRes = await verifyOtpRoute(
      new NextRequest("http://localhost:3000/api/auth/verify-otp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.1.10",
        },
        body: JSON.stringify({
          challengeToken: loginJson.challengeToken,
          otp: bnOtp,
          next: "/portal/admin",
        }),
      })
    );
    expect(verifyRes.status).toBe(200);
    const verifyJson = (await verifyRes.json()) as {
      ok: boolean;
      redirectTo: string;
      user: Record<string, unknown>;
    };
    expect(verifyJson.ok).toBe(true);
    expect(verifyJson.redirectTo).toBe("/portal/guardian");
    expect(verifyJson.user.role).toBe("GUARDIAN");
    expect(verifyJson.user).not.toHaveProperty("passwordHash");

    const setCookieHeader = verifyRes.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookieHeader.toLowerCase()).toContain("httponly");
    expect(setCookieHeader.toLowerCase()).toContain("samesite=lax");

    const usedOtpDbRow = await prisma.otpCode.findUnique({
      where: { id: otpDbRow!.id },
      select: { used: true },
    });
    expect(usedOtpDbRow?.used).toBe(true);

    // 5. Replay attack with already-used OTP -> 401
    const replayRes = await verifyOtpRoute(
      new NextRequest("http://localhost:3000/api/auth/verify-otp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.1.11",
        },
        body: JSON.stringify({
          challengeToken: loginJson.challengeToken,
          otp: loginJson.sandboxOtpHint,
        }),
      })
    );
    expect(replayRes.status).toBe(401);

    // 6. GET /api/auth/me with valid cookie vs missing/tampered cookie
    const cookiePair = setCookieHeader.split(";")[0];
    const meValidRes = await meRoute(
      new NextRequest("http://localhost:3000/api/auth/me", {
        headers: { cookie: cookiePair },
      })
    );
    expect(meValidRes.status).toBe(200);
    const meJson = (await meValidRes.json()) as {
      ok: boolean;
      user: Record<string, unknown>;
    };
    expect(meJson.ok).toBe(true);
    expect(meJson.user.portalPath).toBe("/portal/guardian");
    expect(meJson.user).not.toHaveProperty("passwordHash");

    const liveSecrets = [
      testGuardian.passwordHash,
      guardianPassword,
      guardianPhone,
      otpDbRow!.codeHash,
      process.env.AUTH_SECRET ?? "",
      "jamia-madrasa-dev-session-secret-key-2026-hmac",
    ];
    expect(containsForbiddenSecret(loginJson, liveSecrets)).toBe(false);
    expect(containsForbiddenSecret(verifyJson, liveSecrets)).toBe(false);
    expect(containsForbiddenSecret(meJson, liveSecrets)).toBe(false);

    const meNoCookie = await meRoute(
      new NextRequest("http://localhost:3000/api/auth/me")
    );
    expect(meNoCookie.status).toBe(401);

    const meTamperedCookie = await meRoute(
      new NextRequest("http://localhost:3000/api/auth/me", {
        headers: { cookie: `${cookiePair}tampered` },
      })
    );
    expect(meTamperedCookie.status).toBe(401);

    // 7. POST /api/auth/logout clears session cookie
    const logoutRes = await logoutRoute(
      new NextRequest("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: { cookie: cookiePair },
      })
    );
    expect(logoutRes.status).toBe(200);
    const logoutSetCookie = logoutRes.headers.get("set-cookie") ?? "";
    expect(logoutSetCookie).toContain(`${SESSION_COOKIE_NAME}=;`);
    expect(logoutSetCookie.toLowerCase()).toContain("max-age=0");

    // 8. Chief Mufti Staff ID login + 5 failed OTP attempts lockout
    const muftiLoginRes = await loginRoute(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.2.10",
        },
        body: JSON.stringify({
          roleTab: "MUFTI",
          identifier: muftiStaffId.toLowerCase(),
          password: muftiPassword,
        }),
      })
    );
    expect(muftiLoginRes.status).toBe(200);
    const muftiLoginJson = (await muftiLoginRes.json()) as {
      challengeToken: string;
      sandboxOtpHint: string;
    };

    const muftiOtpRow = await prisma.otpCode.findFirst({
      where: { userId: testMufti.id, used: false },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    expect(muftiOtpRow).not.toBeNull();
    createdOtpIds.push(muftiOtpRow!.id);

    const wrongMuftiOtp =
      muftiLoginJson.sandboxOtpHint === "111111" ? "222222" : "111111";
    for (let attempt = 1; attempt <= OTP_MAX_ATTEMPTS; attempt++) {
      const failRes = await verifyOtpRoute(
        new NextRequest("http://localhost:3000/api/auth/verify-otp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": "10.88.2.10",
          },
          body: JSON.stringify({
            challengeToken: muftiLoginJson.challengeToken,
            otp: wrongMuftiOtp,
          }),
        })
      );
      expect(failRes.status).toBe(401);
    }

    // 6th attempt even with valid OTP MUST fail because OTP is locked out
    const lockedRes = await verifyOtpRoute(
      new NextRequest("http://localhost:3000/api/auth/verify-otp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.2.10",
        },
        body: JSON.stringify({
          challengeToken: muftiLoginJson.challengeToken,
          otp: muftiLoginJson.sandboxOtpHint,
        }),
      })
    );
    expect(lockedRes.status).toBe(401);
  }, 180_000);

  // --------------------------------------------------------------------------
  // Suite 8F: Anti-Enumeration, Brute-Force 429 & Zero-Secret Leak Audit
  // --------------------------------------------------------------------------
  it("Suite 8F: enforces anti-enumeration, brute-force 429 lockout & zero secret leaks", async () => {
    resetAuthRateLimits();
    const rateUserPass = "RateTest@2026!";
    const ratePhone = `+880169985${suffix4}`;
    createdPhones.push(ratePhone);
    trackedAuditTargets.push(ratePhone);

    const rateUser = await prisma.user.create({
      data: {
        name: `TEST-Rate-${suffix4}`,
        phone: ratePhone,
        passwordHash: hashPassword(rateUserPass),
        role: "HIFZ_USTAD",
        is2faEnabled: true,
        isActive: true,
      },
    });
    createdUserIds.push(rateUser.id);

    // 1. Anti-enumeration: identical 401 + error across wrong user, wrong password, wrong tab
    const missingUserRes = await loginRoute(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.9.1",
        },
        body: JSON.stringify({
          roleTab: "USTAD",
          identifier: "+8801700000000",
          password: "SomePassword123",
        }),
      })
    );
    const wrongPassRes = await loginRoute(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.9.2",
        },
        body: JSON.stringify({
          roleTab: "USTAD",
          identifier: ratePhone,
          password: "WrongPassword999",
        }),
      })
    );
    const wrongTabRes = await loginRoute(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.9.3",
        },
        body: JSON.stringify({
          roleTab: "GUARDIAN",
          identifier: ratePhone,
          password: rateUserPass,
        }),
      })
    );

    expect(missingUserRes.status).toBe(401);
    expect(wrongPassRes.status).toBe(401);
    expect(wrongTabRes.status).toBe(401);

    const err1 = ((await missingUserRes.json()) as { error: string }).error;
    const err2 = ((await wrongPassRes.json()) as { error: string }).error;
    const err3 = ((await wrongTabRes.json()) as { error: string }).error;
    expect(err1).toBe(err2);
    expect(err2).toBe(err3);

    // 2. Brute-force > AUTH_RATE_LIMIT_MAX failures -> 429 with Retry-After
    for (let i = 0; i < AUTH_RATE_LIMIT_MAX; i++) {
      const attempt = await loginRoute(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": "10.88.9.99",
          },
          body: JSON.stringify({
            roleTab: "USTAD",
            identifier: ratePhone,
            password: "BruteForceWrongPassword",
          }),
        })
      );
      expect(attempt.status).toBe(401);
    }

    const throttled = await loginRoute(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.88.9.99",
        },
        body: JSON.stringify({
          roleTab: "USTAD",
          identifier: ratePhone,
          password: rateUserPass,
        }),
      })
    );
    expect(throttled.status).toBe(429);
    expect(Number(throttled.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);

    // 3. Zero-secret leak audit on DTO serializer & auth response payloads
    const dto = serializeSessionUser({
      id: rateUser.id,
      name: rateUser.name,
      phone: rateUser.phone,
      email: "ustad@jamiamadrasa.edu.bd",
      staffId: "TEST-STF-99",
      role: "HIFZ_USTAD",
      passwordHash: rateUser.passwordHash,
    });
    const secretStrings = [
      rateUser.passwordHash,
      ratePhone,
      process.env.AUTH_SECRET ?? "",
      "jamia-madrasa-dev-session-secret-key-2026-hmac",
    ];
    expect(containsForbiddenSecret(dto, secretStrings)).toBe(false);

    resetAuthRateLimits();
  }, 120_000);

  it("Suite 8G: retries transient Neon socket/cold-start errors (P1017/P1001/P2024) via withDbRetry and fails fast on non-transient errors", async () => {
    expect(isTransientDbError({ code: "P1017" })).toBe(true);
    expect(isTransientDbError({ code: "P1001" })).toBe(true);
    expect(isTransientDbError({ code: "P2024" })).toBe(true);
    expect(isTransientDbError({ code: "ECONNRESET" })).toBe(true);
    expect(
      isTransientDbError(new Error("Server has closed the connection."))
    ).toBe(true);
    expect(
      isTransientDbError(
        new Error(
          "An existing connection was forcibly closed by the remote host."
        )
      )
    ).toBe(true);
    expect(
      isTransientDbError(
        new Error("Timed out fetching a new connection from the connection pool")
      )
    ).toBe(true);
    expect(isTransientDbError({ code: "P2002" })).toBe(false);
    expect(isTransientDbError(new Error("Invalid input"))).toBe(false);

    const safeLog = formatSafeDbErrorLog(
      Object.assign(
        new Error(
          "Can't reach database at postgresql://user:supersecret@ep-host.neon.tech/neondb"
        ),
        { code: "P1001" }
      )
    );
    expect(safeLog.code).toBe("P1001");
    expect(safeLog.message).not.toContain("supersecret");
    expect(safeLog.message).toContain("[REDACTED_DB_URL]");

    const connectSpy = vi.spyOn(prisma, "$connect").mockResolvedValue(undefined);
    try {
      // 1. Succeeds after 1 retry on P1017 (closed Neon socket)
      let p1017Attempts = 0;
      const p1017Started = Date.now();
      const res1017 = await withDbRetry(async () => {
        p1017Attempts += 1;
        if (p1017Attempts === 1) {
          throw Object.assign(new Error("Server has closed the connection"), {
            code: "P1017",
          });
        }
        return "reconnected-ok";
      });
      expect(res1017).toBe("reconnected-ok");
      expect(p1017Attempts).toBe(2);
      expect(connectSpy).toHaveBeenCalledTimes(1);
      expect(Date.now() - p1017Started).toBeGreaterThanOrEqual(350);

      // 2. Succeeds after 1 retry on P1001 (Neon compute wake-up)
      connectSpy.mockClear();
      let p1001Attempts = 0;
      const res1001 = await withDbRetry(async () => {
        p1001Attempts += 1;
        if (p1001Attempts === 1) {
          throw Object.assign(new Error("Can't reach database server"), {
            code: "P1001",
          });
        }
        return { recovered: true };
      });
      expect(res1001).toEqual({ recovered: true });
      expect(p1001Attempts).toBe(2);
      expect(connectSpy).toHaveBeenCalledTimes(1);

      // 3. Non-transient Prisma constraint (P2002) fails immediately WITHOUT retry or $connect
      connectSpy.mockClear();
      let constraintAttempts = 0;
      await expect(
        withDbRetry(async () => {
          constraintAttempts += 1;
          throw Object.assign(new Error("Unique constraint failed"), {
            code: "P2002",
          });
        })
      ).rejects.toMatchObject({ code: "P2002" });
      expect(constraintAttempts).toBe(1);
      expect(connectSpy).not.toHaveBeenCalled();

      // 4. Generic validation error fails immediately WITHOUT retry
      let validationAttempts = 0;
      await expect(
        withDbRetry(async () => {
          validationAttempts += 1;
          throw new Error("Validation error");
        })
      ).rejects.toThrow("Validation error");
      expect(validationAttempts).toBe(1);
      expect(connectSpy).not.toHaveBeenCalled();
    } finally {
      connectSpy.mockRestore();
    }
  });
});
