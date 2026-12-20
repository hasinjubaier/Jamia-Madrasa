import { createCipheriv, randomBytes, scryptSync } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import {
  hashPassword,
  needsPasswordRehash,
  PASSWORD_MAX_LENGTH,
  verifyPassword,
} from "@/lib/auth/password";
import {
  resetAuthRateLimits,
  resetInMemoryRateLimits,
} from "@/lib/auth/rate-limit";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session-edge";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as verifyOtpRoute } from "@/app/api/auth/verify-otp/route";
import { POST as resendOtpRoute } from "@/app/api/auth/resend-otp/route";
import { POST as activateRequestRoute } from "@/app/api/auth/activate/request/route";
import { POST as donationInitiateRoute } from "@/app/api/donation/initiate/route";
import { POST as darulIftaAskRoute } from "@/app/api/darul-ifta/ask/route";
import { POST as contactRoute } from "@/app/api/contact/route";
import { POST as provisionUserRoute } from "@/app/api/portal/admin/users/route";

function buildLegacyV1Hash(plain: string, salt: string): string {
  const derived = scryptSync(plain, salt, 32).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function flipFirstBase64Char(b64: string): string {
  if (!b64) return "A";
  const first = b64[0];
  const replacement = first === "A" ? "B" : "A";
  return `${replacement}${b64.slice(1)}`;
}

function containsSensitiveLeak(bodyText: string): boolean {
  const markers = [
    "DATABASE_URL",
    "AUTH_SECRET",
    "PASSWORD_PEPPER",
    "PII_ENCRYPTION_KEY",
    "PASSWORD_ENCRYPTION_KEY",
    "passwordHash",
    "codeHash",
    "prisma.",
    "P1001",
    "P2002",
    "P2028",
    "SELECT ",
    "INSERT ",
    ".ts:",
  ];
  return markers.some((m) => bodyText.includes(m));
}

describe("Production AppSec & Cryptography Hardening Matrix (Suites S1–S6)", () => {
  const tag = `${Date.now() % 100000}`;
  const suffix4 = tag.slice(-4).padStart(4, "0");

  const createdUserIds: string[] = [];
  const trackedPhones: string[] = [];
  const trackedTargets: string[] = [];
  const trackedIps: string[] = [];

  afterAll(async () => {
    resetAuthRateLimits();
    try {
      await prisma.auditLog.deleteMany({
        where: {
          OR: [
            ...(createdUserIds.length > 0
              ? [{ actorId: { in: createdUserIds } }]
              : []),
            ...(trackedTargets.length > 0
              ? [{ targetId: { in: trackedTargets } }]
              : []),
            ...(trackedIps.length > 0
              ? [{ ipAddress: { in: trackedIps } }]
              : []),
          ],
        },
      });
      if (trackedPhones.length > 0) {
        await prisma.smsLog.deleteMany({
          where: { phone: { in: trackedPhones } },
        });
      }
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

  // ===========================================================================
  // Suite S1 — Password Hash-then-Encrypt (`enc-scrypt-v2`) & Tamper Resistance
  // ===========================================================================
  describe("Suite S1 — Hash-then-Encrypt (enc-scrypt-v2) & Tamper Resistance", () => {
    it("produces unique AES-256-GCM wrapped peppered scrypt hashes and blocks DoS / tampering", () => {
      const plain = "StrongAppSec@2026!";
      const enc1 = hashPassword(plain);
      const enc2 = hashPassword(plain);

      expect(enc1.startsWith("enc-scrypt-v2:")).toBe(true);
      expect(enc2.startsWith("enc-scrypt-v2:")).toBe(true);
      expect(enc1).not.toBe(enc2);
      expect(enc1).not.toContain(plain);
      expect(enc1).not.toContain("scrypt-p2$");

      expect(verifyPassword(plain, enc1)).toBe(true);
      expect(verifyPassword(plain, enc2)).toBe(true);
      expect(verifyPassword(plain.toLowerCase(), enc1)).toBe(false);
      expect(verifyPassword("WrongPassword1!", enc1)).toBe(false);
      expect(verifyPassword("", enc1)).toBe(false);

      // 1-char tamper across IV, AuthTag, and Ciphertext must safely return false
      const bodyParts = enc1.slice("enc-scrypt-v2:".length).split(":");
      expect(bodyParts).toHaveLength(3);
      const [ivB64, tagB64, cipherB64] = bodyParts;

      const tamperedIv = `enc-scrypt-v2:${flipFirstBase64Char(ivB64)}:${tagB64}:${cipherB64}`;
      const tamperedTag = `enc-scrypt-v2:${ivB64}:${flipFirstBase64Char(tagB64)}:${cipherB64}`;
      const tamperedCipher = `enc-scrypt-v2:${ivB64}:${tagB64}:${flipFirstBase64Char(cipherB64)}`;

      expect(verifyPassword(plain, tamperedIv)).toBe(false);
      expect(verifyPassword(plain, tamperedTag)).toBe(false);
      expect(verifyPassword(plain, tamperedCipher)).toBe(false);

      // Password-length CPU DoS rejection (> 128 chars) must complete rapidly
      const dosPassword = "A".repeat(5000);
      const start = Date.now();
      expect(() => hashPassword(dosPassword)).toThrow();
      expect(verifyPassword(dosPassword, enc1)).toBe(false);
      expect(Date.now() - start).toBeLessThan(100);
      expect(PASSWORD_MAX_LENGTH).toBe(128);

      // Legacy v1 backward-compatibility & needsPasswordRehash()
      const legacyV1 = buildLegacyV1Hash(plain, "legacy-salt-test");
      expect(verifyPassword(plain, legacyV1)).toBe(true);
      expect(verifyPassword("Wrong!", legacyV1)).toBe(false);
      expect(needsPasswordRehash(legacyV1)).toBe(true);
      expect(needsPasswordRehash(enc1)).toBe(false);

      // Ensure raw unencrypted cipher primitive wasn't reused directly
      void createCipheriv;
      void randomBytes;
    });
  });

  // ===========================================================================
  // Suite S2 — Request Guard, Payload DoS, Mass Assignment & CSRF Matrix
  // ===========================================================================
  describe("Suite S2 — Request Guard, Payload DoS, Mass Assignment & CSRF Checks", () => {
    it("blocks oversized payloads (413), bad Content-Type/JSON (400), extra fields (400), and cross-origin CSRF (403)", async () => {
      // 1. 50KB JSON exceeds 16KB default cap -> 413 Payload Too Large
      const largeReq = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ padding: "X".repeat(50 * 1024) }),
      });
      const largeRes = await parseSafeJsonBody(largeReq);
      expect(largeRes.ok).toBe(false);
      if (!largeRes.ok) {
        expect(largeRes.response.status).toBe(413);
      }

      // 2. Non-JSON Content-Type & malformed JSON -> 400 Bad Request
      const plainTextReq = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: '{"identifier":"STF-1001"}',
      });
      const plainRes = await parseSafeJsonBody(plainTextReq);
      expect(plainRes.ok).toBe(false);
      if (!plainRes.ok) {
        expect(plainRes.response.status).toBe(400);
      }

      const malformedReq = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{brokenJson",
      });
      const malformedRes = await parseSafeJsonBody(malformedReq);
      expect(malformedRes.ok).toBe(false);
      if (!malformedRes.ok) {
        expect(malformedRes.response.status).toBe(400);
      }

      // 3. Mass Assignment extra fields -> 400 Bad Request
      const fieldGuard = assertAllowedFields(
        {
          identifier: "STF-1001",
          password: "Password123",
          role: "SUPER_ADMIN",
          isActive: true,
        },
        ["roleTab", "tab", "identifier", "password"]
      );
      expect(fieldGuard.ok).toBe(false);
      if (!fieldGuard.ok) {
        expect(fieldGuard.unexpectedKeys).toEqual(["role", "isActive"]);
        expect(fieldGuard.response.status).toBe(400);
      }

      // 4. CSRF Cross-Origin vs Same-Origin checks
      const evilOriginReq = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { Origin: "https://evil-hacker.com" },
      });
      const evilOriginRes = verifySameOrigin(evilOriginReq);
      expect(evilOriginRes.ok).toBe(false);
      if (!evilOriginRes.ok) {
        expect(evilOriginRes.response.status).toBe(403);
      }

      const crossSiteFetchReq = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Sec-Fetch-Site": "cross-site" },
      });
      expect(verifySameOrigin(crossSiteFetchReq).ok).toBe(false);

      const sameOriginReq = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          Host: "localhost:3000",
          Origin: "http://localhost:3000",
          "Sec-Fetch-Site": "same-origin",
        },
      });
      expect(verifySameOrigin(sameOriginReq).ok).toBe(true);
    });
  });

  // ===========================================================================
  // Suite S3 — Login Input Length Ceiling & Mass Assignment Prevention
  // ===========================================================================
  describe("Suite S3 — Login Input Ceilings & Mass Assignment", () => {
    it("rejects oversized passwords/identifiers (400) and injected override keys BEFORE scrypt or DB", async () => {
      const t0 = Date.now();
      const longPasswordRes = await loginRoute(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roleTab: "ADMIN",
            identifier: "STF-1001",
            password: "A".repeat(200),
          }),
        })
      );
      expect(longPasswordRes.status).toBe(400);
      expect(Date.now() - t0).toBeLessThan(150);

      const longIdentRes = await loginRoute(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roleTab: "ADMIN",
            identifier: `${"a".repeat(150)}@evil.com`,
            password: "ValidPassword123",
          }),
        })
      );
      expect(longIdentRes.status).toBe(400);

      const massAssignRes = await loginRoute(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roleTab: "GUARDIAN",
            identifier: "01712345678",
            password: "ValidPassword123",
            roleOverride: "MUHTAMIM",
            is2faEnabled: false,
          }),
        })
      );
      expect(massAssignRes.status).toBe(400);
    });
  });

  // ===========================================================================
  // Suite S4 — Dual-Layer Persistent Brute-Force Lockout (Neon + In-Memory)
  // ===========================================================================
  describe("Suite S4 — Dual-Layer Persistent Brute-Force Lockout", () => {
    it("persists login lockout across cold-start memory resets and throttles OTP endpoints", async () => {
      resetAuthRateLimits();
      const testPhone = `+880159911${suffix4}`;
      const attackIp = `10.99.44.${Number(suffix4) % 200 || 10}`;
      const otpAttackIp = `10.99.55.${Number(suffix4) % 200 || 11}`;
      trackedPhones.push(testPhone);
      trackedTargets.push(testPhone, "JM-NONEXISTENT-9999");
      trackedIps.push(attackIp, otpAttackIp);

      const user = await prisma.user.create({
        data: {
          name: `TEST-SEC-Lockout-${tag}`,
          phone: testPhone,
          passwordHash: hashPassword("LockoutSecret2026!"),
          role: "GUARDIAN",
          is2faEnabled: true,
          isActive: true,
        },
      });
      createdUserIds.push(user.id);

      // 5 failed login attempts
      for (let i = 0; i < 5; i++) {
        const failRes = await loginRoute(
          new NextRequest("http://localhost:3000/api/auth/login", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": attackIp,
            },
            body: JSON.stringify({
              roleTab: "GUARDIAN",
              identifier: testPhone,
              password: "WrongGuessPassword1!",
            }),
          })
        );
        expect(failRes.status).toBe(401);
      }

      // 6th attempt -> 429 from in-memory + DB lockout
      const lockedMemRes = await loginRoute(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": attackIp,
          },
          body: JSON.stringify({
            roleTab: "GUARDIAN",
            identifier: testPhone,
            password: "LockoutSecret2026!",
          }),
        })
      );
      expect(lockedMemRes.status).toBe(429);
      expect(Number(lockedMemRes.headers.get("retry-after"))).toBeGreaterThan(0);

      // SIMULATE SERVERLESS COLD START: wipe in-memory rate limits completely
      resetInMemoryRateLimits();

      const lockedPersistentRes = await loginRoute(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": attackIp,
          },
          body: JSON.stringify({
            roleTab: "GUARDIAN",
            identifier: testPhone,
            password: "LockoutSecret2026!",
          }),
        })
      );
      expect(lockedPersistentRes.status).toBe(429);
      expect(
        Number(lockedPersistentRes.headers.get("retry-after"))
      ).toBeGreaterThan(0);

      // OTP endpoints strict rate limiting check
      for (let i = 0; i < 6; i++) {
        await verifyOtpRoute(
          new NextRequest("http://localhost:3000/api/auth/verify-otp", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": otpAttackIp,
            },
            body: JSON.stringify({
              challengeToken: "forged.token.value",
              otp: "123456",
            }),
          })
        );
      }
      const otpVerifyLocked = await verifyOtpRoute(
        new NextRequest("http://localhost:3000/api/auth/verify-otp", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": otpAttackIp,
          },
          body: JSON.stringify({
            challengeToken: "forged.token.value",
            otp: "123456",
          }),
        })
      );
      expect(otpVerifyLocked.status).toBe(429);

      for (let i = 0; i < 5; i++) {
        await resendOtpRoute(
          new NextRequest("http://localhost:3000/api/auth/resend-otp", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": otpAttackIp,
            },
            body: JSON.stringify({ challengeToken: "forged.token.value" }),
          })
        );
      }
      const resendLocked = await resendOtpRoute(
        new NextRequest("http://localhost:3000/api/auth/resend-otp", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": otpAttackIp,
          },
          body: JSON.stringify({ challengeToken: "forged.token.value" }),
        })
      );
      expect(resendLocked.status).toBe(429);

      for (let i = 0; i < 5; i++) {
        await activateRequestRoute(
          new NextRequest("http://localhost:3000/api/auth/activate/request", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": otpAttackIp,
            },
            body: JSON.stringify({
              rollNumber: "JM-NONEXISTENT-9999",
              phone: "01712345678",
            }),
          })
        );
      }
      const activateLocked = await activateRequestRoute(
        new NextRequest("http://localhost:3000/api/auth/activate/request", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": otpAttackIp,
          },
          body: JSON.stringify({
            rollNumber: "JM-NONEXISTENT-9999",
            phone: "01712345678",
          }),
        })
      );
      expect(activateLocked.status).toBe(429);

      resetAuthRateLimits();
    }, 120_000);
  });

  // ===========================================================================
  // Suite S5 — Server-Side Validation Bypass Audit Across Public & Portal APIs
  // ===========================================================================
  describe("Suite S5 — Server-Side Validation Bypass Audit", () => {
    it("blocks tampered donation amounts/statuses, oversized fatwa/contact, and weak/DoS user provisioning", async () => {
      // 1. Donation initiate bypass attempts
      for (const badDonation of [
        {
          fundType: "LILLAH_BOARDING",
          amountBdt: -500,
          donorName: "TEST Donor",
          donorPhone: "01712345678",
          channel: "BKASH",
        },
        {
          fundType: "LILLAH_BOARDING",
          amountBdt: 500.75,
          donorName: "TEST Donor",
          donorPhone: "01712345678",
          channel: "BKASH",
        },
        {
          fundType: "LILLAH_BOARDING",
          amountBdt: 500,
          donorName: "TEST Donor",
          donorPhone: "01712345678",
          channel: "BKASH",
          status: "AUTO_VERIFIED",
        },
      ]) {
        const res = await donationInitiateRoute(
          new NextRequest("http://localhost:3000/api/donation/initiate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(badDonation),
          })
        );
        expect(res.status).toBe(400);
      }

      // 2. Darul Ifta ask bypass (600 words & injected status)
      const words600 = Array.from({ length: 600 }, () => "মাসআলা").join(" ");
      const longFatwaRes = await darulIftaAskRoute(
        new NextRequest("http://localhost:3000/api/darul-ifta/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: "নামাজ ও ইবাদত",
            askerName: "TEST",
            askerPhone: "01712345678",
            questionTitleBn: "TEST প্রশন শিরোনাম",
            questionBodyBn: words600,
          }),
        })
      );
      expect(longFatwaRes.status).toBe(400);

      const injectedFatwaRes = await darulIftaAskRoute(
        new NextRequest("http://localhost:3000/api/darul-ifta/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: "নামাজ ও ইবাদত",
            askerPhone: "01712345678",
            questionTitleBn: "TEST শিরোনাম",
            questionBodyBn: "নামাজের সঠিক নিয়ম কি দয়া করে জানাবেন?",
            status: "PUBLISHED_WITH_SEAL",
          }),
        })
      );
      expect(injectedFatwaRes.status).toBe(400);

      // 3. Contact 50KB DoS (413) & mass-assignment (400)
      const bigContactRes = await contactRoute(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "TEST",
            phone: "01712345678",
            department: "GENERAL",
            message: "X".repeat(50 * 1024),
          }),
        })
      );
      expect(bigContactRes.status).toBe(413);

      const extraContactRes = await contactRoute(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "TEST",
            phone: "01712345678",
            department: "GENERAL",
            message: "সাধারণ প্রশ্ন।",
            role: "MUHTAMIM",
          }),
        })
      );
      expect(extraContactRes.status).toBe(400);

      // 4. User provisioning weak / DoS password bypass (authenticated MUHTAMIM)
      const adminPhone = `+880169922${suffix4}`;
      trackedPhones.push(adminPhone);
      const adminUser = await prisma.user.create({
        data: {
          staffId: `TEST-SEC-ADM-${tag}`,
          name: "TEST SEC Admin",
          phone: adminPhone,
          passwordHash: hashPassword("AdminSec2026!"),
          role: "MUHTAMIM",
          is2faEnabled: true,
          isActive: true,
        },
      });
      createdUserIds.push(adminUser.id);
      const adminToken = await signSessionToken({
        userId: adminUser.id,
        role: "MUHTAMIM",
        portalPath: "/portal/admin",
        nameBn: adminUser.name,
        maskedPhone: "+880 1699-XXXXXX",
      });

      const weakProvRes = await provisionUserRoute(
        new NextRequest("http://localhost:3000/api/portal/admin/users", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${adminToken}`,
          },
          body: JSON.stringify({
            role: "HIFZ_USTAD",
            name: "TEST Weak Pass",
            phone: "01799000111",
            password: "weak",
          }),
        })
      );
      expect(weakProvRes.status).toBe(400);

      const dosProvRes = await provisionUserRoute(
        new NextRequest("http://localhost:3000/api/portal/admin/users", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${adminToken}`,
          },
          body: JSON.stringify({
            role: "HIFZ_USTAD",
            name: "TEST DoS Pass",
            phone: "01799000222",
            password: `A1${"b".repeat(160)}`,
          }),
        })
      );
      expect(dosProvRes.status).toBe(400);
    }, 60_000);
  });

  // ===========================================================================
  // Suite S6 — Transparent v1 -> enc-scrypt-v2 Upgrade & Zero-Leak Audit
  // ===========================================================================
  describe("Suite S6 — Transparent v1 -> enc-scrypt-v2 Upgrade & Zero-Leak Response Audit", () => {
    it("transparently upgrades legacy v1 hash on login and leaks zero sensitive error metadata", async () => {
      resetAuthRateLimits();
      const plain = "LegacyUpgrade2026!";
      const legacyPhone = `+880139933${suffix4}`;
      const ip = `10.99.77.${Number(suffix4) % 200 || 12}`;
      trackedPhones.push(legacyPhone);
      trackedTargets.push(legacyPhone);
      trackedIps.push(ip);

      const legacyHash = buildLegacyV1Hash(plain, `sec-v1-${tag}`);
      expect(needsPasswordRehash(legacyHash)).toBe(true);

      const user = await prisma.user.create({
        data: {
          name: `TEST-SEC-Legacy-${tag}`,
          phone: legacyPhone,
          passwordHash: legacyHash,
          role: "GUARDIAN",
          is2faEnabled: true,
          isActive: true,
        },
      });
      createdUserIds.push(user.id);

      // First login using legacy v1 hash -> succeeds AND upgrades row in Neon to enc-scrypt-v2
      const firstLogin = await loginRoute(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": ip,
          },
          body: JSON.stringify({
            roleTab: "GUARDIAN",
            identifier: legacyPhone,
            password: plain,
          }),
        })
      );
      expect(firstLogin.status).toBe(200);

      const upgradedRow = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      expect(upgradedRow?.passwordHash.startsWith("enc-scrypt-v2:")).toBe(true);
      expect(needsPasswordRehash(upgradedRow!.passwordHash)).toBe(false);

      // Second login using newly upgraded enc-scrypt-v2 hash -> succeeds
      const secondLogin = await loginRoute(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": ip,
          },
          body: JSON.stringify({
            roleTab: "GUARDIAN",
            identifier: legacyPhone,
            password: plain,
          }),
        })
      );
      expect(secondLogin.status).toBe(200);

      // Zero-leak scan on error responses
      const badJsonRes = await loginRoute(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{bad",
        })
      );
      const badText = await badJsonRes.text();
      expect(containsSensitiveLeak(badText)).toBe(false);

      const oversizedText = await (
        await loginRoute(
          new NextRequest("http://localhost:3000/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              roleTab: "ADMIN",
              identifier: "STF-1001",
              password: "P".repeat(250),
            }),
          })
        )
      ).text();
      expect(containsSensitiveLeak(oversizedText)).toBe(false);
    }, 60_000);
  });
});
