import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog, withDbRetry } from "@/lib/prisma";
import { evaluateOtpState, OTP_MAX_ATTEMPTS } from "@/lib/auth/otp";
import { hashPassword, PASSWORD_MAX_LENGTH } from "@/lib/auth/password";
import {
  AUTH_RATE_LIMIT_WINDOW_MS,
  checkPersistentOtpGuard,
  clearFailedAuthAttempts,
  recordFailedAuthAttempt,
} from "@/lib/auth/rate-limit";
import { verifyActivationToken } from "@/lib/auth/session-edge";
import {
  assertAllowedFields,
  getSafeClientIp,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateGuardianActivationConfirmPayload } from "@/lib/validation/admin-provisioning";

const INVALID_ACTIVATION_OTP_ERROR =
  "ওটিপি কোডটি সঠিক নয় অথবা মেয়াদোত্তীর্ণ হয়েছে। (Invalid or expired activation OTP)";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "activationToken",
    "otp",
    "newPassword",
    "confirmPassword",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const rawRec = bodyCheck.data;
  if (
    typeof rawRec.activationToken === "string" &&
    rawRec.activationToken.length > 2048
  ) {
    return NextResponse.json(
      { error: INVALID_ACTIVATION_OTP_ERROR },
      { status: 400 }
    );
  }
  if (
    (typeof rawRec.newPassword === "string" &&
      rawRec.newPassword.length > PASSWORD_MAX_LENGTH) ||
    (typeof rawRec.confirmPassword === "string" &&
      rawRec.confirmPassword.length > PASSWORD_MAX_LENGTH) ||
    (typeof rawRec.otp === "string" && rawRec.otp.length > 32)
  ) {
    return NextResponse.json(
      { error: "পাসওয়ার্ড বা ওটিপি দৈর্ঘ্য অনুমোদিত সীমা অতিক্রম করেছে।" },
      { status: 400 }
    );
  }

  const clientIp = getSafeClientIp(request);
  const throttle = await checkPersistentOtpGuard({
    kind: "ACTIVATE_CONFIRM",
    clientIp,
  });
  if (!throttle.allowed) {
    return NextResponse.json(
      { error: "অতিরিক্ত ওটিপি প্রচেষ্টা। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      {
        status: 429,
        headers: { "Retry-After": String(throttle.retryAfterSeconds) },
      }
    );
  }

  const parsed = validateGuardianActivationConfirmPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? INVALID_ACTIVATION_OTP_ERROR },
      { status: 400 }
    );
  }

  const { activationToken, otp, newPassword } = parsed.data;
  const challenge = await verifyActivationToken(activationToken);
  if (!challenge) {
    return NextResponse.json(
      { error: INVALID_ACTIVATION_OTP_ERROR },
      { status: 401 }
    );
  }

  try {
    const [otpRow, user, failedAttempts] = await withDbRetry(() =>
      Promise.all([
        prisma.otpCode.findUnique({
          where: { id: challenge.otpId },
          select: {
            id: true,
            userId: true,
            codeHash: true,
            expiresAt: true,
            used: true,
          },
        }),
        prisma.user.findUnique({
          where: { id: challenge.userId },
          select: { id: true, phone: true, role: true },
        }),
        prisma.auditLog.count({
          where: {
            action: "ACTIVATION_OTP_FAILED",
            targetType: "OtpCode",
            targetId: challenge.otpId,
          },
        }),
      ])
    );

    if (
      !otpRow ||
      otpRow.userId !== challenge.userId ||
      !user ||
      user.role !== "GUARDIAN"
    ) {
      return NextResponse.json(
        { error: INVALID_ACTIVATION_OTP_ERROR },
        { status: 401 }
      );
    }

    const evaluation = evaluateOtpState({
      code: otp,
      storedHash: otpRow.codeHash,
      expiresAt: otpRow.expiresAt,
      used: otpRow.used,
      failedAttempts,
    });

    if (!evaluation.valid) {
      if (evaluation.reason === "MISMATCH" || evaluation.reason === "LOCKED_OUT") {
        const ipFailures = recordFailedAuthAttempt(
          `otp-fail:${clientIp}`,
          AUTH_RATE_LIMIT_WINDOW_MS
        );

        await withDbRetry(() =>
          prisma.auditLog.create({
            data: {
              actorId: user.id,
              actorRole: "GUARDIAN",
              action: "ACTIVATION_OTP_FAILED",
              targetType: "OtpCode",
              targetId: otpRow.id,
              ipAddress: clientIp,
              metadata: { reason: evaluation.reason, attempt: failedAttempts + 1 },
            },
          })
        );

        if (failedAttempts + 1 >= OTP_MAX_ATTEMPTS && !otpRow.used) {
          await withDbRetry(() =>
            prisma.otpCode.update({
              where: { id: otpRow.id },
              data: { used: true },
            })
          );
        }

        if (ipFailures >= 6) {
          return NextResponse.json(
            { error: "অতিরিক্ত ওটিপি প্রচেষ্টা। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
            { status: 429, headers: { "Retry-After": "900" } }
          );
        }
      }

      return NextResponse.json(
        { error: INVALID_ACTIVATION_OTP_ERROR },
        { status: 401 }
      );
    }

    const nextHash = hashPassword(newPassword);

    const activated = await withDbRetry(() =>
      prisma.$transaction(async (tx) => {
        const consumed = await tx.otpCode.updateMany({
          where: { id: otpRow.id, used: false },
          data: { used: true },
        });

        if (consumed.count === 0) return false;

        await tx.user.update({
          where: { id: user.id },
          data: {
            passwordHash: nextHash,
            isActive: true,
            is2faEnabled: true,
          },
        });

        await tx.smsLog.create({
          data: {
            phone: user.phone,
            category: "GUARDIAN_ACTIVATED",
            message: `আপনার অভিভাবক পোর্টাল অ্যাকাউন্ট সফলভাবে সক্রিয় হয়েছে (রোল: ${challenge.rollNumber})। এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন। - জামিয়া মাদ্রাসা`,
            status: "DELIVERED",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: "GUARDIAN",
            action: "GUARDIAN_ACCOUNT_ACTIVATED",
            targetType: "User",
            targetId: user.id,
            ipAddress: clientIp,
            metadata: { rollNumber: challenge.rollNumber, studentId: challenge.studentId },
          },
        });

        return true;
      })
    );

    if (!activated) {
      return NextResponse.json(
        { error: INVALID_ACTIVATION_OTP_ERROR },
        { status: 401 }
      );
    }

    clearFailedAuthAttempts(`otp-fail:${clientIp}`);

    return NextResponse.json(
      {
        ok: true,
        redirectTo: "/login?activated=1",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "Guardian activation confirm error:",
      formatSafeDbErrorLog(error)
    );
    return NextResponse.json(
      { error: "অ্যাকাউন্ট সক্রিয় করতে সাময়িক সমস্যা হচ্ছে।" },
      { status: 503 }
    );
  }
}
