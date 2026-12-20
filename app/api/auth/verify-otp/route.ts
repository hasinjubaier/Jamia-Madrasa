import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog, withDbRetry } from "@/lib/prisma";
import { evaluateOtpState, OTP_MAX_ATTEMPTS } from "@/lib/auth/otp";
import {
  AUTH_RATE_LIMIT_WINDOW_MS,
  checkPersistentOtpGuard,
  clearFailedAuthAttempts,
  recordFailedAuthAttempt,
} from "@/lib/auth/rate-limit";
import { resolveSafeNextRedirect } from "@/lib/auth/rbac-rules";
import { serializeSessionUser } from "@/lib/auth/serializer";
import {
  buildSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyChallengeToken,
} from "@/lib/auth/session-edge";
import {
  assertAllowedFields,
  getSafeClientIp,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateOtpCode } from "@/lib/validation/auth";

const INVALID_OTP_ERROR =
  "ওটিপি কোডটি সঠিক নয় অথবা মেয়াদোত্তীর্ণ হয়েছে। (Invalid or expired OTP)";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "challengeToken",
    "otp",
    "next",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const record = bodyCheck.data;
  const rawChallenge =
    typeof record.challengeToken === "string" ? record.challengeToken : "";
  const rawOtp = typeof record.otp === "string" ? record.otp : "";
  const requestedNext =
    typeof record.next === "string" ? record.next : undefined;

  if (
    rawChallenge.length === 0 ||
    rawChallenge.length > 2048 ||
    rawOtp.length > 32 ||
    (requestedNext && requestedNext.length > 256)
  ) {
    return NextResponse.json(
      { error: "অনুরোধের তথ্য সঠিক সীমার মধ্যে নয়।" },
      { status: 400 }
    );
  }

  const clientIp = getSafeClientIp(request);
  const otpThrottle = await checkPersistentOtpGuard({
    kind: "OTP_VERIFY",
    clientIp,
  });

  if (!otpThrottle.allowed) {
    return NextResponse.json(
      { error: "অতিরিক্ত ওটিপি প্রচেষ্টা। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      {
        status: 429,
        headers: { "Retry-After": String(otpThrottle.retryAfterSeconds) },
      }
    );
  }

  const otpCheck = validateOtpCode(rawOtp);
  if (!otpCheck.valid) {
    return NextResponse.json(
      { error: otpCheck.error ?? INVALID_OTP_ERROR },
      { status: 400 }
    );
  }

  const challenge = await verifyChallengeToken(rawChallenge);
  if (!challenge) {
    recordFailedAuthAttempt(`otp-fail:${clientIp}`, AUTH_RATE_LIMIT_WINDOW_MS);
    return NextResponse.json({ error: INVALID_OTP_ERROR }, { status: 401 });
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
          select: {
            id: true,
            name: true,
            phone: true,
            role: true,
            isActive: true,
          },
        }),
        prisma.auditLog.count({
          where: {
            action: "OTP_FAILED_ATTEMPT",
            targetType: "OtpCode",
            targetId: challenge.otpId,
          },
        }),
      ])
    );

    if (!otpRow || otpRow.userId !== challenge.userId || !user || !user.isActive) {
      return NextResponse.json({ error: INVALID_OTP_ERROR }, { status: 401 });
    }

    const evaluation = evaluateOtpState({
      code: otpCheck.code,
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
              actorRole: user.role,
              action: "OTP_FAILED_ATTEMPT",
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

      return NextResponse.json({ error: INVALID_OTP_ERROR }, { status: 401 });
    }

    const consumed = await withDbRetry(() =>
      prisma.otpCode.updateMany({
        where: { id: otpRow.id, used: false },
        data: { used: true },
      })
    );

    if (consumed.count === 0) {
      return NextResponse.json({ error: INVALID_OTP_ERROR }, { status: 401 });
    }

    clearFailedAuthAttempts(`otp-fail:${clientIp}`);

    await withDbRetry(() =>
      prisma.auditLog.create({
        data: {
          actorId: user.id,
          actorRole: user.role,
          action: "LOGIN_SUCCESS",
          targetType: "User",
          targetId: user.id,
          ipAddress: clientIp,
          metadata: { roleTab: challenge.tab },
        },
      })
    );

    const sessionUser = serializeSessionUser(user);
    const redirectTo = resolveSafeNextRedirect(requestedNext, user.role);

    const sessionToken = await signSessionToken({
      userId: sessionUser.id,
      role: sessionUser.role,
      portalPath: sessionUser.portalPath,
      nameBn: sessionUser.nameBn,
      maskedPhone: sessionUser.maskedPhone,
    });

    const response = NextResponse.json(
      {
        ok: true,
        user: sessionUser,
        redirectTo,
      },
      { status: 200 }
    );

    response.cookies.set(
      SESSION_COOKIE_NAME,
      sessionToken,
      buildSessionCookieOptions()
    );

    return response;
  } catch (error) {
    console.error("Verify OTP error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "ওটিপি যাচাই করতে সাময়িক সমস্যা হচ্ছে।" },
      { status: 503 }
    );
  }
}
