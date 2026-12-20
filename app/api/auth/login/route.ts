import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog, withDbRetry } from "@/lib/prisma";
import {
  generateNumericOtp,
  getSandboxOtpHint,
  hashOtp,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_SECONDS,
} from "@/lib/auth/otp";
import {
  hashPassword,
  needsPasswordRehash,
  PASSWORD_MAX_LENGTH,
  verifyPassword,
} from "@/lib/auth/password";
import {
  checkPersistentLoginLockout,
  clearFailedAuthAttempts,
  recordPersistentLoginFailure,
} from "@/lib/auth/rate-limit";
import { isRoleAllowedForTab } from "@/lib/auth/rbac-rules";
import { signChallengeToken } from "@/lib/auth/session-edge";
import {
  assertAllowedFields,
  getSafeClientIp,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import {
  validateAuthIdentifier,
  validateLoginTab,
  validatePasswordInput,
} from "@/lib/validation/auth";
import { maskPhonePublic } from "@/lib/validation/donation";

const GENERIC_AUTH_ERROR =
  "মোবাইল/আইডি, রোল অথবা পাসওয়ার্ড সঠিক নয়। (Invalid credentials or role)";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "roleTab",
    "tab",
    "identifier",
    "password",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const record = bodyCheck.data;
  const roleTab = validateLoginTab(record.roleTab ?? record.tab);
  if (!roleTab) {
    return NextResponse.json(
      { error: "সঠিক লগইন রোল নির্বাচন করুন। (Select a valid login role)" },
      { status: 400 }
    );
  }

  // Strict length ceilings BEFORE any DB query or scrypt CPU execution
  if (typeof record.identifier !== "string") {
    return NextResponse.json(
      { error: "সঠিক মোবাইল নম্বর বা স্টাফ আইডি দিন।" },
      { status: 400 }
    );
  }
  const rawIdentifier = record.identifier.trim();
  if (rawIdentifier.length < 3 || rawIdentifier.length > 100) {
    return NextResponse.json(
      { error: "মোবাইল নম্বর বা আইডি ৩ থেকে ১০০ অক্ষরের মধ্যে হতে হবে।" },
      { status: 400 }
    );
  }

  if (
    typeof record.password !== "string" ||
    record.password.length === 0 ||
    record.password.includes("\x00") ||
    record.password.length > PASSWORD_MAX_LENGTH
  ) {
    return NextResponse.json(
      {
        error: `পাসওয়ার্ড ১ থেকে ${PASSWORD_MAX_LENGTH} অক্ষরের মধ্যে হতে হবে।`,
      },
      { status: 400 }
    );
  }

  const identCheck = validateAuthIdentifier(rawIdentifier);
  const passCheck = validatePasswordInput(record.password);
  const clientIp = getSafeClientIp(request);
  const rateKey = `login:${clientIp}:${identCheck.normalized || "invalid"}`;

  const limitCheck = await checkPersistentLoginLockout({
    identifier: identCheck.normalized || rawIdentifier.slice(0, 64),
    clientIp,
    rateKey,
  });

  if (!limitCheck.allowed) {
    return NextResponse.json(
      {
        error:
          "অতিরিক্ত ব্যর্থ প্রচেষ্টার কারণে সাময়িকভাবে লগইন স্থগিত আছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limitCheck.retryAfterSeconds) },
      }
    );
  }

  if (!identCheck.valid || !passCheck.valid) {
    await recordPersistentLoginFailure({
      rateKey,
      identifier: identCheck.normalized || rawIdentifier.slice(0, 64),
      clientIp,
      roleTab,
    });
    return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 401 });
  }

  try {
    const whereClause =
      identCheck.kind === "PHONE"
        ? { phone: identCheck.normalized }
        : identCheck.kind === "EMAIL"
          ? { email: identCheck.normalized }
          : {
              staffId: {
                equals: identCheck.normalized,
                mode: "insensitive" as const,
              },
            };

    const user = await withDbRetry(() =>
      prisma.user.findFirst({
        where: whereClause,
        select: {
          id: true,
          name: true,
          phone: true,
          role: true,
          passwordHash: true,
          isActive: true,
        },
      })
    );

    const passwordMatches =
      Boolean(user) &&
      Boolean(user?.isActive) &&
      verifyPassword(passCheck.value, user!.passwordHash);
    const roleMatchesTab =
      Boolean(user) && isRoleAllowedForTab(user!.role, roleTab);

    if (!user || !passwordMatches || !roleMatchesTab) {
      await recordPersistentLoginFailure({
        rateKey,
        identifier: identCheck.normalized,
        clientIp,
        roleTab,
      });

      return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 401 });
    }

    clearFailedAuthAttempts(rateKey);

    const rawOtp = generateNumericOtp();
    const codeHash = hashOtp(rawOtp);
    const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);
    const shouldRehash = needsPasswordRehash(user.passwordHash);
    const upgradedPasswordHash = shouldRehash
      ? hashPassword(passCheck.value)
      : undefined;

    const otpRow = await withDbRetry(() =>
      prisma.$transaction(async (tx) => {
        if (upgradedPasswordHash) {
          await tx.user.update({
            where: { id: user.id },
            data: { passwordHash: upgradedPasswordHash },
          });
        }

        await tx.otpCode.updateMany({
          where: { userId: user.id, used: false },
          data: { used: true },
        });

        const createdOtp = await tx.otpCode.create({
          data: {
            userId: user.id,
            codeHash,
            expiresAt,
            used: false,
          },
          select: { id: true },
        });

        await tx.smsLog.create({
          data: {
            phone: user.phone,
            category: "LOGIN_OTP",
            message: `জামিয়া মাদ্রাসা পোর্টাল লগইন ওটিপি কোড: ${rawOtp} (মেয়াদ ৫ মিনিট)। কোডটি কারো সাথে শেয়ার করবেন না।`,
            status: "DELIVERED",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "LOGIN_OTP_SENT",
            targetType: "OtpCode",
            targetId: createdOtp.id,
            ipAddress: clientIp,
            metadata: { roleTab, passwordRehashed: shouldRehash },
          },
        });

        return createdOtp;
      })
    );

    const challengeToken = await signChallengeToken({
      otpId: otpRow.id,
      userId: user.id,
      role: user.role,
      tab: roleTab,
    });

    const sandboxOtpHint = getSandboxOtpHint(rawOtp);

    return NextResponse.json(
      {
        ok: true,
        challengeToken,
        resendAfterSec: OTP_RESEND_COOLDOWN_SECONDS,
        maskedPhone: maskPhonePublic(user.phone),
        ...(sandboxOtpHint ? { sandboxOtpHint } : {}),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Auth login error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "লগইন সেবা সাময়িকভাবে বিচ্ছিন্ন। পুনরায় চেষ্টা করুন।" },
      { status: 503 }
    );
  }
}
